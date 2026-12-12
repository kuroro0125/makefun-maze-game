// themes.js — MOSSLIGHT ATLAS biome palettes: declarative colour / prop / music data per world.
export const THEMES = {
  hedge: {
    id: 'hedge', name: 'Verdant Hedge', tagline: 'A garden that rearranges itself while you blink.',
    palette: { bg: '#0d2417', floorA: '#2e5d3a', floorB: '#26502f', wall: '#173d24', wallTop: '#3f8a4f', wallEdge: '#6fbf73', accent: '#ffd166', glow: '#b8f26d', fog: '#102a1a', prop: '#ff8fab' },
    propKind: 'flower', ambient: '#ffe9a8',
    musicScale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  },
  ruin: {
    id: 'ruin', name: 'Sunken Ruin', tagline: 'Sandstone halls where old cartographers left their marks.',
    palette: { bg: '#2a1a0e', floorA: '#c9a06c', floorB: '#b98d57', wall: '#7a4a28', wallTop: '#d98e4a', wallEdge: '#f2c078', accent: '#b83a2e', glow: '#ffb347', fog: '#3a2412', prop: '#8a5a3b' },
    propKind: 'rubble', ambient: '#ffd9a0',
    musicScale: [220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25],
  },
  circuit: {
    id: 'circuit', name: 'Neon Circuit', tagline: 'A living motherboard humming beneath the atlas.',
    palette: { bg: '#05081f', floorA: '#0d1433', floorB: '#0a1029', wall: '#141e4d', wallTop: '#1e3a8a', wallEdge: '#22d3ee', accent: '#f0f', glow: '#22d3ee', fog: '#070b26', prop: '#e879f9' },
    propKind: 'node', ambient: '#67e8f9',
    musicScale: [329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77],
  },
  cavern: {
    id: 'cavern', name: 'Glacier Cavern', tagline: 'Blue ice, thin air, and light that remembers.',
    palette: { bg: '#04121f', floorA: '#16405e', floorB: '#12344e', wall: '#0b2a44', wallTop: '#2e7fb8', wallEdge: '#a5e3ff', accent: '#7dd3fc', glow: '#bae6fd', fog: '#081c2e', prop: '#a5f3fc' },
    propKind: 'crystal', ambient: '#e0f2fe',
    musicScale: [246.94, 293.66, 369.99, 440.0, 493.88, 587.33, 739.99],
  },
};
// Fix circuit accent to a full hex for canvas safety.
THEMES.circuit.palette.accent = '#ff00ff';

export function themeById(id) { return THEMES[id] || THEMES.hedge; }
