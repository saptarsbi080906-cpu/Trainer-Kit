import type { ICState, LogicLevel } from '../engine/types.ts';
import type { IcInfo } from '../data/icInfo.ts';

interface IcDiagramProps {
  info: IcInfo;
  pinLevels?: Record<number, LogicLevel>;
  icState?: ICState;
  floatingPins?: number[];
  timing?: { signals: string[]; samples: Array<Record<string, LogicLevel>> };
}

function pinNum(info: IcInfo, name: string): number | null {
  const p = info.pinout.find((x) => x.name === name);
  return p ? p.pin : null;
}

function isFloating(pin: number, floatingPins: number[] | undefined): boolean {
  return Boolean(floatingPins?.includes(pin));
}

function levelColor(level: LogicLevel, floating: boolean): string {
  if (floating) return '#f59e0b';
  if (level === 'HIGH') return '#06b6d4';
  return '#64748b';
}

// DIP package body: dark body, slate border, pin-1 indicator dot.
function DipBody({ x, y, w, h, pin1 }: { x: number; y: number; w: number; h: number; pin1?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} fill="#020617" stroke="#475569" strokeWidth="2" />
      {pin1 && <circle cx={x + 12} cy={y + 12} r={3} fill="#06b6d4" />}
      <path d={`M ${x + 6} ${y + 6} L ${x + w - 6} ${y + 6}`} stroke="#334155" strokeWidth="1" opacity={0.4} />
    </g>
  );
}

// A real wire trace with rounded joints.
function trace(x1: number, y1: number, x2: number, y2: number, color: string) {
  return (
    <path d={`M ${x1} ${y1} L ${x2} ${y1} L ${x2} ${y2}`} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  );
}

function PinDot({ x, y, color }: { x: number; y: number; color: string }) {
  return <circle cx={x} cy={y} r={3} fill={color} stroke="#020617" strokeWidth="0.8" />;
}

// ANSI/IEEE distinctive gate symbols.
function gateSymbol({ x, y, w, h, gate }: { x: number; y: number; w: number; h: number; gate: string }) {
  const inv = gate === 'NAND' || gate === 'NOR' || gate === 'NOT';
  const isNot = gate === 'NOT';
  const isXor = gate === 'XOR';
  return (
    <g>
      <path
        d={
          isNot
            ? `M ${x} ${y} L ${x + w * 0.6} ${y - h / 2} L ${x + w} ${y} L ${x + w * 0.6} ${y + h / 2} Z`
            : isXor
              ? `M ${x} ${y} L ${x + w * 0.3} ${y - h / 2} L ${x + w * 0.3} ${y + h / 2} Z M ${x + w * 0.3} ${y - h / 2} L ${x + w * 0.85} ${y} L ${x + w * 0.3} ${y + h / 2} Z`
              : `M ${x} ${y} L ${x + w * 0.5} ${y - h / 2} L ${x + w * 0.85} ${y} L ${x + w * 0.5} ${y + h / 2} Z`
        }
        fill="none"
        stroke="#cbd5e1"
        strokeWidth="2"
      />
      {inv && <circle cx={x + w * 0.92} cy={y} r={6} fill="none" stroke="#cbd5e1" strokeWidth="2" />}
      {isXor && (
        <path d={`M ${x + w * 0.28} ${y - h / 2 + 5} A ${h / 2 - 5} ${h / 2 - 5} 0 0 1 ${x + w * 0.28} ${y + h / 2 - 5}`} fill="none" stroke="#cbd5e1" strokeWidth="2" />
      )}
    </g>
  );
}

