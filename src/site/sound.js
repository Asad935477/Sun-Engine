// The sound of the plant. It is all built here, without recordings, from 50 Hz, the hum of the grid, and its multiples.
import { clamp } from '../math.js';

export const HZ = 50;
const TUNED = 84.5; // cents. The music is in C sharp minor. 50 Hz lies next to its notes, 52.5 Hz is one of them
export function makeSound(ctx) {
  const out = ctx.createGain(), // everything of the plant
    master = ctx.createGain(), // on and off
    press = ctx.createDynamicsCompressor(),
    t0 = ctx.currentTime,
    rate = ctx.sampleRate;
  press.threshold.value = -16;
  press.ratio.value = 3;
  press.attack.value = 0.02;
  press.release.value = 0.3;
  master.gain.value = 0;
  out.connect(master).connect(press).connect(ctx.destination);
  const gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    },
    filter = (type, f, q, to) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      if (to) b.connect(to);
      return b;
    };
  const buffer = (sec, fill) => {
    const b = ctx.createBuffer(2, sec * rate, rate);
    for (let c = 0; c < 2; c++) fill(b.getChannelData(c), c);
    return b;
  };
  const white = buffer(4, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }),
    brown = buffer(6, (d) => {
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = l * 3.5;
      }
      const n = (rate / 5) | 0;
      for (let i = 0; i < n; i++) {
        const k = i / n;
        d[d.length - n + i] = d[d.length - n + i] * (1 - k) + d[i] * k;
      }
    });
  const hall = ctx.createConvolver();
  hall.buffer = buffer(4.5, (d) => {
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length,
        k = 0.12 + 0.75 * (1 - t) ** 3;
      l += k * (Math.random() * 2 - 1 - l);
      d[i] = l * (1 - t) ** 3.2 * Math.min(1, i / (rate * 0.012));
    }
  });
  const room = gain(0.9, out),
    send = gain(1);
  send.connect(hall).connect(room);
  let tuned = false; // the music plays
  const voices = []; // every tone, so all of them can be tuned together
  const loop = (b, to, speed = 1) => {
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.playbackRate.value = speed;
      s.connect(to);
      s.start(t0);
      return s;
    },
    tone = (type, f, to, detune = 0) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = detune;
      voices.push([o, detune]);
      o.connect(to);
      o.start(t0);
      return o;
    };

  // The bed: overtones of 50 Hz. Every chapter opens other ones
  const bedOut = gain(1, out),
    bedLow = filter('lowpass', 900, 0.4, bedOut);
  bedLow.connect(gain(0.5, send));
  const PART = [1, 1.5, 2, 3, 4, 5, 6, 8, 9, 10],
    bed = PART.map((k, i) => {
      const g = gain(0, bedLow);
      for (const d of [-4, 5]) {
        const p = ctx.createStereoPanner();
        p.pan.value = (d / 5) * (i % 2 ? 0.7 : -0.7);
        p.connect(g);
        tone(i < 3 ? 'triangle' : 'sine', HZ * k, p, d + i);
      }
      const slow = ctx.createOscillator(),
        depth = gain(0);
      slow.frequency.value = 0.05 + i * 0.017;
      slow.connect(depth).connect(g.gain);
      slow.start(t0);
      return { g, depth, k };
    });
  const CHORD = {
    dawn: [0.5, 0.3, 0.34, 0.2, 0.16, 0.16, 0, 0, 0.05, 0],
    light: [0.3, 0.2, 0.3, 0.26, 0.2, 0.24, 0.16, 0.1, 0.1, 0.06],
    heat: [0.7, 0.5, 0.3, 0.3, 0.12, 0.06, 0, 0, 0, 0],
    dusk: [0.5, 0.5, 0.4, 0.16, 0.22, 0, 0.18, 0, 0.1, 0],
    machine: [0.7, 0.3, 0.5, 0.1, 0.26, 0, 0.1, 0.1, 0, 0],
    air: [0.2, 0, 0.2, 0.3, 0.1, 0.3, 0.16, 0.18, 0.16, 0.12],
    water: [0.12, 0.06, 0.24, 0.22, 0.3, 0.12, 0.26, 0.12, 0.2, 0.1],
    town: [0.6, 0.34, 0.4, 0.3, 0.3, 0.3, 0.12, 0.12, 0.06, 0.05],
    quiet: [0.22, 0.12, 0.14, 0.1, 0.1, 0.06, 0.04, 0, 0.03, 0],
  };
  // Some places have little to hear. This lifts them, so the plant is about equally loud everywhere, also under the music
  const LIFT = { dawn: 1.5, light: 1.5, heat: 0.85, dusk: 1.15, machine: 1.1, air: 1.3, water: 1.35, town: 1.2, quiet: 2.2 };
  // The machines
  const mk = (src, type, f, q, wet = 0.25) => {
    const g = gain(0, out),
      b = filter(type, f, q, g);
    g.connect(gain(wet, send));
    loop(src, b);
    return { g, b };
  };
  const wind = mk(brown, 'bandpass', 260, 0.6),
    fire = mk(brown, 'lowpass', 160, 0.8, 0.1),
    hiss = mk(white, 'bandpass', 3200, 0.7, 0.2),
    bubble = mk(brown, 'bandpass', 520, 3.5, 0.4),
    shaft = mk(brown, 'bandpass', 180, 6, 0.3);
  const spinG = gain(0, out),
    spinF = filter('lowpass', 700, 2, spinG);
  spinG.connect(gain(0.3, send));
  const spinO = [1, 2, 3.01, 6].map((k, i) => {
    const g = gain([0.5, 0.3, 0.14, 0.05][i], spinF);
    return { o: tone(i ? 'sawtooth' : 'triangle', 25 * k, g), k };
  });
  const humG = gain(0, out),
    humF = filter('bandpass', 300, 1.2, humG);
  for (const k of [2, 4, 6]) tone('sawtooth', HZ * k, gain(0.3 / k, humF), k);
  humG.connect(gain(0.2, send));
  const rayG = gain(0, out);
  rayG.connect(gain(0.9, send));
  const sharp = gain(1, rayG); // the two tones that do not fit the music
  [12, 15, 16, 18, 20].forEach((k, i) => {
    const g = gain(0.1, k % 5 ? rayG : sharp);
    tone('sine', HZ * k, g, i * 3);
    const l = ctx.createOscillator(),
      d = gain(0.09);
    l.frequency.value = 0.13 + i * 0.07;
    l.connect(d).connect(g.gain);
    l.start(t0);
  });

  const to = (p, v, t, slow = 0.35) => p.setTargetAtTime(v, t, slow);
  let nextDrop = 0;
  const ping = (f, v, t, long = 1.2, bend = 1) => {
    const o = ctx.createOscillator(),
      g = gain(0);
    o.frequency.setValueAtTime(f * bend, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g);
    g.connect(out);
    g.connect(gain(1.1, send));
    o.start(t);
    o.stop(t + long + 0.05);
  };
  const burst = (v, t, from, till, long, type = 'bandpass') => {
    const s = ctx.createBufferSource(),
      f = filter(type, from, 0.9),
      g = gain(0);
    s.buffer = white;
    s.connect(f).connect(g);
    g.connect(out);
    g.connect(gain(0.6, send));
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(till, t + long);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + long * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.start(t, Math.random() * 2);
    s.stop(t + long + 0.05);
  };
  const thud = (v, t, f = 100, long = 1.4) => {
    const o = ctx.createOscillator(),
      g = gain(0);
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(HZ * 0.75, t + 0.35);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g);
    g.connect(out);
    g.connect(gain(0.35, send));
    o.start(t);
    o.stop(t + long + 0.05);
  };
  return {
    out: master,
    level(v, slow = 0.4, t = ctx.currentTime) {
      to(master.gain, v, t, slow);
    },
    /** on: the music plays. Then only the noises of the plant are left here, and every tone fits the music. */
    tune(on, t = ctx.currentTime) {
      tuned = on;
      for (const [o, cents] of voices) to(o.detune, cents + (on ? TUNED : 0), t, 0.4);
      to(sharp.gain, on ? 0 : 1, t);
      to(rayG.gain, 0, t);
    },
    // mood: which overtones. near: how close you are to things, 0 to 1
    set(S, mood, near, t = ctx.currentTime) {
      const c = CHORD[mood] ?? CHORD.quiet;
      to(out.gain, tuned ? 1.15 : (LIFT[mood] ?? 1), t, 0.9);
      bed.forEach((b, i) => {
        const v = tuned ? 0 : c[i]; // the music has its own hum, in tune with the melody
        to(b.g.gain, v * 0.105, t, 0.9);
        to(b.depth.gain, v * 0.045, t, 0.9);
      });
      to(
        bedLow.frequency,
        mood === 'light' ? 1700 : mood === 'heat' ? 480 : mood === 'air' || mood === 'water' ? 1400 : 850,
        t,
        1,
      );
      to(wind.g.gain, (tuned ? 0.24 : 0.05) + 0.24 * (near.air ?? 0), t, 0.7); // with music the plant has no hum, so there is always some wind
      to(wind.b.frequency, 220 + 420 * (near.air ?? 0), t, 1);
      to(fire.g.gain, 0.55 * (near.fire ?? 0) * S.fire, t);
      to(hiss.g.gain, 0.05 * (near.steam ?? 0) * S.steam, t);
      to(bubble.g.gain, 0.5 * (near.boil ?? 0) * S.boil, t);
      const r = S.spin / 7,
        sp = near.spin ?? 0;
      to(spinG.gain, 0.2 * sp * clamp(r * 1.6), t);
      for (const { o, k } of spinO) to(o.frequency, Math.max(4, 50 * r) * k, t, 0.12);
      to(spinF.frequency, 160 + 900 * r, t);
      to(shaft.g.gain, 0.6 * sp * clamp(r), t);
      to(shaft.b.frequency, 80 + 260 * r, t);
      to(humG.gain, 0.13 * (near.town ?? 0) * S.town, t, 0.6);
      to(rayG.gain, tuned ? 0 : 0.1 * (near.rays ?? 0) * S.rays, t, 0.8);
      if (near.water && t > nextDrop) {
        if (nextDrop)
          ping(
            tuned
              ? HZ * 1.05 * [12, 16, 18, 24, 27, 32][(Math.random() * 6) | 0]
              : HZ * [12, 15, 16, 18, 20, 24][(Math.random() * 6) | 0],
            0.05 * near.water * (0.4 + Math.random() * 0.6),
            t + 0.02,
            1,
            1.5,
          );
        nextDrop = t + 0.35 + Math.random() * 1.3;
      }
    },
    hit(name, t = ctx.currentTime + 0.01) {
      if (name === 'flight') burst(0.07, t, 260, 1500, 1.5);
      if (name === 'cut') {
        burst(0.16, t, 500, 5200, 0.42);
        thud(0.5, t + 0.36);
      }
      if (name === 'logo') {
        thud(0.8, t, 130, 3);
        for (const [i, k] of [4, 6, 8, 10, 12].entries()) ping(HZ * k, 0.075 - i * 0.008, t + 0.62 + i * 0.045, 4.2);
      }
      if (name === 'done') for (const [i, k] of [8, 12, 16].entries()) ping(HZ * k, 0.06, t + i * 0.09, 2.4);
      if (name === 'evening') {
        burst(0.1, t, 260, 2600, 3.2);
      }
    },
  };
}
// What you hear at one moment of the film
const MOODS = [
  [0.035, 'dawn'],
  [0.119, 'light'],
  [0.2805, 'heat'],
  [0.3646, 'dusk'],
  [0.4801, 'machine'],
  [0.6182, 'air'],
  [0.7478, 'water'],
  [0.8756, 'town'],
  [2, 'quiet'],
]; // until when, and which mood

