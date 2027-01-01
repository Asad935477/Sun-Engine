// The page "Facts": flat text, and one small drawing for every fact. Every drawing shows the fact itself, so 50 Hz really has 50 waves.
import { MARKS } from '../data/marks.js';
import { stored } from '../world/state.js';
import { hour } from './now.js';

const { PI, sin, cos, tan, min, max, floor, hypot, atan2 } = Math,
  clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
  part = (t, i, n, over = 3) => clamp((t * (n + over) - i) / over),
  n1 = (v) => v.toFixed(1);
const oct = (x, y, r) => {
  const k = r * tan(PI / 8);
  return `M${n1(x - k)} ${n1(y - r)}H${n1(x + k)}L${n1(x + r)} ${n1(y - k)}V${n1(y + k)}L${n1(x + k)} ${n1(y + r)}H${n1(x - k)}L${n1(x - r)} ${n1(y + k)}V${n1(y - k)}Z`;
};
const blades = (x, y, r, a, n = 6) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const q = a + (i * 2 * PI) / n,
      p = (rr, s) => `${n1(x + cos(q + s) * rr)} ${n1(y + sin(q + s) * rr)}`;
    d += `M${p(r * 0.2, 0)}L${p(r * 0.94, -0.12)}L${p(r * 0.94, 0.42)}L${p(r * 0.42, 0.55)}Z`;
  }
  return d;
};
const wave = (x0, x1, y, amp, count, shift, points = 8) => {
  let d = '';
  const n = count * points;
  for (let i = 0; i <= n; i++)
    d += `${i ? 'L' : 'M'}${n1(x0 + ((x1 - x0) * i) / n)} ${n1(y - amp * sin((i / points) * 2 * PI + shift))}`;
  return d;
};

