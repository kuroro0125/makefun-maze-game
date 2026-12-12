// run.js — starting a stage, updating play, and resolving a clear.
// The maze is generated from the stage's declarative row; par comes from BFS
// over (cell, keys) state, never from hand tuning.
import { generateMaze } from './gen/generate.js';
import { placeFeatures } from './gen/placement.js';
import { bfsPath, bfsDistances, farthestCell } from './core/bfs.js';
import { computePar } from './core/par.js';
import { mulberry32, hashSeed } from './core/rng.js';
import { idx, DIRS } from './core/grid.js';
import { Sentry } from './ai/sentry.js';
import { Mover } from './core/movement.js';
import { themeById } from './content/themes.js';
import { relicKind } from './content/relics.js';
import { scoreRun, starsFor } from './content/scoring.js';
import { SENTRY_NAMES } from './content/names.js';
import { computeCam } from './render/mazeView.js';
import { persistSave, upgradeLevel, refreshAchievements, syncAchievementList } from './state.js';

export function buildStage(G, stage, mode, stageIndex) {
  const baseSeed = (stage.seed >>> 0) || hashSeed(stage.id + stage.name);
  const start = { x: 0, y: stage.h - 1 };
  // When a stage promises a barred gate, re-roll the seed (deterministically)
  // until the door truly bars the goal — no decorative gates.
  let maze = null, goal = null, placed = null, seed = baseSeed;
  for (let attempt = 0; attempt < 10; attempt++) {
    seed = (baseSeed + attempt * 1013904223) >>> 0;
    maze = generateMaze({
      w: stage.w, h: stage.h, generator: stage.generator,
      braid: stage.braid, seed,
    });
    goal = stage.goalMode === 'farthest'
      ? farthestCell(maze.cells, stage.w, stage.h, start.x, start.y)
      : { x: stage.w - 1, y: 0 };
    const rng = mulberry32(seed ^ 0x9e3779b9);
    placed = placeFeatures(maze.cells, stage.w, stage.h, rng, {
      start, goal,
      keys: stage.keys || 0, sentries: stage.sentries || 0,
      relics: stage.relics || 0, teleports: stage.teleports || 0,
    });
    if (!placed.doorCell || attempt === 9) break;
    // Does the closed door bar the goal (teleports included)?
    const seen = new Set([idx(stage.w, start.x, start.y)]);
    const queue = [start];
    const padTo = new Map();
    for (const [a, b] of placed.teleportPairs) {
      padTo.set(idx(stage.w, a.x, a.y), b);
      padTo.set(idx(stage.w, b.x, b.y), a);
    }
    while (queue.length) {
      const c = queue.shift();
      const dest = padTo.get(idx(stage.w, c.x, c.y));
      const nexts = [];
      for (const d of DIRS) {
        if (maze.cells[idx(stage.w, c.x, c.y)] & d.bit) continue;
        nexts.push({ x: c.x + d.dx, y: c.y + d.dy });
      }
      if (dest) nexts.push(dest);
      for (const n of nexts) {
        const ni = idx(stage.w, n.x, n.y);
        if (ni === idx(stage.w, placed.doorCell.x, placed.doorCell.y) || seen.has(ni)) continue;
        if (n.x < 0 || n.y < 0 || n.x >= stage.w || n.y >= stage.h) continue;
        seen.add(ni); queue.push(n);
      }
    }
    if (!seen.has(idx(stage.w, goal.x, goal.y))) break; // door bars: keep
  }

  G.stage = stage;
  G.mode = mode;
  G.stageIndex = stageIndex;
  G.theme = themeById(stage.biome);
  G.maze = maze;
  G.start = start;
  G.goal = { x: goal.x, y: goal.y };
  G.keyCells = placed.keyCells.map(k => ({ ...k, taken: false }));
  G.door = placed.doorCell ? { ...placed.doorCell, open: false } : null;
  G.relics = placed.relicCells.map((r, i) => ({
    ...r, taken: false, kind: relicKind(i + (stageIndex || 0)),
  }));
  const sentrySpeed = 1.65 + Math.min(0.85, (stageIndex || 0) * 0.06);
  G.sentries = placed.sentrySpawns.map((s, i) => {
    const warden = new Sentry(s, maze.cells, stage.w, stage.h, mulberry32(seed + 77 * (i + 1)), sentrySpeed);
    warden.name = SENTRY_NAMES[(i + (stageIndex || 0)) % SENTRY_NAMES.length];
    warden.blockedIdx = G.door ? idx(stage.w, G.door.x, G.door.y) : -1;
    return warden;
  });
  G.teleports = placed.teleportPairs;
  // Par = true optimum: BFS over (cell, hasKey) with teleport pads as
  // zero-step edges and the barred door closed until a key is held.
  G.par = Math.max(1, optimalPar(G));
  G.parTimeSec = Math.max(18, G.par / 3.2 + 14 + (stage.parBonusSec || 0) / 6);
  G.cam = computeCam(stage.w, stage.h);

  const speed = 4.6 + 0.45 * upgradeLevel(G.save, 'boots');
  G.mover = new Mover(start.x, start.y, speed);
  G.player = { x: start.x, y: start.y, cellX: start.x, cellY: start.y, facing: { dx: 1, dy: 0 }, moving: false };
  G.objective = stage.keys > 0
    ? 'Find a key, open the barred door, reach the portal.'
    : 'Chart the maze and reach the glowing portal.';
  G.starPreview = 3;
  G.explored = new Set();
  G.visited = new Set([idx(stage.w, start.x, start.y)]);
  G.pathTaken = [idx(stage.w, start.x, start.y)];
  G.timeSec = 0; G.steps = 0; G.score = 0;
  G.keysHeld = 0; G.relicsGot = 0; G.relicsTotal = G.relics.length;
  G.relicPoints = 0; G.caught = 0; G.caughtFlash = 0; G.wardUsed = 0;
  G.markers = new Set((G.save.markers && G.save.markers[stage.id]) || []);
  G.teleportCooldown = 0; G.dodgedThisStage = 0;
  G.ghostPath = (mode === 'campaign' && G.save.ghost[stage.id]) || null;
  G.ghostT = 0;
  G.message = stage.intro || '';
  G.messageT = 4.5;
  revealAround(G, start.x, start.y);
  return G;
}

