// core/rng.js — Deterministic seeded randomness: a small fast PRNG plus the
// integer/shuffle/pick helpers every generator and placement routine shares,
// so a given seed always rebuilds the exact same maze.

/** mulberry32: tiny 32-bit PRNG. Returns a function yielding floats in [0,1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** hashSeed: FNV-1a string hash folded to an unsigned 32-bit seed. */
export function hashSeed(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Avalanche so similar strings ("maze-1", "maze-2") diverge immediately.
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  return h >>> 0;
}

/** randInt: integer in [min, maxInclusive] drawn from rng. */
export function randInt(rng, min, maxInclusive) {
  const lo = Math.ceil(min);
  const hi = Math.floor(maxInclusive);
  if (hi <= lo) return lo;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** shuffle: in-place Fisher–Yates using rng; returns the same array. */
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** pick: one uniformly chosen element of arr (undefined when empty). */
export function pick(rng, arr) {
  if (!arr || arr.length === 0) return undefined;
  return arr[Math.floor(rng() * arr.length)];
}
