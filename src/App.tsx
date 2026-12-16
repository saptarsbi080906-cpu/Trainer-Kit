import { useCallback, useEffect, useRef, useState } from 'react';
import { Breadboard } from './components/Breadboard.tsx';
import { Chip } from './components/Chip.tsx';
import { IcLibraryPanel } from './components/IcLibraryPanel.tsx';
import { SevenSegmentDisplay } from './components/SevenSegmentDisplay.tsx';
import { TrainerPanel } from './components/TrainerPanel.tsx';
import { WireLayer } from './components/WireLayer.tsx';
import { IcInfoCard } from './components/IcInfoCard.tsx';
import {
  SVG_HEIGHT,
  SVG_WIDTH,
  COL_STEP,
  ROW_Y,
  colToX,
  clientToSvgPoint,
  getNodePos,
  snapStartColFromX,
} from './components/boardLayout.ts';
import { IC_DEFINITIONS } from './data/icDefinitions.ts';
import {
  createClockDriver,
  type ClockDriver,
  type ClockFrequencyHz,
} from './engine/clock.ts';
import { simulate } from './engine/simulator.ts';
import type {
  ICState,
  LogicLevel,
  NodeId,
  PlacedIC,
  SimulationResult,
  Wire,
} from './engine/types.ts';
import { icPinId } from './engine/types.ts';

const WIRE_COLORS = ['#06b6d4', '#ef4444', '#facc15', '#a3e635', '#f1f5f9', '#0f172a'];

// Six logic switches (A-F). Defined once so every place stays in sync.
type Switches = [boolean, boolean, boolean, boolean, boolean, boolean];
const initialSwitches = (): Switches => [false, false, false, false, false, false];

const MAX_HISTORY = 50;

interface HistoryEntry {
  ics: PlacedIC[];
  wires: Wire[];
}

interface SimContextState {
  powerOn: boolean;
  switches: Switches;
  pulses: [boolean, boolean];
  clockHigh: boolean;
  ics: PlacedIC[];
  wires: Wire[];
  icStates: Record<string, ICState>;
  netLevels: Record<number, LogicLevel>;
}

// --- Circuit save / load (localStorage) ---
const STORAGE_KEY = 'digital-logic-trainer-circuit';

interface SavedCircuit {
  ics: PlacedIC[];
  wires: Wire[];
}

// Read the saved circuit once, before the first render, so nothing can
// overwrite it with an empty circuit first.
function loadSavedCircuit(): SavedCircuit {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ics: [], wires: [] };
    const parsed = JSON.parse(raw);
    const ics: PlacedIC[] = Array.isArray(parsed?.ics)
      ? (parsed.ics as PlacedIC[]).filter(
          (ic) =>
            ic &&
            typeof ic.id === 'string' &&
            typeof ic.startCol === 'number' &&
            ic.type in IC_DEFINITIONS,
        )
      : [];
    const wires: Wire[] = Array.isArray(parsed?.wires)
      ? (parsed.wires as Wire[]).filter(
          (w) =>
            w &&
            typeof w.id === 'string' &&
            typeof w.from === 'string' &&
            typeof w.to === 'string',
        )
      : [];
    return { ics, wires };
  } catch {
    return { ics: [], wires: [] };
  }
}

