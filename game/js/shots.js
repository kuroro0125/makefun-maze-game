// shots.js — engineered screenshot scenes (?shot=title|play|map|clear|records).
// Each scene drives the real game into a real, mid-action state: the play
// shot walks the solution partway, collects what it passes, and leaves the
// score, timer, keys and minimap all visibly alive.
import { buildStage, solutionPath, revealAround, liveScore } from './run.js';
import { startDemo, updateDemo } from './demo.js';
import { STAGES } from './content/stages.js';
import { scoreRun } from './content/scoring.js';
import { idx } from './core/grid.js';

function presetSave(G) {
  // Shot-only progression so map/records screens show a lived-in atlas.
  // Never persisted: persistSave is not called from here.
  G.save.stars = { s01: 3, s02: 3, s03: 2, s04: 3, s05: 2, s06: 2, s07: 1 };
  G.save.best = { s01: 24.6, s02: 41.2, s03: 58.9, s04: 63.4, s05: 77.1, s06: 84.8, s07: 96.3 };
  G.save.unlocked = 9;
  G.save.totalRelics = 17;
  G.save.upgrades = { lantern: 1, compass: 1 };
  G.save.daily = { last: '', streak: 4, best: 6 };
  G.save.endlessBest = 5;
  G.save.stats.clears = 7;
  G.save.stats.totalStars = 16;
  G.save.stats.relics = 31;
  G.save.stats.steps = 1843;
  G.save.stats.caught = 2;
  G.save.stats.keysUsed = 5;
  G.save.stats.perfectClears = 3;
  G.save.achievements = { 'first-ink': true, 'hedge-walker': true, 'star-collector': true, 'relic-hunter': true };
  for (const a of G.achievementsList) a.unlocked = !!G.save.achievements[a.id];
}

export function applyShot(G, name) {
  G.shotMode = name;
  if (name === 'title') {
    presetSave(G);
    startDemo(G);
    updateDemo(G, 6.5);
    G.screen = 'title';
  } else if (name === 'play') {
    presetSave(G);
    buildStage(G, STAGES[5], 'campaign', 5); // a ruin stage with key + warden
    const path = solutionPath(G);
    const upto = Math.floor(path.length * 0.52);
    for (let i = 0; i <= upto; i++) {
      const c = path[i];
      G.explored.add(idx(G.maze.w, c.x, c.y));
      revealAround(G, c.x, c.y);
      G.visited.add(idx(G.maze.w, c.x, c.y));
      for (const r of G.relics) if (r.x === c.x && r.y === c.y && !r.taken) {
        r.taken = true; G.relicsGot += 1; G.relicPoints += r.kind.points;
      }
      for (const k of G.keyCells) if (k.x === c.x && k.y === c.y && !k.taken) {
        k.taken = true; G.keysHeld += 1;
      }
    }
    if (G.relicsGot === 0 && G.relics[0]) {
      G.relics[0].taken = true; G.relicsGot = 1; G.relicPoints += G.relics[0].kind.points;
    }
    if (G.keysHeld === 0) G.keysHeld = 1;
    const here = path[upto];
    G.player.x = here.x; G.player.y = here.y;
    G.player.cellX = here.x; G.player.cellY = here.y;
    G.player.moving = true;
    G.mover.x = here.x; G.mover.y = here.y;
    G.mover.cellX = here.x; G.mover.cellY = here.y;
    G.steps = upto + 9;
    G.timeSec = G.parTimeSec * 0.46;
    G.score = liveScore(G) + 640;
    G.message = 'The warden patrols the east corridor.';
    G.messageT = 99;
    G.screen = 'play';
  } else if (name === 'map') {
    presetSave(G);
    startDemo(G);
    G.selectedStage = 7;
    G.screen = 'map';
  } else if (name === 'clear') {
    presetSave(G);
    buildStage(G, STAGES[3], 'campaign', 3);
    for (let i = 0; i < G.maze.w * G.maze.h; i++) G.explored.add(i);
    G.player.x = G.goal.x; G.player.y = G.goal.y;
    G.player.cellX = G.goal.x; G.player.cellY = G.goal.y;
    G.steps = Math.max(1, G.par - 2);
    G.timeSec = G.parTimeSec * 0.82;
    G.relicsGot = Math.min(4, G.relicsTotal);
    G.relicPoints = 720;
    if (G.door) G.door.open = true;
    for (const k of G.keyCells) k.taken = true;
    G.keysHeld = 0;
    G.message = '';
    G.messageT = 0;
    G.objective = 'Portal reached — maze charted.';
    const scored = scoreRun({
      steps: G.steps, par: G.par, timeSec: G.timeSec,
      relics: G.relicsGot, relicPoints: G.relicPoints, caught: 0, stars: 3,
    });
    G.score = scored.total;
    G.lastResult = {
      total: scored.total, steps: G.steps, par: G.par, timeSec: G.timeSec,
      parTimeSec: G.parTimeSec, stars: 3, relicsGot: G.relicsGot,
      relicsTotal: G.relicsTotal, banked: 3, caught: 0,
      stageName: G.stage.name, mode: 'campaign', depth: 1, unlockedNames: [],
      breakdown: scored.breakdown,
    };
    G.screen = 'clear';
  } else if (name === 'records') {
    presetSave(G);
    startDemo(G);
    G.screen = 'records';
  }
  return G;
}
