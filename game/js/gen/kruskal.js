// gen/kruskal.js — Randomized Kruskal maze generator: shuffle every internal
// wall, knock it only when it joins two separate regions (union-find).
// Even, unbiased texture: the "open grove" difficulty genre.

import { DIRS, idx } from '../core/grid.js';
import { shuffle } from '../core/rng.js';

/**
 * genKruskal(w, h, rng) -> Uint8Array of wall bitmasks (perfect maze).
 */
export function genKruskal(w, h, rng) {
  const cells = new Uint8Array(w * h).fill(15);
  const parent = new Int32Array(w * h);
  for (let i = 0; i < parent.length; i++) parent[i] = i;

  const find = (a) => {
    let root = a;
    while (parent[root] !== root) root = parent[root];
    // Path compression.
    while (parent[a] !== root) {
      const next = parent[a];
      parent[a] = root;
      a = next;
    }
    return root;
  };

  // Every internal wall once: east walls (d=1) and south walls (d=2).
  const walls = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x + 1 < w) walls.push({ x, y, d: 1 });
      if (y + 1 < h) walls.push({ x, y, d: 2 });
    }
  }
  shuffle(rng, walls);

  let carved = 0;
  const target = w * h - 1;
  for (const wall of walls) {
    if (carved >= target) break;
    const a = idx(w, wall.x, wall.y);
    const b = idx(w, wall.x + DIRS[wall.d].dx, wall.y + DIRS[wall.d].dy);
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) continue;
    parent[ra] = rb;
    cells[a] &= ~DIRS[wall.d].bit;
    cells[b] &= ~DIRS[wall.d].opp;
    carved++;
  }
  return cells;
}
