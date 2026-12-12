// core/format.js — Small presentation/math helpers: time and integer
// formatting for the HUD, plus clamp/lerp used across movement and FX.

/** fmtTime: seconds -> 'm:ss.t' (e.g. 75.34 -> '1:15.3'). */
export function fmtTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  const whole = Math.floor(rem);
  const tenth = Math.floor((rem - whole) * 10);
  return `${m}:${String(whole).padStart(2, '0')}.${tenth}`;
}

/** fmtInt: integer with thousands separators (e.g. 12345 -> '12,345'). */
export function fmtInt(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? '-' : '';
  const digits = String(Math.abs(v));
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ',';
    out += digits[i];
  }
  return sign + out;
}

/** clamp: constrain v to [a, b]. */
export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

/** lerp: linear interpolation from a to b by t (t unclamped). */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
