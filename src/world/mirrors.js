// Hundreds of mirrors, drawn as one. The graphics card turns every single one
import * as THREE from 'three';
import { RADIUS } from './sphere.js';
import { v, share, lines, EVE, GLO, SK, EVENING, GLOW, SKY, FOG, NOISE, MELT } from './materials.js';

// Mirrors. The graphics card turns every one of them to the middle between the sun and the target
const AIM = `
  attribute vec4 spot;
  attribute float fixd;
  uniform vec3 uSun, uTarget;
  uniform float uAimed, uSpread, uTime;
  vec3 aimed(){
    vec3 c = vec3(spot.x, .98, spot.z);
    vec3 tg = uTarget + uSpread * vec3(sin(spot.w * 91.), cos(spot.w * 57.), sin(spot.w * 33.));
    vec3 n = normalize(normalize(tg - c) + uSun), up = vec3(0., 1., .02);
    n.y = max(n.y, .12);
    float k = smoothstep(spot.w * .6, spot.w * .6 + .4, uAimed);
    return normalize(mix(up, normalize(n), k));
  }
  vec3 put(vec3 p){
    if (fixd > .5) return p + vec3(spot.x, 0., spot.z);
    vec3 n = aimed(), r = normalize(cross(vec3(0., 1., 0.), n)), u = cross(n, r);
    return vec3(spot.x, .98, spot.z) + r * p.x + u * p.y + n * p.z;
  }
`;
export function mirrors(spots, shown) {
  const n = spots.length / 3,
    at = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) at.set([spots[i * 3], 0, spots[i * 3 + 2], Math.random()], i * 4);
  const inst = new THREE.InstancedBufferAttribute(at, 4),
    W = 0.8,
    H = 0.72,
    make = (list, attr) => {
      const g = new THREE.InstancedBufferGeometry();
      g.instanceCount = n;
      for (const [k, [a, s]] of Object.entries(attr)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
      g.setAttribute('spot', inst);
      return g;
    };
  const box = new THREE.BoxGeometry(W * 2, H * 2, 0.07).toNonIndexed(),
    post = new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8).translate(0, 0.475, 0).toNonIndexed(),
    P = [...box.attributes.position.array, ...post.attributes.position.array],
    Nn = [...box.attributes.normal.array, ...post.attributes.normal.array],
    F = [...Array(box.attributes.position.count).fill(0), ...Array(post.attributes.position.count).fill(1)];
  const uni = { ...share(...EVE, ...GLO, ...SK, 'uTarget', 'uAimed', 'uSpread', 'uFog'), ...shown },
    mat = new THREE.ShaderMaterial({
      uniforms: uni,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2,
      vertexShader: `
        ${AIM} varying vec3 vW, vN;
        varying vec4 vF;
        varying float vD;
        void main(){
          vec3 p = put(position);
          vW = p;
          vec3 n = aimed(), r = normalize(cross(vec3(0., 1., 0.), n)), u = cross(n, r);
          vN = fixd > .5 ? normal : r * normal.x + u * normal.y + n * normal.z;
          vF = vec4(position.xy, fixd > .5 ? 0. : normal.z, spot.w);
          vec4 e = viewMatrix * vec4(p, 1.);
          vD = -e.z;
          gl_Position = projectionMatrix * e;
        }
      `,
      fragmentShader: `
        varying vec3 vN;
        varying vec4 vF;
        varying float vD;
        ${EVENING} ${GLOW} ${SKY} ${FOG} ${MELT}
        void main(){
          float mm = melted(vW);
          if (mm > 0.) discard;
          float nn = night();
          vec3 N = normalize(vN), c;
          if (nn > 0.) c = vec3(.0036, .0043, .0048) + glow(vW) * .085;
          else {
            float lit = max(0., dot(N, uSun));
            c = vec3(.5) * (.35 + .6 * lit * uDay);
            if (vF.z > .5) {
              vec2 g = (vF.xy / vec2(${W}, ${H}) * .5 + .5) * vec2(4., 3.), cell = floor(g), e = min(fract(g), 1. - fract(g)), w = fwidth(g);
              vec3 tilt = vec3(hash(cell + vF.w * 71.), hash(cell + vF.w * 37.), hash(cell + vF.w * 13.)) - .5, R = reflect(normalize(vW - cameraPosition), normalize(N + tilt * .035));
              c = R.y > 0. ? sky(R) * .97 : mix(uLow * .55, uLow * .8, smoothstep(-.6, 0., R.y));
              float s = max(0., dot(R, uSun));
              c += vec3(1., .82, .66) * (pow(s, 900.) * 9. + pow(s, 60.) * .35) * uDay;
              float seam = min(smoothstep(.01, .01 + w.x * 1.3, e.x), smoothstep(.01, .01 + w.y * 1.3, e.y));
              c *= mix(1., mix(.5, 1., seam), 1. - smoothstep(.1, .35, w.x));
            }
          }
          c = mix(c, uLow, fogged(vD) * (1. - uSplit * step(0., nn)));
          gl_FragColor = vec4(c + vec3(1., .09, .015) * 2.2 * max(smoothstep(-.55, 0., nn) * step(nn, 0.), seam(mm)), 1.);
        }
      `,
    });
  const mesh = new THREE.Mesh(make(P, { position: [P, 3], normal: [Nn, 3], fixd: [F, 1] }), mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + AIM)
      // (three.js draws every shadow as if the mirror stood still, so the turn is repeated here)
      .replace('#include <begin_vertex>', 'vec3 transformed = put(position);\nvW = transformed;');
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE + MELT)
      .replace('#include <clipping_planes_fragment>', 'if (melted(vW) > 0.) discard;');
  };
  mesh.customDepthMaterial = depth;
  const L = [],
    q = [
      [-W, -H],
      [W, -H],
      [W, H],
      [-W, H],
    ],
    LF = [],
    LW = [],
    add = (a, b, f, w) => {
      L.push(...a, ...b);
      LF.push(f, f);
      LW.push(w, w);
    };
  q.forEach((a, i) => add([...a, 0.045], [...q[(i + 1) % 4], 0.045], 0, 1));
  add([-W, 0, 0.045], [W, 0, 0.045], 0, 0.4);
  add([0, -H, 0.045], [0, H, 0.045], 0, 0.4);
  add([0, 0, 0], [0, 0.95, 0], 1, 0.7);
  const lm = lines(0.55, 0.62);
  Object.assign(lm.uniforms, uni);
  lm.vertexShader = `
    ${AIM} attribute float weight;
    varying float vE, vD;
    varying vec3 vW;
    void main(){
      vW = put(position);
      vE = weight;
      vec4 e = viewMatrix * vec4(vW, 1.);
      vD = -e.z;
      gl_Position = projectionMatrix * e;
    }
  `;
  const wire = new THREE.LineSegments(make(L, { position: [L, 3], fixd: [LF, 1], weight: [LW, 1] }), lm);
  wire.frustumCulled = false;
  wire.renderOrder = 2;
  // One ray from every fourth mirror to the sphere of light. The light runs along it in pulses, and the rays end all over the ball, not in one point
  const RAY = [],
    RI = [],
    SEG = 6,
    m4 = Math.floor(n / 4),
    from = new Float32Array(m4 * 4);
  for (let i = 0; i < m4; i++) from.set(at.subarray(i * 16, i * 16 + 4), i * 4);
  for (let i = 0; i <= SEG; i++) {
    RAY.push(i / SEG, -1, 0, i / SEG, 1, 0);
    if (i < SEG) RI.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const rg = new THREE.InstancedBufferGeometry();
  rg.instanceCount = m4;
  rg.setAttribute('position', new THREE.Float32BufferAttribute(RAY, 3));
  rg.setAttribute('spot', new THREE.InstancedBufferAttribute(from, 4));
  rg.setIndex(RI);
  const rays = new THREE.Mesh(
    rg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...share('uTarget', 'uPx', 'uTime'), uRay: v(0) },
      vertexShader: `
          attribute vec4 spot;
          uniform vec3 uTarget;
          uniform float uPx;
          varying vec3 vU;
          void main(){
            vec3 a = vec3(spot.x, 1., spot.z), any = vec3(sin(spot.w * 91.), cos(spot.w * 57.), sin(spot.w * 133.)), b = uTarget + normalize(normalize(a - uTarget) + any * .75) * ${(RADIUS * 0.97).toFixed(2)}, p = mix(a, b, position.x), e = cameraPosition - p;
            float d = length(e);
            vec3 s = cross(normalize(b - a), e / d);
            p += s / max(length(s), .15) * position.y * max(min(.055, d * .02), d * uPx * 3.);
            vU = vec3(position.xy, spot.w);
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          }
        `,
      fragmentShader: `
          varying vec3 vU;
          uniform float uRay, uTime;
          void main(){
            float a = abs(vU.y), go = smoothstep(vU.z * .5, vU.z * .5 + .5, uRay), k = (1. - smoothstep(.05, .4, a)) * .75 + (1. - a) * .18;
            float run = fract(vU.x * (1.2 + vU.z) - uTime * (.16 + vU.z * .12) + vU.z * 17.);
            float pulse = smoothstep(.62, .97, run) * (1. - smoothstep(.97, 1., run));
            k *= step(vU.x, go) * (.1 + .12 * vU.x + pulse * (.45 + .75 * vU.x)) * (.45 + .55 * fract(vU.z * 29.)) * min(1., uRay * 3.);
            gl_FragColor = vec4(mix(vec3(1., .16, .04), vec3(1., .62, .34), pulse * vU.x) * k * 1.25, k * .55);
          }
        `,
    }),
  );
  rays.frustumCulled = false;
  rays.renderOrder = 4;
  return { group: new THREE.Group().add(mesh, wire, rays), rays, lines: lm, count: n, at };
}
