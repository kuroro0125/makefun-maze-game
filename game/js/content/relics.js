// relics.js — MOSSLIGHT ATLAS collectible relic kinds (glyph, colour, value).
export const RELIC_KINDS = [
  { id:'inkstone', name:'Inkstone', glyph:'◆', color:'#ffd166', points:100, desc:'Still wet with somebody else\u2019s map.' },
  { id:'compassrose', name:'Compass Rose', glyph:'✦', color:'#ff8fab', points:150, desc:'Points north, then thinks better of it.' },
  { id:'brasskey', name:'Brass Keepsake', glyph:'⚷', color:'#f2c078', points:150, desc:'Opens nothing. Priceless anyway.' },
  { id:'mossheart', name:'Moss Heart', glyph:'♥', color:'#6fbf73', points:200, desc:'It beats when the maze breathes.' },
  { id:'starshard', name:'Star Shard', glyph:'★', color:'#a5e3ff', points:250, desc:'A fallen coordinate, sharp as truth.' },
  { id:'relaycoil', name:'Relay Coil', glyph:'◎', color:'#22d3ee', points:250, desc:'Hums in a key only cartographers hear.' },
  { id:'sunseal', name:'Sun Seal', glyph:'☀', color:'#ffb347', points:300, desc:'Warm, even in the glacier dark.' },
  { id:'atlaspage', name:'Lost Atlas Page', glyph:'▣', color:'#e879f9', points:400, desc:'A page from the first, unfinished atlas.' },
];
export function relicKind(i) { const n = RELIC_KINDS.length; return RELIC_KINDS[((Math.floor(i) % n) + n) % n]; }