export function QuadGateDiagram({
  info,
  pinLevels,
  floatingPins,
}: IcDiagramProps) {
  const gate = info.diagram.gate ?? 'AND';
  const fp = floatingPins ?? [];
  const g1a = pinNum(info, '1A');
  const g1b = pinNum(info, '1B');
  const g1y = pinNum(info, '1Y');
  const g2a = pinNum(info, '2A');
  const g2b = pinNum(info, '2B');
  const g2y = pinNum(info, '2Y');
  const g3a = pinNum(info, '3A');
  const g3b = pinNum(info, '3B');
  const g3y = pinNum(info, '3Y');
  const g4a = pinNum(info, '4A');
  const g4b = pinNum(info, '4B');
  const g4y = pinNum(info, '4Y');
  const gates = [
    { i: 0, a: g1a, b: g1b, y: g1y },
    { i: 1, a: g2a, b: g2b, y: g2y },
    { i: 2, a: g3a, b: g3b, y: g3y },
    { i: 3, a: g4a, b: g4b, y: g4y },
  ];
  const cx = 210;
  const gateW = 56;
  const gateH = 48;
  const gap = 64;
  const startY = 44;
  const pinLvl = (pin: number | null): LogicLevel => {
    if (!pin || !pinLevels) return 'Z';
    return pinLevels[pin] ?? 'Z';
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="420" height="360" viewBox="0 0 420 360" className="text-slate-500">
        <defs>
          <marker id="arrowQg" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
            <polygon points="0 0, 9 4.5, 0 9" fill="#06b6d4" />
          </marker>
        </defs>
        <DipBody x={40} y={14} w={340} h={290} pin1={true} />
        <text x={210} y={32} textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="800" fill="#94a3b8">14-PIN DIP</text>
        {gates.map((g, gi) => {
          const y = startY + gi * gap;
          const aPin = g.a ?? 0;
          const bPin = g.b ?? 0;
          const yPin = g.y ?? 0;
          const aLvl = pinLvl(aPin);
          const bLvl = pinLvl(bPin);
          const yLvl = pinLvl(yPin);
          const aFloat = isFloating(aPin, fp);
          const bFloat = isFloating(bPin, fp);
          const yFloat = isFloating(yPin, fp);
          const ac = levelColor(aLvl, aFloat);
          const bc = levelColor(bLvl, bFloat);
          const yc = levelColor(yLvl, yFloat);
          return (
            <g key={gi}>
              <g>
                {trace(aPin ? 80 : 90, y - 14, cx - 28, y - 14, ac)}
                <PinDot x={80} y={y - 14} color={ac} />
                <text x={74} y={y - 10} textAnchor="end" fontSize="9" fontFamily="monospace" fill={ac} fontWeight="700">{aPin}</text>
                <text x={80} y={y - 24} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">A</text>
                {trace(bPin ? 80 : 90, y + 14, cx - 28, y + 14, bc)}
                <PinDot x={80} y={y + 14} color={bc} />
                <text x={74} y={y + 18} textAnchor="end" fontSize="9" fontFamily="monospace" fill={bc} fontWeight="700">{bPin}</text>
                <text x={80} y={y + 24} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">B</text>
              </g>
              <g transform={`translate(${cx},${y})`}>
                {gateSymbol({ x: 0, y: 0, w: gateW, h: gateH, gate })}
              </g>
              <g>
                {trace(cx + gateW * 0.92, y, cx + gateW + 44, y, yc)}
                <PinDot x={cx + gateW + 44} y={y} color={yc} />
                <text x={cx + gateW + 50} y={y + 4} fontSize="9" fontFamily="monospace" fill={yc} fontWeight="700">{yPin}</text>
                <text x={cx + gateW + 50} y={y + 14} fontSize="8" fontFamily="monospace" fill="#64748b">Y</text>
              </g>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-slate-500 text-center tracking-tight">{gate} gates · pin numbers from IC pinout</p>
    </div>
  );
}

function DffDiagram({
  info,
  pinLevels,
  icState,
  floatingPins,
  timing,
}: IcDiagramProps) {
  const d = pinNum(info, 'D1') ?? pinNum(info, 'D') ?? 2;
  const clk = pinNum(info, 'CLK1') ?? pinNum(info, 'CLK') ?? 3;
  const pre = pinNum(info, 'PRE1') ?? pinNum(info, 'PRE') ?? 4;
  const clr = pinNum(info, 'CLR1') ?? pinNum(info, 'CLR') ?? 1;
  const q = pinNum(info, 'Q1') ?? pinNum(info, 'Q') ?? 5;
  const qb = pinNum(info, 'Q1bar') ?? pinNum(info, 'Qbar') ?? 6;
  const fp = floatingPins ?? [];

  const cx = 210;
  const cy = 160;
  const bw = 130;
  const bh = 110;

  const qVal = icState?.['ff1_q'] === 'HIGH' ? 'HIGH' : 'LOW';
  const qFloat = isFloating(q, fp);
  const qLvl = pinLevels?.[q] ?? 'Z';

  const pinLvl = (pin: number | null): LogicLevel => {
    if (!pin || !pinLevels) return 'Z';
    return pinLevels[pin] ?? 'Z';
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="420" height="340" viewBox="0 0 420 340" className="text-slate-500">
        <defs>
          <marker id="arrowDf" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
            <polygon points="0 0, 9 4.5, 0 9" fill="#06b6d4" />
          </marker>
        </defs>
        <DipBody x={cx - bw / 2} y={cy - bh / 2} w={bw} h={bh} pin1={true} />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize="14"
          fontFamily="monospace"
          fontWeight="800"
          fill={levelColor(qLvl, qFloat)}
        >
          Q = {qVal}
        </text>
        {/* D input */}
        <g>
          {trace(cx - bw / 2 - 60, cy - 22, cx - bw / 2, cy - 22, levelColor(pinLvl(d), isFloating(d, fp)))}
          <PinDot x={cx - bw / 2 - 60} y={cy - 22} color={levelColor(pinLvl(d), isFloating(d, fp))} />
          <text x={cx - bw / 2 - 66} y={cy - 18} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(d), isFloating(d, fp))} fontWeight="700">{d}</text>
          <text x={cx - bw / 2 - 60} y={cy - 32} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">D</text>
          {/* CLK input */}
          {trace(cx - bw / 2 - 60, cy + 22, cx - bw / 2, cy + 22, levelColor(pinLvl(clk), isFloating(clk, fp)))}
          <PinDot x={cx - bw / 2 - 60} y={cy + 22} color={levelColor(pinLvl(clk), isFloating(clk, fp))} />
          <text x={cx - bw / 2 - 66} y={cy + 26} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clk), isFloating(clk, fp))} fontWeight="700">{clk}</text>
          <text x={cx - bw / 2 - 60} y={cy + 32} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">CLK</text>
        </g>
        {/* PRE / CLR */}
        {pre && (
          <g>
            {trace(cx - 30, cy - bh / 2 - 50, cx - 30, cy - bh / 2 - 14, levelColor(pinLvl(pre), isFloating(pre, fp)))}
            <PinDot x={cx - 30} y={cy - bh / 2 - 50} color={levelColor(pinLvl(pre), isFloating(pre, fp))} />
            <text x={cx - 36} y={cy - bh / 2 - 54} textAnchor="middle" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(pre), isFloating(pre, fp))} fontWeight="700">{pre}</text>
            <text x={cx - 30} y={cy - bh / 2 - 58} textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#64748b">PRE</text>
          </g>
        )}
        {clr && (
          <g>
            {trace(cx + 30, cy - bh / 2 - 50, cx + 30, cy - bh / 2 - 14, levelColor(pinLvl(clr), isFloating(clr, fp)))}
            <PinDot x={cx + 30} y={cy - bh / 2 - 50} color={levelColor(pinLvl(clr), isFloating(clr, fp))} />
            <text x={cx + 36} y={cy - bh / 2 - 54} textAnchor="middle" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clr), isFloating(clr, fp))} fontWeight="700">{clr}</text>
            <text x={cx + 30} y={cy - bh / 2 - 58} textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#64748b">CLR</text>
          </g>
        )}
        {/* Q / Qbar outputs */}
        <g>
          {trace(cx + bw / 2, cy - 22, cx + bw / 2 + 60, cy - 22, levelColor(qLvl, qFloat))}
          <PinDot x={cx + bw / 2 + 60} y={cy - 22} color={levelColor(qLvl, qFloat)} />
          <text x={cx + bw / 2 + 66} y={cy - 18} fontSize="10" fontFamily="monospace" fill={levelColor(qLvl, qFloat)} fontWeight="700">{q}</text>
          <text x={cx + bw / 2 + 66} y={cy - 8} fontSize="8" fontFamily="monospace" fill="#64748b">Q</text>
          {trace(cx + bw / 2, cy + 22, cx + bw / 2 + 60, cy + 22, levelColor(pinLvl(qb), isFloating(qb, fp)))}
          <PinDot x={cx + bw / 2 + 60} y={cy + 22} color={levelColor(pinLvl(qb), isFloating(qb, fp))} />
          <text x={cx + bw / 2 + 66} y={cy + 26} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(qb), isFloating(qb, fp))} fontWeight="700">{qb}</text>
          <text x={cx + bw / 2 + 66} y={cy + 36} fontSize="8" fontFamily="monospace" fill="#64748b">Q̄</text>
        </g>
      </svg>
      <p className="text-xs text-slate-400 text-center">Captures D on the rising edge · PRE/CLR active-low</p>
      {timing && <TimingTraces timing={timing} />}
    </div>
  );
}

