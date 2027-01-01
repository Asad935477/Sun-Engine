// A "state" is everything the engine needs to know to draw one picture: where the camera is, what time it is, which machines are there ...
// The film, the machines, the plan and "right now" all just make states. That is why the camera can fly between any two of them (see site/flight.js).
import * as THREE from 'three';
import { clamp, mix, step } from '../math.js';
import { LAT } from './plant.js';

/** The parts of the plant that can be shown and hidden, and how high they are. */
export const PARTS = {
  dial: 9,
  tower: 26,
  tanks: 6.5,
  steam: 8,
  turbine: 5,
  cooler: 16,
  skin: 16, // the outer skin of the cooling tower
  strings: 16, // stands in for the skin while you twist it
  pipes: 6,
  yard: 8,
  field: 2.5,
  sky: 1, // the steam above the cooling tower
};

export const blank = () => ({
  cam: [0, 10, 40],
  look: [0, 0, 0],
  fov: 40,
  roll: 0,
  turn: 0, // looks a little to the side
  north: 1, // looking straight down, north is at the top like on a map. 0: the top stays where it was
  shift: [0, 0], // moves the picture, so the machine is not behind the text
  sway: 0.6, // the camera breathes
  focus: null, // distance of the sharpest point. null: whatever we look at
  soft: 1, // how strong the soft focus is
  hour: 12,
  front: -60, // how far the evening has come: -60 day everywhere, 70 night everywhere
  dawn: false, // the front is the morning, not the evening
  cut: null, // a clean cut at 45 degrees, for the page "What is real"
  show: Object.fromEntries(Object.keys(PARTS).map((k) => [k, k === 'strings' ? 0 : 1])), // 1 there, 0 melted away
  open: { tanks: 0, steam: 0, turbine: 0, tower: 0, dial: 0 }, // 1: taken apart
  dim: {}, // how bright the lines of a machine are at night, 1 if not named
  twist: 1,
  // The line of light: is it there, its part before the tower, how far it has come, how long its tail is, how much it lights up things
  beam: 0,
  day: 0,
  head: 0,
  tail: 26,
  lamp: 0.7,
  // Mirrors
  rays: 0,
  aimed: 1,
  target: [0, 20.2, 0],
  spread: 0,
  // What the machines do
  flow: 0,
  fire: 0.55,
  hot: 0.7,
  cold: 0.3,
  spin: 0,
  steam: 0,
  boil: 0,
  water: -6.2,
  town: 0,
  puffs: 1,
});

/** Leave only these machines standing. */
export function only(S, names) {
  const has = (k) => names.includes(k);
  for (const k in S.show) S.show[k] = has(k) || (has('cooler') && (k === 'skin' || k === 'sky')) ? 1 : 0;
}

/** Where the sun is at this hour, on the 20th of March at 27 degrees north. */
export function sunAt(hour, out = new THREE.Vector3()) {
  const a = ((hour - 12) * Math.PI) / 12;
  return out.set(-Math.sin(a), Math.cos(LAT) * Math.cos(a), Math.sin(LAT) * Math.cos(a));
}

/** The camera walks on a ball around the point view.at. turn: what you added by dragging. */
export function orbit(S, view, turn, portrait) {
  const pitch = clamp(view.pitch + turn.pitch, view.low ?? 0.03, 1.35);
  const yaw = view.yaw + turn.yaw;
  const d = view.dist * turn.zoom * (portrait ? (view.far ?? 1.85) : 1);
  const y = (portrait && view.high) || view.at[1];
  S.look = [view.at[0], y, view.at[2]];
  S.cam = [
    view.at[0] + d * Math.cos(pitch) * Math.sin(yaw),
    Math.max(0.4, y + d * Math.sin(pitch)),
    view.at[2] + d * Math.cos(pitch) * Math.cos(yaw),
  ];
  S.fov = view.fov;
}

/** One entrance of a machine, seen from outside. id and M: from data/machines.js, m: its sliders. */
export function machineState(id, M, m, turn, dt, e) {
  const S = blank();
  S.hour = M.hour;
  S.front = M.day ? -60 : 70;
  const view = { ...M.view };
  if (id === 'tower') view.low = -0.5;
  if (id === 'dial') view.yaw = mix(-0.8, 0.8, step(11.6, 12.4, m.h)); // the camera follows the shadow to the other side
  orbit(S, view, turn, e.portrait);
  S.shift = e.portrait ? [0, m.middle] : e.low ? [0.12, -0.1] : [view.aside ?? 0.2, -0.12];
  only(S, M.only);
  if (id in S.open) S.open[id] = m.apart;
  M.frame(S, m, dt, e);
  return S;
}

/** A simple day: the hot tank fills from 7 to 17 and empties through the night. */
export function stored(h) {
  h = ((h % 24) + 24) % 24;
  return h >= 7 && h <= 17 ? mix(0.15, 1, (h - 7) / 10) : mix(1, 0.15, ((h + 24 - 17) % 24) / 14);
}

const LIVE = { at: [0, 5, 3], dist: 74, yaw: -0.7, pitch: 0.34, fov: 40 };
/** The whole plant at any hour. Day and night change over about an hour. */
export function liveState(h, turn, e) {
  const S = blank();
  const dusk = step(17.3, 18.3, h);
  const dawn = 1 - step(5.7, 6.6, h);
  const dark = Math.max(dusk, dawn);
  const high = sunAt(h).y;
  orbit(S, LIVE, turn, e.portrait);
  S.hour = h;
  S.front = dark <= 0 ? -60 : dark >= 1 ? 70 : mix(-46, 46, dark);
  S.shift = e.portrait ? [0, -0.05] : [0.1, 0.02];
  S.aimed = step(0, 0.12, high);
  S.rays = step(0.08, 0.3, high);
  S.fire = mix(0.3, 1, S.rays);
  S.hot = stored(h);
  S.cold = 1 - S.hot;
  S.flow = S.steam = S.boil = 1;
  S.spin = 4;
  S.town = dark;
  return S;
}

/** From straight above, all in lines. star: the machine the mouse is on. */
export function planState(e, star) {
  const S = blank();
  S.hour = 25;
  S.front = 70;
  S.cam = [0, Math.max(122, (108 * innerHeight) / innerWidth), 0.6]; // high enough to see the whole ring, also on a phone
  S.look = [0, 0, 0];
  S.fov = 46;
  S.shift = e.portrait
    ? [0, -0.035]
    : e.low
      ? [0.2, 0.02]
      : innerWidth / innerHeight < 1.5
        ? [0.18, 0.02]
        : [0.1, 0.02];
  if (star) for (const k of ['wall', 'well', ...Object.keys(PARTS)]) S.dim[k] = k === star ? 1 : 0.22;
  S.beam = 1;
  S.tail = 900;
  S.head = e.place.ring;
  S.lamp = 0;
  S.flow = S.steam = S.boil = S.town = 1;
  S.spin = 3;
  S.soft = 0;
  S.sway = 0;
  return S;
}
