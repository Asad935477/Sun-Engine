// The eight machines you can enter: their texts, sliders and rules. Every number on the screen comes from the small models in this file.
import { clamp, follow, mix } from '../math.js';
import { WELL, COOL, hyper } from '../world/plant.js';

const pad = (n) => String(n).padStart(2, '0');
export const clock = (h) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
export const hourNow = (d = new Date()) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
const BOIL = [
  [1, 99.6],
  [2, 120.2],
  [5, 151.8],
  [10, 179.9],
  [20, 212.4],
  [50, 263.9],
  [100, 311],
  [125, 327.8],
  [150, 342.1],
  [160, 347.3],
]; // steam tables: pressure in bar, boiling point in °C
export const boilsAt = (bar) => {
  let i = BOIL.findIndex((b) => b[0] >= bar);
  if (i < 1) return BOIL[0][1];
  const [a, b] = [BOIL[i - 1], BOIL[i]],
    k = (Math.log(bar) - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0]));
  return mix(a[1], b[1], k);
};
export const waist = (twist) => {
  const R0 = hyper(1.7),
    R1 = hyper(15),
    T = twist * 1.4675;
  let min = 99;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60,
      x = R0 * (1 - t) + R1 * Math.cos(T) * t,
      y = R1 * Math.sin(T) * t;
    min = Math.min(min, Math.hypot(x, y));
  }
  return min * 20;
}; // metres across

