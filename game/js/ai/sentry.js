// ai/sentry.js — A patrolling guardian: picks a far waypoint, pathfinds to
// it with BFS (so it can never cross a wall), walks the path at a steady
// speed, and reports line-of-sight contact with the player for the alert
// meter. Positions are float cell coordinates (cell centres are integers).

import { idx, neighborsOpen } from '../core/grid.js';
import { bfsDistances, bfsPath } from '../core/bfs.js';

const SIGHT_RANGE = 5;
const CONE_COS = Math.cos(0.72); // matches the drawn vision cone

export class Sentry {
  /**
   * constructor(spawn, cells, w, h, rng, speedCellsPerSec)
   * spawn: {x, y} cell. rng: () => [0,1).
   */
  constructor(spawn, cells, w, h, rng, speedCellsPerSec) {
    this.cells = cells;
    this.w = w;
    this.h = h;
    this.rng = rng;
    this.speed = speedCellsPerSec > 0 ? speedCellsPerSec : 1.6;
    this.x = spawn.x;
    this.y = spawn.y;
    this.cellX = spawn.x;
    this.cellY = spawn.y;
    this.alert = 0;
    this.dirAngle = 0;
    this.path = [];
    this.pathAt = 0;
    this.pauseTimer = 0;
    this._pickWaypoint();
  }

  _pickWaypoint() {
    const dist = bfsDistances(this.cells, this.w, this.h, this.cellX, this.cellY);
    // Candidate waypoints: reachable cells a good walk away.
    const far = [];
    let maxDist = 0;
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] > maxDist) maxDist = dist[i];
    }
    const minDist = Math.max(4, Math.floor(maxDist * 0.45));
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] >= minDist) {
        const x = i % this.w;
        far.push({ x, y: (i - x) / this.w });
      }
    }
    if (far.length === 0) {
      this.path = [];
      this.pathAt = 0;
      return;
    }
    const target = far[Math.floor(this.rng() * far.length)];
    // Patrol respects the barred door too — wardens hold no key.
    this.path = this._pathAvoidingDoor(target);
    if (!this.path.length) {
      this.path = bfsPath(this.cells, this.w, this.h, this.cellX, this.cellY, target.x, target.y).slice(1);
    }
    this.pathAt = 0;
  }

  /**
   * update(dt, playerCell): advance along the patrol path; alert rises while
   * the player is in sight and decays otherwise.
   */
  update(dt, playerCell) {
    const sees = playerCell && this.seesPlayer(playerCell);
    if (sees) {
      this.alert = Math.min(1, this.alert + dt * 1.25);
      this.lastSeen = { x: playerCell.x, y: playerCell.y };
    } else {
      this.alert = Math.max(0, this.alert - dt * 0.45);
    }
    // Chase: once alerted, hunt the last seen cell by BFS at a faster pace;
    // losing the trail (alert decays) returns the warden to patrol.
    this.chasing = this.alert > 0.55 && !!this.lastSeen;
    if (this.chasing) {
      const goal = this.lastSeen;
      if (this.cellX === goal.x && this.cellY === goal.y && !sees) {
        this.lastSeen = null;
        this.chasing = false;
        this._pickWaypoint();
      } else if (!this._chaseGoal || this._chaseGoal.x !== goal.x || this._chaseGoal.y !== goal.y
        || this.pathAt >= this.path.length) {
        this._chaseGoal = { ...goal };
        this.path = this._pathAvoidingDoor(goal);
        this.pathAt = 0;
        this.pauseTimer = 0;
      }
    } else {
      this._chaseGoal = null;
    }

    if (this.pauseTimer > 0 && !this.chasing) {
      this.pauseTimer -= dt;
      return;
    }
    if (this.pathAt >= this.path.length) {
      if (this.chasing) { this.lastSeen = null; this.chasing = false; }
      this.pauseTimer = 0.35 + this.rng() * 0.5;
      this._pickWaypoint();
      return;
    }

    let budget = this.speed * (this.chasing ? 1.78 : 1) * dt;
    while (budget > 0 && this.pathAt < this.path.length) {
      const target = this.path[this.pathAt];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const distLeft = Math.hypot(dx, dy);
      if (distLeft <= budget) {
        this.x = target.x;
        this.y = target.y;
        this.cellX = target.x;
        this.cellY = target.y;
        this.pathAt++;
        budget -= distLeft;
      } else {
        this.x += (dx / distLeft) * budget;
        this.y += (dy / distLeft) * budget;
        this.dirAngle = Math.atan2(dy, dx);
        budget = 0;
      }
      if (distLeft > 0) this.dirAngle = Math.atan2(dy, dx);
    }
    this.cellX = Math.round(this.x);
    this.cellY = Math.round(this.y);
  }

  // BFS chase path that respects the barred door (wardens hold no key).
  _pathAvoidingDoor(goal) {
    const blocked = this.blockedIdx ?? -1;
    const prev = new Map();
    const seen = new Set([idx(this.w, this.cellX, this.cellY)]);
    const queue = [{ x: this.cellX, y: this.cellY }];
    while (queue.length) {
      const c = queue.shift();
      if (c.x === goal.x && c.y === goal.y) break;
      for (const n of neighborsOpen(this.cells, this.w, this.h, c.x, c.y)) {
        const ni = idx(this.w, n.x, n.y);
        if (ni === blocked || seen.has(ni)) continue;
        seen.add(ni);
        prev.set(ni, c);
        queue.push(n);
      }
    }
    if (!seen.has(idx(this.w, goal.x, goal.y))) return [];
    const path = [];
    let cur = { x: goal.x, y: goal.y };
    while (!(cur.x === this.cellX && cur.y === this.cellY)) {
      path.unshift(cur);
      cur = prev.get(idx(this.w, cur.x, cur.y));
      if (!cur) return [];
    }
    return path;
  }

  /**
   * seesPlayer(playerCell): true inside the drawn vision cone (range 5,
   * forward-facing) with a clear corridor line — or point blank.
   */
  seesPlayer(playerCell) {
    if (!playerCell) return false;
    const px = playerCell.x;
    const py = playerCell.y;
    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.15) return true; // point blank, any direction
    if (dist > SIGHT_RANGE) return false;
    const dot = (Math.cos(this.dirAngle) * dx + Math.sin(this.dirAngle) * dy) / dist;
    if (dot < CONE_COS) return false;
    // Corridor line-of-sight along the dominant axis.
    if (px !== this.cellX && py !== this.cellY) {
      // Diagonal sight: both orthogonal neighbours must be open to the cell.
      const sx = Math.sign(px - this.cellX), sy = Math.sign(py - this.cellY);
      const bitX = sx === 1 ? 2 : 8, bitY = sy === 1 ? 4 : 1;
      const here = this.cells[idx(this.w, this.cellX, this.cellY)];
      if ((here & bitX) && (here & bitY)) return false;
      return Math.abs(px - this.cellX) + Math.abs(py - this.cellY) <= 3;
    }
    const stepX = Math.sign(px - this.cellX);
    const stepY = Math.sign(py - this.cellY);
    const dirIndex = stepY === -1 ? 0 : stepX === 1 ? 1 : stepY === 1 ? 2 : 3;
    const bit = [1, 2, 4, 8][dirIndex];
    let cx = this.cellX;
    let cy = this.cellY;
    while (cx !== px || cy !== py) {
      if (this.cells[idx(this.w, cx, cy)] & bit) return false;
      cx += stepX;
      cy += stepY;
    }
    return true;
  }
}
