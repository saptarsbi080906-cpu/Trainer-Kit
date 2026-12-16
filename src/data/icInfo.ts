import type { PinType } from '../engine/types.ts';
import { IC_DEFINITIONS, SEVEN_SEGMENT_PINS } from './icDefinitions.ts';

export interface IcPinout {
  pin: number;
  name: string;
  role: PinType;
}

export interface IcFunctionTable {
  headers: string[];
  rows: string[][];
}

export interface IcDiagram {
  kind: 'quad-gate' | 'triple-gate' | 'dff' | 'decade-counter' | 'jkff';
  gate?: 'NAND' | 'NOR' | 'NOT' | 'AND' | 'OR' | 'XOR';
}

export interface IcInfo {
  title: string;
  description: string;
  package: string;
  vcc: number;
  gnd: number;
  pinout: IcPinout[];
  functionTable: IcFunctionTable;
  notes: string[];
  diagram: IcDiagram;
}

function fromDef(id: string, extra: Omit<IcInfo, 'vcc' | 'gnd' | 'pinout'>): IcInfo {
  const def = IC_DEFINITIONS[id];
  if (!def) throw new Error(`No IC definition for ${id}`);
  return {
    ...extra,
    vcc: def.vccPin ?? 14,
    gnd: def.gndPin ?? 7,
    pinout: def.pins.map((p) => ({ pin: p.number, name: p.name, role: p.type })),
  };
}

