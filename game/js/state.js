// state.js — save data and the shared game-state object G.
// Everything the renderers read lives on G; everything that must survive a
// reload lives in save (localStorage, one key, versioned).
import { STAGES } from './content/stages.js';
import { UPGRADES } from './content/upgrades.js';
import { ACHIEVEMENTS } from './content/achievements.js';

const SAVE_KEY = 'mosslight-atlas-save-v1';

// Screen flow: title -> map -> play -> win (the clear screen, "you win");
// being caught is the game over beat, which restarts the stage.
export const GAME_STATES = ['title', 'map', 'play', 'win', 'game over', 'records', 'help'];

export function freshSave() {
  return {
    stars: {},          // stageId -> 0..3
    best: {},           // stageId -> best time seconds
    bestRelics: {},     // stageId -> most relics taken in one clear
    ghost: {},          // stageId -> [cellIdx,...] best-run path
    markers: {},        // stageId -> [cellIdx,...] ink markers the player placed
    unlocked: 1,        // campaign stages unlocked (count)
    totalRelics: 0,     // spendable relic bank for upgrades
    upgrades: {},       // upgradeId -> level
    achievements: {},   // achievementId -> true
    daily: { last: '', streak: 0, best: 0 },
    endlessBest: 0,
    stats: {
      clears: 0, totalStars: 0, relics: 0, sentriesDodged: 0,
      teleportsUsed: 0, dailyStreak: 0, endlessBest: 0,
      perfectClears: 0, keysUsed: 0, steps: 0, caught: 0,
    },
    muted: false,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    const base = freshSave();
    return {
      ...base, ...parsed,
      daily: { ...base.daily, ...(parsed.daily || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };
  } catch {
    return freshSave();
  }
}

export function persistSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}

export function upgradeLevel(save, id) {
  return (save.upgrades && save.upgrades[id]) || 0;
}

export function totalStars(save) {
  return Object.values(save.stars || {}).reduce((a, b) => a + (b || 0), 0);
}

// Refresh derived stats and unlock any newly-earned achievements.
// Returns the names of achievements unlocked by this call.
export function refreshAchievements(save) {
  save.stats.totalStars = totalStars(save);
  save.stats.dailyStreak = save.daily.streak;
  save.stats.endlessBest = save.endlessBest;
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (!save.achievements[a.id] && a.check(save.stats, save)) {
      save.achievements[a.id] = true;
      newly.push(a.name);
    }
  }
  return newly;
}

export function makeGame() {
  const save = loadSave();
  return {
    screen: 'title',        // title | map | play | clear | records | help
    save,
    stages: STAGES,
    upgradesList: UPGRADES.map(u => ({ ...u, max: u.maxLevel })),
    achievementsList: ACHIEVEMENTS.map(a => ({ ...a, unlocked: !!save.achievements[a.id] })),
    stage: null, theme: null, maze: null,
    player: { x: 0, y: 0, cellX: 0, cellY: 0, facing: 1, moving: false },
    start: { x: 0, y: 0 }, goal: { x: 1, y: 1 },
    keyCells: [], door: null, relics: [], sentries: [], teleports: [],
    explored: new Set(), visited: new Set(),
    timeSec: 0, steps: 0, par: 1, parTimeSec: 60, score: 0,
    keysHeld: 0, relicsGot: 0, relicsTotal: 0, relicPoints: 0,
    caught: 0, caughtFlash: 0, wardUsed: false,
    message: '', messageT: 0,
    cam: { ox: 24, oy: 84, cell: 24 },
    mode: 'campaign', depth: 1, stageIndex: 0, selectedStage: 0,
    lastResult: null, ghostPath: null, ghostT: 0,
    touchMode: false, demo: null, shotMode: null,
    buttons: [], hoverId: null, t: 0,
  };
}

export function syncAchievementList(G) {
  G.achievementsList = ACHIEVEMENTS.map(a => ({ ...a, unlocked: !!G.save.achievements[a.id] }));
}