export function revealAround(G, cx, cy) {
  const radius = 3 + upgradeLevel(G.save, 'lantern') + 2 * upgradeLevel(G.save, 'mapquill');
  const { w, h } = G.maze;
  for (let y = Math.max(0, cy - radius); y <= Math.min(h - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(w - 1, cx + radius); x++) {
      if (Math.abs(x - cx) + Math.abs(y - cy) <= radius + 1) G.explored.add(idx(w, x, y));
    }
  }
}

// Can the mover step from (cx,cy) in direction (dx,dy)? Walls decide; a
// closed door cell needs a key, which this opens (consuming one) on entry.
export function makeCanEnter(G, sfx) {
  return (cx, cy, dx, dy) => {
    const { cells, w, h } = G.maze;
    const dir = DIRS.find(d => d.dx === dx && d.dy === dy);
    if (!dir) return false;
    if (cells[idx(w, cx, cy)] & dir.bit) return false;
    const nx = cx + dx, ny = cy + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) return false;
    if (G.door && !G.door.open && nx === G.door.x && ny === G.door.y) {
      if (G.keysHeld > 0) {
        G.keysHeld -= 1;
        G.door.open = true;
        G.save.stats.keysUsed += 1;
        G.score += 200;
        say(G, 'The barred door swings open.');
        if (sfx) sfx.play('door');
        return true;
      }
      say(G, 'Barred. A key would open this door.');
      return false;
    }
    return true;
  };
}

export function say(G, text) {
  G.message = text;
  G.messageT = 3.2;
}

