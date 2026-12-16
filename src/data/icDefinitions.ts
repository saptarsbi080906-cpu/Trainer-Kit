import type { BitLevel, ICDefinition, ICState, PinDef } from '../engine/types.ts';

function bit(high: boolean): BitLevel {
  return high ? 'HIGH' : 'LOW';
}

function isHigh(level: BitLevel | undefined): boolean {
  return level !== 'LOW';
}

// Standard Quad 2-input gate pinout (7400, 7408, 7432, 7486)
// Gates: (1,2)->3, (4,5)->6, (9,10)->8, (12,13)->11; Pin 7 = GND, Pin 14 = VCC
const QUAD_GATE_PINS: PinDef[] = [
  { number: 1, name: '1A', type: 'input' },
  { number: 2, name: '1B', type: 'input' },
  { number: 3, name: '1Y', type: 'output' },
  { number: 4, name: '2A', type: 'input' },
  { number: 5, name: '2B', type: 'input' },
  { number: 6, name: '2Y', type: 'output' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: '3Y', type: 'output' },
  { number: 9, name: '3A', type: 'input' },
  { number: 10, name: '3B', type: 'input' },
  { number: 11, name: '4Y', type: 'output' },
  { number: 12, name: '4A', type: 'input' },
  { number: 13, name: '4B', type: 'input' },
  { number: 14, name: 'VCC', type: 'power' },
];

function evalQuadGate(
  inputs: Record<number, BitLevel>,
  fn: (a: boolean, b: boolean) => boolean,
): Record<number, BitLevel> {
  return {
    3: bit(fn(isHigh(inputs[1]), isHigh(inputs[2]))),
    6: bit(fn(isHigh(inputs[4]), isHigh(inputs[5]))),
    8: bit(fn(isHigh(inputs[9]), isHigh(inputs[10]))),
    11: bit(fn(isHigh(inputs[12]), isHigh(inputs[13]))),
  };
}

// 7410 Triple 3-Input NAND pinout:
// 1 1A, 2 1B, 3 1C, 4 1Y, 5 2A, 6 2B, 7 GND,
// 8 2C, 9 2Y, 10 3A, 11 3B, 12 3C, 13 3Y, 14 VCC
const TRIPLE_NAND_7410_PINS: PinDef[] = [
  { number: 1, name: '1A', type: 'input' },
  { number: 2, name: '1B', type: 'input' },
  { number: 3, name: '1C', type: 'input' },
  { number: 4, name: '1Y', type: 'output' },
  { number: 5, name: '2A', type: 'input' },
  { number: 6, name: '2B', type: 'input' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: '2C', type: 'input' },
  { number: 9, name: '2Y', type: 'output' },
  { number: 10, name: '3A', type: 'input' },
  { number: 11, name: '3B', type: 'input' },
  { number: 12, name: '3C', type: 'input' },
  { number: 13, name: '3Y', type: 'output' },
  { number: 14, name: 'VCC', type: 'power' },
];

function evalTripleNand7410(inputs: Record<number, BitLevel>): Record<number, BitLevel> {
  return {
    4: bit(!(isHigh(inputs[1]) && isHigh(inputs[2]) && isHigh(inputs[3]))),
    9: bit(!(isHigh(inputs[5]) && isHigh(inputs[6]) && isHigh(inputs[8]))),
    13: bit(!(isHigh(inputs[10]) && isHigh(inputs[11]) && isHigh(inputs[12]))),
  };
}

// 7402 Quad 2-input NOR pinout: outputs on 1, 4, 10, 13; inputs on 2,3 / 5,6 / 8,9 / 11,12
const NOR_7402_PINS: PinDef[] = [
  { number: 1, name: '1Y', type: 'output' },
  { number: 2, name: '1A', type: 'input' },
  { number: 3, name: '1B', type: 'input' },
  { number: 4, name: '2Y', type: 'output' },
  { number: 5, name: '2A', type: 'input' },
  { number: 6, name: '2B', type: 'input' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: '3A', type: 'input' },
  { number: 9, name: '3B', type: 'input' },
  { number: 10, name: '3Y', type: 'output' },
  { number: 11, name: '4A', type: 'input' },
  { number: 12, name: '4B', type: 'input' },
  { number: 13, name: '4Y', type: 'output' },
  { number: 14, name: 'VCC', type: 'power' },
];

