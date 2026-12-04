import { IC_DEFINITIONS } from '../data/icDefinitions.ts';
import type { PlacedIC } from '../engine/types.ts';
import { COL_STEP, ROW_Y, colToX } from './boardLayout.ts';

interface ChipProps {
  ic: PlacedIC;
  powerOn: boolean;
  powered: boolean;
  floatingPins: number[];
  onPointerDownDrag: (icId: string, e: React.PointerEvent<SVGGElement>) => void;
  onDelete: (icId: string) => void;
  onViewDatasheet?: (instanceId: string, icType: string) => void;
}

export function Chip({
  ic,
  powerOn,
  powered,
  floatingPins,
  onPointerDownDrag,
  onDelete,
  onViewDatasheet,
}: ChipProps) {
  const def = IC_DEFINITIONS[ic.type];
  if (!def) return null;

  const half = def.pinCount / 2;
  const xStart = colToX(ic.startCol);
  const width = (half - 1) * COL_STEP + 18;
  const x = xStart - 9;
  const y = ROW_Y.e + 4;
  const height = ROW_Y.f - ROW_Y.e - 8;

  const floatingSet = new Set(floatingPins);
  const strokeColor = !powerOn ? '#475569' : powered ? '#10b981' : '#f59e0b';

  const handleContextMenu = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (onViewDatasheet) {
      // Small inline context menu: View datasheet or Delete
      const choice = window.confirm(
        `View datasheet for ${def.id}?\n\nOK = View datasheet\nCancel = Delete IC`
      );
      if (choice) {
        onViewDatasheet(ic.id, def.id);
      } else {
        onDelete(ic.id);
      }
    } else {
      onDelete(ic.id);
    }
  };

  return (
    <g
      data-testid={`ic-${ic.id}`}
      className="cursor-grab active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button === 0) onPointerDownDrag(ic.id, e);
      }}
      onContextMenu={handleContextMenu}
    >
      {/* Pins top (N..half+1) and bottom (1..half) */}
      {Array.from({ length: half }, (_, i) => {
        const px = colToX(ic.startCol + i);
        const topPinNum = def.pinCount - i;
        const botPinNum = i + 1;
        return (
          <g key={i} pointerEvents="none">
            <rect
              x={px - 3}
              y={ROW_Y.e - 3}
              width={6}
              height={9}
              rx={1}
              fill="#94a3b8"
              stroke="#475569"
              strokeWidth={0.6}
            />
            <rect
              x={px - 3}
              y={ROW_Y.f - 6}
              width={6}
              height={9}
              rx={1}
              fill="#94a3b8"
              stroke="#475569"
              strokeWidth={0.6}
            />
            {floatingSet.has(topPinNum) && (
              <g data-testid={`float-badge-${ic.id}-${topPinNum}`}>
                <circle cx={px + 5} cy={ROW_Y.e - 3} r={4} fill="#f59e0b" stroke="#020617" strokeWidth={0.8} />
                <text x={px + 5} y={ROW_Y.e - 0.5} textAnchor="middle" fill="#020617" fontSize={6} fontWeight="700">
                  !
                </text>
              </g>
            )}
            {floatingSet.has(botPinNum) && (
              <g data-testid={`float-badge-${ic.id}-${botPinNum}`}>
                <circle cx={px + 5} cy={ROW_Y.f + 3} r={4} fill="#f59e0b" stroke="#020617" strokeWidth={0.8} />
                <text x={px + 5} y={ROW_Y.f + 5.5} textAnchor="middle" fill="#020617" fontSize={6} fontWeight="700">
                  !
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* DIP body */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={4}
        fill="#0f172a"
        stroke={strokeColor}
        strokeWidth={1.5}
      />

      {/* Pin 1 orientation notch */}
      <path
        d={`M ${x} ${y + height / 2 - 6} A 6 6 0 0 1 ${x} ${y + height / 2 + 6}`}
        fill="#334155"
      />
      <circle cx={x + 10} cy={y + height - 7} r={1.5} fill="#94a3b8" />

      {/* Chip label */}
      <text
        x={x + width / 2}
        y={y + height / 2 + 3}
        textAnchor="middle"
        fill="#cbd5e1"
        fontSize={9}
        fontWeight="600"
        fontFamily="monospace"
        pointerEvents="none"
      >
        {def.id}
      </text>

      {/* Pin labels inside chip */}
      {Array.from({ length: half }, (_, i) => {
        const px = colToX(ic.startCol + i);
        const topPin = def.pins.find((p) => p.number === def.pinCount - i);
        const botPin = def.pins.find((p) => p.number === i + 1);
        return (
          <g key={`lbl-${i}`}>
            <text
              x={px}
              y={y + 8}
              textAnchor="middle"
              fill={floatingSet.has(def.pinCount - i) ? '#f59e0b' : '#94a3b8'}
              fontSize={6}
              fontFamily="monospace"
            >
              <title>
                {`Pin ${def.pinCount - i} (${topPin?.name ?? ''})${floatingSet.has(def.pinCount - i) ? ' — Floating TTL input (reads HIGH)' : ''}`}
              </title>
              {topPin?.name ?? ''}
            </text>
            <text
              x={px}
              y={y + height - 3}
              textAnchor="middle"
              fill={floatingSet.has(i + 1) ? '#f59e0b' : '#94a3b8'}
              fontSize={6}
              fontFamily="monospace"
            >
              <title>
                {`Pin ${i + 1} (${botPin?.name ?? ''})${floatingSet.has(i + 1) ? ' — Floating TTL input (reads HIGH)' : ''}`}
              </title>
              {botPin?.name ?? ''}
            </text>
          </g>
        );
      })}

      {/* Unpowered warning icon on body */}
      {powerOn && !powered && (
        <g data-testid={`nopower-badge-${ic.id}`} pointerEvents="none">
          <circle cx={x + 20} cy={y + height / 2} r={5} fill="#f59e0b" />
          <text x={x + 20} y={y + height / 2 + 2} textAnchor="middle" fill="#020617" fontSize={7} fontWeight="700">
            !
          </text>
        </g>
      )}

      {/* Info / datasheet button */}
      {onViewDatasheet && (
        <g
          data-testid={`info-ic-${ic.id}`}
          className="cursor-pointer"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onViewDatasheet(ic.id, def.id);
          }}
        >
          <circle cx={x + width - 18} cy={y + 8} r={5} fill="#334155" />
          <circle cx={x + width - 18} cy={y + 8} r={2} fill="#94a3b8" />
        </g>
      )}
      {/* Delete button */}
      <g
        data-testid={`delete-ic-${ic.id}`}
        className="cursor-pointer"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(ic.id);
        }}
      >
        <circle cx={x + width - 8} cy={y + 8} r={5} fill="#334155" />
        <text
          x={x + width - 8}
          y={y + 11}
          textAnchor="middle"
          fill="#fca5a5"
          fontSize={9}
          fontWeight="700"
        >
          ×
        </text>
      </g>
    </g>
  );
}
