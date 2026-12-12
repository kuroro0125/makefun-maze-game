// main.js — boot, screen routing, input, and the frame loop.
// Screens: title (live demo maze) -> map -> play -> clear, plus records/help.
import { makeGame, persistSave, upgradeLevel } from './state.js';
import { buildStage, updatePlay, resolveClear, say } from './run.js';
import { startDemo, updateDemo } from './demo.js';
import { applyShot } from './shots.js';
import { runSelftest } from './selftest.js';
import { STAGES } from './content/stages.js';
import { endlessStage, dailyStage } from './content/modes.js';
import { UPGRADES, upgradeCost } from './content/upgrades.js';
import { drawMaze } from './render/mazeView.js';
import { drawEntities } from './render/entities.js';
import { drawHud } from './render/hud.js';
import { drawTitle } from './render/titleScreen.js';
import { drawStageMap, stageNodePos, upgradeRects } from './render/mapScreen.js';
import { drawClear } from './render/clearScreen.js';
import { drawRecords } from './render/recordsScreen.js';
import { drawHelp } from './render/helpScreen.js';
import { makeButton, hitButton } from './ui/buttons.js';
import { drawTouchPad, touchDirAt } from './ui/touchPad.js';
import { Particles } from './fx/particles.js';
import { Sfx } from './audio/sfx.js';
import { loreFor } from './content/lore.js';
import { rankFor } from './content/names.js';
import { totalStars } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const G = makeGame();
const sfx = new Sfx();
const particles = new Particles();
sfx.muted = !!G.save.muted;
G.selectedStage = Math.max(0, Math.min(STAGES.length - 1, G.save.unlocked - 1));

const params = new URLSearchParams(location.search);
if (params.has('selftest')) {
  runSelftest();
} else if (params.get('shot')) {
  applyShot(G, params.get('shot'));
} else {
  startDemo(G);
  G.screen = 'title';
}

const TITLE_MENU = ['campaign', 'endless', 'daily', 'records', 'help'];
let menuIndex = 0;

function buttonsFor() {
  const b = [];
  if (G.paused) {
    b.push(makeButton('resume', 'Resume', 540, 330, 200, 46));
    b.push(makeButton('map', 'Stage Map', 540, 388, 200, 46));
    b.push(makeButton('quit-title', 'Title', 540, 446, 200, 46));
  } else if (G.screen === 'title') {
    const labels = [
      ['campaign', 'Campaign — the Atlas Road'],
      ['endless', 'Endless Depths'],
      ['daily', 'Daily Maze'],
      ['records', 'Records Ledger'],
      ['help', 'How to Play'],
    ];
    labels.forEach(([id, label], i) => b.push(makeButton(id, label, 452, 364 + i * 44, 376, 36)));
  } else if (G.screen === 'map') {
    b.push(makeButton('play-selected', 'Enter Stage', 960, 508, 260, 44));
    b.push(makeButton('back', 'Back', 48, 516, 140, 40));
  } else if (G.screen === 'clear') {
    b.push(makeButton('next', G.mode === 'endless' ? 'Deeper' : 'Next Stage', 420, 540, 150, 48));
    b.push(makeButton('retry', 'Retry', 582, 540, 116, 48));
    b.push(makeButton('map', 'Stage Map', 710, 540, 150, 48));
  } else if (G.screen === 'records') {
    b.push(makeButton('back', 'Back', 1096, 30, 140, 40));
  } else if (G.screen === 'help') {
    b.push(makeButton('back', 'Back', 48, 640, 140, 44));
  }
  for (const btn of b) {
    btn.hover = btn.id === G.hoverId
      || (G.screen === 'title' && !G.hoverId && btn.id === TITLE_MENU[menuIndex]);
  }
  return b;
}

function startCampaign(index) {
  if (index >= G.save.unlocked && !G.shotMode) {
    say(G, 'That page of the atlas is still blank. Clear the stage before it.');
    return;
  }
  buildStage(G, STAGES[index], 'campaign', index);
  G.screen = 'play';
  particles.clear();
}

function startEndless(depth) {
  G.depth = depth;
  buildStage(G, endlessStage(depth), 'endless', depth);
  G.screen = 'play';
  particles.clear();
}

function startDaily() {
  const today = new Date().toISOString().slice(0, 10);
  buildStage(G, dailyStage(today), 'daily', 0);
  G.screen = 'play';
  particles.clear();
}

function toTitle() {
  startDemo(G);
  G.screen = 'title';
}