// Every drawing gets: t (0 to 1, how far it is drawn), s (seconds), x and y (the pointer, -1 to 1). It gives back the paths by class
// f: solid, h: hot, l: the line of light, t: thin, n: normal
const FIGS = {
  bawana: {
    h: 190,
    draw: ({ t, s }) => {
      let f = '',
        n = '',
        l = '';
      for (const b of [0, 1]) {
        const x = 78 + b * 164;
        for (const g of [0, 1]) {
          const gx = x - 36 + g * 72,
            k = part(t, b * 3 + g, 6);
          f += blades(gx, 44, 29 * k, s * 1.6);
          n += oct(gx, 44, 33 * k);
          // 19.5: there it meets the slanted edge of the lower fan
          l += `M${gx} ${n1(77)}V${n1(77 + 18 * k)}L${n1(gx + (g ? -1 : 1) * 19.5 * k)} ${n1(95 + 19.5 * k)}`;
        }
        const k = part(t, b * 3 + 2, 6);
        f += blades(x, 146, 29 * k, -s * 1.6);
        n += oct(x, 146, 33 * k);
      }
      return { l, f, n };
    },
  }, // two blocks: the heat of two gas turbines makes the steam for a third shaft
  heat: {
    h: 150,
    text: [
      [0, 142, '0 °C'],
      [(290 / 600) * 320, 142, '290'],
      [(565 / 600) * 320, 142, '565'],
    ],
    draw: ({ t }) => {
      const bar = (y, v) => {
        const w = ((320 * v) / 600) * t;
        return `M0 ${y}H${n1(w)}V${y + 32}L${n1(max(0, w - 12))} ${y + 44}H0Z`;
      };
      let n = '';
      for (let i = 0; i <= 12; i++) n += `M${n1((i * 320) / 12)} 118V${i % 2 ? 122 : 127}`;
      return { f: bar(6, 290), h: bar(62, 565), t: n };
    },
  },
  hours: {
    h: 150,
    draw: ({ t, s }) => {
      let h = '',
        n = '';
      for (let i = 0; i < 12; i++) {
        const x = 27 + (i % 6) * 53.2,
          y = 40 + floor(i / 6) * 70,
          k = part(t, i, 12);
        if (i < 10) h += oct(x, y, 23 * k * (1 + 0.02 * sin(s * 2 - i * 0.6)));
        else n += oct(x, y, 23 * k);
      }
      return { h, n };
    },
  }, // a night of twelve hours, ten of them out of the tank
  slope: {
    h: 190,
    draw: ({ t, s, x }) => {
      const a = (27 * PI) / 180,
        W = 250,
        H = W * tan(a),
        px = 20,
        py = 176,
        L = 300 * t,
        sx = px + cos(a) * 335,
        sy = py - sin(a) * 335,
        r = 5 + sin(s * 2.4) * 1.2,
        day = clamp(0.5 + x * 0.42, 0.06, 0.94) * PI;
      let arc = '';
      for (let i = 0; i <= 14; i++) {
        const q = ((a * i) / 14) * t;
        arc += `${i ? 'L' : 'M'}${n1(px + 74 * cos(q))} ${n1(py - 74 * sin(q))}`;
      }
      return {
        f: `M${px} ${py}H${n1(px + W * t)}V${n1(py - H * t)}Z`,
        t: `M${px} ${py}L${n1(px + cos(a) * L * 1.1)} ${n1(py - sin(a) * L * 1.1)}M0 ${py}H320`,
        n: `M${n1(sx - r)} ${n1(sy)}H${n1(sx + r)}M${n1(sx)} ${n1(sy - r)}V${n1(sy + r)}`,
        h: oct(145 - cos(day) * 128, 150 - sin(day) * 128, 9 * t),
        w: arc,
      };
    },
  }, // the long edge points at the star that never moves
  beat: {
    h: 130,
    text: [[0, 126, 'one second']],
    draw: ({ t, s }) => ({ n: wave(0, 320 * t, 50, 38, 50, -s * 2.4), t: 'M0 100V108H320V100' }),
  },
  strings: {
    h: 200,
    draw: ({ t, s, x, calm }) => {
      const N = 26,
        tw = calm ? 1.47 : 1.47 * t + x * 0.5 + sin(s * 0.5) * 0.1,
        R0 = 96,
        R1 = 64,
        p = (a, top) => {
          const r = top ? R1 : R0;
          return [160 + cos(a) * r, (top ? 22 : 176) + sin(a) * r * 0.16];
        };
      let l = '';
      for (let i = 0; i < N; i++)
        for (const d of [-1, 1]) {
          const a = (i / N) * 2 * PI + s * 0.06,
            u = p(a - (d * tw) / 2, 0),
            v = p(a + (d * tw) / 2, 1);
          l += `M${n1(u[0])} ${n1(u[1])}L${n1(v[0])} ${n1(v[1])}`;
        }
      let n = '';
      for (const top of [0, 1]) {
        for (let i = 0; i <= 48; i++) {
          const q = p((i / 48) * 2 * PI, top);
          n += `${i ? 'L' : 'M'}${n1(q[0])} ${n1(q[1])}`;
        }
      }
      return { t: l, w: n };
    },
  },
  stairs: {
    h: 190,
    draw: ({ t, s }) => {
      let f = '';
      const rows = 5;
      for (let r = 0; r < rows; r++) {
        const y = 34 + r * 33,
          count = 6 - r,
          w = 48,
          x0 = 160 - (count * w) / 2;
        for (let c = 0; c < count; c++) {
          const k = part(t, r * 2 + c * 0.5, 13),
            cx = x0 + (c + 0.5) * w;
          for (let q = 0; q < 4; q++) {
            const half = (22 - q * 5.6) * k;
            f += `M${n1(cx - half)} ${n1(y - q * 6.6)}H${n1(cx + half)}V${n1(y - q * 6.6 - 5.4)}H${n1(cx - half)}Z`;
          }
        }
      }
      const w = (s * 0.3) % 1;
      return {
        f,
        t: `M${n1(160 - 34 * w)} 184H${n1(160 + 34 * w)}M${n1(160 - 34 * ((w + 0.5) % 1))} 179H${n1(160 + 34 * ((w + 0.5) % 1))}`,
      };
    },
  },
  mirrors: {
    h: 132,
    aim: (s, pointer) => pointer ?? [160 + cos(s * 0.5) * 120, 64 + sin(s * 0.8) * 40],
    draw: ({ t, at: [tx, ty] }) => {
      let d = '',
        near = '';
      for (let r = 0; r < 16; r++)
        for (let c = 0; c < 40; c++) {
          const i = r * 40 + c;
          if (i > 640 * t) break;
          const px = 4 + c * 8,
            py = 6 + r * 8,
            a = atan2(ty - py, tx - px) + PI / 2,
            q = `M${n1(px - cos(a) * 3)} ${n1(py - sin(a) * 3)}L${n1(px + cos(a) * 3)} ${n1(py + sin(a) * 3)}`;
          if (hypot(tx - px, ty - py) < 26) near += q;
          else d += q;
        }
      return { n: d, l: near, h: oct(tx, ty, 5 * t) };
    },
  }, // 640 of them, all looking at one point
  // From here on they are only lines: this is the part that was imagined
  line: {
    h: 170,
    draw: ({ t, s }) => ({
      l: `M0 20L${n1(118 * min(1, t * 2))} ${n1(20 + 24 * min(1, t * 2))}`,
      dash: t > 0.5 ? 'M118 44V112C118 150 176 150 176 112S232 74 232 112S264 140 320 128' : '',
      n: 'M104 26H132V60H104ZM110 60L106 160H130L126 60M92 160H144',
      s,
    }),
  },
  size: {
    h: 180,
    draw: ({ t, s }) => {
      let n = '';
      const rotor = (x, y, k) => {
        let d = `M${n1(x)} ${n1(y)}H${n1(x + 262 * k)}`;
        for (let i = 0; i < 9; i++) {
          const cx = x + (18 + i * 27) * k,
            ry = (20 + i * 7) * k,
            rx = ry * 0.3;
          d += `M${n1(cx + rx)} ${n1(y)}A${n1(rx)} ${n1(ry)} 0 1 1 ${n1(cx - rx)} ${n1(y)}A${n1(rx)} ${n1(ry)} 0 1 1 ${n1(cx + rx)} ${n1(y)}`;
          for (let b = 0; b < 4; b++) {
            const a = s * 0.9 + i * 0.4 + (b * PI) / 4;
            d += `M${n1(cx - cos(a) * rx)} ${n1(y - sin(a) * ry)}L${n1(cx + cos(a) * rx)} ${n1(y + sin(a) * ry)}`;
          }
        }
        return d;
      };
      n = rotor(28, 88, 0.16 + 0.84 * t);
      return { n: rotor(2, 166, 0.16), t: n };
    },
  },
  day: {
    h: 180,
    draw: ({ t, s }) => {
      const R = 78 * t,
        a = s * 0.5;
      return {
        n: `M${n1(160 - R)} 90A${n1(R)} ${n1(R)} 0 0 1 ${n1(160 + R)} 90ZM${n1(160 - R)} 90A${n1(R)} ${n1(R)} 0 0 0 ${n1(160 + R)} 90`,
        t:
          Array.from({ length: 24 }, (_, i) => {
            const q = (i / 24) * 2 * PI;
            return `M${n1(160 + cos(q) * (R - (i % 6 ? 5 : 11)))} ${n1(90 + sin(q) * (R - (i % 6 ? 5 : 11)))}L${n1(160 + cos(q) * R)} ${n1(90 + sin(q) * R)}`;
          }).join('') +
          Array.from({ length: 23 }, (_, i) => {
            const y = 90 + (((i + 1) * 78) / 24) * t,
              w = Math.sqrt(max(0, R * R - (y - 90) ** 2));
            return i % 2 ? '' : `M${n1(160 - w)} ${n1(y)}H${n1(160 + w)}`;
          }).join(''),
        [sin(a) < 0 ? 'h' : 'n2']: oct(160 + cos(a) * 78, 90 + sin(a) * 78, 9 * t),
      };
    },
  }, // twelve hours light, twelve hours hatched
  ring: {
    h: 200,
    html: ['dial', 'tower', 'well']
      .map(
        (id, i) =>
          `<g class="m" transform="translate(${[88, 136, 184][i]} ${[94, 28, 94][i]}) scale(.5)">${MARKS[id]}</g>`,
      )
      .join(''),
    draw: ({ t }) => ({ n: oct(160, 100, 96 * t) + oct(160, 100, 88 * t) }),
  },
  loop: {
    h: 200,
    draw: ({ t, s }) => {
      const R = 58,
        cx = 170,
        cy = 126;
      let d = '',
        drops = '';
      const gap = 0.5;
      for (let i = 0; i <= 60; i++) {
        const a = -PI / 2 + gap + (((2 * PI - gap * 2) * i) / 60) * t;
        d += `${i ? 'L' : 'M'}${n1(cx + cos(a) * R)} ${n1(cy + sin(a) * R)}`;
      }
      for (let i = 0; i < 9; i++) {
        const q = (s * 0.16 + i / 9) % 1;
        drops += oct(cx + sin(i * 2.4 + q * 5) * (6 + q * 26), cy - R - q * 62, (1 - q) * 5.5 * t);
      }
      const a = -PI / 2 + gap + ((s * 0.7) % (2 * PI - gap * 2));
      return {
        w: d,
        f: drops,
        l: `M0 ${n1(cy - 58)}L${n1((cx - 48) * t)} ${n1(cy - 58 + 30 * t)}`,
        h: oct(cx + cos(a) * R, cy + sin(a) * R, 5 * t),
      };
    },
  }, // the sun comes in on the left, the steam goes out at the top
  today: {
    h: 150,
    text: [
      [0, 144, '00:00'],
      [160, 144, '12:00', 'middle'],
      [320, 144, '24:00', 'end'],
    ],
    draw: ({ t, s }) => {
      const now = hour() * t;
      const at = (h) => `${n1((h * 320) / 24)} ${n1(118 - 104 * stored(h))}`;
      const curve = (from, to) => {
        let d = '';
        for (let h = from; h < to; h += 0.25) d += `L${at(h)}`;
        return `${d}L${at(to)}`;
      };
      const [x, y] = at(now).split(' ').map(Number);
      return {
        h: `M0 118${curve(0, now)}V118Z${oct(x, y, (6 + sin(s * 2.4)) * t)}`,
        n: `M${at(now)}${curve(now, now + (24 - now) * t)}`,
        t: 'M0 118H320M0 118V124M80 118V124M160 118V124M240 118V124M320 118V124',
      };
    },
  }, // how full the hot tank is, over one day. Filled up to now
  waves: {
    h: 170,
    text: [
      [0, 12, '50 Hz'],
      [0, 68, '100 Hz'],
      [0, 124, '150 Hz'],
    ],
    draw: ({ t, s }) => ({
      n: [1, 2, 3].map((k, i) => wave(62, 62 + 258 * t, 26 + i * 56 - 18, 17, 3 * k, -s * 1.3 * k, 18)).join(''),
    }),
  },
};
const CLASS = { f: 'f', h: 'h', l: 'l', t: 't', n: '', n2: '', w: 'w', dash: 'l dash' };

