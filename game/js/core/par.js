// core/par.js — Par step count for a stage: the shortest route that starts
// at `start`, collects every key, and reaches `goal`. Exact BFS over
// (cell, keysMask) state for up to 4 keys; a detour approximation beyond.

import { DIRS, idx, inBounds } from './grid.js';
import { bfsDistances } from './bfs.js';

/**
 * computePar(cells, w, h, start, goal, keyCells) -> step count (number).
 * start/goal/keyCells entries are {x, y}. Returns -1 when goal is
 * unreachable even ignoring keys.
 */
export function computePar(cells, w, h, start, goal, keyCells) {
  const keys = Array.isArray(keyCells) ? keyCells : [];
  const plain = bfsDistances(cells, w, h, start.x, start.y);
  const plainGoal = plain[idx(w, goal.x, goal.y)];
  if (plainGoal < 0) return -1;
  if (keys.length === 0) return plainGoal;

  if (keys.length > 4) {
    // Approximation: plain route plus, per key, the extra detour off the
    // start->goal corridor estimated from both distance fields.
    const fromGoal = bfsDistances(cells, w, h, goal.x, goal.y);
    let total = plainGoal;
    for (const k of keys) {
      const ki = idx(w, k.x, k.y);
      if (plain[ki] < 0 || fromGoal[ki] < 0) continue;
      total += Math.max(0, plain[ki] + fromGoal[ki] - plainGoal);
    }
    return total;
  }

  // Exact: BFS over (cellIndex, mask). Key pickup is automatic on entry.
  const keyBitAt = new Map();
  keys.forEach((k, i) => {
    const ki = idx(w, k.x, k.y);
    keyBitAt.set(ki, (keyBitAt.get(ki) || 0) | (1 << i));
  });
  const fullMask = (1 << keys.length) - 1;
  const stateCount = w * h * (fullMask + 1);
  const dist = new Int32Array(stateCount).fill(-1);
  const startIdx = idx(w, start.x, start.y);
  const goalIdx = idx(w, goal.x, goal.y);
  const startMask = keyBitAt.get(startIdx) || 0;
  const encode = (cell, mask) => cell * (fullMask + 1) + mask;
  const queue = [encode(startIdx, startMask)];
  dist[queue[0]] = 0;
  let head = 0;
  while (head < queue.length) {
    const state = queue[head++];
    const mask = state % (fullMask + 1);
    const cell = (state - mask) / (fullMask + 1);
    const d0 = dist[state];
    if (cell === goalIdx && mask === fullMask) return d0;
    const cx = cell % w;
    const cy = (cell - cx) / w;
    const wallMask = cells[cell];
    for (let d = 0; d < 4; d++) {
      if (wallMask & DIRS[d].bit) continue;
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      if (!inBounds(w, h, nx, ny)) continue;
      const ni = idx(w, nx, ny);
      const nmask = mask | (keyBitAt.get(ni) || 0);
      const ns = encode(ni, nmask);
      if (dist[ns] !== -1) continue;
      dist[ns] = d0 + 1;
      queue.push(ns);
    }
  }
  // Keys unreachable (should not happen in a connected maze): fall back.
  return plainGoal;
}
