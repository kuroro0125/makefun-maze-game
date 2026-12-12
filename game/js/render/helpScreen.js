// MOSSLIGHT ATLAS — render/helpScreen.js
// How to play: controls, legend icons, scoring/stars, rotating tips.
import { panel, text } from './text.js';
import { drawButton } from '../ui/buttons.js';

const TIPS = [
  'Tip: hug one wall in a perfect maze and you will always find the exit — eventually.',
  'Tip: a warden’s cone turns amber before it turns red. Break line of sight to cool it down.',
  'Tip: relics are worth detours, but every step past par dims your star pace.',
  'Tip: teleport pads come in pairs — the swirl direction tells you which end you are on.',
  'Tip: in fog, your atlas map remembers every corridor you have walked.',
  'Tip: keys glow through the dark. Follow the colour of the gate’s pips.',
  'Tip: braided mazes have loops — if a corridor feels familiar, it probably is.',
  'Tip: spend relics on the Compass to mark the portal on your atlas map.',
];

export function drawHelp(ctx, G, t = 0, buttons = []) {
  const pal = (G.theme && G.theme.palette) || {};
  const accent = pal.accent || '#9fe870';

  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#12241a');
  bg.addColorStop(1, '#08120c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);

  text(ctx, 'HOW TO CHART', 56, 62, { size: 34, color: '#f4fbe9', weight: 900, spacing: 2 });
  text(ctx, 'Reach the glowing portal in every maze. Ink the atlas, keep your lantern lit.',
    58, 90, { size: 15, color: 'rgba(240,250,235,0.7)', weight: 600 });

  // controls (left)
  panel(ctx, 48, 112, 380, 420, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.4)', 18);
  text(ctx, 'CONTROLS', 76, 148, { size: 15, color: accent, weight: 900, spacing: 2 });
  const controls = [
    ['Arrows / WASD', 'Walk the maze'],
    ['Hold a direction', 'Keep walking'],
    ['R', 'Restart this maze'],
    ['Esc / P', 'Pause · M mute'],
    ['Enter / Space', 'Confirm menus'],
    ['Touch D-pad', 'On-screen walking'],
    ['Click / tap', 'Buttons & stage nodes'],
  ];
  let cy = 184;
  for (const [key, action] of controls) {
    // key cap
    ctx.save();
    const kw = Math.max(64, key.length * 9 + 18);
    ctx.beginPath();
    ctx.roundRect(76, cy - 19, kw, 27, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,205,0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, key, 76 + kw / 2, cy, { size: 13, color: '#f4fbe9', align: 'center', weight: 800 });
    ctx.restore();
    text(ctx, action, 76 + Math.max(64, key.length * 9 + 18) + 16, cy, {
      size: 14, color: 'rgba(240,250,235,0.78)', weight: 600,
    });
    cy += 44;
  }
  text(ctx, 'Your cartographer walks cell to cell —', 76, cy + 6, { size: 13, color: 'rgba(240,250,235,0.55)', weight: 600 });
  text(ctx, 'plan the route, then commit to it.', 76, cy + 26, { size: 13, color: 'rgba(240,250,235,0.55)', weight: 600 });

  // legend (center)
  panel(ctx, 452, 112, 380, 420, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.4)', 18);
  text(ctx, 'LEGEND', 480, 148, { size: 15, color: accent, weight: 900, spacing: 2 });
  const legend = [
    ['portal', 'Exit portal', 'Step in to chart the maze'],
    ['key', 'Key', 'Opens the barred gate'],
    ['relic', 'Relic ◆', '100-400 score, spend on kit'],
    ['sentry', 'Warden', 'Avoid the vision cone'],
    ['teleport', 'Teleport pad', 'Paired swirling rings'],
    ['gate', 'Barred gate', 'Any one key opens it'],
  ];
  let ly = 196;
  for (const [kind, name, desc] of legend) {
    const ix = 516;
    const iy = ly - 6;
    ctx.save();
    ctx.translate(ix, iy);
    if (kind === 'portal') {
      ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
      ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, 0, 15, t * 2, t * 2 + Math.PI * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 9, -t * 2.4, -t * 2.4 + Math.PI * 1.6); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(14, -12); ctx.lineTo(0, -6); ctx.closePath(); ctx.fill();
    } else if (kind === 'key') {
      ctx.rotate(-0.6);
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(-8, 0, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 8); ctx.moveTo(16, 0); ctx.lineTo(16, 10); ctx.stroke();
    } else if (kind === 'relic') {
      const bob = Math.sin(t * 3) * 3;
      ctx.translate(0, bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#7df0ff';
      ctx.shadowColor = '#7df0ff'; ctx.shadowBlur = 12;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#dffaff'; ctx.lineWidth = 1.6;
      ctx.strokeRect(-10, -10, 20, 20);
    } else if (kind === 'sentry') {
      ctx.fillStyle = 'rgba(255,190,90,0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 30, -0.55, 0.55);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3c3a58';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(15, -6, 13, 16);
      ctx.quadraticCurveTo(0, 11, -13, 16);
      ctx.quadraticCurveTo(-15, -6, 0, -18);
      ctx.fill();
      ctx.fillStyle = '#0b0b18';
      ctx.beginPath(); ctx.ellipse(0, -7, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb84d';
      ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(3, -7, 3, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'teleport') {
      ctx.strokeStyle = '#b48cff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.shadowColor = '#b48cff'; ctx.shadowBlur = 9;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 6 + i * 6, t * (2.4 - i * 0.5) + i * 2, t * (2.4 - i * 0.5) + i * 2 + Math.PI * 1.35);
        ctx.stroke();
      }
    } else if (kind === 'gate') {
      ctx.fillStyle = '#4a3826';
      ctx.beginPath(); ctx.roundRect(-16, -17, 32, 34, 5); ctx.fill();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 9, -13); ctx.lineTo(i * 9, 13); ctx.stroke();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    text(ctx, name, 560, ly - 2, { size: 16, color: '#f4fbe9', weight: 800 });
    text(ctx, desc, 560, ly + 18, { size: 13, color: 'rgba(240,250,235,0.6)', weight: 600 });
    ly += 58;
  }

  // scoring (right)
  panel(ctx, 856, 112, 376, 420, 'rgba(12,24,17,0.95)', 'rgba(170,230,160,0.4)', 18);
  text(ctx, 'SCORING & STARS', 884, 148, { size: 15, color: accent, weight: 900, spacing: 2 });
  const scoreRows = [
    ['Chart a maze', '1,000'],
    ['Each relic ◆', '100-400'],
    ['Under par steps', '+500'],
    ['Fast finish', 'time bonus'],
    ['Never caught', '+300'],
    ['Charted 100%', '+200'],
  ];
  let sy = 186;
  for (const [label, value] of scoreRows) {
    text(ctx, label, 884, sy, { size: 15, color: 'rgba(240,250,235,0.8)', weight: 700 });
    text(ctx, value, 1204, sy, { size: 15, color: '#ffe66d', align: 'right', weight: 900 });
    sy += 34;
  }
  sy += 12;
  const starRows = [
    [3, 'Finish at or under par steps'],
    [2, 'Finish within 135% of par'],
    [1, 'Reach the portal at all'],
  ];
  for (const [n, desc] of starRows) {
    for (let i = 0; i < 3; i++) {
      const cx = 898 + i * 26;
      ctx.save();
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const a = -Math.PI / 2 + (p * Math.PI) / 5;
        const rr = p % 2 ? 5 : 11;
        const px = cx + Math.cos(a) * rr;
        const py = sy - 5 + Math.sin(a) * rr;
        if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = i < n ? '#ffe66d' : 'rgba(255,255,255,0.14)';
      if (i < n) { ctx.shadowColor = '#ffe66d'; ctx.shadowBlur = 7; }
      ctx.fill();
      ctx.restore();
    }
    text(ctx, desc, 986, sy, { size: 14, color: 'rgba(240,250,235,0.8)', weight: 600 });
    sy += 42;
  }
  text(ctx, 'Caught by a warden? You return to the', 884, sy + 10, { size: 13, color: 'rgba(240,250,235,0.55)', weight: 600 });
  text(ctx, 'start marker — the clock keeps ticking.', 884, sy + 30, { size: 13, color: 'rgba(240,250,235,0.55)', weight: 600 });

  // rotating tip strip
  panel(ctx, 48, 552, 1184, 62, 'rgba(46,74,50,0.85)', accent, 14);
  const tip = TIPS[Math.floor(t / 5) % TIPS.length];
  text(ctx, tip, 640, 590, { size: 16, color: '#f4fbe9', align: 'center', weight: 700 });

  for (const b of buttons || []) drawButton(ctx, b, t, accent);
}
