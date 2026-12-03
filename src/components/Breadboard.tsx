import { COLS, RAIL_HOLES, holeId, railHoleId, type NodeId } from '../engine/types.ts';
import {
  ALL_RAIL_ROWS,
  BOARD_OFFSET_Y,
  BREADBOARD_ROWS,
  COL_START_X,
  COL_STEP,
  RAIL_Y,
  ROW_Y,
  colToX,
} from './boardLayout.ts';

interface BreadboardProps {
  wireStart: NodeId | null;
  hoveredNode: NodeId | null;
  activeNet: number | null;
  nodeToNet: Record<NodeId, number>;
  ghostCol: number | null;
  onHoleClick: (node: NodeId) => void;
  onHoleHover: (node: NodeId | null) => void;
}

export function Breadboard({
  wireStart,
  hoveredNode,
  activeNet,
  nodeToNet,
  ghostCol,
  onHoleClick,
  onHoleHover,
}: BreadboardProps) {
  const cols = Array.from({ length: COLS }, (_, i) => i + 1);
  const railCols = Array.from({ length: RAIL_HOLES }, (_, i) => i + 1);
  const labelCols = cols.filter((c) => c === 1 || c % 5 === 0 || c === COLS);

  const renderHole = (id: NodeId, cx: number, cy: number, title: string) => {
    const isStart = wireStart === id;
    const isHovered = hoveredNode === id;
    const sameNet = activeNet !== null && nodeToNet[id] === activeNet;

    return (
      <g
        key={id}
        data-testid={`hole-${id}`}
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onHoleClick(id);
        }}
        onMouseEnter={() => onHoleHover(id)}
        onMouseLeave={() => onHoleHover(null)}
      >
        <title>{title}</title>
        {(sameNet || isStart || isHovered) && (
          <circle
            cx={cx}
            cy={cy}
            r={7}
            fill={isStart ? '#facc15' : '#38bdf8'}
            opacity={isStart ? 0.55 : 0.3}
            pointerEvents="none"
          />
        )}
        <rect
          x={cx - 4}
          y={cy - 4}
          width={8}
          height={8}
          rx={1.5}
          fill="#1e293b"
          stroke={isStart ? '#facc15' : '#94a3b8'}
          strokeWidth={isStart ? 1.5 : 0.7}
        />
      </g>
    );
  };

  return (
    <g>
      {/* Breadboard plastic body */}
      <rect
        x={410}
        y={33 + BOARD_OFFSET_Y}
        width={1109}
        height={410}
        rx={10}
        fill="#f1f5f9"
        stroke="#cbd5e1"
        strokeWidth={2}
      />

      {/* Power rail stripe lines */}
      {ALL_RAIL_ROWS.map((r) => {
        const y = RAIL_Y[r.id];
        return (
          <g key={r.id}>
            <line
              x1={COL_START_X - 10}
              y1={y + (r.isPos ? -10 : 10)}
              x2={colToX(COLS) + 10}
              y2={y + (r.isPos ? -10 : 10)}
              stroke={r.isPos ? '#ef4444' : '#3b82f6'}
              strokeWidth={2}
            />
            <text
              x={418}
              y={y + 6}
              fill={r.isPos ? '#dc2626' : '#2563eb'}
              fontSize={18}
              fontWeight={720}
            >
              {r.label}
            </text>
            {railCols.map((col) =>
              renderHole(
                railHoleId(r.id, col),
                colToX(col),
                y,
                `Rail ${r.id} col ${col}`,
              ),
            )}
          </g>
        );
      })}

      {/* Center DIP trough/gap */}
      <rect
        x={425}
        y={222 + BOARD_OFFSET_Y}
        width={1078}
        height={20}
        rx={3}
        fill="#cbd5e1"
        stroke="#94a3b8"
        strokeWidth={0.8}
      />

      {/* Row labels a-e, f-j */}
      {BREADBOARD_ROWS.map((row) => (
        <text
          key={row}
          x={425}
          y={ROW_Y[row] + 4}
          fill="#475569"
          fontSize={13}
          fontWeight={720}
          textAnchor="middle"
        >
          {row}
        </text>
      ))}

      {/* Column numbers (1, 5, 10, ..., 60, 63) */}
      {labelCols.map((col) => {
        const x = colToX(col);
        return (
          <g key={`lbl-${col}`}>
            <text x={x} y={106 + BOARD_OFFSET_Y} fill="#64748b" fontSize={13} fontWeight={600} textAnchor="middle">
              {col}
            </text>
            <text x={x} y={362 + BOARD_OFFSET_Y} fill="#64748b" fontSize={13} fontWeight={600} textAnchor="middle">
              {col}
            </text>
          </g>
        );
      })}

      {/* Terminal strip holes a-j */}
      {cols.map((col) =>
        BREADBOARD_ROWS.map((row) =>
          renderHole(holeId(col, row), colToX(col), ROW_Y[row], `Hole ${col}${row}`),
        ),
      )}

      {/* Drag snap ghost preview */}
      {ghostCol !== null && (
        <rect
          x={colToX(ghostCol) - 10}
          y={ROW_Y.e + 2}
          width={6 * COL_STEP + 20}
          height={ROW_Y.f - ROW_Y.e - 4}
          rx={4}
          fill="#38bdf8"
          fillOpacity={0.28}
          stroke="#0284c7"
          strokeWidth={2}
          strokeDasharray="4 3"
          pointerEvents="none"
        />
      )}
    </g>
  );
}
