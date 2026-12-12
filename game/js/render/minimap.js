// MOSSLIGHT ATLAS — render/minimap.js
// Explored-only atlas minimap: walls, player, goal and loot markers.
import { panel, text } from './text.js';

export function drawMinimap(ctx, G, x, y, size) {
  const maze = G.maze || { cells: [], w: 1, h: 1 };
  const pal = (G.theme && G.theme.palette) || {};
  panel(ctx, x, y, size, size + 30, 'rgba(10,18,15,0.94)', 'rgba(170,230,160,0.35)', 12);
  text(ctx, 'ATLAS MAP', x + 12, y + 21, { size: 12, color: pal.accent || '#9fe870', weight: 900, spacing: 2 });
  const explored = G.explored || new Set();
  text(ctx, `${explored.size}/${maze.w * maze.h}`, x + size - 12, y + 21, {
    size: 11, color: 'rgba(230,245,225,0.65)', align: 'right', weight: 700,
  });

  const inner = size - 20;
  const cell = Math.min(inner / maze.w, inner / maze.h);
  const ox = x + (size - cell * maze.w) / 2;
  const oy = y + 30 + (inner - cell * maze.h) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 8, y + 28, size - 16, size - 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  ctx.fillRect(ox, oy, cell * maze.w, cell * maze.h);

  for (let cy = 0; cy < maze.h; cy++) {
    for (let cx = 0; cx < maze.w; cx++) {
      const idx = cy * maze.w + cx;
      if (!explored.has(idx)) continue;
      const px = ox + cx * cell;
      const py = oy + cy * cell;
      ctx.fillStyle = (cx + cy) % 2 ? 'rgba(210,240,200,0.16)' : 'rgba(210,240,200,0.10)';
      ctx.fillRect(px, py, cell, cell);
      const bits = maze.cells[idx] || 0;
      ctx.strokeStyle = pal.wallTop || '#cfe8c0';
      ctx.lineWidth = Math.max(1, cell * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (bits & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (bits & 2) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (bits & 4) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (bits & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      ctx.stroke();
    }
  }

  const dot = (cx, cy, color, r) => {
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  const seen = (p) => p && explored.has(p.y * maze.w + p.x);
  const compassLv = (G.save && G.save.upgrades && G.save.upgrades.compass) || 0;
  const keyHex = { amber: '#ffb02e', teal: '#2fd4c4', rose: '#ff7a9c', violet: '#b18cff' };
  // Compass Lv2 reveals keys and wardens on the atlas, charted or not.
  for (const k of G.keyCells || []) if (!k.taken && (seen(k) || compassLv >= 2)) dot(k.x, k.y, keyHex[k.color] || '#ffd94d', Math.max(2.4, cell * 0.24));
  for (const r of G.relics || []) if (!r.taken && seen(r)) dot(r.x, r.y, (r.kind && r.kind.color) || '#7df0ff', Math.max(2.2, cell * 0.22));
  if (compassLv >= 2) {
    for (const s of G.sentries || []) dot(Math.round(s.x), Math.round(s.y), '#ff5a4e', Math.max(2.6, cell * 0.26));
  }
  // Ink markers belong on the atlas most of all.
  for (const mi of G.markers || []) {
    dot(mi % maze.w, Math.floor(mi / maze.w), '#ff5a4e', Math.max(2.2, cell * 0.22));
  }
  const compass = compassLv > 0;
  if (G.goal && (seen(G.goal) || compass)) {
    const gx = ox + (G.goal.x + 0.5) * cell;
    const gy = oy + (G.goal.y + 0.5) * cell;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(Math.PI / 4);
    const s = Math.max(4, cell * 0.34);
    ctx.fillStyle = '#ffe66d';
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 8;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  if (G.player) {
    const px = ox + (G.player.cellX + 0.5) * cell;
    const py = oy + (G.player.cellY + 0.5) * cell;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3.4, cell * 0.3), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = pal.glow || '#b6ff9a';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#2c6b3c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}
