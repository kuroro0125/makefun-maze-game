// MOSSLIGHT ATLAS — render/clearScreen.js
// Stage-clear celebration panel over the dimmed maze, animated stars.
import { panel, text } from './text.js';
import { drawButton } from '../ui/buttons.js';

function starPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawClear(ctx, G, t = 0, buttons = []) {
  const pal = (G.theme && G.theme.palette) || {};
  const accent = pal.accent || '#9fe870';
  const r = G.lastResult || {};
  const stars = r.stars != null ? r.stars : 1;

  ctx.fillStyle = 'rgba(6,14,10,0.62)';
  ctx.fillRect(0, 0, 1280, 720);

  // confetti motes rising
  ctx.save();
  const cols = ['#ffe66d', '#9fe870', '#7df0ff', '#ff9ecb'];
  for (let i = 0; i < 40; i++) {
    const fx = (i * 131 + 60) % 1280;
    const fy = 720 - ((t * (40 + (i % 5) * 14) + i * 89) % 760);
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i);
    ctx.fillStyle = cols[i % cols.length];
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(t * 2 + i);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  ctx.restore();

  const PX = 390, PY = 92, PW = 500, PH = 520;
  panel(ctx, PX, PY, PW, PH, 'rgba(12,26,18,0.97)', accent, 22);
  text(ctx, 'MAZE CHARTED!', 640, PY + 58, { size: 38, color: '#f4fbe9', align: 'center', weight: 900, spacing: 2 });
  text(ctx, (G.stage && G.stage.name) || '', 640, PY + 88, {
    size: 16, color: accent, align: 'center', weight: 800, spacing: 1.5,
  });

  // animated stars: each pops in with overshoot
  for (let i = 0; i < 3; i++) {
    const cx = 640 + (i - 1) * 92;
    const cy = PY + 152 + (i === 1 ? -14 : 6);
    const local = Math.max(0, Math.min(1, (t - 0.25 - i * 0.35) / 0.45));
    const ease = local >= 1 ? 1 : 1 + 2.2 * Math.pow(local - 1, 3) + 1.2 * Math.pow(local - 1, 2);
    const scale = Math.max(0.01, ease);
    const lit = i < stars;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate((1 - local) * -0.6);
    if (lit && local > 0) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 26; }
    starPath(ctx, 0, 0, i === 1 ? 42 : 34);
    ctx.fillStyle = lit ? '#ffe66d' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = lit ? '#fff3b0' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  const verdict = stars >= 3 ? 'Flawless cartography — under par!'
    : stars === 2 ? 'A fine route, neatly inked.'
      : 'Charted! A shorter route earns more stars.';
  text(ctx, verdict, 640, PY + 222, { size: 15, color: 'rgba(240,250,235,0.8)', align: 'center', weight: 600 });

  // score breakdown
  const lines = [];
  if (Array.isArray(r.breakdown)) {
    for (const b of r.breakdown) {
      if (Array.isArray(b)) lines.push([b[0], b[1]]);
      else if (b && typeof b === 'object') lines.push([b.label || b.name, b.value != null ? b.value : b.points]);
    }
  } else if (r.breakdown && typeof r.breakdown === 'object') {
    for (const [k, v] of Object.entries(r.breakdown)) lines.push([k, v]);
  }
  if (!lines.length) {
    lines.push(['Base charting', 1000]);
    if (r.relicsGot) lines.push([`Relics × ${r.relicsGot}`, r.relicsGot * 250]);
    if (r.steps != null && r.par != null && r.steps <= r.par) lines.push(['Under-par bonus', 500]);
  }
  let ly = PY + 262;
  for (const [label, value] of lines.slice(0, 5)) {
    text(ctx, String(label), PX + 56, ly, { size: 16, color: 'rgba(240,250,235,0.78)', weight: 700 });
    const num = typeof value === 'number' ? `+${value.toLocaleString('en-US')}` : String(value);
    text(ctx, num, PX + PW - 56, ly, { size: 16, color: '#eaffdf', align: 'right', weight: 900 });
    ly += 30;
  }
  ctx.strokeStyle = 'rgba(220,255,205,0.3)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(PX + 56, ly - 8);
  ctx.lineTo(PX + PW - 56, ly - 8);
  ctx.stroke();
  text(ctx, 'TOTAL SCORE', PX + 56, ly + 26, { size: 15, color: accent, weight: 900, spacing: 2 });
  text(ctx, Math.round(r.total || G.score || 0).toLocaleString('en-US'), PX + PW - 56, ly + 30, {
    size: 32, color: '#ffe66d', align: 'right', weight: 900,
  });

  const stats = `Time ${fmtTime(r.timeSec != null ? r.timeSec : G.timeSec)}   ·   Steps ${r.steps != null ? r.steps : G.steps || 0} / par ${r.par != null ? r.par : G.par || '—'}   ·   Relics ${r.relicsGot != null ? r.relicsGot : G.relicsGot || 0}`;
  text(ctx, stats, 640, ly + 62, { size: 14, color: 'rgba(240,250,235,0.7)', align: 'center', weight: 700 });
  if (r.newBest) {
    text(ctx, 'NEW BEST TIME!', 640, ly + 88, { size: 15, color: '#ffe66d', align: 'center', weight: 900, spacing: 2 });
  }

  for (const b of buttons || []) drawButton(ctx, b, t, accent);
}
