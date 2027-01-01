// Finds the picture quality that suits this device. The six levels are in world/engine.js.
// Changing the level takes a moment, about as long as ten pictures. So it happens before the site opens, or while nothing moves.
import { app, breath, options } from '../app.js';

export const costs = []; // what was measured at the start, for testing

/** Before the site opens: shows the graphics card everything once, and measures how fast it is. still(p): one moment of the film. first: what is seen first. step(0 to 1): how far it is */
export async function warmUp(still, first, step) {
  const e = app.engine;
  const measure = (...at) => {
    const c = Math.max(...at.map((p) => e.cost(still(p))));
    costs.push(+c.toFixed(1));
    return c;
  };
  await e.compile();
  step(0.4);
  await breath();
  const start = measure(0.07);
  const weak = start > 90 && !options.at;
  if (weak) {
    e.setLevel(9); // a very weak device goes straight to the lightest picture
    measure(0.07);
  }
  const words = Object.values(e.type);
  const all = [0, 0.16, 0.26, 0.35, 0.4, 0.47, 0.55, 0.61, 0.73, 0.86].map(still);
  for (const [i, S] of all.entries()) {
    step(0.4 + 0.045 * i);
    for (const w of words) w.visible = true;
    e.draw(S, 8, 0.016);
    await breath();
  }
  for (const w of words) w.visible = false;
  if (!weak && !options.at) {
    // A lighter picture only where it really helps
    const until = performance.now() + 1500;
    let c = measure(0.07, 0.4);
    if (c > 11) c = Math.min(c, measure(0.07, 0.4)); // once can be bad luck, for example right after a refresh
    while (c > 11 && performance.now() < until) {
      const was = e.level;
      if (!e.setLevel(was + (c > 40 ? 2 : 1))) break;
      await breath();
      const now = measure(0.07, 0.4);
      if (now > c * 0.9) {
        e.setLevel(was);
        break;
      }
      c = now;
    }
  }
  step(0.9);
  for (const S of first) {
    e.draw(S, 8, 0.016);
    await breath();
  }
  step(1);
}

// ---------------------------------------------------------------- an even rhythm
// Fast screens show 120 or 144 pictures a second. Where that is too much, some come late and the movement stutters.
// Then every second one is left out on purpose: fewer pictures, but all of them on time.
let every = 1;
let count = 0;
let gaps = [];
let lastGap = 0;
let beat = 1 / 60; // the time between two pictures of this screen, in seconds

/** Called for every picture of the screen. False: leave this one out. */
export function due(ms, flat) {
  gaps.push(ms - lastGap);
  lastGap = ms;
  if (gaps.length === 60) {
    gaps.sort((a, b) => a - b);
    beat = gaps[7] / 1000;
    gaps = [];
    if (beat > 0.0105) every = 1; // a normal screen, or the window has moved to one
  }
  return flat || ++count % every === 0;
}

// ---------------------------------------------------------------- while the site runs
// Pictures can be late for other reasons: another program is busy, or the browser saves power because the window is in the background.
// So late pictures alone never change the quality. They only lead to a measurement, and that decides.
const PAUSE = 0.35; // seconds. A gap this long is no slow picture, the browser was doing something else
let times = [];
let since = 0;
let slow = 0; // how many times in a row it was too slow
let good = 0;
let wait = 5; // how long everything has to be fine before a better picture is tried. Longer after every try that failed
let patience = 2; // the same, before every picture is drawn again. Measuring takes a moment, and you would see that if it came back all the time
let lowest = 9; // lighter than this did not help

export function startWatching() {
  since = performance.now();
}

/** seconds: since the last picture. still: nothing moves right now, so a change would not be seen. S: what is on the screen */
export function watch(seconds, ms, still, S) {
  if (seconds > PAUSE) times = [];
  else times.push(seconds);
  const n = times.length;
  const all = times.reduce((a, b) => a + b, 0);
  if (n < 60 && !(n >= 12 && all > 2)) return;
  times.sort((a, b) => a - b);
  const middle = times[n >> 1];
  const late = times.filter((q) => q > beat * every * 1.6).length / n;
  times = [];
  if (options.at || ms - since < 900) return;
  if (beat < 0.0105 && every === 1 && late > 0.12) {
    every = 2;
    return;
  }

  const e = app.engine;
  const room = Math.max(12, beat * every * 850); // milliseconds one picture may take
  const bad = middle > 0.0195 || late > 0.15;
  slow = bad ? slow + 1 : 0;
  good = bad ? 0 : good + 1;
  // Lighter: while nothing moves, or at once if it really is too slow
  if (bad && e.level < lowest && (still || (middle > 0.028 && slow > 1))) {
    since = ms;
    const cost = Math.min(e.cost(S), e.cost(S));
    if (cost < room) return; // the device is fast enough, something else was in the way
    const level = e.level;
    e.setLevel(level + (cost > 60 ? 9 : 1));
    if (e.cost(S) > cost * 0.92) {
      e.setLevel(level);
      lowest = level;
    }
  }
  // Every picture again, if there is enough room for that
  if (every === 2 && good > patience && still) {
    good = 0;
    since = ms;
    if (e.cost(S) < beat * 800) every = 1;
    else patience *= 4;
  }
  // Better: only while nothing moves
  if (good > wait && still && e.level > e.best) {
    since = ms;
    good = 0;
    e.setLevel(e.level - 1);
    if (e.cost(S) > room) {
      e.setLevel(e.level + 1);
      wait *= 3;
    }
  }
}
