// The engine: takes a state (see state.js) and draws it. It knows nothing about the film, the pages or the texts.
import * as THREE from 'three';
import { clamp, ease, mix, step } from '../math.js';
import { CHAPTERS } from '../data/film.js';
import { build, land, LAT } from './plant.js';
import { U, INK, PAPER, HEAT, solid, lines, shade, hot, salt, dome, stars, water, word, drawWords } from './materials.js';
import { mirrors } from './mirrors.js';
import { lens } from './lens.js';
import { makeBeam } from './beam.js';
import { makeDrift, makeFlows } from './drift.js';
import { makeStrings } from './strings.js';
import { makeSphere } from './sphere.js';
import { PARTS, sunAt } from './state.js';

// From the best picture to the lightest one, for old phones and computers without a graphics chip.
// max: pixel ratio. cap: pixels in all. soft: soft focus. samples: smooth edges. shade: size of the shadow picture. drops: how much steam. light: skips what is hard to see
const LEVELS = [
  { max: 1.5, cap: 3.2e6, soft: true, samples: 4, shade: 3072 },
  { max: 1.5, cap: 1.35e6, soft: true, samples: 4, shade: 2048 },
  { max: 1.25, cap: 1.15e6, soft: false, samples: 4, shade: 2048 },
  { max: 1, cap: 8e5, soft: false, samples: 2, shade: 1024 },
  { max: 1, cap: 4.4e5, soft: false, samples: 0, shade: 1024, drops: 0.5 },
  { max: 0.8, cap: 2.4e5, soft: false, samples: 0, shade: 512, drops: 0.25, light: true },
];

