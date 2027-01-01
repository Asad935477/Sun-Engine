// Tools for building machines. Every piece is made twice at the same time: as a solid, and as clean lines.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
export const mul = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);
export const TAU = Math.PI * 2;
const p = V(),
  n = V(),
  nm = new THREE.Matrix3(),
  ONE = new THREE.Matrix4(),
  UP = V(0, 1, 0);

export class Part {
  // out: where it goes when the plant comes apart. order: later pieces leave later. glass: disappears at night instead of turning black
  constructor(out = V(), order = 0, { glass = false } = {}) {
    this.data = { out, order };
    this.glass = glass;
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.lin = [];
    this.wei = [];
    this.w = 1;
    this.t = 1;
  }
  fine(draw, w = 0.35) {
    const old = this.w;
    this.w = w;
    draw(this);
    this.w = old;
    return this;
  } // lines of lower rank
  tone(t) {
    this.t = t;
    return this;
  }
  solid(geometry, m = ONE) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry,
      a = g.attributes.position,
      b = g.attributes.normal;
    nm.getNormalMatrix(m);
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(m);
      n.fromBufferAttribute(b, i).applyMatrix3(nm).normalize();
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(this.t, this.t, this.t);
    }
    geometry.dispose();
    return this;
  }
  seg(a, b) {
    this.lin.push(a.x, a.y, a.z, b.x, b.y, b.z);
    this.wei.push(this.w, this.w);
    return this;
  }
  line(points, m = ONE, closed = false) {
    const q = m === ONE ? points : points.map((v) => v.clone().applyMatrix4(m));
    for (let i = 0; i < q.length - (closed ? 0 : 1); i++) this.seg(q[i], q[(i + 1) % q.length]);
    return this;
  }
  circle(r, y = 0, m = ONE, seg = 64, a0 = 0, a1 = TAU) {
    const full = a1 - a0 >= TAU - 1e-6;
    return this.line(
      Array.from({ length: seg + (full ? 0 : 1) }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / seg;
        return V(Math.cos(a) * r, y, Math.sin(a) * r);
      }),
      m,
      full,
    );
  }
  box(w, h, d, m = ONE) {
    this.solid(new THREE.BoxGeometry(w, h, d), m);
    const [x, y, z] = [w / 2, h / 2, d / 2];
    for (const s of [-y, y]) this.line([V(-x, s, -z), V(x, s, -z), V(x, s, z), V(-x, s, z)], m, true);
    for (const [a, b] of [
      [-x, -z],
      [x, -z],
      [x, z],
      [-x, z],
    ])
      this.line([V(a, -y, b), V(a, y, b)], m);
    return this;
  }
  bare(w, h, d, m = ONE) {
    return this.solid(new THREE.BoxGeometry(w, h, d), m);
  } // a box without lines, for small things
  drum(rTop, rFoot, h, m = ONE, { ribs = 12, rings = [0, 1], open = false, seg = 48 } = {}) {
    this.solid(new THREE.CylinderGeometry(rTop, rFoot, h, seg, 1, open).translate(0, h / 2, 0), m);
    for (const k of rings) this.circle(rFoot + (rTop - rFoot) * k, h * k, m, seg);
    this.fine(() => {
      for (let i = 0; i < ribs; i++) {
        const a = (i / ribs) * TAU,
          c = Math.cos(a),
          s = Math.sin(a);
        this.line([V(c * rFoot, 0, s * rFoot), V(c * rTop, h, s * rTop)], m);
      }
    }, 0.45);
    return this;
  }
  prism(points, d, m = ONE) {
    const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))),
      turn = mul(m, new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    this.solid(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), turn);
    for (const z of [-d / 2, d / 2])
      this.line(
        points.map(([a, b]) => V(a, b, z)),
        turn,
        true,
      );
    for (const [a, b] of points) this.line([V(a, b, -d / 2), V(a, b, d / 2)], turn);
    return this;
  }
  arc(r0, r1, h, a0, a1, m = ONE, seg = 24, ticks = 0) {
    // a piece of a ring with a square section
    const P = [],
      N = [],
      quad = (a, b, c, d) => {
        const u = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        for (const v of [a, b, c, a, c, d]) {
          P.push(v.x, v.y, v.z);
          N.push(u.x, u.y, u.z);
        }
      },
      pt = (r, y, a) => V(Math.cos(a) * r, y, Math.sin(a) * r);
    for (let i = 0; i < seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg,
        b = a0 + ((a1 - a0) * (i + 1)) / seg;
      quad(pt(r0, h, a), pt(r0, h, b), pt(r1, h, b), pt(r1, h, a));
      quad(pt(r1, h, a), pt(r1, h, b), pt(r1, 0, b), pt(r1, 0, a));
      quad(pt(r0, 0, a), pt(r0, 0, b), pt(r0, h, b), pt(r0, h, a));
      quad(pt(r1, 0, a), pt(r1, 0, b), pt(r0, 0, b), pt(r0, 0, a));
    }
    quad(pt(r0, 0, a0), pt(r0, h, a0), pt(r1, h, a0), pt(r1, 0, a0));
    quad(pt(r1, 0, a1), pt(r1, h, a1), pt(r0, h, a1), pt(r0, 0, a1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    this.solid(g, m);
    for (const r of [r0, r1]) for (const y of [0, h]) this.circle(r, y, m, seg, a0, a1);
    for (const a of [a0, a1]) this.line([pt(r0, 0, a), pt(r0, h, a), pt(r1, h, a), pt(r1, 0, a)], m, true);
    this.fine(() => {
      for (let i = 1; i < ticks; i++) {
        const a = a0 + ((a1 - a0) * i) / ticks;
        this.line([pt(r0, h, a), pt(r1, h, a)], m);
      }
    }, 0.5);
    return this;
  }
  // A beam or tube between two points
  bar(a, b, r = 0.05, seg = 5, lines = 1) {
    const d = b.clone().sub(a),
      L = d.length(),
      m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1));
    this.solid(new THREE.CylinderGeometry(r, r, L, seg, 1, true).translate(0, L / 2, 0), m);
    if (lines) this.seg(a, b);
    return this;
  }
  pipe(points, r = 0.18, { flange = 2.2 } = {}) {
    // a bent pipe with flanges
    const c = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.12),
      L = c.getLength(),
      k = Math.max(8, Math.ceil(L * 3));
    this.solid(new THREE.TubeGeometry(c, k, r, 10));
    const f = c.computeFrenetFrames(k);
    this.fine(() => {
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * TAU;
        this.line(
          Array.from({ length: k + 1 }, (_, i) =>
            c
              .getPointAt(i / k)
              .addScaledVector(f.normals[i], Math.cos(a) * r)
              .addScaledVector(f.binormals[i], Math.sin(a) * r),
          ),
        );
      }
    }, 0.55);
    for (let s = flange / 2; s < L; s += flange) {
      const u = s / L,
        q = c.getPointAt(u),
        m = new THREE.Matrix4().compose(
          q,
          new THREE.Quaternion().setFromUnitVectors(UP, c.getTangentAt(u)),
          V(1, 1, 1),
        );
      this.solid(new THREE.CylinderGeometry(r * 1.45, r * 1.45, 0.09, 14), m);
      this.fine(() => this.circle(r * 1.45, 0, m, 14), 0.6);
    }
    return this;
  }
  rail(points, { h = 0.3, closed = false, w = 0.5 } = {}) {
    return this.fine(() => {
      const lift = (v, k) => v.clone().setY(v.y + h * k);
      for (const q of points) this.seg(q, lift(q, 1));
      for (const k of [0.5, 1])
        this.line(
          points.map((q) => lift(q, k)),
          ONE,
          closed,
        );
    }, w);
  }
  ringRail(r, y, m = ONE, count = 36, a0 = 0, a1 = TAU) {
    const full = a1 - a0 >= TAU - 1e-6;
    return this.rail(
      Array.from({ length: count + (full ? 0 : 1) }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / count;
        return V(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(m);
      }),
      { closed: full },
    );
  }
  ladder(foot, h, side = V(0.12, 0, 0)) {
    return this.fine(() => {
      for (const s of [-1, 1])
        this.seg(
          foot.clone().addScaledVector(side, s),
          foot
            .clone()
            .addScaledVector(side, s)
            .setY(foot.y + h),
        );
      for (let y = 0.15; y < h; y += 0.2)
        this.seg(
          foot
            .clone()
            .addScaledVector(side, -1)
            .setY(foot.y + y),
          foot
            .clone()
            .addScaledVector(side, 1)
            .setY(foot.y + y),
        );
    }, 0.4);
  }
  spiral(r, y0, y1, a0, a1, m = ONE, count = 40, wide = 0.42) {
    // a stair that winds up around a tank
    const top = [];
    for (let i = 0; i <= count; i++) {
      const k = i / count,
        a = a0 + (a1 - a0) * k,
        y = y0 + (y1 - y0) * k;
      this.bare(
        wide,
        0.05,
        (((a1 - a0) * r) / count) * 1.1,
        mul(m, at(Math.cos(a) * (r + wide / 2), y, Math.sin(a) * (r + wide / 2), 0, -a, 0)),
      );
      this.fine(
        () =>
          this.line(
            [V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a) * (r + wide), y, Math.sin(a) * (r + wide))],
            m,
          ),
        0.6,
      );
      top.push(V(Math.cos(a) * (r + wide), y, Math.sin(a) * (r + wide)).applyMatrix4(m));
    }
    this.line(top);
    return this.rail(
      top.filter((_, i) => i % 2 === 0),
      { h: 0.34, w: 0.6 },
    );
  }
  bolts(r, y, count, m = ONE, s = 0.09) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      this.bare(s, s, s, mul(m, at(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, 0)));
    }
    return this;
  }
  truss(a, b, wide = 0.5, bays = 6, r = 0.03) {
    // a lattice mast or arm with four legs
    const d = b.clone().sub(a),
      L = d.length(),
      m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)),
      k = wide / 2,
      c = [
        [-k, -k],
        [k, -k],
        [k, k],
        [-k, k],
      ];
    for (const [x, z] of c) this.bar(V(x, 0, z).applyMatrix4(m), V(x, L, z).applyMatrix4(m), r, 4);
    this.fine(() => {
      for (let i = 0; i < bays; i++)
        for (let j = 0; j < 4; j++) {
          const [q, s] = [c[j], c[(j + 1) % 4]],
            y0 = (L * i) / bays,
            y1 = (L * (i + 1)) / bays;
          this.line([V(q[0], y0, q[1]), V(s[0], y1, s[1])], m);
          this.line([V(q[0], y1, q[1]), V(s[0], y1, s[1])], m);
        }
    }, 0.45);
    return this;
  }
  build(kit) {
    const group = new THREE.Group();
    if (this.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      const mesh = new THREE.Mesh(g, this.glass ? kit.glass : kit.solid);
      mesh.castShadow = mesh.receiveShadow = true;
      if (kit.shade) mesh.customDepthMaterial = kit.shade;
      group.add(mesh);
    }
    if (this.lin.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.lin, 3));
      g.setAttribute('weight', new THREE.Float32BufferAttribute(this.wei, 1));
      const a = new THREE.LineSegments(g, kit.front),
        b = new THREE.LineSegments(g, kit.back);
      a.renderOrder = 2;
      b.renderOrder = 1;
      group.add(b, a);
    }
    Object.assign(group.userData, this.data);
    this.pos = this.nor = this.col = this.lin = this.wei = null;
    return group;
  }
}
