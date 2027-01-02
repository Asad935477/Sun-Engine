import * as THREE from 'three';
import { U, v } from './materials.js';

// The lens: soft focus, glow, grain, a little darkness in the corners
const FULL = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function lens(renderer) {
  const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }),
    // Half as much memory to read and write as normal, which is what slows down a chip that shares its memory with the computer. Less fine colours, but the grain hides that
    light = renderer.extensions.has('EXT_color_buffer_float') ? { format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' } : {},
    scene = target({
      ...light,
      samples: 4,
      depthBuffer: true,
      depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
    }),
    half = [target(), target()],
    glow = [0, 1, 2, 3].map(() => [target(light), target(light)]),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    stage = new THREE.Scene();
  quad.frustumCulled = false;
  stage.add(quad);
  const mat = (fragmentShader, uniforms) =>
    new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const COC = `
        uniform sampler2D z;
        uniform vec4 opt;
        float coc(vec2 q){
          float d = texture2D(z, q).r;
          if (d > .99999) return 0.;
          float n = opt.x, f = opt.y, w = n * f / (f - d * (f - n));
          return clamp(opt.w * (1. / opt.z - 1. / w), -1., 1.);
        }
      `,
    opt = v(new THREE.Vector4(0.05, 900, 10, 0));
  const pre = mat(
    `
      varying vec2 v;
      uniform sampler2D t;
      ${COC} void main(){
        gl_FragColor = vec4(min(texture2D(t, v).rgb, vec3(8.)), coc(v));
      }
    `,
    { t: v(scene.texture), z: v(scene.depthTexture), opt },
  );
  const bokeh = mat(
    `
      varying vec2 v;
      uniform sampler2D t;
      uniform vec2 px;
      uniform float R;
      void main(){
        vec4 c = texture2D(t, v);
        float own = abs(c.a) * R, tot = 1., far = abs(c.a);
        vec3 s = c.rgb;
        for (int i = 1; i < 30; i++) {
          float f = float(i), r = sqrt(f / 29.) * R, a = f * 2.39996;
          vec4 q = texture2D(t, v + vec2(cos(a), sin(a)) * r * px);
          float qc = abs(q.a) * R;
          if (q.a > c.a) qc = min(qc, own * 2.);
          float m = smoothstep(r - 1., r + 1., qc);
          s += mix(s / tot, q.rgb, m);
          far += mix(far / tot, abs(q.a), m);
          tot += 1.;
        }
        gl_FragColor = vec4(s / tot, far / tot);
      }
    `,
    { t: v(half[0].texture), px: v(new THREE.Vector2()), R: v(8) },
  );
  const bright = mat(
    `
      varying vec2 v;
      uniform sampler2D t;
      uniform float cut;
      void main(){
        vec3 c = min(texture2D(t, v).rgb, vec3(12.));
        float l = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * max(0., l - cut) / max(l, .001), 1.);
      }
    `,
    { t: v(null), cut: v(1) },
  );
  const blur = mat(
    `
      varying vec2 v;
      uniform sampler2D t;
      uniform vec2 d;
      void main(){
        vec3 c = texture2D(t, v).rgb * .227;
        c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * .316;
        c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * .0703;
        gl_FragColor = vec4(c, 1.);
      }
    `,
    { t: v(null), d: v(new THREE.Vector2()) },
  );
  const end = mat(
    `
      varying vec2 v;
      uniform sampler2D t, a, b, c, e, h;
      uniform float time, R;
      ${COC}
      float n1(vec2 p){
        vec3 q = fract(vec3(p.xyx) * .1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      void main(){
        vec3 x = texture2D(t, v).rgb;
        if (opt.w > 0.) {
          vec4 s = texture2D(h, v);
          float k = max(abs(coc(v)), s.a) * R;
          x = mix(x, s.rgb, smoothstep(.7, 2.2, k));
        }
        x += texture2D(a, v).rgb * .4 + texture2D(b, v).rgb * .34 + texture2D(c, v).rgb * .3 + texture2D(e, v).rgb * .26;
        x = mix(x, 1. - exp(-(x - .72) / .28) * .28, step(.72, x));
        vec2 q = v - .5;
        x *= 1. - dot(q, q) * .34;
        x = mix(x * 12.92, 1.055 * pow(max(x, 0.), vec3(1. / 2.4)) - .055, step(.0031308, x));
        float g = n1(gl_FragCoord.xy + floor(time * 14.) * 17.) - .5;
        gl_FragColor = vec4(x + g * .05, 1.);
      }
    `,
    {
      t: v(scene.texture),
      a: v(glow[0][0].texture),
      b: v(glow[1][0].texture),
      c: v(glow[2][0].texture),
      e: v(glow[3][0].texture),
      h: v(half[1].texture),
      z: v(scene.depthTexture),
      opt,
      R: bokeh.uniforms.R,
      time: U.uTime,
    },
  );
  const pass = (m, to) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(stage, cam);
  };
  return {
    scene,
    bright: bright.uniforms,
    compile(camera) {
      const all = [pre, bokeh, bright, blur, end].map((m) => {
        quad.material = m;
        renderer.setRenderTarget(m === end ? null : half[0]);
        return renderer.compileAsync(stage, camera);
      });
      return Promise.all(all);
    },
    focus: true,
    light: false,
    size(w, h, samples = 4) {
      if (scene.samples !== samples) {
        scene.samples = samples;
        scene.dispose();
      }
      scene.setSize(w, h);
      const a = w >> 1,
        b = h >> 1;
      half.forEach((x) => x.setSize(a, b));
      bokeh.uniforms.px.value.set(1 / a, 1 / b);
      bokeh.uniforms.R.value = b * 0.018;
      glow.forEach((g, i) => g.forEach((x) => x.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))));
    },
    render(world, camera, dist = 10, amount = 1) {
      opt.value.set(camera.near, camera.far, Math.max(0.2, dist), this.focus ? amount * 0.9 : 0);
      renderer.setRenderTarget(scene);
      renderer.render(world, camera);
      if (opt.value.w > 0) {
        pass(pre, half[0]);
        pass(bokeh, half[1]);
      }
      let from = scene.texture;
      for (const [i, [x, y]] of glow.entries()) {
        if (!i) {
          bright.uniforms.t.value = from;
          pass(bright, x);
        } else {
          blur.uniforms.t.value = from;
          blur.uniforms.d.value.set(0, 0);
          pass(blur, x);
        }
        for (let k = 0; k < (this.light ? 1 : 2); k++) {
          blur.uniforms.t.value = x.texture;
          blur.uniforms.d.value.set((1 + k) / x.width, 0);
          pass(blur, y);
          blur.uniforms.t.value = y.texture;
          blur.uniforms.d.value.set(0, (1 + k) / x.height);
          pass(blur, x);
        }
        from = x.texture;
      }
      pass(end, null);
    },
  };
}
