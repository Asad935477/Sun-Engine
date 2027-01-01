// Soft scrolling with the mouse wheel inside a page. Touch, keys and the scroll bar stay as the browser makes them.
import { clamp, spring } from '../math.js';
import { calm } from '../app.js';

export function softScroll(el) {
  const s = { y: 0, v: 0, goal: 0, on: false };
  s.stop = () => {
    s.on = false;
    s.v = 0;
  };
  /** Runs in every picture. */
  s.run = (dt) => {
    if (!s.on) return;
    if (Math.abs(el.scrollTop - s.y) > 3) return s.stop(); // somebody else moved the page
    spring(s, 'y', s.goal, 0.24, dt);
    if (Math.abs(s.goal - s.y) < 0.3 && Math.abs(s.v) < 4) {
      s.y = s.goal;
      s.on = false;
    }
    el.scrollTop = s.y;
  };
  if (calm) return s;
  el.addEventListener(
    'wheel',
    (ev) => {
      if (ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      if (!s.on) {
        s.y = s.goal = el.scrollTop;
        s.v = 0;
        s.on = true;
      }
      const unit = ev.deltaMode === 1 ? 32 : ev.deltaMode === 2 ? innerHeight : 1;
      s.goal = clamp(s.goal + ev.deltaY * unit, 0, el.scrollHeight - el.clientHeight);
    },
    { passive: false },
  );
  return s;
}