// Advance play by dt seconds. Returns 'clear' | 'caught' | null.
export function updatePlay(G, dt, sfx, particles) {
  G.timeSec += dt;
  if (G.messageT > 0) G.messageT -= dt;
  G.messageAge = Math.max(0, 3.2 - G.messageT);
  if (G.messageT <= 0) G.message = '';
  G.objective = !G.door || G.door.open
    ? 'Reach the glowing portal.'
    : G.keysHeld > 0
      ? 'You hold a key — open the barred door.'
      : 'Find a key, open the barred door, reach the portal.';
  if (G.caughtFlash > 0) G.caughtFlash -= dt * 1.6;
  if (G.teleportCooldown > 0) G.teleportCooldown -= dt;
  G.ghostT += dt;

  G.mover.update(dt, makeCanEnter(G, sfx));
  G.player.x = G.mover.x; G.player.y = G.mover.y;
  // The mover's cellX/cellY name the departure cell mid-step, so the cell
  // the player has entered is the rounded position.
  G.player.cellX = Math.round(G.mover.x);
  G.player.cellY = Math.round(G.mover.y);
  G.player.moving = G.mover.moving;
  const mf = G.mover.facing;
  if (mf && typeof mf === 'object') G.player.facing = mf;
  else if (G.mover.moving) {
    const dx = G.mover.x - (G.prevX ?? G.mover.x);
    const dy = G.mover.y - (G.prevY ?? G.mover.y);
    if (Math.abs(dx) > Math.abs(dy) && dx !== 0) G.player.facing = { dx: Math.sign(dx), dy: 0 };
    else if (dy !== 0) G.player.facing = { dx: 0, dy: Math.sign(dy) };
  }
  G.prevX = G.mover.x; G.prevY = G.mover.y;
  G.starPreview = starsFor({
    steps: G.steps, par: G.par, timeSec: G.timeSec, parTimeSec: G.parTimeSec,
  });

  if (!G.lastCell) G.lastCell = { x: G.start.x, y: G.start.y };
  if (G.lastCell.x !== G.player.cellX || G.lastCell.y !== G.player.cellY) {
    G.lastCell = { x: G.player.cellX, y: G.player.cellY };
    onEnterCell(G, sfx, particles);
  }

  for (const warden of G.sentries) {
    warden.blockedIdx = (G.door && !G.door.open) ? idx(G.maze.w, G.door.x, G.door.y) : -1;
    if (warden.alert < 0.1) warden.countedDodge = false;
    warden.update(dt, { x: G.player.cellX, y: G.player.cellY });
    const dist = Math.hypot(warden.x - G.player.x, warden.y - G.player.y);
    if (!warden.seesPlayer({ x: G.player.cellX, y: G.player.cellY })) {
      if (warden.alert > 0.55 && dist > 2.2 && !warden.countedDodge) {
        warden.countedDodge = true;
        G.dodgedThisStage += 1;
        G.score += 75;
        say(G, `Slipped past ${warden.name || 'the warden'}. +75`);
      }
    }
    if (dist < 0.48) return onCaught(G, warden, sfx, particles);
  }

  // Live score: exploration and pickups feed it every second of the run,
  // so the HUD number is always visibly alive.
  G.score = Math.max(G.score, liveScore(G));

  if (Math.hypot(G.player.x - G.goal.x, G.player.y - G.goal.y) < 0.38) {
    return 'clear';
  }
  return null;
}

export function liveScore(G) {
  const satchel = 1 + 0.15 * upgradeLevel(G.save, 'satchel');
  return Math.round(
    (G.explored.size * 2 + G.relicPoints + G.keysHeld * 150 +
     G.dodgedThisStage * 75 + Math.max(0, G.par - G.steps) * 2) * satchel,
  );
}

