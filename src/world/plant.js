// The plant. One unit is about ten metres. North is -z, east is +x, up is +y. The turbine is drawn bigger than life so you can fly through it.
import * as THREE from 'three';
import { Part, V, at, mul, TAU } from './parts.js';

export const LAT = (27 * Math.PI) / 180,
  WALL = 40,
  HOT = V(0, 20.2, 0),
  COOL = V(23, 0, 14),
  WELL = V(0, 0, 26),
  DIAL = V(-23, 0, 14),
  WATER = -6.2;
const up = (y, o, x) => new Part(V(0, y, 0), o, x),
  rest = (o, x) => new Part(V(), o, x);
export const hyper = (y) => 3.7 * Math.sqrt(1 + ((y - 11) / 6.82) ** 2); // the cooling tower: radius at height y

/** kits: a function that gives the set of materials for one machine, by its id. */
export function build(kits) {
  const root = new THREE.Group(),
    pieces = [],
    moving = {},
    add = (part, id) => {
      const g = part.build(kits(id));
      g.userData.id = id;
      root.add(g);
      pieces.push(g);
      return g;
    };
  const lump = (geometry, material, x, y, z, data = {}) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.userData = { out: V(), order: 0, y, ...data };
    root.add(m);
    pieces.push(m);
    return m;
  };

  // The wall, with a mark for every hour, buttresses, a walk on top and four gates
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU,
      gate = i % 3 === 0,
      w = TAU / 24 - (gate ? 0.03 : 0.006),
      part = rest(0)
        .tone(0.94)
        .arc(WALL, WALL + 1.3, 1.5, a - w, a + w, at(), 24, 10)
        .tone(0.8)
        .arc(WALL + 1.3, WALL + 2.1, 0.6, a - w, a + w, at(), 24)
        .tone(1);
    part.ringRail(WALL + 0.06, 1.5, at(), 22, a - w, a + w).ringRail(WALL + 1.24, 1.5, at(), 22, a - w, a + w);
    for (let k = -4; k <= 4; k++)
      part
        .tone(0.86)
        .box(
          0.22,
          1.25,
          0.34,
          at(
            Math.cos(a + (k * w) / 4.4) * (WALL - 0.1),
            0.62,
            Math.sin(a + (k * w) / 4.4) * (WALL - 0.1),
            0,
            -a - (k * w) / 4.4,
            0,
          ),
        );
    if (gate)
      for (const d of [-1, 1]) {
        const b = a + w * d,
          m = at(Math.cos(b) * (WALL + 0.65), 0, Math.sin(b) * (WALL + 0.65), 0, -b, 0);
        part
          .tone(1)
          .box(1.9, 3.6, 1.2, mul(m, at(0, 1.8, 0)))
          .tone(0.7)
          .box(2.1, 0.16, 1.4, mul(m, at(0, 3.68, 0)))
          .fine((q) => {
            for (let y = 0.6; y < 3.4; y += 0.5) q.line([V(-0.95, y, -0.6), V(-0.95, y, 0.6)], m);
          })
          .tone(0.35)
          .bare(0.04, 0.22, 0.7, mul(m, at(-0.96, 2.9, 0)));
      }
    add(part, 'wall');
  }

  {
    // 1. Sun clock. The sloped edge points at the pole of the sky, so its shadow moves evenly
    const X = DIAL.x,
      Z = DIAL.z,
      h = 8,
      base = h / Math.tan(LAT),
      foot = Z + base / 2,
      wall = up(0, 0.1)
        .tone(0.98)
        .prism(
          [
            [Z - base / 2, 0],
            [foot, 0],
            [Z - base / 2, h],
          ],
          1.3,
          at(X, 0, 0),
        );
    wall.fine((q) => {
      for (let i = 1; i < 60; i++) {
        const k = i / 60;
        q.line([V(X - 0.65, h * k, foot - base * k), V(X + 0.65, h * k, foot - base * k)]);
      }
    }, 0.4);
    wall
      .rail(Array.from({ length: 24 }, (_, i) => V(X - 0.62, (h * (i + 0.5)) / 24, foot - (base * (i + 0.5)) / 24)))
      .rail(Array.from({ length: 24 }, (_, i) => V(X + 0.62, (h * (i + 0.5)) / 24, foot - (base * (i + 0.5)) / 24)));
    for (const s of [-1, 1])
      for (const [z, y0, w, tall] of [
        [9.6, 0, 1.5, 2.9],
        [13, 0, 1.3, 2.1],
        [16.2, 0, 1.1, 1.3],
      ])
        wall
          .tone(0.42)
          .bare(0.05, tall, w, at(X + s * 0.64, tall / 2, z))
          .fine(
            (q) =>
              q.line([
                V(X + s * 0.67, 0, z - w / 2),
                V(X + s * 0.67, tall, z - w / 2),
                V(X + s * 0.67, tall, z + w / 2),
                V(X + s * 0.67, 0, z + w / 2),
              ]),
            0.7,
          );
    wall
      .tone(0.8)
      .box(13.5, 0.2, 2.6, at(X, 0.1, foot - 6))
      .tone(1);
    add(wall, 'dial');
    const turn = at(X, 5.3, foot - (base * 5.3) / h, -(Math.PI / 2 - LAT));
    for (const s of [0, 1]) {
      const q = new Part(V(s ? -5 : 5, 3, 0), 0.25),
        m = mul(turn, at(0, -0.95, 0)),
        a = s ? -Math.PI : -Math.PI / 2 + 0.13,
        b = s ? -Math.PI / 2 - 0.13 : 0;
      q.tone(1).arc(4.7, 5.7, 1.9, a, b, m, 36, 24);
      q.fine((l) => {
        for (let i = 0; i <= 90; i++) {
          const t = a + ((b - a) * i) / 90,
            r = i % 15 === 0 ? 1.9 : i % 5 === 0 ? 0.9 : 0.4;
          l.line([V(Math.cos(t) * 4.7, 0, Math.sin(t) * 4.7), V(Math.cos(t) * 4.7, r, Math.sin(t) * 4.7)], m);
        }
      }, 0.6);
      add(q, 'dial');
    }
  }

  // 3. Tower: six lengths of shaft, balconies, the two salt pipes, and the crown
  for (let i = 0; i < 6; i++) {
    const r = (k) => 1.35 - k * 0.6,
      y = i * 3.05,
      r0 = r(i / 6),
      r1 = r((i + 1) / 6),
      part = up(0, 0)
        .tone(i % 2 ? 0.9 : 0.97)
        .drum(r1, r0, 2.95, at(0, y, 0), { ribs: 16, rings: [0, 1] });
    part.fine((q) => {
      for (const k of [0.25, 0.5, 0.75]) q.circle(r0 + (r1 - r0) * k, y + 2.95 * k);
    }, 0.4);
    part.ladder(V(0, y + 0.05, r0 + 0.1), 2.85);
    for (const s of [-1, 1])
      part
        .tone(0.7)
        .bar(V(s * (r0 + 0.2), y, -0.1), V(s * (r1 + 0.2), y + 2.95, -0.1), 0.11, 8)
        .fine((q) => q.circle(0.17, 0, at(s * (r0 + 0.2), y + 0.1, -0.1), 10), 0.6);
    if (i % 2)
      part
        .tone(0.8)
        .drum(r0 + 0.62, r0 + 0.35, 0.12, at(0, y, 0), { ribs: 0 })
        .ringRail(r0 + 0.58, y + 0.12, at(), 20);
    if (!i)
      part
        .tone(0.86)
        .drum(1.9, 2.1, 0.5, at(), { ribs: 0 })
        .tone(0.35)
        .bare(0.5, 0.75, 0.06, at(0.6, 0.85, 1.28));
    add(part, 'tower');
  }
  {
    // The crown comes apart like the real ones: a collar, eight panels of pipes, and the cap. The hot middle stays where it is
    add(
      up(-3.4, 0.1)
        .tone(0.9)
        .drum(1.95, 1.6, 0.4, at(0, 18.2, 0), { ribs: 24 })
        .ringRail(1.92, 18.6, at(), 26),
      'tower',
    );
    for (let k = 0; k < 8; k++) {
      const mid = ((k + 0.5) / 8) * TAU,
        panel = new Part(V(Math.cos(mid) * 1.7, 0, Math.sin(mid) * 1.7), 0.2);
      for (let i = 0; i < 3; i++) {
        const a = ((k * 3 + i + 0.5) / 24) * TAU;
        panel
          .tone(0.75)
          .bar(V(Math.cos(a) * 1.5, 18.6, Math.sin(a) * 1.5), V(Math.cos(a) * 1.5, 21.9, Math.sin(a) * 1.5), 0.035, 5);
      }
      for (const y of [18.7, 19.4, 20.25, 21.1, 21.8])
        panel.line(
          Array.from({ length: 6 }, (_, i) =>
            V(
              Math.cos(((k + 0.06 + i * 0.176) / 8) * TAU) * 1.5,
              y,
              Math.sin(((k + 0.06 + i * 0.176) / 8) * TAU) * 1.5,
            ),
          ),
        );
      add(panel, 'tower');
    }
    const head = up(2.5, 0)
      .tone(0.9)
      .drum(1.75, 1.75, 0.4, at(0, 21.9, 0), { ribs: 24 })
      .ringRail(1.7, 22.3, at(), 24);
    head
      .tone(1)
      .drum(0.7, 0.9, 0.7, at(0, 22.3, 0), { ribs: 8, seg: 16 })
      .truss(V(0, 23, 0), V(0, 25.6, 0), 0.26, 8, 0.018)
      .truss(V(0.2, 23.1, 0), V(2.9, 24.1, 0.9), 0.2, 8, 0.016)
      .seg(V(2.9, 24.1, 0.9), V(2.9, 21.2, 0.9));
    add(head, 'tower');
    moving.fire = lump(new THREE.CylinderGeometry(1.34, 1.34, 3.2, 48), kits('tower').fire, 0, 20.25, 0, {
      id: 'tower',
    });
  }

  for (const s of [-1, 1]) {
    // 4. Salt tanks: foundation, shell with a winding stair, lid with pumps
    const m = (y) => at(s * 8, y, 7),
      base = up(0, 0).tone(0.8).drum(4.25, 4.5, 0.4, m(0), { ribs: 0 }).bolts(4.05, 0.42, 48, m(0), 0.1);
    for (let i = 0; i < 24; i++)
      base
        .tone(0.6)
        .bare(
          0.7,
          0.2,
          0.16,
          mul(m(0.1), at(Math.cos((i / 24) * TAU) * 4.5, 0, Math.sin((i / 24) * TAU) * 4.5, 0, (-i / 24) * TAU, 0)),
        );
    add(base, 'tanks');
    const shell = up(5.5, 0.25, { glass: true })
      .tone(0.97)
      .drum(3.6, 3.6, 3.3, m(0.4), { ribs: 32, open: true, seg: 64 });
    for (const y of [0.55, 1.1, 1.65, 2.2, 2.75]) shell.fine((q) => q.circle(3.6, y, m(0.4), 64), 0.6);
    shell.tone(0.75).spiral(3.62, 0.1, 3.3, s < 0 ? 0.6 : 2.4, s < 0 ? 3.1 : 4.9, m(0.4));
    add(shell, 'tanks');
    const lid = new Part(V(s * 7.6, 4.5, 0), 0)
      .tone(0.93)
      .drum(0.6, 3.75, 0.95, m(3.75), { ribs: 24, rings: [0, 0.33, 0.66, 1], seg: 64 })
      .ringRail(3.6, 3.85, at(s * 8, 0, 7), 44);
    lid.tone(0.8).drum(0.6, 0.6, 0.35, m(4.7), { ribs: 8, seg: 16 });
    for (let i = 0; i < 3; i++) {
      const a = -0.5 + i * 0.5 + (s > 0 ? Math.PI : 0),
        M = mul(m(4.1), at(Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5));
      lid
        .tone(0.65)
        .drum(0.24, 0.24, 0.9, M, { ribs: 6, seg: 14 })
        .drum(0.34, 0.34, 0.1, mul(M, at(0, 0.9, 0)), { ribs: 0, seg: 14 })
        .drum(0.16, 0.2, 0.4, mul(M, at(0, 1, 0)), { ribs: 4, seg: 10 });
    }
    add(lid, 'tanks');
    moving[s < 0 ? 'hot' : 'cold'] = lump(
      new THREE.CylinderGeometry(3.45, 3.45, 1, 64).translate(0, 0.5, 0),
      s < 0 ? kits('tanks').hot : kits('tanks').cold,
      s * 8,
      0.42,
      7,
      { id: 'tanks' },
    );
  }

  {
    // 5. Steam maker: tubes between two plates, in a steel frame, with the steam drum on top
    add(
      up(0, 0.1)
        .tone(0.8)
        .box(5.4, 0.3, 3.6, at(0, 0.15, 6.6)),
      'steam',
    );
    const tubes = up(4, 0.2, { glass: true });
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++)
        tubes.tone(0.9).drum(0.17, 0.17, 2.8, at(-1.8 + i * 0.6, 0.55, 5.7 + j * 0.6), { ribs: 3, seg: 10 });
    add(tubes, 'steam');
    const plates = up(6, 0.15)
      .tone(0.7)
      .box(4.5, 0.12, 2.7, at(0, 0.5, 6.6))
      .box(4.5, 0.12, 2.7, at(0, 3.4, 6.6))
      .box(4.5, 0.05, 2.7, at(0, 1.45, 6.6))
      .box(4.5, 0.05, 2.7, at(0, 2.45, 6.6));
    add(plates, 'steam');
    const frame = up(2, 0.05).tone(0.6);
    for (const x of [-2.6, 0, 2.6]) for (const z of [4.95, 8.25]) frame.box(0.14, 4.4, 0.14, at(x, 2.5, z));
    for (const y of [2.1, 4.7]) for (const z of [4.95, 8.25]) frame.box(5.3, 0.12, 0.12, at(0, y, z));
    for (const z of [4.95, 8.25])
      for (const s of [-1, 1])
        frame.bar(V(s * 2.6, 0.3, z), V(0, 2.1, z), 0.035, 4).bar(V(0, 2.1, z), V(s * 2.6, 4.7, z), 0.035, 4);
    frame
      .tone(0.75)
      .box(5.6, 0.06, 0.7, at(0, 2.13, 8.6))
      .rail(Array.from({ length: 12 }, (_, i) => V(-2.75 + i * 0.5, 2.16, 8.92)))
      .ladder(V(2.95, 0.3, 8.5), 4.6, V(0, 0, 0.14));
    add(frame, 'steam');
    add(
      up(8, 0.1)
        .tone(1)
        .drum(0.78, 0.78, 4.6, at(-2.3, 5.45, 6.6, 0, 0, -Math.PI / 2), {
          ribs: 12,
          rings: [0, 0.2, 0.4, 0.6, 0.8, 1],
          seg: 32,
        })
        .drum(0.35, 0.78, 0.4, at(2.3, 5.45, 6.6, 0, 0, -Math.PI / 2), { ribs: 12, seg: 32 })
        .drum(0.35, 0.78, 0.4, at(-2.3, 5.45, 6.6, 0, 0, Math.PI / 2), { ribs: 12, seg: 32 })
        .tone(0.7)
        .box(0.3, 0.7, 1.2, at(-1.4, 4.6, 6.6))
        .box(0.3, 0.7, 1.2, at(1.4, 4.6, 6.6))
        .pipe([V(-0.9, 3.5, 6.6), V(-0.9, 4.7, 6.6)], 0.12)
        .pipe([V(0.9, 3.5, 6.6), V(0.9, 4.7, 6.6)], 0.12)
        .pipe([V(0, 6.1, 6.6), V(0, 6.8, 6.6)], 0.1),
      'steam',
    );
  }

  {
    // 6. Turbine: nine rings of blades on one shaft, a cover in ribs, and the generator behind it
    const rotor = new THREE.Group();
    rotor.position.set(0, 2.1, 13);
    for (let i = 0; i < 9; i++) {
      const r = 0.7 + i * 0.15,
        x = -4.6 + i * 0.78,
        ring = new Part(V((i - 8) * 0.85, 0, 0), 0.2, { glass: true }),
        count = 22;
      ring.tone(0.8).drum(0.4, 0.4, 0.42, at(x - 0.21, 0, 0, 0, 0, -Math.PI / 2), { ribs: 6, seg: 24 });
      for (let k = 0; k < count; k++) {
        const a = (k / count) * TAU,
          m = mul(at(x, 0, 0, a), at(0, (r + 0.4) / 2, 0, 0, 0.62, 0));
        ring.tone(1).bare(0.045, r - 0.4, 0.2, m);
        ring.fine((q) => {
          const h = (r - 0.4) / 2;
          q.line([V(0, -h, -0.1), V(0, h, -0.1), V(0, h, 0.1), V(0, -h, 0.1)], m, true);
        }, 0.6);
      }
      ring
        .circle(r, 0, at(x, 0, 0, 0, 0, Math.PI / 2), 56)
        .fine((q) => q.circle(r + 0.03, 0.1, at(x, 0, 0, 0, 0, Math.PI / 2), 56), 0.5);
      const g = ring.build(kits('turbine'));
      g.userData.id = 'turbine';
      rotor.add(g);
      pieces.push(g);
    }
    rotor.add(
      new Part()
        .tone(0.7)
        .drum(0.17, 0.17, 13.4, at(-5.9, 0, 0, 0, 0, -Math.PI / 2), { ribs: 6, seg: 16 })
        .drum(0.45, 0.45, 0.2, at(2.9, 0, 0, 0, 0, -Math.PI / 2), { ribs: 12, seg: 24 })
        .build(kits('turbine')),
    );
    root.add(rotor);
    moving.rotor = rotor;
    const low = up(0, 0)
      .tone(0.82)
      .box(14.6, 0.3, 4.6, at(0.9, 0.85, 13));
    for (const x of [-5.8, -2.4, 1, 4.4, 7.6])
      for (const z of [11.2, 14.8]) low.tone(0.7).box(0.5, 0.7, 0.5, at(x, 0.35, z));
    for (const x of [-5.5, 2.45])
      low
        .tone(0.9)
        .box(0.45, 1.3, 1.9, at(x, 1.6, 13))
        .tone(0.6)
        .drum(0.55, 0.55, 0.5, at(x - 0.25, 2.1, 13, 0, 0, -Math.PI / 2), { ribs: 8, seg: 20 });
    low
      .rail(Array.from({ length: 28 }, (_, i) => V(-6.2 + i * 0.52, 1, 15.2)))
      .rail(Array.from({ length: 28 }, (_, i) => V(-6.2 + i * 0.52, 1, 10.8)))
      .ladder(V(8.35, 0, 12), 1.3, V(0, 0, 0.14));
    add(low, 'turbine');
    const gen = up(0, 0.1)
      .tone(0.95)
      .drum(1.35, 1.35, 3.6, at(3.5, 2.1, 13, 0, 0, -Math.PI / 2), { ribs: 24, rings: [0, 0.12, 0.88, 1], seg: 40 });
    for (let i = 0; i < 9; i++) gen.tone(0.75).box(0.12, 0.16, 1.5, at(3.9 + i * 0.35, 3.5, 13));
    gen
      .tone(0.85)
      .drum(0.7, 0.7, 0.9, at(7.1, 2.1, 13, 0, 0, -Math.PI / 2), { ribs: 12, seg: 24 })
      .box(1.1, 0.9, 1, at(5.3, 3.9, 13));
    for (let i = 0; i < 3; i++) gen.tone(0.6).drum(0.1, 0.13, 0.5, at(4.95 + i * 0.35, 4.35, 13), { ribs: 0, seg: 10 });
    add(gen, 'turbine');
    const cover = up(6, 0.1);
    for (let i = 0; i < 9; i++) {
      const r = 0.92 + i * 0.15,
        m = mul(at(-4.82 + i * 0.78, 2.1, 13, 0, 0, -Math.PI / 2), at(0, 0, 0, 0, Math.PI / 2, 0));
      cover.tone(0.95).arc(r, r + 0.12, 0.44, 0, Math.PI * 0.96, m, 24);
      for (const a of [0.02, Math.PI * 0.94])
        cover
          .tone(0.6)
          .bare(0.24, 0.4, 0.1, mul(m, at(Math.cos(a) * (r + 0.16), 0.22, Math.sin(a) * (r + 0.16), 0, -a, 0)));
    }
    add(cover, 'turbine');
    add(
      up(9, 0.05)
        .tone(0.9)
        .pipe([V(-3.4, 5.4, 9.4), V(-4.6, 5.4, 10.6), V(-5, 4.4, 12.4), V(-5, 3.1, 13)], 0.3, { flange: 1.2 })
        .pipe([V(0, 5.45, 7.4), V(-0.6, 5.5, 8.6), V(-3.4, 5.4, 9.4)], 0.3, { flange: 1.2 }),
      'turbine',
    );
    add(
      rest(0)
        .tone(0.7)
        .box(3.4, 0.62, 3.4, at(0.4, 0.31, 13)),
      'turbine',
    );
  }

  {
    // 7. Cooling tower: a hyperboloid. Curved everywhere, and yet every line on it is straight
    const { x: X, z: Z } = COOL,
      pt = (y, f, s) => {
        const k = ((y - 11) / 6.82) * s;
        return V(X + 3.7 * (Math.cos(f) - k * Math.sin(f)), y, Z + 3.7 * (Math.sin(f) + k * Math.cos(f)));
      },
      cuts = [1.7, 6.1, 10.6, 15];
    for (let i = 0; i < 3; i++) {
      const y0 = cuts[i],
        y1 = cuts[i + 1],
        band = up(2.5 + i * 4.5, 0.3 - i * 0.1, { glass: true }),
        side = Array.from(
          { length: 9 },
          (_, k) => new THREE.Vector2(hyper(y0 + ((y1 - y0) * k) / 8), y0 + ((y1 - y0) * k) / 8),
        );
      band
        .tone(0.97 - i * 0.02)
        .solid(
          new THREE.LatheGeometry([...side, ...side.map((v) => new THREE.Vector2(v.x - 0.16, v.y)).reverse()], 72),
          at(X, 0, Z),
        );
      for (const y of [y0, y1]) band.circle(hyper(y), y, at(X, 0, Z), 72);
      band.fine((q) => {
        for (let k = 0; k < 40; k++)
          for (const s of [-1, 1]) q.line([pt(y0, (k / 40) * TAU, s), pt(y1, (k / 40) * TAU, s)]);
      }, 0.55);
      if (i === 2)
        band
          .tone(0.8)
          .drum(hyper(15) + 0.4, hyper(15) + 0.1, 0.12, at(X, 14.95, Z), { ribs: 0, open: true, seg: 72 })
          .ringRail(hyper(15) + 0.38, 15.07, at(X, 0, Z), 48);
      add(band, 'skin');
    }
    const legs = up(0, 0.1)
      .tone(0.8)
      .arc(6.5, 7.1, 0.5, 0, TAU - 0.001, at(X, 0, Z), 72)
      .tone(0.6)
      .arc(0.01, 4.7, 0.25, 0, TAU - 0.001, at(X, 1.2, Z), 48);
    legs.fine((q) => {
      for (let r = 0.8; r < 4.7; r += 0.8) q.circle(r, 1.46, at(X, 0, Z), 48);
      for (let k = 0; k < 24; k++)
        q.line([V(X, 1.46, Z), V(X + Math.cos((k / 24) * TAU) * 4.7, 1.46, Z + Math.sin((k / 24) * TAU) * 4.7)]);
    }, 0.4);
    for (let k = 0; k < 24; k++) {
      const f = (k / 24) * TAU,
        h = ((k + 0.5) / 24) * TAU,
        R = hyper(1.7) - 0.08;
      for (const [u, v] of [
        [f, h],
        [h, f + TAU / 24],
      ])
        legs
          .tone(0.9)
          .bar(
            V(X + Math.cos(u) * 6.75, 0.5, Z + Math.sin(u) * 6.75),
            V(X + Math.cos(v) * R, 1.75, Z + Math.sin(v) * R),
            0.08,
            6,
          );
    }
    add(legs, 'cooler');
  }

  {
    // 8. Stepped well: a pyramid pressed into the ground, double stairs on every side
    const Z = WELL.z,
      N = 8,
      half = (i) => 7 - i * 0.72,
      H = 0.85,
      rim = up(1.2, 0).tone(1);
    for (const [w, d, x, z] of [
      [15.4, 0.7, 0, -7.35],
      [15.4, 0.7, 0, 7.35],
      [0.7, 14, -7.35, 0],
      [0.7, 14, 7.35, 0],
    ])
      rim.box(w, 0.35, d, at(x, 0.17, Z + z));
    for (const x of [-7.35, 7.35])
      for (const z of [-7.35, 7.35])
        rim
          .tone(0.9)
          .box(0.95, 1.5, 0.95, at(x, 0.75, Z + z))
          .tone(0.7)
          .box(1.15, 0.14, 1.15, at(x, 1.57, Z + z));
    add(rim, 'well');
    for (let i = 0; i < N; i++) {
      const a = half(i),
        b = half(i + 1),
        y = -i * H,
        part = new Part(V(0, -i * 1.2, 0), 0.02 * i);
      for (let s = 0; s < 4; s++) {
        const m = mul(at(0, y, Z), at(0, 0, 0, 0, (s * Math.PI) / 2, 0));
        part
          .tone(0.86)
          .box(a * 2, H, 0.12, mul(m, at(0, -H / 2, a + 0.06)))
          .tone(0.97)
          .box(a * 2, 0.12, a - b, mul(m, at(0, -H - 0.06, (a + b) / 2)));
        const w = 1.44,
          many = Math.floor((a * 2) / w);
        for (let k = 0; k < many; k++) {
          const x = (k - (many - 1) / 2) * w;
          for (let j = 0; j < 4; j++) {
            const M = mul(m, at(x, -H + H / 8 + (j * H) / 4, a - 0.15)),
              W = (w * (1 - j * 0.25) - 0.06) / 2;
            part.tone(1).bare(W * 2, H / 4, 0.3, M);
            part.fine(
              (q) => q.line([V(-W, -H / 8, -0.15), V(-W, H / 8, -0.15), V(W, H / 8, -0.15), V(W, -H / 8, -0.15)], M),
              0.5,
            );
          }
        }
      }
      add(part, 'well');
    }
    const pump = rest(0)
      .tone(0.95)
      .box(2.4, 1.7, 1.8, at(10.4, 0.85, 26))
      .tone(0.7)
      .box(2.7, 0.14, 2.1, at(10.4, 1.77, 26))
      .tone(0.35)
      .bare(0.7, 1, 0.05, at(10.4, 0.55, 26.92))
      .pipe([V(9.2, 0.6, 26), V(7.6, 0.75, 26), V(6.5, 0.2, 26), V(6.1, -2.2, 26)], 0.17);
    add(pump, 'well');
  }

  {
    // Power leaves the plant: switchyard, pylons, and the lines to the town
    const yard = rest(0)
      .tone(0.85)
      .box(8, 0.12, 5, at(31, 0.06, 2.6));
    for (let i = 0; i < 3; i++) {
      const x = 28.6 + i * 2.4;
      yard.tone(0.8).box(1.3, 1, 1, at(x, 0.7, 3.6));
      for (let k = 0; k < 6; k++) yard.tone(0.65).bare(0.06, 0.8, 0.3, at(x - 0.55 + k * 0.22, 0.7, 4.24));
      for (let k = -1; k <= 1; k++)
        yard
          .tone(0.55)
          .drum(0.05, 0.09, 0.55, at(x + k * 0.35, 1.2, 3.6), { ribs: 0, rings: [0, 0.33, 0.66, 1], seg: 8 });
    }
    for (const x of [27.6, 34.4]) yard.tone(0.7).truss(V(x, 0.1, 1.2), V(x, 3.6, 1.2), 0.3, 6, 0.022);
    yard.truss(V(27.6, 3.6, 1.2), V(34.4, 3.6, 1.2), 0.3, 12, 0.02).rail(
      Array.from({ length: 14 }, (_, i) => V(27.1 + i * 0.6, 0, 5.2)),
      { h: 0.5 },
    );
    add(yard, 'yard');
    const masts = [
        [31, 3.6, 1.2],
        [49, 6.2, 0],
        [64, 6.4, -2],
        [79, 6.6, -4],
        [92, 6.8, -5],
      ].map((q) => V(...q)),
      line = rest(0).tone(0.7);
    masts.forEach((q, i) => {
      if (!i) return;
      const f = V(q.x, 0, q.z);
      line.truss(f, V(q.x, q.y + 1.2, q.z), 0.55, 9, 0.03);
      for (const y of [q.y, q.y + 0.9]) line.bar(V(q.x, y, q.z - 1.6), V(q.x, y, q.z + 1.6), 0.05, 4);
    });
    for (let i = 0; i < masts.length - 1; i++)
      for (const z of [-1.5, 0, 1.5])
        line.fine(
          (q) =>
            q.line(
              Array.from({ length: 13 }, (_, k) => {
                const t = k / 12,
                  v = masts[i].clone().lerp(masts[i + 1], t);
                v.z += z;
                v.y -= Math.sin(t * Math.PI) * 1.1;
                return v;
              }),
            ),
          0.7,
        );
    add(line, 'yard');
  }

  const spots = [];
  for (let ring = 0; ring < 16; ring++) {
    const r = 13 + ring * 1.42,
      many = Math.floor((r * Math.PI * 0.98) / 1.75);
    for (let i = 0; i < many; i++) {
      const a = Math.PI + ((i + 0.5 + (ring % 2) * 0.25) / (many + 0.25)) * Math.PI;
      if (Math.abs(Math.cos(a) * r) > 0.9) spots.push(Math.cos(a) * r, 0, Math.sin(a) * r - 1.5);
    }
  }
  // Pipes on the ground. what: 0 hot salt, 1 steam, 2 water, 3 power, 4 cooler salt
  const path = (what, r, ...q) => ({ what, points: q.map((v) => V(...v)), r }),
    pipes = [
      path(0, 0.2, [1.5, 1, -0.1], [1.5, 0.45, 1.6], [-3, 0.45, 2.4], [-8, 0.45, 2.6], [-8, 0.7, 3.6]),
      path(4, 0.2, [8, 0.7, 3.6], [8, 0.45, 2.6], [3, 0.45, 2], [-1.5, 0.45, 1.4], [-1.5, 1, -0.1]),
      path(0, 0.16, [-4.4, 0.7, 7], [-3.4, 0.7, 7], [-2.2, 1.1, 6.6]),
      path(4, 0.16, [2.2, 1.1, 6.6], [3.4, 0.7, 7], [4.4, 0.7, 7]),
      path(1, 0.34, [2, 0.6, 14.7], [7, 0.55, 16.4], [12, 0.55, 16], [16.6, 0.8, 14.6]),
      path(2, 0.24, [18, 0.45, 19.5], [15, 0.45, 23.4], [12.6, 0.45, 25.4], [11.6, 0.7, 25.8]),
      path(2, 0.24, [9.4, 0.5, 27], [12, 0.45, 29], [18, 0.45, 26], [21, 0.6, 20.9]),
      path(2, 0.2, [9.2, 0.5, 25], [4, 0.45, 17.6], [-6.8, 0.45, 16.6], [-6.8, 0.45, 9.4], [-2.6, 0.7, 7.9]),
      path(3, 0, [8, 0.9, 12.6], [13, 0.12, 8.4], [21, 0.12, 4.4], [27, 0.12, 2.8]),
      path(3, 0, [7, 0.9, 12.4], [3.8, 0.12, 3.6], [1.6, 0.12, 1.4]),
      path(3, 0, [-6.4, 0.9, 13.8], [-12, 0.12, 14], [-17, 0.12, 14]),
    ];
  for (const q of pipes) if (q.r) add(rest(0).tone(0.72).pipe(q.points, q.r), 'pipes');
  return { root, pieces: join(root, pieces), moving, spots: new Float32Array(spots), pipes };
}

