  # Trainer-Kit
Browser-based digital logic trainer kit simulator. Wire 74xx TTL ICs on a virtual breadboard, drive them with switches, pulse buttons and a clock, and watch the LEDs respond in real time.
# Digital Logic Trainer

A browser-based simulator of a digital breadboard trainer kit. Place 74xx TTL ICs on a
virtual solderless breadboard, wire them with jumpers, and test your circuits with
switches, pulse buttons, a clock generator, and LEDs, with no hardware needed.

Built for electronics and communication engineering students practicing digital logic labs.

## Features

### Trainer panel
- +5 V and GND terminals with a power switch (power off clears all outputs and state)
- 6 logic switches (A–F, HIGH/LOW)
- 2 debounced pulse switches with Q and Q-bar outputs
- Clock generator: 1 Hz, 10 Hz, 100 Hz, 1 kHz, start/stop, and single-step
- 6 logic LEDs

### Circuit history (Undo / Redo)
- Undo (Ctrl+Z) and Redo (Ctrl+Y) for circuit edits: placing/moving/deleting ICs, creating/deleting wires, resetting wire bends, and clearing the board
- Undo/Redo buttons in the top bar, disabled when nothing is available

### Circuit Export / Import (JSON)
- **Export** — download the current circuit (`ics` + `wires`) as a `.json` file for backup or sharing
- **Import** — upload a previously exported `.json` file to restore the circuit; invalid files are rejected with a clear error

### Breadboard
- 63-column solderless breadboard with center gap and power rails
- Realistic internal connectivity (a-e and f-j per column, rails along their length)
- Click two holes to create a jumper wire, with selectable wire colors
- Drag-and-drop IC placement that snaps across the center gap

### Supported ICs
| IC | Function |
|----|----------|
| 7400 | Quad 2-input NAND |
| 7402 | Quad 2-input NOR |
| 7404 | Hex inverter |
| 7408 | Quad 2-input AND |
| 7432 | Quad 2-input OR |
| 7486 | Quad 2-input XOR |
| 7474 | Dual D flip-flop (rising-edge, async preset/clear) |
| 7490 | Decade counter (÷2 on CKA, ÷5 on CKB) |

### Simulation engine
- Union-find netlist built from holes, rails, terminals, and wires
- Floating TTL inputs read as HIGH, with a warning badge on the pin
- Diagnostics: missing Vcc/GND, output contention (two outputs on one net)
- Edge-triggered sequential logic with per-IC internal state
- Oscillation guard in the propagation loop
- Engine is a standalone module with no React dependencies, covered by Vitest unit tests

## Tech stack
React, TypeScript, Vite, Tailwind CSS, Vitest. No backend.

## Getting started

```bash
git clone https://github.com/saptarsbi080906-cpu/Trainer-Kit
cd digital-logic-trainer
npm install
npm run dev      # open http://localhost:5173
npm test         # run engine unit tests
```

## Example: test a D flip-flop
1. Place a 7474 across the center gap.
2. Wire +5V to pin 14, GND to pin 7, and tie PRE (pin 4) and CLR (pin 1) to +5V.
3. Wire logic switch A to D (pin 2) and Pulse 1 Q to CLK (pin 3).
4. Wire Q (pin 5) to LED 1.
5. Set A to HIGH and press Pulse 1. The LED turns on only at the clock edge.

## Project structure

```text
src/
  engine/       netlist, simulator, clock, IC logic (no React imports)
  components/   board, breadboard, IC, wire, trainer panel
  store/        circuit state
  data/         IC definitions
  tests/        engine tests
```

## Roadmap
- [x] 7490 decade counter
- [ ] 7447 BCD to 7-segment decoder and display
- [ ] JK flip-flops (74112, 7476) and T flip-flop experiments
- [ ] Tinkercad-style bendable wires
- [ ] IC datasheet cards (pinout, function table, internal diagram, live state)
- [ ] Resistors, discrete LEDs, and more ICs
- [ ] Truth-table generator and experiment templates
- [x] Save/load circuits as JSON (Export / Import)

## Contributing
Issues and pull requests are welcome. When adding an IC, add its pinout to
`src/data/icDefinitions.ts` and a truth-table test in `src/tests`.

## License
MIT
