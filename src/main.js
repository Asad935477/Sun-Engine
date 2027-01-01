// Starts the site and runs every picture. A map of all files is in README.md.
import { $, $$, app, breath, calm, options, wait } from './app.js';
import { NAMES } from './data/names.js';
import { filmPage } from './pages/film.js';
import { machinePage } from './pages/machine.js';
import { nowPage } from './pages/now.js';
import { filmMood, machineMood } from './site/sound.js';
import { ending } from './site/ending.js';
import { flight } from './site/flight.js';
import { logo } from './site/mark.js';
import { playOpening } from './site/opening.js';
import { asked, go, here, show } from './site/places.js';
import { costs, due, startWatching, warmUp, watch } from './site/quality.js';
import { heard, sound } from './site/soundbutton.js';
import { runTurn } from './site/turn.js';
import { create } from './world/engine.js';

const body = document.body;
document.documentElement.dataset.ready = '';
$('#late')?.remove();
$('#home svg').innerHTML = logo();
try {
  app.engine = create($('#film'), { calm, names: NAMES });
} catch (err) {
  $('#nogl').hidden = false;
  $('#intro').remove();
  throw err;
}
filmPage.init();
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

// ---------------------------------------------------------------- every picture
let last = 0;
let drawn = null;
function tick(ms) {
  requestAnimationFrame(tick);
  const page = here();
  if (app.covered || !due(ms, page.flat)) return;
  const time = ms / 1000 + 8;
  const since = ms / 1000 - last;
  const dt = Math.min(0.05, since);
  last = ms / 1000;
  if (document.hidden) return;

  runTurn(dt, page.drift);
  filmPage.runWords(dt);
  const {
    S = null,
    night = S?.front > 0 && S.cut === null,
    nightMenu = night,
  } = page.run(dt, time, Math.min(0.12, since));
  drawn = S;
  body.classList.toggle('night', night);
  $('#bar').classList.toggle('night', nightMenu);
  body.classList.toggle('tall', app.engine.portrait);
  body.classList.toggle('low', app.engine.low);

  const film = app.mode === 'film';
  const [mood, near] = machineMood[app.mode] ?? [];
  sound.run(ms, S, film ? (ending.shown ? { mood: 'quiet', near: {} } : filmMood(filmPage.p)) : { mood, near });
  if (app.begun && S) watch(since, ms, !flight.on && (!film || (filmPage.resting && !ending.shown)), S);
}

// ---------------------------------------------------------------- the start
async function fonts() {
  const sheets = $$('link[data-font]').map((l) => l.media === 'all' || new Promise((r) => (l.onload = l.onerror = r)));
  await Promise.all(sheets);
  const japanese = Object.values(NAMES).map((n) => n[1]);
  await Promise.all([
    document.fonts.load('400 40px Nippo', 'Sun engine'),
    document.fonts.load('400 20px "IBM Plex Sans"'),
    document.fonts.load('400 20px "IBM Plex Sans JP"', japanese.join('')),
  ]);
}
const fontsReady = Promise.race([fonts(), wait(4000)]).catch(() => {}); // a slow font never stops the film

async function prepare(step = () => {}, measure = true) {
  await fontsReady;
  step(0.15);
  await breath();
  sound.prepare();
  await breath();
  app.engine.setType(app.engine.portrait);
  if (measure) await warmUp(filmPage.still, [0, 0.3, 0.6, 0.9].map(filmPage.dawn), step);
}
function begin() {
  app.begun = true;
  startWatching();
  sound.begin();
  body.classList.remove('wait', 'near');
  $('#bar').inert = $('main').inert = false;
  if (calm || app.mode !== 'film') filmPage.skipSunrise();
  if (asked() !== app.mode) go();
  else if (app.mode !== 'film') $(`section:not([hidden]) h2, article:not([hidden]) h2`)?.focus({ preventScroll: true });
}
function start() {
  $('#bar').inert = $('main').inert = true; // the texts are there, but nobody can use them before the cut opens
  body.classList.add('near');
  if (asked() !== 'film') show(asked());
  requestAnimationFrame(tick);
}

if (options.debug)
  window.site = {
    shot: filmPage.jump,
    time: nowPage.force,
    hits: heard,
    costs,
    flight,
    e: app.engine,
    get p() {
      return filmPage.p;
    },
    get m() {
      return machinePage.m;
    },
    get S() {
      return drawn;
    },
    get mode() {
      return app.mode;
    },
    sound: () => sound.state,
  };

if (options.quick) {
  await prepare(undefined, options.test);
  $('#intro').remove();
  filmPage.skipSunrise();
  if (options.at) filmPage.jump(+options.at);
  start();
  begin();
} else await playOpening({ work: prepare, ready: start, open: begin });
