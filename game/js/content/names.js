// names.js — MOSSLIGHT ATLAS sentry names and cartographer rank titles by total stars.
export const SENTRY_NAMES = ['Briar', 'Vex', 'Mossback', 'Talos', 'Circuit Wraith', 'Frostbite', 'Gatekeeper', 'Echo', 'Thorn', 'Static', 'Glacier', 'The Archivist'];
export const RANK_TITLES = [
  { stars: 0, title: 'Blank Page' },
  { stars: 4, title: 'Ink Dabbler' },
  { stars: 10, title: 'Hedge Sketcher' },
  { stars: 16, title: 'Ruin Surveyor' },
  { stars: 24, title: 'Circuit Mapper' },
  { stars: 32, title: 'Cavern Charter' },
  { stars: 40, title: 'Master Cartographer' },
  { stars: 48, title: 'Atlas Unbound' },
];
export function rankFor(stars) { const s = Math.max(0, Math.floor(stars) || 0); let r = RANK_TITLES[0]; for (const t of RANK_TITLES) if (s >= t.stars) r = t; return r; }
