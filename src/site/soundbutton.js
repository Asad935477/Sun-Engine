// The two buttons: Sound for everything, Music only for the music. Both are on by default, but browsers stay silent until the first click, tap or key.
// Until then it waits, and the button shows that.
import { $, app } from '../app.js';
import { makeMusic } from './music.js';
import { makeSound } from './sound.js';

let ctx;
let noise;
let music;
let loud = false;
let woke = -1e9;
let lastSet = 0;
const button = $('#sound');
const note = $('#music');
const running = () => ctx?.state === 'running';

// Remembers the choice. A private window may not allow that
const kept = {
  get(what) {
    try {
      return localStorage.getItem(what);
    } catch {
      return null;
    }
  },
  set(what, v) {
    try {
      localStorage.setItem(what, v);
    } catch {
      /* then it is only for this visit */
    }
  },
};

let withMusic = kept.get('music') !== 'off';

function show() {
  const on = loud && running();
  button.dataset.state = on ? 'on' : loud ? 'waiting' : 'off';
  button.setAttribute('aria-pressed', on);
  button.title = on ? 'Turn the sound off' : 'Turn the sound on';
  const playing = loud && withMusic;
  note.dataset.state = !playing ? 'off' : on ? 'on' : 'waiting';
  note.setAttribute('aria-pressed', playing && on);
  note.title = playing ? 'Turn the music off' : 'Turn the music on';
  $('#begin + span').textContent = on ? 'or scroll' : 'with sound, or scroll';
}

/** Builds all sounds, still silent. That takes a moment, so it happens before the site opens. */
function build() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (ctx || !Context) return;
  ctx = new Context();
  noise = makeSound(ctx);
  music = makeMusic(ctx);
  ctx.addEventListener('statechange', () => {
    setMusic();
    show();
  });
}
function setMusic() {
  if (!ctx) return;
  const on = loud && withMusic;
  if (on && app.begun) music.load().then(() => noise.tune(loud && withMusic && music.ready));
  noise.tune(on && music.ready);
  music.set(on && running() && !document.hidden);
}
function set(on) {
  loud = on;
  if (on) build();
  if (on && !ctx) return;
  if (on) ctx.resume();
  noise?.level(on && !document.hidden ? 0.9 : 0, on ? 0.9 : 0.12);
  setMusic();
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
  kept.set('sound', loud ? 'on' : 'off');
});
note.addEventListener('click', () => {
  if (loud && withMusic && performance.now() - woke < 450) return;
  withMusic = !(loud && withMusic);
  kept.set('music', withMusic ? 'on' : 'off');
  if (withMusic && !loud) {
    set(true); // music needs the sound
    kept.set('sound', 'on');
  } else setMusic();
  show();
});
document.addEventListener('visibilitychange', () => {
  if (loud && !document.hidden) ctx?.resume();
  noise?.level(loud && !document.hidden ? 0.9 : 0, 0.15);
  setMusic();
});

export const heard = []; // the last short sounds, for testing
app.hit = (name) => {
  if (loud && running() && !(name === 'logo' && withMusic && music.ready)) noise.hit(name); // with music, the logo has its own hit
  if (heard.push(name) > 50) heard.shift();
};

const SILENT = { fire: 0, steam: 0, boil: 0, spin: 0, town: 0, rays: 0 };
export const sound = {
  buttons: [button, note],
  prepare: () => kept.get('sound') !== 'off' && build(),
  begin: () => (kept.get('sound') === 'off' ? show() : set(true)),
  turnOn() {
    set(true);
    kept.set('sound', 'on');
  },
  /** The logo appears (true) or goes away. */
  logo: (on) => (on ? music?.finish() : music?.again()),
  /** The music sounds different in every place. */
  go: (id) => music?.go(id),
  /** The music follows the film. p: the moment of it. */
  play: (p) => loud && running() && music?.run(p),
  /** Runs in every picture, but only changes something about 16 times a second. */
  run(ms, S, { mood, near }) {
    if (!loud || !running() || ms - lastSet < 60) return;
    lastSet = ms;
    noise.set(S ?? SILENT, mood, near);
  },
  /** Gives the memory back. */
  free: () => ctx?.close(),
  get state() {
    return ctx?.state;
  },
  get music() {
    return music?.state;
  },
  get parts() {
    return { ctx, noise, music };
  }, // for testing
};
