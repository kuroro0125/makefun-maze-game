// MOSSLIGHT ATLAS — render/mazeView.js
// Maze floor, walls, biome props, fog of war, start and exit portal.
// Wall bits: N=1 E=2 S=4 W=8 (bit set = wall present).

export const VIEW = { x: 24, y: 84, w: 856, h: 612 }; // x 24..880, y 84..696

export function computeCam(w, h) {
  const cell = Math.floor(Math.min(VIEW.w / Math.max(1, w), VIEW.h / Math.max(1, h)));
  const c = Math.max(10, cell);
  return {
    ox: Math.round(VIEW.x + (VIEW.w - c * w) / 2),
    oy: Math.round(VIEW.y + (VIEW.h - c * h) / 2),
    cell: c,
  };
}

function hash(x, y, seed = 0) {
  let n = (x * 374761393 + y * 668265263 + seed * 974634211) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function drawProp(ctx, kind, cx, cy, cell, pal, x, y, t) {
  const r = hash(x, y, 7);
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'flower' || kind === 'moss' || kind === 'garden') {
    const cols = [pal.accent || '#ffb7d5', '#ffe66d', '#c3a6ff', pal.glow || '#b6ff9a'];
    for (let i = 0; i < 3; i++) {
      const a = hash(x, y, 20 + i) * Math.PI * 2;
      const d = cell * (0.12 + hash(x, y, 30 + i) * 0.2);
      const fx = Math.cos(a) * d;
      const fy = Math.sin(a) * d;
      ctx.fillStyle = 'rgba(90,180,100,0.55)';
      ctx.beginPath(); ctx.ellipse(fx, fy + 3, 4, 2, a, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = cols[(x + y + i) % cols.length];
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + r;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(pa) * 3.2, fy + Math.sin(pa) * 3.2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'rubble' || kind === 'ruin' || kind === 'stone') {
    for (let i = 0; i < 3; i++) {
      const ox = (hash(x, y, 40 + i) - 0.5) * cell * 0.5;
      const oy = (hash(x, y, 50 + i) - 0.5) * cell * 0.45;
      const s = cell * (0.1 + hash(x, y, 60 + i) * 0.13);
      ctx.fillStyle = i ? 'rgba(200,190,170,0.5)' : (pal.prop || 'rgba(220,205,180,0.65)');
      ctx.beginPath();
      ctx.moveTo(ox - s, oy + s * 0.7);
      ctx.lineTo(ox, oy - s);
      ctx.lineTo(ox + s, oy + s * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.stroke();
    }
  } else if (kind === 'circuit' || kind === 'tech' || kind === 'neon') {
    ctx.strokeStyle = pal.accent || '#59f2ff';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-cell * 0.32, 0);
    ctx.lineTo(-cell * 0.1, 0);
    ctx.lineTo(-cell * 0.1, cell * 0.22);
    ctx.lineTo(cell * 0.28, cell * 0.22);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const pulse = 0.6 + 0.4 * Math.sin(t * 3 + (x + y));
    ctx.fillStyle = pal.glow || '#aefcff';
    ctx.shadowColor = pal.accent || '#59f2ff';
    ctx.shadowBlur = 8 * pulse;
    ctx.beginPath(); ctx.arc(-cell * 0.1, 0, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cell * 0.28, cell * 0.22, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  } else if (kind === 'crystal' || kind === 'ice' || kind === 'cave') {
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * cell * 0.16;
      const hh = cell * (0.34 - Math.abs(i - 1) * 0.1);
      const wdt = cell * 0.11;
      const g = ctx.createLinearGradient(ox, -hh, ox, hh * 0.4);
      g.addColorStop(0, pal.glow || '#c8f6ff');
      g.addColorStop(1, pal.accent || '#6fc7ff');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(ox, -hh);
      ctx.lineTo(ox + wdt, hh * 0.35);
      ctx.lineTo(ox - wdt, hh * 0.35);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    // generic moss tuft / sparkle
    ctx.fillStyle = pal.prop || 'rgba(150,220,140,0.5)';
    for (let i = 0; i < 4; i++) {
      const a = hash(x, y, 70 + i) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * cell * 0.18, Math.sin(a) * cell * 0.16, 5, 2.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawMaze(ctx, G, t = 0) {
  const maze = G.maze;
  if (!maze) return;
  const pal = (G.theme && G.theme.palette) || {};
  const cam = G.cam || computeCam(maze.w, maze.h);
  const { ox, oy, cell } = cam;
  const mw = cell * maze.w;
  const mh = cell * maze.h;

  // backdrop + frame shadow
  ctx.save();
  const bg = ctx.createRadialGradient(ox + mw / 2, oy + mh / 2, 60, ox + mw / 2, oy + mh / 2, Math.max(mw, mh) * 0.75);
  bg.addColorStop(0, pal.floorB || '#22392a');
  bg.addColorStop(1, pal.bg || '#0d1712');
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(ox - 10, oy - 10, mw + 20, mh + 20, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = pal.wallEdge || 'rgba(190,240,180,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(ox, oy, mw, mh, 10);
  ctx.clip();

  // floor checker + deterministic texture dots
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      ctx.fillStyle = (x + y) % 2 ? (pal.floorA || '#2b4a34') : (pal.floorB || '#24402d');
      ctx.fillRect(px, py, cell + 1, cell + 1);
      for (let i = 0; i < 3; i++) {
        const dx = px + 4 + hash(x, y, i) * (cell - 8);
        const dy = py + 4 + hash(x, y, i + 9) * (cell - 8);
        ctx.fillStyle = i ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.14)';
        ctx.beginPath();
        ctx.arc(dx, dy, 1 + hash(x, y, i + 18) * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // props on a deterministic subset (skip start/goal)
  const kind = (G.theme && G.theme.propKind) || 'moss';
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      if (hash(x, y, 99) > 0.16) continue;
      if (G.start && x === G.start.x && y === G.start.y) continue;
      if (G.goal && x === G.goal.x && y === G.goal.y) continue;
      drawProp(ctx, kind, ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, cell, pal, x, y, t);
    }
  }

  // start marker: carved compass rose
  if (G.start) {
    const cx = ox + (G.start.x + 0.5) * cell;
    const cy = oy + (G.start.y + 0.5) * cell;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.25);
    ctx.strokeStyle = 'rgba(240,255,225,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, cell * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(240,255,225,0.55)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -cell * 0.34);
      ctx.lineTo(cell * 0.08, 0);
      ctx.lineTo(-cell * 0.08, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // exit portal: glowing ring + flag (under entities, over floor)
  if (G.goal) {
    const cx = ox + (G.goal.x + 0.5) * cell;
    const cy = oy + (G.goal.y + 0.5) * cell;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.85);
    glow.addColorStop(0, pal.glow || 'rgba(255,230,120,0.75)');
    glow.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.globalAlpha = 0.55 + pulse * 0.3;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, cell * (0.3 + i * 0.11) + pulse * 2, t * (i ? -1.4 : 1.8), t * (i ? -1.4 : 1.8) + Math.PI * 1.55);
      ctx.strokeStyle = i ? (pal.accent || '#ffe66d') : '#fff6c9';
      ctx.lineWidth = 3 - i;
      ctx.lineCap = 'round';
      ctx.shadowColor = pal.glow || '#ffe66d';
      ctx.shadowBlur = 12;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // flag pole
    ctx.strokeStyle = '#f7ecd2';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + cell * 0.3);
    ctx.lineTo(cx, cy - cell * 0.38);
    ctx.stroke();
    ctx.fillStyle = pal.accent || '#ffe66d';
    ctx.beginPath();
    const wave = Math.sin(t * 6) * 2;
    ctx.moveTo(cx, cy - cell * 0.38);
    ctx.lineTo(cx + cell * 0.34, cy - cell * 0.28 + wave);
    ctx.lineTo(cx, cy - cell * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // walls: shadow pass, body pass, top highlight pass
  const thick = Math.max(5, cell * 0.2);
  const segments = [];
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const bits = maze.cells[y * maze.w + x] || 0;
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (bits & 1) segments.push([px, py, px + cell, py]);
      if (bits & 8) segments.push([px, py, px, py + cell]);
      if (y === maze.h - 1 && (bits & 4)) segments.push([px, py + cell, px + cell, py + cell]);
      if (x === maze.w - 1 && (bits & 2)) segments.push([px + cell, py, px + cell, py + cell]);
    }
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const passes = [
    { dy: thick * 0.32, w: thick, style: 'rgba(0,0,0,0.42)' },
    { dy: 0, w: thick, style: pal.wall || '#4a6b4f' },
    { dy: -thick * 0.26, w: thick * 0.42, style: pal.wallTop || '#8fbf87' },
  ];
  for (const pass of passes) {
    ctx.strokeStyle = pass.style;
    ctx.lineWidth = pass.w;
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of segments) {
      ctx.moveTo(x1, y1 + pass.dy);
      ctx.lineTo(x2, y2 + pass.dy);
    }
    ctx.stroke();
  }
  // wall edge sparkle on corners (deterministic, sparse)
  ctx.fillStyle = pal.wallEdge || 'rgba(220,255,205,0.7)';
  for (let y = 0; y <= maze.h; y++) {
    for (let x = 0; x <= maze.w; x++) {
      if (hash(x, y, 123) > 0.12) continue;
      ctx.beginPath();
      ctx.arc(ox + x * cell, oy + y * cell - thick * 0.26, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // fog of war
  const fogOn = G.stage && G.stage.fog;
  if (fogOn) {
    // Bright Lantern levels genuinely widen the fog-light radius.
    const lantern = (G.save && G.save.upgrades && G.save.upgrades.lantern) || 0;
    const lightR = 3.2 + lantern * 1.1;
    const dimR = 4.2 + lantern * 1.1;
    const explored = G.explored || new Set();
    const px = G.player ? ox + (G.player.x + 0.5) * cell : ox + mw / 2;
    const py = G.player ? oy + (G.player.y + 0.5) * cell : oy + mh / 2;
    // explored-but-far dim
    ctx.fillStyle = pal.fog || 'rgba(6,12,16,0.42)';
    for (let y = 0; y < maze.h; y++) {
      for (let x = 0; x < maze.w; x++) {
        const idx = y * maze.w + x;
        const cx = ox + (x + 0.5) * cell;
        const cy = oy + (y + 0.5) * cell;
        const dist = Math.hypot(cx - px, cy - py) / cell;
        if (!explored.has(idx)) {
          ctx.globalAlpha = dist < lightR ? 0.25 : 0.94;
          ctx.fillRect(ox + x * cell, oy + y * cell, cell + 1, cell + 1);
        } else if (dist > dimR) {
          ctx.globalAlpha = 0.34;
          ctx.fillRect(ox + x * cell, oy + y * cell, cell + 1, cell + 1);
        }
      }
    }
    ctx.globalAlpha = 1;
    // lantern light cut: soft warm radial over fog near player
    const light = ctx.createRadialGradient(px, py, cell * 0.4, px, py, cell * (lightR + 1.2));
    light.addColorStop(0, 'rgba(255,238,180,0.20)');
    light.addColorStop(0.6, 'rgba(255,238,180,0.06)');
    light.addColorStop(1, 'rgba(255,238,180,0)');
    ctx.fillStyle = light;
    ctx.fillRect(ox, oy, mw, mh);
    // vignette
    const vg = ctx.createRadialGradient(px, py, cell * 3.4, px, py, cell * 8.5);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(ox, oy, mw, mh);
  }

  ctx.restore();
}
