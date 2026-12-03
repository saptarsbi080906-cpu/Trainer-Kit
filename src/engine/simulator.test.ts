import { describe, expect, it } from 'vitest';
import { buildNetlist } from './netlist.ts';
import { simulate } from './simulator.ts';
import { holeId, railHoleId, type PlacedIC, type Wire } from './types.ts';

describe('netlist connectivity', () => {
  it('connects a-e and f-j vertically per column and isolates across center gap', () => {
    const netlist = buildNetlist([], []);
    expect(netlist.find(holeId(5, 'a'))).toBe(netlist.find(holeId(5, 'e')));
    expect(netlist.find(holeId(5, 'f'))).toBe(netlist.find(holeId(5, 'j')));
    expect(netlist.find(holeId(5, 'e'))).not.toBe(netlist.find(holeId(5, 'f')));
    expect(netlist.find(holeId(5, 'a'))).not.toBe(netlist.find(holeId(6, 'a')));
  });

  it('connects each power rail along its entire 30-column length', () => {
    const netlist = buildNetlist([], []);
    expect(netlist.find(railHoleId('top_pos', 1))).toBe(netlist.find(railHoleId('top_pos', 30)));
    expect(netlist.find(railHoleId('bot_neg', 1))).toBe(netlist.find(railHoleId('bot_neg', 30)));
    expect(netlist.find(railHoleId('top_pos', 1))).not.toBe(netlist.find(railHoleId('top_neg', 1)));
    expect(netlist.find(railHoleId('top_pos', 1))).not.toBe(netlist.find(railHoleId('bot_pos', 1)));
  });
});

describe('7408 simulation', () => {
  const ic: PlacedIC = { id: 'ic1', type: '7408', startCol: 5 };
  // Pin 14 (Vcc) = col 5 row e; Pin 7 (GND) = col 11 row f
  // Pin 1 (1A) = col 5 row f; Pin 2 (1B) = col 6 row f; Pin 3 (1Y) = col 7 row f
  const baseWires: Wire[] = [
    { id: 'w1', from: 'term:vcc', to: railHoleId('top_pos', 1), color: '#ef4444' },
    { id: 'w2', from: 'term:gnd', to: railHoleId('bot_neg', 1), color: '#3b82f6' },
    { id: 'w3', from: 'term:sw:0', to: holeId(5, 'j'), color: '#22c55e' },
    { id: 'w4', from: 'term:sw:1', to: holeId(6, 'j'), color: '#eab308' },
    { id: 'w5', from: holeId(7, 'j'), to: 'term:led:0', color: '#a855f7' },
  ];

  const powerWires: Wire[] = [
    { id: 'wp1', from: railHoleId('top_pos', 5), to: holeId(5, 'a'), color: '#ef4444' },
    { id: 'wp2', from: railHoleId('bot_neg', 11), to: holeId(11, 'j'), color: '#3b82f6' },
  ];

  it('does not evaluate 7408 if Vcc or GND is disconnected', () => {
    const resNoPowerPins = simulate([ic], baseWires, {
      powerOn: true,
      switches: [true, true, false, false],
    });
    expect(resNoPowerPins.icPowered['ic1']).toBe(false);
    expect(resNoPowerPins.ledStates[0]).toBe(false);

    const resOnlyVcc = simulate([ic], [...baseWires, powerWires[0]], {
      powerOn: true,
      switches: [true, true, false, false],
    });
    expect(resOnlyVcc.icPowered['ic1']).toBe(false);
    expect(resOnlyVcc.ledStates[0]).toBe(false);
  });

  it('follows A AND B when powered, and turns off when main power switch is OFF', () => {
    const wires = [...baseWires, ...powerWires];
    const cases: Array<[boolean, boolean, boolean]> = [
      [false, false, false],
      [false, true, false],
      [true, false, false],
      [true, true, true],
    ];

    for (const [a, b, expected] of cases) {
      const res = simulate([ic], wires, {
        powerOn: true,
        switches: [a, b, false, false],
      });
      expect(res.icPowered['ic1']).toBe(true);
      expect(res.ledStates[0]).toBe(expected);
    }

    const resOff = simulate([ic], wires, {
      powerOn: false,
      switches: [true, true, false, false],
    });
    expect(resOff.icPowered['ic1']).toBe(false);
    expect(resOff.ledStates[0]).toBe(false);
  });
});
