import { IC_DEFINITIONS } from '../data/icDefinitions.ts';
import {
  BOT_ROWS,
  COLS,
  RAIL_IDS,
  TOP_ROWS,
  holeId,
  icPinId,
  railHoleId,
  type ICDefinition,
  type NodeId,
  type PlacedIC,
  type Wire,
} from './types.ts';

export class UnionFind {
  private parent = new Map<NodeId, number>();
  private rank: number[] = [];
  private rootParent: number[] = [];

  private ensure(node: NodeId): number {
    const existing = this.parent.get(node);
    if (existing !== undefined) return existing;
    const idx = this.rootParent.length;
    this.parent.set(node, idx);
    this.rootParent.push(idx);
    this.rank.push(0);
    return idx;
  }

  private findIdx(x: number): number {
    let root = x;
    while (this.rootParent[root] !== root) {
      root = this.rootParent[root];
    }
    let curr = x;
    while (curr !== root) {
      const next = this.rootParent[curr];
      this.rootParent[curr] = root;
      curr = next;
    }
    return root;
  }

  find(node: NodeId): number {
    return this.findIdx(this.ensure(node));
  }

  union(a: NodeId, b: NodeId): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;

    if (this.rank[ra] < this.rank[rb]) {
      this.rootParent[ra] = rb;
    } else if (this.rank[ra] > this.rank[rb]) {
      this.rootParent[rb] = ra;
    } else {
      this.rootParent[rb] = ra;
      this.rank[ra] += 1;
    }
  }

  exportMap(): Record<NodeId, number> {
    const map: Record<NodeId, number> = {};
    for (const node of this.parent.keys()) {
      map[node] = this.find(node);
    }
    return map;
  }
}

export interface Netlist {
  find: (node: NodeId) => number;
  nodeToNet: Record<NodeId, number>;
}

export function buildNetlist(
  ics: PlacedIC[],
  wires: Wire[],
  icDefs: Record<string, ICDefinition> = IC_DEFINITIONS,
): Netlist {
  const uf = new UnionFind();

  // 1. Breadboard vertical strips: a-e connected per col, f-j connected per col
  for (let col = 1; col <= COLS; col++) {
    const topAnchor = holeId(col, TOP_ROWS[0]);
    for (let r = 1; r < TOP_ROWS.length; r++) {
      uf.union(topAnchor, holeId(col, TOP_ROWS[r]));
    }

    const botAnchor = holeId(col, BOT_ROWS[0]);
    for (let r = 1; r < BOT_ROWS.length; r++) {
      uf.union(botAnchor, holeId(col, BOT_ROWS[r]));
    }
  }

  // 2. Power rails: connected horizontally along their entire length
  for (const rail of RAIL_IDS) {
    const anchor = railHoleId(rail, 1);
    for (let col = 2; col <= COLS; col++) {
      uf.union(anchor, railHoleId(rail, col));
    }
  }

  // 3. Trainer terminals
  uf.find('term:vcc');
  uf.find('term:gnd');
  uf.find('term:clk');
  for (let i = 0; i < 4; i++) {
    uf.find(`term:sw:${i}`);
    uf.find(`term:led:${i}`);
  }
  for (let i = 0; i < 2; i++) {
    uf.find(`term:pulse:${i}:q`);
    uf.find(`term:pulse:${i}:qb`);
  }

  // 4. IC pins map directly onto the breadboard holes beneath them across the center gap
  for (const ic of ics) {
    const pinCount = icDefs[ic.type]?.pinCount ?? 14;
    const half = pinCount / 2;
    for (let pin = 1; pin <= half; pin++) {
      const col = ic.startCol + (pin - 1);
      uf.union(icPinId(ic.id, pin), holeId(col, 'f'));
    }
    for (let pin = half + 1; pin <= pinCount; pin++) {
      const col = ic.startCol + (pinCount - pin);
      uf.union(icPinId(ic.id, pin), holeId(col, 'e'));
    }
  }

  // 5. Jumper wires
  for (const wire of wires) {
    uf.union(wire.from, wire.to);
  }

  const nodeToNet = uf.exportMap();
  return {
    find: (node: NodeId) => uf.find(node),
    nodeToNet,
  };
}
