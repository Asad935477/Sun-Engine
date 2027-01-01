// Two black halves that meet at 45 degrees. The opening starts with them closed. Going to the flat page "Facts" closes and opens them once.
// Between Facts and the tour they are made of paper: it looks as if the page itself is cut and opens.
import gsap from 'gsap';
import { $, $$, app, calm, nextFrame } from '../app.js';

/** Cuts the two halves in box to the size of the window. high: where the middle is. */
export function cutHalves(box, high = 0.5) {
  const [a, b] = $$('i', box);
  const w = innerWidth + 2;
  const h = innerHeight + 2;
  const [x1, y1, x2, y2] = [w / 2 - w - h, h * high + w + h, w / 2 + w + h, h * high - w - h];
  // a reaches one pixel over the line, or a thin seam would show
  a.style.clipPath = `polygon(${x1 + 1}px ${y1 + 1}px,${x2 + 1}px ${y2 + 1}px,${x1}px ${y2}px)`;
  b.style.clipPath = `polygon(${x1}px ${y1}px,${x2}px ${y2}px,${x2}px ${y1}px)`;
  const line = $('b', box);
  if (line) line.style.width = Math.hypot(w, h) * 1.5 + 'px';
  return [a, b];
}
export const outside = () => (innerWidth + innerHeight) / 4 + 60;

/** Closes, lets you change the page, and opens again. */
export async function wipe(change, paper = false) {
  if (calm) return change();
  const box = $('#wipe');
  const [a, b] = cutHalves(box);
  const line = $('b', box);
  const d = outside();
  app.hit('cut');
  box.classList.toggle('paper', paper);
  gsap.set(box, { visibility: 'visible' });
  gsap.set(a, { x: -d, y: -d });
  gsap.set(b, { x: d, y: d });
  gsap.set(line, { scaleX: 0, opacity: 1, rotate: -45, xPercent: -50, yPercent: -50 });
  await gsap
    .timeline()
    .to([a, b], { x: 0, y: 0, duration: 0.42, ease: 'power3.in' }, 0)
    .to(line, { scaleX: 1, duration: 0.3, ease: 'power3.in' }, 0.14);
  change();
  for (let i = 0; i < 3; i++) await nextFrame(); // the new page is ready before it is shown
  await gsap
    .timeline()
    .to(a, { x: -d, y: -d, duration: 0.62, ease: 'expo.inOut' }, 0)
    .to(b, { x: d, y: d, duration: 0.62, ease: 'expo.inOut' }, 0)
    .to(line, { opacity: 0, duration: 0.25 }, 0.16);
  gsap.set(box, { visibility: 'hidden' });
}
