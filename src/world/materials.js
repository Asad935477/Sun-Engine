// Materials. One idea runs through all of them: the evening. A front moves over the plant from east to west.
// Before it everything is solid and lit by the sun, behind it only the drawing is left.
import * as THREE from 'three';

export const INK = new THREE.Color('#0b0d0e'),
  PAPER = new THREE.Color('#dcdcda'),
  LINE = new THREE.Color('#e8e8e4'),
  HEAT = new THREE.Color('#ff4a1c'),
  PALE = new THREE.Color('#fff4e6');
export const v = (value) => ({ value });
export const U = {
  uFront: v(-80),
  uDir: v(new THREE.Vector3(1, 0, 0)),
  uRag: v(1),
  uSplit: v(0),
  uTime: v(0),
  uHead: v(0),
  uTail: v(1),
  uGain: v(1),
  uPx: v(1),
  uSun: v(new THREE.Vector3(0, 1, 0)),
  uLow: v(PAPER.clone()),
  uHigh: v(PAPER.clone()),
  uDay: v(1),
  uFog: v(new THREE.Vector2(60, 260)),
  uTip: v(new THREE.Vector3()),
  uTipC: v(new THREE.Color()),
  uCore: v(new THREE.Vector4(0, 20.2, 0, 0)),
  uTank: v(new THREE.Vector4(-8, 2, 7, 0)),
  uTarget: v(new THREE.Vector3(0, 20.2, 0)),
  uAimed: v(1),
  uSpread: v(0),
};

export const NOISE = `
  float hash(vec2 p){
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float soft(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }
`;
// night(): below 0 it is still day here, above 0 the evening has passed. uDir: where it comes from. uRag: how torn its edge is. uSplit: 1 when it is a clean cut through the picture
export const EVENING = `
  uniform float uFront, uRag, uSplit;
  uniform vec3 uDir;
  varying vec3 vW;
  ${NOISE} float night(){
    float n = uFront + dot(vW, uDir);
    if (abs(n) > 14.) return n; // far from the edge nobody sees how torn it is, and most of the plant is far from it
    return n + uRag * ((soft(vW.xz * .45 + vW.y * .3) - .5) * 5. + (soft(vW.zy * 2.3) - .5) * 1.2);
  }
`;
// Melting away. A machine that is not needed is taken down from the top, along a glowing edge, and comes back the same way.
// uShown: 1 all there, 0 gone. uTop: how high the machine is. melted(): above 0 it is gone
export const MELT = `
  uniform float uShown, uTop;
  float melted(vec3 w){
    if (uShown > .999) return -9.;
    return w.y - mix(-2.5, uTop + 2.5, uShown) + (soft(w.xz * 1.1 + w.y * .5) - .5) * 3.;
  }
  float seam(float m){ return smoothstep(-.5, 0., m); }
`;
// The line of light, the tower head and the hot tank light up whatever is near them
export const GLOW = `
  uniform vec3 uTip, uTipC;
  uniform vec4 uCore, uTank;
  float near1(vec3 p, vec3 q, float r){
    vec3 d = p - q;
    float k = 1. / (1. + dot(d, d) / (r * r));
    return k * sqrt(k);
  }
  vec3 glow(vec3 p){
    return uTipC * near1(p, uTip, 1.3) + vec3(1., .07, .012) * (uCore.w * near1(p, uCore.xyz, 2.4) + uTank.w * near1(p, uTank.xyz, 3.4));
  }
`;
export const SKY = `
  uniform vec3 uSun, uLow, uHigh;
  uniform float uDay;
  vec3 sky(vec3 d){
    vec3 c = mix(uLow, uHigh, pow(clamp(d.y, 0., 1.), .6));
    float s = max(0., dot(d, uSun));
    return c + vec3(1., .3, .12) * (pow(s, 5.) * .1 + pow(s, 50.) * .22) * uDay * (1. - smoothstep(.1, .6, uSun.y));
  }
`;
export const FOG = `uniform vec2 uFog; float fogged(float d){ return smoothstep(uFog.x, uFog.y, d); }`;
export const share = (...names) => Object.fromEntries(names.map((n) => [n, U[n]]));
export const EVE = ['uFront', 'uDir', 'uRag', 'uSplit', 'uTime'],
  GLO = ['uTip', 'uTipC', 'uCore', 'uTank'],
  SK = ['uSun', 'uLow', 'uHigh', 'uDay'];

