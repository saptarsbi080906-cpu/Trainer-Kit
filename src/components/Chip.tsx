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
  const bodyFill = '#020617';
  const pinFill = '#94a3b8';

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
      {/* Pins top (N..half+1) and bottom (1..half) - DIP leads protruding from body */}
      {Array.from({ length: half }, (_, i) => {
        const px = colToX(ic.startCol + i);
        return (
          <g key={i} pointerEvents="none">
            {/* Top pins - protrude above body */}
            <rect
              x={px - 2}
              y={ROW_Y.e - 7}
              width={4}
              height={11}
              rx={0.5}
              fill="#64748b"
              stroke="#475569"
              strokeWidth={0.5}
            />
            {/* Bottom pins - protrude below body */}
            <rect
              x={px - 2}
              y={ROW_Y.f - 4}
              width={4}
              height={11}
              rx={0.5}
              fill="#64748b"
              stroke="#475569"
              strokeWidth={0.5}
            />

          </g>
        );
      })}

      {/* DIP body - plastic package with subtle depth */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={5}
        fill="#020617"
        stroke="#475569"
        strokeWidth={1.5}
      />
      {/* Body highlight edge for depth */}
      <rect
        x={x + 1}
        y={y + 1}
        width={width - 2}
        height={height / 3}
        rx={4}
        fill="none"
        stroke="#334155"
        strokeWidth={0.5}
        opacity={0.4}
      />

      {/* Pin 1 orientation notch (semicircle cutout on left edge) */}
      <path
        d={`M ${x} ${y + height / 2 - 5} A 5 5 0 0 1 ${x} ${y + height / 2 + 5} V ${y + height / 2 - 5} Z`}
        fill="#0f172a"
        stroke="#334155"
        strokeWidth={0.5}
      />
      <circle cx={x + 12} cy={y + height - 8} r={1.5} fill="#64748b" />

      {/* Chip label - part number stamped on body */}
      <text
        x={x + width / 2}
        y={y + height / 2 + 3}
        textAnchor="middle"
        fill="#94a3b8"
        fontSize={8}
        fontWeight="600"
        fontFamily="monospace"
        pointerEvents="none"
        letterSpacing="0.5"
      >
        {def.id}
      </text>

      {/* Pin labels inside chip - small, quiet */}
      {Array.from({ length: half }, (_, i) => {
        const px = colToX(ic.startCol + i);
        const topPin = def.pins.find((p) => p.number === def.pinCount - i);
        const botPin = def.pins.find((p) => p.number === i + 1);
        return (
          <g key={`lbl-${i}`}>
            <text
              x={px}
              y={y + 9}
              textAnchor="middle"
              fill="#475569"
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
              fill="#475569"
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


      {/* Info / datasheet button - small physical button */}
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
          <circle cx={x + width - 16} cy={y + 8} r={4} fill="#0f172a" stroke="#475569" strokeWidth={1} />
          <circle cx={x + width - 16} cy={y + 8} r={1.5} fill="#94a3b8" />
        </g>
      )}
      {/* Delete button - small physical button */}
      <g
        data-testid={`delete-ic-${ic.id}`}
        className="cursor-pointer"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(ic.id);
        }}
      >
        <circle cx={x + width - 7} cy={y + 8} r={4} fill="#0f172a" stroke="#475569" strokeWidth={1} />
        <path
          d={`M ${x + width - 9} ${y + 6} L ${x + width - 5} ${y + 10} M ${x + width - 5} ${y + 6} L ${x + width - 9} ${y + 10}`}
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
