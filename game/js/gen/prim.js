// gen/prim.js — Randomized Prim's maze generator. Grows a frontier of walls
// and knocks a random one each step, giving short branches and many dead
// ends: the "dense thicket" difficulty genre.

import { DIRS, idx, inBounds } from '../core/grid.js';

/**
 * genPrim(w, h, rng) -> Uint8Array of wall bitmasks (perfect maze).
 */
export function genPrim(w, h, rng) {
  const cells = new Uint8Array(w * h).fill(15);
  const inMaze = new Uint8Array(w * h);
  const sx = Math.floor(rng() * w);
  const sy = Math.floor(rng() * h);
  inMaze[idx(w, sx, sy)] = 1;

  // Frontier entries: {x, y, d} = wall on side d of cell (x,y), where (x,y)
  // is in the maze and the cell across the wall is not (yet).
  const frontier = [];
  const addFrontier = (x, y) => {
    for (let d = 0; d < 4; d++) {
      const nx = x + DIRS[d].dx;
      const ny = y + DIRS[d].dy;
      if (inBounds(w, h, nx, ny) && !inMaze[idx(w, nx, ny)]) {
        frontier.push({ x, y, d });
      }
    }
  };
  addFrontier(sx, sy);

  while (frontier.length > 0) {
    const pickAt = Math.floor(rng() * frontier.length);
    const wall = frontier[pickAt];
    // Swap-remove the picked entry.
    frontier[pickAt] = frontier[frontier.length - 1];
    frontier.pop();
    const nx = wall.x + DIRS[wall.d].dx;
    const ny = wall.y + DIRS[wall.d].dy;
    if (!inBounds(w, h, nx, ny) || inMaze[idx(w, nx, ny)]) continue;
    cells[idx(w, wall.x, wall.y)] &= ~DIRS[wall.d].bit;
    cells[idx(w, nx, ny)] &= ~DIRS[wall.d].opp;
    inMaze[idx(w, nx, ny)] = 1;
    addFrontier(nx, ny);
  }
  return cells;
}