const whole = () => ({ uShown: v(1), uTop: v(24) });

export function solid(color, { glass = false, tones = true, shown = whole() } = {}) {
  // glass: disappears at night. The rest turns black and hides what is behind it
  const m = new THREE.MeshLambertMaterial({
    color,
    vertexColors: tones,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, share(...EVE, ...GLO), shown);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + EVENING + GLOW + MELT)
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>\nfloat nn = night(), mm = melted(vW); if (mm > 0.) discard;
        float st = (vW.x - vW.z * .8 + vW.y) * 3.2, fw = fwidth(st);
        vec3 nw = normalize(cross(dFdx(vW), dFdy(vW)));
        if (nn > 0.) {
          // At night there is no sun to work out, only the glow of what is hot
          ${glass ? 'discard;' : ''}
          vec3 l = normalize(uTip - vW);
          vec3 c = vec3(.0036, .0043, .0048) * (1. + .8 * abs(nw.y)) + glow(vW) * .085 * (.35 + .65 * abs(dot(nw, l))) + vec3(1., .09, .015) * 2.2 * seam(mm);
          gl_FragColor = vec4(uSplit > .5 ? c : mix(c, fogColor, smoothstep(fogNear, fogFar, vFogDepth)), 1.);
          return;
        }`,
      )
      // Shade is hatched at 45 degrees, like on a drawing. The hatching fades before it gets finer than the pixels
      .replace(
        '#include <opaque_fragment>',
        `
          float lum = dot(outgoingLight, vec3(.3, .6, .1)) / max(.001, dot(diffuseColor.rgb, vec3(.3, .6, .1))), hatch = 1. - smoothstep(.13 - fw * .5, .13 + fw * .5, abs(fract(st) - .5));
          outgoingLight *= 1. - hatch * .34 * (1. - smoothstep(.42, .62, lum)) * (1. - smoothstep(.16, .5, fw));
          outgoingLight *= .97 + .06 * soft(vW.xz * 1.7 + vW.y * 2.3);
          #include <opaque_fragment>
          gl_FragColor.rgb += vec3(1., .09, .015) * 2.2 * max(smoothstep(-.55, 0., nn), seam(mm));
        `,
      );
  };
  m.customProgramCacheKey = () => 'solid' + glass + tones;
  return m;
}
// The shadow melts together with its machine
export function shade(shown) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shown);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;' + NOISE + MELT)
      .replace('#include <clipping_planes_fragment>', 'if (melted(vW) > 0.) discard;');
  };
  return m;
}
// Lines. day and night say how strong they are. behind: the lines you should not really see, very faint, only at night
export function lines(day = 0.5, night = 0.9, { behind = false, far = 1, shown = whole() } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: !behind,
    depthFunc: behind ? THREE.GreaterDepth : THREE.LessEqualDepth,
    uniforms: { ...share(...EVE, ...GLO, 'uFog'), uD: v(day), uN: v(night), uFar: v(far), uSoft: v(1), ...shown },
    vertexShader: `
        attribute float weight;
        varying float vE, vD;
        varying vec3 vW;
        void main(){
          vec4 w = modelMatrix * vec4(position, 1.);
          vW = w.xyz;
          vE = weight;
          vec4 e = viewMatrix * w;
          vD = -e.z;
          gl_Position = projectionMatrix * e;
        }
      `,
    fragmentShader: `
      varying float vE, vD;
      uniform float uD, uN, uFar, uSoft;
      ${EVENING} ${GLOW} ${FOG} ${MELT}
      void main(){
        float mm = melted(vW);
        if (mm > 0.) discard;
        float nn = night(), dark = step(0., nn), rank = mix(1. - smoothstep(14., 80., vD) * .8, 1., smoothstep(.4, .9, vE));
        vec3 g = nn > 0. ? glow(vW) : vec3(0.);
        float a = mix(uD, uN, dark) * vE * rank * (1. - fogged(vD * uFar));
        vec3 c = mix(vec3(.004), vec3(.8, .8, .77) + g * 2.2 + vec3(6., .7, .1) * exp(-max(nn, 0.) * .7), dark) + vec3(4., .5, .08) * seam(mm);
        ${behind ? 'a *= dark;' : ''} a = min(1., a + dark * min(.4, dot(g, vec3(.3))) * vE) * mix(1., uSoft, dark);
        if (a < .004) discard;
        gl_FragColor = vec4(c, a);
      }
    `,
  });
}
export function hot(shown = whole()) {
  // red hot metal
  return new THREE.ShaderMaterial({
    uniforms: { uColor: v(HEAT.clone()), ...shown },
    vertexShader: `
      varying vec3 vW;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      varying vec3 vW;
      uniform vec3 uColor;
      ${NOISE} ${MELT}
      void main(){
        if (melted(vW) > 0.) discard;
        gl_FragColor = vec4(uColor, 1.);
      }
    `,
  });
}
export function salt(gain, shown = whole()) {
  // melted salt: slow, glowing, brighter where it turns over
  return new THREE.ShaderMaterial({
    uniforms: { ...share('uTime'), uGainM: v(gain), ...shown },
    vertexShader: `
        varying vec3 vW;
        void main(){
          vec4 w = modelMatrix * vec4(position, 1.);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
    fragmentShader: `
      varying vec3 vW;
      uniform float uTime, uGainM;
      ${NOISE} ${MELT}
      void main(){
        if (melted(vW) > 0.) discard;
        vec2 p = vW.xz * .55 + vW.y;
        float a = soft(p + uTime * .07), b = soft(p * 2.1 + a * 2.4 - uTime * .05), c = soft(p * 4.3 + b * 2.);
        gl_FragColor = vec4(mix(vec3(1., .055, .008), vec3(1., .2, .04), smoothstep(.35, .8, b * .7 + c * .3)) * (.75 + b * .75) * uGainM, 1.);
      }
    `,
  });
}

