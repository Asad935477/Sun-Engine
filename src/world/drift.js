// Everything that moves by itself: steam, bubbles, dust, the lamps of the town, and what flows through the pipes.
import * as THREE from 'three';
import { U, HEAT, points, ribbon } from './materials.js';
import { COLD } from './beam.js';

/** Dashes of light that run through the pipes. what: which kind of pipe it is, see pipes in plant.js. */
export function makeFlows(pipes) {
  return pipes.map(({ what, points: q }) => {
    const c = new THREE.CatmullRomCurve3(q, false, 'catmullrom', 0.12),
      d = c.getLength(),
      r = ribbon(c.getSpacedPoints(60), {
        width: 0.17,
        tint: () => (what < 2 ? HEAT : what === 4 ? HEAT.clone().multiplyScalar(0.35) : COLD),
        frag: `
          float s = fract(vU.x * ${(d / 1.6).toFixed(2)} - uTime * ${[0.9, 1.6, 0.6, 3, 0.7][what].toFixed(1)}), dash = smoothstep(0., .1, s) * (1. - smoothstep(${what === 3 ? '.1, .2' : '.4, .62'}, s)), k = dash * step(0., night()) * uFlow;
          if (k * (core + halo) < .003) discard;
          gl_FragColor = vec4(vT * (core * 1.5 + halo * .35) * k, core * k);
        `,
      });
    return r;
  });
}

/** Clouds of points. The graphics card moves every point, the text in the middle of each one says how. */
export function makeDrift(small, lamps) {
  const N = small ? 0.4 : 1,
    drift = {
      puffs: points(
        (24000 * N) | 0,
        `
          float t = fract(seed.x + uTime * .035 * (.6 + seed.y * .8)), y = 2. + t * 44., an = seed.z * 6.283 + uTime * .12 + t * 3., o = y < 15. ? 3.7 * sqrt(1. + (y - 11.) * (y - 11.) / 46.5) * .9 : 3.9 + (y - 15.) * .27;
          float rr = fract(seed.w * 7.7);
          p = vec3(23. + cos(an) * o * sqrt(rr), y, 14. + sin(an) * o * sqrt(rr));
          float u = max(0., y - 13.) / 30.;
          p.x += u * u * 16. + sin(p.y * .31 + uTime * .22 + seed.z * 9.) * u * 4. + sin(p.y * .83 - uTime * .4 + rr * 20.) * u * 1.4;
          p.z += cos(p.y * .27 + uTime * .19 + seed.y * 9.) * u * 4. + sin(p.y * .77 + uTime * .3 + seed.x * 20.) * u * 1.4;
          a = smoothstep(0., .06, t) * (1. - t) * .8 * smoothstep(1.5, 9., distance(p, cameraPosition));
          big = .8 + seed.y;
          tint = uFront + dot(p, uDir) > 0. ? vec3(.86, .9, .9) : vec3(.13, .14, .14);
        `,
      ),
      steam: points(
        (7000 * N) | 0,
        `
          float t = fract(seed.x + uTime * .16 * (.7 + seed.y * .6)), x = -6.4 + t * 9.2, r = mix(.42, .66 + clamp((x + 4.6) / 6.24, 0., 1.) * 1.2, sqrt(fract(seed.w * 5.3))), an = seed.z * 6.283 - uTime * .8 - floor((x + 4.6) / .78) * .5 + x * .9;
          p = vec3(mix(x, x + ((x + 4.6) / .78 - 8.) * uApart, step(-6.2, x)), 2.1 + cos(an) * r, 13. + sin(an) * r);
          a = .85 * smoothstep(0., .05, t) * (1. - smoothstep(.9, 1., t));
          big = .7;
          tint = mix(vec3(2.2, .35, .08), vec3(.8, .86, .86), smoothstep(.05, .75, t));
        `,
        { uniforms: { uApart: { value: 1 } } },
      ),
      boil: points(
        (4200 * N) | 0,
        `
          float t = fract(seed.x + uTime * .22 * (.5 + seed.y)), an = seed.z * 40. + uTime * 2. + t * 9.;
          p = vec3(-1.8 + floor(seed.y * 6.999) * .6 + cos(an) * .11 * seed.x, .6 + t * 2.75, 5.7 + floor(fract(seed.z * 13.) * 3.999) * .6 + sin(an) * .11 * seed.x);
          a = .9 * smoothstep(.02, .3, t);
          big = .35 + t * .75;
          tint = mix(vec3(2., .3, .06), vec3(.9, .92, .92), smoothstep(.1, .8, t));
        `,
      ),
      dust: points(
        (1500 * N) | 0,
        `
          vec3 b = vec3(26., 14., 26.);
          p = mod(seed.xyz * b + vec3(uTime * .16, sin(uTime * .2 + seed.w * 20.) * .3 + uTime * .03, uTime * .07) - cameraPosition, b) - b * .5 + cameraPosition;
          float d = distance(p, cameraPosition);
          a = mix(.5, .22, uDay) * smoothstep(.4, 2.5, d) * (1. - smoothstep(9., 13., d)) * step(-.2, p.y);
          big = .55 + seed.w;
          tint = uFront + dot(p, uDir) > 0. ? vec3(.7, .72, .72) : vec3(.24, .23, .22);
        `,
        { size: 0.9 },
      ),
    };
  {
    const n = lamps.length / 4,
      g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array(Array.from({ length: n }, (_, i) => [...lamps.subarray(i * 4, i * 4 + 3)]).flat()),
        3,
      ),
    );
    g.setAttribute(
      's',
      new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => lamps[i * 4 + 3])), 1),
    );
    drift.lamps = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: U.uTime, uOn: { value: 0 }, uS: { value: 1 } },
        vertexShader: `
            attribute float s;
            uniform float uTime, uOn, uS;
            varying float vA;
            void main(){
              float near = clamp((position.x - 88.) / 62., 0., 1.), k = near * .72 + s * .24;
              vA = step(k + .02, uOn) * (.75 + .25 * step(.06, fract(s * 53. + uTime * .13)));
              vec4 e = viewMatrix * vec4(position, 1.);
              gl_Position = projectionMatrix * e;
              gl_PointSize = clamp(uS * .24 / -e.z, 1.6, 9.);
            }
          `,
        fragmentShader: `
            varying float vA;
            void main(){
              if (vA < .01) discard;
              vec2 q = abs(gl_PointCoord - .5);
              if (max(q.x * 1.5, q.y) > .45) discard;
              gl_FragColor = vec4(vec3(2.6, 2.1, 1.5) * vA, 1.);
            }
          `,
      }),
    );
    drift.lamps.renderOrder = 3;
    drift.lamps.frustumCulled = false;
  }

  return drift;
}
