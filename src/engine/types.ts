export type LogicLevel = 'HIGH' | 'LOW' | 'Z';
export type BitLevel = 'HIGH' | 'LOW';
export type PinType = 'input' | 'output' | 'power' | 'nc';

export interface PinDef {
  number: number;
  name: string;
  type: PinType;
}

export type ICState = Record<string, unknown>;

export interface ICDefinition {
  id: string;
  name: string;
  pinCount: number;
  pins: PinDef[];
  // Power pin numbers; default to the classic 14-pin DIP VCC=14 / GND=7.
  vccPin?: number;
  gndPin?: number;
  evaluate: (
    inputs: Record<number, BitLevel>,
    state?: ICState,
  ) => Record<number, BitLevel>;
}

export const COLS = 30;
export const TOP_ROWS = ['a', 'b', 'c', 'd', 'e'] as const;
export const BOT_ROWS = ['f', 'g', 'h', 'i', 'j'] as const;
export const ALL_ROWS = [...TOP_ROWS, ...BOT_ROWS] as const;

export type BoardRow = (typeof ALL_ROWS)[number];
export type RailId = 'top_pos' | 'top_neg' | 'bot_pos' | 'bot_neg';

export const RAIL_IDS: RailId[] = ['top_pos', 'top_neg', 'bot_pos', 'bot_neg'];

export type NodeId = string;

export interface Wire {
  id: string;
  from: NodeId;
  to: NodeId;
  color: string;
  // Offset of the curve's midpoint control point. Default { dx: 0, dy: 0 }.
  bend?: { dx: number; dy: number };
}

export interface PlacedIC {
  id: string;
  type: string;
  startCol: number;
}

export interface TrainerInputs {
  powerOn: boolean;
  switches: [boolean, boolean, boolean, boolean];
  pulses?: [boolean, boolean];
  clockHigh?: boolean;
}

export interface SimWarning {
  id: string;
  type: 'NO_POWER' | 'CONTENTION' | 'FLOATING_INPUT' | 'OSCILLATION';
  message: string;
  icId?: string;
  net?: number;
}

export interface SimulationResult {
  netLevels: Record<number, LogicLevel>;
  nodeToNet: Record<NodeId, number>;
  ledStates: [boolean, boolean, boolean, boolean];
  icPowered: Record<string, boolean>;
  icStates: Record<string, ICState>;
  floatingPins: Record<string, number[]>;
  contentionNets: number[];
  oscillation: boolean;
  warnings: SimWarning[];
  // Settled level of each clock pin this timestep, keyed by ic pin id.
  // Pass back as prevClockLevels on the next call so edges are detected
  // against the previous timestep's level.
  clockLevels: Record<string, LogicLevel>;
  // Rising clock edges detected exactly once per timestep (LOW -> HIGH).
  clockEdges: Record<string, boolean>;
}

export function holeId(col: number, row: BoardRow): NodeId {
  return `bb:${col}:${row}`;
}

export function railHoleId(rail: RailId, col: number): NodeId {
  return `rail:${rail}:${col}`;
}

export function icPinId(icId: string, pin: number): NodeId {
  return `ic:${icId}:pin:${pin}`;
}