// 7404 Hex Inverter pinout: (1->2), (3->4), (5->6), (9->8), (11->10), (13->12)
const NOT_7404_PINS: PinDef[] = [
  { number: 1, name: '1A', type: 'input' },
  { number: 2, name: '1Y', type: 'output' },
  { number: 3, name: '2A', type: 'input' },
  { number: 4, name: '2Y', type: 'output' },
  { number: 5, name: '3A', type: 'input' },
  { number: 6, name: '3Y', type: 'output' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: '4Y', type: 'output' },
  { number: 9, name: '4A', type: 'input' },
  { number: 10, name: '5Y', type: 'output' },
  { number: 11, name: '5A', type: 'input' },
  { number: 12, name: '6Y', type: 'output' },
  { number: 13, name: '6A', type: 'input' },
  { number: 14, name: 'VCC', type: 'power' },
];

// 7474 Dual D-Type Positive-Edge Flip-Flop
const DFF_7474_PINS: PinDef[] = [
  { number: 1, name: 'CLR1', type: 'input' },
  { number: 2, name: 'D1', type: 'input' },
  { number: 3, name: 'CLK1', type: 'input' },
  { number: 4, name: 'PRE1', type: 'input' },
  { number: 5, name: 'Q1', type: 'output' },
  { number: 6, name: 'Q1bar', type: 'output' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: 'Q2bar', type: 'output' },
  { number: 9, name: 'Q2', type: 'output' },
  { number: 10, name: 'PRE2', type: 'input' },
  { number: 11, name: 'CLK2', type: 'input' },
  { number: 12, name: 'D2', type: 'input' },
  { number: 13, name: 'CLR2', type: 'input' },
  { number: 14, name: 'VCC', type: 'power' },
];

function evalSingle7474(
  key: 'ff1' | 'ff2',
  preLow: boolean,
  clrLow: boolean,
  clk: BitLevel,
  d: BitLevel,
  state: ICState,
  ready: boolean,
): { q: BitLevel; qbar: BitLevel } {
  const qKey = `${key}_q`;
  const clkKey = `${key}_prevClk`;

  let q = (state[qKey] as BitLevel | undefined) ?? 'LOW';
  const prevClk = (state[clkKey] as BitLevel | undefined) ?? clk;

  let qbar: BitLevel;
  if (preLow && clrLow) {
    q = 'HIGH';
    qbar = 'HIGH';
  } else if (preLow) {
    q = 'HIGH';
    qbar = 'LOW';
  } else if (clrLow) {
    q = 'LOW';
    qbar = 'HIGH';
  } else {
    if (ready && prevClk === 'LOW' && clk === 'HIGH') {
      q = d;
    }
    qbar = q === 'HIGH' ? 'LOW' : 'HIGH';
  }

  state[qKey] = q;
  state[clkKey] = clk;
  return { q, qbar };
}

// 7447 BCD to 7-segment decoder/driver pinout (active-low outputs):
// 1 B, 2 C, 3 LT, 4 BI/RBO, 5 f, 6 D, 7 A, 8 GND,
// 9 e, 10 d, 11 c, 12 b, 13 a, 14 g, 15 RBO, 16 VCC
const DECODER_7447_PINS: PinDef[] = [
  { number: 1, name: 'B', type: 'input' },
  { number: 2, name: 'C', type: 'input' },
  { number: 3, name: 'LT', type: 'input' },
  { number: 4, name: 'BI/RBO', type: 'input' },
  { number: 5, name: 'f', type: 'output' },
  { number: 6, name: 'D', type: 'input' },
  { number: 7, name: 'A', type: 'input' },
  { number: 8, name: 'GND', type: 'power' },
  { number: 9, name: 'e', type: 'output' },
  { number: 10, name: 'd', type: 'output' },
  { number: 11, name: 'c', type: 'output' },
  { number: 12, name: 'b', type: 'output' },
  { number: 13, name: 'a', type: 'output' },
  { number: 14, name: 'g', type: 'output' },
  { number: 15, name: 'RBO', type: 'output' },
  { number: 16, name: 'VCC', type: 'power' },
];