function onEnterCell(G, sfx, particles) {
  const { cellX: x, cellY: y } = G.player;
  const w = G.maze.w;
  G.steps += 1;
  G.save.stats.steps += 1;
  G.pathTaken.push(idx(w, x, y));
  if (!G.visited.has(idx(w, x, y))) {
    G.visited.add(idx(w, x, y));
    G.score += 5;
  }
  revealAround(G, x, y);
  if (sfx && G.steps % 2 === 0) sfx.play('step');

  for (const key of G.keyCells) {
    if (!key.taken && key.x === x && key.y === y) {
      key.taken = true;
      G.keysHeld += 1;
      G.score += 150;
      say(G, `Took the ${key.color} key. +150`);
      if (sfx) sfx.play('key');
      if (particles) particles.burst(x, y, '#ffd76a', 16);
    }
  }
  for (const relic of G.relics) {
    if (!relic.taken && relic.x === x && relic.y === y) {
      relic.taken = true;
      G.relicsGot += 1;
      G.relicPoints += relic.kind.points;
      G.score += relic.kind.points;
      say(G, `${relic.kind.name} recovered. +${relic.kind.points}`);
      if (sfx) sfx.play('pickup');
      if (particles) particles.burst(x, y, relic.kind.color, 20);
    }
  }
  if (G.teleportCooldown <= 0) {
    for (const pair of G.teleports) {
      const [a, b] = pair;
      const dest = (a.x === x && a.y === y) ? b : (b.x === x && b.y === y) ? a : null;
      if (dest) {
        G.mover.snapTo(dest.x, dest.y);
        G.player.x = dest.x; G.player.y = dest.y;
        G.player.cellX = dest.x; G.player.cellY = dest.y;
        G.teleportCooldown = 1.2;
        G.lastCell = { x: dest.x, y: dest.y };
        G.save.stats.teleportsUsed += 1;
        G.score += 40;
        say(G, 'The pad folds the maze. +40');
        if (sfx) sfx.play('teleport');
        if (particles) particles.burst(dest.x, dest.y, '#9ad1ff', 22);
        revealAround(G, dest.x, dest.y);
        break;
      }
    }
  }
}

function onCaught(G, warden, sfx, particles) {
  G.caught += 1;
  G.save.stats.caught += 1;
  G.caughtFlash = 1;
  if (sfx) sfx.play('caught');
  if (particles) particles.burst(G.player.x, G.player.y, '#ff7a6a', 26);
  const wardLevel = upgradeLevel(G.save, 'ward');
  if (wardLevel > 0 && (G.wardUsed || 0) < wardLevel) {
    G.wardUsed = (G.wardUsed || 0) + 1;
    say(G, `${warden.name || 'The warden'} grabbed you — the ward breaks instead!`);
    G.mover.snapTo(G.start.x, G.start.y);
    G.player.x = G.start.x; G.player.y = G.start.y;
    G.player.cellX = G.start.x; G.player.cellY = G.start.y;
    G.lastCell = { x: G.start.x, y: G.start.y };
    return 'caught';
  }
  say(G, `Caught by ${warden.name || 'a warden'}! Back to the trailhead.`);
  // Restart the run in place: relics and keys return, the map stays charted,
  // and the clock/steps keep running — being caught is a real penalty.
  const explored = G.explored;
  const stage = G.stage, mode = G.mode, si = G.stageIndex;
  const caught = G.caught, timeSec = G.timeSec, steps = G.steps;
  buildStage(G, stage, mode, si);
  G.explored = new Set([...explored, ...G.explored]);
  G.caught = caught;
  G.timeSec = timeSec;
  G.steps = steps;
  G.lastCell = { x: G.start.x, y: G.start.y };
  G.caughtFlash = 1;
  return 'caught';
}