function activate(id) {
  sfx.ensure();
  sfx.play('click');
  if (id === 'resume') G.paused = false;
  else if (id === 'quit-title') { G.paused = false; toTitle(); }
  else if (id === 'campaign') { startDemo(G); G.screen = 'map'; }
  else if (id === 'endless') startEndless(1);
  else if (id === 'daily') startDaily();
  else if (id === 'records') G.screen = 'records';
  else if (id === 'help') G.screen = 'help';
  else if (id === 'back') toTitle();
  else if (id === 'play-selected') startCampaign(G.selectedStage);
  else if (id === 'retry') {
    if (G.mode === 'endless') startEndless(G.depth);
    else if (G.mode === 'daily') startDaily();
    else startCampaign(G.stageIndex);
  } else if (id === 'next') {
    if (G.mode === 'endless') startEndless(G.depth + 1);
    else if (G.mode === 'daily') { startDemo(G); G.screen = 'map'; }
    else if (G.stageIndex + 1 < STAGES.length) startCampaign(G.stageIndex + 1);
    else { startDemo(G); G.screen = 'map'; }
  } else if (id === 'map') { G.paused = false; startDemo(G); G.screen = 'map'; }
}

// ---- input ---------------------------------------------------------------
const held = [];
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

addEventListener('keydown', e => {
  sfx.ensure();
  if (KEY_DIRS[e.code]) {
    e.preventDefault();
    if (!held.includes(e.code)) held.push(e.code);
    if (G.screen === 'title') {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') menuIndex = (menuIndex + 1) % TITLE_MENU.length;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') menuIndex = (menuIndex + TITLE_MENU.length - 1) % TITLE_MENU.length;
      G.hoverId = null;
    }
    if (G.screen === 'map') {
      // Snake layout: rows of 4, alternate rows run right-to-left.
      const row = Math.floor(G.selectedStage / 4);
      const colInRow = G.selectedStage % 4;
      const visualCol = row % 2 === 0 ? colInRow : 3 - colInRow;
      let next = G.selectedStage;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') next += row % 2 === 0 ? 1 : -1;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') next += row % 2 === 0 ? -1 : 1;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') next = Math.min(15, (row + 1) * 4 + ((row + 1) % 2 === 0 ? visualCol : 3 - visualCol));
      if (e.code === 'ArrowUp' || e.code === 'KeyW') next = Math.max(0, (row - 1) * 4 + ((row - 1) % 2 === 0 ? visualCol : 3 - visualCol));
      G.selectedStage = Math.max(0, Math.min(STAGES.length - 1, next));
    }
  } else if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    if (G.paused) activate('resume');
    else if (G.screen === 'title') activate(TITLE_MENU[menuIndex]);
    else if (G.screen === 'map') startCampaign(G.selectedStage);
    else if (G.screen === 'clear') activate('next');
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (G.screen === 'play') G.paused = !G.paused;
    else if (G.screen === 'map' || G.screen === 'records' || G.screen === 'help') toTitle();
  } else if (e.code === 'KeyM') {
    G.save.muted = sfx.toggleMute();
    persistSave(G.save);
    say(G, G.save.muted ? 'Sound off.' : 'Sound on.');
  } else if (e.code === 'KeyR' && G.screen === 'play') {
    G.paused = false;
    activate('retry');
  } else if (e.code === 'KeyX' && G.screen === 'play' && !G.paused) {
    // Ink marker: the cartographer marks a junction in the atlas margin.
    const mi = G.player.cellY * G.maze.w + G.player.cellX;
    if (!G.markers) G.markers = new Set();
    if (G.markers.has(mi)) G.markers.delete(mi);
    else if (G.markers.size < 16) { G.markers.add(mi); sfx.play('click'); }
    if (G.mode === 'campaign') {
      G.save.markers = G.save.markers || {};
      G.save.markers[G.stage.id] = [...G.markers];
      persistSave(G.save);
    }
    say(G, `Ink markers: ${G.markers.size} / 16 (X toggles)`);
  }
});
addEventListener('keyup', e => {
  const i = held.indexOf(e.code);
  if (i >= 0) held.splice(i, 1);
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * 1280 / r.width,
    y: (e.clientY - r.top) * 720 / r.height,
  };
}

