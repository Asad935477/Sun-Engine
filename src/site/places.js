// The places you can go. Every place has its own address (#plan, #turbine ...), so the back button works.
import { $, $$, app, calm, icon, nameOf } from '../app.js';
import { MACHINES, ORDER } from '../data/machines.js';
import { drawPage } from '../pages/facts.js';
import { filmPage } from '../pages/film.js';
import { machinePage } from '../pages/machine.js';
import { nowPage, tell } from '../pages/now.js';
import { planPage } from '../pages/plan.js';
import { endTour, tourPage } from '../pages/tour.js';
import { flight } from './flight.js';
import { softScroll } from './scroll.js';
import { sound } from './soundbutton.js';
import { resetTurn } from './turn.js';
import { wipe } from './wipe.js';

// Facts is flat paper: no camera, only drawings
const factsEl = $('#facts');
const facts = drawPage(factsEl, { calm });
const factsScroll = softScroll(factsEl);
let factsAt = 0; // how far it was scrolled when the tour started
$('.marks').innerHTML = ['steam', 'tower', 'tanks', 'dial', 'turbine', 'cooler', 'well', 'field']
  .map(
    (id) =>
      `<span>${icon(id).replace('<svg', '<svg class="solid"')}${icon(id).replace('<svg', '<svg class="drawn"')}</span>`,
  )
  .join('');
const factsPage = {
  enter(id, home, before) {
    factsScroll.stop();
    const back = before === 'tour'; // then everything is as you left it
    factsEl.scrollTop = back ? factsAt : 0;
    if (!back) facts.start();
  },
  leave() {
    factsAt = factsEl.scrollTop;
  },
  focus: (before) => $(before === 'tour' ? '#cut' : '#facts h2'),
  run(dt, time) {
    factsScroll.run(dt);
    facts.draw(dt, time);
    tell($('#livetime'), $('#livesay'), $('#livefull'));
    return {};
  },
};

// page: runs in every picture. el: its part of index.html. turn: you can drag the camera
const PLACES = {
  film: { page: filmPage, el: 'filmui', title: '' },
  plan: { page: planPage, el: 'plan', title: 'Plan' },
  now: { page: nowPage, el: 'now', title: 'Right now', turn: true },
  facts: { page: factsPage, el: 'facts', title: 'Facts', flat: true },
  tour: { page: tourPage, el: 'tour', title: 'What is real' }, // a part of Facts
};
for (const id of ORDER) PLACES[id] = { page: machinePage, el: 'room', title: nameOf(id), turn: true };

const body = document.body;
let home = 'film'; // where "Back" in a machine goes
let busy = false;
export function asked() {
  const id = location.hash.slice(1);
  if (id === 'tour' && app.mode !== 'facts' && app.mode !== 'tour') {
    history.replaceState(null, '', '#facts'); // the tour starts only from Facts
    return 'facts';
  }
  return id in PLACES ? id : 'film';
}
export const here = () => PLACES[app.mode].page;

export function show(id) {
  const before = app.mode;
  const from = PLACES[before];
  const to = PLACES[id];
  if (app.mode === 'film' || app.mode === 'plan') home = app.mode;
  from.page.leave?.();
  app.mode = id;
  body.dataset.at = id;
  sound.go(id);
  for (const el of new Set(Object.values(PLACES).map((q) => q.el))) $('#' + el).hidden = el !== to.el;
  document.documentElement.classList.toggle('still', id !== 'film');
  body.classList.toggle('turn', !!to.turn);
  resetTurn();
  to.page.enter?.(id, home, before);
  for (const a of $$('#bar nav a')) {
    if (a.hash === '#' + id || (a.hash === '#plan' && MACHINES[id]) || (a.hash === '#facts' && id === 'tour'))
      a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = to.title ? `${to.title}, Sun engine` : 'Sun engine';
  if (id !== 'film') (to.page.focus?.(before) ?? $(`#${to.el} h2`)).focus({ preventScroll: true });
}

/** Goes to the place in the address. Between two places in 3D the camera flies. Only the flat page closes the picture for a moment. */
export async function go() {
  if (busy || !app.begun || asked() === app.mode) return;
  if (!PLACES[asked()].flat && !PLACES[app.mode].flat) {
    app.hit('flight');
    flight.start();
    show(asked());
    return;
  }
  busy = true;
  const paper = [app.mode, asked()].every((id) => id === 'facts' || id === 'tour');
  await wipe(() => {
    flight.stop();
    show(asked());
  }, paper);
  busy = false;
  go(); // the address may have changed in between
}
addEventListener('hashchange', go);
addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || !app.begun || app.mode === 'film') return;
  if (app.mode === 'tour') endTour();
  else location.hash = MACHINES[app.mode] ? home : 'film';
});
