// Small helpers for numbers. Used everywhere.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const step = (a, b, v) => ease(clamp((v - a) / (b - a)));

/** Moves a towards b, always by the same part of the way per second. slow: seconds until about two thirds are done. */
export const follow = (a, b, dt, slow) => a + (b - a) * (1 - Math.exp(-dt / slow));

/** A spring without bounce: starts softly and ends softly. Moves o[key] to a goal and keeps the speed in o.v. */
export function spring(o, key, goal, time, dt) {
  const w = 2 / time;
  const x = w * dt;
  const fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const gap = o[key] - goal;
  const speed = o.v ?? 0;
  const push = (speed + w * gap) * dt;
  o.v = (speed - w * push) * fade;
  o[key] = goal + (gap + push) * fade;
}
