// upgrades.js — MOSSLIGHT ATLAS permanent upgrades bought with total relics found.
export const UPGRADES = [
  { id:'lantern', name:'Bright Lantern', desc:'+1 light / level', cost:6, icon:'☼', maxLevel:3 },
  { id:'compass', name:'True Compass', desc:'Portal needle', cost:8, icon:'➤', maxLevel:2 },
  { id:'boots', name:'Swift Boots', desc:'+10% speed', cost:7, icon:'»', maxLevel:3 },
  { id:'satchel', name:'Deep Satchel', desc:'+15% score', cost:9, icon:'▤', maxLevel:3 },
  { id:'ward', name:'Sentry Ward', desc:'Forgives a catch', cost:10, icon:'⛨', maxLevel:2 },
  { id:'mapquill', name:'Map Quill', desc:'+2 map reveal', cost:6, icon:'✎', maxLevel:3 },
];
export function upgradeCost(u, level) { if (!u) return Infinity; const lv = Math.max(0, Math.floor(level) || 0); return lv >= u.maxLevel ? Infinity : Math.round(u.cost * (1 + lv * 0.8)); }
