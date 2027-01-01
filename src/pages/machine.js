// Inside a machine: its sliders, its numbers and its small task. What each machine does is in data/machines.js.
import { $, $$, app, nameOf, put } from '../app.js';
import { clamp, follow } from '../math.js';
import { NAMES } from '../data/names.js';
import { MACHINES, ORDER } from '../data/machines.js';
import { machineState } from '../world/state.js';
import { flight } from '../site/flight.js';
import { turn } from '../site/turn.js';

const el = $('#room');
let M; // the machine, from the table
let m = null; // everything that changes while you are here
let ui;

const slider = (c) => `
  <div>
    <label for="c-${c.key}"><span>${c.name}</span><output aria-hidden="true"></output></label>
    <input type="range" id="c-${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}">
  </div>`;
const tag = ([text]) => `
  <div class="tag" aria-hidden="true">
    <svg viewBox="0 0 56 40"><path d="M0 40L30 2H56"/><circle cx="0" cy="40" r="4"/></svg><span>${text}</span>
  </div>`;

function page(id, home) {
  const i = ORDER.indexOf(id);
  const last = ORDER[(i + ORDER.length - 1) % ORDER.length];
  const next = ORDER[(i + 1) % ORDER.length];
  const reads = M.read({ ...m, f: 0, T: 0, wide: 0, steps: 0, left: 1, h: m.h ?? 18 });
  return `
    <div class="head">
      <a class="back" href="#${home}">Back to the ${home === 'film' ? 'light' : 'plan'}</a>
      <p class="ja" lang="ja">${NAMES[id][1]}</p>
      <h2 tabindex="-1">${nameOf(id)}</h2>
      <p class="lead" id="about">${M.lead} <span>Drag to look around.</span></p>
      <button class="plain about" aria-expanded="false" aria-controls="about">What is it?</button>
    </div>
    <div class="desk">
      <div class="set">${M.controls.map(slider).join('')}</div>
      <p class="say"></p>
      <p class="sr" role="status"></p>
      <div class="reads">${reads.map(() => '<div><b></b><span></span></div>').join('')}</div>
      <div class="foot">
        ${M.apart ? '<button class="apart" aria-pressed="false">Take it apart</button>' : ''}
        <nav aria-label="Machines">
          <a href="#${last}" aria-label="Previous: ${nameOf(last)}">${nameOf(last)}</a>
          <a href="#${next}" aria-label="Next: ${nameOf(next)}">Next<span>: ${nameOf(next)}</span></a>
        </nav>
      </div>
    </div>
    ${M.tags.map(tag).join('')}`;
}

function connect(c) {
  const input = $('#c-' + c.key, el);
  const out = $('output', input.parentNode);
  const show = () => {
    m[c.key] = +input.value;
    const text = c.show(+input.value);
    out.textContent = text;
    input.setAttribute('aria-valuetext', text);
    input.style.setProperty('--at', ((input.value - c.min) / (c.max - c.min)) * 100);
  };
  input.addEventListener('input', () => {
    show();
    m.used = true;
    m.said = false;
    el.classList.add('used');
  });
  show();
}

function showTags(hide) {
  const e = app.engine;
  M.tags.forEach(([, at], i) => {
    const q = e.project(typeof at === 'function' ? at(m) : at);
    const inside = q.on && q.x > 0 && q.x < innerWidth && q.y > 90 && q.y < ui.floor - 4;
    const t = ui.tags[i];
    t.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
    t.classList.toggle('left', q.x > innerWidth * 0.76);
    t.classList.toggle('under', q.y < 130); // or the label would be behind the menu
    t.classList.toggle('off', hide || !inside);
  });
}

/** On a phone the machine stands in the middle of the free space between the title and the sliders. */
function measure(dt) {
  if (ui.count++ % 32 === 0) {
    const [head, desk] = [$('.head', el), $('.desk', el)];
    ui.floor = desk.offsetTop;
    ui.middle = (head.offsetTop + head.offsetHeight + ui.floor) / 2 / innerHeight - 0.5;
  }
  m.middle = follow(m.middle ?? ui.middle, ui.middle, dt, 0.2);
}

function showNumbers(dt) {
  M.read(m).forEach(([big, small], i) => {
    put(ui.reads[i][0], big);
    put(ui.reads[i][1], small);
  });
  // The line that reacts to you changes at most twice a second
  m.quiet = (m.quiet ?? 0) - dt;
  if (m.quiet < 0 || m.done !== m.was) {
    const text = M.say(m);
    if (ui.say.textContent !== text) {
      ui.say.textContent = text;
      m.quiet = 0.5;
    }
    if (m.used && (!m.said || !!m.done !== !!m.was)) {
      m.said = true;
      put(ui.read, text);
    }
  }
  ui.say.classList.toggle('done', !!m.done);
  if (m.done && !m.was) app.hit('done');
  m.was = !!m.done;
}

export const machinePage = {
  /** home: where "Back" goes, film or plan. */
  enter(id, home) {
    M = MACHINES[id];
    m = { id, apart: M.open ?? 0, apartGoal: M.open ?? 0, was: false };
    for (const c of M.controls) m[c.key] = c.value;
    M.start?.(m);
    el.classList.remove('used', 'told');
    el.innerHTML = page(id, home);
    M.controls.forEach(connect);
    m.set = (key, value) => {
      const input = $('#c-' + key, el);
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    $('.apart', el)?.addEventListener('click', (ev) => {
      const on = m.apartGoal < 0.99;
      m.apartGoal = on ? 1 : 0;
      ev.target.textContent = on ? 'Put it together' : 'Take it apart';
      ev.target.setAttribute('aria-pressed', on);
    });
    const about = $('.about', el); // only on a phone. Everywhere else the text is always there
    about.addEventListener('click', () => {
      about.setAttribute('aria-expanded', el.classList.toggle('told'));
      ui.count = 0;
    });
    ui = {
      reads: $$('.reads div', el).map((d) => [$('b', d), $('span', d)]),
      say: $('.say', el),
      read: $('.sr', el),
      tags: $$('.tag', el),
      floor: 0, // where the panel with the sliders starts
      count: 0,
    };
  },
  leave() {
    m = null;
    el.innerHTML = '';
  },
  get m() {
    return m;
  },
  run(dt, time) {
    measure(dt);
    m.apart = follow(m.apart, m.apartGoal, dt, 0.45);
    if (Math.abs(m.apartGoal - m.apart) < 0.001) m.apart = m.apartGoal;
    const base = M.open ?? 0;
    const more = M.apart ? clamp((m.apart - base) / Math.max(0.01, 1 - base)) : 0; // step back while it comes apart
    const S = machineState(m.id, M, m, { ...turn, zoom: turn.zoom * (1 + 0.32 * more) }, dt, app.engine);
    const drawn = flight.draw(S, time, dt);
    showNumbers(dt);
    showTags(flight.on || m.apart > base + 0.12);
    return { S: drawn };
  },
};
