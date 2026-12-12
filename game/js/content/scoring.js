// scoring.js — MOSSLIGHT ATLAS live-friendly score and star calculations.
export function scoreRun({ steps = 0, par = 1, timeSec = 0, relics = 0, relicPoints = 0, caught = 0, stars = 0 } = {}) {
  const safePar = Math.max(1, par);
  const base = 1000;
  const relic = Math.round(relicPoints || relics * 150);
  const timeBonus = Math.max(0, Math.round(600 - timeSec * 2));
  const efficiency = Math.max(0, Math.round(800 * Math.min(1, safePar / Math.max(1, steps))));
  const starBonus = Math.max(0, stars) * 250;
  const caughtPenalty = Math.max(0, caught) * 150;
  const total = Math.max(0, base + relic + timeBonus + efficiency + starBonus - caughtPenalty);
  return {
    total,
    breakdown: {
      Base: base, Relics: relic, 'Time bonus': timeBonus,
      Efficiency: efficiency, 'Star bonus': starBonus,
      ...(caughtPenalty ? { 'Caught penalty': -caughtPenalty } : {}),
    },
  };
}
export function starsFor({ steps = 0, par = 1, timeSec = 0, parTimeSec = 0 } = {}) {
  const stepRatio = steps / Math.max(1, par);
  const timeOk = !parTimeSec || timeSec <= parTimeSec;
  if (stepRatio <= 1.15 && timeOk) return 3;
  if (stepRatio <= 1.6 && (!parTimeSec || timeSec <= parTimeSec * 1.6)) return 2;
  return 1;
}