export function drawPage(root, { calm = false } = {}) {
  const NS = 'http://www.w3.org/2000/svg',
    sheet = root.querySelector('.paper'),
    mouse = [0, 0],
    thread = root.querySelector('#thread'),
    way = thread.querySelector('path'),
    tip = thread.querySelector('.tip');
  let run = 0,
    long = 1,
    size = '',
    marks = [],
    shown = false;
  const figs = [...root.querySelectorAll('[data-fig]')].map((el) => {
    const F = FIGS[el.dataset.fig],
      svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 320 ${F.h}`);
    svg.innerHTML =
      (F.html ?? '') +
      (F.text ?? [])
        .map(([x, y, s, anchor = 'start']) => `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`)
        .join('');
    el.append(svg);
    return { el, F, svg, t: 0, x: 0, y: 0, paths: {}, still: false, at: null, v: [0, 0] };
  });
  addEventListener('pointermove', (ev) => {
    mouse[0] = ev.clientX;
    mouse[1] = ev.clientY;
  });
  // The line of light, on paper: it runs down beside the drawings, turns to each one at 45 degrees, and ends at the name
  function lay() {
    const base = sheet.getBoundingClientRect(),
      at = (q) => {
        const r = q.getBoundingClientRect();
        return [r.left - base.left, r.top - base.top, r.width, r.height];
      },
      a = figs.map((f) => at(f.el)),
      x = a[0][0] - 40,
      by = at(root.querySelector('.by')),
      top = at(root.querySelector('.lead'));
    let d = `M${base.width} ${top[1] - 60}L${x + 120} ${top[1] - 60}L${x} ${top[1] + 60}`;
    marks = a.map(([, y, , h]) => y + h / 2);
    for (const y of marks) d += `V${n1(y - 22)}L${n1(x + 22)} ${n1(y)}L${n1(x)} ${n1(y + 22)}`;
    const end = by[1] - 34;
    d += `V${n1(end - 60)}L${n1(x - 60)} ${n1(end)}H${n1(by[0] + 8)}`;
    way.setAttribute('d', d);
    long = way.getTotalLength();
    way.style.strokeDasharray = long;
  }
  /** The point f.at hangs on a spring. It swings after its goal and a little past it, so a new goal never makes it jump. */
  function swing(f, goal, stiff, dt) {
    f.at ??= [...goal];
    const step = min(dt, 0.05) / 4;
    for (let n = 0; n < 4; n++)
      for (const i of [0, 1]) {
        f.v[i] += ((goal[i] - f.at[i]) * stiff - f.v[i] * 0.8 * Math.sqrt(stiff)) * step;
        f.at[i] += f.v[i] * step;
      }
  }
  return {
    start() {
      run = 0;
      size = '';
      for (const f of figs) {
        f.t = 0;
        f.still = false;
      }
    },
    draw(dt, s) {
      const H = innerHeight,
        key = `${root.clientWidth} ${sheet.offsetHeight}`;
      if (key !== size) {
        size = key;
        shown = getComputedStyle(thread).display !== 'none';
        if (shown) lay();
      } // on a phone there is no room for the line
      if (shown) {
        const goal = clamp((root.scrollTop + H * 0.16) / max(1, sheet.offsetHeight - H * 0.84)) * long;
        run = calm ? long : run + (goal - run) * (1 - Math.exp(-dt * 5));
        way.style.strokeDashoffset = long - run;
        const q = way.getPointAtLength(run);
        tip.setAttribute('transform', `translate(${n1(q.x)} ${n1(q.y)})`);
      }
      for (const f of figs) {
        const r = f.el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > H) continue;
        if (calm) {
          if (f.still) continue;
          f.still = true;
          f.t = 1;
        } else if (r.top + r.height * 0.4 < H * 0.92) f.t = min(1, f.t + dt / 1.5);
        const over =
            mouse[0] > r.left - 30 && mouse[0] < r.right + 30 && mouse[1] > r.top - 30 && mouse[1] < r.bottom + 30,
          k = 1 - Math.exp(-dt * 6);
        f.x += ((over ? clamp(((mouse[0] - r.left) / r.width) * 2 - 1, -1, 1) : 0) - f.x) * k;
        f.y += ((over ? clamp(((mouse[1] - r.top) / r.height) * 2 - 1, -1, 1) : 0) - f.y) * k;
        if (f.F.aim) {
          const pointer = over && [((mouse[0] - r.left) / r.width) * 320, ((mouse[1] - r.top) / r.height) * f.F.h];
          swing(f, f.F.aim(calm ? 1.2 : s, pointer || null), over ? 70 : 16, dt);
        }
        const t = 1 - (1 - f.t) ** 3,
          out = f.F.draw({ t, s: calm ? 1.2 : s, x: f.x, y: f.y, at: f.at, calm });
        f.svg.style.opacity = f.t > 0 ? 1 : 0;
        for (const c in CLASS) {
          let p = f.paths[c];
          if (!(c in out) && !p) continue;
          if (!p) {
            p = f.paths[c] = document.createElementNS(NS, 'path');
            p.setAttribute('class', CLASS[c]);
            f.svg.append(p);
          }
          p.setAttribute('d', out[c] ?? '');
          if (c === 'dash') p.style.strokeDashoffset = -s * 22;
        }
      }
    },
  };
}
