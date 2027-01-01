// The sphere of light. The light of all mirrors gathers around the head of the tower, turns there as a glowing ball, and heats the tower inside it.
import * as THREE from 'three';
import { HEAT, PALE, share, v } from './materials.js';

export const RADIUS = 3.5;

const GLOWING = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};
// inside(): the closer the camera comes, the more the ball opens, so you can fly into it
const INSIDE = `
  uniform float uBall;
  uniform vec3 uTarget;
  float inside(){ float k = smoothstep(${(RADIUS * 0.9).toFixed(1)}, ${(RADIUS * 2.1).toFixed(1)}, distance(cameraPosition, uTarget)); return k * k; }
  float grown(){ return ${RADIUS.toFixed(1)} * (.25 + .75 * uBall); }
`;

export function makeSphere(small) {
  const uniforms = {
    ...share('uTarget', 'uTime', 'uPx'),
    uBall: v(0), // 0: no light, 1: all of it
    uS: v(720), // height of the picture in pixels
    uHeat: v(HEAT),
    uPale: v(PALE),
  };

  // The sparks. Everyone runs around the ball on its own circle
  const count = small ? 400 : 900;
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const sparks = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      ...GLOWING,
      uniforms,
      vertexShader: `
        attribute vec4 seed;
        uniform float uTime, uS;
        varying float vHot, vOn;
        ${INSIDE}
        void main(){
          float up = seed.x * 2. - 1., wide = sqrt(1. - up * up);
          float a = seed.y * 6.2832 + uTime * (.16 + seed.z * .34);
          vec3 d = vec3(cos(a) * wide, up, sin(a) * wide);
          float lean = .55; // the ball turns around a leaning axis
          d.xy = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * d.xy;
          float breath = sin(uTime * (.5 + seed.w) + seed.y * 40.);
          vec3 p = uTarget + d * grown() * (1. + (seed.w - .5) * .14 + breath * .02);
          vec4 e = viewMatrix * vec4(p, 1.);
          vHot = seed.w * seed.w;
          vOn = step(seed.z * .92, uBall) * (.55 + .45 * breath) * mix(.12, 1., inside());
          gl_Position = projectionMatrix * e;
          gl_PointSize = clamp((.05 + .13 * vHot) * uS / -e.z, 1.6, 26.);
        }
      `,
      fragmentShader: `
        uniform vec3 uHeat, uPale;
        varying float vHot, vOn;
        void main(){
          float r = length(gl_PointCoord - .5) * 2.;
          float core = 1. - smoothstep(.12, .5, r), halo = exp(-r * r * 4.) * (1. - r);
          if (r > 1. || vOn < .01) discard;
          vec3 c = uPale * core * 2.2 + uHeat * halo * 1.5;
          gl_FragColor = vec4(c, min(1., core + halo * .7)) * vOn * (.5 + .5 * vHot);
        }
      `,
    }),
  );

  // The threads. Every one is a piece of a great circle, and its light runs along it, so together they weave the ball
  const many = small ? 100 : 190;
  const STEPS = 36;
  const strip = [];
  const index = [];
  for (let i = 0; i <= STEPS; i++) {
    strip.push(i / STEPS, -1, 0, i / STEPS, 1, 0);
    if (i < STEPS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const own = new Float32Array(many * 4);
  for (let i = 0; i < own.length; i++) own[i] = Math.random();
  const t = new THREE.InstancedBufferGeometry();
  t.instanceCount = many;
  t.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
  t.setAttribute('seed', new THREE.InstancedBufferAttribute(own, 4));
  t.setIndex(index);
  const threads = new THREE.Mesh(
    t,
    new THREE.ShaderMaterial({
      ...GLOWING,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: `
        attribute vec4 seed;
        uniform float uTime, uPx;
        varying vec4 vU;
        ${INSIDE}
        vec3 ball(vec2 q){ float y = q.x * 2. - 1., a = q.y * 6.2832; return vec3(cos(a) * sqrt(1. - y * y), y, sin(a) * sqrt(1. - y * y)); }
        void main(){
          vec3 axis = ball(seed.xy), one = normalize(cross(axis, vec3(.31, .87, .38))), two = cross(axis, one);
          float a = seed.z * 6.2832 + uTime * (.12 + seed.w * .3) + position.x * (1.3 + seed.w * 1.9);
          float r = grown() * (.9 + .14 * seed.z);
          vec3 d = one * cos(a) + two * sin(a), along = two * cos(a) - one * sin(a);
          vec3 p = uTarget + d * r, e = cameraPosition - p;
          float far = length(e);
          vec3 side = cross(along, e / far);
          p += side / max(length(side), .2) * position.y * max(min(.042, far * .02), far * uPx * 2.4);
          vU = vec4(position.xy, seed.w, step(seed.z * .92, uBall) * mix(.1, 1., inside()));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }
      `,
      fragmentShader: `
        uniform vec3 uHeat, uPale;
        varying vec4 vU;
        void main(){
          float a = abs(vU.y), core = 1. - smoothstep(.08, .42, a), halo = (1. - a) * (1. - a);
          float body = smoothstep(0., .75, vU.x) * (1. - smoothstep(.94, 1., vU.x)); // a long tail and a bright head
          float k = body * vU.w * (.35 + .65 * vU.z);
          vec3 c = mix(uHeat * 1.35, uPale * 1.5, core * body * body * body * vU.z * .8);
          gl_FragColor = vec4(c * (core + halo * .4), core * .9 + halo * .3) * k;
        }
      `,
    }),
  );

  // The body: a faint warm air, stronger towards the tower
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 32),
    new THREE.ShaderMaterial({
      ...GLOWING,
      uniforms,
      vertexShader: `
        varying vec3 vN, vP;
        ${INSIDE}
        void main(){
          vN = position;
          vP = uTarget + position * grown();
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
        }
      `,
      fragmentShader: `
        varying vec3 vN, vP;
        ${INSIDE}
        void main(){
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vP)));
          float k = (1. - face) * face * .5 * uBall * inside();
          gl_FragColor = vec4(vec3(1., .34, .06) * k * 1.15, k * .72);
        }
      `,
    }),
  );
  for (const o of [body, threads, sparks]) o.frustumCulled = false;
  body.renderOrder = 5;
  threads.renderOrder = 6;
  sparks.renderOrder = 7;
  return { group: new THREE.Group().add(body, threads, sparks), sparks, uniforms };
}
