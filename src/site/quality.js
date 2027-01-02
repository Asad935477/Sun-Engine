// Finds the picture quality that suits this device. The six levels are in world/engine.js.
// Changing the level takes a moment, about as long as ten pictures. So it happens before the site opens, or while nothing moves.
import { app, breath, options } from '../app.js';

export const costs = []; // what was measured at the start, for testing

/** Before the site opens: shows the graphics card everything once, and measures how fast it is. still(p): one moment of the film. first: what is seen first. step(0 to 1): how far it is */
export async function warmUp(still, first, step) {
  const e = app.engine;
  let start = 99;
  const measure = (...at) => {
    const c = Math.max(...at.map((p) => e.cost(still(p), start < 90 ? 3 : 1))); // three pictures together, because the clock of some browsers only knows whole milliseconds
    costs.push(+c.toFixed(1));
    return c;
  };
  await e.compile((k) => step(0.15 + 0.25 * k), breath);
  step(0.4);
  await breath();
  start = measure(0.07);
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
  // How fast is this screen? On a fast one (120 or 144 pictures a second) every second picture is enough, but then all of them on time
  const gap = [];
  await breath();
  for (let i = 0, a = performance.now(); i < 16; i++) {
    await breath();
    gap.push(performance.now() - a);
    a += gap[i];
  }
  gap.sort((a, b) => a - b);
  beat = gap[4] / 1000;
  const fast = beat < 0.0105;
  limit = fast ? beat * 1250 : 11; // milliseconds for one picture. The rest is for the browser and for other programs
  let cost = 99;
  if (!weak && !options.at) {
    // A lighter picture only where it really helps
    const until = performance.now() + 2000;
    let c = measure(0.07, 0.4);
    if (c > limit) c = Math.min(c, measure(0.07, 0.4)); // once can be bad luck, for example right after a refresh
    const was = e.level;
    for (let skip = 0; c > limit && performance.now() < until; ) {
      if (!e.setLevel(e.level + (c > 40 ? 2 : 1))) break;
      await breath();
      const now = measure(0.07, 0.4);
      if (now > c * 0.9) {
        // In a small window two levels can be the same size. So one more is tried before it goes back
        if (skip++) {
          e.setLevel(was);
          break;
        }
        continue;
      }
      c = now;
      skip = 0;
    }
    cost = c;
  }
  if (fast && cost > beat * ALL) every = 2; // from the first second on, and not after a second of stutter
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
let limit = 12;
const ALL = 600; // every picture is only drawn if one takes less than 60 % of the time. The browser needs the rest to put the page together
let shown = 0; // when the last one was drawn
let gaps = [];
let lastGap = 0;
let beat = 1 / 60; // the time between two pictures of this screen, in seconds

/** Called for every picture of the screen. False: leave this one out. */
export function due(ms, flat) {
  // Not for the lightest pictures: computers that need those often have no graphics chip at all, and waiting would cost them every second picture
  if (careful && !flat && app.engine.level <= LIGHT && app.engine.behind().pictures > 1) return false;
  gaps.push(ms - lastGap);
  lastGap = ms;
  if (gaps.length === 60) {
    gaps.sort((a, b) => a - b);
    beat = gaps[7] / 1000;
    gaps = [];
    if (beat > 0.0105) every = 1; // a normal screen, or the window has moved to one
  }
  // By the clock and not by counting: if the browser itself has just left one out, the next one is drawn at once
  if (!flat && every > 1 && ms - shown < beat * 1500) return false;
  shown = ms;
  return true;
}

// ---------------------------------------------------------------- while the site runs
// Pictures can be late for other reasons: another program is busy, or the browser saves power because the window is in the background.
// So late pictures alone never change the quality. They only lead to a measurement, and that decides.
const PAUSE = 0.35; // seconds. A gap this long is no slow picture, the browser was doing something else
let times = [];
let since = 0;
let slow = 0; // how many times in a row it was too slow
let good = 0;
const WAIT = 5; // how long everything has to be fine before a better picture is tried
let settled = false; // a better picture was too slow once. Every try stops the site for a moment, so there is no second one
let patience = 2; // the same, before every picture is drawn again. Measuring takes a moment, and you would see that if it came back all the time
let lowest = 9; // lighter than this did not help
let busy = false; // a measurement is running
const START = 2000; // milliseconds. So long the opening moves, and its pictures say nothing about the plant

// The graphics chip can fall far behind, because its memory is full or other programs need it. The browser goes on taking new pictures,
// and then the screen stands still until all of them are drawn. So from the first time on, the next picture waits until the chip is ready for it, and the pictures get lighter.
const LATE = 250; // milliseconds
const LIGHT = 3; // no lighter than this level because of it
let careful = false;
let looked = 0;
let counted = false; // one time behind counts once
function look() {
  const now = performance.now();
  const onTime = now - looked < 120; // if the page itself was busy, the sign may be back already and nobody has looked
  looked = now;
  const { pictures, ms } = app.engine.behind();
  if (!pictures) counted = false;
  if (ms < LATE || !onTime || counted || busy || document.hidden) return;
  counted = careful = settled = true;
  if (!options.at && app.engine.level < LIGHT) app.engine.setLevel(app.engine.level + 1);
  since = now;
}

export function startWatching() {
  since = performance.now() + START;
  setInterval(look, 40);
}

/** seconds: since the last picture. still: nothing moves right now, so a change would not be seen */
export function watch(seconds, ms, still) {
  if (busy || ms - since < 900) {
    times = [];
    return;
  }
  if (seconds > PAUSE) times = [];
  else times.push(seconds);
  const n = times.length;
  const all = times.reduce((a, b) => a + b, 0);
  if (n < 60 && !(n >= 12 && all > 2)) return;
  times.sort((a, b) => a - b);
  const middle = times[n >> 1];
  const late = times.filter((q) => q > beat * every * 1.6).length / n;
  times = [];
  if (options.at) return;
  if (beat < 0.0105 && every === 1 && late > 0.12) {
    every = 2;
    patience *= 4;
    return;
  }

  const e = app.engine;
  const room = Math.max(12, beat * every * 850); // milliseconds one picture may take
  const bad = middle > 0.0195 || late > 0.15;
  slow = bad ? slow + 1 : 0;
  good = bad ? 0 : good + 1;
  /** Measures, then decides. A try that did not help is taken back. */
  const measure = (then) => {
    busy = true;
    e.time((cost) => {
      busy = false;
      since = performance.now();
      then(cost);
    });
  };
  const level = e.level;
  // Lighter: while nothing moves, or at once if it really is too slow
  if (bad && level < lowest && (still || (middle > 0.028 && slow > 1)))
    measure((cost) => {
      if (cost < room) return; // the device is fast enough, something else was in the way
      e.setLevel(level + (cost > 60 ? 9 : 1));
      settled = true;
      measure((now) => {
        if (now <= cost * 0.92) return;
        e.setLevel(level);
        lowest = level;
      });
    });
  // Every picture again, if there is enough room for that
  else if (every === 2 && good > patience && still) {
    good = 0;
    measure((cost) => {
      if (cost < beat * ALL) every = 1;
      else patience *= 4;
    });
  }
  // Better: only while nothing moves
  else if (!settled && good > WAIT && still && level > e.best) {
    good = 0;
    e.setLevel(level - 1);
    measure((cost) => {
      if (cost <= limit) return;
      e.setLevel(level);
      settled = true;
    });
  }
}