// Resolve a clear: stars, score, save progression, achievements.
export function resolveClear(G, sfx) {
  let stars = starsFor({
    steps: G.steps, par: G.par, timeSec: G.timeSec, parTimeSec: G.parTimeSec,
  });
  if (G.caught > 0) stars = Math.min(stars, 2); // a caught run is never flawless
  const scored = scoreRun({
    steps: G.steps, par: G.par, timeSec: G.timeSec,
    relics: G.relicsGot, relicPoints: G.relicPoints,
    caught: G.caught, stars,
  });
  G.score = Math.max(G.score, scored.total);
  const save = G.save;
  save.stats.relics += G.relicsGot;
  save.stats.sentriesDodged += G.dodgedThisStage;
  if (stars === 3) save.stats.perfectClears += 1;

  let banked = 0;
  if (G.mode === 'campaign') {
    const id = G.stage.id;
    save.stars[id] = Math.max(save.stars[id] || 0, stars);
    if (!save.best[id] || G.timeSec < save.best[id]) {
      save.best[id] = G.timeSec;
      save.ghost[id] = G.pathTaken.slice(0, 900);
    }
    banked = Math.max(0, G.relicsGot - (save.bestRelics[id] || 0));
    save.bestRelics[id] = Math.max(save.bestRelics[id] || 0, G.relicsGot);
    save.unlocked = Math.max(save.unlocked, Math.min(G.stages.length, G.stageIndex + 2));
    // Achievement clears count unique campaign stages, not replays.
    save.stats.clears = Object.keys(save.stars).filter(id => save.stars[id] > 0).length;
  } else if (G.mode === 'endless') {
    banked = G.relicsGot;
    save.endlessBest = Math.max(save.endlessBest, G.depth);
  } else if (G.mode === 'daily') {
    const today = new Date().toISOString().slice(0, 10);
    banked = save.daily.last === today ? 0 : G.relicsGot; // first clear of the day only
    if (save.daily.last !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      save.daily.streak = save.daily.last === yesterday ? save.daily.streak + 1 : 1;
      save.daily.last = today;
      save.daily.best = Math.max(save.daily.best, save.daily.streak);
    }
  }
  save.totalRelics += banked;

  const unlockedNames = refreshAchievements(save);
  syncAchievementList(G);
  persistSave(save);
  if (sfx) sfx.play('clear');

  G.lastResult = {
    total: G.score, breakdown: scored.breakdown, steps: G.steps, par: G.par,
    timeSec: G.timeSec, parTimeSec: G.parTimeSec, stars,
    relicsGot: G.relicsGot, relicsTotal: G.relicsTotal, banked,
    caught: G.caught, stageName: G.stage.name, mode: G.mode, depth: G.depth,
    unlockedNames,
  };
  return G.lastResult;
}

// Shortest possible step count under the real rules (keys, door, pads).
export function optimalPar(G) {
  const { cells, w, h } = G.maze;
  const keySet = new Set(G.keyCells.map(k => idx(w, k.x, k.y)));
  const padTo = new Map();
  for (const [a, b] of G.teleports) {
    padTo.set(idx(w, a.x, a.y), idx(w, b.x, b.y));
    padTo.set(idx(w, b.x, b.y), idx(w, a.x, a.y));
  }
  const doorIdx = G.door ? idx(w, G.door.x, G.door.y) : -1;
  const goalIdx = idx(w, G.goal.x, G.goal.y);
  const dist = new Map();
  const startIdx = idx(w, G.start.x, G.start.y);
  // 0-1 BFS: teleport edges cost 0, steps cost 1.
  const deque = [[startIdx, 0]];
  dist.set(startIdx * 2, 0);
  while (deque.length) {
    const [ci, hasKey] = deque.shift();
    const d = dist.get(ci * 2 + hasKey);
    if (ci === goalIdx) return d;
    const cx = ci % w, cy = Math.floor(ci / w);
    const edges = [];
    for (const dir of DIRS) {
      if (cells[ci] & dir.bit) continue;
      const nx = cx + dir.dx, ny = cy + dir.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      edges.push([idx(w, nx, ny), 1]);
    }
    if (padTo.has(ci)) edges.push([padTo.get(ci), 0]);
    for (const [ni, cost] of edges) {
      if (ni === doorIdx && !hasKey) continue;
      const nk = hasKey || keySet.has(ni) ? 1 : 0;
      const nd = d + cost;
      if (nd < (dist.get(ni * 2 + nk) ?? Infinity)) {
        dist.set(ni * 2 + nk, nd);
        if (cost === 0) deque.unshift([ni, nk]); else deque.push([ni, nk]);
      }
    }
  }
  return computePar(cells, w, h, G.start, G.goal, []);
}

// Solution path (for the title demo and shot scenes).
export function solutionPath(G) {
  return bfsPath(G.maze.cells, G.maze.w, G.maze.h, G.start.x, G.start.y, G.goal.x, G.goal.y);
}
