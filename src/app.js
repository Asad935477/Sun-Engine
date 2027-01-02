// What all parts of the site share: short helpers and the few things everybody has to know.
import { NAMES } from './data/names.js';
import { MARKS } from './data/marks.js';

export const $ = (q, el = document) => el.querySelector(q);
export const $$ = (q, el = document) => [...el.querySelectorAll(q)];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
/** Lets the browser breathe for one picture. Never waits long, even if no pictures come because the window is hidden. */
export const breath = () => Promise.race([nextFrame(), wait(50)]);

/** True for visitors who asked their device for less motion. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ?p=0.35 shows one moment of the film, ?quick skips the opening, ?debug puts window.site on the page, ?record writes down every freeze
const params = new URLSearchParams(location.search);
export const options = {
  at: params.get('p'),
  quick: params.has('p') || params.has('quick'),
  test: params.has('test'),
  record: params.has('record'),
  debug: ['p', 'quick', 'debug'].some((k) => params.has(k)),
};

export const app = {
  engine: null, // world/engine.js
  mode: 'film', // the place we are at: film, plan, now, real, facts, or the id of a machine
  begun: false, // the opening is over
  covered: false, // the opening hides the plant, so it is not drawn
  cutting: false, // the cut of the opening is moving, and nobody has touched anything yet
  hit: () => {}, // plays one short sound, set in site/soundbutton.js
};

export const icon = (id) =>
  `<svg viewBox="0 0 96 96" aria-hidden="true">${MARKS[id] ?? '<path d="M8 92V52H28V92ZM34 92V20H58V92ZM64 92V40H88V92Z"/>'}</svg>`;
export const nameOf = (id) => NAMES[id]?.[0];

/** Writes text only when it changed. */
export function put(el, text) {
  if (el.textContent !== text) el.textContent = text;
}
