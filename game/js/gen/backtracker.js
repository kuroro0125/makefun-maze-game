// gen/backtracker.js — Recursive-backtracker (iterative DFS) maze generator.
// Produces long, winding corridors with a high solution tortuosity: the
// "deep forest" difficulty genre.

import { DIRS, idx, inBounds } from '../core/grid.js';

/**
 * genBacktracker(w, h, rng) -> Uint8Array of wall bitmasks (perfect maze:
 * every cell reachable, exactly w*h-1 passages carved).
 */
export function genBacktracker(w, h, rng) {
  const cells = new Uint8Array(w * h).fill(15);
  const visited = new Uint8Array(w * h);
  const startX = Math.floor(rng() * w);
  const startY = Math.floor(rng() * h);
  const stack = [{ x: startX, y: startY }];
  visited[idx(w, startX, startY)] = 1;

  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    // Collect unvisited neighbours.
    const options = [];
    for (let d = 0; d < 4; d++) {
      const nx = cur.x + DIRS[d].dx;
      const ny = cur.y + DIRS[d].dy;
      if (inBounds(w, h, nx, ny) && !visited[idx(w, nx, ny)]) {
        options.push({ nx, ny, d });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const { nx, ny, d } = options[Math.floor(rng() * options.length)];
    // Knock the shared wall on both sides.
    cells[idx(w, cur.x, cur.y)] &= ~DIRS[d].bit;
    cells[idx(w, nx, ny)] &= ~DIRS[d].opp;
    visited[idx(w, nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }
  return cells;
}
