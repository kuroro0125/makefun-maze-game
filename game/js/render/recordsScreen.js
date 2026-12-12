// MOSSLIGHT ATLAS — render/recordsScreen.js
// Cartographer's ledger: per-stage bests, totals, achievements, rank.
import { panel, text, roundRectPath } from './text.js';
import { drawButton } from '../ui/buttons.js';

function fmtTime(sec) {
  if (sec == null) return '—';
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function starRow(ctx, x, y, stars) {
  for (let i = 0; i < 3; i++) {
    const cx = x + i * 17;
    ctx.save();
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const rr = p % 2 ? 3.6 : 8;
      const px = cx + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < stars ? '#ffe66d' : 'rgba(255,255,255,0.14)';
    if (i < stars) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 6; }
    ctx.fill();
    ctx.restore();
  }
}

export function drawRecords(ctx, G, t = 0, buttons = []) {
  const pal = (G.theme && G.theme.palette) || {};
  const accent = pal.accent || '#9fe870';
  const save = G.save || {};
  const stages = G.stages || [];

  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#12241a');
  bg.addColorStop(1, '#08120c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);

  text(ctx, 'CARTOGRAPHER’S LEDGER', 56, 62, { size: 34, color: '#f4fbe9', weight: 900, spacing: 2 });
  const totalStars = save.stars
    ? Object.values(save.stars).reduce((a, b) => a + (b || 0), 0)
    : (save.totalStars || 0);
  const rank = G.rank || (totalStars >= 40 ? 'Grand Cartographer'
    : totalStars >= 28 ? 'Master Surveyor'
      : totalStars >= 16 ? 'Trailblazer'
        : totalStars >= 6 ? 'Pathfinder' : 'Apprentice');
  text(ctx, `${rank}  ·  ${totalStars}/48 stars  ·  ${save.totalRelics || 0} relics  ·  ${save.totalRuns || save.runs || 0} expeditions`,
    58, 90, { size: 15, color: accent, weight: 800 });

  // ledger table, two columns of 8
  panel(ctx, 48, 112, 764, 470, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.4)', 18);
  for (let col = 0; col < 2; col++) {
    const cx = 76 + col * 382;
    text(ctx, '#', cx, 146, { size: 12, color: 'rgba(240,250,235,0.5)', weight: 900 });
    text(ctx, 'MAZE', cx + 34, 146, { size: 12, color: 'rgba(240,250,235,0.5)', weight: 900, spacing: 1.5 });
    text(ctx, 'STARS', cx + 218, 146, { size: 12, color: 'rgba(240,250,235,0.5)', weight: 900, spacing: 1.5 });
    text(ctx, 'BEST', cx + 344, 146, { size: 12, color: 'rgba(240,250,235,0.5)', align: 'right', weight: 900, spacing: 1.5 });
    ctx.strokeStyle = 'rgba(220,255,205,0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, 156); ctx.lineTo(cx + 344, 156); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const col = Math.floor(i / 8);
    const row = i % 8;
    const cx = 76 + col * 382;
    const cy = 188 + row * 48;
    const st = stages[i] || {};
    const key = st.id != null ? st.id : i;
    const stars = save.stars ? (save.stars[key] || save.stars[i] || 0) : 0;
    const best = save.best ? (save.best[key] || save.best[i]) : null;
    const bestTime = best == null ? null : (typeof best === 'number' ? best : best.time);
    if (row % 2 === 0) {
      roundRectPath(ctx, cx - 10, cy - 26, 364, 40, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
    }
    text(ctx, String(i + 1), cx, cy, { size: 16, color: accent, weight: 900 });
    const name = st.name || `Stage ${i + 1}`;
    text(ctx, name.length > 20 ? name.slice(0, 19) + '…' : name, cx + 34, cy, {
      size: 15, color: stars ? '#f4fbe9' : 'rgba(240,250,235,0.55)', weight: 700,
    });
    starRow(ctx, cx + 226, cy - 5, stars);
    text(ctx, fmtTime(bestTime), cx + 344, cy, {
      size: 15, color: bestTime != null ? '#ffe66d' : 'rgba(240,250,235,0.35)',
      align: 'right', weight: 800,
    });
  }

  // achievements grid (right)
  panel(ctx, 836, 112, 396, 470, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.4)', 18);
  text(ctx, 'ACHIEVEMENTS', 864, 146, { size: 15, color: accent, weight: 900, spacing: 2 });
  const list = G.achievementsList || [];
  const unlockedCount = list.filter((a) => a.unlocked).length;
  text(ctx, `${unlockedCount} / ${list.length}`, 1204, 146, {
    size: 14, color: 'rgba(240,250,235,0.65)', align: 'right', weight: 800,
  });
  if (!list.length) {
    text(ctx, 'Deeds worth inking will appear here.', 864, 190, {
      size: 14, color: 'rgba(240,250,235,0.55)', weight: 600,
    });
  }
  list.slice(0, 12).forEach((a, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 864 + col * 184;
    const y = 166 + row * 68;
    roundRectPath(ctx, x, y, 172, 58, 12);
    ctx.fillStyle = a.unlocked ? 'rgba(70,110,60,0.55)' : 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = a.unlocked ? '#ffe66d' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = a.unlocked ? 1.8 : 1.2;
    ctx.stroke();
    // medal glyph
    ctx.save();
    ctx.translate(x + 24, y + 29);
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = a.unlocked ? '#ffe66d' : 'rgba(255,255,255,0.12)';
    if (a.unlocked) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 10; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = a.unlocked ? '#6b5510' : 'rgba(240,250,235,0.4)';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(a.unlocked ? '✦' : '?', 0, 1);
    ctx.restore();
    const name = a.name || a.title || a.id || 'Deed';
    text(ctx, name.length > 15 ? name.slice(0, 14) + '…' : name, x + 46, y + 26, {
      size: 13, color: a.unlocked ? '#f4fbe9' : 'rgba(240,250,235,0.5)', weight: 800,
    });
    const desc = a.desc || '';
    text(ctx, desc.length > 19 ? desc.slice(0, 18) + '…' : desc, x + 46, y + 44, {
      size: 11, color: 'rgba(240,250,235,0.5)', weight: 600,
    });
  });

  // totals strip
  panel(ctx, 48, 598, 1184, 62, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.3)', 14);
  const charted = save.stars ? Object.values(save.stars).filter((s) => s > 0).length : 0;
  const totals = [
    ['Mazes charted', `${charted} / 16`],
    ['Total score', Math.round(save.totalScore || 0).toLocaleString('en-US')],
    ['Steps walked', Math.round(save.totalSteps || 0).toLocaleString('en-US')],
    ['Times caught', String(save.timesCaught || 0)],
    ['Rank', rank],
  ];
  totals.forEach(([label, value], i) => {
    const x = 84 + i * 232;
    text(ctx, label.toUpperCase(), x, 622, { size: 11, color: 'rgba(240,250,235,0.5)', weight: 900, spacing: 1.4 });
    text(ctx, value, x, 648, { size: 20, color: '#f4fbe9', weight: 900 });
  });

  for (const b of buttons || []) drawButton(ctx, b, t, accent);
}
