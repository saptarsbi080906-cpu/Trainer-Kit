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
};
export const IC_LIST: ICDefinition[] = Object.values(IC_DEFINITIONS);