// Parts that never move are put together into bigger ones: the picture is the same, but there is less to do for every frame.
// The wall stays in four quarters, so the ones behind the camera can be left out
function join(root, pieces) {
  const heaps = new Map();
  const rest = pieces.filter((g) => {
    const still = g.isGroup && g.parent === root && g.userData.out.lengthSq() === 0 && g.position.lengthSq() === 0;
    if (!still) return true;
    const [first] = g.children;
    const p = first.geometry.attributes.position;
    const quarter = g.userData.id === 'wall' ? `${p.getX(0) > 0}${p.getZ(0) > 0}` : '';
    const key = g.userData.id + quarter + g.children.map((c) => c.material.uuid);
    heaps.set(key, [...(heaps.get(key) ?? []), g]);
    return false;
  });
  for (const [first, ...more] of heaps.values()) {
    rest.push(first);
    if (!more.length) continue;
    const joined = new Map(); // the two line drawings of a part share their geometry
    first.children.forEach((c, i) => {
      if (!joined.has(c.geometry)) {
        const all = [first, ...more].map((g) => g.children[i].geometry);
        const g = new THREE.BufferGeometry();
        for (const name in c.geometry.attributes) {
          const size = c.geometry.attributes[name].itemSize;
          const parts = all.map((q) => q.attributes[name].array);
          const out = new Float32Array(parts.reduce((n, q) => n + q.length, 0));
          let at = 0;
          for (const q of parts) {
            out.set(q, at);
            at += q.length;
          }
          g.setAttribute(name, new THREE.BufferAttribute(out, size));
        }
        joined.set(c.geometry, g);
      }
      c.geometry = joined.get(c.geometry);
    });
    for (const g of more) root.remove(g);
  }
  return rest;
}

