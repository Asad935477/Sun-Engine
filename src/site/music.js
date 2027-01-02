// The music: four layers that always run together, in the files assets/music-*.dat.
//   tune: the melody, far away in a big hall. bass: low hits from the next room.
//   band: the plant plays. Turbine blades, steam, pipes, relays and water. hum: the grid, tuned to the chords of the melody.
// Every scene of the film only says how loud each layer is (MIX in data/film.js). So nothing ever starts or stops, it comes and goes.
// music-end.dat is the one long hit for the logo.
// The files are normal mp3 files. They are not called .mp3, because download managers catch those and the page would stay silent.
import { MIX } from '../data/film.js';

const BAR = 240 / 143; // seconds. The music has 143 beats a minute
const LAYERS = { tune: [16, 0.4], band: [16, 0.5], hum: [4, 0.13], bass: [8, 0.32] }; // how many bars until it repeats, and how loud it is at 1
const RATE = { tune: 24000, hum: 12000, bass: 12000 }; // samples per second. These layers have no high tones, so they need less memory
const SAFE = 0.15; // every file goes on for half a second like its beginning, so the jump back can be anywhere in there
const ARRIVE = 5; // seconds. So slowly the music comes at the start
const load = (name) =>
  fetch(new URL(`../../assets/music-${name}.dat`, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)));

// The other places. open: up to which tone you hear it, in Hz
const MACHINE = { tune: 0.8, band: 0.6, hum: 0.8, bass: 0.3, open: 1400 };
const PLACE = {
  plan: { tune: 0.9, band: 0.35, hum: 0.6, bass: 0 },
  now: { tune: 0.9, band: 0.35, hum: 0.6, bass: 0 },
  facts: { tune: 0.7, band: 0, hum: 0.4, bass: 0, open: 3000 },
  tour: { tune: 0.7, band: 0, hum: 0.4, bass: 0, open: 3000 },
};

export function makeMusic(ctx) {
  const decode = (n, data) => (RATE[n] ? new OfflineAudioContext(1, 1, RATE[n]) : ctx).decodeAudioData(data);
  const gain = (v, to) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  };
  const out = gain(0, ctx.destination); // on and off
  const all = gain(0, out); // the four layers
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.Q.value = 0.5;
  tone.frequency.value = 18000;
  tone.connect(all);
  const last = gain(0.45, out); // the hit at the logo
  const layers = {};
  for (const n in LAYERS) layers[n] = gain(0, tone);

  let files, loading, ring;
  let begun = 0; // when the layers started
  let onset = 0; // where the hit begins in its file. Some browsers put a little silence before an mp3
  let over = false; // the logo is there, so the layers are silent
  let wanted = false;
  let at = 'film';
  let mix = null; // what plays now
  const soft = (p, v, slow, t = ctx.currentTime) => p.setTargetAtTime(v, t, slow);

  function set(m, slow) {
    if (m === mix || !begun) return;
    mix = m;
    // On the next bar. The layers run on, so it always fits
    const t = begun + Math.ceil((ctx.currentTime - begun) / BAR) * BAR;
    for (const n in layers) {
      layers[n].gain.cancelScheduledValues(ctx.currentTime);
      soft(layers[n].gain, m[n] * LAYERS[n][1], m.slow ?? slow, t);
    }
    tone.frequency.cancelScheduledValues(ctx.currentTime);
    soft(tone.frequency, m.open ?? 18000, 0.6);
  }
  function start() {
    if (begun || !files || !wanted) return;
    begun = ctx.currentTime + 0.05;
    for (const n in LAYERS) {
      const s = ctx.createBufferSource();
      s.buffer = files[n];
      s.loop = true;
      s.loopStart = SAFE;
      s.loopEnd = SAFE + LAYERS[n][0] * BAR;
      s.connect(layers[n]);
      s.start(begun);
    }
    if (!over) soft(all.gain, 1, ARRIVE, begun);
  }
  return {
    get ready() {
      return !!files;
    },
    get state() {
      return over ? 'end' : begun ? (at === 'film' ? `scene ${MIX.indexOf(mix)}` : at) : 'silent';
    },
    out,
    load: () =>
      (loading ??= Promise.all(['end', ...Object.keys(LAYERS)].map((n) => load(n).then(async (b) => [n, await decode(n, b)])))
        .then((list) => {
          files = Object.fromEntries(list);
          const d = files.end.getChannelData(0);
          onset = Math.max(0, d.findIndex((v) => Math.abs(v) > 0.2) / files.end.sampleRate - 0.002);
          start();
        })
        .catch(() => (loading = null))), // without the files there is only the plant
    set(on) {
      wanted = on;
      soft(out.gain, on ? 1 : 0, on ? 0.4 : 0.08);
      start();
    },
    go: (id) => (at = id),
    /** Runs in every picture. p: the moment of the film. */
    run(p) {
      if (!begun || over) return;
      if (at === 'film') set(MIX.findLast((m) => m.at <= p), 1.4);
      else set(PLACE[at] ?? MACHINE, 0.9);
    },
    /** The logo is here: the music stops wherever it is, and the hit rings out. */
    finish() {
      over = true;
      const t = ctx.currentTime;
      all.gain.cancelScheduledValues(t);
      soft(all.gain, 0, 0.004);
      if (!files) return;
      const s = ctx.createBufferSource();
      const g = gain(1, last);
      s.buffer = files.end;
      s.connect(g);
      s.start(0, onset);
      ring = { s, g };
    },
    /** Away from the logo: the music comes back as slowly as at the start. */
    again() {
      over = false;
      if (ring) {
        soft(ring.g.gain, 0, 0.4);
        ring.s.stop(ctx.currentTime + 2);
        ring = null;
      }
      if (begun) soft(all.gain, 1, ARRIVE / 2);
    },
  };
}
