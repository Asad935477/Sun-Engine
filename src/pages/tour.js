// The tour. You get here only from the page "Facts", and at the end it brings you back there. One cut at 45 degrees goes through every machine: solid is real, lines are what was imagined.
import { $, $$, app, calm, icon, nameOf } from '../app.js';
import { clamp, ease, follow } from '../math.js';
import { MACHINES } from '../data/machines.js';
import { liveState, machineState, only, orbit } from '../world/state.js';
import { flight } from '../site/flight.js';
import { softScroll } from '../site/scroll.js';
import { eye, runEye } from '../site/turn.js';
import { sound } from '../site/soundbutton.js';

// id: the text in index.html (data-stop). machine: whose state to use. set: its sliders. at, dist, yaw, pitch: the camera walks on a ball around "at"
export const STOPS = {
  all: { view: { at: [0, 5, 3], dist: 72, yaw: -0.55, pitch: 0.36, fov: 40, far: 1.7 }, hour: 14 },
  bawana: {
    machine: 'turbine',
    set: { valve: 64, f: 50, on: true, hold: 9 },
    only: ['steam', 'turbine', 'pipes', 'yard', 'cooler'],
    view: { at: [1.6, 3.2, 10.6], dist: 27, yaw: -0.5, pitch: 0.27, fov: 42, far: 1.7 },
    hour: 14.5,
  },
  tower: {
    machine: 'tower',
    set: { flow: 72, T: 565 },
    view: { at: [0, 16.4, 0], dist: 27, yaw: 0.35, pitch: 0.02, fov: 42, far: 1.35 },
    hour: 11,
  },
  tanks: {
    machine: 'tanks',
    set: { use: 83, h: 20, left: 0.8 },
    view: { at: [0.6, 5.6, 7], dist: 31, yaw: 0.2, pitch: 0.34, fov: 40 },
    hour: 13,
    open: 0.7,
  },
  dial: {
    machine: 'dial',
    set: { h: 15 },
    view: { at: [-24, 4.4, 12.4], dist: 26, yaw: 0.75, pitch: 0.24, fov: 40 },
    hour: 15,
  },
  turbine: {
    machine: 'turbine',
    set: { valve: 64, f: 50, on: true, hold: 9 },
    view: { at: [0.2, 2.4, 13], dist: 18, yaw: -0.62, pitch: 0.22, fov: 42 },
    hour: 14,
    open: 0.55,
  },
  cooler: {
    machine: 'cooler',
    set: { w: 84, t: 1 },
    view: { at: [20.6, 8.6, 13], dist: 35, yaw: 0.4, pitch: 0.12, fov: 40 },
    hour: 10,
  },
  well: {
    machine: 'well',
    set: { rain: 30, y: -4.6 },
    view: { at: [-1.6, 0.4, 25], dist: 28, yaw: 0.6, pitch: 0.66, fov: 40 },
    hour: 11.2,
  },
};

const el = $('#tour');
const rail = $('#way');
const nav = $('#bar nav');
const stops = $$('.stop', el).map((q) => ({ el: q, id: q.dataset.stop, is: $('.is', q), not: $('.not', q) }));
const scroll = softScroll(el);
const kept = {}; // what the machines remember between two pictures
let y = 0;
let now = -1; // the stop we are at
let leaving = false;

const nameHere = ({ id, el }) => nameOf(id) ?? $('h3', el).textContent;
rail.innerHTML = stops
  .slice(1)
  .map((s) => {
    const mark = icon(s.id === 'bawana' ? 'steam' : s.id);
    return `<li><button data-id="${s.id}" aria-label="${nameHere(s)}">${mark}<span aria-hidden="true">${nameHere(s)}</span></button></li>`;
  })
  .join('');
function goTo(id, k = 0.6) {
  const s = stops.find((q) => q.id === id).el;
  el.scrollTop = y = s.offsetTop + s.offsetHeight * k;
}
rail.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (b) goTo(b.dataset.id);
});
for (const s of stops)
  s.el.addEventListener('focusin', () => {
    if (stops[now] !== s) goTo(s.id, s.id === 'all' ? 0 : 0.6);
  });

