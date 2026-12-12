// achievements.js — MOSSLIGHT ATLAS achievements; checks are defensive against missing fields.
const g = (s, k) => (s && s[k]) || 0;
export const ACHIEVEMENTS = [
  { id:'first-ink', name:'First Ink', desc:'Clear your first stage.', check:(s)=>g(s,'clears')>=1 },
  { id:'hedge-walker', name:'Hedge Walker', desc:'Clear 4 stages.', check:(s)=>g(s,'clears')>=4 },
  { id:'ruin-reader', name:'Ruin Reader', desc:'Clear 8 stages.', check:(s)=>g(s,'clears')>=8 },
  { id:'circuit-rider', name:'Circuit Rider', desc:'Clear 12 stages.', check:(s)=>g(s,'clears')>=12 },
  { id:'atlas-complete', name:'Atlas Complete', desc:'Clear all 16 campaign stages.', check:(s)=>g(s,'clears')>=16 },
  { id:'star-collector', name:'Star Collector', desc:'Earn 16 total stars.', check:(s)=>g(s,'totalStars')>=16 },
  { id:'star-cartographer', name:'Star Cartographer', desc:'Earn 32 total stars.', check:(s)=>g(s,'totalStars')>=32 },
  { id:'perfect-page', name:'Perfect Page', desc:'Earn 48 total stars.', check:(s)=>g(s,'totalStars')>=48 },
  { id:'relic-hunter', name:'Relic Hunter', desc:'Collect 25 relics.', check:(s)=>g(s,'relics')>=25 },
  { id:'relic-keeper', name:'Relic Keeper', desc:'Collect 75 relics.', check:(s)=>g(s,'relics')>=75 },
  { id:'untouched', name:'Untouched', desc:'Finish a stage with a perfect clear.', check:(s)=>g(s,'perfectClears')>=1 },
  { id:'flawless-hand', name:'Flawless Hand', desc:'Record 5 perfect clears.', check:(s)=>g(s,'perfectClears')>=5 },
  { id:'sentry-dancer', name:'Sentry Dancer', desc:'Dodge sentries 10 times.', check:(s)=>g(s,'sentriesDodged')>=10 },
  { id:'ghost-of-hedges', name:'Ghost of the Hedges', desc:'Dodge sentries 40 times.', check:(s)=>g(s,'sentriesDodged')>=40 },
  { id:'relay-rider', name:'Relay Rider', desc:'Use teleport relays 10 times.', check:(s)=>g(s,'teleportsUsed')>=10 },
  { id:'keymaster', name:'Keymaster', desc:'Unlock 15 gates with keys.', check:(s)=>g(s,'keysUsed')>=15 },
  { id:'daily-devotee', name:'Daily Devotee', desc:'Reach a 3-day daily streak.', check:(s)=>g(s,'dailyStreak')>=3 },
  { id:'deep-descent', name:'Deep Descent', desc:'Reach endless depth 8.', check:(s)=>g(s,'endlessBest')>=8 },
];
