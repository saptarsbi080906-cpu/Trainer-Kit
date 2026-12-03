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

type Pt = { x: number; y: number };
type Bend = { dx: number; dy: number } | undefined;

// Offset of the curve's midpoint from the straight-line midpoint.
// A stored bend of (0,0) means "default arc".
function midOffset(a: Pt, b: Pt, bend: Bend): Pt {
  if (bend && (bend.dx !== 0 || bend.dy !== 0)) return { x: bend.dx, y: bend.dy };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return { x: 0, y: 0 };
  // Unit normal, pointing up on screen (right for vertical wires).
  let nx = dy / len;
  let ny = -dx / len;
  if (ny > 0 || (ny === 0 && nx < 0)) {
    nx = -nx;
    ny = -ny;
  }
  const sag = Math.min(46, 8 + len * 0.18);
  return { x: nx * sag, y: ny * sag };
}

// Cubic Bezier with both control points shifted by u. The curve's midpoint is
// then exactly mid + 0.75*u, so u = offset * 4/3 puts the curve through the handle.
function wireGeometry(a: Pt, b: Pt, bend: Bend): { d: string; handle: Pt } {
  const m = midOffset(a, b, bend);
  const ux = (m.x * 4) / 3;
  const uy = (m.y * 4) / 3;
  const d = `M ${a.x} ${a.y} C ${a.x + ux} ${a.y + uy}, ${b.x + ux} ${b.y + uy}, ${b.x} ${b.y}`;
  return { d, handle: { x: (a.x + b.x) / 2 + m.x, y: (a.y + b.y) / 2 + m.y } };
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
        const { d, handle } = wireGeometry(a, b, w.bend);
        const net = nodeToNet[w.from];
        const isContention = net !== undefined && contentionSet.has(net);
        const selected = selectedWire === w.id;
        const hovered = hoveredWire === w.id;

        return (
          <g
            key={w.id}
            data-testid={`wire-${w.id}`}
            onMouseEnter={() => onHoverWire(w.id)}
            onMouseLeave={() => onHoverWire(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectWire(w.id);
            }}
          >
            {/* Hit target: only the stroke is clickable, not the area inside the curve */}
            <path
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={14}
              pointerEvents="stroke"
              className="cursor-pointer"
            >
              <title>
                {selected
                  ? 'Drag the dot to bend | Double-click it to reset | Delete to remove | Esc to deselect'
                  : 'Click to select wire'}
              </title>
            </path>

            {/* Selection glow */}
            {selected && (
              <path
                d={d}
                fill="none"
                stroke="#fbbf24"
                strokeOpacity={0.35}
                strokeWidth={11}
                strokeLinecap="round"
              />
            )}

            {/* Dark outline so the wire stays visible over anything */}
            <path
              d={d}
              fill="none"
              stroke="rgba(0,0,0,0.5)"
              strokeWidth={6.5}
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

            {/* The wire itself */}
            <path
              d={d}
              fill="none"
              stroke={w.color}
              strokeWidth={selected || hovered ? 5 : 4}
              strokeLinecap="round"
              style={{ filter: hovered && !selected ? 'brightness(1.15)' : 'none' }}
            />

            {/* End plugs */}
            <circle cx={a.x} cy={a.y} r={3} fill={w.color} stroke="#0f172a" strokeWidth={0.8} />
            <circle cx={b.x} cy={b.y} r={3} fill={w.color} stroke="#0f172a" strokeWidth={0.8} />

            {/* Bend handle: sits exactly on the wire, drawn last so it is on top */}
            {(selected || hovered) && (
              <g
                data-testid={`wire-bend-${w.id}`}
                pointerEvents="all"
                className="cursor-grab"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSelectWire(w.id);
                }}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const svg = e.currentTarget.ownerSVGElement;
                  if (!svg) return;
                  const pt = clientToSvgPoint(svg, e.clientX, e.clientY);
                  const ox = pt.x - (a.x + b.x) / 2;
                  const oy = pt.y - (a.y + b.y) / 2;
                  // (0,0) means "default arc", so nudge if the user lands exactly on it
                  onWireBendDrag(w.id, ox === 0 && oy === 0 ? 0.01 : ox, oy);
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onResetBend(w.id);
                }}
              >
                <circle cx={handle.x} cy={handle.y} r={12} fill="transparent" />
                <circle cx={handle.x} cy={handle.y} r={6} fill="#fbbf24" stroke="#0f172a" strokeWidth={1} />
              </g>
            )}
          </g>
        );
      })}

      {/* Live preview while wiring */}
      {startPos && pointerPos && (
        <path
          d={wireGeometry(startPos, pointerPos, undefined).d}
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