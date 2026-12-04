import type { LogicLevel, NodeId } from '../engine/types.ts';
import { icPinId } from '../engine/types.ts';
import { colToX, ROW_Y } from './boardLayout.ts';

interface SevenSegmentDisplayProps {
  ic: { id: string; startCol: number };
  powered: boolean;
  nodeToNet: Record<NodeId, number>;
  netLevels: Record<number, LogicLevel>;
  onPointerDownDrag: (icId: string, e: React.PointerEvent<SVGGElement>) => void;
  onDelete: (icId: string) => void;
  onViewDatasheet?: (instanceId: string, icType: string) => void;
}

function segLvl(netLevels: Record<number, LogicLevel>, nodeToNet: Record<NodeId, number>, icId: string, pin: number): LogicLevel {
  const node = icPinId(icId, pin);
  const net = nodeToNet[node];
  return net !== undefined ? netLevels[net] ?? 'Z' : 'Z';
}

export function SevenSegmentDisplay({
  ic,
  powered,
  nodeToNet,
  netLevels,
  onPointerDownDrag,
  onDelete,
  onViewDatasheet,
}: SevenSegmentDisplayProps) {
  const xStart = colToX(ic.startCol);
  const cx = xStart + 34;
  const cy = ROW_Y.e + 40;

  const segOn = (level: LogicLevel): boolean => level === 'HIGH';

  const a = segOn(segLvl(netLevels, nodeToNet, ic.id, 1));
  const b = segOn(segLvl(netLevels, nodeToNet, ic.id, 2));
  const c = segOn(segLvl(netLevels, nodeToNet, ic.id, 3));
  const d = segOn(segLvl(netLevels, nodeToNet, ic.id, 4));
  const e = segOn(segLvl(netLevels, nodeToNet, ic.id, 5));
  const f = segOn(segLvl(netLevels, nodeToNet, ic.id, 6));
  const g = segOn(segLvl(netLevels, nodeToNet, ic.id, 7));
  const dp = segOn(segLvl(netLevels, nodeToNet, ic.id, 9));

  const w = 68;   // display width
  const h = 96;   // display height
  const t = 8;    // segment thickness
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const ym = cy;

  const handleContextMenu = (e: React.PointerEvent<SVGGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (onViewDatasheet) {
      const choice = window.confirm(`View info for ${ic.id}?\n\nOK = View info\nCancel = Delete`);
      if (choice) {
        onViewDatasheet(ic.id, '7SEG-DISPLAY');
      } else {
        onDelete(ic.id);
      }
    } else {
      onDelete(ic.id);
    }
  };

  return (
    <g
      data-testid={`7seg-${ic.id}`}
      className="cursor-grab active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.button === 0) onPointerDownDrag(ic.id, e);
      }}
      onContextMenu={handleContextMenu}
    >
      {/* Display bezel */}
      <rect x={x0 - 8} y={y0 - 8} width={w + 16} height={h + 16} rx={10} fill="#0f172a" stroke="#475569" strokeWidth={2} />
      <rect x={x0} y={y0} width={w} height={h} rx={6} fill="#020617" stroke="#334155" strokeWidth={1} />

      {/* Segment a (top horizontal) */}
      <rect x={x0 + t} y={y0} width={w - 2 * t} height={t} rx={2} fill={a ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={a ? 1 : 0.3} />
      {/* Segment b (top-right vertical) */}
      <rect x={x1 - t} y={y0 + t} width={t} height={ym - y0 - t} rx={2} fill={b ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={b ? 1 : 0.3} />
      {/* Segment c (bottom-right vertical) */}
      <rect x={x1 - t} y={ym} width={t} height={y1 - ym - t} rx={2} fill={c ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={c ? 1 : 0.3} />
      {/* Segment d (bottom horizontal) */}
      <rect x={x0 + t} y={y1 - t} width={w - 2 * t} height={t} rx={2} fill={d ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={d ? 1 : 0.3} />
      {/* Segment e (bottom-left vertical) */}
      <rect x={x0} y={ym} width={t} height={y1 - ym - t} rx={2} fill={e ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={e ? 1 : 0.3} />
      {/* Segment f (top-left vertical) */}
      <rect x={x0} y={y0 + t} width={t} height={ym - y0 - t} rx={2} fill={f ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={f ? 1 : 0.3} />
      {/* Segment g (middle horizontal) */}
      <rect x={x0 + t} y={ym - t / 2} width={w - 2 * t} height={t} rx={2} fill={g ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={g ? 1 : 0.3} />
      {/* Segment dp (decimal point) */}
      <circle cx={x1 + 6} cy={y1 - 10} r={4} fill={dp ? '#ef4444' : '#1f2937'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={dp ? 1 : 0.3} />

      {/* Segment labels */}
      <text x={cx} y={y0 - 14} textAnchor="middle" fill="#64748b" fontSize={9} fontFamily="monospace" fontWeight="600">7-SEG</text>

      {/* Power indicator */}
      <circle cx={x0 - 14} cy={y0 - 14} r={5} fill={powered ? '#10b981' : '#334155'} stroke="#475569" strokeWidth={1} />
      <text x={x0 - 14} y={y0 - 11} textAnchor="middle" fill="#0f172a" fontSize={8} fontWeight="700">•</text>

      {/* Pin labels below */}
      <text x={x0 + 6} y={y1 + 14} fill="#64748b" fontSize={8} fontFamily="monospace" fontWeight="600">a b c d e f g dp</text>

      {/* Info / datasheet button */}
      {onViewDatasheet && (
        <g
          data-testid={`info-7seg-${ic.id}`}
          className="cursor-pointer"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onViewDatasheet(ic.id, '7SEG-DISPLAY');
          }}
        >
          <circle cx={x1 + 4} cy={y0 - 14} r={5} fill="#334155" />
          <circle cx={x1 + 4} cy={y0 - 14} r={2} fill="#94a3b8" />
        </g>
      )}
      {/* Delete button */}
      <g
        data-testid={`delete-7seg-${ic.id}`}
        className="cursor-pointer"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(ic.id);
        }}
      >
        <circle cx={x1 + 14} cy={y0 - 14} r={5} fill="#334155" />
        <text x={x1 + 14} y={y0 - 11} textAnchor="middle" fill="#fca5a5" fontSize={8} fontWeight="700">×</text>
      </g>
    </g>
  );
}