// The land around it: hills with contour lines, open to the east and west so the sun can rise and set, and the town in the valley
const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  },
  noise = (x, y) => {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v);
    return (
      (hash(a, b) * (1 - s) + hash(a + 1, b) * s) * (1 - t) + (hash(a, b + 1) * (1 - s) + hash(a + 1, b + 1) * s) * t
    );
  };
export function height(x, z) {
  const r = Math.hypot(x, z),
    k = Math.min(1, Math.max(0, (r - 62) / 190)),
    low = Math.exp(-((Math.atan2(z, Math.abs(x)) / 0.42) ** 2));
  let h = 0,
    a = 1,
    f = 0.013;
  for (let i = 0; i < 5; i++) {
    h += (1 - Math.abs(noise(x * f + 40, z * f + 17) * 2 - 1)) * a;
    a *= 0.48;
    f *= 2.07;
  }
  return k * k * (3 - 2 * k) * (h - 0.72) * 46 * (1 - low * 0.9);
}
export function land(kit) {
  const RINGS = 46,
    SEG = 180,
    pts = [],
    part = new Part().tone(0.93),
    P = [],
    N = [],
    up = V(0, 1, 0);
  for (let i = 0; i <= RINGS; i++) {
    const r = 44 + (i / RINGS) ** 1.7 * 380;
    for (let j = 0; j <= SEG; j++) {
      const a = (j / SEG) * TAU,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      pts.push(V(x, Math.max(-0.02, height(x, z)) - 0.02, z));
    }
  }
  const tri = (a, b, c) => {
    const u = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (u.y < 0) {
      u.negate();
      [b, c] = [c, b];
    }
    for (const v of [a, b, c]) {
      P.push(v.x, v.y, v.z);
      N.push(u.x, u.y, u.z);
    }
    const lo = Math.min(a.y, b.y, c.y),
      hi = Math.max(a.y, b.y, c.y);
    for (let L = Math.ceil(lo / 2.4) * 2.4; L < hi; L += 2.4) {
      if (L < 0.4) continue;
      const cut = [];
      for (const [q, s] of [
        [a, b],
        [b, c],
        [c, a],
      ])
        if ((q.y - L) * (s.y - L) < 0) cut.push(q.clone().lerp(s, (L - q.y) / (s.y - q.y)));
      if (cut.length === 2) {
        part.w = Math.round(L / 2.4) % 5 ? 0.4 : 0.9;
        part.seg(cut[0], cut[1]);
      }
    }
  };
  for (let i = 0; i < RINGS; i++)
    for (let j = 0; j < SEG; j++) {
      const a = i * (SEG + 1) + j,
        b = a + SEG + 1;
      tri(pts[a], pts[b], pts[a + 1]);
      tri(pts[a + 1], pts[b], pts[b + 1]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  part.solid(g);
  const group = part.build({ ...kit, front: kit.land, back: kit.none });
  group.children.forEach((c) => {
    c.castShadow = false;
  });
  const town = new Part(),
    lamps = [];
  for (let i = 0; i < 330; i++) {
    const a = hash(i, 3) * TAU,
      r = Math.sqrt(hash(i, 7)) * 30,
      x = 118 + Math.cos(a) * r * 0.9,
      z = -4 + Math.sin(a) * r * 1.15,
      y = Math.max(0, height(x, z)),
      w = 0.9 + hash(i, 1) * 1.6,
      d = 0.9 + hash(i, 2) * 1.6,
      h = (0.5 + hash(i, 5) * 1.4) * (1 + 3 * Math.exp(-r / 9));
    town.w = 0.6;
    town.tone(0.8 + hash(i, 9) * 0.2).box(w, h, d, at(x, y + h / 2, z, 0, Math.round(hash(i, 4) * 3) * 0.4, 0));
    for (let k = 0; k < 3 + h * 2; k++)
      lamps.push(
        x - w / 2 - 0.06,
        y + 0.2 + hash(i, k + 20) * (h - 0.3),
        z + (hash(i, k + 50) - 0.5) * d,
        hash(i, k + 90),
      );
  }
  const homes = town.build({ ...kit, back: kit.none });
  homes.children.forEach((c) => {
    c.castShadow = false;
  });
  group.add(homes);
  return { group, lamps: new Float32Array(lamps) };
}
