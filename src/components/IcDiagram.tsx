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
  if (level === 'HIGH') return '#10b981';
  return '#64748b';
}

function gateBody(x: number, y: number, w: number, h: number, gate: string) {
  const inv = gate === 'NAND' || gate === 'NOR' || gate === 'NOT';
  const isNot = gate === 'NOT';
  const isXor = gate === 'XOR';
  return (
    <g>
      {/* Gate body */}
      <path
        d={
          isNot
            ? `M ${x} ${y} L ${x + w * 0.5} ${y - h / 2} L ${x + w} ${y} L ${x + w * 0.5} ${y + h / 2} Z`
            : isXor
              ? `M ${x} ${y} L ${x + w * 0.35} ${y - h / 2} L ${x + w * 0.35} ${y + h / 2} Z
                 M ${x + w * 0.35} ${y - h / 2} L ${x + w} ${y} L ${x + w * 0.35} ${y + h / 2} Z`
              : `M ${x} ${y} L ${x + w * 0.5} ${y - h / 2} L ${x + w * 0.85} ${y} L ${x + w * 0.5} ${y + h / 2} Z`
        }
        fill="none"
        stroke="#64748b"
        strokeWidth="1.5"
      />
      {/* Inversion bubble */}
      {inv && (
        <circle cx={x + w * 0.95} cy={y} r={5} fill="none" stroke="#64748b" strokeWidth="1.5" />
      )}
      {/* XOR extra curve */}
      {isXor && (
        <path
          d={`M ${x + w * 0.3} ${y - h / 2 + 4} A ${h / 2 - 4} ${h / 2 - 4} 0 0 1 ${x + w * 0.3} ${y + h / 2 - 4}`}
          fill="none"
          stroke="#64748b"
          strokeWidth="1.5"
        />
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

  // Pin lookups from real pinout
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

  const cx = 160;
  const gateW = 52;
  const gateH = 44;
  const gap = 52;
  const startY = 30;

  const pinLvl = (pin: number | null): LogicLevel => {
    if (!pin || !pinLevels) return 'Z';
    return pinLevels[pin] ?? 'Z';
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="420" height="340" viewBox="0 0 420 340" className="text-slate-500">
        <defs>
          <marker
            id="arrow"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#64748b" />
          </marker>
        </defs>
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
          return (
            <g key={gi}>
              {/* Gate symbol */}
              <g transform={`translate(${cx},${y})`}>
                {gateBody(0, 0, gateW, gateH, gate)}
              </g>
              {/* Input A */}
              <line
                x1={cx - 50}
                y1={y - 12}
                x2={cx}
                y2={y - 12}
                stroke={levelColor(aLvl, aFloat)}
                strokeWidth="2"
                marker-end="url(#arrow)"
              />
              <text
                x={cx - 56}
                y={y - 8}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill={levelColor(aLvl, aFloat)}
                fontWeight="600"
              >
                {aPin}
              </text>
              <text
                x={cx - 50}
                y={y - 16}
                textAnchor="end"
                fontSize="9"
                fontFamily="monospace"
                fill="#64748b"
              >
                A
              </text>
              {/* Input B */}
              <line
                x1={cx - 50}
                y1={y + 12}
                x2={cx}
                y2={y + 12}
                stroke={levelColor(bLvl, bFloat)}
                strokeWidth="2"
                marker-end="url(#arrow)"
              />
              <text
                x={cx - 56}
                y={y + 16}
                textAnchor="end"
                fontSize="10"
                fontFamily="monospace"
                fill={levelColor(bLvl, bFloat)}
                fontWeight="600"
              >
                {bPin}
              </text>
              <text
                x={cx - 50}
                y={y + 20}
                textAnchor="end"
                fontSize="9"
                fontFamily="monospace"
                fill="#64748b"
              >
                B
              </text>
              {/* Output Y */}
              <line
                x1={cx + gateW * 0.95}
                y1={y}
                x2={cx + gateW + 40}
                y2={y}
                stroke={levelColor(yLvl, yFloat)}
                strokeWidth="2"
                marker-end="url(#arrow)"
              />
              <text
                x={cx + gateW + 46}
                y={y + 4}
                fontSize="10"
                fontFamily="monospace"
                fill={levelColor(yLvl, yFloat)}
                fontWeight="600"
              >
                {yPin}
              </text>
              <text
                x={cx + gateW + 46}
                y={y + 14}
                fontSize="9"
                fontFamily="monospace"
                fill="#64748b"
              >
                Y
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-slate-500 text-center tracking-tight">
        {gate} gate symbols · pin numbers from IC pinout
      </p>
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
          <marker
            id="arrow2"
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
          x={cx - bw / 2}
          y={cy - bh / 2}
          width={bw}
          height={bh}
          rx={6}
          fill="#020617"
          stroke="#475569"
          strokeWidth="2"
        />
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
        <g>
          <line
            x1={cx - bw / 2 - 50}
            y1={cy - 22}
            x2={cx - bw / 2}
            y2={cy - 22}
            stroke={levelColor(pinLvl(d), isFloating(d, fp))}
            strokeWidth="2"
            marker-end="url(#arrow2)"
          />
          <text
            x={cx - bw / 2 - 56}
            y={cy - 18}
            textAnchor="end"
            fontSize="10"
            fontFamily="monospace"
            fill={levelColor(pinLvl(d), isFloating(d, fp))}
            fontWeight="600"
          >
            {d}
          </text>
          <text
            x={cx - bw / 2 - 50}
            y={cy - 26}
            textAnchor="end"
            fontSize="9"
            fontFamily="monospace"
            fill="#94a3b8"
          >
            D
          </text>
          <line
            x1={cx - bw / 2 - 50}
            y1={cy + 22}
            x2={cx - bw / 2}
            y2={cy + 22}
            stroke={levelColor(pinLvl(clk), isFloating(clk, fp))}
            strokeWidth="2"
            marker-end="url(#arrow2)"
          />
          <text
            x={cx - bw / 2 - 56}
            y={cy + 26}
            textAnchor="end"
            fontSize="10"
            fontFamily="monospace"
            fill={levelColor(pinLvl(clk), isFloating(clk, fp))}
            fontWeight="600"
          >
            {clk}
          </text>
          <text
            x={cx - bw / 2 - 50}
            y={cy + 30}
            textAnchor="end"
            fontSize="9"
            fontFamily="monospace"
            fill="#94a3b8"
          >
            CLK
          </text>
        </g>
        <path
          d={`M ${cx - bw / 2} ${cy + 26} L ${cx - bw / 2 + 10} ${cy + 36} L ${cx - bw / 2 + 10} ${cy + 16} Z`}
          fill="#64748b"
        />
        <g>
          <line
            x1={cx - 30}
            y1={cy - bh / 2 - 40}
            x2={cx - 30}
            y2={cy - bh / 2}
            stroke={levelColor(pinLvl(pre), isFloating(pre, fp))}
            strokeWidth="2"
            marker-end="url(#arrow2)"
          />
          <text
            x={cx - 36}
            y={cy - bh / 2 - 44}
            textAnchor="middle"
            fontSize="10"
            fontFamily="monospace"
            fill={levelColor(pinLvl(pre), isFloating(pre, fp))}
            fontWeight="600"
          >
            {pre}
          </text>
          <text
            x={cx - 30}
            y={cy - bh / 2 - 48}
            textAnchor="middle"
            fontSize="9"
            fontFamily="monospace"
            fill="#94a3b8"
          >
            PRE
          </text>
          <line
            x1={cx + 30}
            y1={cy - bh / 2 - 40}
            x2={cx + 30}
            y2={cy - bh / 2}
            stroke={levelColor(pinLvl(clr), isFloating(clr, fp))}
            strokeWidth="2"
            marker-end="url(#arrow2)"
          />
          <text
            x={cx + 36}
            y={cy - bh / 2 - 44}
            textAnchor="middle"
            fontSize="10"
            fontFamily="monospace"
            fill={levelColor(pinLvl(clr), isFloating(clr, fp))}
            fontWeight="600"
          >
            {clr}
          </text>
          <text
            x={cx + 30}
            y={cy - bh / 2 - 48}
            textAnchor="middle"
            fontSize="9"
            fontFamily="monospace"
            fill="#94a3b8"
          >
            CLR
          </text>
        </g>
        <g>
          <line
            x1={cx + bw / 2}
            y1={cy - 22}
            x2={cx + bw / 2 + 50}
            y2={cy - 22}
            stroke={levelColor(qLvl, qFloat)}
            strokeWidth="2"
            marker-end="url(#arrow2)"
          />
          <text
            x={cx + bw / 2 + 56}
            y={cy - 18}
            fontSize="10"
            fontFamily="monospace"
            fill={levelColor(qLvl, qFloat)}
            fontWeight="600"
          >
            {q}
          </text>
          <text
            x={cx + bw / 2 + 56}
            y={cy - 8}
            fontSize="9"
            fontFamily="monospace"
            fill="#94a3b8"
          >
            Q
          </text>
          <line
            x1={cx + bw / 2}
            y1={cy + 22}
            x2={cx + bw / 2 + 50}
            y2={cy + 22}
            stroke={levelColor(pinLvl(qb), isFloating(qb, fp))}
            strokeWidth="2"
            marker-end="url(#arrow2)"
          />
          <text
            x={cx + bw / 2 + 56}
            y={cy + 26}
            fontSize="10"
            fontFamily="monospace"
            fill={levelColor(pinLvl(qb), isFloating(qb, fp))}
            fontWeight="600"
          >
            {qb}
          </text>
          <text
            x={cx + bw / 2 + 56}
            y={cy + 36}
            fontSize="9"
            fontFamily="monospace"
            fill="#94a3b8"
          >
            Q̄
          </text>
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
          <marker id="arrowJk" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
            <polygon points="0 0, 8 3.5, 0 7" fill="#64748b" />
          </marker>
        </defs>
        <rect x={50} y={40} width={130} height={110} rx={6} fill="#020617" stroke="#475569" strokeWidth="2" />
        <text x={115} y={92} textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="800" fill={levelColor(pinLvl(q1), isFloating(q1, fp))}>FF1 Q = {q1Val}</text>
        <rect x={240} y={40} width={130} height={110} rx={6} fill="#020617" stroke="#475569" strokeWidth="2" />
        <text x={305} y={92} textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="800" fill={levelColor(pinLvl(q2), isFloating(q2, fp))}>FF2 Q = {q2Val}</text>
        <g>
          <line x1={0} y1={66} x2={50} y2={66} stroke={levelColor(pinLvl(j1), isFloating(j1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={-6} y={70} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(j1), isFloating(j1, fp))} fontWeight="600">{j1}</text>
          <text x={0} y={56} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">J</text>
          <line x1={0} y1={100} x2={50} y2={100} stroke={levelColor(pinLvl(k1), isFloating(k1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={-6} y={104} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(k1), isFloating(k1, fp))} fontWeight="600">{k1}</text>
          <text x={0} y={116} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">K</text>
        </g>
        <g>
          <line x1={115} y1={150} x2={115} y2={170} stroke={levelColor(pinLvl(clk1), isFloating(clk1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={115} y={186} textAnchor="middle" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clk1), isFloating(clk1, fp))} fontWeight="600">{clk1}</text>
          <text x={115} y={156} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#94a3b8">CLK</text>
        </g>
        <g>
          <line x1={180} y1={66} x2={230} y2={66} stroke={levelColor(pinLvl(q1), isFloating(q1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={236} y={70} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(q1), isFloating(q1, fp))} fontWeight="600">{q1}</text>
          <text x={236} y={80} fontSize="9" fontFamily="monospace" fill="#94a3b8">Q</text>
          <line x1={180} y1={100} x2={230} y2={100} stroke={levelColor(pinLvl(qb1), isFloating(qb1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={236} y={104} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(qb1), isFloating(qb1, fp))} fontWeight="600">{qb1}</text>
          <text x={236} y={116} fontSize="9" fontFamily="monospace" fill="#94a3b8">Q\u0304</text>
        </g>
        <g>
          <line x1={190} y1={66} x2={240} y2={66} stroke={levelColor(pinLvl(j2), isFloating(j2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={184} y={70} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(j2), isFloating(j2, fp))} fontWeight="600">{j2}</text>
          <text x={190} y={56} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">J</text>
          <line x1={190} y1={100} x2={240} y2={100} stroke={levelColor(pinLvl(k2), isFloating(k2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={184} y={104} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(k2), isFloating(k2, fp))} fontWeight="600">{k2}</text>
          <text x={190} y={116} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">K</text>
        </g>
        <g>
          <line x1={305} y1={150} x2={305} y2={170} stroke={levelColor(pinLvl(clk2), isFloating(clk2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={305} y={186} textAnchor="middle" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clk2), isFloating(clk2, fp))} fontWeight="600">{clk2}</text>
          <text x={305} y={156} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#94a3b8">CLK</text>
        </g>
        <g>
          <line x1={370} y1={66} x2={420} y2={66} stroke={levelColor(pinLvl(q2), isFloating(q2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={426} y={70} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(q2), isFloating(q2, fp))} fontWeight="600">{q2}</text>
          <text x={426} y={80} fontSize="9" fontFamily="monospace" fill="#94a3b8">Q</text>
          <line x1={370} y1={100} x2={420} y2={100} stroke={levelColor(pinLvl(qb2), isFloating(qb2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
          <text x={426} y={104} fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(qb2), isFloating(qb2, fp))} fontWeight="600">{qb2}</text>
          <text x={426} y={116} fontSize="9" fontFamily="monospace" fill="#94a3b8">Q\u0304</text>
        </g>
        {pre1 && (
          <g>
            <line x1={50} y1={20} x2={50} y2={40} stroke={levelColor(pinLvl(pre1), isFloating(pre1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
            <text x={44} y={14} textAnchor="end" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(pre1), isFloating(pre1, fp))} fontWeight="600">{pre1}</text>
            <text x={44} y={6} textAnchor="end" fontSize="9" fontFamily="monospace" fill="#94a3b8">PRE</text>
          </g>
        )}
        {clr1 && (
          <g>
            <line x1={180} y1={20} x2={180} y2={40} stroke={levelColor(pinLvl(clr1), isFloating(clr1, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
            <text x={186} y={14} textAnchor="start" fontSize="10" fontFamily="monospace" fill={levelColor(pinLvl(clr1), isFloating(clr1, fp))} fontWeight="600">{clr1}</text>
            <text x={186} y={6} textAnchor="start" fontSize="9" fontFamily="monospace" fill="#94a3b8">CLR</text>
          </g>
        )}
        {pre2 && (
          <g>
            <line x1={370} y1={20} x2={370} y2={40} stroke={levelColor(pinLvl(pre2), isFloating(pre2, fp))} strokeWidth="2" marker-end="url(#arrowJk)" />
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

export function IcDiagram({ info, pinLevels, icState, floatingPins, timing }: IcDiagramProps) {
  const kind = info.diagram.kind;
  if (kind === 'quad-gate') return <QuadGateDiagram info={info} pinLevels={pinLevels} floatingPins={floatingPins} />;
  if (kind === 'dff') return <DffDiagram info={info} pinLevels={pinLevels} icState={icState} floatingPins={floatingPins} timing={timing} />;
  if (kind === 'decade-counter') return <DecadeCounterDiagram info={info} pinLevels={pinLevels} icState={icState} floatingPins={floatingPins} timing={timing} />;
  if (kind === 'jkff') return <JkDiagram info={info} pinLevels={pinLevels} icState={icState} floatingPins={floatingPins} timing={timing} />;
  return <div className="text-slate-500 text-sm">Diagram not available</div>;
}