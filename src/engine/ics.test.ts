import { describe, expect, it } from 'vitest';
import { IC_DEFINITIONS } from '../data/icDefinitions.ts';
import { simulate } from './simulator.ts';
import { holeId, type BitLevel, type PlacedIC, type TrainerInputs, type Wire } from './types.ts';

function expectQuadTruthTable(
  icId: string,
  gates: Array<[number, number, number]>,
  expectedFn: (a: boolean, b: boolean) => boolean,
) {
  const def = IC_DEFINITIONS[icId];
  expect(def).toBeDefined();

  for (const [pinA, pinB, pinY] of gates) {
    for (const a of [false, true]) {
      for (const b of [false, true]) {
        const inputs: Record<number, BitLevel> = {
          [pinA]: a ? 'HIGH' : 'LOW',
          [pinB]: b ? 'HIGH' : 'LOW',
        };
        const out = def.evaluate(inputs);
        expect(out[pinY]).toBe(expectedFn(a, b) ? 'HIGH' : 'LOW');
      }
    }
  }
}

describe('IC truth tables', () => {
  const stdGates: Array<[number, number, number]> = [
    [1, 2, 3],
    [4, 5, 6],
    [9, 10, 8],
    [12, 13, 11],
  ];

  it('7400 Quad NAND matches truth table across all 4 gates', () => {
    expectQuadTruthTable('7400', stdGates, (a, b) => !(a && b));
  });

  it('7408 Quad AND matches truth table across all 4 gates', () => {
    expectQuadTruthTable('7408', stdGates, (a, b) => a && b);
  });

  it('7432 Quad OR matches truth table across all 4 gates', () => {
    expectQuadTruthTable('7432', stdGates, (a, b) => a || b);
  });

  it('7486 Quad XOR matches truth table across all 4 gates', () => {
    expectQuadTruthTable('7486', stdGates, (a, b) => a !== b);
  });

  it('7402 Quad NOR uses pins 1,4,10,13 as outputs and matches NOR truth table', () => {
    expectQuadTruthTable(
      '7402',
      [
        [2, 3, 1],
        [5, 6, 4],
        [8, 9, 10],
        [11, 12, 13],
      ],
      (a, b) => !(a || b),
    );
  });

  it('7404 Hex Inverter matches NOT truth table across all 6 gates', () => {
    const def = IC_DEFINITIONS['7404'];
    const pairs: Array<[number, number]> = [
      [1, 2],
      [3, 4],
      [5, 6],
      [9, 8],
      [11, 10],
      [13, 12],
    ];
    for (const [inPin, outPin] of pairs) {
      expect(def.evaluate({ [inPin]: 'LOW' })[outPin]).toBe('HIGH');
      expect(def.evaluate({ [inPin]: 'HIGH' })[outPin]).toBe('LOW');
    }
  });

  it('7410 Triple 3-Input NAND matches NAND truth table across all 3 gates', () => {
    const def = IC_DEFINITIONS['7410'];
    expect(def).toBeDefined();
    expect(def.pinCount).toBe(14);
    expect(def.vccPin).toBe(14);
    expect(def.gndPin).toBe(7);

    const gates: Array<[number, number, number, number]> = [
      [1, 2, 3, 4],   // 1A,1B,1C -> 1Y
      [5, 6, 8, 9],   // 2A,2B,2C -> 2Y
      [10, 11, 12, 13], // 3A,3B,3C -> 3Y
    ];
    for (const [pa, pb, pc, py] of gates) {
      for (const a of [false, true]) {
        for (const b of [false, true]) {
          for (const c of [false, true]) {
            const inputs: Record<number, BitLevel> = {
              [pa]: a ? 'HIGH' : 'LOW',
              [pb]: b ? 'HIGH' : 'LOW',
              [pc]: c ? 'HIGH' : 'LOW',
            };
            const out = def.evaluate(inputs);
            expect(out[py]).toBe(!(a && b && c) ? 'HIGH' : 'LOW');
          }
        }
      }
    }
  });
});

