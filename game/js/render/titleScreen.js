// MOSSLIGHT ATLAS — render/titleScreen.js
// Title overlay drawn over the coordinator's live demo maze (G.demo).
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

export function drawTitle(ctx, G, t = 0, buttons = []) {
  const pal = (G.theme && G.theme.palette) || {};
  const accent = pal.accent || '#9fe870';
  // soft dark wash so the demo maze glows through
  const wash = ctx.createRadialGradient(640, 340, 120, 640, 360, 760);
  wash.addColorStop(0, 'rgba(8,18,12,0.42)');
  wash.addColorStop(1, 'rgba(5,12,9,0.78)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1280, 720);

  // drifting fireflies (deterministic-ish by t)
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const fx = ((i * 173 + t * (12 + (i % 5) * 4)) % 1320) - 20;
    const fy = 90 + ((i * 97) % 520) + Math.sin(t * 1.4 + i * 1.9) * 16;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i * 2.7));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = pal.glow || '#d8ffb8';
    ctx.shadowColor = pal.glow || '#d8ffb8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(fx, fy, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  panel(ctx, 330, 74, 620, 552, 'rgba(10,22,15,0.88)', 'rgba(170,230,160,0.5)', 24);

  // compass emblem
  ctx.save();
  ctx.translate(640, 150);
  ctx.rotate(t * 0.3);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = accent;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(7, 0); ctx.lineTo(-7, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  text(ctx, 'MOSSLIGHT', 640, 248, { size: 64, color: '#f4fbe9', align: 'center', weight: 900, spacing: 4 });
  text(ctx, 'A T L A S', 640, 296, { size: 40, color: accent, align: 'center', weight: 900, spacing: 10 });
  text(ctx, 'Chart sixteen living mazes. Dodge the wardens. Bring back the relics.', 640, 330, {
    size: 15, color: 'rgba(240,250,235,0.82)', align: 'center', weight: 600,
  });

  // save summary chips
  const save = G.save || {};
  const totalStars = save.stars
    ? Object.values(save.stars).reduce((a, b) => a + (b || 0), 0)
    : (save.totalStars || 0);
  const totalRelics = save.totalRelics || 0;
  const chipY = 352;
  ctx.save();
  starPath(ctx, 512, chipY, 11);
  ctx.fillStyle = '#ffe66d';
  ctx.shadowColor = '#ffe66d';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.restore();
  text(ctx, `${totalStars} / 48 stars`, 532, chipY + 5, { size: 15, color: '#fff3b0', weight: 800 });
  ctx.save();
  ctx.translate(664, chipY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#7df0ff';
  ctx.shadowColor = '#7df0ff';
  ctx.shadowBlur = 8;
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();
  text(ctx, `${totalRelics} relics`, 682, chipY + 5, { size: 15, color: '#dffaff', weight: 800 });
  if (save.streak || save.dailyStreak) {
    text(ctx, `${save.streak || save.dailyStreak}-day charting streak`, 640, chipY + 30, {
      size: 13, color: '#ffb84d', align: 'center', weight: 800,
    });
  }

  for (const b of buttons || []) drawButton(ctx, b, t, accent);

  text(ctx, 'Arrows / WASD to move · Enter to select · Touch D-pad supported', 640, 600, {
    size: 13, color: 'rgba(240,250,235,0.55)', align: 'center', weight: 600,
  });
  text(ctx, 'A cartographer’s maze adventure — every run charts the atlas a little further.', 640, 684, {
    size: 13, color: 'rgba(240,250,235,0.45)', align: 'center', weight: 600,
  });
}
