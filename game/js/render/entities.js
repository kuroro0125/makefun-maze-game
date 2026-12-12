// MOSSLIGHT ATLAS — render/entities.js
// Relics, keys, door, teleport pads, sentry wardens and the cartographer.

function cellXY(G, x, y) {
  const cam = G.cam || { ox: 24, oy: 84, cell: 32 };
  return { cx: cam.ox + (x + 0.5) * cam.cell, cy: cam.oy + (y + 0.5) * cam.cell, cell: cam.cell };
}

const KEY_COLOR_HEX = {
  amber: '#ffb02e', teal: '#2fd4c4', rose: '#ff7a9c', violet: '#b18cff',
};
export function keyColorHex(name) {
  return KEY_COLOR_HEX[name] || name || '#ffd94d';
}

function drawRelic(ctx, cx, cy, cell, kind, t, i) {
  const bob = Math.sin(t * 2.6 + i * 1.7) * cell * 0.07;
  // kind is a catalogue object {glyph, color, points} from content/relics.js
  const color = (kind && kind.color) || '#7df0ff';
  const glyph = (kind && kind.glyph) || '◆';
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  const s = cell * 0.24;
  const g = ctx.createLinearGradient(0, -s, 0, s);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, color);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.78, -s * 0.15);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.78, -s * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.78, -s * 0.15); ctx.lineTo(s * 0.78, -s * 0.15);
  ctx.moveTo(0, -s); ctx.lineTo(0, s);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();
  // catalogue glyph at the gem's heart, so kinds read at a glance
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(10,24,18,0.85)';
  ctx.font = `700 ${Math.max(10, cell * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 0, 1);
  // sparkle
  const tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 2.3);
  ctx.strokeStyle = `rgba(255,255,255,${0.35 + tw * 0.6})`;
  ctx.lineWidth = 1.6;
  const sx = s * 0.9, sy = -s * 0.9, r = 4 + tw * 4;
  ctx.beginPath();
  ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
  ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
  ctx.stroke();
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.34 - bob * 0.4, s * 0.8, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKey(ctx, cx, cy, cell, color, t, i) {
  const bob = Math.sin(t * 3 + i * 2.1) * cell * 0.06;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(-0.6 + Math.sin(t * 2 + i) * 0.12);
  ctx.shadowColor = color || '#ffd94d';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = color || '#ffd94d';
  ctx.fillStyle = color || '#ffd94d';
  ctx.lineWidth = Math.max(3, cell * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-cell * 0.16, 0, cell * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-cell * 0.02, 0);
  ctx.lineTo(cell * 0.3, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cell * 0.18, 0); ctx.lineTo(cell * 0.18, cell * 0.16);
  ctx.moveTo(cell * 0.3, 0); ctx.lineTo(cell * 0.3, cell * 0.2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(-cell * 0.22, -cell * 0.08, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawDoor(ctx, G, t) {
  const d = G.door;
  if (!d) return;
  const { cx, cy, cell } = cellXY(G, d.x, d.y);
  const w = cell * 0.86, h = cell * 0.92;
  ctx.save();
  ctx.translate(cx, cy);
  if (d.open) ctx.globalAlpha = 0.35;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, '#5a4632');
  g.addColorStop(1, '#382a1e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // bars
  ctx.strokeStyle = d.open ? 'rgba(220,220,220,0.5)' : '#d8dee6';
  ctx.lineWidth = Math.max(2.4, cell * 0.08);
  ctx.lineCap = 'round';
  const slide = d.open ? h * 0.55 : 0;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * w * 0.28, -h / 2 + 4 - slide * 0.4);
    ctx.lineTo(i * w * 0.28, h / 2 - 4 - slide);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 3, -h * 0.18 - slide * 0.6);
  ctx.lineTo(w / 2 - 3, -h * 0.18 - slide * 0.6);
  ctx.stroke();
  if (!d.open) {
    // lock plate + color pips for required keys
    ctx.fillStyle = '#2a2118';
    ctx.beginPath(); ctx.roundRect(-cell * 0.2, -cell * 0.14, cell * 0.4, cell * 0.3, 5); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(0, -cell * 0.03, cell * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.6, -cell * 0.03, 3.2, cell * 0.11);
    const pips = d.colors || (G.keyCells || []).map((k) => k.color);
    pips.slice(0, 4).forEach((c, i) => {
      const px = (i - (Math.min(pips.length, 4) - 1) / 2) * cell * 0.2;
      ctx.beginPath();
      ctx.arc(px, -h / 2 - cell * 0.14 + Math.sin(t * 3 + i) * 1.5, cell * 0.075, 0, Math.PI * 2);
      ctx.fillStyle = keyColorHex(c);
      ctx.shadowColor = keyColorHex(c);
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }
  ctx.restore();
}

function drawTeleport(ctx, G, t) {
  const pairs = G.teleports || [];
  const hues = ['#b48cff', '#59f2ff', '#ff9ecb', '#9fe870'];
  pairs.forEach((pair, pi) => {
    const color = hues[pi % hues.length];
    (pair || []).forEach((p, si) => {
      if (!p) return;
      const { cx, cy, cell } = cellXY(G, p.x, p.y);
      ctx.save();
      ctx.translate(cx, cy);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.55);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.4 + 0.2 * Math.sin(t * 4 + pi);
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, cell * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const r = cell * (0.16 + i * 0.11);
        const a0 = t * (2.2 - i * 0.5) * (si ? -1 : 1) + i * 2.1;
        ctx.arc(0, 0, r, a0, a0 + Math.PI * 1.35);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6 - i * 0.5;
        ctx.lineCap = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  });
}

function drawSentry(ctx, G, s, t, i) {
  const { cx, cy, cell } = cellXY(G, s.x, s.y);
  const alert = Math.max(0, Math.min(1, s.alert || 0));
  const ang = typeof s.dirAngle === 'number' ? s.dirAngle : 0;
  ctx.save();
  // vision cone (always faint, brightens with alert)
  const range = cell * 5; // drawn cone matches actual sight range
  const spread = 0.72;
  const cg = ctx.createRadialGradient(cx, cy, cell * 0.2, cx, cy, range);
  const coneColor = alert > 0.66 ? '255,90,80' : alert > 0.25 ? '255,190,90' : '255,235,170';
  cg.addColorStop(0, `rgba(${coneColor},${0.16 + alert * 0.3})`);
  cg.addColorStop(1, `rgba(${coneColor},0)`);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, range, ang - spread, ang + spread);
  ctx.closePath();
  ctx.fill();

  const bob = Math.sin(t * 2.2 + i * 2.4) * cell * 0.035;
  ctx.translate(cx, cy + bob);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.36 - bob, cell * 0.28, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // hooded cloak body
  const body = ctx.createLinearGradient(0, -cell * 0.42, 0, cell * 0.4);
  body.addColorStop(0, alert > 0.66 ? '#5c2e3a' : '#3c3a58');
  body.addColorStop(1, '#1d1c30');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.46);
  ctx.quadraticCurveTo(cell * 0.34, -cell * 0.2, cell * 0.3, cell * 0.38);
  ctx.quadraticCurveTo(0, cell * 0.3, -cell * 0.3, cell * 0.38);
  ctx.quadraticCurveTo(-cell * 0.34, -cell * 0.2, 0, -cell * 0.46);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,190,255,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // hood opening + glowing eye toward facing
  ctx.fillStyle = '#0b0b18';
  ctx.beginPath();
  ctx.ellipse(0, -cell * 0.2, cell * 0.19, cell * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  const ex = Math.cos(ang) * cell * 0.07;
  const ey = -cell * 0.2 + Math.sin(ang) * cell * 0.05;
  const eyeColor = alert > 0.66 ? '#ff5a50' : alert > 0.25 ? '#ffb84d' : '#ffe9a8';
  ctx.fillStyle = eyeColor;
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 10 + alert * 12;
  ctx.beginPath(); ctx.arc(ex, ey, cell * (0.055 + alert * 0.03), 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // alert mark
  if (alert > 0.55) {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = `900 ${Math.round(cell * 0.42)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, -cell * 0.68 + Math.sin(t * 8) * 2);
  } else if (alert > 0.2) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = `900 ${Math.round(cell * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, -cell * 0.64);
  }
  ctx.restore();
}

function drawPlayer(ctx, G, t) {
  const p = G.player;
  if (!p) return;
  const { cx, cy, cell } = cellXY(G, p.x, p.y);
  const pal = (G.theme && G.theme.palette) || {};
  const moving = !!p.moving;
  const bob = moving ? Math.abs(Math.sin(t * 11)) * cell * 0.07 : Math.sin(t * 2.4) * cell * 0.02;
  const face = p.facing || { dx: 1, dy: 0 };
  const fx = typeof face === 'object' ? (face.dx || 0) : 1;
  const fy = typeof face === 'object' ? (face.dy || 0) : 0;

  ctx.save();
  // lantern glow
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.7);
  glow.addColorStop(0, 'rgba(255,232,160,0.5)');
  glow.addColorStop(0.5, 'rgba(255,232,160,0.14)');
  glow.addColorStop(1, 'rgba(255,232,160,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 1.7, 0, Math.PI * 2); ctx.fill();

  ctx.translate(cx, cy - bob);
  // shadow (stays grounded-ish)
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.38 + bob * 0.5, cell * 0.27, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak
  const cloak = ctx.createLinearGradient(0, -cell * 0.3, 0, cell * 0.42);
  cloak.addColorStop(0, '#3f8f5f');
  cloak.addColorStop(1, '#1e4d33');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.34);
  ctx.quadraticCurveTo(cell * 0.34, -cell * 0.05, cell * 0.3, cell * 0.4);
  ctx.quadraticCurveTo(0, cell * 0.3, -cell * 0.3, cell * 0.4);
  ctx.quadraticCurveTo(-cell * 0.34, -cell * 0.05, 0, -cell * 0.34);
  ctx.fill();
  ctx.strokeStyle = pal.accent || '#b6ff9a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // satchel / map scroll on back
  ctx.fillStyle = '#e8d9b0';
  ctx.beginPath();
  ctx.roundRect(-cell * 0.3, -cell * 0.02, cell * 0.2, cell * 0.3, 4);
  ctx.fill();
  ctx.strokeStyle = '#a8895a';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // head + wide cartographer hat
  ctx.fillStyle = '#f6cfa5';
  ctx.beginPath(); ctx.arc(fx * cell * 0.05, -cell * 0.3 + fy * cell * 0.03, cell * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c5f43';
  ctx.beginPath();
  ctx.ellipse(0, -cell * 0.42, cell * 0.34, cell * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-cell * 0.18, -cell * 0.42);
  ctx.quadraticCurveTo(0, -cell * 0.72, cell * 0.18, -cell * 0.42);
  ctx.closePath();
  ctx.fillStyle = '#35704f';
  ctx.fill();
  ctx.strokeStyle = pal.glow || '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-cell * 0.18, -cell * 0.44);
  ctx.quadraticCurveTo(0, -cell * 0.36, cell * 0.18, -cell * 0.44);
  ctx.stroke();
  // eyes toward facing
  ctx.fillStyle = '#243020';
  ctx.beginPath();
  ctx.arc(fx * cell * 0.09 - cell * 0.06, -cell * 0.29 + fy * cell * 0.04, 2, 0, Math.PI * 2);
  ctx.arc(fx * cell * 0.09 + cell * 0.06, -cell * 0.29 + fy * cell * 0.04, 2, 0, Math.PI * 2);
  ctx.fill();
  // lantern in hand (front side)
  const lx = (fx !== 0 ? fx : 1) * cell * 0.34;
  const ly = cell * 0.08 + Math.sin(t * 3.4) * 2;
  ctx.strokeStyle = '#8a6b3f';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx * 0.55, -cell * 0.05); ctx.lineTo(lx, ly - cell * 0.14); ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath(); ctx.roundRect(lx - cell * 0.1, ly - cell * 0.13, cell * 0.2, cell * 0.26, 4); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ffdf8a';
  ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(lx, ly, cell * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // facing tick
  if (fx || fy) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    const tx = fx * cell * 0.46, ty = fy * cell * 0.46;
    ctx.arc(tx, ty, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawEntities(ctx, G, t = 0) {
  // In fog, only charted cells reveal their contents — no glowing through.
  const fogOn = G.stage && G.stage.fog;
  const visible = (x, y) => !fogOn || !G.explored
    || G.explored.has(y * G.maze.w + x)
    || Math.hypot(x - G.player.x, y - G.player.y) < 3.4;
  drawTeleport(ctx, G, t);
  if (!G.door || visible(G.door.x, G.door.y)) drawDoor(ctx, G, t);
  (G.relics || []).forEach((r, i) => {
    if (r.taken || !visible(r.x, r.y)) return;
    const { cx, cy, cell } = cellXY(G, r.x, r.y);
    drawRelic(ctx, cx, cy, cell, r.kind, t, i);
  });
  (G.keyCells || []).forEach((k, i) => {
    if (k.taken || !visible(k.x, k.y)) return;
    const { cx, cy, cell } = cellXY(G, k.x, k.y);
    drawKey(ctx, cx, cy, cell, keyColorHex(k.color), t, i);
  });
  (G.sentries || []).forEach((s, i) => {
    if (visible(Math.round(s.x), Math.round(s.y))) drawSentry(ctx, G, s, t, i);
  });
  drawPlayer(ctx, G, t);

  // caught flash vignette over maze area
  if (G.caughtFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, G.caughtFlash);
    const g = ctx.createRadialGradient(452, 390, 180, 452, 390, 620);
    g.addColorStop(0, 'rgba(255,60,50,0)');
    g.addColorStop(1, 'rgba(255,40,40,0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(24, 84, 856, 612);
    ctx.restore();
  }
}
