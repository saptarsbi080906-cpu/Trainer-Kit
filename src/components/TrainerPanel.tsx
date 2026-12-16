import { CLOCK_FREQUENCIES, type ClockFrequencyHz } from '../engine/clock.ts';
import type { LogicLevel, NodeId } from '../engine/types.ts';
import { TERMINAL_POS } from './boardLayout.ts';

interface TrainerPanelProps {
  powerOn: boolean;
  switches: boolean[];
  pulses: [boolean, boolean];
  clockHigh: boolean;
  clockRunning: boolean;
  clockHz: ClockFrequencyHz;
  ledStates: boolean[];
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

const SWITCH_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];

function levelFill(level: LogicLevel): string {
  if (level === 'HIGH') return '#06b6d4';
  if (level === 'LOW') return '#334155';
  return '#0f172a';
}

function switchFill(isHigh: boolean): string {
  return isHigh ? '#064e3b' : '#0f172a';
}

function switchStroke(isHigh: boolean): string {
  return isHigh ? '#06b6d4' : '#475569';
}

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
  const renderTerminal = (id: NodeId, title: string) => {
    const pos = TERMINAL_POS[id];
    const isStart = wireStart === id;
    const level = getNodeLevel(id);
    const fill = levelFill(level);
    const stroke = isStart ? '#06b6d4' : '#475569';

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
        <circle cx={pos.x} cy={pos.y} r={7} fill={fill} stroke={stroke} strokeWidth={isStart ? 2 : 1} />
        <circle cx={pos.x} cy={pos.y} r={2.5} fill="#020617" />
      </g>
    );
  };

  return (
    <g>
      {/* Panel chassis */}
      <rect
        x={20}
        y={14}
        width={315}
        height={595}
        rx={16}
        fill="#0f172a"
        stroke="#334155"
        strokeWidth={2}
      />

      {/* Power Supply section */}
      <rect x={26} y={20} width={300} height={65} rx={8} fill="#020617" stroke="#334155" />
      <text x={36} y={35} fill="#94a3b8" fontSize={10} fontWeight="600" fontFamily="monospace">
        Power supply
      </text>

      <g
        data-testid="power-switch"
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onTogglePower();
        }}
      >
        {/* Rocker switch body */}
        <rect
          x={38}
          y={43}
          width={64}
          height={20}
          rx={10}
          fill="#020617"
          stroke="#475569"
          strokeWidth={1.5}
        />
        {/* Rocker slider */}
        <rect
          x={powerOn ? 46 : 38}
          y={43}
          width={28}
          height={20}
          rx={10}
          fill={powerOn ? '#06b6d4' : '#475569'}
          stroke={powerOn ? '#0891b2' : '#334155'}
          strokeWidth={1}
        />
        <text x={116} y={57} fill={powerOn ? '#06b6d4' : '#64748b'} fontSize={11} fontWeight="600">
          {powerOn ? 'On' : 'Off'}
        </text>
      </g>

      <text x={250} y={43} fill="#10b981" fontSize={11} fontWeight="600" fontFamily="monospace">
        +5V
      </text>
      {renderTerminal('term:vcc', '+5V supply')}

      <text x={248} y={70} fill="#06b6d4" fontSize={11} fontWeight="600" fontFamily="monospace">
        GND
      </text>
      {renderTerminal('term:gnd', 'Ground (0V)')}

      {/* Logic Switches section */}
      <rect x={26} y={87} width={300} height={145} rx={6} fill="#020617" stroke="#334155" />
      <text x={36} y={98} fill="#94a3b8" fontSize={10} fontWeight="600" fontFamily="monospace">
        Logic switches
      </text>

      {switches.map((isHigh, i) => {
        const y = 112 + i * 20;
        const id = `term:sw:${i}`;
        return (
          <g key={id}>
            <text x={75} y={y + 4} fill="#cbd5e1" fontSize={11} fontWeight="600" fontFamily="monospace">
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
              {/* Toggle body */}
              <rect
                x={125}
                y={y - 8}
                width={95}
                height={18}
                rx={9}
                fill="#020617"
                stroke="#475569"
                strokeWidth={1.5}
              />
              {/* Toggle slider */}
              <rect
                x={isHigh ? 180 : 125}
                y={y - 8}
                width={40}
                height={18}
                rx={9}
                fill={isHigh ? '#06b6d4' : '#475569'}
                stroke={isHigh ? '#0891b2' : '#334155'}
                strokeWidth={1}
              />
              <text
                x={isHigh ? 192 : 145}
                y={y + 5.5}
                fill={isHigh ? '#020617' : '#cbd5e1'}
                fontSize={10}
                fontWeight="700"
                fontFamily="monospace"
              >
                {isHigh ? '1' : '0'}
              </text>
            </g>
            {renderTerminal(id, `Switch ${SWITCH_NAMES[i]} output`)}
          </g>
        );
      })}

      {/* Pulse Switches section */}
      <rect x={26} y={234} width={300} height={110} rx={6} fill="#020617" stroke="#334155" />
      <text x={36} y={245} fill="#94a3b8" fontSize={10} fontWeight="600" fontFamily="monospace">
        Pulse switches
      </text>

      {pulses.map((pressed, i) => {
        const qY = 262 + i * 44;
        const qbY = 282 + i * 44;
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
              {/* Push button body */}
              <rect
                x={36}
                y={qY - 7}
                width={138}
                height={32}
                rx={8}
                fill="#020617"
                stroke="#475569"
                strokeWidth={1.5}
              />
              {/* Button cap */}
              <rect
                x={38}
                y={qY - 5}
                width={134}
                height={28}
                rx={6}
                fill={pressed ? '#064e3b' : '#1e293b'}
                stroke={pressed ? '#06b6d4' : '#475569'}
                strokeWidth={1.5}
              />
              <circle cx={54} cy={qY + 9} r={5} fill={pressed ? '#22d3ee' : '#64748b'} />
              <text x={106} y={qY + 14} textAnchor="middle" fill="#e2e8f0" fontSize={11} fontWeight="600" fontFamily="monospace">
                Pulse {i + 1}
              </text>
            </g>
            <text x={260} y={qY + 2} textAnchor="end" fill="#cbd5e1" fontSize={11} fontWeight="600" fontFamily="monospace">
              Q
            </text>
            {renderTerminal(qId, `Pulse ${i + 1} Q`)}
            <text x={260} y={qbY + 2} textAnchor="end" fill="#cbd5e1" fontSize={11} fontWeight="600" fontFamily="monospace">
              Q̄
            </text>
            {renderTerminal(qbId, `Pulse ${i + 1} Q-bar`)}
          </g>
        );
      })}

      {/* Clock Generator section */}
      <rect x={26} y={345} width={300} height={109} rx={6} fill="#020617" stroke="#334155" />
      <text x={36} y={356} fill="#94a3b8" fontSize={10} fontWeight="600" fontFamily="monospace">
        Clock generator
      </text>

      <circle
        cx={44}
        cy={372}
        r={4}
        fill={powerOn && clockHigh ? '#06b6d4' : '#334155'}
        stroke="#475569"
        strokeWidth={1}
      />
      <text x={56} y={376} fill="#e2e8f0" fontSize={11} fontWeight="600" fontFamily="monospace">
        {`${clockHz >= 1000 ? '1 kHz' : `${clockHz} Hz`}${clockRunning ? ' · run' : ''}`}
      </text>
      <text x={260} y={374} textAnchor="end" fill="#06b6d4" fontSize={11} fontWeight="600" fontFamily="monospace">
        Clk
      </text>
      {renderTerminal('term:clk', 'Clock output')}

      {/* Frequency selector */}
      {CLOCK_FREQUENCIES.map((hz, i) => {
        const bx = 58 + i * 62;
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
              y={388}
              width={52}
              height={18}
              rx={6}
              fill="#020617"
              stroke="#475569"
              strokeWidth={1.5}
            />
            {selected && (
              <rect
                x={bx + 2}
                y={390}
                width={48}
                height={14}
                rx={4}
                fill="#06b6d4"
                stroke="#0891b2"
                strokeWidth={1}
              />
            )}
            <text
              x={bx + 26}
              y={401}
              textAnchor="middle"
              fill={selected ? '#020617' : '#94a3b8'}
              fontSize={10}
              fontWeight="600"
              fontFamily="monospace"
            >
              {hz >= 1000 ? '1 kHz' : `${hz} Hz`}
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
          x={56}
          y={416}
          width={88}
          height={22}
          rx={6}
          fill="#020617"
          stroke="#475569"
          strokeWidth={1.5}
        />
        {clockRunning && (
          <rect
            x={58}
            y={418}
            width={84}
            height={18}
            rx={4}
            fill="#334155"
            stroke="#64748b"
            strokeWidth={1}
          />
        )}
        {!clockRunning && (
          <rect
            x={58}
            y={418}
            width={84}
            height={18}
            rx={4}
            fill="#064e3b"
            stroke="#06b6d4"
            strokeWidth={1}
          />
        )}
        <text x={95} y={432} textAnchor="middle" fill="#e2e8f0" fontSize={11} fontWeight="600" fontFamily="monospace">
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
          x={160}
          y={416}
          width={86}
          height={22}
          rx={6}
          fill="#020617"
          stroke="#475569"
          strokeWidth={1.5}
        />
        <rect
          x={162}
          y={418}
          width={82}
          height={18}
          rx={4}
          fill="#0f172a"
          stroke="#06b6d4"
          strokeWidth={1}
        />
        <text x={200} y={432} textAnchor="middle" fill="#e0f2fe" fontSize={11} fontWeight="600" fontFamily="monospace">
          Single step
        </text>
      </g>

      {/* LEDs section */}
      <rect x={26} y={455} width={300} height={148} rx={6} fill="#020617" stroke="#334155" />
      <text x={36} y={466} fill="#94a3b8" fontSize={10} fontWeight="600" fontFamily="monospace">
        Logic LEDs
      </text>

      {ledStates.map((lit, i) => {
        const y = 478 + i * 20;
        const id = `term:led:${i}`;
        return (
          <g key={id} data-testid={`led-${i}`}>
            <text x={86} y={y + 4} fill="#cbd5e1" fontSize={11} fontWeight="600" fontFamily="monospace">
              LED {i + 1}
            </text>
            {/* LED bezel */}
            <circle cx={192} cy={y} r={7} fill="#020617" stroke="#475569" strokeWidth={1.5} />
            {/* LED lens */}
            <circle
              cx={192}
              cy={y}
              r={5}
              fill={lit ? '#06b6d4' : '#0f172a'}
              stroke={lit ? '#22d3ee' : '#334155'}
              strokeWidth={1}
            />
            <text x={232} y={y + 4} fill={lit ? '#22d3ee' : '#64748b'} fontSize={11} fontWeight="600" fontFamily="monospace">
              {lit ? 'On' : 'Off'}
            </text>
            {renderTerminal(id, `LED ${i + 1} input`)}
          </g>
        );
      })}
    </g>
  );
}