function JkDiagram({
  info,
  pinLevels,
  icState,
  floatingPins,
  timing,
}: IcDiagramProps) {
  const j1 = pinNum(info, '1J') ?? pinNum(info, 'J1') ?? 5;
  const k1 = pinNum(info, '1K') ?? pinNum(info, 'K1') ?? 6;
  const clk1 = pinNum(info, '1CLK') ?? pinNum(info, 'CLK1') ?? 2;
  const pre1 = pinNum(info, '1PRE') ?? pinNum(info, 'PRE1') ?? null;
  const clr1 = pinNum(info, '1CLR') ?? pinNum(info, 'CLR1') ?? 1;
  const q1 = pinNum(info, '1Q') ?? pinNum(info, 'Q1') ?? 3;
  const qb1 = pinNum(info, '1Qbar') ?? pinNum(info, 'Q1bar') ?? 4;

  const j2 = pinNum(info, '2J') ?? pinNum(info, 'J2') ?? 11;
  const k2 = pinNum(info, '2K') ?? pinNum(info, 'K2') ?? 10;
  const clk2 = pinNum(info, '2CLK') ?? pinNum(info, 'CLK2') ?? 12;
  const pre2 = pinNum(info, '2PRE') ?? pinNum(info, 'PRE2') ?? 13;
  const clr2 = pinNum(info, '2CLR') ?? pinNum(info, 'CLR2') ?? null;
  const q2 = pinNum(info, '2Q') ?? pinNum(info, 'Q2') ?? 9;
  const qb2 = pinNum(info, '2Qbar') ?? pinNum(info, 'Q2bar') ?? 8;

  const fp = floatingPins ?? [];

  const q1Val = icState?.['ff1_q'] === 'HIGH' ? 'HIGH' : 'LOW';
  const q2Val = icState?.['ff2_q'] === 'HIGH' ? 'HIGH' : 'LOW';

  const pinLvl = (pin: number | null): LogicLevel => {
    if (!pin || !pinLevels) return 'Z';
    return pinLevels[pin] ?? 'Z';
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="420" height="340" viewBox="0 0 420 340" className="text-slate-500">
        <defs>
          <marker id="arrowJk" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
            <polygon points="0 0, 9 4.5, 0 9" fill="#06b6d4" />
          </marker>
        </defs>
        <DipBody x={50} y={40} w={130} h={110} pin1={true} />
        <text x={115} y={92} textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="800" fill={levelColor(pinLvl(q1), isFloating(q1, fp))}>FF1 Q = {q1Val}</text>
        <DipBody x={240} y={40} w={130} h={110} pin1={false} />
        <text x={305} y={92} textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="800" fill={levelColor(pinLvl(q2), isFloating(q2, fp))}>FF2 Q = {q2Val}</text>
        <g>
          {trace(0, 66, 50, 66, levelColor(pinLvl(j1), isFloating(j1, fp)))}
          <PinDot x={0} y={66} color={levelColor(pinLvl(j1), isFloating(j1, fp))} />
          <text x={-6} y={70} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(j1), isFloating(j1, fp))} fontWeight="700">{j1}</text>
          <text x={0} y={56} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">J</text>
          {trace(0, 100, 50, 100, levelColor(pinLvl(k1), isFloating(k1, fp)))}
          <PinDot x={0} y={100} color={levelColor(pinLvl(k1), isFloating(k1, fp))} />
          <text x={-6} y={104} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(k1), isFloating(k1, fp))} fontWeight="700">{k1}</text>
          <text x={0} y={116} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">K</text>
        </g>
        <g>
          {trace(115, 150, 115, 186, levelColor(pinLvl(clk1), isFloating(clk1, fp)))}
          <PinDot x={115} y={150} color={levelColor(pinLvl(clk1), isFloating(clk1, fp))} />
          <text x={115} y={190} textAnchor="middle" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clk1), isFloating(clk1, fp))} fontWeight="700">{clk1}</text>
          <text x={115} y={156} textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#64748b">CLK</text>
        </g>
        <g>
          {trace(180, 66, 230, 66, levelColor(pinLvl(q1), isFloating(q1, fp)))}
          <PinDot x={180} y={66} color={levelColor(pinLvl(q1), isFloating(q1, fp))} />
          <text x={236} y={70} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(q1), isFloating(q1, fp))} fontWeight="600">{q1}</text>
          <text x={236} y={80} fontSize="9" fontFamily="monospace" fill="#94a3b8">Q</text>
          {trace(180, 100, 230, 100, levelColor(pinLvl(qb1), isFloating(qb1, fp)))}
          <PinDot x={180} y={100} color={levelColor(pinLvl(qb1), isFloating(qb1, fp))} />
          <text x={236} y={104} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(qb1), isFloating(qb1, fp))} fontWeight="600">{qb1}</text>
          <text x={236} y={116} fontSize="8" fontFamily="monospace" fill="#64748b">Q̄</text>
        </g>
        <g>
          {trace(190, 66, 240, 66, levelColor(pinLvl(j2), isFloating(j2, fp)))}
          <PinDot x={190} y={66} color={levelColor(pinLvl(j2), isFloating(j2, fp))} />
          <text x={184} y={70} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(j2), isFloating(j2, fp))} fontWeight="700">{j2}</text>
          <text x={190} y={56} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">J</text>
          {trace(190, 100, 240, 100, levelColor(pinLvl(k2), isFloating(k2, fp)))}
          <PinDot x={190} y={100} color={levelColor(pinLvl(k2), isFloating(k2, fp))} />
          <text x={184} y={104} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(k2), isFloating(k2, fp))} fontWeight="700">{k2}</text>
          <text x={190} y={116} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">K</text>
        </g>
        <g>
          {trace(305, 150, 305, 186, levelColor(pinLvl(clk2), isFloating(clk2, fp)))}
          <PinDot x={305} y={150} color={levelColor(pinLvl(clk2), isFloating(clk2, fp))} />
          <text x={305} y={190} textAnchor="middle" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clk2), isFloating(clk2, fp))} fontWeight="700">{clk2}</text>
          <text x={305} y={156} textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#64748b">CLK</text>
        </g>
        <g>
          {trace(370, 66, 420, 66, levelColor(pinLvl(q2), isFloating(q2, fp)))}
          <PinDot x={370} y={66} color={levelColor(pinLvl(q2), isFloating(q2, fp))} />
          <text x={426} y={70} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(q2), isFloating(q2, fp))} fontWeight="600">{q2}</text>
          <text x={426} y={80} fontSize="9" fontFamily="monospace" fill="#94a3b8">Q</text>
          {trace(370, 100, 420, 100, levelColor(pinLvl(qb2), isFloating(qb2, fp)))}
          <PinDot x={370} y={100} color={levelColor(pinLvl(qb2), isFloating(qb2, fp))} />
          <text x={426} y={104} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(qb2), isFloating(qb2, fp))} fontWeight="600">{qb2}</text>
          <text x={426} y={116} fontSize="8" fontFamily="monospace" fill="#64748b">Q̄</text>
        </g>
        {pre1 && (
          <g>
            {trace(50, 20, 50, 54, levelColor(pinLvl(pre1), isFloating(pre1, fp)))}
            <PinDot x={50} y={20} color={levelColor(pinLvl(pre1), isFloating(pre1, fp))} />
            <text x={44} y={14} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(pre1), isFloating(pre1, fp))} fontWeight="600">{pre1}</text>
            <text x={44} y={6} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">PRE</text>
          </g>
        )}
        {clr1 && (
          <g>
            {trace(180, 20, 180, 54, levelColor(pinLvl(clr1), isFloating(clr1, fp)))}
            <PinDot x={180} y={20} color={levelColor(pinLvl(clr1), isFloating(clr1, fp))} />
            <text x={186} y={14} textAnchor="start" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clr1), isFloating(clr1, fp))} fontWeight="600">{clr1}</text>
            <text x={186} y={6} textAnchor="start" fontSize="9" fontFamily="monospace" fill="#94a3b8">CLR</text>
          </g>
        )}
        {pre2 && (
          <g>
            {trace(370, 20, 370, 54, levelColor(pinLvl(pre2), isFloating(pre2, fp)))}
            <PinDot x={370} y={20} color={levelColor(pinLvl(pre2), isFloating(pre2, fp))} />
            <text x={376} y={14} textAnchor="start" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(pre2), isFloating(pre2, fp))} fontWeight="600">{pre2}</text>
            <text x={376} y={6} textAnchor="start" fontSize="9" fontFamily="monospace" fill="#94a3b8">PRE</text>
          </g>
        )}
        {clr2 && (
          <g>
            <line x1={240} y1={20} x2={240} y2={40} stroke={levelColor(pinLvl(clr2), isFloating(clr2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
            <text x={234} y={14} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clr2), isFloating(clr2, fp))} fontWeight="600">{clr2}</text>
            <text x={234} y={6} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">CLR</text>
          </g>
        )}
      </svg>
      <p className="text-xs text-slate-400 text-center">Negative-edge triggered · PRE/CLR active-low · Tie J=K for T flip-flop</p>
      {timing && <TimingTraces timing={timing} />}
    </div>
  );
}
function DecadeCounterDiagram({
  info,
  pinLevels,
  icState,
  floatingPins,
  timing,
}: IcDiagramProps) {
  const cka = pinNum(info, 'CKA') ?? 14;
  const ckb = pinNum(info, 'CKB') ?? 1;
  const qa = pinNum(info, 'QA') ?? 12;
  const qb = pinNum(info, 'QB') ?? 9;
  const qc = pinNum(info, 'QC') ?? 8;
  const qd = pinNum(info, 'QD') ?? 11;
  const fp = floatingPins ?? [];

  const cx = 210;
  const cy = 160;

  const qaOn = icState?.['7490_qa'] === 'HIGH';
  const qbOn = icState?.['7490_qb'] === 'HIGH';
  const qcOn = icState?.['7490_qc'] === 'HIGH';
  const qdOn = icState?.['7490_qd'] === 'HIGH';
  const count = (qdOn ? 8 : 0) + (qcOn ? 4 : 0) + (qbOn ? 2 : 0) + (qaOn ? 1 : 0);

  const pinLvl = (pin: number | null): LogicLevel => {
    if (!pin || !pinLevels) return 'Z';
    return pinLevels[pin] ?? 'Z';
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="420" height="340" viewBox="0 0 420 340" className="text-slate-500">
        <defs>
          <marker
            id="arrow3"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#64748b" />
          </marker>
        </defs>
        <rect
          x={cx - 130}
          y={cy - 40}
          width={100}
          height={80}
          rx={6}
          fill="#020617"
          stroke="#475569"
          strokeWidth="2"
        />
        <text x={cx - 80} y={cy + 5} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">
          ÷2
        </text>
        <line
          x1={cx - 130 - 50}
          y1={cy}
          x2={cx - 130}
          y2={cy}
          stroke={levelColor(pinLvl(cka), isFloating(cka, fp))}
          strokeWidth="2"
          marker-end="url(#arrow3)"
        />
        <text
          x={cx - 130 - 56}
          y={cy + 4}
          textAnchor="end"
          fontSize="10"
          fontFamily="monospace"
          fill={levelColor(pinLvl(cka), isFloating(cka, fp))}
          fontWeight="600"
        >
          {cka}
        </text>
        <text x={cx - 130 - 50} y={cy - 8} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">
          CKA
        </text>
        <line
          x1={cx - 30}
          y1={cy}
          x2={cx - 30 + 50}
          y2={cy}
          stroke={levelColor(pinLvl(qa), isFloating(qa, fp))}
          strokeWidth="2"
          marker-end="url(#arrow3)"
        />
        <text
          x={cx - 30 + 56}
          y={cy + 4}
          fontSize="10"
          fontFamily="monospace"
          fill={levelColor(pinLvl(qa), isFloating(qa, fp))}
          fontWeight="600"
        >
          {qa}
        </text>
        <text x={cx - 30 + 56} y={cy + 14} fontSize="9" fontFamily="monospace" fill="#94a3b8">
          QA
        </text>
        <rect
          x={cx + 30}
          y={cy - 55}
          width={100}
          height={110}
          rx={6}
          fill="#020617"
          stroke="#475569"
          strokeWidth="2"
        />
        <text x={cx + 80} y={cy + 5} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">
          ÷5
        </text>
        <line
          x1={cx - 30 + 5}
          y1={cy - 22}
          x2={cx + 30}
          y2={cy - 22}
          stroke={levelColor(pinLvl(ckb), isFloating(ckb, fp))}
          strokeWidth="2"
          marker-end="url(#arrow3)"
        />
        <text
          x={cx - 30 + 5 - 6}
          y={cy - 18}
          textAnchor="end"
          fontSize="10"
          fontFamily="monospace"
          fill={levelColor(pinLvl(ckb), isFloating(ckb, fp))}
          fontWeight="600"
        >
          {ckb}
        </text>
        <text x={cx - 30 + 5} y={cy - 30} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">
          CKB
        </text>
        <g>
          {[
            { pin: qb, name: 'QB', dy: -22 },
            { pin: qc, name: 'QC', dy: 0 },
            { pin: qd, name: 'QD', dy: 22 },
          ].map((o) => (
            <g key={o.name}>
              <line
                x1={cx + 130}
                y1={cy + o.dy}
                x2={cx + 130 + 50}
                y2={cy + o.dy}
                stroke={levelColor(pinLvl(o.pin), isFloating(o.pin, fp))}
                strokeWidth="2"
                marker-end="url(#arrow3)"
              />
              <text
                x={cx + 130 + 56}
                y={cy + o.dy + 4}
                fontSize="10"
                fontFamily="monospace"
                fill={levelColor(pinLvl(o.pin), isFloating(o.pin, fp))}
                fontWeight="600"
              >
                {o.pin}
              </text>
              <text
                x={cx + 130 + 56}
                y={cy + o.dy + 14}
                fontSize="9"
                fontFamily="monospace"
                fill="#94a3b8"
              >
                {o.name}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <div className="flex flex-col items-center gap-2">
        <span className="text-3xl font-mono font-bold text-slate-100">
          Count: {count}
        </span>
        <div className="flex gap-4 text-xs font-mono">
          <span className="text-slate-400">QD</span>
          <span className="text-slate-400">QC</span>
          <span className="text-slate-400">QB</span>
          <span className="text-slate-400">QA</span>
        </div>
        <div className="flex gap-4 text-sm font-mono font-bold">
          <span className={levelColor(qdOn ? 'HIGH' : 'LOW', isFloating(qd, fp))}>
            {qdOn ? '1' : '0'}
          </span>
          <span className={levelColor(qcOn ? 'HIGH' : 'LOW', isFloating(qc, fp))}>
            {qcOn ? '1' : '0'}
          </span>
          <span className={levelColor(qbOn ? 'HIGH' : 'LOW', isFloating(qb, fp))}>
            {qbOn ? '1' : '0'}
          </span>
          <span className={levelColor(qaOn ? 'HIGH' : 'LOW', isFloating(qa, fp))}>
            {qaOn ? '1' : '0'}
          </span>
        </div>
      </div>
      <p className="text-xs text-slate-400 text-center">Both clock inputs trigger on the falling edge</p>
      {timing && <TimingTraces timing={timing} />}
    </div>
  );
}

function TimingTraces({ timing }: { timing: { signals: string[]; samples: Array<Record<string, LogicLevel>> } }) {
  const { signals, samples } = timing;
  const width = 420;
  const height = 200;
  const laneH = 28;
  const laneGap = 8;
  const topPad = 24;
  const leftPad = 56;
  const rightPad = 24;

  const n = samples.length;
  if (n === 0) return null;

  // X mapping: sample i -> x position, newest at right edge
  const xFor = (i: number) => leftPad + (i / Math.max(n - 1, 1)) * (width - leftPad - rightPad);

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={width} height={height} className="text-slate-500">
        <defs>
          <marker
            id="tarrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#64748b" />
          </marker>
        </defs>
        {/* Signal labels */}
        {signals.map((sig, si) => {
          const y = topPad + si * (laneH + laneGap) + laneH / 2;
          return (
            <g key={sig}>
              <text
                x={leftPad - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill="#94a3b8"
                fontWeight="600"
              >
                {sig}
              </text>
            </g>
          );
        })}
        {/* Traces */}
        {signals.map((sig, si) => {
          const laneY = topPad + si * (laneH + laneGap);
          const laneBottom = laneY + laneH;
          const samplesForSig = samples.map((s) => s[sig] ?? 'Z');
          return (
            <g key={sig}>
              {/* Draw step line */}
              {samplesForSig.map((level, i) => {
                const x = xFor(i);
                const isHigh = level === 'HIGH';
                const y = isHigh ? laneY : laneBottom;
                const color = level === 'HIGH' ? '#10b981' : level === 'LOW' ? '#64748b' : '#f59e0b';
                return (
                  <rect
                    key={i}
                    x={x}
                    y={y}
                    width={i < n - 1 ? xFor(i + 1) - x : rightPad}
                    height={laneH}
                    fill={color}
                    opacity={0.85}
                  />
                );
              })}
              {/* Vertical transitions */}
              {samplesForSig.map((_, i) => {
                if (i === n - 1) return null;
                const prev = samplesForSig[i];
                const curr = samplesForSig[i + 1];
                if (prev === curr) return null;
                const x = xFor(i + 1);
                const y1 = prev === 'HIGH' ? laneY : laneBottom;
                const y2 = curr === 'HIGH' ? laneY : laneBottom;
                return (
                  <line
                    key={`t-${i}`}
                    x1={x}
                    y1={y1}
                    x2={x}
                    y2={y2}
                    stroke="#64748b"
                    strokeWidth="1.5"
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-slate-500 text-center tracking-tight">
        Last {n} samples (newest → right)
      </p>
    </div>
  );
}

// Triple 3-input gate diagram (e.g. 7410). Gates stacked vertically with
// three inputs (A, B, C) on the left and one output (Y) on the right.
function TripleGateDiagram({
  info,
  pinLevels,
  floatingPins,
}: IcDiagramProps) {
  const gate = info.diagram.gate ?? 'NAND';
  const fp = floatingPins ?? [];
  const g1a = pinNum(info, '1A');
  const g1b = pinNum(info, '1B');
  const g1c = pinNum(info, '1C');
  const g1y = pinNum(info, '1Y');
  const g2a = pinNum(info, '2A');
  const g2b = pinNum(info, '2B');
  const g2c = pinNum(info, '2C');
  const g2y = pinNum(info, '2Y');
  const g3a = pinNum(info, '3A');
  const g3b = pinNum(info, '3B');
  const g3c = pinNum(info, '3C');
  const g3y = pinNum(info, '3Y');
  const gates = [
    { i: 0, a: g1a, b: g1b, c: g1c, y: g1y },
    { i: 1, a: g2a, b: g2b, c: g2c, y: g2y },
    { i: 2, a: g3a, b: g3b, c: g3c, y: g3y },
  ];
  const cx = 210;
  const gateW = 56;
  const gateH = 48;
  const gap = 104;
  const startY = 68;
  const pinLvl = (pin: number | null): LogicLevel => {
    if (!pin || !pinLevels) return 'Z';
    return pinLevels[pin] ?? 'Z';
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="420" height="360" viewBox="0 0 420 360" className="text-slate-500">
        <defs>
          <marker id="arrowTg" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
            <polygon points="0 0, 9 4.5, 0 9" fill="#06b6d4" />
          </marker>
        </defs>
        <DipBody x={40} y={14} w={340} h={290} pin1={true} />
        <text x={210} y={32} textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="800" fill="#94a3b8">
          14-PIN DIP
        </text>
        {/* GND (pin 7) and VCC (pin 14) labels on the body sides */}
        <text x={46} y={184} fontSize="9" fontFamily="monospace" fill="#64748b">7 GND</text>
        <text x={374} y={184} fontSize="9" fontFamily="monospace" textAnchor="end" fill="#64748b">
          14 VCC
        </text>
        {gates.map((g, gi) => {
          const y = startY + gi * gap;
          const aPin = g.a ?? 0;
          const bPin = g.b ?? 0;
          const cPin = g.c ?? 0;
          const yPin = g.y ?? 0;
          const aLvl = pinLvl(aPin);
          const bLvl = pinLvl(bPin);
          const cLvl = pinLvl(cPin);
          const yLvl = pinLvl(yPin);
          const aFloat = isFloating(aPin, fp);
          const bFloat = isFloating(bPin, fp);
          const cFloat = isFloating(cPin, fp);
          const yFloat = isFloating(yPin, fp);
          const ac = levelColor(aLvl, aFloat);
          const bc = levelColor(bLvl, bFloat);
          const cc = levelColor(cLvl, cFloat);
          const yc = levelColor(yLvl, yFloat);
          return (
            <g key={gi}>
              {/* Inputs A, B, C stacked on the left of the gate */}
              <g>
                {trace(aPin ? 80 : 90, y - 24, cx - 28, y - 24, ac)}
                <PinDot x={80} y={y - 24} color={ac} />
                <text x={74} y={y - 20} textAnchor="end" fontSize="9" fontFamily="monospace" fill={ac} fontWeight="700">{aPin}</text>
                <text x={80} y={y - 34} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">A</text>
                {trace(bPin ? 80 : 90, y, cx - 28, y, bc)}
                <PinDot x={80} y={y} color={bc} />
                <text x={74} y={y + 4} textAnchor="end" fontSize="9" fontFamily="monospace" fill={bc} fontWeight="700">{bPin}</text>
                <text x={80} y={y - 10} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">B</text>
                {trace(cPin ? 80 : 90, y + 24, cx - 28, y + 24, cc)}
                <PinDot x={80} y={y + 24} color={cc} />
                <text x={74} y={y + 28} textAnchor="end" fontSize="9" fontFamily="monospace" fill={cc} fontWeight="700">{cPin}</text>
                <text x={80} y={y + 14} textAnchor="end" fontSize="8" fontFamily="monospace" fill="#64748b">C</text>
              </g>
              <g transform={`translate(${cx},${y})`}>
                {gateSymbol({ x: 0, y: 0, w: gateW, h: gateH, gate })}
              </g>
              <g>
                {trace(cx + gateW * 0.92, y, cx + gateW + 44, y, yc)}
                <PinDot x={cx + gateW + 44} y={y} color={yc} />
                <text x={cx + gateW + 50} y={y + 4} fontSize="9" fontFamily="monospace" fill={yc} fontWeight="700">{yPin}</text>
                <text x={cx + gateW + 50} y={y + 14} fontSize="8" fontFamily="monospace" fill="#64748b">Y</text>
              </g>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-slate-500 text-center tracking-tight">{gate} gates · pin numbers from IC pinout</p>
    </div>
  );
}

export function IcDiagram({ info, pinLevels, icState, floatingPins, timing }: IcDiagramProps) {
  const kind = info.diagram.kind;
  if (kind === 'quad-gate') return <QuadGateDiagram info={info} pinLevels={pinLevels} floatingPins={floatingPins} />;
  if (kind === 'triple-gate') return <TripleGateDiagram info={info} pinLevels={pinLevels} floatingPins={floatingPins} />;
  if (kind === 'dff') return <DffDiagram info={info} pinLevels={pinLevels} icState={icState} floatingPins={floatingPins} timing={timing} />;
  if (kind === 'decade-counter') return <DecadeCounterDiagram info={info} pinLevels={pinLevels} icState={icState} floatingPins={floatingPins} timing={timing} />;
  if (kind === 'jkff') return <JkDiagram info={info} pinLevels={pinLevels} icState={icState} floatingPins={floatingPins} timing={timing} />;
  return <div className="text-slate-500 text-sm">Diagram not available</div>;
}
