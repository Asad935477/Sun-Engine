// Turns the table in data/film.js into one state for every moment of the scroll.
import { clamp, ease, mix, step } from '../math.js';
import { SHOTS, CUES } from '../data/film.js';
import { blank } from './state.js';

const SAMPLES = 3000; // the whole flight is worked out once, at this many moments
const SOFTEN = 11; // then every moment is mixed with its neighbours, so the camera has no corners
const FIELDS = [
  'x',
  'y',
  'z',
  'lx',
  'ly',
  'lz',
  'fov',
  'roll',
  'hour',
  'front',
  'head',
  'soft',
  'focus',
  'tanks',
  'steam',
  'turbine',
];
const WIDE = FIELDS.length;

// Fills in what a row leaves out, from the rows before and after it
function fill(rows, read) {
  const known = rows.map(read);
  return known.map((v, i) => {
    if (v !== undefined) return v;
    let a = i - 1;
    let b = i + 1;
    while (known[a] === undefined) a--;
    while (known[b] === undefined) b++;
    return mix(known[a], known[b], (rows[i].at - rows[a].at) / (rows[b].at - rows[a].at));
  });
}

// A smooth curve from b to c. a and d, the points around them, decide how it leaves and arrives. It stands still where two rows are the same
function curve(a, b, c, d, t, before, now, after) {
  const leave = b === c ? 0 : ((c - a) / (before + now)) * now;
  const arrive = b === c || c === d ? 0 : ((d - b) / (now + after)) * now;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * leave + (-2 * t3 + 3 * t2) * c + (t3 - t2) * arrive;
}

// In a flight the camera looks at one thing after another. Left alone it would turn very fast in one place and hardly at all in the next.
// So every flight is walked again at an even speed: a unit of way counts as much as TURN radians of turning
const TURN = 0.035;
const CAMERA = 8; // the first fields: camera, look, fov, roll
function evenOut(raw) {
  const isFlight = (i) => SHOTS[i].hour === undefined;
  for (let i = 1; i < SHOTS.length; i++) {
    if (!isFlight(i) || isFlight(i - 1)) continue;
    let j = i;
    while (isFlight(j)) j++;
    const a = Math.round(SHOTS[i - 1].at * SAMPLES);
    const b = Math.round(SHOTS[j].at * SAMPLES);
    const old = raw.slice(a * WIDE, (b + 1) * WIDE);
    const way = [0];
    for (let n = 1; n <= b - a; n++) {
      const [q, r] = [n - 1, n].map((k) => {
        const [x, y, z, lx, ly, lz] = old.subarray(k * WIDE, k * WIDE + 6);
        const d = Math.hypot(lx - x, ly - y, lz - z);
        return { at: [x, y, z], to: [(lx - x) / d, (ly - y) / d, (lz - z) / d] };
      });
      const gap = (k) => Math.hypot(...q[k].map((v, f) => v - r[k][f]));
      way.push(way[n - 1] + gap('at') + gap('to') / TURN);
    }
    let k = 0;
    for (let n = 0; n <= b - a; n++) {
      const goal = way[b - a] * mix(n / (b - a), ease(n / (b - a)), 0.55); // softer at both ends
      while (k < b - a - 1 && way[k + 1] < goal) k++;
      const t = clamp((goal - way[k]) / Math.max(1e-9, way[k + 1] - way[k]));
      for (let f = 0; f < CAMERA; f++) raw[(a + n) * WIDE + f] = mix(old[k * WIDE + f], old[(k + 1) * WIDE + f], t);
    }
  }
}

function bake(place, tall) {
  const look = (s) => (tall && s.tall) || s.look;
  const range = (s) => Math.hypot(...s.cam.map((v, i) => v - look(s)[i]));
  const open = (k) => fill(SHOTS, (s) => s.open?.[k] ?? (s.hour === undefined ? undefined : 0));
  const smooth = [
    ...[0, 1, 2].map((i) => SHOTS.map((s) => s.cam[i])),
    ...[0, 1, 2].map((i) => SHOTS.map((s) => look(s)[i])),
    SHOTS.map((s) => s.fov),
    SHOTS.map((s) => s.roll ?? 0),
  ];
  const straight = [
    fill(SHOTS, (s) => s.hour),
    fill(SHOTS, (s) => s.front),
    fill(SHOTS, (s) => place[s.line]),
    SHOTS.map((s) => s.soft ?? 1),
    SHOTS.map((s) => s.focus ?? range(s)),
    open('tanks'),
    open('steam'),
    open('turbine'),
  ];
  const raw = new Float32Array((SAMPLES + 1) * WIDE);
  let i = 0;
  for (let n = 0; n <= SAMPLES; n++) {
    const p = n / SAMPLES;
    while (i < SHOTS.length - 2 && SHOTS[i + 1].at <= p) i++;
    const a = Math.max(0, i - 1);
    const d = Math.min(SHOTS.length - 1, i + 2);
    const now = SHOTS[i + 1].at - SHOTS[i].at;
    const t = clamp((p - SHOTS[i].at) / now);
    const before = a === i ? 1e9 : SHOTS[i].at - SHOTS[a].at;
    const after = d === i + 1 ? 1e9 : SHOTS[d].at - SHOTS[i + 1].at;
    smooth.forEach((q, f) => (raw[n * WIDE + f] = curve(q[a], q[i], q[i + 1], q[d], t, before, now, after)));
    straight.forEach((q, f) => (raw[n * WIDE + smooth.length + f] = mix(q[i], q[i + 1], f > 4 ? ease(t) : t)));
  }
  evenOut(raw);
  const out = new Float32Array(raw.length);
  for (let n = 0; n <= SAMPLES; n++)
    for (let f = 0; f < WIDE; f++) {
      let sum = 0;
      let all = 0;
      const reach = Math.min(SOFTEN * 2, n, SAMPLES - n); // less at both ends, so the first and the last picture stay exact
      for (let k = -reach; k <= reach; k++) {
        const w = Math.exp((-k * k) / (2 * (SOFTEN * 0.8) ** 2));
        sum += raw[(n + k) * WIDE + f] * w;
        all += w;
      }
      out[n * WIDE + f] = sum / all;
    }
  return out;
}

