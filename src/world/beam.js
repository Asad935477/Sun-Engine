// The line of light: one long ribbon along the ROUTE from data/film.js. It starts at the sun and ends as the lamps of the town.
import * as THREE from 'three';
import { clamp, mix } from '../math.js';
import { ROUTE } from '../data/film.js';
import { HEAT, PALE, ribbon } from './materials.js';

export const COLD = new THREE.Color('#e8f0f0');

export function makeBeam() {
  const curve = new THREE.CatmullRomCurve3(
      ROUTE.map((r) => new THREE.Vector3(r[1], r[2], r[3])),
      false,
      'centripetal',
    ),
    rough = curve.getPoints((ROUTE.length - 1) * 22),
    sum = [0];
  for (let i = 1; i < rough.length; i++) sum.push(sum[i - 1] + rough[i].distanceTo(rough[i - 1]));
  const long = sum.at(-1);
  const place = {},
    heatAt = [];
  ROUTE.forEach((r, i) => {
    const u = sum[i * 22] / long;
    if (r[0]) place[r[0]] = u;
    heatAt.push([u, r[4]]);
  });
  const GAP = new THREE.Color(0, 0, 0),
    gaps = heatAt.flatMap(([u], i) => (ROUTE[i][5] && ROUTE[i + 1]?.[5] ? [[u, heatAt[i + 1][0]]] : [])), // where the line is not drawn
    hidden = (u) => gaps.some(([a, b]) => u > a - 1e-5 && u < b + 1e-5);
  const heat = (u) => {
      let i = heatAt.findIndex((h) => h[0] >= u);
      if (i < 1) i = 1;
      const [a, b] = [heatAt[i - 1], heatAt[i]];
      return mix(a[1], b[1], clamp((u - a[0]) / Math.max(1e-6, b[0] - a[0])));
    },
    tone = (u) =>
      hidden(u)
        ? GAP
        : u < place.head
          ? PALE.clone().lerp(HEAT, 0.35)
          : HEAT.clone().lerp(COLD, 1 - clamp(heat(u) * 1.6));
  const beam = ribbon(rough, {
    width: 0.3,
    uniforms: { uSunEnd: { value: place.head } },
    tint: tone,
    frag: `
      float on = step(vU.x, uHead) * step(.01, vT.b), age = (uHead - vU.x) * uLen, body = on * mix(.22, 1., exp(-max(age, 0.) / uTail)) * (vU.x < uSunEnd ? uBeam : 1.), tip = on * exp(-max(age, 0.) * .9);
      vec3 c = vT * (core * 3.2 + halo * .75) * body + vec3(1.,.93,.85) * (core * 6. + halo * 2.) * tip;
      float cover = min(1., (core + halo * .5) * body);
      if (cover < .003) discard;
      gl_FragColor = vec4(c * uGain, cover * uGain);
    `,
  });
  const at = (u, out) => {
    const s = clamp(u) * long;
    let a = 0,
      b = sum.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (sum[m] > s) b = m;
      else a = m;
    }
    return out.lerpVectors(rough[a], rough[b], (s - sum[a]) / Math.max(1e-6, sum[b] - sum[a]));
  };

  // The light goes out softly where the line goes into the tank or the water, and comes back softly on the other side
  const lit = (u) => (hidden(u) ? 0 : clamp(Math.min(...gaps.map(([a, b]) => Math.max(a - u, u - b))) / 0.012));

  // place: where the named points of the route are, 0 to 1. at(u): the point there. tone(u): its colour. lit(u): how bright its tip is
  return { mesh: beam, place, at, tone, lit };
}
