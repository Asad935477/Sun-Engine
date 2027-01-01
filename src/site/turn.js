// Looking around: drag, the arrow keys and the wheel turn the camera in a machine and on "right now". On other pages the picture follows the mouse a little.
import { $, calm } from '../app.js';
import { clamp, follow } from '../math.js';

const film = $('#film');
const on = () => document.body.classList.contains('turn');
const goal = { yaw: 0, pitch: 0, zoom: 1 };
export const turn = { yaw: 0, pitch: 0, zoom: 1 };
let grab = null;

film.addEventListener('pointerdown', (ev) => {
  if (!on() || grab || ev.button) return;
  grab = [ev.clientX, ev.clientY, ev.pointerId];
  film.setPointerCapture(ev.pointerId);
});
film.addEventListener('pointermove', (ev) => {
  if (grab?.[2] !== ev.pointerId) return;
  goal.yaw -= (ev.clientX - grab[0]) * 0.005;
  goal.pitch = clamp(goal.pitch + (ev.clientY - grab[1]) * 0.004, -1.2, 1.2);
  grab = [ev.clientX, ev.clientY, ev.pointerId];
});
for (const n of ['pointerup', 'pointercancel'])
  film.addEventListener(n, (ev) => {
    if (grab?.[2] === ev.pointerId) grab = null;
  });
// Two fingers on a trackpad: the browser would enlarge the whole page like a photo, menu and all. Here only the camera zooms.
// The browser reports it as a wheel with Ctrl and small steps. A real mouse wheel with Ctrl makes large steps and still enlarges the page
const pinch = { zoom: 1 };
export const lens = { zoom: 1 };
const enlarged = () => (visualViewport?.scale ?? 1) > 1.01; // then the way back has to stay open
addEventListener(
  'wheel',
  (ev) => {
    if (!ev.ctrlKey) pinch.zoom = 1; // scrolling on puts the camera back
    if (!ev.ctrlKey || ev.deltaMode || Math.abs(ev.deltaY) > 50 || enlarged()) return;
    ev.preventDefault();
    const by = Math.exp(ev.deltaY * 0.008);
    if (on()) goal.zoom = clamp(goal.zoom * by, 0.45, 1.5);
    else pinch.zoom = clamp(pinch.zoom * by, 0.4, 1.25);
  },
  { passive: false },
);
for (const n of ['gesturestart', 'gesturechange'])
  addEventListener(n, (ev) => !enlarged() && ev.preventDefault(), { passive: false }); // Safari
addEventListener(
  'wheel',
  (ev) => {
    if (on() && !ev.ctrlKey) goal.zoom = clamp(goal.zoom * Math.exp(ev.deltaY * 0.0006), 0.6, 1.5);
  },
  { passive: true },
);
addEventListener('keydown', (ev) => {
  if (!on() || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.matches?.('input')) return;
  const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[ev.key];
  if (!step) return;
  ev.preventDefault();
  goal.yaw += step[0];
  goal.pitch = clamp(goal.pitch + step[1], -1.2, 1.2);
});

export function resetTurn() {
  Object.assign(goal, { yaw: 0, pitch: 0, zoom: 1 });
  Object.assign(turn, goal);
  pinch.zoom = 1;
}
/** Runs in every picture. drift: turns slowly by itself. */
export function runTurn(dt, drift = 0) {
  if (!grab && !calm) goal.yaw += dt * drift;
  for (const k in turn) turn[k] = follow(turn[k], goal[k], dt, 0.28);
  lens.zoom = follow(lens.zoom, pinch.zoom, dt, 0.16);
}

// The mouse without dragging
const aim = { yaw: 0, pitch: 0 };
export const eye = { yaw: 0, pitch: 0 };
addEventListener('pointermove', (ev) => {
  if (ev.pointerType !== 'mouse' || calm) return;
  aim.yaw = (0.5 - ev.clientX / innerWidth) * 0.3;
  aim.pitch = (ev.clientY / innerHeight - 0.5) * 0.12;
});
export function runEye(dt) {
  for (const k in eye) eye[k] = follow(eye[k], aim[k], dt, 0.33);
}
visualViewport?.addEventListener('resize', () => document.body.classList.toggle('enlarged', enlarged()));