/** The mood of the film at p, and how near we are to everything that makes a sound. */
export function filmMood(p) {
  const near = (from, to, soft = 0.02) => clamp(Math.min((p - from) / soft, (to - p) / soft));
  return {
    mood: MOODS.find(([until]) => p < until)[1],
    near: {
      air: Math.max(near(0.4801, 0.6882), 0.35 * near(0, 0.112), 0.4 * near(0.8756, 1)),
      rays: near(0.0491, 0.1681),
      fire: Math.max(near(0.112, 0.2315), 0.7 * near(0.175, 0.2876)),
      boil: near(0.3646, 0.4206),
      steam: near(0.4066, 0.518),
      spin: near(0.4066, 0.518),
      water: near(0.6182, 0.8056),
      town: near(0.7478, 0.9194),
    },
  };
}
export const machineMood = {
  dial: ['dusk', { air: 0.4 }],
  field: ['light', { rays: 1, air: 0.25, fire: 0.3 }],
  tower: ['heat', { fire: 1, rays: 0.6 }],
  tanks: ['heat', { fire: 0.7, spin: 0.25 }],
  steam: ['machine', { boil: 1, steam: 0.2 }],
  turbine: ['machine', { spin: 1, steam: 1, town: 0.7 }],
  cooler: ['air', { air: 0.9 }],
  well: ['water', { water: 1, air: 0.15 }],
  plan: ['quiet', { town: 0.2 }],
  now: ['quiet', { air: 0.5, spin: 0.15 }],
  tour: ['quiet', {}],
  facts: ['quiet', {}],
};
