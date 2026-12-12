// MOSSLIGHT ATLAS — render/text.js
// Shared canvas text + panel primitives. Procedural only, no assets.

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill, stroke, radius = 14) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill || 'rgba(16,24,20,0.92)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // inner top sheen
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.09)');
  g.addColorStop(0.35, 'rgba(255,255,255,0)');
  roundRectPath(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, radius - 1));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

export function text(ctx, str, x, y, opts = {}) {
  const {
    size = 16,
    color = '#eef6e8',
    align = 'left',
    weight = 600,
    font = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
    baseline = 'alphabetic',
    alpha = 1,
    spacing = 0,
  } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = color;
  if (spacing && 'letterSpacing' in ctx) {
    try { ctx.letterSpacing = `${spacing}px`; } catch (e) { /* older canvas */ }
  }
  ctx.fillText(String(str), x, y);
  ctx.restore();
}

export function wrapText(ctx, str, x, y, maxW, lineH, opts = {}) {
  const words = String(str).split(/\s+/);
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    ctx.save();
    ctx.font = `${opts.weight || 600} ${opts.size || 15}px "Trebuchet MS", system-ui, sans-serif`;
    const width = ctx.measureText(test).width;
    ctx.restore();
    if (width > maxW && line) {
      text(ctx, line, x, cy, opts);
      line = w;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) text(ctx, line, x, cy, opts);
  return cy + lineH;
}
