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
              fill="#94a3b8"
              fontSize={6}
              fontFamily="monospace"
            >
              <title>
                {`Pin ${def.pinCount - i} (${topPin?.name ?? ''})`}
              </title>
              {topPin?.name ?? ''}
            </text>
            <text
              x={px}
              y={y + height - 3}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize={6}
              fontFamily="monospace"
            >
              <title>
                {`Pin ${i + 1} (${botPin?.name ?? ''})`}
              </title>
              {botPin?.name ?? ''}
            </text>
          </g>
        );
      })}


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
          <circle cx={x + width - 18} cy={y + 8} r={4} fill="#334155" />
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
        <circle cx={x + width - 8} cy={y + 8} r={4} fill="#334155" />
        <path
          d={`M ${x + width - 10} ${y + 6} L ${x + width - 6} ${y + 10} M ${x + width - 6} ${y + 6} L ${x + width - 10} ${y + 10}`}
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