// The camera has much to do in some parts of the table and almost nothing in others. Followed as it is, the film would nearly stop, then rush.
// So the scroll does not follow the table evenly: it stays longer where much moves and less where little moves.
const REST = 0.5; // 0: exactly the same speed everywhere. More: closer to the times in the table
/** film: from makeFilm. Gives toFilm(scroll) and toScroll(p), both 0 to 1. */
export function makePace(film) {
  const N = 1500;
  const speed = [];
  let a = null;
  for (let n = 0; n <= N; n++) {
    const S = film(n / N);
    const d = Math.hypot(...S.look.map((v, i) => v - S.cam[i]));
    const to = S.look.map((v, i) => (v - S.cam[i]) / d);
    if (a) {
      const way = Math.hypot(...S.cam.map((v, i) => v - a.S.cam[i])) / clamp(d, 2, 30);
      const turn = Math.hypot(...to.map((v, i) => v - a.to[i]));
      speed.push(way + turn + Math.abs(S.fov - a.S.fov) / 50 + Math.abs(S.roll - a.S.roll) * 0.4);
    }
    a = { S, to };
  }
  const mean = speed.reduce((x, y) => x + y) / N;
  const sum = [0];
  for (let n = 0; n < N; n++) {
    const near = speed.slice(Math.max(0, n - 12), n + 13);
    sum.push(sum[n] + near.reduce((x, y) => x + y) / near.length + mean * REST);
  }
  const at = sum.map((v) => v / sum[N]);
  return {
    toScroll(p) {
      const x = clamp(p) * N;
      const n = Math.min(N - 1, Math.floor(x));
      return mix(at[n], at[n + 1], x - n);
    },
    toFilm(scroll) {
      const x = clamp(scroll);
      let lo = 0;
      let hi = N;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (at[m] <= x) lo = m;
        else hi = m;
      }
      return (lo + (x - at[lo]) / (at[hi] - at[lo])) / N;
    },
  };
}

/** place: the named points on the line of light (world/beam.js). Gives film(p, tall): the state at p, 0 to 1. tall: a screen held upright. */
export function makeFilm(place) {
  const paths = [];
  const v = {};
  return function film(p, tall = false) {
    const path = (paths[+tall] ??= bake(place, tall));
    const x = clamp(p) * SAMPLES;
    const n = Math.min(SAMPLES - 1, Math.floor(x));
    FIELDS.forEach((k, f) => (v[k] = mix(path[n * WIDE + f], path[(n + 1) * WIDE + f], x - n)));
    const cue = (name) => step(...CUES[name], p);

    const S = blank();
    S.cam = [v.x, v.y, v.z];
    S.look = [v.lx, v.ly, v.lz];
    S.fov = v.fov;
    S.roll = v.roll;
    S.hour = v.hour;
    S.front = v.front;
    S.soft = v.soft;
    S.focus = v.focus;
    S.sway = 1;
    S.north = step(0.89, 0.92, p); // only the last view from above is a map
    S.open.tanks = v.tanks;
    S.open.steam = v.steam;
    S.open.turbine = v.turbine;
    if (tall) {
      S.turn = 0.1 * (1 - cue('turnTall'));
      S.fov *= mix(1.3, 1, step(38, 62, v.y)); // more to see on a narrow screen
      S.cam[1] *= mix(1, 1.75, step(50, 118, v.y));
    }

    S.beam = 1;
    S.day = 1 - cue('raysEnd');
    S.head = v.head;
    S.tail = 26 + 400 * cue('trail');
    S.rays = cue('rays') * (1 - cue('raysEnd'));
    S.aimed = 1 - cue('asleep');

    const night = cue('flow'); // the plant changes over from the sun to the tank
    S.fire = mix(0.35, 1, cue('fire')) * mix(1, 0.55, night);
    S.hot = clamp(1 - Math.abs(S.hour - 15) / 14, 0.15, 1);
    S.cold = 1 - S.hot;
    S.flow = night;
    S.spin = mix(0.8, mix(1.2, 4.6, cue('spinUp')), night);
    S.steam = cue('steam');
    S.boil = cue('boil');
    S.town = cue('town');

    // At night only the machine we talk about is bright
    const hush = 0.87 * cue('hush') * (1 - cue('hushEnd'));
    if (hush) {
      const turbine = cue('toTurbine');
      const cooler = cue('toCooler');
      const bright = { steam: 1 - turbine, turbine: turbine * (1 - cooler), cooler, wall: 0.2 };
      for (const k of [
        'wall',
        'dial',
        'tower',
        'tanks',
        'steam',
        'turbine',
        'cooler',
        'well',
        'pipes',
        'yard',
        'field',
      ])
        S.dim[k] = 1 - hush * (1 - (bright[k] ?? 0));
    }
    return S;
  };
}
