// Flying from one place to another. Whatever is on the screen right now turns into the next place: camera, light, time of day and machines.
import { clamp, mix } from '../math.js';
import { app, calm } from '../app.js';
import { lens } from './turn.js';

const soft = (t) => t * t * t * (t * (t * 6 - 15) + 10); // starts and ends without a jerk
const turnTo = (a, b) => a + ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI; // the short way around

let from = null;
let t = 1;
let time = 1;
let last = null; // the state on the screen
let dawn = false;

/** Where the camera is, seen from what it looks at. */
function ball(S) {
  const [x, y, z] = S.cam.map((v, i) => v - S.look[i]);
  const dist = Math.max(0.5, Math.hypot(x, y, z));
  return { dist, yaw: Math.atan2(x, z), pitch: Math.asin(clamp(y / dist, -1, 1)) };
}

/** A clean cut and an evening front are two ways to divide the plant. Far outside the picture they look the same. */
const cutOf = (S) => {
  const far = (innerWidth / innerHeight + 1) / 2 + 0.6;
  return S.cut ?? (S.front > 0 ? -far : far);
};

function between(a, b, k) {
  const S = { ...b };
  const A = ball(a);
  const B = ball(b);
  const way = Math.hypot(...a.look.map((v, i) => v - b.look[i]));
  const arc = Math.sin(Math.PI * k);
  const dist = Math.exp(mix(Math.log(A.dist), Math.log(B.dist), k)) + arc * way * 0.45; // a little further away in the middle
  const yaw = mix(A.yaw, turnTo(A.yaw, B.yaw), k);
  const pitch = Math.min(1.5, mix(A.pitch, B.pitch, k) + arc * clamp(way / 90, 0, 0.35)); // and a little higher
  S.look = a.look.map((v, i) => mix(v, b.look[i], k));
  S.cam = [
    S.look[0] + dist * Math.cos(pitch) * Math.sin(yaw),
    S.look[1] + dist * Math.sin(pitch),
    S.look[2] + dist * Math.cos(pitch) * Math.cos(yaw),
  ];
  const low = 7 - S.cam[1]; // on the way it stays above walls and pipes
  S.cam[1] += ((1 - (1 - arc) ** 2) * (low + Math.sqrt(low * low + 1))) / 2;
  for (const f in b) if (typeof b[f] === 'number' && typeof a[f] === 'number') S[f] = mix(a[f], b[f], k);
  S.shift = a.shift.map((v, i) => mix(v, b.shift[i], k));
  S.target = a.target.map((v, i) => mix(v, b.target[i], k));
  S.focus = null;
  S.hour = mix(((((a.hour - b.hour + 12) % 24) + 24) % 24) - 12 + b.hour, b.hour, k);
  for (const f of ['show', 'open']) {
    S[f] = {};
    for (const id in b[f]) S[f][id] = mix(a[f][id], b[f][id], k);
  }
  S.dim = {};
  for (const id of new Set([...Object.keys(a.dim), ...Object.keys(b.dim)]))
    S.dim[id] = mix(a.dim[id] ?? 1, b.dim[id] ?? 1, k);
  S.cut = a.cut === null && b.cut === null ? null : mix(cutOf(a), cutOf(b), k);
  S.dawn = dawn;
  return S;
}

export const flight = {
  /** Call this right before the place changes. seconds: leave it out and it depends on the way. */
  start(seconds) {
    if (calm || !last) return;
    from = last;
    t = 0;
    time = seconds;
  },
  stop() {
    from = null;
    t = 1;
  },
  get on() {
    return t < 1;
  },
  /** Every picture goes through here. S: where we are, or where we are flying to. */
  draw(S, clock, dt) {
    if (from) {
      if (time === undefined) {
        const way = Math.hypot(...S.cam.map((v, i) => v - from.cam[i]));
        time = clamp(1.25 + way / 70, 1.4, 2.8);
      }
      if (!t) dawn = Math.abs(from.front) > 46 ? from.front > S.front : from.dawn;
      t = Math.min(1, t + dt / time);
      if (t < 1) S = between(from, S, soft(t));
      else from = null;
    }
    last = S;
    app.engine.draw(lens.zoom === 1 ? S : { ...S, fov: S.fov * lens.zoom }, clock, dt);
    return S;
  },
};
