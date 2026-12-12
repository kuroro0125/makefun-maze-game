// fx/particles.js — A tiny particle pool for pickups, teleports and goal
// celebrations. Positions/velocities live in cell coordinates; draw() maps
// them to pixels with the caller's cell size and origin offset.

const MAX_PARTICLES = 600;

export class Particles {
  constructor() {
    this.list = [];
  }

  /**
   * burst(x, y, color, n): spawn n sparks at cell coords (x, y) flying out
   * in all directions with a gentle upward bias.
   */
  burst(x, y, color, n) {
    const count = Math.max(1, Math.min(120, n | 0 || 12));
    for (let i = 0; i < count; i++) {
      if (this.list.length >= MAX_PARTICLES) this.list.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 2.6;
      this.list.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        life: 0,
        ttl: 0.45 + Math.random() * 0.55,
        r: 0.045 + Math.random() * 0.075,
        color,
      });
    }
  }

  /** update(dt): integrate gravity, drag and ageing; drop dead sparks. */
  update(dt) {
    const gravity = 5.5; // cells / s^2
    const drag = Math.max(0, 1 - dt * 1.6);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life += dt;
      if (p.life >= p.ttl) {
        this.list.splice(i, 1);
        continue;
      }
      p.vy += gravity * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /**
   * draw(ctx, cellPx, ox, oy): render as fading circles. Cell coordinate
   * (cx, cy) maps to pixel (ox + cx*cellPx, oy + cy*cellPx); callers pass
   * centre-based coords (cell (x,y) centre = x, y) consistently.
   */
  draw(ctx, cellPx, ox, oy) {
    if (this.list.length === 0) return;
    ctx.save();
    for (const p of this.list) {
      const t = 1 - p.life / p.ttl;
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(ox + p.x * cellPx, oy + p.y * cellPx, Math.max(1, p.r * cellPx * (0.5 + t * 0.5)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** clear(): remove every live particle. */
  clear() {
    this.list.length = 0;
  }
}
