// The strings of the cooling tower, for twisting it by hand.
import * as THREE from 'three';
import { hyper } from './plant.js';
import { lines } from './materials.js';

export function makeStrings(shown) {
  const strings = new THREE.Group(),
    twist = { value: 1 };
  {
    const p = [],
      w = [],
      K = 48,
      put = (k, t, d, e) => {
        p.push(k, t, d);
        w.push(e);
      };
    for (let k = 0; k < K; k++)
      for (const d of [-1, 1]) {
        put(k / K, 0, d, 0.8);
        put(k / K, 1, d, 0.8);
      }
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      for (let k = 0; k < 96; k++) {
        put(k / 96, t, 0, t % 1 ? 0.35 : 1);
        put((k + 1) / 96, t, 0, t % 1 ? 0.35 : 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('weight', new THREE.Float32BufferAttribute(w, 1));
    const m = lines(0.7, 0.9, { shown });
    m.uniforms.uTwist = twist;
    m.vertexShader = `
      attribute float weight;
      uniform float uTwist;
      varying float vE, vD;
      varying vec3 vW;
      void main(){
        float R0 = ${hyper(1.7).toFixed(3)}, R1 = ${hyper(15).toFixed(3)}, T = uTwist * 1.4675, f = position.x * 6.28319, d = position.z == 0. ? 1. : position.z;
        vec2 a = R0 * vec2(cos(f), sin(f)), b = R1 * vec2(cos(f + T * d), sin(f + T * d));
        vec2 q = mix(a, b, position.y);
        vW = vec3(23. + q.x, 1.7 + position.y * 13.3, 14. + q.y);
        vE = weight;
        vec4 e = viewMatrix * vec4(vW, 1.);
        vD = -e.z;
        gl_Position = projectionMatrix * e;
      }
    `;
    const l = new THREE.LineSegments(g, m);
    l.frustumCulled = false;
    l.renderOrder = 2;
    strings.add(l);
  }

  return { group: strings, twist };
}