// One machine:
//   only      which machines stay standing while you are inside
//   view      the camera walks on a ball around the point "at": dist, yaw, pitch, fov. far, high: the same on a phone held upright. aside: how far right of the text it stands, 0.2 if left out
//   hour, day the time of day, and if the plant is solid (day) or lines (night)
//   apart     true: there is a button to take it apart. open: how far it is open at the start
//   controls  the sliders. Their values are in m, by their key
//   tags      short texts that point at a place
//   start     sets up m. frame: runs in every picture, moves m on and changes the state S (see world/state.js)
//   read      the big numbers. say: one line that reacts to you. m.done: the task is solved
export const MACHINES = {
  dial: {
    only: ['dial', 'tower', 'cooler'],
    lead: 'The sloped edge points at the pole of the sky. That is why its shadow moves at the same speed all day, and why it can be a clock.',
    view: { at: [-23, 3.6, 13], dist: 23, yaw: -0.8, pitch: 0.2, fov: 40 },
    hour: 15.5,
    day: true,
    apart: true,
    controls: [
      { key: 'h', name: 'Time of day', min: 6.25, max: 17.75, step: 1 / 60, value: 9.5, show: (v) => clock(v) },
    ],
    tags: [
      ['This edge points to the pole star', [-23, 6.6, 9.1]],
      ['The shadow falls on this scale', (m) => [m.h < 12 ? -27.6 : -18.4, 3.4, 8.6]],
    ],
    frame(S, m) {
      S.hour = m.h;
      const now = hourNow(),
        up = now > 6.25 && now < 17.75;
      m.goal = up ? now : 12;
      m.done = Math.abs(m.h - m.goal) < 0.06;
    },
    read: (m) => [
      [clock(m.h), 'the shadow says'],
      ['3.4 mm', 'the shadow moves every second'],
    ],
    say: (m) =>
      m.done
        ? m.goal === 12
          ? 'Noon. The sun stands over the edge, and the shadow changes sides.'
          : 'That is your time. A real sun clock can be half an hour off your watch.'
        : m.goal === 12
          ? 'The sun is down where you are. Try to find noon.'
          : 'Set the shadow to the time on your own watch.',
  },
  field: {
    only: ['field', 'tower'],
    lead: 'Every mirror stands at its own angle. Each one looks exactly between the sun and the target, so all the light lands on one spot.',
    view: { at: [0, 11.6, -10], dist: 52, yaw: 0.72, pitch: 0.3, fov: 42, far: 2.4, high: 11.5 },
    hour: 10.2,
    day: true,
    controls: [
      { key: 'y', name: 'Aim, height', min: 20, max: 270, step: 1, value: 95, show: (v) => `${v} m` },
      {
        key: 'x',
        name: 'Aim, side',
        min: -80,
        max: 80,
        step: 1,
        value: -52,
        show: (v) => (v === 0 ? 'middle' : `${Math.abs(v)} m ${v < 0 ? 'west' : 'east'}`),
      },
    ],
    tags: [
      ['The light must land here', [1.4, 20.2, 0]],
      ['Mirror, 16 by 14 metres', [14, 1.4, -13.2]],
    ],
    start(m) {
      m.tx = -9;
      m.ty = 5;
    },
    frame(S, m, dt, e) {
      m.tx = follow(m.tx, m.x / 10, dt, 0.35);
      m.ty = follow(m.ty, m.y / 10, dt, 0.35);
      S.target = [m.tx, m.ty, 0];
      S.spread = 0.85;
      S.rays = 1;
      const a = e.field.at,
        n = e.field.count;
      let hit = 0;
      for (let i = 0; i < n; i++) {
        const w = a[i * 4 + 3];
        if (
          Math.hypot(m.tx + 0.85 * Math.sin(w * 91), 0.85 * Math.sin(w * 33)) < 1.5 &&
          Math.abs(m.ty + 0.85 * Math.cos(w * 57) - 20.25) < 1.6
        )
          hit++;
      }
      m.hit = hit;
      m.all = n;
      m.heat = follow(m.heat ?? 0, hit / n, dt, 0.8);
      S.fire = m.heat;
      m.done = hit === n;
    },
    read: (m) => [[`${m.hit ?? 0}`, `of ${m.all ?? 0} mirrors on target`]],
    say: (m) =>
      m.done
        ? 'Every mirror is on target. The head of the tower glows.'
        : m.hit
          ? 'Close. Some of the light still misses.'
          : 'All the light goes into empty air. Move it onto the head of the tower.',
  },
  tower: {
    only: ['tower', 'field', 'sky'],
    lead: 'Salt is pumped up at 290 °C, runs through the pipes in the light, and falls down again much hotter. The pump decides how long it stays in the heat.',
    view: { at: [0, 19.4, 0], dist: 16, yaw: -2.6, pitch: -0.04, fov: 42 },
    hour: 11.2,
    day: true,
    apart: true,
    controls: [{ key: 'flow', name: 'Pump', min: 40, max: 120, step: 1, value: 110, show: (v) => `${v} %` }],
    tags: [
      ['Pipes full of salt', [-1.35, 20.6, -0.8]],
      ['One pipe up, one pipe down', [-1.15, 14.2, -0.3]],
    ],
    start(m) {
      m.T = 420;
    },
    frame(S, m, dt) {
      m.T = follow(m.T, 290 + (275 * 72) / m.flow, dt, 1.1);
      S.rays = 1;
      S.fire = clamp((m.T - 380) / 230, 0.1, 1.25);
      m.done = Math.abs(m.T - 565) < 5;
      m.hot = m.T > 600;
    },
    read: (m) => [[`${Math.round(m.T)} °C`, 'salt on its way down']],
    say: (m) =>
      m.done
        ? '565 °C. Exactly right for the tank.'
        : m.hot
          ? 'Too slow. Above 600 °C this salt starts to break down.'
          : m.T > 565
            ? 'A little too hot. Give the pump some more.'
            : 'Too fast. The salt has no time to get hot. Slow the pump to reach 565 °C.',
  },
  tanks: {
    only: ['tanks', 'steam', 'pipes'],
    lead: 'One tank is hot, one is cooler. At night the hot salt moves over and leaves its heat in the steam maker. A full tank is ten hours at full power.',
    view: { at: [0, 2.6, 7], dist: 31, yaw: 0.2, pitch: 0.4, fov: 40 },
    hour: 22,
    apart: true,
    open: 0.62,
    controls: [
      { key: 'use', name: 'Power for the town', min: 40, max: 100, step: 1, value: 100, show: (v) => `${v} %` },
    ],
    tags: [
      ['Hot, 565 °C', [-10.6, 2.4, 9.4]],
      ['Cooler, 290 °C', [10.6, 2.4, 9.4]],
    ],
    start(m) {
      m.h = 18;
      m.left = 1;
    },
    frame(S, m, dt) {
      m.h += dt * 1.15;
      if (m.h < 30) m.left = Math.max(0, m.left - (dt * 1.15 * m.use) / 1000);
      else m.left = Math.min(1, m.left + dt * 0.45);
      if (m.h > 32.6) {
        m.h = 18;
        m.left = 1;
      }
      m.dark = m.left <= 0 && m.h < 30;
      S.hot = m.left;
      S.cold = 1 - m.left;
      S.flow = m.left > 0 && m.h < 30 ? 1 : 0;
      S.steam = S.flow;
      S.spin = 4 * S.flow;
      m.lasts = 1000 / m.use;
      m.done = m.lasts >= 12;
    },
    read: (m) => [
      [clock(Math.min(m.h, 30)), m.h >= 30 ? 'sunrise, filling again' : 'in this night'],
      [`${Math.round(m.left * 100)} %`, 'left in the hot tank'],
    ],
    say: (m) => {
      const h = Math.floor(m.lasts),
        q = Math.round((m.lasts - h) * 60);
      return m.dark
        ? 'The tank is empty and the town is dark. Use less.'
        : m.done
          ? `At this power the tank lasts ${h} h ${pad(q)}. That is longer than the night.`
          : `At this power the tank lasts ${h} h ${pad(q)}. The night has 12. Make it last.`;
    },
  },
  steam: {
    only: ['steam'],
    lead: 'Hot salt flows around thin tubes full of water. The two never touch, only the heat goes through. Squeeze the water, and it needs more heat before it boils.',
    view: { at: [0, 3.3, 6.6], dist: 14.5, yaw: 0.62, pitch: 0.2, fov: 40 },
    hour: 21,
    apart: true,
    open: 0.22,
    controls: [{ key: 'bar', name: 'Pressure', min: 1, max: 160, step: 1, value: 1, show: (v) => `${v} bar` }],
    tags: [
      ['Water inside, salt outside', [1.8, 2.8, 7.5]],
      ['The steam collects here', [2.3, 6.2, 6.6]],
    ],
    frame(S, m) {
      m.T = boilsAt(m.bar);
      S.boil = 1 - 0.55 * clamp(m.bar / 160);
      S.flow = 1;
      m.done = m.bar >= 120 && m.bar <= 130;
    },
    read: (m) => [[`${Math.round(m.T)} °C`, 'the water boils at']],
    say: (m) =>
      m.done
        ? 'About what a real tower plant uses. Hot, dense steam that can push hard.'
        : m.bar < 3
          ? 'This is almost an open pot. The steam is weak.'
          : m.bar > 130
            ? 'Even hotter, but now every tube needs thicker walls.'
            : 'The more you squeeze, the hotter the steam. Go up to about 125 bar.',
  },
  turbine: {
    only: ['turbine', 'yard'],
    lead: 'Steam rushes through nine rings of blades and turns one shaft. The generator on its end makes power, but the grid only takes it at exactly the right speed.',
    view: { at: [0.4, 2.3, 13], dist: 20, yaw: -0.62, pitch: 0.24, fov: 42 },
    hour: 21,
    apart: true,
    controls: [{ key: 'valve', name: 'Steam valve', min: 0, max: 100, step: 1, value: 0, show: (v) => `${v} %` }],
    tags: [
      ['Steam comes in here', [-5, 3.2, 13]],
      ['Generator', [5.3, 3.9, 13.6]],
    ],
    start(m) {
      m.f = 0;
      m.hold = 0;
      m.on = false;
      m.trip = 0;
    },
    frame(S, m, dt) {
      if (m.trip > 0) {
        m.trip -= dt;
        m.f = follow(m.f, 0, dt, 1.4);
      } else {
        const want = 50 * Math.sqrt(m.valve / 64);
        m.f = m.on && Math.abs(want - 50) < 3 ? follow(m.f, 50, dt, 0.3) : follow(m.f, want, dt, 1.7);
      }
      if (m.f > 53) {
        m.trip = 3.2;
        m.set('valve', 0);
        m.on = false;
      }
      if (m.on && Math.abs(50 * Math.sqrt(m.valve / 64) - 50) >= 3) m.on = false;
      m.hold = Math.abs(m.f - 50) < 0.45 ? m.hold + dt : 0;
      if (m.hold > 1.2) m.on = true;
      m.done = m.on;
      S.spin = (m.f / 50) * 7;
      S.steam = clamp(m.f / 34) * (m.trip > 0 ? 0.3 : 1);
      S.flow = m.f > 4 ? 1 : 0;
      m.town = follow(m.town ?? 0, m.on ? 1 : 0, dt, 0.7);
      S.town = m.town;
    },
    read: (m) => [
      [`${m.f.toFixed(1)} Hz`, m.on ? 'joined to the grid' : 'the grid needs 50.0'],
      [`${Math.round(m.f * 60)}`, 'turns per minute'],
    ],
    say: (m) =>
      m.trip > 0
        ? 'Too fast. The stop valve shut the steam off. Try again, gently.'
        : m.on
          ? 'In step with the grid. Far behind the wall, the town lights up.'
          : m.f < 1
            ? 'Open the steam valve, slowly.'
            : m.f > 50.3
              ? 'Too fast for the grid. Close it a little.'
              : m.f > 46
                ? 'Almost. Hold it at exactly 50.'
                : 'It is speeding up. A heavy shaft needs time.',
  },
  cooler: {
    only: ['cooler'],
    lead: 'Take two rings, join them with straight strings, and twist. The strings stay straight, but together they make a curve. Cooling towers have this shape: strong and thin, with little material.',
    view: { at: [COOL.x, 8, COOL.z], dist: 34, yaw: 0.5, pitch: 0.16, fov: 40 },
    hour: 21,
    controls: [{ key: 'w', name: 'Twist', min: 0, max: 160, step: 1, value: 0, show: (v) => `${v}°` }],
    tags: [
      ['Each of these lines is straight', [COOL.x + 4.3, 8.6, COOL.z + 2]],
      ['Air comes in under the edge', [COOL.x + 6.5, 1, COOL.z + 1.6]],
    ],
    start(m) {
      m.t = 0;
    },
    frame(S, m, dt) {
      m.t = follow(m.t, m.w / 84.08, dt, 0.25);
      S.twist = m.t;
      S.show.strings = 1;
      S.show.skin = 0;
      m.wide = waist(m.t);
      m.done = Math.abs(m.wide - 74) < 1.5;
      S.puffs = follow(m.p ?? 0, m.done ? 1 : 0.12, dt, 0.8);
      m.p = S.puffs;
    },
    read: (m) => [
      [`${Math.round(m.wide)} m`, 'across the narrow part'],
      ['48 + 48', 'straight strings'],
    ],
    say: (m) =>
      m.done
        ? 'This is the tower of the plant. The steam rises.'
        : m.w > 88
          ? 'Too narrow. The steam cannot get through.'
          : 'Twist the top ring until the waist is 74 metres.',
  },
  well: {
    only: ['well', 'pipes', 'cooler'],
    lead: 'Stepped wells were built in dry parts of India for more than a thousand years. The water rises and falls with the rain, and there is always a stair that ends right at it.',
    view: { at: [WELL.x, -1.6, WELL.z], dist: 31, yaw: 0.62, pitch: 0.66, fov: 40, aside: 0.25 },
    hour: 10.6,
    day: true,
    controls: [
      {
        key: 'rain',
        name: 'Rain',
        min: 0,
        max: 100,
        step: 1,
        value: 6,
        show: (v) => (v < 12 ? 'dry season' : v < 55 ? 'some rain' : v < 88 ? 'monsoon' : 'the best year'),
      },
    ],
    tags: [
      ['Double stairs on every side', [2.8, -1.6, 20.2]],
      ['The cooling tower drinks from here', [7.6, 0.9, 26]],
    ],
    start(m) {
      m.y = -6.2;
    },
    frame(S, m, dt) {
      m.y = follow(m.y, mix(-6.4, -0.35, m.rain / 100), dt, 0.7);
      S.water = m.y;
      m.steps = Math.max(0, Math.ceil(-m.y / 0.2125 - 0.02));
      m.done = m.steps <= 8;
    },
    read: (m) => [[`${m.steps}`, 'steps down to the water']],
    say: (m) =>
      m.done
        ? 'Full. The lower stairs are gone until the next dry season.'
        : m.rain < 12
          ? 'Late in the dry season. It is a long way down.'
          : 'The water climbs, and swallows the stairs one by one.',
  },
};
export const ORDER = ['dial', 'field', 'tower', 'tanks', 'steam', 'turbine', 'cooler', 'well'];
// Where the names stand on the plan: left or right of the wall, and how high, in parts of the radius
export const NAMED = {
  field: [-1, -0.58],
  tanks: [-1, -0.1],
  dial: [-1, 0.34],
  well: [-1, 0.76],
  tower: [1, -0.58],
  steam: [1, -0.1],
  cooler: [1, 0.34],
  turbine: [1, 0.68],
};
export const SPOT = {
  dial: [-23, 1, 14],
  field: [-14, 1, -21],
  tower: [0, 20, 0],
  tanks: [-8, 4, 7],
  steam: [0, 5, 6.6],
  turbine: [5.5, 3, 13],
  cooler: [23, 8, 14],
  well: [0, 0, 26],
};

export function liveWords(h) {
  return h < 5.5
    ? "The night shift. The lamps still run on yesterday's sun."
    : h < 6.8
      ? 'Sunrise. The mirrors wake up and turn to the east.'
      : h < 10
        ? 'The mirrors are on target, and the hot tank starts to fill.'
        : h < 14.5
          ? 'The brightest hours. More heat comes in than goes out.'
          : h < 17
            ? 'Afternoon. The hot tank is almost full.'
            : h < 18.4
              ? 'The sun goes down. The plant changes over to the tank.'
              : 'The sun is gone, and nothing has stopped. The tank has taken over.';
}