// 7447 outputs are active LOW: 0 = segment ON, 1 = segment OFF
// Segment patterns for digits 0-9: a b c d e f g
const SEG_PATTERNS: string[] = [
  '0000001', // 0
  '1001111', // 1
  '0010010', // 2
  '0000110', // 3
  '1001100', // 4
  '0100100', // 5
  '0100000', // 6
  '0001111', // 7
  '0000000', // 8
  '0000100', // 9
];

function eval7447(inputs: Record<number, BitLevel>): Record<number, BitLevel> {
  const a = isHigh(inputs[7]);  // LSB
  const b = isHigh(inputs[1]);
  const c = isHigh(inputs[2]);
  const d = isHigh(inputs[6]);  // MSB

  const n = (d ? 8 : 0) + (c ? 4 : 0) + (b ? 2 : 0) + (a ? 1 : 0);
  const pat = n >= 0 && n <= 9 ? SEG_PATTERNS[n] : '1111111'; // blank for invalid

  return {
    13: pat[0] === '0' ? 'LOW' : 'HIGH',   // a
    12: pat[1] === '0' ? 'LOW' : 'HIGH',   // b
    11: pat[2] === '0' ? 'LOW' : 'HIGH',   // c
    10: pat[3] === '0' ? 'LOW' : 'HIGH',   // d
    9: pat[4] === '0' ? 'LOW' : 'HIGH',    // e
    5: pat[5] === '0' ? 'LOW' : 'HIGH',    // f
    14: pat[6] === '0' ? 'LOW' : 'HIGH',   // g
  };
}

// 7-segment LED display (common cathode). Segment inputs a-g + common + decimal point.
// This is a passive display: inputs light segments when HIGH.
export const SEVEN_SEGMENT_PINS: PinDef[] = [
  { number: 1, name: 'a', type: 'input' },
  { number: 2, name: 'b', type: 'input' },
  { number: 3, name: 'c', type: 'input' },
  { number: 4, name: 'd', type: 'input' },
  { number: 5, name: 'e', type: 'input' },
  { number: 6, name: 'f', type: 'input' },
  { number: 7, name: 'g', type: 'input' },
  { number: 8, name: 'GND', type: 'power' },
  { number: 9, name: 'dp', type: 'input' },
  { number: 10, name: 'NC', type: 'nc' },
  { number: 11, name: 'NC', type: 'nc' },
  { number: 12, name: 'NC', type: 'nc' },
  { number: 13, name: 'NC', type: 'nc' },
  { number: 14, name: 'NC', type: 'nc' },
];

function evalSevenSegment(inputs: Record<number, BitLevel>): Record<number, BitLevel> {
  // Passive display: just echo inputs back as outputs for visual feedback
  const outs: Record<number, BitLevel> = {};
  for (const pin of [1, 2, 3, 4, 5, 6, 7, 9]) {
    const v = inputs[pin];
    if (v !== undefined) outs[pin] = v;
  }
  return outs;
}

// 7476 Dual JK Flip-Flop pinout (negative-edge triggered, preset & clear):
// 1 1CLR, 2 1CLK, 3 1Q, 4 1Qbar, 5 1J, 6 1K, 7 GND,
// 8 2Qbar, 9 2Q, 10 2K, 11 2J, 12 2CLK, 13 2PRE, 14 VCC
const JKFF_7476_PINS: PinDef[] = [
  { number: 1, name: '1CLR', type: 'input' },
  { number: 2, name: '1CLK', type: 'input' },
  { number: 3, name: '1Q', type: 'output' },
  { number: 4, name: '1Qbar', type: 'output' },
  { number: 5, name: '1J', type: 'input' },
  { number: 6, name: '1K', type: 'input' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: '2Qbar', type: 'output' },
  { number: 9, name: '2Q', type: 'output' },
  { number: 10, name: '2K', type: 'input' },
  { number: 11, name: '2J', type: 'input' },
  { number: 12, name: '2CLK', type: 'input' },
  { number: 13, name: '2PRE', type: 'input' },
  { number: 14, name: 'VCC', type: 'power' },
];

