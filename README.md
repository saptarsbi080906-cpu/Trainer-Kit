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

### 7-Segment Display
- Place a 7447 BCD-to-7-segment decoder and a 7SEG-DISPLAY on the board
- Wire 7447 segment outputs (a–g, pins 13,12,11,10,9,5,14) to the display segment inputs (a–g, pins 1–7)
- Wire 4 logic switches or counter outputs (QA,QB,QC,QD) to 7447 BCD inputs (A=pin7, B=pin1, C=pin2, D=pin6)
- Wire VCC (pin16) and GND (pin8) on the 7447; connect display GND (pin8) to ground
- The display lights segments red when its input is HIGH; invalid BCD codes (10–15) blank the display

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
| 7447 | BCD to 7-segment decoder/driver (active-low segment outputs) |
| 7SEG-DISPLAY | 7-segment LED display (common cathode, segments a–g + dp) |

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

## Example: display a digit on the 7-segment display
1. Place a 7447 across the center gap and a 7SEG-DISPLAY nearby.
2. Wire +5V to 7447 pin 16, GND to pin 8. Wire display pin 8 (GND) to ground.
3. Wire logic switches A–D to 7447 pins 7,1,2,6 (A=LSB, D=MSB).
4. Wire 7447 segment outputs to display inputs:
   - 7447 pin 13 (a) → display pin 1 (a)
   - 7447 pin 12 (b) → display pin 2 (b)
   - 7447 pin 11 (c) → display pin 3 (c)
   - 7447 pin 10 (d) → display pin 4 (d)
   - 7447 pin 9 (e) → display pin 5 (e)
   - 7447 pin 5 (f) → display pin 6 (f)
   - 7447 pin 14 (g) → display pin 7 (g)
5. Set the BCD value on switches A–D; the display shows the corresponding digit 0–9.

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
- [x] 7447 BCD to 7-segment decoder and 7-segment LED display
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
