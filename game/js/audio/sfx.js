// audio/sfx.js — Procedural WebAudio sound effects: short oscillator blips
// with distinct pitches per event, created lazily on the first user gesture
// (browser autoplay rules). Every entry point is guarded so audio can never
// break the game loop.

// Each recipe: list of [frequencyHz, startOffsetSec, durationSec, waveType].
const RECIPES = {
  step: [[190, 0, 0.05, 'triangle']],
  pickup: [[660, 0, 0.09, 'sine'], [990, 0.07, 0.12, 'sine']],
  key: [[880, 0, 0.1, 'triangle'], [1318, 0.09, 0.16, 'triangle']],
  door: [[140, 0, 0.22, 'sawtooth'], [98, 0.1, 0.28, 'sawtooth']],
  caught: [[392, 0, 0.16, 'square'], [311, 0.14, 0.16, 'square'], [233, 0.28, 0.3, 'square']],
  clear: [[523, 0, 0.14, 'triangle'], [659, 0.12, 0.14, 'triangle'], [784, 0.24, 0.14, 'triangle'], [1046, 0.36, 0.3, 'triangle']],
  click: [[740, 0, 0.045, 'sine']],
  teleport: [[440, 0, 0.2, 'sine'], [880, 0.08, 0.2, 'sine'], [1760, 0.16, 0.18, 'sine']],
  star: [[1568, 0, 0.12, 'sine'], [2093, 0.1, 0.2, 'sine']],
  unlock: [[587, 0, 0.1, 'triangle'], [880, 0.09, 0.18, 'triangle']],
};

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** ensure(): create/resume the AudioContext; call from a user gesture. */
  ensure() {
    try {
      if (!this.ctx) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.16;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) {
      this.ctx = null;
    }
  }

  /** play(name): fire the named recipe; silent no-op when muted/unready. */
  play(name) {
    try {
      if (this.muted) return;
      const recipe = RECIPES[name];
      if (!recipe) return;
      if (!this.ctx) this.ensure();
      if (!this.ctx || !this.master) return;
      const t0 = this.ctx.currentTime;
      for (const [freq, offset, dur, type] of recipe) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0 + offset);
        // Soft attack, exponential decay: a plucked blip, never a click.
        gain.gain.setValueAtTime(0.0001, t0 + offset);
        gain.gain.exponentialRampToValueAtTime(0.9, t0 + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + dur);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0 + offset);
        osc.stop(t0 + offset + dur + 0.02);
      }
    } catch (e) {
      /* audio is decoration; swallow everything */
    }
  }

  /** toggleMute(): flip the mute flag and return the new muted state. */
  toggleMute() {
    this.muted = !this.muted;
    try {
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    } catch (e) {
      /* ignore */
    }
    return this.muted;
  }
}