describe('simulator acceptance scenarios', () => {
  // Place IC at col 5:
  // Bottom row f: pin 1..7 -> cols 5..11
  // Top row e: pin 14..8 -> cols 5..11
  const powerWires: Wire[] = [
    { id: 'vcc', from: 'term:vcc', to: holeId(5, 'a'), color: '#ef4444' },
    { id: 'gnd', from: 'term:gnd', to: holeId(11, 'j'), color: '#3b82f6' },
  ];

  it('builds a NAND-only AND gate using two 7400 gates', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7400', startCol: 5 };
    // Gate 1: pin 1 (col 5)=A, pin 2 (col 6)=B, pin 3 (col 7)=1Y
    // Gate 2: tie pin 4 (col 8) & pin 5 (col 9) to 1Y (col 7), pin 6 (col 10)=2Y -> LED 0
    const wires: Wire[] = [
      ...powerWires,
      { id: 'wA', from: 'term:sw:0', to: holeId(5, 'j'), color: '#22c55e' },
      { id: 'wB', from: 'term:sw:1', to: holeId(6, 'j'), color: '#eab308' },
      { id: 'w1', from: holeId(7, 'j'), to: holeId(8, 'j'), color: '#a855f7' },
      { id: 'w2', from: holeId(8, 'h'), to: holeId(9, 'h'), color: '#a855f7' },
      { id: 'wOut', from: holeId(10, 'j'), to: 'term:led:0', color: '#ef4444' },
    ];

    for (const a of [false, true]) {
      for (const b of [false, true]) {
        const res = simulate([ic], wires, {
          powerOn: true,
          switches: [a, b, false, false, false, false],
        });
        expect(res.ledStates[0]).toBe(a && b);
      }
    }
  });

  it('treats unconnected 7404 input as HIGH with a floating warning badge', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7404', startCol: 5 };
    // Pin 1 (1A, col 5) left unconnected; Pin 2 (1Y, col 6) -> LED 0
    const wires: Wire[] = [
      ...powerWires,
      { id: 'wOut', from: holeId(6, 'j'), to: 'term:led:0', color: '#a855f7' },
    ];

    const res = simulate([ic], wires, {
      powerOn: true,
      switches: [false, false, false, false, false, false],
    });

    expect(res.floatingPins['ic1']).toContain(1);
    expect(res.warnings.some((w) => w.type === 'FLOATING_INPUT')).toBe(true);
    // 1A floats HIGH -> 7404 inverts to LOW -> LED 0 is OFF
    expect(res.ledStates[0]).toBe(false);
  });

  it('warns when IC has no Vcc/GND connected', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7404', startCol: 5 };
    const res = simulate([ic], [], {
      powerOn: true,
      switches: [false, false, false, false, false, false],
    });
    expect(res.icPowered['ic1']).toBe(false);
    expect(res.warnings.some((w) => w.type === 'NO_POWER')).toBe(true);
  });

  it('warns when two gate outputs drive the same net (contention)', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7408', startCol: 5 };
    // Pin 3 (1Y, col 7) wired to Pin 6 (2Y, col 10)
    const wires: Wire[] = [
      ...powerWires,
      { id: 'wShort', from: holeId(7, 'j'), to: holeId(10, 'j'), color: '#ef4444' },
    ];

    const res = simulate([ic], wires, {
      powerOn: true,
      switches: [false, false, false, false, false, false],
    });

    expect(res.contentionNets.length).toBeGreaterThan(0);
    expect(res.warnings.some((w) => w.type === 'CONTENTION')).toBe(true);
  });
});