export const IC_INFO: Record<string, IcInfo> = {
  '7400': fromDef('7400', {
    title: '7400 Quad 2-Input NAND Gate',
    description: 'Four independent 2-input NAND gates in a single 14-pin DIP package. Each gate output is LOW only when both inputs are HIGH.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'B', 'Y (NAND)'],
      rows: [
        ['LOW', 'LOW', 'HIGH'],
        ['LOW', 'HIGH', 'HIGH'],
        ['HIGH', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', 'LOW'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Floating TTL inputs read HIGH.',
    ],
    diagram: { kind: 'quad-gate', gate: 'NAND' },
  }),
  '7410': fromDef('7410', {
    title: '7410 Triple 3-Input NAND Gate',
    description: 'Three independent 3-input NAND gates. Each output is LOW only when all three inputs are HIGH.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'B', 'C', 'Y (NAND)'],
      rows: [
        ['LOW', 'LOW', 'LOW', 'HIGH'],
        ['LOW', 'LOW', 'HIGH', 'HIGH'],
        ['LOW', 'HIGH', 'LOW', 'HIGH'],
        ['LOW', 'HIGH', 'HIGH', 'HIGH'],
        ['HIGH', 'LOW', 'LOW', 'HIGH'],
        ['HIGH', 'LOW', 'HIGH', 'HIGH'],
        ['HIGH', 'HIGH', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', 'HIGH', 'LOW'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Floating TTL inputs read HIGH.',
      'Gates: 1A/1B/1C→1Y (pins 1,2,3→4), 2A/2B/2C→2Y (pins 5,6,8→9), 3A/3B/3C→3Y (pins 10,11,12→13).',
    ],
    diagram: { kind: 'triple-gate', gate: 'NAND' },
  }),
  '7402': fromDef('7402', {
    title: '7402 Quad 2-Input NOR Gate',
    description: 'Four independent 2-input NOR gates. Outputs appear on pins 1, 4, 10, 13; inputs on the adjacent pairs.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'B', 'Y (NOR)'],
      rows: [
        ['LOW', 'LOW', 'HIGH'],
        ['LOW', 'HIGH', 'LOW'],
        ['HIGH', 'LOW', 'LOW'],
        ['HIGH', 'HIGH', 'LOW'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Output pins are 1, 4, 10, 13 (non-standard order).',
    ],
    diagram: { kind: 'quad-gate', gate: 'NOR' },
  }),
  '7404': fromDef('7404', {
    title: '7404 Hex Inverter (NOT)',
    description: 'Six independent inverters. Each output is the opposite of its input.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'Y (NOT)'],
      rows: [
        ['LOW', 'HIGH'],
        ['HIGH', 'LOW'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Six inverters map 1→2, 3→4, 5→6, 9→8, 11→10, 13→12.',
    ],
    diagram: { kind: 'quad-gate', gate: 'NOT' },
  }),
  '7408': fromDef('7408', {
    title: '7408 Quad 2-Input AND Gate',
    description: 'Four independent 2-input AND gates. Output is HIGH only when both inputs are HIGH.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'B', 'Y (AND)'],
      rows: [
        ['LOW', 'LOW', 'LOW'],
        ['LOW', 'HIGH', 'LOW'],
        ['HIGH', 'LOW', 'LOW'],
        ['HIGH', 'HIGH', 'HIGH'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Same pinout as the 7400 NAND quad.',
    ],
    diagram: { kind: 'quad-gate', gate: 'AND' },
  }),
  '7432': fromDef('7432', {
    title: '7432 Quad 2-Input OR Gate',
    description: 'Four independent 2-input OR gates. Output is LOW only when both inputs are LOW.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'B', 'Y (OR)'],
      rows: [
        ['LOW', 'LOW', 'LOW'],
        ['LOW', 'HIGH', 'HIGH'],
        ['HIGH', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', 'HIGH'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Same pinout as the 7400 NAND quad.',
    ],
    diagram: { kind: 'quad-gate', gate: 'OR' },
  }),
  '7486': fromDef('7486', {
    title: '7486 Quad 2-Input XOR Gate',
    description: 'Four independent 2-input XOR gates. Output is HIGH when the inputs differ.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['A', 'B', 'Y (XOR)'],
      rows: [
        ['LOW', 'LOW', 'LOW'],
        ['LOW', 'HIGH', 'HIGH'],
        ['HIGH', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', 'LOW'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Same pinout as the 7400 NAND quad.',
    ],
    diagram: { kind: 'quad-gate', gate: 'XOR' },
  }),
  '7474': fromDef('7474', {
    title: '7474 Dual D Flip-Flop',
    description: 'Two positive-edge-triggered D flip-flops with preset and clear. Q follows D on the rising clock edge.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['PRE', 'CLR', 'CLK', 'D', 'Q', 'Q̄'],
      rows: [
        ['LOW', 'LOW', '–', '–', 'HIGH', 'HIGH'],
        ['LOW', 'HIGH', '–', '–', 'HIGH', 'LOW'],
        ['HIGH', 'LOW', '–', '–', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', '↑', 'd', 'd', 'not d'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'PRE and CLR are active-low and asynchronous.',
    ],
    diagram: { kind: 'dff' },
  }),
  '7490': fromDef('7490', {
    title: '7490 Decade Counter',
    description: 'Decade (divide-by-10) counter. CKA toggles QA (÷2); CKB drives QB/QC/QD as a ÷5. Outputs QA=pin12, QB=pin9, QC=pin8, QD=pin11.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['CKB (÷5)', 'QB', 'QC', 'QD'],
      rows: [
        ['0', 'LOW', 'LOW', 'LOW'],
        ['1', 'LOW', 'LOW', 'HIGH'],
        ['2', 'LOW', 'HIGH', 'LOW'],
        ['3', 'LOW', 'HIGH', 'HIGH'],
        ['4', 'HIGH', 'LOW', 'LOW'],
      ],
    },
    notes: [
      'Triggers on the falling edge (HIGH→LOW) of CKA and CKB.',
      'R0(1)&R0(2) HIGH resets to 0000; R9(1)&R9(2) HIGH sets 1001 (overrides R0).',
      'Pin 5 = VCC, Pin 10 = GND.',
    ],
    diagram: { kind: 'decade-counter' },
  }),
  '7476': fromDef('7476', {
    title: '7476 Dual JK Flip-Flop',
    description: 'Dual negative-edge-triggered JK flip-flop with preset and clear. J=K=1 toggles on the falling clock edge. Tie J and K together to make a T flip-flop.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['PRE', 'CLR', 'CLK', 'J', 'K', 'Q', 'Q̄'],
      rows: [
        ['LOW', 'LOW', '–', '–', '–', 'HIGH', 'HIGH'],
        ['LOW', 'HIGH', '–', '–', '–', 'HIGH', 'LOW'],
        ['HIGH', 'LOW', '–', '–', '–', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', '↓', 'LOW', 'LOW', 'Q₀', 'Q̄₀'],
        ['HIGH', 'HIGH', '↓', 'LOW', 'HIGH', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', '↓', 'HIGH', 'LOW', 'HIGH', 'LOW'],
        ['HIGH', 'HIGH', '↓', 'HIGH', 'HIGH', 'toggle', 'toggle'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Negative-edge triggered: J,K sampled on falling edge of CLK (HIGH→LOW).',
      'PRE (pin 13) and CLR (pin 1) are active-low and asynchronous.',
      'T flip-flop: tie J and K together as the T input; toggles on each falling clock edge.',
      'ff1: CLR=pin1, CLK=pin2, J=pin5, K=pin6, Q=pin3, Q̄=pin4.',
      'ff2: PRE=pin13, CLK=pin12, J=pin11, K=pin10, Q=pin9, Q̄=pin8.',
    ],
    diagram: { kind: 'jkff' },
  }),
  '74112': fromDef('74112', {
    title: '74112 Dual JK Flip-Flop',
    description: 'Dual negative-edge-triggered JK flip-flop with preset and clear. Pinout differs from 7476: J/K swapped on pins 5-6. Tie J and K together to make a T flip-flop.',
    package: '14-pin DIP',
    functionTable: {
      headers: ['PRE', 'CLR', 'CLK', 'J', 'K', 'Q', 'Q̄'],
      rows: [
        ['LOW', 'LOW', '–', '–', '–', 'HIGH', 'HIGH'],
        ['LOW', 'HIGH', '–', '–', '–', 'HIGH', 'LOW'],
        ['HIGH', 'LOW', '–', '–', '–', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', '↓', 'LOW', 'LOW', 'Q₀', 'Q̄₀'],
        ['HIGH', 'HIGH', '↓', 'LOW', 'HIGH', 'LOW', 'HIGH'],
        ['HIGH', 'HIGH', '↓', 'HIGH', 'LOW', 'HIGH', 'LOW'],
        ['HIGH', 'HIGH', '↓', 'HIGH', 'HIGH', 'toggle', 'toggle'],
      ],
    },
    notes: [
      'Pin 14 = VCC, Pin 7 = GND.',
      'Negative-edge triggered: J,K sampled on falling edge of CLK (HIGH→LOW).',
      'PRE (pin 13) and CLR (pin 1) are active-low and asynchronous.',
      'Pinout note: 1K=pin5, 1J=pin6, 2K=pin10, 2J=pin11 (differs from 7476).',
      'T flip-flop: tie J and K together as the T input; toggles on each falling clock edge.',
      'ff1: CLR=pin1, CLK=pin2, J=pin6, K=pin5, Q=pin3, Q̄=pin4.',
      'ff2: PRE=pin13, CLK=pin12, J=pin11, K=pin10, Q=pin9, Q̄=pin8.',
    ],
    diagram: { kind: 'jkff' },
  }),
  '7447': fromDef('7447', {
    title: '7447 BCD to 7-Segment Decoder',
    description: 'BCD-to-7-segment decoder/driver. Accepts a 4-bit BCD input (D=MSB, A=LSB) and drives seven segment outputs (a–g) active LOW to display digits 0–9 on a common-cathode 7-segment display.',
    package: '16-pin DIP',
    functionTable: {
      headers: ['D', 'C', 'B', 'A', 'a', 'b', 'c', 'd', 'e', 'f', 'g'],
      rows: [
        ['0', '0', '0', '0', '0', '0', '0', '0', '0', '0', '1'],
        ['0', '0', '0', '1', '1', '0', '0', '1', '1', '1', '1'],
        ['0', '0', '1', '0', '0', '0', '1', '0', '0', '1', '0'],
        ['0', '0', '1', '1', '0', '0', '0', '0', '1', '1', '0'],
        ['0', '1', '0', '0', '1', '0', '0', '1', '1', '0', '0'],
        ['0', '1', '0', '1', '0', '1', '0', '0', '1', '0', '0'],
        ['0', '1', '1', '0', '0', '1', '0', '0', '0', '0', '0'],
        ['0', '1', '1', '1', '0', '0', '0', '1', '1', '1', '1'],
        ['1', '0', '0', '0', '0', '0', '0', '0', '0', '0', '0'],
        ['1', '0', '0', '1', '0', '0', '0', '0', '1', '0', '0'],
      ],
    },
    notes: [
      'Pin 16 = VCC, Pin 8 = GND.',
      'Segment outputs are active LOW (0 = segment ON).',
      'Invalid BCD codes (10–15) blank the display.',
    ],
    diagram: { kind: 'quad-gate' } }),
  '7SEG-DISPLAY': {
    title: '7-Segment LED Display',
    description: 'Common-cathode 7-segment display with decimal point. Segment inputs a-g + common (pin 8) + decimal point (pin 9). Segments light when inputs are HIGH.',
    package: '14-pin DIP',
    vcc: 5,
    gnd: 8,
    pinout: SEVEN_SEGMENT_PINS.map((p) => ({ pin: p.number, name: p.name, role: p.type })),
    functionTable: {
      headers: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'],
      rows: [
        ['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H'], // all off
        ['L', 'L', 'L', 'L', 'L', 'L', 'L', 'L'], // all on (common cathode)
        ['H', 'L', 'L', 'L', 'L', 'L', 'L', 'L'], // digit 1
        ['L', 'H', 'L', 'L', 'L', 'L', 'L', 'L'], // digit 2
        ['L', 'L', 'H', 'L', 'L', 'L', 'L', 'L'], // digit 3
        ['L', 'L', 'L', 'H', 'L', 'L', 'L', 'L'], // digit 4
        ['L', 'L', 'L', 'L', 'H', 'L', 'L', 'L'], // digit 5
        ['L', 'L', 'L', 'L', 'L', 'H', 'L', 'L'], // digit 6
        ['L', 'L', 'L', 'L', 'L', 'L', 'H', 'L'], // digit 7
        ['L', 'L', 'L', 'L', 'L', 'L', 'L', 'L'], // digit 8
        ['L', 'L', 'L', 'L', 'L', 'L', 'L', 'H'], // digit 9
        ['X', 'X', 'X', 'X', 'X', 'X', 'X', 'X'], // invalid/don't care
      ],
    },
    notes: [
      'Pin 1 = segment a, Pin 2 = segment b, Pin 3 = segment c',
      'Pin 4 = segment d, Pin 5 = segment e, Pin 6 = segment f',
      'Pin 7 = segment g, Pin 8 = GND, Pin 9 = decimal point (dp)',
      'Pin 10-14 are NC (no connection)',
      'Segments are active LOW for common-cathode (0 = ON, 1 = OFF)',
      'For common-anode, invert the input signals',
    ],
    diagram: { kind: 'quad-gate' },
  },
};