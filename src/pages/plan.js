// The plan: the plant from straight above, with a name on a line for every machine.
import { $, $$, app, icon, nameOf } from '../app.js';
import { NAMED, ORDER, SPOT } from '../data/machines.js';
import { planState } from '../world/state.js';
import { flight } from '../site/flight.js';

const el = $('#plan');
$('ul', el).innerHTML = ORDER.map(
  (id) => `<li><a href="#${id}" data-id="${id}">${icon(id)}${nameOf(id)}</a></li>`,
).join('');
$('#leads').innerHTML = ORDER.map((id) => `<path id="lead-${id}"/>`).join('');
const links = $$('li a', el);
let star = null; // the machine the mouse is on
for (const a of links) {
  for (const n of ['pointerenter', 'focus']) a.addEventListener(n, () => (star = a.dataset.id));
  for (const n of ['pointerleave', 'blur']) a.addEventListener(n, () => (star = null));
}

export const planPage = {
  enter() {
    star = null;
  },
  run(dt, time) {
    const e = app.engine;
    const S = flight.draw(planState(e, star), time, dt);
    const list = e.portrait || innerWidth / innerHeight < 1.5 || e.low; // not enough room for names on both sides
    el.classList.toggle('list', list);
    el.classList.toggle('flying', flight.on);
    if (!list && !flight.on) this.lay();
    return { S };
  },
  lay() {
    const e = app.engine;
    const mid = e.project([0, 0, 0]);
    const R = e.project([42.1, 0, 0]).x - mid.x;
    for (const a of links) {
      const id = a.dataset.id;
      const [side, up] = NAMED[id];
      const spot = e.project([SPOT[id][0], 0, SPOT[id][2]]);
      const x = mid.x + side * (R + 22);
      const y = mid.y + up * R;
      const bend = spot.x + side * Math.abs(spot.y - y);
      a.style.transform = `translate(${x.toFixed(1)}px,${(y - 24).toFixed(1)}px)${side < 0 ? ' translateX(-100%)' : ''}`;
      const line = $('#lead-' + id);
      line.setAttribute('d', `M${x} ${y}H${bend}L${spot.x} ${spot.y}`);
      line.classList.toggle('on', star === id);
    }
  },
};
