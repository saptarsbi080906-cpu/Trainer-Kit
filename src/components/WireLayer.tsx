import type { NodeId, Wire } from '../engine/types.ts';
import { getNodePos, clientToSvgPoint } from './boardLayout.ts';

interface WireLayerProps {
  wires: Wire[];
  wireStart: NodeId | null;
  pointerPos: { x: number; y: number } | null;
  activeWireColor: string;
  nodeToNet: Record<NodeId, number>;
  contentionNets: number[];
  selectedWire: string | null;
  hoveredWire: string | null;
  onSelectWire: (wireId: string | null) => void;
  onWireBendDrag: (wireId: string, dx: number, dy: number) => void;
  onResetBend: (wireId: string) => void;
  onHoverWire: (wireId: string | null) => void;
}

function wirePath(
  a: { x: number; y: number },
  b: { x: number; y: number },
  bend: { dx: number; dy: number } | undefined,
): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  // Default arc: when no bend is set, lift the midpoint up by ~15% of length (max 60px).
  let offsetX = 0;
  let offsetY = 0;
  if (bend && (bend.dx !== 0 || bend.dy !== 0)) {
    offsetX = bend.dx;
    offsetY = bend.dy;
  } else if (len > 0) {
    offsetY = -Math.min(60, len * 0.15);
  }
  const cx1 = mx + offsetX;
  const cy1 = my + offsetY;
  // Both control points at the midpoint + bend offset => single bulge.
  return `M ${a.x} ${a.y} C ${cx1} ${cy1}, ${cx1} ${cy1}, ${b.x} ${b.y}`;
}

export function WireLayer({
  wires,
  wireStart,
  pointerPos,
  activeWireColor,
  nodeToNet,
  contentionNets,
  selectedWire,
  hoveredWire,
  onSelectWire,
  onWireBendDrag,
  onResetBend,
  onHoverWire,
}: WireLayerProps) {
  const startPos = wireStart ? getNodePos(wireStart) : null;
  const contentionSet = new Set(contentionNets);

  return (
    <g pointerEvents="none">
      {wires.map((w) => {
        const a = getNodePos(w.from);
        const b = getNodePos(w.to);
        if (!a || !b) return null;
        const bend = w.bend ?? { dx: 0, dy: 0 };
        const d = wirePath(a, b, bend);
        const mx = (a.x + b.x) / 2 + bend.dx;
        const my = (a.y + b.y) / 2 + bend.dy;
        const net = nodeToNet[w.from];
        const isContention = net !== undefined && contentionSet.has(net);
        const selected = selectedWire === w.id;
        const hovered = hoveredWire === w.id;

        return (
          <g
            key={w.id}
            data-testid={`wire-${w.id}`}
            pointerEvents="all"
            className="cursor-pointer group"
            onClick={(e) => {
              e.stopPropagation();
              onSelectWire(w.id);
            }}
          >
            <title>
              {selected ? 'Selected wire — click handle to bend, double-click to reset' : 'Click wire to select'}
            </title>
            {/* Hit target */}
            <path
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={12}
              onMouseEnter={() => onHoverWire(w.id)}
              onMouseLeave={() => onHoverWire(null)}
            />
            {/* Darker outline under the wire (wider stroke) */}
            <path
              d={d}
              fill="none"
              stroke="rgba(0,0,0,0.45)"
              strokeOpacity={0.5}
              strokeWidth={6}
              strokeLinecap="round"
            />
            {isContention && (
              <path
                d={d}
                fill="none"
                stroke="#ef4444"
                strokeOpacity={0.75}
                strokeWidth={6}
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
            )}
            {/* The wire itself: stroke width 4, round caps */}
            <path
              d={d}
              fill="none"
              stroke={selected ? '#fbbf24' : w.color}
              strokeWidth={selected || hovered ? 5 : 4}
              strokeLinecap="round"
              style={{
                filter: hovered && !selected ? 'brightness(1.15)' : 'none',
              }}
            />
            {/* Small circles at both ends */}
            <circle cx={a.x} cy={a.y} r={3} fill={w.color} stroke="#0f172a" strokeWidth={0.8} />
            <circle cx={b.x} cy={b.y} r={3} fill={w.color} stroke="#0f172a" strokeWidth={0.8} />
            {/* Midpoint bend handle (show when selected or hovered) */}
            {(selected || hovered) && (
              <g
                data-testid={`wire-bend-${w.id}`}
                className="cursor-grab"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const el = e.currentTarget as SVGGraphicsElement;
                  el.setPointerCapture(e.pointerId);
                  onSelectWire(w.id);
                }}
                onPointerMove={(e) => {
                  if (e.buttons === 0) return;
                  const pt = clientToSvgPoint(e.currentTarget.ownerSVGElement!, e.clientX, e.clientY);
                  const nx = pt.x - (a.x + b.x) / 2;
                  const ny = pt.y - (a.y + b.y) / 2;
                  onWireBendDrag(w.id, nx, ny);
                }}
                onPointerUp={(e) => {
                  const el = e.currentTarget as SVGGraphicsElement;
                  el.releasePointerCapture(e.pointerId);
                }}
              >
                <circle cx={mx} cy={my} r={6} fill="#fbbf24" stroke="#0f172a" strokeWidth={1} />
              </g>
            )}
            {/* Double-click to reset bend */}
            <circle
              cx={mx}
              cy={my}
              r={8}
              fill="transparent"
              pointerEvents={selected || hovered ? 'all' : 'none'}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onResetBend(w.id);
              }}
            />
          </g>
        );
      })}

      {/* Live preview while wiring */}
      {startPos && pointerPos && (
        <path
          d={wirePath(startPos, pointerPos, undefined)}
          fill="none"
          stroke={activeWireColor}
          strokeWidth={2.5}
          strokeDasharray="5 4"
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
    </g>
  );
}
