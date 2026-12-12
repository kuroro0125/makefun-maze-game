// MOSSLIGHT ATLAS — render/hud.js
// Right-hand HUD panel (x 896..1256): stage, timer, steps/par, score,
// keys, relics, star preview, sentry alert, minimap, objective, hints.
import { panel, text, roundRectPath } from './text.js';
import { drawMinimap } from './minimap.js';

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function fmtNum(n) {
  return Math.round(n || 0).toLocaleString('en-US');
}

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

export function drawHud(ctx, G, t = 0) {
  const pal = (G.theme && G.theme.palette) || {};
  const accent = pal.accent || '#9fe870';
  const X = 896, W = 360;
  panel(ctx, X, 84, W, 612, 'rgba(12,22,17,0.94)', 'rgba(170,230,160,0.4)', 16);

  // 1) stage name + biome
  const stage = G.stage || {};
  text(ctx, stage.biome || (G.theme && G.theme.name) || 'MOSSLIGHT', X + 20, 116, {
    size: 12, color: accent, weight: 900, spacing: 2.4,
  });
  text(ctx, stage.name || 'Uncharted Maze', X + 20, 146, { size: 25, color: '#f4fbe9', weight: 900 });
  if (stage.index != null || stage.id != null) {
    text(ctx, `STAGE ${stage.index != null ? stage.index + 1 : stage.id}`, X + W - 20, 116, {
      size: 12, color: 'rgba(235,250,230,0.6)', align: 'right', weight: 800, spacing: 1.5,
    });
  }

  // 2) timer big + 3) score live
  text(ctx, 'TIME', X + 20, 178, { size: 11, color: 'rgba(235,250,230,0.55)', weight: 900, spacing: 2 });
  text(ctx, fmtTime(G.timeSec), X + 20, 214, { size: 40, color: '#ffffff', weight: 900 });
  text(ctx, 'SCORE', X + W - 20, 178, { size: 11, color: 'rgba(235,250,230,0.55)', align: 'right', weight: 900, spacing: 2 });
  const scorePulse = 1 + Math.max(0, Math.sin(t * 2)) * 0.02;
  ctx.save();
  ctx.translate(X + W - 20, 214);
  ctx.scale(scorePulse, scorePulse);
  text(ctx, fmtNum(G.score), 0, 0, { size: 34, color: '#ffe66d', align: 'right', weight: 900 });
  ctx.restore();

  // 4) steps vs par bar
  const steps = G.steps || 0;
  const par = Math.max(1, G.par || 1);
  text(ctx, `STEPS ${steps}`, X + 20, 244, { size: 13, color: '#eaffdf', weight: 800 });
  text(ctx, `PAR ${par}`, X + W - 20, 244, { size: 13, color: 'rgba(235,250,230,0.65)', align: 'right', weight: 800 });
  const barX = X + 20, barY = 254, barW = W - 40, barH = 12;
  roundRectPath(ctx, barX, barY, barW, barH, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  const frac = Math.min(1, steps / (par * 1.6));
  const parFrac = 1 / 1.6;
  const bg2 = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  bg2.addColorStop(0, accent);
  bg2.addColorStop(parFrac, '#ffe66d');
  bg2.addColorStop(1, '#ff7a6b');
  roundRectPath(ctx, barX, barY, Math.max(10, barW * frac), barH, 6);
  ctx.fillStyle = bg2;
  ctx.fill();
  // par tick
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(barX + barW * parFrac - 1, barY - 3, 2, barH + 6);
  text(ctx, steps <= par ? 'under par — star pace' : `${steps - par} over par`, X + 20, 286, {
    size: 12, color: steps <= par ? accent : '#ffb0a5', weight: 700,
  });

  // 5) keys icons + 6) relics x/y
  text(ctx, 'KEYS', X + 20, 316, { size: 11, color: 'rgba(235,250,230,0.55)', weight: 900, spacing: 2 });
  const keyCells = G.keyCells || [];
  if (!keyCells.length) {
    text(ctx, 'none needed', X + 84, 316, { size: 13, color: 'rgba(235,250,230,0.45)', weight: 600 });
  }
  keyCells.slice(0, 5).forEach((k, i) => {
    const kx = X + 92 + i * 38;
    const held = k.taken;
    ctx.save();
    ctx.translate(kx, 310);
    ctx.rotate(-0.6);
    ctx.globalAlpha = held ? 1 : 0.28;
    ctx.strokeStyle = ({amber:'#ffb02e',teal:'#2fd4c4',rose:'#ff7a9c',violet:'#b18cff'})[k.color] || '#ffd94d';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.shadowColor = ({amber:'#ffb02e',teal:'#2fd4c4',rose:'#ff7a9c',violet:'#b18cff'})[k.color] || '#ffd94d';
    ctx.shadowBlur = held ? 8 : 0;
    ctx.beginPath(); ctx.arc(-7, 0, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, 7); ctx.moveTo(14, 0); ctx.lineTo(14, 9); ctx.stroke();
    ctx.restore();
  });
  if (G.door) {
    text(ctx, G.door.open ? 'GATE OPEN' : 'GATE LOCKED', X + W - 20, 316, {
      size: 12, color: G.door.open ? accent : '#ffb0a5', align: 'right', weight: 900, spacing: 1,
    });
  }

  text(ctx, 'RELICS', X + 20, 348, { size: 11, color: 'rgba(235,250,230,0.55)', weight: 900, spacing: 2 });
  const rt = G.relicsTotal || 0;
  const rg = G.relicsGot || 0;
  for (let i = 0; i < Math.max(rt, 1); i++) {
    const cx = X + 100 + i * 30;
    const cy = 342;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    const s = 11;
    if (i < rg) {
      ctx.fillStyle = '#7df0ff';
      ctx.shadowColor = '#7df0ff';
      ctx.shadowBlur = 9;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
    }
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = i < rg ? '#dffaff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  text(ctx, `${rg} / ${rt}`, X + W - 20, 348, { size: 16, color: '#dffaff', align: 'right', weight: 900 });

  // 7) stars earned preview
  text(ctx, 'STAR PACE', X + 20, 380, { size: 11, color: 'rgba(235,250,230,0.55)', weight: 900, spacing: 2 });
  let preview = 1;
  if (steps <= par) preview = 3;
  else if (steps <= par * 1.35) preview = 2;
  if (typeof G.starPreview === 'number') preview = G.starPreview;
  for (let i = 0; i < 3; i++) {
    const cx = X + 128 + i * 38;
    const cy = 372;
    const lit = i < preview;
    ctx.save();
    if (lit) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 12; }
    starPath(ctx, cx, cy, 14);
    ctx.fillStyle = lit ? '#ffe66d' : 'rgba(255,255,255,0.13)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = lit ? '#fff3b0' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
  const best = G.save && G.save.best && stage.id != null ? G.save.best[stage.id] : null;
  if (best) {
    text(ctx, `BEST ${fmtTime(typeof best === 'number' ? best : best.time)}`, X + W - 20, 380, {
      size: 12, color: 'rgba(235,250,230,0.65)', align: 'right', weight: 800,
    });
  }

  // 8) sentry alert meter
  const maxAlert = (G.sentries || []).reduce((m, s) => Math.max(m, s.alert || 0), 0);
  text(ctx, 'WARDEN ALERT', X + 20, 412, { size: 11, color: 'rgba(235,250,230,0.55)', weight: 900, spacing: 2 });
  const aX = X + 140, aW = W - 160;
  roundRectPath(ctx, aX, 400, aW, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  if (maxAlert > 0.01) {
    const ag = ctx.createLinearGradient(aX, 0, aX + aW, 0);
    ag.addColorStop(0, '#ffe66d');
    ag.addColorStop(1, '#ff5a50');
    roundRectPath(ctx, aX, 400, Math.max(10, aW * Math.min(1, maxAlert)), 12, 6);
    ctx.fillStyle = ag;
    ctx.fill();
  }
  if (!(G.sentries || []).length) {
    text(ctx, 'no wardens', aX + 4, 412, { size: 11, color: 'rgba(235,250,230,0.4)', weight: 600 });
  } else if (maxAlert > 0.66) {
    text(ctx, 'SEEN!', X + W - 20, 412, { size: 12, color: '#ff8a80', align: 'right', weight: 900 });
  }

  // 9) minimap
  drawMinimap(ctx, G, X + 20, 428, 200);

  // 10) objective line (right of minimap)
  const objX = X + 236;
  text(ctx, 'OBJECTIVE', objX, 448, { size: 11, color: accent, weight: 900, spacing: 2 });
  const objective = G.objective
    || (G.door && !G.door.open ? 'Find a key, open the gate, reach the portal.'
      : rt > rg ? 'Reach the glowing portal. Relics raise your score.'
        : 'Reach the glowing portal.');
  // manual wrap to 104px
  const words = objective.split(' ');
  let line = '';
  let oy = 472;
  ctx.save();
  ctx.font = '600 13px "Trebuchet MS", system-ui, sans-serif';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > 104 && line) {
      text(ctx, line, objX, oy, { size: 13, color: '#eaffdf', weight: 600 });
      line = w; oy += 18;
    } else line = test;
  }
  if (line) text(ctx, line, objX, oy, { size: 13, color: '#eaffdf', weight: 600 });
  ctx.restore();

  // explored %
  const totalCells = G.maze ? G.maze.w * G.maze.h : 1;
  const pct = Math.round(((G.explored ? G.explored.size : 0) / totalCells) * 100);
  text(ctx, `CHARTED ${pct}%`, objX, oy + 30, { size: 12, color: 'rgba(235,250,230,0.7)', weight: 800 });

  // 11) message toast
  if (G.message) {
    const age = G.messageAge != null ? G.messageAge : 0;
    const alpha = age > 2.4 ? Math.max(0, 1 - (age - 2.4) / 0.8) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    panel(ctx, X + 20, 640, W - 40, 34, 'rgba(46,74,50,0.95)', accent, 10);
    text(ctx, G.message, X + W / 2, 662, { size: 14, color: '#f4fbe9', align: 'center', weight: 800 });
    ctx.restore();
  }

  // 12) controls hint footer
  text(ctx, 'Arrows / WASD move · X ink marker · Esc pause', X + W / 2, 688, {
    size: 12, color: 'rgba(235,250,230,0.5)', align: 'center', weight: 600,
  });
}