let swipeStart = null;
canvas.addEventListener('pointermove', e => {
  const p = canvasPos(e);
  const hit = hitButton(buttonsFor(), p.x, p.y);
  G.hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', e => {
  sfx.ensure();
  if (e.pointerType === 'touch') G.touchMode = true;
  const p = canvasPos(e);
  swipeStart = p;
  if (G.screen === 'play' && G.touchMode && !G.paused) {
    const d = touchDirAt(p.x, p.y);
    if (d) { G.touchDir = d; G.mover.setIntent(d.dx, d.dy); return; }
  }
  const hit = hitButton(buttonsFor(), p.x, p.y);
  if (hit) { activate(hit.id); return; }
  if (G.screen === 'map') {
    for (let i = 0; i < STAGES.length; i++) {
      const pos = stageNodePos(i);
      if (Math.hypot(p.x - pos.x, p.y - pos.y) < 34) {
        G.selectedStage = i;
        sfx.play('click');
        return;
      }
    }
    const rects = upgradeRects();
    for (let i = 0; i < UPGRADES.length && i < rects.length; i++) {
      const r = rects[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        buyUpgrade(UPGRADES[i]);
        return;
      }
    }
  }
});
canvas.addEventListener('pointerup', e => {
  if (G.touchMode && G.screen === 'play') {
    G.touchDir = null;
    if (G.mover) G.mover.setIntent(0, 0); // lifting the finger stops the walk
  }
  if (!swipeStart || G.screen !== 'play') return;
  const p = canvasPos(e);
  const dx = p.x - swipeStart.x, dy = p.y - swipeStart.y;
  if (Math.hypot(dx, dy) > 28) {
    if (Math.abs(dx) > Math.abs(dy)) G.mover.setIntent(Math.sign(dx), 0);
    else G.mover.setIntent(0, Math.sign(dy));
  }
  swipeStart = null;
});

function buyUpgrade(u) {
  const level = upgradeLevel(G.save, u.id);
  const cost = upgradeCost(u, level);
  if (level >= u.maxLevel) { say(G, `${u.name} is complete.`); return; }
  if (G.save.totalRelics < cost) {
    say(G, `${u.name} needs ${cost} relics; the bank holds ${G.save.totalRelics}.`);
    return;
  }
  G.save.totalRelics -= cost;
  G.save.upgrades[u.id] = level + 1;
  persistSave(G.save);
  sfx.play('unlock');
  say(G, `${u.name} raised to level ${level + 1}.`);
}