// The sky: a dome with the sun on it, and stars that turn around the pole
export function dome() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(700, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: share(...SK, 'uDir', 'uSplit'),
      vertexShader: `
          varying vec3 vP;
          void main(){
            vP = position;
            vec4 q = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.);
            gl_Position = q.xyww; // as far away as possible
          }
        `,
      fragmentShader: `
        varying vec3 vP;
        uniform vec3 uDir;
        uniform float uSplit;
        ${SKY} void main(){
          vec3 d = normalize(vP);
          float a = dot(d, uSun), w = fwidth(a), disc = smoothstep(.99785 - w, .99785 + w, a) * step(-.12, uSun.y);
          vec3 c = mix(sky(d), mix(vec3(1., .069, .0115), vec3(1.4, 1.2, 1.), smoothstep(.45, .8, uSun.y)), disc);
          if (uSplit > .5) {
            float k = dot(d, uDir), e = fwidth(k);
            c = mix(c, vec3(.0036, .0043, .0048), step(0., k));
            c = mix(c, vec3(2.6, .8, .3), 1. - smoothstep(e, e * 2.2, abs(k)));
          }
          gl_FragColor = vec4(c, 1.);
        }
      `,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 10; // after everything solid, so only the sky you can see is painted
  return m;
}
export function stars(count = 1500) {
  const p = [],
    s = [];
  for (let i = 0; i < count; i++) {
    const y = Math.random() * 2 - 1,
      a = Math.random() * 6.2832,
      r = Math.sqrt(1 - y * y);
    p.push(Math.cos(a) * r * 600, y * 600, Math.sin(a) * r * 600);
    s.push(Math.random() ** 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...share('uTime', 'uDay'), uS: v(1) },
      vertexShader: `
          attribute float s;
          varying float vA;
          uniform float uTime, uDay, uS;
          void main(){
            vec3 p = mat3(modelMatrix) * position;
            vA = (1. - uDay) * (.16 + .7 * s) * smoothstep(0., 60., p.y) * (.8 + .2 * sin(uTime * (1. + s * 3.) + s * 90.));
            gl_Position = projectionMatrix * viewMatrix * vec4(p + cameraPosition, 1.);
            gl_PointSize = (1. + s * 1.6) * uS;
          }
        `,
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(.85, .88, .88), vA); }',
    }),
  );
  m.frustumCulled = false;
  return m;
}