// 74112 Dual JK Flip-Flop pinout (negative-edge triggered, preset & clear):
// Note: J/K swapped vs 7476 on pins 5-6
// 1 1CLR, 2 1CLK, 3 1Q, 4 1Qbar, 5 1K, 6 1J, 7 GND,
// 8 2Qbar, 9 2Q, 10 2K, 11 2J, 12 2CLK, 13 2PRE, 14 VCC
const JKFF_74112_PINS: PinDef[] = [
  { number: 1, name: '1CLR', type: 'input' },
  { number: 2, name: '1CLK', type: 'input' },
  { number: 3, name: '1Q', type: 'output' },
  { number: 4, name: '1Qbar', type: 'output' },
  { number: 5, name: '1K', type: 'input' },
  { number: 6, name: '1J', type: 'input' },
  { number: 7, name: 'GND', type: 'power' },
  { number: 8, name: '2Qbar', type: 'output' },
  { number: 9, name: '2Q', type: 'output' },
  { number: 10, name: '2K', type: 'input' },
  { number: 11, name: '2J', type: 'input' },
  { number: 12, name: '2CLK', type: 'input' },
  { number: 13, name: '2PRE', type: 'input' },
  { number: 14, name: 'VCC', type: 'power' },
];

// Single JK flip-flop evaluation (negative-edge triggered)
// J,K inputs sampled on falling edge of CLK (HIGH→LOW)
// PRE/CLR active-low asynchronous overrides
function evalSingleJK(
  key: 'ff1' | 'ff2',
  j: BitLevel,
  k: BitLevel,
  clk: BitLevel,
  preLow: boolean,
  clrLow: boolean,
  state: ICState,
  ready: boolean,
): { q: BitLevel; qbar: BitLevel } {
  const qKey = `${key}_q`;
  const clkKey = `${key}_prevClk`;

  let q = (state[qKey] as BitLevel | undefined) ?? 'LOW';
  const prevClk = (state[clkKey] as BitLevel | undefined) ?? clk;

  let qbar: BitLevel;
  if (preLow && clrLow) {
    q = 'HIGH';
    qbar = 'HIGH';
  } else if (preLow) {
    q = 'HIGH';
    qbar = 'LOW';
  } else if (clrLow) {
    q = 'LOW';
    qbar = 'HIGH';
  } else {
    const jHigh = j === 'HIGH';
    const kHigh = k === 'HIGH';
    // Negative-edge triggered: falling edge of CLK
    const fallingEdge = prevClk === 'HIGH' && clk === 'LOW';
    if (ready && fallingEdge) {
      if (!jHigh && !kHigh) {
        // Hold: no change
      } else if (!jHigh && kHigh) {
        q = 'LOW'; // Reset
      } else if (jHigh && !kHigh) {
        q = 'HIGH'; // Set
      } else {
        // Toggle
        q = q === 'HIGH' ? 'LOW' : 'HIGH';
      }
    }
    qbar = q === 'HIGH' ? 'LOW' : 'HIGH';
  }

  state[qKey] = q;
  state[clkKey] = clk;
  return { q, qbar };
}

// 7490 Decade Counter pinout:
// 1 CKB, 2 R0(1), 3 R0(2), 4 NC, 5 Vcc, 6 R9(1), 7 R9(2),
// 8 QC, 9 QB, 10 GND, 11 QD, 12 QA, 13 NC, 14 CKA
const DECADE_7490_PINS: PinDef[] = [
  { number: 1, name: 'CKB', type: 'input' },
  { number: 2, name: 'R0(1)', type: 'input' },
  { number: 3, name: 'R0(2)', type: 'input' },
  { number: 4, name: 'NC', type: 'nc' },
  { number: 5, name: 'VCC', type: 'power' },
  { number: 6, name: 'R9(1)', type: 'input' },
  { number: 7, name: 'R9(2)', type: 'input' },
  { number: 8, name: 'QC', type: 'output' },
  { number: 9, name: 'QB', type: 'output' },
  { number: 10, name: 'GND', type: 'power' },
  { number: 11, name: 'QD', type: 'output' },
  { number: 12, name: 'QA', type: 'output' },
  { number: 13, name: 'NC', type: 'nc' },
  { number: 14, name: 'CKA', type: 'input' },
];

