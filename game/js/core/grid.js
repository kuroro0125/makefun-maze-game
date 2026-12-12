// core/grid.js — The grid vocabulary: four cardinal directions with wall
// bitmasks, index/bounds helpers, and open-neighbour queries over a
// Uint8Array of cells where a set bit means "wall present on that side".

export const DIRS = [
  { dx: 0, dy: -1, name: 'N', bit: 1, opp: 4 },
  { dx: 1, dy: 0, name: 'E', bit: 2, opp: 8 },
  { dx: 0, dy: 1, name: 'S', bit: 4, opp: 1 },
  { dx: -1, dy: 0, name: 'W', bit: 8, opp: 2 },
];

/** idx: flat index of cell (x,y) in a w-wide grid. */
export function idx(w, x, y) {
  return y * w + x;
}

/** inBounds: true when (x,y) lies inside a w×h grid. */
export function inBounds(w, h, x, y) {
  return x >= 0 && y >= 0 && x < w && y < h;
}

/** hasWall: true when cell (x,y) has a wall toward DIRS[dirIndex]. */
export function hasWall(cells, w, x, y, dirIndex) {
  return (cells[idx(w, x, y)] & DIRS[dirIndex].bit) !== 0;
}

/**
 * neighborsOpen: every reachable neighbour of (x,y) — no wall on this cell's
 * side, in bounds. Returns [{x, y, dir}] with dir the DIRS index taken.
 */
export function neighborsOpen(cells, w, h, x, y) {
  const out = [];
  const mask = cells[idx(w, x, y)];
  for (let d = 0; d < 4; d++) {
    const dir = DIRS[d];
    if (mask & dir.bit) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (!inBounds(w, h, nx, ny)) continue;
    out.push({ x: nx, y: ny, dir: d });
  }
  return out;
}
