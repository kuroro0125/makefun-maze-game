// gen/braid.js — Braiding: knock extra walls at a fraction of dead ends so
// the maze gains loops. Loops shorten the solution and forgive wrong turns,
// which is the main "mercy" dial for early stages.

import { DIRS, idx, inBounds } from '../core/grid.js';
import { shuffle } from '../core/rng.js';

/** deadEnds: cells with exactly three walls (one open side). */
export function deadEnds(cells, w, h) {
  const out = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const mask = cells[idx(w, x, y)];
      let walls = 0;
      for (let d = 0; d < 4; d++) if (mask & DIRS[d].bit) walls++;
      if (walls === 3) out.push({ x, y });
    }
  }
  return out;
}

/**
 * braidMaze(cells, w, h, rng, fraction): mutate cells in place, opening one
 * extra wall at roughly `fraction` (0..1) of the current dead ends.
 * Returns the same cells array.
 */
export function braidMaze(cells, w, h, rng, fraction) {
  const f = Math.max(0, Math.min(1, Number(fraction) || 0));
  if (f === 0) return cells;
  const ends = shuffle(rng, deadEnds(cells, w, h));
  const budget = Math.round(ends.length * f);
  let opened = 0;
  for (const end of ends) {
    if (opened >= budget) break;
    // Re-check: an earlier braid may already have opened this dead end.
    const mask = cells[idx(w, end.x, end.y)];
    let walls = 0;
    const options = [];
    for (let d = 0; d < 4; d++) {
      if (!(mask & DIRS[d].bit)) continue;
      walls++;
      const nx = end.x + DIRS[d].dx;
      const ny = end.y + DIRS[d].dy;
      if (inBounds(w, h, nx, ny)) options.push({ nx, ny, d });
    }
    if (walls !== 3 || options.length === 0) continue;
    const { nx, ny, d } = options[Math.floor(rng() * options.length)];
    cells[idx(w, end.x, end.y)] &= ~DIRS[d].bit;
    cells[idx(w, nx, ny)] &= ~DIRS[d].opp;
    opened++;
  }
  return cells;
}