/** Back to the facts. That is always the page before this one, so the back button of the browser stays right. */
export function endTour() {
  if (leaving) return;
  leaving = true;
  history.back();
}
$('.back', el).addEventListener('click', (ev) => {
  ev.preventDefault();
  endTour();
});

/** How far the cut stands from the middle, in screen heights, at the moment t (0 to 1) of a stop. far: outside the picture, so everything is solid. */
function cutAt(id, t, far, last) {
  const back = last ? 0 : ease(clamp((t - 0.9) / 0.1));
  const come = id === 'all' ? 1 : ease(clamp((t - 0.16) / 0.3));
  return far * Math.max(back, 1 - come);
}

function stateAt(id, t, dt) {
  const e = app.engine;
  const R = STOPS[id];
  const turn = { yaw: (t - 0.5) * 0.42 + eye.yaw, pitch: eye.pitch, zoom: 1 };
  let S;
  if (R.machine) {
    kept[id] = { apart: 0, set() {}, ...kept[id], ...R.set };
    S = machineState(R.machine, MACHINES[R.machine], kept[id], turn, dt, e);
    S.show.strings = 0;
    if (R.only) only(S, R.only);
    else S.show.skin = S.show.cooler;
    if (R.open !== undefined) S.open[R.machine] = R.open;
  } else S = liveState(R.hour, turn, e);
  S.hour = R.hour;
  S.front = -60;
  S.town = 0;
  S.soft = 0.5;
  S.puffs = 1;
  S.steam *= 0.4;
  orbit(S, R.view, turn, e.portrait);
  return S;
}

export const tourPage = {
  enter() {
    this.leave();
    el.scrollTop = y = 0;
    now = -1;
    leaving = false;
  },
  leave() {
    scroll.stop();
    for (const q of $$('#bar .neg')) q.classList.remove('neg');
  },
  run(dt, time) {
    scroll.run(dt);
    const goal = el.scrollTop;
    y = calm ? goal : follow(y, goal, dt, scroll.on ? 0.033 : 0.11);
    if (Math.abs(goal - y) < 0.5) y = goal;
    runEye(dt);

    const W = innerWidth;
    const H = innerHeight;
    const i = Math.max(
      0,
      stops.findLastIndex((s) => s.el.offsetTop <= y),
    );
    const s = stops[i];
    const t = clamp((y - s.el.offsetTop) / s.el.offsetHeight);
    const last = i === stops.length - 1;
    const cut = cutAt(s.id, t, (W / H + 1) / 2 + 0.4, last);
    if (i !== now) {
      if (now >= 0) flight.start(1.5); // from one machine to the next
      now = i;
      for (const b of $$('button', rail)) {
        if (b.dataset.id === s.id) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      }
    }
    stops.forEach((q, n) => {
      const here = n === i;
      q.is.classList.toggle('on', here && (i ? t > 0.03 && (last || t < 0.97) : t < 0.86));
      q.not.classList.toggle('on', here && cut < 0.12);
    });

    if (y > 0 && y >= el.scrollHeight - H - 2) endTour();
    // The cut goes past the menu, so the menu always stands on one side of it
    const mid = app.engine.portrait
      ? 0
      : clamp((nav.getBoundingClientRect().left - 26 - W / 2 - (H / 2 - nav.offsetHeight / 2 - 10)) / H, -0.5, 0.3);
    const S = stateAt(s.id, t, dt);
    S.cut = cut;
    S.shift = [((mid / 2) * H) / W, mid / 2];
    const drawn = flight.draw(S, time, dt);
    // What stands on the dark side turns light
    for (const q of [$('#home'), ...$$('a', nav), ...sound.buttons]) {
      const r = q.getBoundingClientRect();
      const side = r.left + r.width / 2 - W / 2 - (H / 2 - r.top - r.height / 2);
      q.classList.toggle('neg', !app.engine.portrait && side > (mid + (drawn.cut ?? cut)) * H);
    }
    return { S: drawn };
  },
};