function eval7490(
  inputs: Record<number, BitLevel>,
  state: ICState = {},
): Record<number, BitLevel> {
  const cka = isHigh(inputs[14]);
  const ckb = isHigh(inputs[1]);
  const r0 = isHigh(inputs[2]) && isHigh(inputs[3]);
  const r9 = isHigh(inputs[6]) && isHigh(inputs[7]);

  let qa = state['7490_qa'] === 'HIGH';
  let qb = state['7490_qb'] === 'HIGH';
  let qc = state['7490_qc'] === 'HIGH';
  let qd = state['7490_qd'] === 'HIGH';

  const prevCka =
    (state['7490_prevCka'] as BitLevel | undefined) ??
    (cka ? 'HIGH' : 'LOW');
  const prevCkb =
    (state['7490_prevCkb'] as BitLevel | undefined) ??
    (ckb ? 'HIGH' : 'LOW');

  if (r9) {
    qa = true;
    qb = false;
    qc = false;
    qd = true; // 1001
  } else if (r0) {
    qa = false;
    qb = false;
    qc = false;
    qd = false; // 0000
  } else {
    // CKA falling edge toggles QA (divide-by-2)
    if (prevCka === 'HIGH' && !cka) qa = !qa;
    // CKB falling edge advances divide-by-5: 000,001,010,011,100,000
    if (prevCkb === 'HIGH' && !ckb) {
      const n = (qb ? 4 : 0) + (qc ? 2 : 0) + (qd ? 1 : 0);
      const next = n === 4 ? 0 : n + 1;
      qb = (next & 4) !== 0;
      qc = (next & 2) !== 0;
      qd = (next & 1) !== 0;
    }
  }

  state['7490_qa'] = qa ? 'HIGH' : 'LOW';
  state['7490_qb'] = qb ? 'HIGH' : 'LOW';
  state['7490_qc'] = qc ? 'HIGH' : 'LOW';
  state['7490_qd'] = qd ? 'HIGH' : 'LOW';
  state['7490_prevCka'] = cka ? 'HIGH' : 'LOW';
  state['7490_prevCkb'] = ckb ? 'HIGH' : 'LOW';

  return {
    8: qc ? 'HIGH' : 'LOW',
    9: qb ? 'HIGH' : 'LOW',
    11: qd ? 'HIGH' : 'LOW',
    12: qa ? 'HIGH' : 'LOW',
  };
}