// A ribbon that always faces the camera. The line of light, and everything that flows, is made of these.
export function ribbon(points, { width = 0.05, tint = () => PALE, frag, uniforms = {} }) {
  const n = points.length,
    pos = [],
    next = [],
    data = [],
    col = [],
    idx = [];
  let d = 0;
  const lens = points.map((q, i) => (d += i ? q.distanceTo(points[i - 1]) : 0));
  points.forEach((q, i) => {
    const a = points[Math.min(n - 1, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize(),
      c = tint(lens[i] / d);
    for (const s of [-1, 1]) {
      pos.push(q.x, q.y, q.z);
      next.push(a.x, a.y, a.z);
      data.push(lens[i] / d, s);
      col.push(c.r, c.g, c.b);
    }
    if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('along', new THREE.Float32BufferAttribute(next, 3));
  g.setAttribute('uvw', new THREE.Float32BufferAttribute(data, 2));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...U, uWidth: v(width), uLen: v(d), uFlow: v(0), uSunEnd: v(0), uBeam: v(1), ...uniforms },
    vertexShader: `
        attribute vec3 along, tint;
        attribute vec2 uvw;
        varying vec2 vU;
        varying vec3 vT, vW;
        uniform float uWidth, uPx;
        void main(){
          vU = uvw;
          vT = tint;
          vec4 w = modelMatrix * vec4(position, 1.);
          vec3 e = cameraPosition - w.xyz;
          float dist = length(e);
          vec3 side = cross(along, e / dist);
          side /= max(length(side), .15);
          w.xyz += side * uvw.y * max(min(uWidth, dist * .03), dist * uPx * 5.);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
    fragmentShader: `
      uniform float uTime, uHead, uTail, uGain, uLen, uWidth, uFlow, uBeam, uSunEnd;
      varying vec2 vU;
      varying vec3 vT;
      ${EVENING} void main(){
        float a = abs(vU.y), core = 1. - smoothstep(.04, .2, a), halo = exp(-a * a * 9.) * (1. - a);
        ${frag}
      }
    `,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

// Clouds of points. Every one has four random numbers and finds its own way on the graphics card
export function points(count, main, { uniforms = {}, color = 'vec3(.86, .9, .9)', size = 1 } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute(
    'seed',
    new THREE.BufferAttribute(
      new Float32Array(count * 4).map(() => Math.random()),
      4,
    ),
  );
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { ...share('uTime', 'uFront', 'uDir', 'uSun', 'uDay'), uS: v(1), uAmount: v(1), ...uniforms },
      vertexShader: `
        attribute vec4 seed;
        uniform float uTime, uFront, uDay, uS, uAmount;
        uniform vec3 uSun, uDir;
        ${Object.keys(uniforms)
          .map((k) => `uniform ${typeof uniforms[k].value === 'number' ? 'float' : 'vec3'} ${k};`)
          .join('')} varying float vA;
        varying vec3 vC;
        void main(){
          vec3 p;
          float a = 1., big = 1.;
          vec3 tint = ${color};
          ${main} vec4 e = viewMatrix * vec4(p, 1.);
          vA = a * step(seed.w, uAmount);
          vC = tint;
          gl_Position = projectionMatrix * e;
          gl_PointSize = clamp(uS * ${(0.03 * size).toFixed(4)} * big / -e.z, 1., 5.);
        }
      `,
      fragmentShader: `
          varying float vA;
          varying vec3 vC;
          void main(){
            if (vA < .01 || length(gl_PointCoord - .5) > .5) discard;
            gl_FragColor = vec4(vC, vA);
          }
        `,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}

// Water at the bottom of the well. Drops fall in, rings run out
export function water() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { ...share(...EVE, ...GLO, ...SK), uRing: v(0) },
      vertexShader: `
          varying vec3 vW;
          void main(){
            vec4 w = modelMatrix * vec4(position, 1.);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }
        `,
      fragmentShader: `
        uniform float uTime, uRing;
        ${EVENING} ${GLOW} ${SKY}       void main(){
          vec2 p = vW.xz - vec2(0., 26.), g = vec2(0.);
          float ink = 0.;
          for (int i = 0; i < 5; i++) {
            float f = float(i), T = uTime * .42 + f * .37, k = floor(T), t = fract(T);
            vec2 c = i == 0 ? vec2(0.) : (vec2(hash(vec2(k, f)), hash(vec2(f, k + 9.))) - .5) * 3.4;
            vec2 d = p - c;
            float r = length(d), w = (r - t * 4.5) * 7., e = exp(-w * w * .3) * (1. - t);
            g += d / max(r, .01) * cos(w * 2.) * e * .16;
            ink += (1. - smoothstep(0., .035, abs(r - t * 4.5))) * (1. - t) + (1. - smoothstep(0., .03, abs(r - t * 4.5 + .5))) * (1. - t) * .4 * step(.5, t * 4.5);
          }
          vec3 V = normalize(vW - cameraPosition), N = normalize(vec3(g.x, 1., g.y)), R = reflect(V, N);
          float fr = .12 + .88 * pow(max(0., 1. - max(0., dot(-V, N))), 4.);
          vec3 c = mix(uLow * .1, sky(R), fr * .9);
          if (night() > 0.) c = vec3(.003, .004, .005) + vec3(.7, .74, .74) * ink * .55 + glow(vW + N * .2) * (.5 + ink * 2.) + uTipC * pow(max(0., dot(R, normalize(uTip - vW))), 40.) * .8;
          gl_FragColor = vec4(c, 1.);
        }
      `,
    }),
  );
  m.position.set(0, -6.2, 26);
  return m;
}

// Words that stand in the landscape. They are hidden by whatever is in front of them, and turn with the evening
/** Draws all big words again. Only needed after the graphics driver crashed. */
const words = [];
export const drawWords = () => words.forEach((draw) => draw());

export function word(text, small, height, px = 256) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    F = `400 ${px}px Nippo, sans-serif`;
  x.font = F;
  x.letterSpacing = `${-px * 0.03}px`;
  const w = Math.ceil(x.measureText(text).width + px * 0.1),
    up = small ? 0.42 : 0,
    h = Math.ceil(px * (1.24 + up));
  const draw = () => {
    c.width = w;
    c.height = h;
    x.fillRect(0, 0, w, h); // white on black, so one value for each pixel is enough and not four
    x.font = F;
    x.letterSpacing = `${-px * 0.03}px`;
    x.fillStyle = '#fff';
    x.textBaseline = 'alphabetic';
    x.fillText(text, px * 0.04, px * (0.9 + up));
    if (small) {
      x.font = `400 ${px * 0.2}px "IBM Plex Sans JP", sans-serif`;
      x.letterSpacing = `${px * 0.03}px`;
      x.fillText(small, px * 0.075, px * 0.24);
    }
  };
  draw();
  words.push(draw);
  const t = new THREE.CanvasTexture(c);
  t.format = THREE.RedFormat;
  t.onUpdate = () => (c.width = c.height = 1); // the graphics chip has it now, so the drawing can go
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  const k = height / px,
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(w * k, h * k).translate(0, (h * k) / 2 - 0.32 * height, 0),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
        uniforms: { ...share(...EVE), t: v(t), uShow: v(0), uInk: v(0.92) },
        vertexShader: `
            varying vec2 v;
            varying vec3 vW;
            void main(){
              v = uv;
              vec4 w = modelMatrix * vec4(position, 1.);
              vW = w.xyz;
              gl_Position = projectionMatrix * viewMatrix * w;
            }
          `,
        fragmentShader: `
          varying vec2 v;
          uniform sampler2D t;
          uniform float uShow, uInk;
          ${EVENING} void main(){
            float a = texture2D(t, v).r * uInk;
            a *= step(v.x * .75 + (1. - v.y) * .25, uShow);
            if (a < .02) discard;
            gl_FragColor = vec4(night() > 0. ? vec3(.8, .8, .77) : vec3(.0035), a);
          }
        `,
      }),
    );
  m.renderOrder = 1;
  m.visible = false;
  return m;
}
