// core/bfs.js — Breadth-first search over the open passages: distance fields
// (for placement, par, sentry patrols), shortest paths, and farthest-cell
// queries (used to put the goal as far from the start as the maze allows).

import { DIRS, idx, inBounds } from './grid.js';

/**
 * bfsDistances: Int32Array of step distances from (sx,sy); -1 = unreachable.
 */
export function bfsDistances(cells, w, h, sx, sy) {
  const dist = new Int32Array(w * h).fill(-1);
  if (!inBounds(w, h, sx, sy)) return dist;
  const queue = [idx(w, sx, sy)];
  dist[queue[0]] = 0;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const mask = cells[cur];
    for (let d = 0; d < 4; d++) {
      if (mask & DIRS[d].bit) continue;
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

/**
 * bfsPath: shortest path from (sx,sy) to (tx,ty) as [{x,y}...] inclusive of
 * both ends, or [] when unreachable / out of bounds.
 */
export function bfsPath(cells, w, h, sx, sy, tx, ty) {
  if (!inBounds(w, h, sx, sy) || !inBounds(w, h, tx, ty)) return [];
  const prev = new Int32Array(w * h).fill(-2);
  const start = idx(w, sx, sy);
  const target = idx(w, tx, ty);
  prev[start] = -1;
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === target) break;
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const mask = cells[cur];
    for (let d = 0; d < 4; d++) {
      if (mask & DIRS[d].bit) continue;
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      if (prev[ni] !== -2) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (prev[target] === -2) return [];
  const path = [];
  let cur = target;
  while (cur !== -1) {
    const cx = cur % w;
    path.push({ x: cx, y: (cur - cx) / w });
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

/** farthestCell: the reachable cell with the greatest BFS distance. */
export function farthestCell(cells, w, h, sx, sy) {
  const dist = bfsDistances(cells, w, h, sx, sy);
  let best = { x: sx, y: sy, dist: 0 };
  for (let i = 0; i < dist.length; i++) {
    if (dist[i] > best.dist) {
      const x = i % w;
      best = { x, y: (i - x) / w, dist: dist[i] };
    }
  }
  return best;
}
