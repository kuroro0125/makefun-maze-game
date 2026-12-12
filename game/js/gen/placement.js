// gen/placement.js — Scatters the stage furniture (keys, door, relics,
// sentries, teleport pairs) with intent: rewards hide in far dead ends,
// danger spawns away from the start, and the door sits on the solution
// path so a key detour is always meaningful. Deterministic given rng.

import { idx, neighborsOpen } from '../core/grid.js';
import { bfsDistances, bfsPath } from '../core/bfs.js';
import { deadEnds } from './braid.js';
import { shuffle } from '../core/rng.js';

const KEY_COLORS = ['amber', 'teal', 'rose', 'violet'];

// Cells reachable from start without entering the blocked (door) cell.
function reachableWithout(cells, w, h, start, blockedIdx) {
  const seen = new Set([idx(w, start.x, start.y)]);
  const queue = [start];
  while (queue.length) {
    const c = queue.shift();
    for (const n of neighborsOpen(cells, w, h, c.x, c.y)) {
      const ni = idx(w, n.x, n.y);
      if (ni === blockedIdx || seen.has(ni)) continue;
      seen.add(ni);
      queue.push(n);
    }
  }
  return seen;
}

/**
 * placeFeatures(cells, w, h, rng, {start, goal, keys, sentries, relics,
 * teleports}) -> {keyCells, doorCell, relicCells, sentrySpawns,
 * teleportPairs}. Counts are numbers; start/goal are {x, y}.
 */
export function placeFeatures(cells, w, h, rng, opts) {
  const { start, goal } = opts;
  const keyCount = Math.max(0, opts.keys | 0);
  const sentryCount = Math.max(0, opts.sentries | 0);
  const relicCount = Math.max(0, opts.relics | 0);
  const teleportCount = Math.max(0, opts.teleports | 0);

  const dist = bfsDistances(cells, w, h, start.x, start.y);
  const distAt = (c) => dist[idx(w, c.x, c.y)];
  const taken = new Set([idx(w, start.x, start.y), idx(w, goal.x, goal.y)]);
  const claim = (c) => taken.add(idx(w, c.x, c.y));
  const free = (c) => !taken.has(idx(w, c.x, c.y)) && distAt(c) > 0;

  // Candidate pools, farthest-from-start first with rng jitter so equal-ish
  // cells vary between seeds while far cells stay preferred.
  const jittered = (list) =>
    list
      .map((c) => ({ c, score: distAt(c) + rng() * 6 }))
      .sort((a, b) => b.score - a.score)
      .map((e) => e.c);

  const ends = jittered(deadEnds(cells, w, h).filter(free));
  const allCells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = { x, y };
      if (free(c)) allCells.push(c);
    }
  }
  const farCells = jittered(allCells);

  // Take up to n cells: dead ends first, then far cells as fallback.
  const take = (n, preferEnds) => {
    const out = [];
    const pools = preferEnds ? [ends, farCells] : [farCells, ends];
    for (const pool of pools) {
      for (const c of pool) {
        if (out.length >= n) return out;
        if (!free(c)) continue;
        claim(c);
        out.push({ x: c.x, y: c.y });
      }
    }
    return out;
  };

  // Door first: on the solution path ~65% of the way, preferring a cell
  // whose closure truly bars the goal (no braid loop around it).
  let doorCell = null;
  if (keyCount > 0) {
    const path = bfsPath(cells, w, h, start.x, start.y, goal.x, goal.y);
    if (path.length > 4) {
      const want = Math.floor((path.length - 1) * 0.65);
      const candidates = [];
      for (let at = 2; at < path.length - 1; at++) {
        const c = path[at];
        if (taken.has(idx(w, c.x, c.y))) continue;
        const reach = reachableWithout(cells, w, h, start, idx(w, c.x, c.y));
        candidates.push({ c, at, bars: !reach.has(idx(w, goal.x, goal.y)), reach });
      }
      candidates.sort((a, b) =>
        (Number(b.bars) - Number(a.bars)) || (Math.abs(a.at - want) - Math.abs(b.at - want)));
      // Only accept a barring door if a key can still be reached before it.
      const chosen = candidates.find(({ reach }) =>
        [...reach].some(i => i !== idx(w, start.x, start.y))) || candidates[0];
      if (chosen) {
        doorCell = { x: chosen.c.x, y: chosen.c.y };
        claim(doorCell);
      }
    }
  }

  // Keys: far dead ends on the START side of the closed door, so the stage
  // can never soft-lock with every key beyond the gate.
  let keyCells = [];
  if (keyCount > 0) {
    const reach = doorCell
      ? reachableWithout(cells, w, h, start, idx(w, doorCell.x, doorCell.y))
      : null;
    const pool = [...ends, ...farCells].filter(c =>
      free(c) && (!reach || reach.has(idx(w, c.x, c.y))));
    for (const c of pool) {
      if (keyCells.length >= keyCount) break;
      if (!free(c)) continue;
      claim(c);
      keyCells.push({ x: c.x, y: c.y, color: KEY_COLORS[keyCells.length % KEY_COLORS.length] });
    }
    if (keyCells.length === 0) {
      // No reachable key spot: drop the door rather than lock the stage.
      doorCell = null;
      keyCells = take(keyCount, true).map((c, i) => ({
        x: c.x, y: c.y, color: KEY_COLORS[i % KEY_COLORS.length],
      }));
    }
  }

  // Relics prefer dead ends; the coordinator assigns catalogue kinds.
  const relicCells = take(relicCount, true).map((c, i) => ({
    x: c.x,
    y: c.y,
    kindIndex: i,
  }));

  // Sentries spawn far from the start (never in the opening corridor).
  const minSentryDist = Math.max(6, Math.floor(Math.max(w, h) * 0.45));
  const sentryPool = farCells.filter((c) => free(c) && distAt(c) >= minSentryDist);
  const sentrySpawns = [];
  for (const c of sentryPool) {
    if (sentrySpawns.length >= sentryCount) break;
    if (!free(c)) continue;
    claim(c);
    sentrySpawns.push({ x: c.x, y: c.y });
  }
  if (sentrySpawns.length < sentryCount) {
    sentrySpawns.push(...take(sentryCount - sentrySpawns.length, false));
  }

  // Teleport pairs: two dead ends linked; shuffle pairing for variety.
  const teleportCells = take(teleportCount * 2, true);
  shuffle(rng, teleportCells);
  const teleportPairs = [];
  for (let i = 0; i + 1 < teleportCells.length; i += 2) {
    teleportPairs.push([teleportCells[i], teleportCells[i + 1]]);
  }

  return { keyCells, doorCell, relicCells, sentrySpawns, teleportPairs };
}
