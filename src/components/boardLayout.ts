import {
  BOT_ROWS,
  COLS,
  TOP_ROWS,
  type BoardRow,
  type NodeId,
  type RailId,
} from '../engine/types.ts';

export const SVG_WIDTH = 1530;
export const SVG_HEIGHT = 660;

export const COL_START_X = 440;
export const COL_STEP = 17;
export const BOARD_OFFSET_Y = 80;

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
  'term:vcc': { x: 300, y: 40 },
  'term:gnd': { x: 300, y: 68 },
  'term:sw:0': { x: 300, y: 114 },
  'term:sw:1': { x: 300, y: 134 },
  'term:sw:2': { x: 300, y: 154 },
  'term:sw:3': { x: 300, y: 174 },
  'term:sw:4': { x: 300, y: 194 },
  'term:sw:5': { x: 300, y: 214 },
  'term:pulse:0:q': { x: 300, y: 264 },
  'term:pulse:0:qb': { x: 300, y: 284 },
  'term:pulse:1:q': { x: 300, y: 308 },
  'term:pulse:1:qb': { x: 300, y: 328 },
  'term:clk': { x: 300, y: 374 },
  'term:led:0': { x: 300, y: 486 },
  'term:led:1': { x: 300, y: 506 },
  'term:led:2': { x: 300, y: 526 },
  'term:led:3': { x: 300, y: 546 },
  'term:led:4': { x: 300, y: 566 },
  'term:led:5': { x: 300, y: 586 },
};

export function colToX(col: number): number {
  return COL_START_X + (col - 1) * COL_STEP;
}

export function snapStartColFromX(svgX: number): number {
  const raw = Math.round((svgX - COL_START_X) / COL_STEP) + 1 - 3;
  return Math.max(1, Math.min(COLS - 7, raw));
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
