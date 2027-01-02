// The film: the scroll moves you through it, from the first sun to the ring seen from above.
import { $, $$, app, calm, icon, nameOf, options, put } from '../app.js';
import { clamp, ease, follow, mix, spring, step } from '../math.js';
import { ACCENTS, CHAPTERS, CUES, LOGO } from '../data/film.js';
import { MACHINES, clock } from '../data/machines.js';
import { makeFilm, makePace } from '../world/film.js';
import { flight } from '../site/flight.js';
import { ending } from '../site/ending.js';
import { eye, runEye } from '../site/turn.js';
import { sound } from '../site/soundbutton.js';

const LENGTH = 110; // seconds, when it plays by itself
const body = document.body;
const root = document.documentElement;
const play = $('#play');
const rail = $('#rail');
let film; // film(p, tall) gives the state of the plant
let pace; // turns the scroll into a moment of the film, and back
let p = 0; // the moment of the film, 0 to 1. The tables in data/film.js use this
let goal = 0; // where the page is scrolled to, 0 to 1
let before = 0;
let playing = false;
let held = 0; // seconds for which the visitor scrolls while it plays
let touching = false;
let carry = 0;
let rise = -0.12; // the first sunrise, from lines (0) to solid (1)
let title = 0;
let chapter = null;
const flow = { at: 0, v: 0 }; // follows goal softly
const length = () => root.scrollHeight - innerHeight;

// ---------------------------------------------------------------- moving
function jump(q) {
  p = before = q;
  goal = pace.toScroll(q);
  Object.assign(flow, { at: goal, v: 0 });
  scrollTo(0, goal * length());
}
function setPlay(on) {
  playing = on;
  held = 0;
  play.textContent = on ? 'Pause' : 'Follow the light';
}
function restart() {
  flight.start();
  jump(0);
  ending.set(false, true);
  setPlay(true);
  title = 1;
}
addEventListener('scroll', () => app.mode === 'film' && (goal = clamp(scrollY / length())), { passive: true });
let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width) return;
  width = innerWidth;
  if (app.mode === 'film') jump(p); // turning the phone keeps your place
});
play.addEventListener('click', () => (p > 0.985 ? restart() : setPlay(!playing)));
$('#again').addEventListener('click', restart);
$('#begin').addEventListener('click', () => {
  sound.turnOn();
  setPlay(true);
  body.classList.remove('first');
  play.focus({ preventScroll: true });
});
// Scrolling while it plays moves you, and then the film goes on. Only the button and the space bar stop it
addEventListener('wheel', () => (held = 0.35), { passive: true });
addEventListener('touchstart', () => (touching = true), { passive: true });
for (const n of ['touchend', 'touchcancel'])
  addEventListener(n, () => {
    touching = false;
    held = 0.9;
  });
addEventListener('keydown', (ev) => {
  if (!app.begun || app.mode !== 'film' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === ' ' && !ev.target.matches?.('input,button,a')) {
    ev.preventDefault();
    play.click();
  }
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(ev.key)) held = 0.6;
});

// ---------------------------------------------------------------- the chapters on the side
rail.innerHTML =
  CHAPTERS.map(
    ({ id }) =>
      `<li><button data-id="${id}" aria-label="${nameOf(id)}">${icon(id)}<span aria-hidden="true">${nameOf(id)}</span></button></li>`,
  ).join('') + '<li class="far" aria-hidden="true"></li>';
const far = $('.far', rail);
rail.addEventListener('click', (ev) => {
  const c = CHAPTERS.find((q) => q.id === ev.target.closest('button')?.dataset.id);
  if (!c) return;
  setPlay(false);
  app.hit('flight');
  flight.start();
  jump(mix(c.from, c.to, 0.4));
});
/** How far the film is, measured in chapters. */
function along(q) {
  const i = CHAPTERS.findLastIndex((c) => c.from <= q);
  const a = CHAPTERS[i]?.from ?? 0;
  const b = CHAPTERS[i + 1]?.from ?? 1;
  return clamp((i + 0.5 + (q - a) / (b - a)) / CHAPTERS.length);
}
function speak(c) {
  if (c === chapter) return;
  chapter = c;
  const el = $('#chapter');
  el.classList.toggle('on', !!c);
  for (const b of $$('button', rail)) {
    if (b.dataset.id === c?.id) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  }
  if (!c) return;
  const enter = MACHINES[c.id] ? `<a class="button" href="#${c.id}">Run it yourself</a>` : '';
  el.innerHTML = `${icon(c.id)}<div><h2 class="name">${nameOf(c.id)}</h2><p>${c.text}</p>${enter}</div>`;
}