// New ids must not collide with ids restored from storage ("w-3", "ic-4", ...).
function nextIdAfter(saved: SavedCircuit): number {
  let max = 0;
  for (const item of [...saved.ics, ...saved.wires]) {
    const m = /-(\d+)$/.exec(item.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

export function App() {
  const [saved] = useState<SavedCircuit>(loadSavedCircuit);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(nextIdAfter(saved));
  const clockDriverRef = useRef<ClockDriver | null>(null);
  const stepLockRef = useRef(false);
  const stepTimerRef = useRef<number | null>(null);
  const pulseStateRef = useRef<
    [
      { active: boolean; pressedAt: number; timer: number | null },
      { active: boolean; pressedAt: number; timer: number | null },
    ]
  >([
    { active: false, pressedAt: 0, timer: null },
    { active: false, pressedAt: 0, timer: null },
  ]);

  const [powerOn, setPowerOn] = useState(true);
  const [switches, setSwitches] = useState<Switches>(initialSwitches);
  const [pulses, setPulses] = useState<[boolean, boolean]>([false, false]);
  const [clockHigh, setClockHigh] = useState(false);
  const [clockRunning, setClockRunning] = useState(false);
  const [clockHz, setClockHz] = useState<ClockFrequencyHz>(1);
  const [ics, setIcs] = useState<PlacedIC[]>(saved.ics);
  const [wires, setWires] = useState<Wire[]>(saved.wires);

  const [wireColor, setWireColor] = useState(WIRE_COLORS[0]);
  const [wireColorOpen, setWireColorOpen] = useState(false);
  const [wireStart, setWireStart] = useState<NodeId | null>(null);
  const [selectedWire, setSelectedWire] = useState<string | null>(null);
  const [hoveredWire, setHoveredWire] = useState<string | null>(null);
  const [dimIcs, setDimIcs] = useState(false);
  const [infoIcId, setInfoIcId] = useState<string | null>(null);
  const [infoIcInstanceId, setInfoIcInstanceId] = useState<string | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredNode, setHoveredNode] = useState<NodeId | null>(null);
  const [ghostCol, setGhostCol] = useState<number | null>(null);
  const [draggedIcType, setDraggedIcType] = useState<string | null>(null);
  const [draggingIcId, setDraggingIcId] = useState<string | null>(null);

  const [history, setHistory] = useState<HistoryEntry[]>([{ ics: saved.ics, wires: saved.wires }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const historyRef = useRef<{ entries: HistoryEntry[]; index: number }>({
    entries: [{ ics: saved.ics, wires: saved.wires }],
    index: 0,
  });
  const dragStartRef = useRef<{ icId: string; startCol: number } | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const ctxRef = useRef<SimContextState>({
    powerOn: true,
    switches: initialSwitches(),
    pulses: [false, false],
    clockHigh: false,
    ics: saved.ics,
    wires: saved.wires,
    icStates: {},
    netLevels: {},
  });

  // Timing history: per placed IC instance, capped at 40 samples. Read-only.
  const timingRef = useRef<Map<string, { signals: string[]; samples: Array<Record<string, LogicLevel>> }>>(
    new Map(),
  );
  const MAX_TIMING_SAMPLES = 40;

  const [sim, setSim] = useState<SimulationResult>(() =>
    simulate(saved.ics, saved.wires, {
      powerOn: true,
      switches: initialSwitches(),
      pulses: [false, false],
      clockHigh: false,
    }),
  );

  const commitSimulation = useCallback(() => {
    const c = ctxRef.current;
    const result = simulate(
      c.ics,
      c.wires,
      {
        powerOn: c.powerOn,
        switches: c.switches,
        pulses: c.pulses,
        clockHigh: c.clockHigh,
      },
      c.icStates,
      c.netLevels,
    );
    c.icStates = result.icStates;
    c.netLevels = result.netLevels;

    // Record timing samples for sequential ICs (read-only).
    for (const ic of c.ics) {
      const def = IC_DEFINITIONS[ic.type];
      if (!def) continue;
      if (def.id !== '7474' && def.id !== '7490') continue;
      const entry = timingRef.current.get(ic.id) || {
        signals: def.id === '7474' ? ['CLK', 'Q', 'Qbar'] : ['CLK', 'QA', 'QB', 'QC', 'QD'],
        samples: [] as Array<Record<string, LogicLevel>>,
      };
      const sample: Record<string, LogicLevel> = {};
      const readPin = (pin: number): LogicLevel => {
        const node = icPinId(ic.id, pin);
        const net = result.nodeToNet[node];
        return net !== undefined ? result.netLevels[net] ?? 'Z' : 'Z';
      };
      if (def.id === '7474') {
        sample['CLK'] = readPin(3);
        sample['Q'] = readPin(5);
        sample['Qbar'] = readPin(6);
      } else {
        sample['CLK'] = readPin(14);
        sample['QA'] = readPin(12);
        sample['QB'] = readPin(9);
        sample['QC'] = readPin(8);
        sample['QD'] = readPin(11);
      }
      entry.samples.push(sample);
      if (entry.samples.length > MAX_TIMING_SAMPLES) {
        entry.samples.shift();
      }
      timingRef.current.set(ic.id, entry);
    }

    setSim(result);
  }, []);

  // Read-only selector: timing history for a placed IC instance.
  const getTimingData = (instanceId: string) => {
    return timingRef.current.get(instanceId) ?? null;
  };

  // --- Undo / Redo command stack ---
  const pushHistory = useCallback((nextIcs: PlacedIC[], nextWires: Wire[]) => {
    const current = historyRef.current;
    const truncated = current.entries.slice(0, current.index + 1);
    const next = [...truncated, { ics: nextIcs, wires: nextWires }];
    const capped = next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
    historyRef.current = { entries: capped, index: capped.length - 1 };
    setHistory(capped);
    setHistoryIndex(capped.length - 1);
  }, []);

  const handleUndo = useCallback(() => {
    const current = historyRef.current;
    if (current.index <= 0) return;
    const nextIndex = current.index - 1;
    const entry = current.entries[nextIndex];
    historyRef.current = { ...current, index: nextIndex };
    setHistoryIndex(nextIndex);
    ctxRef.current.ics = entry.ics;
    ctxRef.current.wires = entry.wires;
    setIcs(entry.ics);
    setWires(entry.wires);
    setWireStart(null);
    setSelectedWire(null);
    commitSimulation();
  }, []);

  const handleRedo = useCallback(() => {
    const current = historyRef.current;
    if (current.index >= current.entries.length - 1) return;
    const nextIndex = current.index + 1;
    const entry = current.entries[nextIndex];
    historyRef.current = { ...current, index: nextIndex };
    setHistoryIndex(nextIndex);
    ctxRef.current.ics = entry.ics;
    ctxRef.current.wires = entry.wires;
    setIcs(entry.ics);
    setWires(entry.wires);
    setWireStart(null);
    setSelectedWire(null);
    commitSimulation();
  }, []);

  useEffect(() => {
    const driver = createClockDriver(1, (high) => {
      ctxRef.current.clockHigh = high;
      setClockHigh(high);
      commitSimulation();
    });
    clockDriverRef.current = driver;
    return () => {
      driver.destroy();
      if (stepTimerRef.current !== null) clearTimeout(stepTimerRef.current);
      for (const p of pulseStateRef.current) {
        if (p.timer !== null) clearTimeout(p.timer);
      }
    };
  }, [commitSimulation]);

  // Re-register when the selected wire changes so Delete sees the current selection.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return;
      handleKeyDown(e);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (wireColorOpen && target && !headerRef.current?.contains(target)) {
        setWireColorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedWire, wireColorOpen]);

  const getNodeLevel = (node: NodeId): LogicLevel => {
    if (!powerOn) return 'LOW';
    const net = sim.nodeToNet[node];
    if (net === undefined) return 'Z';
    return sim.netLevels[net] ?? 'Z';
  };

  const handleTogglePower = () => {
    const nextPower = !ctxRef.current.powerOn;
    ctxRef.current.powerOn = nextPower;
    setPowerOn(nextPower);

    if (!nextPower) {
      clockDriverRef.current?.stop();
      setClockRunning(false);
      ctxRef.current.clockHigh = false;
      setClockHigh(false);
      ctxRef.current.pulses = [false, false];
      setPulses([false, false]);
      ctxRef.current.icStates = {};
      ctxRef.current.netLevels = {};
    }
    commitSimulation();
  };

  const handleToggleSwitch = (idx: number) => {
    const next: Switches = [...ctxRef.current.switches];
    next[idx] = !next[idx];
    ctxRef.current.switches = next;
    setSwitches(next);
    commitSimulation();
  };

  const handlePulsePress = (idx: number) => {
    const p = pulseStateRef.current[idx];
    if (p.active) return; // debounce guard
    p.active = true;
    p.pressedAt = performance.now();

    const next: [boolean, boolean] = [...ctxRef.current.pulses];
    next[idx] = true;
    ctxRef.current.pulses = next;
    setPulses(next);
    commitSimulation();
  };

  const handlePulseRelease = (idx: number) => {
    const p = pulseStateRef.current[idx];
    if (!p.active || !ctxRef.current.pulses[idx]) return;

    const elapsed = performance.now() - p.pressedAt;
    const remaining = Math.max(0, 80 - elapsed);
    if (p.timer !== null) clearTimeout(p.timer);
    p.timer = window.setTimeout(() => {
      const next: [boolean, boolean] = [...ctxRef.current.pulses];
      next[idx] = false;
      ctxRef.current.pulses = next;
      setPulses(next);
      commitSimulation();

      p.timer = window.setTimeout(() => {
        p.active = false;
        p.timer = null;
      }, 20);
    }, remaining);
  };

  const handleClockFreqChange = (hz: ClockFrequencyHz) => {
    setClockHz(hz);
    clockDriverRef.current?.setFrequency(hz);
  };

  const handleToggleClock = () => {
    if (!ctxRef.current.powerOn) return;
    if (clockRunning) {
      clockDriverRef.current?.stop();
      setClockRunning(false);
    } else {
      clockDriverRef.current?.start();
      setClockRunning(true);
    }
  };

  const handleStepClock = () => {
    if (!ctxRef.current.powerOn || stepLockRef.current) return;
    if (clockRunning) {
      clockDriverRef.current?.stop();
      setClockRunning(false);
    }
    stepLockRef.current = true;
    ctxRef.current.clockHigh = true;
    setClockHigh(true);
    commitSimulation();

    stepTimerRef.current = window.setTimeout(() => {
      ctxRef.current.clockHigh = false;
      setClockHigh(false);
      commitSimulation();
      stepLockRef.current = false;
      stepTimerRef.current = null;
    }, 60);
  };

  // --- Auto-bend: push midpoint away from IC bodies the straight path crosses ---

  function icBodyBounds(ic: PlacedIC): { left: number; right: number; top: number; bottom: number } | null {
    const def = IC_DEFINITIONS[ic.type];
    if (!def) return null;
    const half = def.pinCount / 2;
    const xStart = colToX(ic.startCol);
    const width = (half - 1) * COL_STEP + 18;
    return {
      left: xStart - 9,
      right: xStart - 9 + width,
      top: ROW_Y.e + 4,
      bottom: ROW_Y.f - 8,
    };
  }

  function cross2(ax: number, ay: number, bx: number, by: number): number {
    return ax * by - ay * bx;
  }

  function pointInRect(px: number, py: number, r: { left: number; right: number; top: number; bottom: number }): boolean {
    return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
  }

  function segmentsIntersect(
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number },
    p4: { x: number; y: number },
  ): boolean {
    const d1 = cross2(p4.x - p3.x, p4.y - p3.y, p1.x - p3.x, p1.y - p3.y);
    const d2 = cross2(p4.x - p3.x, p4.y - p3.y, p2.x - p3.x, p2.y - p3.y);
    const d3 = cross2(p2.x - p1.x, p2.y - p1.y, p3.x - p1.x, p3.y - p1.y);
    const d4 = cross2(p2.x - p1.x, p2.y - p1.y, p4.x - p1.x, p4.y - p1.y);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return false;
  }

  function segIntersectsRect(a: { x: number; y: number }, b: { x: number; y: number }, r: { left: number; right: number; top: number; bottom: number }): boolean {
    if (pointInRect(a.x, a.y, r) || pointInRect(b.x, b.y, r)) return true;
    const edges = [
      { x: r.left, y: r.top, x2: r.right, y2: r.top },
      { x: r.right, y: r.top, x2: r.right, y2: r.bottom },
      { x: r.right, y: r.bottom, x2: r.left, y2: r.bottom },
      { x: r.left, y: r.bottom, x2: r.left, y2: r.top },
    ];
    return edges.some((e) => segmentsIntersect(a, b, { x: e.x, y: e.y }, { x: e.x2, y: e.y2 }));
  }

  function computeAutoBend(a: { x: number; y: number }, b: { x: number; y: number }): { dx: number; dy: number } {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) return { dx: 0, dy: 0 };
    const ux = dx / len;
    const uy = dy / len;
    let offsetX = 0;
    let offsetY = 0;
    for (const ic of ctxRef.current.ics) {
      const rect = icBodyBounds(ic);
      if (!rect) continue;
      if (!segIntersectsRect(a, b, rect)) continue;
      const cx = (rect.left + rect.right) / 2;
      const cy = (rect.top + rect.bottom) / 2;
      const side = cross2(dx, dy, cx - a.x, cy - a.y);
      const pushX = side >= 0 ? uy : -uy;
      const pushY = side >= 0 ? -ux : ux;
      offsetX += pushX * 40;
      offsetY += pushY * 40;
    }
    return { dx: offsetX, dy: offsetY };
  }

  const handleNodeClick = (node: NodeId) => {
    if (wireStart === null) {
      setWireStart(node);
      return;
    }
    if (wireStart === node) {
      setWireStart(null);
      return;
    }
    const a = getNodePos(wireStart);
    const b = getNodePos(node);
    if (!a || !b) {
      setWireStart(null);
      return;
    }
    const id = `w-${nextIdRef.current++}`;
    const bend = computeAutoBend(a, b);
    const nextWires = [...ctxRef.current.wires, { id, from: wireStart, to: node, color: wireColor, bend }];
    ctxRef.current.wires = nextWires;
    setWires(nextWires);
    setWireStart(null);
    pushHistory(ctxRef.current.ics, ctxRef.current.wires);
    commitSimulation();
  };

  const handleDeleteWire = (wireId: string) => {
    const nextWires = ctxRef.current.wires.filter((w) => w.id !== wireId);
    ctxRef.current.wires = nextWires;
    setWires(nextWires);
    setSelectedWire((s) => (s === wireId ? null : s));
    setHoveredWire((h) => (h === wireId ? null : h));
    pushHistory(ctxRef.current.ics, ctxRef.current.wires);
    commitSimulation();
  };

  const setWireBend = (wireId: string, dx: number, dy: number) => {
    const nextWires = ctxRef.current.wires.map((w) =>
      w.id === wireId ? { ...w, bend: { dx, dy } } : w,
    );
    ctxRef.current.wires = nextWires;
    setWires(nextWires);
  };

  const handleSelectWire = (wireId: string | null) => {
    setSelectedWire(wireId);
  };

  const handleResetBend = (wireId: string) => {
    setWireBend(wireId, 0, 0);
    pushHistory(ctxRef.current.ics, ctxRef.current.wires);
  };

  const handleWireBendDragEnd = () => {
    pushHistory(ctxRef.current.ics, ctxRef.current.wires);
  };

  // --- Circuit Export / Import (JSON) ---
  const handleExportCircuit = () => {
    const data = JSON.stringify({ ics, wires }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logic-circuit-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = (e.target?.result as string) ?? '';
        const parsed = JSON.parse(text);

        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');

        const incomingIcs = parsed.ics;
        const incomingWires = parsed.wires;

        if (!Array.isArray(incomingIcs) || !Array.isArray(incomingWires)) {
          throw new Error('Missing ics or wires array');
        }

        for (const ic of incomingIcs) {
          if (
            !ic ||
            typeof ic.id !== 'string' ||
            typeof ic.type !== 'string' ||
            typeof ic.startCol !== 'number'
          ) {
            throw new Error('Invalid IC entry');
          }
          if (!(ic.type in IC_DEFINITIONS)) {
            throw new Error(`Unknown IC type: ${ic.type}`);
          }
        }

        for (const w of incomingWires) {
          if (
            !w ||
            typeof w.id !== 'string' ||
            typeof w.from !== 'string' ||
            typeof w.to !== 'string' ||
            typeof w.color !== 'string'
          ) {
            throw new Error('Invalid wire entry');
          }
        }

        setWireStart(null);
        setSelectedWire(null);

        ctxRef.current.ics = incomingIcs;
        ctxRef.current.wires = incomingWires;
        setIcs(incomingIcs);
        setWires(incomingWires);

        // Avoid ID collisions with imported entries
        nextIdRef.current = nextIdAfter({ ics: incomingIcs, wires: incomingWires });

        pushHistory(incomingIcs, incomingWires);
        commitSimulation();
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Failed to import circuit');
      }
    };
    reader.onerror = () => {
      window.alert('Failed to read file');
    };
    reader.readAsText(file);
  };

  const handleImportClick = () => {
    if (importRef.current) {
      importRef.current.value = '';
    }
    importRef.current?.click();
  };

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImportFile(file);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setWireStart(null);
      setSelectedWire(null);
      setInfoIcId(null);
      setInfoIcInstanceId(null);
      return;
    }
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleUndo();
      return;
    }
    if (e.key === 'y' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleRedo();
      return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWire) {
      handleDeleteWire(selectedWire);
      setSelectedWire(null);
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY);
    if (wireStart) {
      setPointerPos(pt);
    }
    if (draggingIcId) {
      const col = snapStartColFromX(pt.x);
      const nextIcs = ctxRef.current.ics.map((ic) =>
        ic.id === draggingIcId ? { ...ic, startCol: col } : ic,
      );
      ctxRef.current.ics = nextIcs;
      setIcs(nextIcs);
      commitSimulation();
    }
  };

  const handleSvgPointerUp = () => {
    if (draggingIcId && dragStartRef.current) {
      const ic = ctxRef.current.ics.find((i) => i.id === draggingIcId);
      if (ic && ic.startCol !== dragStartRef.current.startCol) {
        pushHistory(ctxRef.current.ics, ctxRef.current.wires);
      }
      dragStartRef.current = null;
    }
    setDraggingIcId(null);
  };

  const handleDropNewIc = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    setGhostCol(null);
    const icType = e.dataTransfer.getData('text/plain') || draggedIcType;
    setDraggedIcType(null);
    if (!svgRef.current || !icType || !(icType in IC_DEFINITIONS)) return;

    const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY);
    const startCol = snapStartColFromX(pt.x);
    const id = `ic-${nextIdRef.current++}`;
    const nextIcs = [...ctxRef.current.ics, { id, type: icType, startCol }];
    ctxRef.current.ics = nextIcs;
    setIcs(nextIcs);
    pushHistory(ctxRef.current.ics, ctxRef.current.wires);
    commitSimulation();
  };

  const handleDeleteIc = (id: string) => {
    const nextIcs = ctxRef.current.ics.filter((item) => item.id !== id);
    delete ctxRef.current.icStates[id];
    timingRef.current.delete(id);
    ctxRef.current.ics = nextIcs;
    setIcs(nextIcs);
    pushHistory(ctxRef.current.ics, ctxRef.current.wires);
    commitSimulation();
  };

  const handleClearBoard = () => {
    clockDriverRef.current?.stop();
    setClockRunning(false);
    ctxRef.current.clockHigh = false;
    setClockHigh(false);
    ctxRef.current.ics = [];
    ctxRef.current.wires = [];
    ctxRef.current.icStates = {};
    ctxRef.current.netLevels = {};
    timingRef.current.clear();
    setIcs([]);
    setWires([]);
    setWireStart(null);
    setSelectedWire(null);
    pushHistory([], []);
    commitSimulation();
  };

  const handleDragOverSvg = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    if (!svgRef.current) return;
    const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY);
    setGhostCol(snapStartColFromX(pt.x));
  };

  // Auto-save whenever ics or wires change (bend is part of each wire).
  // Loading already happened before the first render (see loadSavedCircuit),
  // so this can never overwrite a saved circuit with an empty one.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ics, wires }));
    } catch {
      // ignore storage errors (e.g. private mode, quota exceeded)
    }
  }, [ics, wires]);

  const activeNet =
    wireStart !== null
      ? (sim.nodeToNet[wireStart] ?? null)
      : hoveredNode !== null
        ? (sim.nodeToNet[hoveredNode] ?? null)
        : null;

  return (
    <div className="h-[100dvh] bg-slate-950 text-slate-100 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header ref={headerRef} className="border-b border-slate-800 bg-slate-900/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-slate-100">
            Digital Logic Trainer
          </h1>
          <span className="text-xs text-slate-500 hidden sm:inline">
            74xx TTL logic simulator
          </span>
        </div>

        {/* Wire color selector */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            aria-label="Wire color"
            aria-expanded={wireColorOpen}
            onClick={() => setWireColorOpen(!wireColorOpen)}
            className="flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300 hover:border-slate-600 hover:bg-slate-800 transition-colors"
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-slate-700"
              style={{ backgroundColor: wireColor }}
            />
            <span className="ml-1">{wireColor === '#06b6d4' ? 'Cyan' : wireColor === '#ef4444' ? 'Red' : wireColor === '#facc15' ? 'Yellow' : wireColor === '#a3e635' ? 'Green' : wireColor === '#f1f5f9' ? 'White' : 'Black'}</span>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="ml-auto text-slate-500 shrink-0">
              <polyline points="6 2 9 5 6 8" />
            </svg>
          </button>

          {wireColorOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-24 rounded-md border border-slate-700 bg-slate-900 shadow-lg py-1 z-20">
              {WIRE_COLORS.map((color) => {
                const label =
                  color === '#06b6d4'
                    ? 'Cyan'
                    : color === '#ef4444'
                      ? 'Red'
                      : color === '#facc15'
                        ? 'Yellow'
                        : color === '#a3e635'
                          ? 'Green'
                          : color === '#f1f5f9'
                            ? 'White'
                            : 'Black';
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setWireColor(color);
                      setWireColorOpen(false);
                    }}
                    className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${
                      color === wireColor ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-slate-600"
                      style={{ backgroundColor: color }}
                    />
                    <span>{label}</span>
                    {color === wireColor && (
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="ml-auto text-accent"
                      >
                        <polyline points="2 6 6 10 10 2" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button type="button" onClick={handleClearBoard} className="btn-ctrl">
          Clear Board
        </button>

        <button
          type="button"
          onClick={() => setDimIcs((d) => !d)}
          aria-pressed={dimIcs}
          className={`btn-ctrl ${dimIcs ? 'border-accent text-accent' : ''}`}
        >
          Dim ICs
        </button>

        <button
          type="button"
          onClick={handleUndo}
          disabled={historyIndex === 0}
          className="btn-ctrl"
          title="Undo (Ctrl+Z)"
        >
          Undo
        </button>

        <button
          type="button"
          onClick={handleRedo}
          disabled={historyIndex >= history.length - 1}
          className="btn-ctrl"
          title="Redo (Ctrl+Y)"
        >
          Redo
        </button>

        <input
          ref={importRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={handleImportChange}
        />

        <button
          type="button"
          onClick={handleExportCircuit}
          className="btn-ctrl"
          title="Export circuit to JSON"
        >
          Export
        </button>

        <button
          type="button"
          onClick={handleImportClick}
          className="btn-ctrl"
          title="Import circuit from JSON"
        >
          Import
        </button>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row items-stretch gap-4 p-4 max-w-[1440px] w-full mx-auto">
        <div className="flex-1 min-h-0 flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900 p-2 min-w-0">
          <svg
            ref={svgRef}
            data-testid="trainer-svg"
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto select-none block"
            onClick={() => {
              setWireStart(null);
              setSelectedWire(null);
            }}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onDragOver={handleDragOverSvg}
            onDragLeave={() => setGhostCol(null)}
            onDrop={handleDropNewIc}
          >
            <TrainerPanel
              powerOn={powerOn}
              switches={switches}
              pulses={pulses}
              clockHigh={clockHigh}
              clockRunning={clockRunning}
              clockHz={clockHz}
              ledStates={sim.ledStates}
              wireStart={wireStart}
              getNodeLevel={getNodeLevel}
              onTogglePower={handleTogglePower}
              onToggleSwitch={handleToggleSwitch}
              onPulsePress={handlePulsePress}
              onPulseRelease={handlePulseRelease}
              onClockFreqChange={handleClockFreqChange}
              onToggleClock={handleToggleClock}
              onStepClock={handleStepClock}
              onTerminalClick={handleNodeClick}
            />

            <Breadboard
              wireStart={wireStart}
              hoveredNode={hoveredNode}
              activeNet={activeNet}
              nodeToNet={sim.nodeToNet}
              ghostCol={ghostCol}
              onHoleClick={handleNodeClick}
              onHoleHover={setHoveredNode}
            />

            {ics.map((ic) => {
              const isDisplay = ic.type === '7SEG-DISPLAY';
              return (
                <g key={`ic-layer-${ic.id}`} style={{ opacity: dimIcs ? 0.35 : 1 }}>
                  {isDisplay ? (
                    <SevenSegmentDisplay
                      key={ic.id}
                      ic={ic}
                      powered={Boolean(sim.icPowered[ic.id])}
                      nodeToNet={sim.nodeToNet}
                      netLevels={sim.netLevels}
                      onPointerDownDrag={(id) => {
                        const ic = ctxRef.current.ics.find((i) => i.id === id);
                        if (ic) dragStartRef.current = { icId: id, startCol: ic.startCol };
                        setDraggingIcId(id);
                      }}
                      onDelete={handleDeleteIc}
                      onViewDatasheet={(instanceId, icType) => {
                        setInfoIcId(icType);
                        setInfoIcInstanceId(instanceId);
                      }}
                    />
                  ) : (
                    <Chip
                      key={ic.id}
                      ic={ic}
                      powerOn={powerOn}
                      powered={Boolean(sim.icPowered[ic.id])}
                      floatingPins={sim.floatingPins[ic.id] ?? []}
                      onPointerDownDrag={(id) => {
                        const ic = ctxRef.current.ics.find((i) => i.id === id);
                        if (ic) dragStartRef.current = { icId: id, startCol: ic.startCol };
                        setDraggingIcId(id);
                      }}
                      onDelete={handleDeleteIc}
                      onViewDatasheet={(instanceId, icType) => {
                        setInfoIcId(icType);
                        setInfoIcInstanceId(instanceId);
                      }}
                    />
                  )}
                </g>
              );
            })}

            <WireLayer
              wires={wires}
              wireStart={wireStart}
              pointerPos={pointerPos}
              activeWireColor={wireColor}
              nodeToNet={sim.nodeToNet}
              contentionNets={sim.contentionNets}
              selectedWire={selectedWire}
              hoveredWire={hoveredWire}
              onSelectWire={handleSelectWire}
              onWireBendDrag={setWireBend}
              onWireBendDragEnd={handleWireBendDragEnd}
              onResetBend={handleResetBend}
              onHoverWire={setHoveredWire}
            />
          </svg>
        </div>

        <IcLibraryPanel
          warnings={sim.warnings}
          onDragStartIc={(type) => setDraggedIcType(type)}
          onDragEndIc={() => {
            setGhostCol(null);
            setDraggedIcType(null);
          }}
          onViewIcInfo={(icId) => {
            setInfoIcId(icId);
            setInfoIcInstanceId(null);
          }}
        />
        <IcInfoCard
          icId={infoIcId}
          instanceId={infoIcInstanceId}
          sim={sim}
          timing={infoIcInstanceId ? getTimingData(infoIcInstanceId) : null}
          isOpen={infoIcId !== null}
          onClose={() => {
            setInfoIcId(null);
            setInfoIcInstanceId(null);
          }}
        />
      </main>

      {/* Status Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/60 px-4 py-2 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-3">
        <span>
          Made by <strong className="text-slate-200">Saptarshi Sarkar</strong> · Drag an IC from the library onto the board · Click two holes to wire · Click a wire to delete
        </span>
        <span className="font-mono text-slate-400">
          {ics.length === 0
            ? 'No IC placed'
            : ics
                .map((ic) => `${ic.id} (${ic.type} @ col ${ic.startCol}): ${sim.icPowered[ic.id] ? 'POWERED' : 'UNPOWERED'}`)
                .join(' | ')}
        </span>
      </footer>
    </div>
  );
}

export default App;