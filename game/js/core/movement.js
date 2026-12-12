// core/movement.js — Smooth cell-to-cell movement for the player: glides
// between cell centres, buffers the latest intent so turns register at the
// next centre, and slides along walls (keeps the current heading when the
// intended turn is blocked but straight-on is open).

export class Mover {
  /**
   * constructor(x, y, speed): start cell (x, y), speed in cells/second.
   */
  constructor(x, y, speed) {
    this.x = x;
    this.y = y;
    this.cellX = x;
    this.cellY = y;
    this.speed = speed > 0 ? speed : 5;
    this.moving = false;
    this.facing = 'S';
    this.dirX = 0;
    this.dirY = 0;
    this.intentX = 0;
    this.intentY = 0;
    this.targetX = x;
    this.targetY = y;
  }

  /** setIntent(dx, dy): buffer the desired direction (one axis, -1/0/1). */
  setIntent(dx, dy) {
    // Prefer the dominant axis; (0,0) means "stop at the next centre".
    if (Math.abs(dx) >= Math.abs(dy)) {
      this.intentX = Math.sign(dx);
      this.intentY = 0;
    } else {
      this.intentX = 0;
      this.intentY = Math.sign(dy);
    }
  }

  _face(dx, dy) {
    if (dx === 1) this.facing = 'E';
    else if (dx === -1) this.facing = 'W';
    else if (dy === 1) this.facing = 'S';
    else if (dy === -1) this.facing = 'N';
  }

  /**
   * update(dt, canEnter): canEnter(cx, cy, dx, dy) -> bool tells whether the
   * mover may leave cell (cx,cy) toward (dx,dy) (wall/door check owned by
   * the caller). Decisions happen only at cell centres.
   */
  update(dt, canEnter) {
    // Instant reversal: pressing back the way you came turns around
    // mid-corridor instead of waiting for the next centre.
    if (
      this.moving &&
      this.intentX === -this.dirX &&
      this.intentY === -this.dirY &&
      (this.intentX !== 0 || this.intentY !== 0)
    ) {
      // Swap departure/arrival cells so a second reversal also works.
      const ox = this.cellX;
      const oy = this.cellY;
      this.cellX = this.targetX;
      this.cellY = this.targetY;
      this.targetX = ox;
      this.targetY = oy;
      this.dirX = this.intentX;
      this.dirY = this.intentY;
      this._face(this.dirX, this.dirY);
    }
    let budget = this.speed * dt;
    let guard = 0;
    while (budget > 0 && guard++ < 8) {
      if (!this.moving) {
        // At a centre: try the buffered intent first.
        const ix = this.intentX;
        const iy = this.intentY;
        if ((ix !== 0 || iy !== 0) && canEnter(this.cellX, this.cellY, ix, iy)) {
          this.dirX = ix;
          this.dirY = iy;
          this.targetX = this.cellX + ix;
          this.targetY = this.cellY + iy;
          this.moving = true;
          this._face(ix, iy);
        } else {
          this.dirX = 0;
          this.dirY = 0;
          break;
        }
      }

      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const distLeft = Math.abs(dx) + Math.abs(dy); // axis-aligned travel
      if (distLeft > budget) {
        this.x += this.dirX * budget;
        this.y += this.dirY * budget;
        budget = 0;
        break;
      }

      // Arrive at the next centre; leftover budget continues into the
      // following step so speed stays constant across cells.
      this.x = this.targetX;
      this.y = this.targetY;
      this.cellX = this.targetX;
      this.cellY = this.targetY;
      budget -= distLeft;
      this.moving = false;

      // Choose the next leg: buffered intent if open, else keep heading
      // (wall-slide), else stop.
      const ix = this.intentX;
      const iy = this.intentY;
      if ((ix !== 0 || iy !== 0) && canEnter(this.cellX, this.cellY, ix, iy)) {
        this.dirX = ix;
        this.dirY = iy;
      } else if (
        (this.dirX !== 0 || this.dirY !== 0) &&
        !(ix === 0 && iy === 0) &&
        canEnter(this.cellX, this.cellY, this.dirX, this.dirY)
      ) {
        // Keep current direction: slide past the blocked turn.
      } else {
        this.dirX = 0;
        this.dirY = 0;
        break;
      }
      this.targetX = this.cellX + this.dirX;
      this.targetY = this.cellY + this.dirY;
      this.moving = true;
      this._face(this.dirX, this.dirY);
    }
  }

  /** snapTo(x, y): teleport the mover onto a cell centre, fully stopped. */
  snapTo(x, y) {
    this.x = x;
    this.y = y;
    this.cellX = x;
    this.cellY = y;
    this.targetX = x;
    this.targetY = y;
    this.dirX = 0;
    this.dirY = 0;
    this.intentX = 0;
    this.intentY = 0;
    this.moving = false;
  }
}
