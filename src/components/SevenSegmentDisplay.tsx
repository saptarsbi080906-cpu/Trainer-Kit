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
      {/* Display bezel - black plastic housing */}
      <rect x={x0 - 10} y={y0 - 10} width={w + 20} height={h + 20} rx={12} fill="#020617" stroke="#475569" strokeWidth={2} />
      {/* Bezel inner edge */}
      <rect x={x0 - 8} y={y0 - 8} width={w + 16} height={h + 16} rx={10} fill="none" stroke="#1e293b" strokeWidth={1} opacity={0.6} />
      {/* Display window - dark glass */}
      <rect x={x0} y={y0} width={w} height={h} rx={6} fill="#0f172a" stroke="#334155" strokeWidth={1} />

      {/* Segment a (top horizontal) */}
      <rect x={x0 + t} y={y0} width={w - 2 * t} height={t} rx={2} fill={a ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={a ? 1 : 0.2} />
      {/* Segment b (top-right vertical) */}
      <rect x={x1 - t} y={y0 + t} width={t} height={ym - y0 - t} rx={2} fill={b ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={b ? 1 : 0.2} />
      {/* Segment c (bottom-right vertical) */}
      <rect x={x1 - t} y={ym} width={t} height={y1 - ym - t} rx={2} fill={c ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={c ? 1 : 0.2} />
      {/* Segment d (bottom horizontal) */}
      <rect x={x0 + t} y={y1 - t} width={w - 2 * t} height={t} rx={2} fill={d ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={d ? 1 : 0.2} />
      {/* Segment e (bottom-left vertical) */}
      <rect x={x0} y={ym} width={t} height={y1 - ym - t} rx={2} fill={e ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={e ? 1 : 0.2} />
      {/* Segment f (top-left vertical) */}
      <rect x={x0} y={y0 + t} width={t} height={ym - y0 - t} rx={2} fill={f ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={f ? 1 : 0.2} />
      {/* Segment g (middle horizontal) */}
      <rect x={x0 + t} y={ym - t / 2} width={w - 2 * t} height={t} rx={2} fill={g ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={g ? 1 : 0.2} />
      {/* Segment dp (decimal point) */}
      <circle cx={x1 + 6} cy={y1 - 10} r={4} fill={dp ? '#dc2626' : '#1e1e1e'} stroke={powered ? '#475569' : '#334155'} strokeWidth={1} opacity={dp ? 1 : 0.2} />

      {/* Segment labels - quiet */}
      <text x={cx} y={y0 - 14} textAnchor="middle" fill="#64748b" fontSize={9} fontFamily="monospace" fontWeight="600">7-SEG</text>

      {/* Pin labels below - quiet */}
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
          <circle cx={x1 + 4} cy={y0 - 14} r={4} fill="#334155" />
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
        <circle cx={x1 + 14} cy={y0 - 14} r={4} fill="#334155" />
        <path
          d={`M ${x1 + 12} ${y0 - 16} L ${x1 + 16} ${y0 - 12} M ${x1 + 16} ${y0 - 16} L ${x1 + 12} ${y0 - 12}`}
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}