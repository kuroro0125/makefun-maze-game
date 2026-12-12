// MOSSLIGHT ATLAS — render/mapScreen.js
// Stage-select atlas: winding path of 16 nodes, detail panel, upgrade shop.
import { panel, text, roundRectPath } from './text.js';
import { drawButton } from '../ui/buttons.js';

const BIOME_COLORS = ['#9fe870', '#59f2ff', '#ffb84d', '#c3a6ff', '#ff9ecb', '#ffe66d'];

export function stageNodePos(i) {
  // Serpentine path across the left/center of the screen.
  const col = i % 4;
  const row = Math.floor(i / 4);
  const dirCol = row % 2 ? 3 - col : col;
  return {
    x: 150 + dirCol * 178 + Math.sin(i * 1.7) * 14,
    y: 168 + row * 104 + Math.cos(i * 2.3) * 10,
  };
}

let lastUpgradeRects = [];
export function upgradeRects() {
  return lastUpgradeRects;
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

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawStageMap(ctx, G, t = 0, buttons = []) {
  const pal = (G.theme && G.theme.palette) || {};
  const accent = pal.accent || '#9fe870';
  const stages = G.stages || [];
  const save = G.save || {};
  const unlocked = save.unlocked != null ? save.unlocked : 1;
  const selected = G.selectedStage != null ? G.selectedStage : Math.min(unlocked - 1, 15);

  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#12241a');
  bg.addColorStop(0.6, '#0d1a13');
  bg.addColorStop(1, '#08120c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  // parchment grid dots
  ctx.fillStyle = 'rgba(220,255,205,0.05)';
  for (let gx = 40; gx < 1280; gx += 44) {
    for (let gy = 40; gy < 720; gy += 44) {
      ctx.beginPath(); ctx.arc(gx, gy, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // header
  text(ctx, 'THE ATLAS', 48, 62, { size: 36, color: '#f4fbe9', weight: 900, spacing: 3 });
  text(ctx, 'Choose a maze to chart', 50, 88, { size: 15, color: 'rgba(240,250,235,0.65)', weight: 600 });
  const totalStars = save.stars
    ? Object.values(save.stars).reduce((a, b) => a + (b || 0), 0)
    : (save.totalStars || 0);
  const rank = G.rank || (totalStars >= 40 ? 'Grand Cartographer'
    : totalStars >= 28 ? 'Master Surveyor'
      : totalStars >= 16 ? 'Trailblazer'
        : totalStars >= 6 ? 'Pathfinder' : 'Apprentice');
  ctx.save();
  starPath(ctx, 880, 52, 13);
  ctx.fillStyle = '#ffe66d'; ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 10; ctx.fill();
  ctx.restore();
  text(ctx, `${totalStars} / 48`, 902, 59, { size: 20, color: '#fff3b0', weight: 900 });
  ctx.save();
  ctx.translate(1010, 52); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#7df0ff'; ctx.shadowColor = '#7df0ff'; ctx.shadowBlur = 10;
  ctx.fillRect(-8, -8, 16, 16);
  ctx.restore();
  text(ctx, `${save.totalRelics || 0} relics`, 1030, 59, { size: 18, color: '#dffaff', weight: 800 });
  text(ctx, rank, 1232, 59, { size: 17, color: accent, align: 'right', weight: 900 });

  // winding path
  ctx.save();
  ctx.strokeStyle = 'rgba(220,255,205,0.28)';
  ctx.lineWidth = 5;
  ctx.setLineDash([2, 14]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const p = stageNodePos(i);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else {
      const prev = stageNodePos(i - 1);
      ctx.quadraticCurveTo((prev.x + p.x) / 2, (prev.y + p.y) / 2 - 26, p.x, p.y);
    }
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // nodes
  for (let i = 0; i < 16; i++) {
    const p = stageNodePos(i);
    const st = stages[i] || {};
    const isUnlocked = i < unlocked;
    const isSelected = i === selected;
    const color = st.color || BIOME_COLORS[Math.floor(i / 4) % BIOME_COLORS.length];
    const r = isSelected ? 34 + Math.sin(t * 4) * 2.5 : 29;
    ctx.save();
    ctx.shadowColor = isUnlocked ? color : 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = isSelected ? 22 : 10;
    const g = ctx.createRadialGradient(p.x - 10, p.y - 12, 4, p.x, p.y, r);
    if (isUnlocked) {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, color);
      g.addColorStop(1, '#1d3a28');
    } else {
      g.addColorStop(0, '#4a554e');
      g.addColorStop(1, '#232b26');
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = isSelected ? 3.4 : 1.8;
    ctx.stroke();
    if (isUnlocked) {
      text(ctx, String(i + 1), p.x, p.y + 2, {
        size: 24, color: '#12241a', align: 'center', weight: 900, baseline: 'middle',
      });
    } else {
      // lock icon
      ctx.strokeStyle = 'rgba(240,250,235,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 4, 8, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(240,250,235,0.8)';
      ctx.beginPath(); ctx.roundRect(p.x - 11, p.y - 4, 22, 17, 4); ctx.fill();
      ctx.fillStyle = '#2a332c';
      ctx.beginPath(); ctx.arc(p.x, p.y + 4, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // stars under cleared node
    const stars = save.stars ? (save.stars[st.id != null ? st.id : i] || save.stars[i] || 0) : 0;
    if (stars > 0) {
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        ctx.save();
        starPath(ctx, p.x - 22 + sIdx * 22, p.y + r + 14, 9);
        ctx.fillStyle = sIdx < stars ? '#ffe66d' : 'rgba(255,255,255,0.16)';
        if (sIdx < stars) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 7; }
        ctx.fill();
        ctx.restore();
      }
    } else if (st.name && isUnlocked) {
      text(ctx, st.name, p.x, p.y + r + 20, {
        size: 12, color: 'rgba(240,250,235,0.7)', align: 'center', weight: 700,
      });
    }
  }

  // selected stage detail panel (right)
  const st = stages[selected] || {};
  const PX = 838, PW = 394;
  panel(ctx, PX, 108, PW, 392, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.45)', 18);
  text(ctx, st.biome || 'MOSSLIGHT', PX + 24, 142, { size: 12, color: accent, weight: 900, spacing: 2.4 });
  text(ctx, st.name || `Stage ${selected + 1}`, PX + 24, 178, { size: 30, color: '#f4fbe9', weight: 900 });
  const rows = [
    ['Maze size', st.w && st.h ? `${st.w} × ${st.h}` : '—'],
    ['Generator', st.generator || st.gen || '—'],
    ['Par steps', st.par != null ? String(st.par) : '—'],
    ['Relics', st.relics != null ? String(st.relics) : '—'],
    ['Wardens', st.sentries != null ? String(st.sentries) : '—'],
    ['Fog', st.fog ? 'Yes — lantern light' : 'Clear'],
    ['Keys & gate', st.keys ? `${st.keys} key${st.keys > 1 ? 's' : ''}` : 'None'],
    ['Teleport pads', st.teleports ? `${st.teleports} pair${st.teleports > 1 ? 's' : ''}` : 'None'],
  ];
  let ry = 216;
  for (const [label, value] of rows) {
    text(ctx, label, PX + 24, ry, { size: 14, color: 'rgba(240,250,235,0.6)', weight: 700 });
    text(ctx, value, PX + PW - 24, ry, { size: 14, color: '#eaffdf', align: 'right', weight: 800 });
    ry += 27;
  }
  const best = save.best ? (save.best[st.id != null ? st.id : selected] || save.best[selected]) : null;
  text(ctx, best ? `Best time ${fmtTime(typeof best === 'number' ? best : best.time)}` : 'Not charted yet — be the first ink on this page.',
    PX + 24, ry + 8, { size: 14, color: best ? '#ffe66d' : 'rgba(240,250,235,0.55)', weight: 800 });
  if (selected >= unlocked) {
    text(ctx, 'Clear the previous maze to unlock.', PX + 24, ry + 36, {
      size: 13, color: '#ffb0a5', weight: 700,
    });
  }

  for (const b of buttons || []) drawButton(ctx, b, t, accent);

  // upgrade shop strip (bottom)
  const upgrades = G.upgradesList || [];
  panel(ctx, 48, 574, 1184, 118, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.35)', 16);
  text(ctx, 'CARTOGRAPHER’S KIT — upgrades (spend relics)', 72, 604, {
    size: 13, color: accent, weight: 900, spacing: 1.6,
  });
  lastUpgradeRects = [];
  const slotW = upgrades.length ? Math.min(272, (1184 - 48) / upgrades.length) : 272;
  upgrades.forEach((u, i) => {
    const x = 72 + i * slotW;
    const y = 616;
    const w = slotW - 14;
    const h = 60;
    lastUpgradeRects.push({ id: u.id, x, y, w, h, index: i });
    const level = (save.upgrades && save.upgrades[u.id]) || u.level || 0;
    const max = u.max || 3;
    const cost = u.cost != null ? Math.round(u.cost * (1 + level * 0.8)) : (level + 1) * 3;
    const maxed = level >= max;
    const afford = !maxed && (save.totalRelics || 0) >= cost;
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = afford ? 'rgba(52,92,62,0.9)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = afford ? accent : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, u.name || u.id, x + 12, y + 24, { size: 15, color: '#f4fbe9', weight: 900 });
    // level pips
    for (let pIdx = 0; pIdx < max; pIdx++) {
      ctx.beginPath();
      ctx.arc(x + 16 + pIdx * 18, y + 44, 6, 0, Math.PI * 2);
      ctx.fillStyle = pIdx < level ? accent : 'rgba(255,255,255,0.15)';
      ctx.fill();
    }
    text(ctx, maxed ? 'MAX' : `${cost} ◆`, x + w - 12, y + 24, {
      size: 14, color: maxed ? accent : afford ? '#7df0ff' : 'rgba(240,250,235,0.4)',
      align: 'right', weight: 900,
    });
    if (u.desc) {
      text(ctx, u.desc, x + 12 + max * 18 + 8, y + 48, {
        size: 11, color: 'rgba(240,250,235,0.6)', weight: 600,
      });
    }
  });
  if (!upgrades.length) {
    text(ctx, 'Kit upgrades unlock as you collect relics.', 72, 648, {
      size: 14, color: 'rgba(240,250,235,0.55)', weight: 600,
    });
  }
}
