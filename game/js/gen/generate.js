// gen/generate.js — One entry point for maze creation: picks a generator by
// name, seeds it deterministically, then applies the requested braid level.

import { mulberry32, hashSeed } from '../core/rng.js';
import { genBacktracker } from './backtracker.js';
import { genPrim } from './prim.js';
import { genKruskal } from './kruskal.js';
import { braidMaze } from './braid.js';

const GENERATORS = {
  backtracker: genBacktracker,
  prim: genPrim,
  kruskal: genKruskal,
};

/**
 * generateMaze({w, h, generator, braid, seed}) -> {cells, w, h}.
 * generator: 'backtracker' | 'prim' | 'kruskal' (unknown names fall back to
 * backtracker). braid: 0..1 fraction of dead ends opened. seed: number or
 * string; identical inputs always produce identical cells.
 */
export function generateMaze({ w, h, generator, braid, seed }) {
  const width = Math.max(2, Math.floor(w) || 2);
  const height = Math.max(2, Math.floor(h) || 2);
  const numericSeed = typeof seed === 'string' ? hashSeed(seed) : (seed >>> 0);
  const rng = mulberry32(numericSeed);
  const gen = GENERATORS[generator] || genBacktracker;
  const cells = gen(width, height, rng);
  if (braid) braidMaze(cells, width, height, rng, braid);
  return { cells, w: width, h: height };
}
