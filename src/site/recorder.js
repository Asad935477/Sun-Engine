// ?record: finds out what stops when the site freezes, and shows it in a small window to copy.
// Three clocks run next to each other: the pictures, the page itself, and a second thread. Which of them stand still tells where the problem is.
import { app } from '../app.js';
import { filmPage } from '../pages/film.js';
import { sound } from './soundbutton.js';

const LONG = 120; // milliseconds without a picture that count as a freeze

export function record() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:12px;top:90px;z-index:99;width:400px;padding:12px;background:#0b0d0e;color:#e8e8e4;font:13px/1.45 monospace';
  box.innerHTML = '<b>Recording freezes</b><pre style="margin:8px 0;white-space:pre-wrap;max-height:40vh;overflow:auto">none yet</pre><p style="margin:0 0 8px">Please take no screenshots, they stop the site too.</p><button style="background:#e8e8e4;color:#0b0d0e;padding:6px 12px;font:inherit">Copy</button>';
  document.body.append(box);
  const pre = box.querySelector('pre');
  const gl = app.engine.renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const head = `${navigator.userAgent.match(/(Firefox|Edg|Chrome|Safari)\/[\d.]+/)?.[0]} ${innerWidth}x${innerHeight}@${devicePixelRatio} ${gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}`;
  const list = [];
  const write = (line) => {
    list.push(`${(performance.now() / 1000).toFixed(1)} s  ${line}`);
    pre.textContent = list.slice(-40).join('\n');
  };
  box.querySelector('button').onclick = (ev) => {
    navigator.clipboard.writeText([head, ...list].join('\n'));
    ev.target.textContent = 'Copied';
    setTimeout(() => (ev.target.textContent = 'Copy'), 1200);
  };

  let page = performance.now(); // the page
  let pageGap = 0;
  setInterval(() => {
    const now = performance.now();
    pageGap = Math.max(pageGap, now - page);
    page = now;
  }, 20);
  // Things that are not the fault of the site: another window in front, like the screenshot tool
  let away = -1e9;
  const note = (what) => {
    away = performance.now();
    write(what);
  };
  addEventListener('blur', () => note('another window is in front'));
  addEventListener('focus', () => note('the site is in front again'));
  document.addEventListener('visibilitychange', () => note(document.hidden ? 'the site is covered' : 'the site is visible again'));

  // A sign goes to the graphics chip after a picture. How long until it comes back tells if the chip itself is late
  let sign = null;
  let sent = 0;
  let chip = 0;
  let pictures = 0;
  const askChip = () => {
    pictures = Math.max(pictures, app.engine.behind().pictures);
    if (!sign) return;
    const back = gl.getSyncParameter(sign, gl.SYNC_STATUS) === gl.SIGNALED;
    chip = Math.max(chip, performance.now() - sent);
    if (!back) return;
    gl.deleteSync(sign);
    sign = null;
  };
  setInterval(askChip, 20);

  let threadGap = 0; // the second thread
  const code = 'let l=performance.now();setInterval(()=>{const n=performance.now();if(n-l>80)postMessage(n-l);l=n},20)';
  new Worker(URL.createObjectURL(new Blob([code]))).onmessage = (ev) => (threadGap = Math.max(threadGap, ev.data));

  const canvas = app.engine.renderer.domElement;
  for (const n of ['webglcontextlost', 'webglcontextrestored']) canvas.addEventListener(n, () => write(n === 'webglcontextlost' ? 'GRAPHICS DRIVER STOPPED' : 'graphics driver is back'));
  let last = performance.now();
  let level = app.engine.level;
  const tick = () => {
    const now = performance.now();
    const gap = now - last;
    last = now;
    if (app.engine.level !== level) write(`quality ${level} -> ${(level = app.engine.level)}`);
    if (!sign && !gl.isContextLost()) {
      sign = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      sent = now;
      gl.flush();
    }
    if (gap > LONG && !document.hidden && !document.body.classList.contains('wait')) {
      const where = `film ${filmPage.p.toFixed(3)}, ${app.mode}, music ${sound.music}`;
      // The messages of the two other clocks arrive a little later
      setTimeout(() => {
        const who = threadGap > gap * 0.5 ? 'the whole browser stood still' : pageGap > gap * 0.5 ? 'the page was busy' : 'only the pictures stopped';
        const other = away > now - gap - 300 ? ' ANOTHER WINDOW was in front.' : '';
        write(`NO PICTURE for ${gap.toFixed(0)} ms: ${who}. The graphics chip needed up to ${chip.toFixed(0)} ms.${other} ${pictures} pictures were waiting. ${where}`);
        threadGap = pageGap = chip = pictures = 0;
      }, 120);
    } else if (gap < 40 && now % 1000 < 10) threadGap = pageGap = chip = pictures = 0;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
