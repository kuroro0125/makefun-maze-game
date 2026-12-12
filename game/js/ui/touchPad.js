// MOSSLIGHT ATLAS — ui/touchPad.js
// Translucent on-screen D-pad for touch play (bottom-left, fixed geometry).

export const PAD = { cx: 110, cy: 600, r: 34, gap: 44 };

const DIRS = [
  { dx: 0, dy: -1, ox: 0, oy: -PAD.gap, glyph: '▲' },
  { dx: 0, dy: 1, ox: 0, oy: PAD.gap, glyph: '▼' },
  { dx: -1, dy: 0, ox: -PAD.gap, oy: 0, glyph: '◀' },
  { dx: 1, dy: 0, ox: PAD.gap, oy: 0, glyph: '▶' },
];

export function touchDirAt(mx, my) {
  for (const d of DIRS) {
    const cx = PAD.cx + d.ox;
    const cy = PAD.cy + d.oy;
    if (Math.hypot(mx - cx, my - cy) <= PAD.r + 6) return { dx: d.dx, dy: d.dy };
  }
  return null;
}

export function drawTouchPad(ctx, G) {
  if (!G || !G.touchMode) return;
  ctx.save();
  // backing disc
  ctx.beginPath();
  ctx.arc(PAD.cx, PAD.cy, PAD.gap + PAD.r + 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,18,14,0.38)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,240,180,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const d of DIRS) {
    const cx = PAD.cx + d.ox;
    const cy = PAD.cy + d.oy;
    const active = G.touchDir && G.touchDir.dx === d.dx && G.touchDir.dy === d.dy;
    const g = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, PAD.r);
    g.addColorStop(0, active ? 'rgba(170,240,150,0.85)' : 'rgba(70,110,82,0.62)');
    g.addColorStop(1, active ? 'rgba(70,140,80,0.8)' : 'rgba(24,44,33,0.62)');
    ctx.beginPath();
    ctx.arc(cx, cy, PAD.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = active ? '#d8ffb8' : 'rgba(200,245,190,0.55)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.stroke();
    ctx.fillStyle = active ? '#12351d' : '#eaffdf';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.glyph, cx, cy + 1);
  }
  ctx.restore();
}
