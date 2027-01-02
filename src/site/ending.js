// The end of the film: the plant seen from above jumps to the logo, on the beat and without any transition.
// The ring is still whole then. On the second sound the slash cuts it.
import gsap from 'gsap';
import { $, app, calm } from '../app.js';
import { drawMark } from './mark.js';
import { sound } from './soundbutton.js';

const mark = drawMark($('#endmark'));
let shown = false;

// How big the wall of the plant is on the screen, compared to the logo
function ringSize() {
  const { position, fov } = app.engine.camera;
  const px = ((41 / (position.y * Math.tan((fov * Math.PI) / 360))) * innerHeight) / 2;
  return px / (Math.min(innerHeight * 0.44, innerWidth * 0.7) * 0.44);
}

const CUT = 0.62; // seconds. The second sound of 'logo' in site/sound.js
gsap.set('#end svg', { xPercent: -50, yPercent: -50 });
const show = gsap
  .timeline({ paused: true })
  .set('#end', { autoAlpha: 1 }, 0)
  .set('#endmark', { scale: ringSize, y: () => innerHeight * 0.1 }, 0)
  .fromTo(
    '#endmark .ray',
    { strokeDashoffset: 850, strokeDasharray: '850 850' },
    { strokeDashoffset: 0, duration: 0.4, ease: 'power3.in' },
    CUT - 0.35, // so it is all the way through the ring at CUT. The gap must never open before the slash is there
  )
  .to(mark.now, { gap: 7, duration: 0.12, ease: 'power4.out', onUpdate: mark.set }, CUT)
  .to('#endmark', { scale: 1, y: 0, duration: 0.95, ease: 'expo.inOut' }, CUT + 0.23)
  .to(mark.now, { slide: 9, duration: 0.8, ease: 'expo.inOut', onUpdate: mark.set }, CUT + 0.23)
  .to(
    '#endmark .ray',
    { strokeDasharray: '120 2000', strokeDashoffset: -364, duration: 0.7, ease: 'expo.inOut' },
    CUT + 0.28,
  )
  .fromTo(
    '#end .word span',
    { yPercent: 140 },
    { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05 },
    CUT + 0.63,
  )
  .set('#after, #end .last', { autoAlpha: 1 }, CUT + 1.38);

let fading = null;
function clear() {
  fading?.kill();
  fading = null;
  show.pause(0);
  gsap.set('#end, #after, #end .last', { autoAlpha: 0 });
  mark.now.gap = mark.now.slide = 0;
  mark.set();
}

export const ending = {
  get shown() {
    return shown;
  },
  /** fade: the camera flies off, so the logo leaves softly. Otherwise it is gone at once. */
  set(on, fade = false) {
    if (on === shown) return;
    shown = on;
    document.body.classList.toggle('over', on);
    $('#filmui').inert = on;
    sound.logo(on);
    if (on) {
      clear();
      app.hit('logo');
      show.invalidate().play(0);
      if (calm) show.progress(1);
    } else if (fade && !calm) {
      show.pause();
      fading = gsap.to('#end', { autoAlpha: 0, duration: 0.6, ease: 'sine.inOut', onComplete: clear });
    } else clear();
  },
};
