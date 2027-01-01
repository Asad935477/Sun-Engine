// The sound button. The sound is on by default, but browsers stay silent until the first click, tap or key.
// Until then it waits, and the button shows that.
import { $, app } from '../app.js';
import { makeSound } from './sound.js';

let ctx;
let noise;
let loud = false;
let woke = -1e9;
let lastSet = 0;
const button = $('#sound');
const running = () => ctx?.state === 'running';

// Remembers the choice. A private window may not allow that
const kept = {
  get() {
    try {
      return localStorage.getItem('sound');
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      localStorage.setItem('sound', v);
    } catch {
      /* then it is only for this visit */
    }
  },
};

function show() {
  const on = loud && running();
  button.dataset.state = on ? 'on' : loud ? 'waiting' : 'off';
  button.setAttribute('aria-pressed', on);
  button.title = on ? 'Turn the sound off' : 'Turn the sound on';
  $('#begin + span').textContent = on ? 'or scroll' : 'with sound, or scroll';
}

/** Builds all sounds, still silent. That takes a moment, so it happens before the site opens. */
function build() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (ctx || !Context) return;
  ctx = new Context();
  noise = makeSound(ctx);
  ctx.addEventListener('statechange', show);
}
function set(on) {
  loud = on;
  if (on) build();
  if (on && !ctx) return;
  if (on) ctx.resume();
  noise?.level(on && !document.hidden ? 0.9 : 0, on ? 0.9 : 0.12);
  show();
}

for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])
  addEventListener(
    n,
    () => {
      if (!loud || !app.begun || running()) return;
      woke = performance.now();
      set(true);
    },
    { capture: true, passive: true },
  );
button.addEventListener('click', () => {
  if (loud && performance.now() - woke < 450) return; // this very click has just woken it up
  set(!loud);
  kept.set(loud ? 'on' : 'off');
});
document.addEventListener('visibilitychange', () => {
  if (loud && !document.hidden) ctx?.resume();
  noise?.level(loud && !document.hidden ? 0.9 : 0, 0.15);
});

export const heard = []; // the last short sounds, for testing
app.hit = (name) => {
  if (loud && running()) noise.hit(name);
  if (heard.push(name) > 50) heard.shift();
};

const SILENT = { fire: 0, steam: 0, boil: 0, spin: 0, town: 0, rays: 0 };
export const sound = {
  button,
  prepare: () => kept.get() !== 'off' && build(),
  begin: () => (kept.get() === 'off' ? show() : set(true)),
  turnOn() {
    set(true);
    kept.set('on');
  },
  /** Runs in every picture, but only changes something about 16 times a second. */
  run(ms, S, { mood, near }) {
    if (!loud || !running() || ms - lastSet < 60) return;
    lastSet = ms;
    noise.set(S ?? SILENT, mood, near);
  },
  get state() {
    return ctx?.state;
  },
};