// ---------------------------------------------------------------- every picture
function move(dt) {
  held -= dt;
  if (playing && held < 0 && !touching) {
    carry += (dt / LENGTH) * length();
    const whole = Math.trunc(carry); // the browser only scrolls by whole pixels
    if (whole) scrollBy(0, whole);
    carry -= whole;
    if (scrollY >= length() - 1) setPlay(false);
  }
  if (calm) {
    p = pace.toFilm(goal);
    return;
  }
  spring(flow, 'at', goal, 0.42, dt);
  flow.v = clamp(flow.v, -0.6, 0.6);
  if (Math.abs(goal - flow.at) < 1e-6 && Math.abs(flow.v) < 1e-5) Object.assign(flow, { at: goal, v: 0 });
  p = pace.toFilm(flow.at);
}

/** The first sunrise: the plant stands there in lines, and the sun makes it solid. */
function sunrise(S, k) {
  S.dawn = true;
  S.front = mix(60, S.front, k);
  S.hour = mix(5.05, S.hour, ease(k));
  S.town = 1 - step(0.35, 0.8, k);
  S.beam *= step(0.5, 0.9, k);
  return S;
}

const isNight = (S, from) => (flight.on ? S.front > 0 : p > from || rise < 0.62);

export const filmPage = {
  init() {
    film = makeFilm(app.engine.place);
    pace = makePace(film);
  },
  enter() {
    jump(p);
  },
  leave() {
    setPlay(false);
    ending.set(false, flight.on);
    $('#title').classList.remove('on');
  },
  skipSunrise() {
    rise = title = 1;
  },
  jump,
  /** One moment without anything moving, for measuring. */
  still(q) {
    const S = film(q, app.engine.portrait);
    S.sway = 0;
    return S;
  },
  /** One moment of the first sunrise, 0 to 1, for getting everything ready. */
  dawn: (k) => sunrise(filmPage.still(0), k),
  toFilm: (scroll) => pace.toFilm(scroll),
  get p() {
    return p;
  },
  get resting() {
    return !playing && Math.abs(flow.v) < 1e-4;
  },

  run(dt, time, real) {
    move(real);
    if (!flight.on) for (const [at, name] of ACCENTS) if (before < at && p >= at && p - before < 0.05) app.hit(name);
    before = p;

    const S = film(p, app.engine.portrait);
    if (!app.begun) S.beam = 0;
    if (rise < 1) {
      if (app.begun) rise = Math.min(1, rise + dt / (goal > 0.004 ? 0.8 : 3.4));
      sunrise(S, clamp(rise));
      title = step(0.5, 0.95, rise);
    }
    runEye(dt);
    const a = eye.yaw * 0.11;
    const [x, z] = [S.cam[0] - S.look[0], S.cam[2] - S.look[2]];
    S.cam[0] = S.look[0] + x * Math.cos(a) - z * Math.sin(a);
    S.cam[2] = S.look[2] + x * Math.sin(a) + z * Math.cos(a);
    const drawn = flight.draw(S, calm ? 8 : time, dt);

    const first = app.begun && p < CUES.hint && !playing;
    if (app.begun) speak(CHAPTERS.find((c) => p >= c.from && p <= c.to) ?? null);
    $('#title').classList.toggle('on', app.begun && p < 0.0212);
    $('#hint').classList.toggle('off', !first);
    body.classList.toggle('first', first);
    far.style.transform = `scaleY(${along(p).toFixed(4)})`;
    if (app.engine.portrait) $('#along').style.transform = `scaleX(${p.toFixed(4)})`; // on this element only. On the whole page it would cost a pause every few seconds
    ending.set(app.begun && p > LOGO && !flight.on);
    put($('#hour'), clock(drawn.hour));
    return { S: drawn, night: isNight(drawn, CUES.nightPage), nightMenu: isNight(drawn, CUES.nightMenu) };
  },

  /** The big words in the landscape. They also run on other pages, so they can leave softly. */
  runWords(dt) {
    const { type, portrait } = app.engine;
    const here = app.mode === 'film' && !flight.on && !portrait;
    const show = (id, k) => {
      const t = type[id];
      if (!t) return;
      const now = t.material.uniforms.uShow;
      const want = here ? clamp(k) * 1.02 : 0;
      now.value = options.at ? want : follow(now.value, want, dt, 0.12);
      t.visible = now.value > 0.004;
    };
    for (const c of CHAPTERS) {
      const [from, to] = c.word ?? [c.from, c.to];
      show(c.id, Math.min((p - from) / 0.0084, (to - p) / 0.0048));
    }
    show('title', title * (1 - step(...CUES.title, p)));
  },
};
