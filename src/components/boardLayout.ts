import {
  BOT_ROWS,
  COLS,
  TOP_ROWS,
  type BoardRow,
  type NodeId,
  type RailId,
} from '../engine/types.ts';

export const SVG_WIDTH = 1000;
export const SVG_HEIGHT = 560;

export const COL_START_X = 310;
export const COL_STEP = 22;
export const BOARD_OFFSET_Y = 60;

export const RAIL_Y: Record<RailId, number> = {
  top_pos: 52 + BOARD_OFFSET_Y,
  top_neg: 74 + BOARD_OFFSET_Y,
  bot_pos: 384 + BOARD_OFFSET_Y,
  bot_neg: 406 + BOARD_OFFSET_Y,
};

export const ROW_Y: Record<BoardRow, number> = {
  a: 122 + BOARD_OFFSET_Y,
  b: 144 + BOARD_OFFSET_Y,
  c: 166 + BOARD_OFFSET_Y,
  d: 188 + BOARD_OFFSET_Y,
  e: 210 + BOARD_OFFSET_Y,
  f: 254 + BOARD_OFFSET_Y,
  g: 276 + BOARD_OFFSET_Y,
  h: 298 + BOARD_OFFSET_Y,
  i: 320 + BOARD_OFFSET_Y,
  j: 342 + BOARD_OFFSET_Y,
};

export const TERMINAL_POS: Record<string, { x: number; y: number }> = {
  'term:vcc': { x: 202, y: 40 },
  'term:gnd': { x: 202, y: 68 },
  'term:sw:0': { x: 202, y: 114 },
  'term:sw:1': { x: 202, y: 138 },
  'term:sw:2': { x: 202, y: 162 },
  'term:sw:3': { x: 202, y: 186 },
  'term:pulse:0:q': { x: 202, y: 234 },
  'term:pulse:0:qb': { x: 202, y: 254 },
  'term:pulse:1:q': { x: 202, y: 278 },
  'term:pulse:1:qb': { x: 202, y: 298 },
  'term:clk': { x: 202, y: 342 },
  'term:led:0': { x: 202, y: 456 },
  'term:led:1': { x: 202, y: 480 },
  'term:led:2': { x: 202, y: 504 },
  'term:led:3': { x: 202, y: 528 },
};

export function colToX(col: number): number {
  return COL_START_X + (col - 1) * COL_STEP;
}

export function snapStartColFromX(svgX: number): number {
  const raw = Math.round((svgX - COL_START_X) / COL_STEP) + 1 - 3;
  return Math.max(1, Math.min(COLS - 6, raw));
}

export function getNodePos(nodeId: NodeId): { x: number; y: number } | null {
  if (nodeId in TERMINAL_POS) {
    return TERMINAL_POS[nodeId];
  }
  const parts = nodeId.split(':');
  if (parts[0] === 'bb' && parts.length === 3) {
    const col = Number(parts[1]);
    const row = parts[2] as BoardRow;
    if (col >= 1 && col <= COLS && row in ROW_Y) {
      return { x: colToX(col), y: ROW_Y[row] };
    }
  }
  if (parts[0] === 'rail' && parts.length === 3) {
    const rail = parts[1] as RailId;
    const col = Number(parts[2]);
    if (rail in RAIL_Y && col >= 1 && col <= COLS) {
      return { x: colToX(col), y: RAIL_Y[rail] };
    }
  }
  return null;
}

export function clientToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const transformed = pt.matrixTransform(ctm.inverse());
  return { x: transformed.x, y: transformed.y };
}

export const ALL_RAIL_ROWS: Array<{ id: RailId; label: string; isPos: boolean }> = [
  { id: 'top_pos', label: '+', isPos: true },
  { id: 'top_neg', label: '−', isPos: false },
  { id: 'bot_pos', label: '+', isPos: true },
  { id: 'bot_neg', label: '−', isPos: false },
];

export const BREADBOARD_ROWS = [...TOP_ROWS, ...BOT_ROWS];
