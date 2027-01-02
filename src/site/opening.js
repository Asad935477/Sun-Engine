// The opening, in two parts that never happen at the same time:
// 1. Loading. An ember gets hotter, step by step. Building the plant needs the whole computer, so nothing may have to move smoothly now.
// 2. The logo, in one gesture. A slash of light falls through the ember, the ember splits into the two halves of the mark, and the same cut opens the world just before sunrise.
//    The plant is not drawn while it is hidden.
import gsap from 'gsap';
import { $, app, breath, calm } from '../app.js';
import { halves, path } from './mark.js';
import { cutHalves, outside } from './wipe.js';

const box = $('#intro');
const high = () => (innerWidth / innerHeight < 0.9 ? 0.42 : 0.5);
const falling = gsap.parseEase('power2.in');
const soft = gsap.parseEase('sine.inOut');
const bursting = gsap.parseEase('expo.out');
const opening = gsap.parseEase('expo.inOut');
const part = (t, from, long) => Math.min(1, Math.max(0, (t - from) / long)); // how much of a step is done at the time t

// What happens while you wait. The numbers belong to step() in site/quality.js and main.js
const JOBS = [
  [0.1, 'Building the plant'],
  [0.4, 'Mixing light and shadow'],
  [0.84, 'Walking through it once'],
  [1, 'Testing your computer'],
];

// The shaders take most of the time, so they get most of the way
const SHARE = (d) => (d < 0.15 ? d : d < 0.4 ? 0.15 + (d - 0.15) * 2.4 : 0.75 + ((d - 0.4) / 0.6) * 0.25);

// ---------------------------------------------------------------- the times, in seconds
const FALL = 0.24; // the slash starts to fall. Before that the ember draws itself together
const HIT = FALL + 0.22; // it goes through the ember, and the halves burst out
const OPEN = 1.3; // the halves start to open
const END = OPEN + 1.2;

/** Works out all steps of a movement before it starts. The browser then plays it, and everything follows the same clock. look(t): how the thing looks at the time t. */
function play(el, look) {
  const n = Math.round(END * 60);
  const steps = Array.from({ length: n + 1 }, (_, i) => look((i / n) * END));
  return el.animate(steps, { duration: END * 1000, fill: 'both' }).finished;
}
const at = (seconds) => box.animate([], { duration: seconds * 1000 }).finished;

// ---------------------------------------------------------------- the pieces
function build() {
  const mark = $('#intromark');
  const size = mark.offsetWidth / 102;
  // the slash goes from the edge of the window at the top right to the edge at the bottom left
  const from = Math.min(innerWidth / 2, innerHeight * high()) / size;
  const to = Math.min(innerWidth / 2, innerHeight * (1 - high())) / size;
  for (const p of $('#ray').children) p.setAttribute('d', `M${from} ${-from}L${-to} ${to}`);
  return halves({ gap: 0, r: 26 }).map((h) => {
    mark.insertAdjacentHTML('beforeend', `<svg class="half" viewBox="-50 -50 100 100"><path d="${path(h)}"/></svg>`);
    return mark.lastElementChild;
  });
}

/** Waits until the pictures arrive evenly, but never longer than half a second. */
async function calmDown() {
  const until = performance.now() + 500;
  let last = performance.now();
  for (let good = 0; good < 5 && performance.now() < until; ) {
    await breath();
    const now = performance.now();
    good = now - last < 25 ? good + 1 : 0;
    last = now;
  }
}

/** work(step): everything that has to be ready, step(0 to 1) says how far it is. ready: starts the pictures of the plant, still hidden. open: called when the cut starts to open. */
export async function playOpening({ work, ready, open }) {
  const [a, b] = cutHalves(box, high());
  addEventListener('resize', () => box.isConnected && cutHalves(box, high()));
  const rings = build();
  const ember = $('#ember');
  const glow = $('#glow');
  const say = window.loading;
  await work((done) => say.work(SHARE(done), JOBS.find(([until]) => done < until)?.[1] ?? 'Sunrise'));
  ready();
  for (let i = 0; i < 3; i++) await breath(); // the first picture is there, behind the black halves
  if (calm) {
    box.remove();
    open();
    return;
  }
  app.covered = true;
  await calmDown();
  say.full();
  await new Promise((r) => setTimeout(r, 260)); // long enough to see that it is complete

  const u = $('#intromark').offsetWidth / 100;
  const d = outside();
  // The slash is 1 long. GSAP would round that to 0 or 1, and it would jump instead of fall
  for (const p of $('#ray').children) play(p, (t) => ({ strokeDashoffset: 1 - falling(part(t, FALL, 0.28)) }));
  play($('#ray'), (t) => ({ opacity: 1 - part(t, OPEN + 0.5, 0.3) }));
  for (const [i, ring] of rings.entries())
    play(ring, (t) => {
      const way = i ? -1 : 1;
      const out = bursting(part(t, HIT, 0.85));
      const gap = 2.5 * out + 190 * opening(part(t, OPEN, 1.2));
      const slide = 6.4 * out;
      return {
        transform: `translate(${way * (slide - gap) * u}px, ${-way * (slide + gap) * u}px) scale(${0.16 + 0.84 * out})`,
        opacity: t < HIT ? 0 : 1,
      };
    });
  // All the light runs into the ember
  play($('#mirrors'), (t) => {
    const k = falling(part(t, 0, FALL + 0.12));
    return { transform: `scale(${1 - 0.8 * k}) rotate(${-20 * k}deg)`, opacity: 1 - part(t, FALL - 0.06, 0.16) };
  });
  at(HIT).then(() => $('#mirrors').remove()); // nobody sees them any more, so they must not go on turning
  play($('#load'), (t) => ({ opacity: 1 - part(t, 0.05, 0.25) }));
  const together = (t) => 1 - 0.24 * soft(part(t, 0, HIT)) + 0.24 * bursting(part(t, HIT, 0.5));
  play(ember, (t) => ({ transform: `scale(${together(t) * (1 - falling(part(t, OPEN + 0.1, 0.4)))})` }));
  play($('.flash', ember), (t) => ({
    opacity: t < HIT ? 0.9 * falling(part(t, FALL, HIT - FALL)) : 1 - part(t, HIT, 0.45),
  }));
  play(glow, (t) => ({
    transform: `scale(${t < HIT ? together(t) : 0.76 + 1.1 * bursting(part(t, HIT, 0.9))})`,
    opacity: 1 - soft(part(t, HIT + 0.05, 0.8)),
  }));
  const moved = (way) => (t) => {
    const far = way * d * opening(part(t, OPEN, 1.2));
    return { transform: `translate(${far}px, ${far}px)` };
  };
  play(a, moved(-1));
  const over = play(b, moved(1));

  await at(OPEN - 0.1);
  app.covered = false;
  app.cutting = true;
  const touched = () => (app.cutting = false);
  for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll']) addEventListener(n, touched, { once: true, passive: true });
  await at(0.1);
  open();
  await over;
  app.cutting = false;
  box.remove();
}
