// modes.js — MOSSLIGHT ATLAS play modes plus deterministic endless / daily stage factories.
export const MODES = [
  { id: 'campaign', name: 'Campaign Atlas', desc: 'Sixteen hand-tuned stages across four living biomes.' },
  { id: 'endless', name: 'Endless Descent', desc: 'Ever-larger mazes; how deep can your ink go?' },
  { id: 'daily', name: 'Daily Chart', desc: 'One seeded maze per day — same chart for every cartographer.' },
];
const BIOMES = ['hedge', 'ruin', 'circuit', 'cavern'];
const GENS = ['backtracker', 'prim', 'kruskal'];
export function endlessStage(depth) {
  const d = Math.max(1, Math.floor(depth) || 1);
  const sentries = Math.min(4, Math.floor((d - 1) / 2));
  return {
    id: 'endless-' + d, name: 'Descent ' + d, biome: BIOMES[(d - 1) % 4],
    generator: GENS[(d - 1) % 3],
    w: Math.min(36, 10 + d * 2), h: Math.min(26, 8 + Math.floor(d * 1.5)),
    braid: sentries >= 2 ? 0.35 : Math.max(0.15, 0.45 - d * 0.02),
    keys: Math.min(3, Math.floor(d / 3)), sentries,
    relics: Math.min(14, 3 + d), teleports: Math.min(2, Math.floor(d / 4)),
    seed: 90000 + d * 7919, goalMode: 'farthest', fog: d >= 6,
    parBonusSec: 60 + d * 15, intro: 'Depth ' + d + ' — the atlas grows teeth.',
  };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function dailyStage(dateStr) {
  const ds = String(dateStr || 'today'); const h = hashStr(ds);
  const sentries = 1 + (h % 3);
  return {
    id: 'daily-' + ds, name: 'Daily Chart ' + ds, biome: BIOMES[h % 4],
    generator: GENS[(h >>> 3) % 3], w: 18 + (h % 9), h: 13 + ((h >>> 5) % 6),
    braid: sentries >= 2 ? 0.35 : 0.3, keys: 1 + ((h >>> 7) % 3), sentries,
    relics: 6 + (h % 5), teleports: (h >>> 9) % 3, seed: h % 100000000,
    goalMode: 'farthest', fog: BIOMES[h % 4] === 'cavern',
    parBonusSec: 120, intro: 'Today\u2019s chart, ' + ds + '. One maze, drawn fresh.',
  };
}
