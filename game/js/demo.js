// demo.js — the live title-screen simulation: a real generated maze with a
// lantern-bearer walking its BFS solution on loop behind the menu.
import { buildStage, solutionPath } from './run.js';
import { STAGES } from './content/stages.js';

export function startDemo(G) {
  const stage = { ...STAGES[4], id: 'demo', name: 'Demo', sentries: 1, keys: 1, relics: 6, teleports: 1 };
  buildStage(G, stage, 'demo', 4);
  const path = solutionPath(G);
  G.demo = { path, t: 0, speed: 3.2 };
  // Chart most of the demo maze so the title reads as a living map.
  for (let i = 0; i < G.maze.w * G.maze.h; i++) G.explored.add(i);
  G.score = 1240;
  G.steps = Math.floor(path.length * 0.45);
  G.timeSec = 38.4;
  G.keysHeld = 1;
  G.relicsGot = 3;
  return G.demo;
}

export function updateDemo(G, dt) {
  if (!G.demo || G.demo.path.length < 2) return;
  G.demo.t += dt * G.demo.speed;
  const total = G.demo.path.length - 1;
  const pos = G.demo.t % (total + 14); // pause at the portal, then loop
  const i = Math.min(total - 1, Math.floor(pos));
  const frac = Math.min(1, pos - i);
  const a = G.demo.path[i], b = G.demo.path[i + 1];
  G.player.x = a.x + (b.x - a.x) * frac;
  G.player.y = a.y + (b.y - a.y) * frac;
  G.player.cellX = Math.round(G.player.x);
  G.player.cellY = Math.round(G.player.y);
  G.player.moving = pos < total;
  G.player.facing = { dx: Math.sign(b.x - a.x), dy: Math.sign(b.y - a.y) };
  for (const warden of G.sentries) {
    warden.update(dt, { x: G.player.cellX, y: G.player.cellY });
  }
  G.timeSec += dt;
  G.score += dt * 7; // the demo run's score ticks like a real one
}