describe('per-IC state and clock edges', () => {
  // 7474 at col 5:
  //   pin 2 D1  (col 6 f) <- sw0
  //   pin 3 CLK1 (col 7 f) <- term:clk
  //   pin 5 Q1  (col 9 f) -> led0
  //   pin 14 VCC (col 5 e), pin 7 GND (col 11 f) via powerWires
  const clkPinId = 'ic:ic1:pin:3';
  const ffPowerWires: Wire[] = [
    { id: 'vcc', from: 'term:vcc', to: holeId(5, 'a'), color: '#ef4444' },
    { id: 'gnd', from: 'term:gnd', to: holeId(11, 'j'), color: '#3b82f6' },
  ];
  const ffClockWires: Wire[] = [
    ...ffPowerWires,
    { id: 'wD', from: 'term:sw:0', to: holeId(6, 'j'), color: '#22c55e' },
    { id: 'wClk', from: 'term:clk', to: holeId(7, 'j'), color: '#22c55e' },
    { id: 'wOut', from: holeId(9, 'j'), to: 'term:led:0', color: '#a855f7' },
  ];

  const baseInputs = (clockHigh: boolean): TrainerInputs => ({
    powerOn: true,
    switches: [true, false, false, false],
    clockHigh,
  });

  it('keeps 7474 output state between evaluations', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7474', startCol: 5 };

    const r1 = simulate([ic], ffClockWires, baseInputs(false));
    expect(r1.icPowered['ic1']).toBe(true);
    expect(r1.ledStates[0]).toBe(false); // first tick defers, no edge captured

    // Rising edge LOW -> HIGH with D=HIGH captures D
    const r2 = simulate(
      [ic],
      ffClockWires,
      baseInputs(true),
      r1.icStates,
      r1.netLevels,
      r1.clockLevels,
    );
    expect(r2.ledStates[0]).toBe(true);
    expect(r2.clockEdges[clkPinId]).toBe(true);

    // Clock stays HIGH: edge already processed this timestep, Q holds
    const r3 = simulate(
      [ic],
      ffClockWires,
      baseInputs(true),
      r2.icStates,
      r2.netLevels,
      r2.clockLevels,
    );
    expect(r3.ledStates[0]).toBe(true);
    expect(r3.clockEdges[clkPinId]).toBeUndefined();

    // Falling edge is ignored, Q still holds
    const r4 = simulate(
      [ic],
      ffClockWires,
      baseInputs(false),
      r3.icStates,
      r3.netLevels,
      r3.clockLevels,
    );
    expect(r4.ledStates[0]).toBe(true);
    expect(r4.clockEdges[clkPinId]).toBeUndefined();

    // Another rising edge captures again
    const r5 = simulate(
      [ic],
      ffClockWires,
      baseInputs(true),
      r4.icStates,
      r4.netLevels,
      r4.clockLevels,
    );
    expect(r5.ledStates[0]).toBe(true);
    expect(r5.clockEdges[clkPinId]).toBe(true);
  });

  it('captures D on each rising edge, even when D changes between edges', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7474', startCol: 5 };

    // First tick with clock HIGH defers (no prior state), Q stays LOW
    let r = simulate([ic], ffClockWires, baseInputs(true));
    expect(r.ledStates[0]).toBe(false);

    // Toggle clock LOW then HIGH with D=HIGH -> capture HIGH
    r = simulate([ic], ffClockWires, baseInputs(false), r.icStates, r.netLevels, r.clockLevels);
    expect(r.ledStates[0]).toBe(false);
    r = simulate([ic], ffClockWires, baseInputs(true), r.icStates, r.netLevels, r.clockLevels);
    expect(r.ledStates[0]).toBe(true);

    // Switch D to LOW while clock stays HIGH -> Q must not change without an edge
    r = simulate(
      [ic],
      ffClockWires,
      { ...baseInputs(true), switches: [false, false, false, false] },
      r.icStates,
      r.netLevels,
      r.clockLevels,
    );
    expect(r.ledStates[0]).toBe(true);

    // Clock LOW -> HIGH with D=LOW -> capture LOW
    r = simulate([ic], ffClockWires, baseInputs(false), r.icStates, r.netLevels, r.clockLevels);
    expect(r.ledStates[0]).toBe(true);
    r = simulate(
      [ic],
      ffClockWires,
      { ...baseInputs(true), switches: [false, false, false, false] },
      r.icStates,
      r.netLevels,
      r.clockLevels,
    );
    expect(r.ledStates[0]).toBe(false);
  });

  it('warns when the propagation iteration cap is hit (unstable feedback loop)', () => {
    const ic: PlacedIC = { id: 'ic1', type: '7404', startCol: 5 };
    // Inverter output (pin 2, col 6 f) wired back to its input (pin 1, col 5 f)
    const wires: Wire[] = [
      ...ffPowerWires,
      { id: 'fb', from: holeId(6, 'f'), to: holeId(5, 'f'), color: '#ef4444' },
    ];

    const res = simulate([ic], wires, {
      powerOn: true,
      switches: [false, false, false, false],
    });

    expect(res.oscillation).toBe(true);
    expect(res.warnings.some((w) => w.id === 'oscillation')).toBe(true);
    expect(res.warnings.some((w) => w.type === 'OSCILLATION')).toBe(true);
  });

  describe('7490 Decade Counter', () => {
    it('has vccPin 5 and gndPin 10', () => {
      const def = IC_DEFINITIONS['7490'];
      expect(def).toBeDefined();
      expect(def!.vccPin).toBe(5);
      expect(def!.gndPin).toBe(10);
      expect(def!.pinCount).toBe(14);
    });
  });
});
