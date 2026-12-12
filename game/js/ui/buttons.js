// MOSSLIGHT ATLAS — ui/buttons.js
// Menu button factory, rendering and hit-testing.
import { roundRectPath, text } from '../render/text.js';

export function makeButton(id, label, x, y, w, h) {
  return { id, label, x, y, w, h, hover: false, disabled: false };
}

export function drawButton(ctx, b, t = 0, accent = '#9fe870') {
  const hover = !!b.hover && !b.disabled;
  const pulse = hover ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
  ctx.save();
  ctx.shadowColor = hover ? accent : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = hover ? 16 + pulse * 8 : 8;
  ctx.shadowOffsetY = hover ? 2 : 4;
  const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (b.disabled) {
    g.addColorStop(0, 'rgba(52,60,56,0.9)');
    g.addColorStop(1, 'rgba(34,40,38,0.9)');
  } else if (hover) {
    g.addColorStop(0, '#3d6b4a');
    g.addColorStop(1, '#24452f');
  } else {
    g.addColorStop(0, 'rgba(38,58,46,0.96)');
    g.addColorStop(1, 'rgba(20,34,27,0.96)');
  }
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = b.disabled ? 'rgba(255,255,255,0.14)' : (hover ? accent : 'rgba(180,230,170,0.45)');
  ctx.lineWidth = hover ? 2.2 : 1.4;
  ctx.stroke();
  // left accent pip
  if (!b.disabled) {
    ctx.beginPath();
    ctx.arc(b.x + 18, b.y + b.h / 2, hover ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }
  text(ctx, b.label, b.x + b.w / 2 + 8, b.y + b.h / 2 + 1, {
    size: Math.min(19, Math.max(14, b.h * 0.38)),
    color: b.disabled ? 'rgba(230,240,230,0.4)' : '#f2fbe9',
    align: 'center', weight: 800, baseline: 'middle', spacing: 0.4,
  });
  ctx.restore();
}

export function hitButton(buttons, mx, my) {
  if (!buttons) return null;
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (b.disabled) continue;
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return b;
  }
  return null;
}
