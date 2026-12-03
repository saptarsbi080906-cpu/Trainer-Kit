import { IC_DEFINITIONS } from '../data/icDefinitions.ts';
import { buildNetlist } from './netlist.ts';
import {
  icPinId,
  type BitLevel,
  type ICDefinition,
  type ICState,
  type LogicLevel,
  type PlacedIC,
  type SimWarning,
  type SimulationResult,
  type TrainerInputs,
  type Wire,
} from './types.ts';

function ttlRead(level: LogicLevel | undefined): BitLevel {
  // Real 74xx TTL inputs read floating (Z) as HIGH
  return level === 'LOW' ? 'LOW' : 'HIGH';
}

export function simulate(
  ics: PlacedIC[],
  wires: Wire[],
  inputs: TrainerInputs,
  prevStates: Record<string, ICState> = {},
  prevNetLevels: Record<number, LogicLevel> = {},
  prevClockLevels: Record<string, LogicLevel> = {},
  icDefs: Record<string, ICDefinition> = IC_DEFINITIONS,
): SimulationResult {
  const { find, nodeToNet } = buildNetlist(ics, wires, icDefs);
  const netLevels: Record<number, LogicLevel> = {};
  const icPowered: Record<string, boolean> = {};
  const icStates: Record<string, ICState> = {};
  const floatingPins: Record<string, number[]> = {};
  const warnings: SimWarning[] = [];

  // When power is OFF, all outputs go LOW and internal state is cleared
  if (!inputs.powerOn) {
    for (const ic of ics) {
      icPowered[ic.id] = false;
      floatingPins[ic.id] = [];
    }
    return {
      netLevels,
      nodeToNet,
      ledStates: [false, false, false, false, false, false],
      icPowered,
      icStates: {},
      floatingPins,
      contentionNets: [],
      oscillation: false,
      warnings,
      clockLevels: {},
      clockEdges: {},
    };
  }

  const vccNet = find('term:vcc');
  const gndNet = find('term:gnd');
  const railShorted = vccNet === gndNet;

  if (railShorted) {
    warnings.push({
      id: 'short:vcc-gnd',
      type: 'CONTENTION',
      net: vccNet,
      message: 'Contention: +5V supply is shorted directly to GND.',
    });
  }

  // Driven trainer source nets (+5V, GND, 4 switches, 2 pulse Q/Q-bar, clock)
  const fixedSources = new Map<number, BitLevel>();
  if (!railShorted) {
    fixedSources.set(vccNet, 'HIGH');
    fixedSources.set(gndNet, 'LOW');
    for (let i = 0; i < 6; i++) {
      fixedSources.set(find(`term:sw:${i}`), inputs.switches[i] ? 'HIGH' : 'LOW');
    }
    const pulses = inputs.pulses ?? [false, false];
    for (let i = 0; i < 2; i++) {
      fixedSources.set(find(`term:pulse:${i}:q`), pulses[i] ? 'HIGH' : 'LOW');
      fixedSources.set(find(`term:pulse:${i}:qb`), pulses[i] ? 'LOW' : 'HIGH');
    }
    fixedSources.set(find('term:clk'), inputs.clockHigh ? 'HIGH' : 'LOW');
  }

  // Check Vcc & GND power pins from IC definitions, clone per-IC state for powered ICs
  for (const ic of ics) {
    floatingPins[ic.id] = [];
    const def = icDefs[ic.type];
    if (!def || railShorted) {
      icPowered[ic.id] = false;
      continue;
    }

    const vccPinNum = def.vccPin ?? 14;
    const gndPinNum = def.gndPin ?? 7;
    const hasVcc = find(icPinId(ic.id, vccPinNum)) === vccNet;
    const hasGnd = find(icPinId(ic.id, gndPinNum)) === gndNet;

    icPowered[ic.id] = hasVcc && hasGnd;
    if (icPowered[ic.id]) {
      const prev = prevStates[ic.id];
      icStates[ic.id] = prev ? { ...prev } : { _deferReady: true };
    } else {
      const missing = [
        !hasVcc ? `VCC (pin ${vccPinNum})` : null,
        !hasGnd ? `GND (pin ${gndPinNum})` : null,
      ]
        .filter(Boolean)
        .join(' and ');
      warnings.push({
        id: `nopower:${ic.id}`,
        type: 'NO_POWER',
        icId: ic.id,
        message: `${ic.type} (${ic.id}): Missing ${missing}.`,
      });
    }
  }

  // Clock pins are IC input pins wired to the trainer's term:clk net.
  // Track each pin's previous level so a clock edge is processed exactly once
  // per timestep, no matter how many propagation iterations run.
  const clkNet = find('term:clk');
  const clockPins: Array<{
    icId: string;
    pin: number;
    pinId: string;
    net: number;
  }> = [];
  for (const ic of ics) {
    if (!icPowered[ic.id]) continue;
    const def = icDefs[ic.type];
    if (!def) continue;
    for (const pin of def.pins) {
      if (pin.type !== 'input') continue;
      const net = find(icPinId(ic.id, pin.number));
      if (net === clkNet) {
        clockPins.push({
          icId: ic.id,
          pin: pin.number,
          pinId: icPinId(ic.id, pin.number),
          net,
        });
      }
    }
  }

  // Seed non-fixed nets from previous tick's settled levels so combinational/ripple
  // paths don't cause spurious edge detection on iteration 0
  for (const [netStr, lvl] of Object.entries(prevNetLevels)) {
    if (lvl !== 'Z') {
      netLevels[Number(netStr)] = lvl;
    }
  }
  for (const [net, level] of fixedSources.entries()) {
    netLevels[net] = level;
  }

  // Track which nets are actually driven in this tick (for floating TTL detection)
  const MAX_ITERS = 32;
  let oscillation = false;
  let outputDrivers = new Map<number, Array<{ icId: string; pin: number; level: BitLevel }>>();
  let drivenOutputNets = new Set<number>();

  for (let iter = 0; iter < MAX_ITERS; iter++) {
    let changed = false;
    const nextOutputs = new Map<number, BitLevel>();
    outputDrivers = new Map();
    drivenOutputNets = new Set();

    for (const ic of ics) {
      if (!icPowered[ic.id]) continue;
      const def = icDefs[ic.type];
      if (!def) continue;

      const icInputs: Record<number, BitLevel> = {};
      for (const pin of def.pins) {
        if (pin.type === 'input') {
          const pinNet = find(icPinId(ic.id, pin.number));
          icInputs[pin.number] = ttlRead(netLevels[pinNet]);
        }
      }

      const outputs = def.evaluate(icInputs, icStates[ic.id]);
      for (const pin of def.pins) {
        if (pin.type !== 'output') continue;
        const outLevel = outputs[pin.number];
        if (outLevel === undefined) continue;

        const outNet = find(icPinId(ic.id, pin.number));
        drivenOutputNets.add(outNet);
        const list = outputDrivers.get(outNet) ?? [];
        list.push({ icId: ic.id, pin: pin.number, level: outLevel });
        outputDrivers.set(outNet, list);

        if (!fixedSources.has(outNet)) {
          const prev = nextOutputs.get(outNet);
          if (prev === undefined || outLevel === 'LOW') {
            nextOutputs.set(outNet, outLevel);
          }
        }
      }
    }

    // Clear stale seeded levels on nets that are no longer driven
    for (const netStr of Object.keys(netLevels)) {
      const net = Number(netStr);
      if (!fixedSources.has(net) && !drivenOutputNets.has(net)) {
        delete netLevels[net];
        changed = true;
      }
    }

    for (const [net, level] of nextOutputs.entries()) {
      if (netLevels[net] !== level) {
        netLevels[net] = level;
        changed = true;
      }
    }

    if (!changed) break;

    if (iter === MAX_ITERS - 1) {
      oscillation = true;
      warnings.push({
        id: 'oscillation',
        type: 'OSCILLATION',
        message: 'Oscillation detected: feedback loop did not stabilize within iteration cap.',
      });
    }
  }

  // Settle each clock pin's level and detect edges exactly once per timestep,
  // comparing the previous timestep's level against this timestep's settled level.
  const clockLevels: Record<string, LogicLevel> = {};
  const clockEdges: Record<string, boolean> = {};
  for (const cp of clockPins) {
    const prev = prevClockLevels[cp.pinId];
    const curr = netLevels[cp.net] ?? 'Z';
    clockLevels[cp.pinId] = curr;
    if (prev === 'LOW' && curr === 'HIGH') {
      clockEdges[cp.pinId] = true;
    }
  }

  // Mark newly initialized ICs ready for edge detection on subsequent ticks
  for (const ic of ics) {
    if (icPowered[ic.id] && icStates[ic.id]?._deferReady) {
      delete icStates[ic.id]._deferReady;
      icStates[ic.id]._ready = true;
    }
  }

  // Detect floating TTL inputs on powered ICs
  for (const ic of ics) {
    if (!icPowered[ic.id]) continue;
    const def = icDefs[ic.type];
    if (!def) continue;

    const floatList: number[] = [];
    for (const pin of def.pins) {
      if (pin.type !== 'input') continue;
      const pinNet = find(icPinId(ic.id, pin.number));
      const level = netLevels[pinNet];
      if (level === undefined || level === 'Z') {
        floatList.push(pin.number);
      }
    }
    floatingPins[ic.id] = floatList;
    if (floatList.length > 0) {
      warnings.push({
        id: `floating:${ic.id}`,
        type: 'FLOATING_INPUT',
        icId: ic.id,
        message: `${ic.type} (${ic.id}): Floating input pin(s) ${floatList.join(', ')} (reading HIGH).`,
      });
    }
  }

  // Detect output contention
  const contentionNets: number[] = railShorted ? [vccNet] : [];
  for (const [net, drivers] of outputDrivers.entries()) {
    const shortedToSource = fixedSources.has(net);
    if (drivers.length >= 2 || shortedToSource) {
      if (!contentionNets.includes(net)) {
        contentionNets.push(net);
      }
      const driverDesc = drivers.map((d) => `${d.icId} pin ${d.pin}`).join(', ');
      warnings.push({
        id: `contention:${net}`,
        type: 'CONTENTION',
        net,
        message: shortedToSource
          ? `Contention: Output (${driverDesc}) connected directly to a power/switch source.`
          : `Contention: Multiple outputs driving the same net (${driverDesc}).`,
      });
    }
  }

  const ledStates: boolean[] = [
    netLevels[find('term:led:0')] === 'HIGH',
    netLevels[find('term:led:1')] === 'HIGH',
    netLevels[find('term:led:2')] === 'HIGH',
    netLevels[find('term:led:3')] === 'HIGH',
    netLevels[find('term:led:4')] === 'HIGH',
    netLevels[find('term:led:5')] === 'HIGH',
  ];

  return {
    netLevels,
    nodeToNet,
    ledStates,
    icPowered,
    icStates,
    floatingPins,
    contentionNets,
    oscillation,
    warnings,
    clockLevels,
    clockEdges,
  };
}
