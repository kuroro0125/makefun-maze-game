// selftest.js — ?selftest=1 hook: exercises generators, par, placement,
// scoring and a simulated walk, then reports PASS/FAIL on the page itself.
import { generateMaze } from './gen/generate.js';
import { bfsPath, bfsDistances } from './core/bfs.js';
import { computePar } from './core/par.js';
import { placeFeatures } from './gen/placement.js';
import { mulberry32 } from './core/rng.js';
import { DIRS } from './core/grid.js';
import { STAGES } from './content/stages.js';
import { THEMES } from './content/themes.js';
import { scoreRun, starsFor } from './content/scoring.js';
import { buildStage, updatePlay, liveScore } from './run.js';
import { makeGame } from './state.js';
import { endlessStage, dailyStage } from './content/modes.js';
import { neighborsOpen, idx as cellIdx } from './core/grid.js';

// Solvable = with the door closed a key is reachable, and with it open the
// goal is reachable. Checked for every campaign stage + mode samples.
function solvable(G) {
  const { cells, w, h } = G.maze;
  const reach = (blocked) => {
    const seen = new Set([cellIdx(w, G.start.x, G.start.y)]);
    const queue = [G.start];
    while (queue.length) {
      const c = queue.shift();
      for (const n of neighborsOpen(cells, w, h, c.x, c.y)) {
        const ni = cellIdx(w, n.x, n.y);
        if (ni === blocked || seen.has(ni)) continue;
        seen.add(ni); queue.push(n);
      }
    }
    return seen;
  };
  if (!G.door) return reach(-1).has(cellIdx(w, G.goal.x, G.goal.y));
  const closed = reach(cellIdx(w, G.door.x, G.door.y));
  const keyOk = G.keyCells.some(k => closed.has(cellIdx(w, k.x, k.y)));
  return keyOk && reach(-1).has(cellIdx(w, G.goal.x, G.goal.y));
}

function passages(cells, w, h) {
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = cells[y * w + x];
    if (!(c & 2)) n++; // east open
    if (!(c & 4)) n++; // south open
  }
  return n;
}

export function runSelftest() {
  const results = [];
  const check = (name, ok) => results.push({ name, ok: !!ok });

  for (const gen of ['backtracker', 'prim', 'kruskal']) {
    const m = generateMaze({ w: 18, h: 13, generator: gen, braid: 0, seed: 4242 });
    check(`${gen} perfect maze`, passages(m.cells, 18, 13) === 18 * 13 - 1);
    const again = generateMaze({ w: 18, h: 13, generator: gen, braid: 0, seed: 4242 });
    check(`${gen} deterministic`, m.cells.every((c, i) => c === again.cells[i]));
    const dist = bfsDistances(m.cells, 18, 13, 0, 12);
    check(`${gen} fully connected`, dist.every(d => d >= 0));
  }

  const braided = generateMaze({ w: 18, h: 13, generator: 'backtracker', braid: 0.4, seed: 7 });
  check('braid adds loops', passages(braided.cells, 18, 13) > 18 * 13 - 1);

  check('16 stages', STAGES.length === 16);
  check('stage biomes valid', STAGES.every(s => THEMES[s.biome]));
  check('chase stages braided', STAGES.every(s => s.sentries < 2 || s.braid >= 0.3 || s.id === 's16'));

  const G = makeGame();
  buildStage(G, STAGES[5], 'campaign', 5);
  const path = bfsPath(G.maze.cells, G.maze.w, G.maze.h, G.start.x, G.start.y, G.goal.x, G.goal.y);
  check('solution exists', path.length > 5);
  check('par covers solution', G.par >= path.length - 1);
  check('features placed', G.relics.length === STAGES[5].relics && G.sentries.length === STAGES[5].sentries);

  const placed = placeFeatures(G.maze.cells, G.maze.w, G.maze.h, mulberry32(9), {
    start: G.start, goal: G.goal, keys: 2, sentries: 2, relics: 5, teleports: 1,
  });
  check('placement counts', placed.keyCells.length === 2 && placed.relicCells.length === 5 &&
    placed.sentrySpawns.length === 2 && placed.teleportPairs.length === 1 && !!placed.doorCell);
  check('par with keys >= plain', computePar(G.maze.cells, G.maze.w, G.maze.h, G.start, G.goal, placed.keyCells) >= path.length - 1);

  // Simulated walk: steer along the solution, score must climb above zero.
  buildStage(G, STAGES[0], 'campaign', 0);
  const walk = bfsPath(G.maze.cells, G.maze.w, G.maze.h, G.start.x, G.start.y, G.goal.x, G.goal.y);
  let cleared = false;
  for (let frame = 0; frame < 60 * 90 && !cleared; frame++) {
    const here = { x: Math.round(G.player.x), y: Math.round(G.player.y) };
    const i = walk.findIndex(c => c.x === here.x && c.y === here.y);
    const next = walk[Math.min(walk.length - 1, (i < 0 ? 0 : i) + 1)];
    G.mover.setIntent(Math.sign(next.x - here.x), Math.sign(next.y - here.y));
    if (updatePlay(G, 1 / 60, null, null) === 'clear') cleared = true;
  }
  check('walk reaches goal', cleared);
  check('score live and positive', G.score > 0 && liveScore(G) > 0);
  check('steps counted', G.steps >= walk.length - 2);

  let allSolvable = true;
  STAGES.forEach((stage, i) => {
    buildStage(G, stage, 'campaign', i);
    if (!solvable(G)) allSolvable = false;
  });
  check('all 16 stages solvable (key before door)', allSolvable);
  let modesSolvable = true;
  for (let d = 1; d <= 20; d++) {
    buildStage(G, endlessStage(d), 'endless', d);
    if (!solvable(G)) modesSolvable = false;
  }
  for (const day of ['2026-12-13', '2026-12-14', '2027-01-01', '2027-02-14']) {
    buildStage(G, dailyStage(day), 'daily', 0);
    if (!solvable(G)) modesSolvable = false;
  }
  check('endless 1-20 + daily samples solvable', modesSolvable);

  const scored = scoreRun({ steps: 100, par: 100, timeSec: 40, relics: 3, relicPoints: 600, caught: 0, stars: 3 });
  check('scoreRun positive', scored.total > 0);
  check('starsFor perfect', starsFor({ steps: 100, par: 100, timeSec: 40, parTimeSec: 60 }) === 3);
  check('starsFor slow', starsFor({ steps: 400, par: 100, timeSec: 400, parTimeSec: 60 }) === 1);
  check('DIRS sane', DIRS.length === 4 && DIRS[0].opp === 4);

  const passed = results.filter(r => r.ok).length;
  const summary = `SELFTEST ${passed}/${results.length} ${passed === results.length ? 'PASS' : 'FAIL'}`;
  document.title = summary;
  const pre = document.createElement('pre');
  pre.id = 'selftest-results';
  pre.textContent = summary + '\n' + results.map(r => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}`).join('\n');
  pre.style.cssText = 'position:fixed;inset:0;background:#0b1410;color:#cfe8c0;padding:24px;font:16px monospace;white-space:pre-wrap;z-index:9';
  document.body.appendChild(pre);
  window.__selftest = { passed, total: results.length, results };
  return window.__selftest;
}
