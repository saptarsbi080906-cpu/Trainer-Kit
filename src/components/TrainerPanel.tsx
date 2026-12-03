import { CLOCK_FREQUENCIES, type ClockFrequencyHz } from '../engine/clock.ts';
import type { LogicLevel, NodeId } from '../engine/types.ts';
import { TERMINAL_POS } from './boardLayout.ts';

interface TrainerPanelProps {
  powerOn: boolean;
  switches: [boolean, boolean, boolean, boolean];
  pulses: [boolean, boolean];
  clockHigh: boolean;
  clockRunning: boolean;
  clockHz: ClockFrequencyHz;
  ledStates: [boolean, boolean, boolean, boolean];
  wireStart: NodeId | null;
  getNodeLevel: (node: NodeId) => LogicLevel;
  onTogglePower: () => void;
  onToggleSwitch: (idx: number) => void;
  onPulsePress: (idx: number) => void;
  onPulseRelease: (idx: number) => void;
  onClockFreqChange: (hz: ClockFrequencyHz) => void;
  onToggleClock: () => void;
  onStepClock: () => void;
  onTerminalClick: (node: NodeId) => void;
}

const SWITCH_NAMES = ['A', 'B', 'C', 'D'];

export function TrainerPanel({
  powerOn,
  switches,
  pulses,
  clockHigh,
  clockRunning,
  clockHz,
  ledStates,
  wireStart,
  getNodeLevel,
  onTogglePower,
  onToggleSwitch,
  onPulsePress,
  onPulseRelease,
  onClockFreqChange,
  onToggleClock,
  onStepClock,
  onTerminalClick,
}: TrainerPanelProps) {
  const renderTerminal = (id: NodeId, accent: string, title: string) => {
    const pos = TERMINAL_POS[id];
    const isStart = wireStart === id;
    const level = getNodeLevel(id);
    const fill =
      level === 'HIGH' ? '#22c55e' : level === 'LOW' ? '#334155' : '#0f172a';

    return (
      <g
        key={id}
        data-testid={`terminal-${id}`}
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onTerminalClick(id);
        }}
      >
        <title>{title}</title>
        <circle
          cx={pos.x}
          cy={pos.y}
          r={7.5}
          fill={fill}
          stroke={isStart ? '#facc15' : accent}
          strokeWidth={isStart ? 3 : 2}
        />
        <circle cx={pos.x} cy={pos.y} r={2.8} fill="#020617" />
      </g>
    );
  };

  return (
    <g>
      {/* Panel chassis */}
      <rect
        x={16}
        y={14}
        width={220}
        height={532}
        rx={10}
        fill="#1e293b"
        stroke="#475569"
        strokeWidth={2}
      />

      {/* Power Supply section */}
      <rect x={26} y={20} width={200} height={62} rx={6} fill="#0f172a" stroke="#334155" />
      <text x={36} y={34} fill="#94a3b8" fontSize={9.5} fontWeight={700}>
        POWER SUPPLY
      </text>

      <g
        data-testid="power-switch"
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onTogglePower();
        }}
      >
        <rect
          x={36}
          y={44}
          width={58}
          height={24}
          rx={6}
          fill={powerOn ? '#166534' : '#334155'}
          stroke={powerOn ? '#22c55e' : '#64748b'}
          strokeWidth={1.5}
        />
        <circle cx={powerOn ? 80 : 50} cy={56} r={8} fill={powerOn ? '#4ade80' : '#94a3b8'} />
        <text x={102} y={60} fill={powerOn ? '#4ade80' : '#94a3b8'} fontSize={10.5} fontWeight={700}>
          {powerOn ? 'ON' : 'OFF'}
        </text>
      </g>

      <text x={165} y={44} fill="#f87171" fontSize={10.5} fontWeight={700}>
        +5V
      </text>
      {renderTerminal('term:vcc', '#ef4444', '+5V Supply')}

      <text x={162} y={72} fill="#60a5fa" fontSize={10.5} fontWeight={700}>
        GND
      </text>
      {renderTerminal('term:gnd', '#3b82f6', 'Ground (0V)')}

      {/* Logic Switches section */}
      <rect x={26} y={88} width={200} height={110} rx={6} fill="#0f172a" stroke="#334155" />
      <text x={36} y={100} fill="#94a3b8" fontSize={9.5} fontWeight={700}>
        LOGIC SWITCHES
      </text>

      {switches.map((isHigh, i) => {
        const y = 114 + i * 24;
        const id = `term:sw:${i}`;
        return (
          <g key={id}>
            <text x={36} y={y + 4} fill="#e2e8f0" fontSize={11} fontWeight={700}>
              {SWITCH_NAMES[i]}
            </text>
            <g
              data-testid={`switch-${SWITCH_NAMES[i]}`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSwitch(i);
              }}
            >
              <rect
                x={62}
                y={y - 9}
                width={82}
                height={18}
                rx={4}
                fill={isHigh ? '#15803d' : '#1e293b'}
                stroke={isHigh ? '#4ade80' : '#475569'}
              />
              <text
                x={103}
                y={y + 3.5}
                textAnchor="middle"
                fill={isHigh ? '#dcfce7' : '#94a3b8'}
                fontSize={9.5}
                fontWeight={700}
              >
                {isHigh ? '1 (HIGH)' : '0 (LOW)'}
              </text>
            </g>
            {renderTerminal(id, '#94a3b8', `Switch ${SWITCH_NAMES[i]} Output`)}
          </g>
        );
      })}

      {/* Pulse Switches section */}
      <rect x={26} y={204} width={200} height={108} rx={6} fill="#0f172a" stroke="#334155" />
      <text x={36} y={217} fill="#94a3b8" fontSize={9.5} fontWeight={700}>
        PULSE SWITCHES (DEBOUNCED)
      </text>

      {pulses.map((pressed, i) => {
        const qY = 234 + i * 44;
        const qbY = 254 + i * 44;
        const qId = `term:pulse:${i}:q`;
        const qbId = `term:pulse:${i}:qb`;
        return (
          <g key={`pulse-${i}`}>
            <g
              data-testid={`pulse-btn-${i}`}
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                onPulsePress(i);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onPulseRelease(i);
              }}
              onPointerCancel={() => onPulseRelease(i)}
              onClick={(e) => e.stopPropagation()}
            >
              <rect
                x={36}
                y={qY - 7}
                width={108}
                height={34}
                rx={6}
                fill={pressed ? '#0369a1' : '#1e293b'}
                stroke={pressed ? '#38bdf8' : '#475569'}
                strokeWidth={1.5}
              />
              <circle cx={52} cy={qY + 10} r={6} fill={pressed ? '#38bdf8' : '#64748b'} />
              <text x={96} y={qY + 13} textAnchor="middle" fill="#e2e8f0" fontSize={10} fontWeight={700}>
                {`PULSE ${i + 1}`}
              </text>
            </g>
            <text x={182} y={qY + 3} textAnchor="end" fill="#cbd5e1" fontSize={9.5} fontWeight={700}>
              Q
            </text>
            {renderTerminal(qId, '#38bdf8', `Pulse ${i + 1} Q`)}
            <text x={182} y={qbY + 3} textAnchor="end" fill="#cbd5e1" fontSize={9.5} fontWeight={700}>
              Q̄
            </text>
            {renderTerminal(qbId, '#94a3b8', `Pulse ${i + 1} Q-bar`)}
          </g>
        );
      })}

      {/* Clock Generator section */}
      <rect x={26} y={318} width={200} height={106} rx={6} fill="#0f172a" stroke="#334155" />
      <text x={36} y={331} fill="#94a3b8" fontSize={9.5} fontWeight={700}>
        CLOCK GENERATOR
      </text>

      <circle
        cx={44}
        cy={344}
        r={5}
        fill={powerOn && clockHigh ? '#22c55e' : '#334155'}
        stroke="#64748b"
        strokeWidth={1}
      />
      <text x={56} y={348} fill="#e2e8f0" fontSize={10} fontWeight={700}>
        {`${clockHz >= 1000 ? '1 kHz' : `${clockHz} Hz`}${clockRunning ? ' · RUN' : ''}`}
      </text>
      <text x={184} y={346} textAnchor="end" fill="#38bdf8" fontSize={9.5} fontWeight={700}>
        CLK
      </text>
      {renderTerminal('term:clk', '#38bdf8', 'Clock Output')}

      {/* Frequency selector */}
      {CLOCK_FREQUENCIES.map((hz, i) => {
        const bx = 36 + i * 46;
        const selected = clockHz === hz;
        return (
          <g
            key={hz}
            data-testid={`clk-freq-${hz}`}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onClockFreqChange(hz);
            }}
          >
            <rect
              x={bx}
              y={360}
              width={42}
              height={20}
              rx={4}
              fill={selected ? '#0284c7' : '#1e293b'}
              stroke={selected ? '#38bdf8' : '#475569'}
            />
            <text
              x={bx + 21}
              y={373}
              textAnchor="middle"
              fill={selected ? '#f0f9ff' : '#94a3b8'}
              fontSize={9}
              fontWeight={700}
            >
              {hz >= 1000 ? '1kHz' : `${hz}Hz`}
            </text>
          </g>
        );
      })}

      {/* Start/Stop & Single-Step */}
      <g
        data-testid="clk-toggle"
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onToggleClock();
        }}
      >
        <rect
          x={36}
          y={388}
          width={88}
          height={24}
          rx={5}
          fill={clockRunning ? '#991b1b' : '#166534'}
          stroke={clockRunning ? '#f87171' : '#4ade80'}
        />
        <text x={80} y={404} textAnchor="middle" fill="#f8fafc" fontSize={10} fontWeight={700}>
          {clockRunning ? 'Stop' : 'Start'}
        </text>
      </g>

      <g
        data-testid="clk-step"
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onStepClock();
        }}
      >
        <rect
          x={130}
          y={388}
          width={86}
          height={24}
          rx={5}
          fill="#1e293b"
          stroke="#38bdf8"
        />
        <text x={173} y={404} textAnchor="middle" fill="#e0f2fe" fontSize={10} fontWeight={700}>
          Single Step
        </text>
      </g>

      {/* LEDs section */}
      <rect x={26} y={430} width={200} height={110} rx={6} fill="#0f172a" stroke="#334155" />
      <text x={36} y={442} fill="#94a3b8" fontSize={9.5} fontWeight={700}>
        LOGIC LEDS
      </text>

      {ledStates.map((lit, i) => {
        const y = 456 + i * 24;
        const id = `term:led:${i}`;
        return (
          <g key={id} data-testid={`led-${i}`}>
            <text x={36} y={y + 4} fill="#e2e8f0" fontSize={10.5} fontWeight={700}>
              LED {i + 1}
            </text>
            <circle
              cx={112}
              cy={y}
              r={8}
              fill={lit ? '#ef4444' : '#3f1d1d'}
              stroke={lit ? '#fca5a5' : '#64748b'}
              strokeWidth={1.5}
            />
            {lit && (
              <circle cx={112} cy={y} r={12} fill="#ef4444" opacity={0.28} pointerEvents="none" />
            )}
            <text x={132} y={y + 4} fill={lit ? '#fca5a5' : '#64748b'} fontSize={9.5} fontWeight={600}>
              {lit ? 'ON' : 'OFF'}
            </text>
            {renderTerminal(id, '#94a3b8', `LED ${i + 1} Input`)}
          </g>
        );
      })}
    </g>
  );
}