export const IC_DEFINITIONS: Record<string, ICDefinition> = {
  '7400': {
    id: '7400',
    name: 'Quad 2-Input NAND',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: QUAD_GATE_PINS,
    evaluate: (inputs) => evalQuadGate(inputs, (a, b) => !(a && b)),
  },
  '7410': {
    id: '7410',
    name: 'Triple 3-Input NAND',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: TRIPLE_NAND_7410_PINS,
    evaluate: evalTripleNand7410,
  },
  '7402': {
    id: '7402',
    name: 'Quad 2-Input NOR',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: NOR_7402_PINS,
    evaluate: (inputs) => ({
      1: bit(!(isHigh(inputs[2]) || isHigh(inputs[3]))),
      4: bit(!(isHigh(inputs[5]) || isHigh(inputs[6]))),
      10: bit(!(isHigh(inputs[8]) || isHigh(inputs[9]))),
      13: bit(!(isHigh(inputs[11]) || isHigh(inputs[12]))),
    }),
  },
  '7404': {
    id: '7404',
    name: 'Hex Inverter (NOT)',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: NOT_7404_PINS,
    evaluate: (inputs) => ({
      2: bit(!isHigh(inputs[1])),
      4: bit(!isHigh(inputs[3])),
      6: bit(!isHigh(inputs[5])),
      8: bit(!isHigh(inputs[9])),
      10: bit(!isHigh(inputs[11])),
      12: bit(!isHigh(inputs[13])),
    }),
  },
  '7408': {
    id: '7408',
    name: 'Quad 2-Input AND',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: QUAD_GATE_PINS,
    evaluate: (inputs) => evalQuadGate(inputs, (a, b) => a && b),
  },
  '7432': {
    id: '7432',
    name: 'Quad 2-Input OR',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: QUAD_GATE_PINS,
    evaluate: (inputs) => evalQuadGate(inputs, (a, b) => a || b),
  },
  '7486': {
    id: '7486',
    name: 'Quad 2-Input XOR',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: QUAD_GATE_PINS,
    evaluate: (inputs) => evalQuadGate(inputs, (a, b) => a !== b),
  },
  '7474': {
    id: '7474',
    name: 'Dual D Flip-Flop',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: DFF_7474_PINS,
    evaluate: (inputs, state = {}) => {
      const ready = Boolean(state._ready);
      const ff1 = evalSingle7474(
        'ff1',
        !isHigh(inputs[4]),
        !isHigh(inputs[1]),
        bit(isHigh(inputs[3])),
        bit(isHigh(inputs[2])),
        state,
        ready,
      );
      const ff2 = evalSingle7474(
        'ff2',
        !isHigh(inputs[10]),
        !isHigh(inputs[13]),
        bit(isHigh(inputs[11])),
        bit(isHigh(inputs[12])),
        state,
        ready,
      );
      if (!state._deferReady) {
        state._ready = true;
      }
      return {
        5: ff1.q,
        6: ff1.qbar,
        9: ff2.q,
        8: ff2.qbar,
      };
    },
  },
  '7490': {
    id: '7490',
    name: 'Decade Counter',
    pinCount: 14,
    vccPin: 5,
    gndPin: 10,
    pins: DECADE_7490_PINS,
    evaluate: eval7490,
  },
  '7476': {
    id: '7476',
    name: 'Dual JK Flip-Flop',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: JKFF_7476_PINS,
    evaluate: (inputs, state = {}) => {
      const ready = Boolean(state._ready);
      // ff1: CLR on pin 1 (active low), no PRE
      const ff1 = evalSingleJK(
        'ff1',
        bit(isHigh(inputs[5])), // 1J
        bit(isHigh(inputs[6])), // 1K
        bit(isHigh(inputs[2])), // 1CLK
        false,                  // no PRE on ff1
        !isHigh(inputs[1]),     // 1CLR active low
        state,
        ready,
      );
      // ff2: PRE on pin 13 (active low), no CLR
      const ff2 = evalSingleJK(
        'ff2',
        bit(isHigh(inputs[11])), // 2J
        bit(isHigh(inputs[10])), // 2K
        bit(isHigh(inputs[12])), // 2CLK
        !isHigh(inputs[13]),     // 2PRE active low
        false,                   // no CLR on ff2
        state,
        ready,
      );
      if (!state._deferReady) {
        state._ready = true;
      }
      return {
        3: ff1.q,
        4: ff1.qbar,
        9: ff2.q,
        8: ff2.qbar,
      };
    },
  },
  '74112': {
    id: '74112',
    name: 'Dual JK Flip-Flop',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: JKFF_74112_PINS,
    evaluate: (inputs, state = {}) => {
      const ready = Boolean(state._ready);
      // 74112: pin 5 = 1K, pin 6 = 1J (swapped vs 7476)
      const ff1 = evalSingleJK(
        'ff1',
        bit(isHigh(inputs[6])), // 1J on pin 6
        bit(isHigh(inputs[5])), // 1K on pin 5
        bit(isHigh(inputs[2])), // 1CLK
        false,                  // no PRE on ff1
        !isHigh(inputs[1]),     // 1CLR active low
        state,
        ready,
      );
      const ff2 = evalSingleJK(
        'ff2',
        bit(isHigh(inputs[11])), // 2J on pin 11
        bit(isHigh(inputs[10])), // 2K on pin 10
        bit(isHigh(inputs[12])), // 2CLK
        !isHigh(inputs[13]),     // 2PRE active low
        false,                   // no CLR on ff2
        state,
        ready,
      );
      if (!state._deferReady) {
        state._ready = true;
      }
      return {
        3: ff1.q,
        4: ff1.qbar,
        9: ff2.q,
        8: ff2.qbar,
      };
    },
  },
  '7447': {
    id: '7447',
    name: 'BCD to 7-Segment Decoder',
    pinCount: 16,
    vccPin: 16,
    gndPin: 8,
    pins: DECODER_7447_PINS,
    evaluate: eval7447,
  },
  '7SEG-DISPLAY': {
    id: '7SEG-DISPLAY',
    name: '7-Segment LED Display',
    pinCount: 14,
    vccPin: undefined,
    gndPin: 8,
    pins: SEVEN_SEGMENT_PINS,
    evaluate: evalSevenSegment,
  },
};
export const IC_LIST: ICDefinition[] = Object.values(IC_DEFINITIONS);