// ---- overlays the coordinator owns ---------------------------------------
function drawGhost() {
  if (!G.ghostPath || G.ghostPath.length < 2 || !G.maze) return;
  const w = G.maze.w;
  const pos = Math.min(G.ghostPath.length - 1, G.ghostT * 4.6);
  const i = Math.floor(pos), frac = pos - i;
  const a = G.ghostPath[i], b = G.ghostPath[Math.min(G.ghostPath.length - 1, i + 1)];
  const gx = (a % w) + ((b % w) - (a % w)) * frac;
  const gy = Math.floor(a / w) + (Math.floor(b / w) - Math.floor(a / w)) * frac;
  const px = G.cam.ox + (gx + 0.5) * G.cam.cell;
  const py = G.cam.oy + (gy + 0.5) * G.cam.cell;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, G.cam.cell * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.font = `600 ${Math.max(10, G.cam.cell * 0.42)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('best', px, py - G.cam.cell * 0.34);
  ctx.restore();
}

function drawCompass() {
  if (upgradeLevel(G.save, 'compass') < 1 || G.screen !== 'play') return;
  const px = G.cam.ox + (G.player.x + 0.5) * G.cam.cell;
  const py = G.cam.oy + (G.player.y + 0.5) * G.cam.cell;
  const ang = Math.atan2(G.goal.y - G.player.y, G.goal.x - G.player.x);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,106,0.9)';
  ctx.fillStyle = 'rgba(255,215,106,0.9)';
  ctx.lineWidth = 2.5;
  const r = G.cam.cell * 0.62;
  ctx.beginPath();
  ctx.moveTo(px + Math.cos(ang) * r * 0.55, py + Math.sin(ang) * r * 0.55);
  ctx.lineTo(px + Math.cos(ang) * r, py + Math.sin(ang) * r);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px + Math.cos(ang) * r, py + Math.sin(ang) * r, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The way out must read at thumbnail size: light beam + PORTAL label.
function drawPortalMarker() {
  if (!G.goal || !G.cam) return;
  const px = G.cam.ox + (G.goal.x + 0.5) * G.cam.cell;
  const py = G.cam.oy + (G.goal.y + 0.5) * G.cam.cell;
  ctx.save();
  const beam = ctx.createLinearGradient(px, py - G.cam.cell * 2.2, px, py);
  beam.addColorStop(0, 'rgba(255,215,106,0)');
  beam.addColorStop(1, 'rgba(255,215,106,0.5)');
  ctx.fillStyle = beam;
  ctx.fillRect(px - G.cam.cell * 0.16, py - G.cam.cell * 2.2, G.cam.cell * 0.32, G.cam.cell * 2.2);
  ctx.font = `900 ${Math.max(10, G.cam.cell * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText('PORTAL', px, py - G.cam.cell * 0.62);
  ctx.restore();
}

function drawMarkers() {
  if (!G.markers || !G.maze) return;
  ctx.save();
  ctx.fillStyle = '#ff5a4e';
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.6;
  for (const mi of G.markers) {
    const mx = mi % G.maze.w, my = Math.floor(mi / G.maze.w);
    const px = G.cam.ox + (mx + 0.5) * G.cam.cell;
    const py = G.cam.oy + (my + 0.5) * G.cam.cell;
    const r = G.cam.cell * 0.2;
    ctx.beginPath();
    ctx.moveTo(px, py - r); ctx.lineTo(px + r, py); ctx.lineTo(px, py + r); ctx.lineTo(px - r, py);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawPause(buttons) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,16,12,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '900 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 290);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(244,236,216,0.75)';
  ctx.fillText('The maze waits. Esc or P resumes.', 640, 318);
  ctx.restore();
  for (const b of buttons) {
    ctx.save();
    ctx.fillStyle = b.hover ? '#2c5a3c' : '#17301f';
    ctx.strokeStyle = '#b7e39a';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4ecd8';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 7);
    ctx.restore();
  }
}

function drawCaughtFlash() {
  if (G.caughtFlash <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.45, G.caughtFlash * 0.45);
  ctx.fillStyle = '#a01808';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
}

// ---- frame loop ------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.t += dt;
  const buttons = buttonsFor();
  G.buttons = buttons;

  ctx.fillStyle = (G.theme && G.theme.palette.bg) || '#10201a';
  ctx.fillRect(0, 0, 1280, 720);

  if (G.screen === 'title') {
    if (!G.shotMode) updateDemo(G, dt);
    drawMaze(ctx, G, G.t);
    drawEntities(ctx, G, G.t);
    drawTitle(ctx, G, G.t, buttons);
  } else if (G.screen === 'map') {
    if (!G.shotMode) updateDemo(G, dt * 0.4);
    if (G.parCacheFor !== G.selectedStage) {
      // Show the selected stage's true BFS par in its detail panel.
      const probe = { ...G, save: G.save, stages: STAGES };
      buildStage(probe, STAGES[G.selectedStage], 'campaign', G.selectedStage);
      STAGES[G.selectedStage].par = probe.par;
      G.parCacheFor = G.selectedStage;
    }
    drawStageMap(ctx, G, G.t, buttons);
  } else if (G.screen === 'play') {
    if (!G.shotMode && !G.paused) {
      const code = held[held.length - 1];
      if (code && KEY_DIRS[code]) G.mover.setIntent(KEY_DIRS[code][0], KEY_DIRS[code][1]);
      else if (!G.touchMode) G.mover.setIntent(0, 0);
      const event = updatePlay(G, dt, sfx, particles);
      if (event === 'clear') {
        resolveClear(G, sfx);
        particles.burst(G.goal.x, G.goal.y, '#ffd76a', 42);
        G.screen = 'clear';
        G.clearT = 0;
      }
    }
    drawMaze(ctx, G, G.t);
    drawMarkers();
    drawPortalMarker();
    drawGhost();
    drawEntities(ctx, G, G.t);
    drawCompass();
    particles.update(G.shotMode || G.paused ? 0 : dt);
    particles.draw(ctx, G.cam.cell, G.cam.ox, G.cam.oy);
    drawHud(ctx, G, G.t);
    if (G.touchMode) drawTouchPad(ctx, G);
    drawCaughtFlash();
    if (G.paused) drawPause(buttons);
  } else if (G.screen === 'clear') {
    G.clearT = (G.clearT || 0) + dt;
    drawMaze(ctx, G, G.t);
    drawEntities(ctx, G, G.t);
    drawHud(ctx, G, G.t);
    drawClear(ctx, G, G.clearT, buttons);
    // Journal fragment + rank: the atlas remembers each charted maze.
    ctx.save();
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244,236,216,0.92)';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 5;
    ctx.fillText(`“${loreFor(G.stageIndex)}”`, 640, 692);
    ctx.font = '700 14px Georgia, serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(rankFor(totalStars(G.save)).title || rankFor(totalStars(G.save)), 640, 668);
    ctx.restore();
  } else if (G.screen === 'records') {
    drawRecords(ctx, G, G.t, buttons);
  } else if (G.screen === 'help') {
    drawHelp(ctx, G, G.t, buttons);
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for automated verification (read-only use).
window.__mosslight = G;