export function create(canvas, { calm = false, names = {} } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NoToneMapping;
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 900);
  const post = lens(renderer);
  world.fog = new THREE.Fog(PAPER.clone(), 60, 260);

  // ---------------------------------------------------------------- light and sky
  const sun = new THREE.DirectionalLight(0xfff0e0, 3);
  const sky = new THREE.HemisphereLight(0xf4f8fa, 0x9c948c, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 220 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  const night = stars(small ? 700 : 1500);
  world.add(sun, sun.target, sky, dome(), night);

  // ---------------------------------------------------------------- the plant
  // Every machine has its own set of materials, so it can melt away and be dimmed on its own
  const sets = {};
  const kits = (id) => {
    if (sets[id]) return sets[id];
    const shown = { uShown: { value: 1 }, uTop: { value: PARTS[id] ?? 24 } };
    return (sets[id] = {
      shown,
      solid: solid('#f1f1ee', { shown }),
      glass: solid('#f1f1ee', { glass: true, shown }),
      front: lines(0.55, 0.92, { shown }),
      back: lines(0, 0.1, { behind: true, shown }),
      land: lines(0.3, 0.34, { far: 0.75 }),
      shade: PARTS[id] && shade(shown),
      fire: hot(shown),
      hot: salt(1.5, shown),
      cold: salt(0.16, shown),
      none: new THREE.MeshBasicMaterial({ visible: false }),
    });
  };
  const plant = build(kits);
  const around = land(kits('land'));
  const field = mirrors(plant.spots, kits('field').shown);
  const pool = water();
  const beam = makeBeam();
  const flows = makeFlows(plant.pipes);
  const drift = makeDrift(small, around.lamps);
  const strings = makeStrings(kits('strings').shown);
  const sphere = makeSphere(small);
  world.add(plant.root, around.group, ground(), field.group, pool, beam.mesh, ...flows, strings.group, sphere.group);
  world.add(...Object.values(drift));
  const place = beam.place;

  // ---------------------------------------------------------------- words in the landscape
  const type = {};
  function setType(low) {
    const put = (id, big, ja, { at, turn, tall }) => {
      const m = word(big, ja, tall, low ? 128 : 256);
      const old = type[id]; // the font came late, so this word is drawn again
      if (old) {
        m.visible = old.visible;
        m.material.uniforms.uShow.value = old.material.uniforms.uShow.value;
        world.remove(old);
        for (const u of Object.values(old.material.uniforms)) if (u.value?.isTexture) u.value.dispose();
        old.material.dispose();
        old.geometry.dispose();
      }
      m.position.set(...at);
      m.rotation.y = turn;
      world.add(m);
      type[id] = m;
    };
    for (const c of CHAPTERS) if (c.type) put(c.id, ...names[c.id], c.type);
    put('title', 'Sun  engine', '', { at: [70, 29, 13.5], turn: -Math.PI / 2 + 0.02, tall: 17.5 });
  }

  // ---------------------------------------------------------------- size and quality
  let W = 1;
  let H = 1;
  let ratio = 1;
  let portrait = false;
  let level = small ? 1 : 0;
  let wanted = level; // a new level waits for the next picture, so the screen is never empty in between
  let shadowKey = '';
  function size(again) {
    const q = LEVELS[level];
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight; // as tall as the screen without the address bar, so it does not jump when the bar slides away
    if (again !== true && w === W && h === H) return;
    W = w;
    H = h;
    portrait = W / H < 0.9;
    ratio = Math.min(devicePixelRatio, q.max, Math.sqrt(q.cap / (W * H)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    post.focus = q.soft;
    post.light = !!q.light;
    post.size((W * ratio) | 0, (H * ratio) | 0, q.samples);
    for (const k of ['puffs', 'steam', 'boil', 'dust']) {
      const g = drift[k].geometry;
      g.setDrawRange(0, (g.attributes.seed.count * (q.drops ?? 1)) | 0);
    }
    for (const d of Object.values(drift)) d.material.uniforms.uS.value = H * ratio;
    sphere.uniforms.uS.value = H * ratio;
    sphere.sparks.geometry.setDrawRange(0, (sphere.sparks.geometry.attributes.seed.count * (q.drops ?? 1)) | 0);
    night.material.uniforms.uS.value = Math.max(1, ratio * 1.1);
    const s = Math.min(q.shade, small ? 1536 : 3072);
    if (sun.shadow.mapSize.x !== s) {
      sun.shadow.mapSize.setScalar(s);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      shadowKey = '';
    }
  }
  addEventListener('resize', size);
  size(true);
  // A graphics driver can crash and start again. Then everything has to go to the chip once more
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => (lost = true));
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    shadowKey = '';
    drawWords();
    size(true);
    setType(portrait);
  });

  // ---------------------------------------------------------------- drawing one state
  const V = () => new THREE.Vector3();
  const dir = V();
  const look = V();
  const v1 = V();
  const v2 = V();
  const LOW = [new THREE.Color('#ead0be'), new THREE.Color('#c4b9b4')]; // the sky near the horizon and high up, when the sun is low
  const HIGH = new THREE.Color('#bcc5c9');
  const DEEP = [new THREE.Color('#101416'), INK];
  let spin = 0;
  let count = 0;

  function drawSky(S, time) {
    const high = sunAt(S.hour, dir).y;
    const day = step(-0.06, 0.22, high);
    const low = step(0.02, 0.42, high);
    const dark = step(0.02, 1, 1 - day);
    U.uSun.value.copy(dir);
    U.uDay.value = day;
    U.uLow.value.copy(LOW[0]).lerp(PAPER, low).lerp(DEEP[0], dark);
    U.uHigh.value.copy(LOW[1]).lerp(HIGH, low).lerp(DEEP[1], dark);
    world.fog.color.copy(U.uLow.value);
    sun.position.copy(dir).multiplyScalar(110);
    sun.position.y = Math.max(5, sun.position.y);
    sun.intensity = 2.7 * step(0, 0.2, high) + 0.2 * day;
    sky.intensity = mix(0.7, 1.42, day);
    night.quaternion.setFromAxisAngle(
      v1.set(0, Math.sin(LAT), -Math.cos(LAT)),
      (-S.hour * Math.PI) / 12 - time * 0.002,
    );
    post.bright.cut.value = mix(0.8, 1.02, day);
    return day;
  }

  function drawPlant(S, dt) {
    const split = S.cut !== null;
    const isNight = split ? 1 : step(-12, 12, S.front);
    const ghosts = (S.front > -46 || split) && !LEVELS[level].light; // the faint lines behind things. By day nobody can see them
    U.uFront.value = Math.abs(S.front) > 46 ? Math.sign(S.front) * (46 + (Math.abs(S.front) - 46) * 60) : S.front; // inside the plant it creeps, outside it races to the horizon
    U.uSplit.value = split ? 1 : 0;
    U.uRag.value = split ? 0.035 : 1;
    if (!split) U.uDir.value.set(S.dawn ? -1 : 1, 0, 0); // the evening and the morning both come from the east

    for (const id in sets) {
      const set = sets[id];
      const bright = S.dim[id === 'skin' ? 'cooler' : id] ?? 1;
      set.shown.uShown.value = S.show[id] ?? 1;
      set.front.uniforms.uSoft.value = set.land.uniforms.uSoft.value = bright;
      set.back.uniforms.uSoft.value = bright * bright;
      set.back.visible = ghosts;
    }
    field.lines.uniforms.uSoft.value = S.dim.field ?? 1;
    for (const g of plant.pieces) {
      const d = g.userData;
      const k = ease(clamp((S.open[d.id] ?? 0) * 1.35 - d.order * 0.6));
      g.visible = (S.show[d.id] ?? 1) > 0;
      if (d.k === k) continue;
      d.k = k;
      if (d.y !== undefined) g.position.y = d.y + (d.id ? d.out.y * k : 0);
      else g.position.copy(d.out).multiplyScalar(k);
    }
    const { rotor, hot, cold } = plant.moving;
    spin += dt * S.spin;
    rotor.rotation.x = spin;
    rotor.visible = S.show.turbine > 0;
    hot.scale.y = 0.15 + 3 * S.hot;
    cold.scale.y = 0.15 + 3 * S.cold;
    kits('tower')
      .fire.uniforms.uColor.value.copy(HEAT)
      .multiplyScalar(mix(0.35, 2.4, S.fire));
    U.uCore.value.w = 2.2 * S.fire * S.show.tower;
    U.uTank.value.set(-8, 0.4 + 3 * S.hot, 7, mix(0.8, 1.3, S.open.tanks) * step(0, 0.1, S.hot) * S.show.tanks);
    pool.position.y = S.water;
    strings.group.visible = S.show.strings > 0;
    strings.twist.value = S.twist;

    field.group.visible = S.show.field > 0;
    U.uTarget.value.set(...S.target);
    U.uSpread.value = S.spread;
    U.uAimed.value = S.aimed;
    const rays = S.rays * S.show.field;
    field.rays.material.uniforms.uRay.value = rays;
    field.rays.visible = sphere.group.visible = rays > 0.001;
    sphere.uniforms.uBall.value = ease(rays);

    const amount = (o, name, v) => {
      o.material.uniforms[name].value = v;
      o.visible = v > 0.001;
    };
    for (const f of flows) amount(f, 'uFlow', S.flow * isNight * S.show.pipes);
    amount(drift.steam, 'uAmount', S.steam * isNight * S.show.turbine);
    amount(drift.boil, 'uAmount', S.boil * isNight * S.show.steam);
    amount(drift.puffs, 'uAmount', S.puffs * S.show.sky);
    amount(drift.lamps, 'uOn', S.town);
    drift.steam.material.uniforms.uApart.value = 0.85 * ease(clamp(S.open.turbine * 1.35 - 0.12));

    beam.mesh.visible = S.beam > 0;
    beam.mesh.material.uniforms.uBeam.value = S.day;
    U.uGain.value = S.beam;
    U.uHead.value = S.head;
    U.uTail.value = S.tail;
    beam.at(S.head, U.uTip.value);
    U.uTipC.value.copy(beam.tone(S.head)).multiplyScalar(S.beam * S.lamp * beam.lit(S.head));
  }

  // The shadow picture is only drawn again when something in it has moved
  function drawShadows(S) {
    sun.castShadow = S.front < 46;
    if (!sun.castShadow || dir.y <= 0.01) return;
    const list = (o) => Object.values(o).map((q) => q.toFixed(3));
    const key = [
      (S.hour * 60).toFixed(0),
      list(S.open),
      list(S.show),
      S.target.map((q) => q.toFixed(1)),
      S.aimed.toFixed(2),
    ].join('|');
    const turning = S.show.turbine > 0 && S.spin > 0.5 && S.front < 40 && (S.show.tower === 0 || S.open.turbine > 0.05);
    count++;
    if ((key !== shadowKey && (level < 2 || count % 2)) || (turning && count % 3 === 0)) {
      shadowKey = key;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  function setCamera(S, time, day) {
    camera.position.set(...S.cam);
    look.set(...S.look);
    world.fog.near = Math.max(mix(80, 50, day), camera.position.y * 0.62);
    world.fog.far = Math.max(mix(260, 290, day), camera.position.y * 2.2);
    U.uFog.value.set(world.fog.near, world.fog.far);
    camera.fov = Math.min(95, S.fov);
    if (!calm) {
      camera.position.x += Math.sin(time * 0.31) * 0.05 * S.sway;
      camera.position.y += Math.sin(time * 0.43) * 0.04 * S.sway;
    }
    // Looking straight down there is no "up", so north takes over
    const down = S.north * step(0.8, 0.995, v1.subVectors(camera.position, look).normalize().y);
    camera.up.set(0, 1, 0);
    if (down) camera.up.lerp(v2.set(0, 0, -1), down).normalize();
    camera.lookAt(look);
    camera.rotateZ(S.roll);
    if (portrait && S.turn) camera.rotateY(S.turn);
    if (S.shift[0] || S.shift[1]) camera.setViewOffset(W, H, -S.shift[0] * W, -S.shift[1] * H, W, H);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    U.uPx.value = (tan * 2) / (H * ratio);
    if (S.cut !== null) {
      // A clean cut at 45 degrees is a plane through the eye. S.cut: its distance from the middle, in screen heights
      const m = camera.matrixWorld.elements;
      const s = S.cut * 2 * tan;
      U.uDir.value.set(m[0] - m[4] + s * m[8], m[1] - m[5] + s * m[9], m[2] - m[6] + s * m[10]).normalize();
      U.uFront.value = -U.uDir.value.dot(camera.position);
    }
  }

  // After every picture a sign goes to the graphics chip. When it comes back, the chip has finished that picture
  const signs = [];
  /** How far behind the chip is: how many pictures it still has to draw, and for how long the oldest one has been waiting */
  function behind() {
    const gl = renderer.getContext();
    while (signs.length && (lost || gl.getSyncParameter(signs[0].sign, gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(signs.shift().sign);
    return { pictures: signs.length, ms: signs.length ? performance.now() - signs[0].at : 0 };
  }
  function draw(S, time, dt) {
    if (lost) return;
    if (!probe) {
      paint(S, time, dt);
      const gl = renderer.getContext();
      const sign = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sign) signs.push({ sign, at: performance.now() });
      return;
    }
    finish();
    const start = performance.now();
    paint(S, time, dt);
    finish();
    probe.took.push(performance.now() - start);
    if (probe.took.length < 7) return;
    const { took, done } = probe;
    probe = null;
    done(took.slice(1).sort((a, b) => a - b)[1]); // the first one may still build something, and the fastest can be luck
  }
  function paint(S, time, dt) {
    if (wanted !== level) {
      level = wanted;
      size(true);
    }
    U.uTime.value = time;
    const day = drawSky(S, time);
    drawPlant(S, dt);
    drawShadows(S);
    setCamera(S, time, day);
    post.render(world, camera, S.focus ?? camera.position.distanceTo(look), S.soft);
  }

  /** Where a point of the plant is on the screen, in pixels. */
  function project(p) {
    v1.set(...p).project(camera);
    return { x: ((v1.x + 1) / 2) * W, y: ((1 - v1.y) / 2) * H, on: v1.z < 1 };
  }

  const pixel = new Uint8Array(4);
  /** Reading one pixel makes the graphics chip finish first. */
  function finish() {
    const gl = renderer.getContext();
    renderer.setRenderTarget(null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  }
  /** Times the next pictures while they are drawn anyway, so nobody sees the measurement. done(ms) */
  let probe = null;
  function time(done) {
    probe = { took: [], done };
  }

  /** How long one picture really takes on this device, in milliseconds. This stops everything for a moment, so it is only for the opening. */
  function cost(S, many = 1) {
    let best = 1e9;
    for (let i = 0; i < 4; i++) {
      const start = performance.now();
      for (let k = 0; k < many; k++) draw(S, 8 + i, 0.016);
      finish();
      const took = (performance.now() - start) / many;
      if (i && took > 90) return took;
      if (i) best = Math.min(best, took);
    }
    return best;
  }

  return {
    draw,
    project,
    cost,
    time,
    setType,
    type,
    place,
    field,
    camera,
    world,
    renderer,
    best: small ? 1 : 0,
    /** Prepares all shaders, one after the other, so the page never stops for long: for the light of the day and for the night, when nothing throws a shadow.
     *  step(0 to 1): how many are ready. rest(): lets the browser breathe */
    async compile(step, rest) {
      const seen = new Set();
      const things = [];
      world.traverse((o) => {
        if (!o.material || seen.has(o.material)) return;
        seen.add(o.material);
        things.push(o);
      });
      const jobs = [];
      for (const shadows of [false, true])
        for (const o of things)
          jobs.push(() => {
            sun.castShadow = shadows;
            renderer.setRenderTarget(post.scene); // shaders for this target are different from those for the screen
            renderer.compile(o, camera, world);
            renderer.setRenderTarget(null);
          });
      const many = renderer.extensions.has('KHR_parallel_shader_compile');
      const lensReady = many && post.compile(camera); // takes long, so it starts first
      let last = performance.now();
      const made = () => renderer.info.programs.length;
      let asked = made(); // so many are surely ready
      for (const [i, job] of jobs.entries()) {
        job();
        // Some browsers build many at the same time and say when one is ready. The others stop the page when you ask, so there they come in small groups
        if (!many && (made() >= asked + 3 || i === jobs.length - 1)) {
          for (const p of renderer.info.programs.slice(asked)) p.getUniforms();
          asked = made();
        }
        step(((i + 1) / jobs.length) * (many ? 0.2 : 0.9));
        if (many || performance.now() - last < 14) continue; // all at once is much faster where that is possible
        await rest();
        last = performance.now();
      }
      const all = renderer.info.programs;
      const until = performance.now() + 20000;
      for (let n = 0; many && n < all.length && performance.now() < until; ) {
        n = all.filter((p) => p.isReady()).length;
        step(0.2 + (0.7 * n) / all.length);
        await rest();
      }
      await (lensReady || post.compile(camera));
      step(1);
    },
    /** Gives all memory back at once. The browser would do that too, but late, and after a few reloads the computer may have none left */
    free() {
      lost = true;
      renderer.dispose();
      renderer.forceContextLoss();
    },
    behind,
    setLevel(n) {
      const before = wanted;
      wanted = clamp(n, 0, LEVELS.length - 1);
      return wanted !== before;
    },
    get level() {
      return wanted;
    },
    get portrait() {
      return portrait;
    },
    get low() {
      return !portrait && H < 500;
    },
  };
}

// The floor inside the wall, with a hole for the well and small crosses every 20 metres
function ground() {
  const shape = new THREE.Shape().absarc(0, 0, 46, 0, Math.PI * 2);
  const hole = [
    [-7, -33],
    [7, -33],
    [7, -19],
    [-7, -19],
  ];
  shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ShapeGeometry(shape, 128).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(g, solid('#d6d6d3', { tones: false }));
  floor.receiveShadow = true;
  const p = [];
  for (let x = -38; x <= 38; x += 2)
    for (let z = -38; z <= 38; z += 2) {
      const well = Math.abs(x) < 8 && Math.abs(z - 26) < 8;
      if (Math.hypot(x, z) < 38 && !well)
        p.push(x - 0.1, 0.02, z, x + 0.1, 0.02, z, x, 0.02, z - 0.1, x, 0.02, z + 0.1);
    }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  q.setAttribute('weight', new THREE.Float32BufferAttribute(new Array(p.length / 3).fill(0.7), 1));
  return new THREE.Group().add(floor, new THREE.LineSegments(q, lines(0.5, 0.42)));
}
