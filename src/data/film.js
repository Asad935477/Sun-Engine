// The film as tables. Change numbers here first.
//
// SHOTS: every row is one moment of the scroll, from 0 (top) to 1 (end). The camera flies smoothly through all rows and never jumps.
//   at: when. cam: where the camera is. look: what it looks at. fov: lens. roll: tilt.
//   tall: what it looks at on a phone held upright, if that is different.
//   hour: time of day. line: how far the line of light has come (names in ROUTE). front: how far the evening has come over the plant.
//     A row may leave these three out. Then they are worked out from the rows before and after it.
//     Rows without an hour are flights from one machine to the next. In there the camera keeps an even speed.
//   Looking almost straight up or down: keep looking a little to the same side as the rows before and after, or the picture spins around itself.
//   open: which machines are apart, 0 to 1. soft: how strong the soft focus is. focus: distance of the sharpest point.
// prettier-ignore
export const SHOTS = [
  { at: 0, cam: [-38, 2.7, -3], look: [0, 12.4, -0.5], fov: 44, hour: 6.62, line: 'start', front: -60 },
  { at: 0.0386, cam: [-35, 2.6, -9], look: [0, 9.8, -3], fov: 42, hour: 7.1, line: 'mirror', front: -60 },
  { at: 0.063, cam: [-27, 5.4, -17], look: [-3, 6, -6], fov: 40, hour: 7.9, line: 'beam', front: -60 },
  { at: 0.0896, cam: [-19, 11.5, -20], look: [-1, 11, -2], fov: 42, hour: 8.8, line: 'beam', front: -60 },
  { at: 0.1261, cam: [-5, 17, -14], look: [0, 17.6, 0], fov: 40, hour: 10, line: 'head', front: -60, roll: -0.06 },
  { at: 0.1576, cam: [2.2, 20.9, -5.4], look: [0, 20.3, 0], fov: 34, hour: 10.6, line: 'head', front: -60, roll: 0.05 },
  { at: 0.175, cam: [0.7, 20.35, -2.4], look: [0, 20.3, 0], fov: 26, hour: 11, line: 'down', front: -60, soft: 0.3 },
  // Flight: Around the tower and down to the tank
  { at: 0.1953, cam: [-4.6, 23.4, -1.4], look: [-2.6, 15.5, 2.4], fov: 36, roll: 0.02 },
  { at: 0.2156, cam: [-9.8, 24.8, 4.4], look: [-6.8, 6.5, 6.2], fov: 28 },
  // The hot head and the tank are the same round shape
  { at: 0.2317, cam: [-10.6, 25, 7.8], look: [-7.5, 3, 7], fov: 22, hour: 12.2, line: 'tank', open: { tanks: 0.85 }, front: -60 },
  { at: 0.2666, cam: [-13, 13, 16.5], look: [-7, 3, 7.5], fov: 34, hour: 13.4, line: 'tank', open: { tanks: 0.85 }, front: -60, roll: 0.04 },
  // The sun clock: a whole afternoon in one breath
  { at: 0.2981, cam: [-11.8, 9, 18.4], look: [-18.6, 3.2, 11], fov: 40, hour: 14, line: 'tank', open: { tanks: 0.1 }, front: -60 },
  { at: 0.3212, cam: [-13.4, 8.2, 20.4], look: [-18.8, 3.2, 11], fov: 40, hour: 16.3, line: 'tank', front: -46 },
  { at: 0.3541, cam: [-33, 7.5, 31], look: [-14, 5.5, 8], fov: 44, hour: 17.86, line: 'tankout', front: 44 },
  // Night. Steam maker
  { at: 0.3856, cam: [-1.5, 6.4, 16.4], look: [0, 5, 6.6], tall: [0.8, 4.4, 6.6], fov: 46, hour: 19, line: 'steam', open: { steam: 0.22 }, front: 70 },
  { at: 0.4171, cam: [-13.5, 4, 17], look: [-4, 4.2, 12.6], fov: 42, hour: 19.6, line: 'inlet', open: { steam: 0.22 }, front: 70, focus: 9, roll: -0.03 },
  // Through the turbine
  { at: 0.4381, cam: [-13, 3, 13.9], look: [0, 2.3, 13], fov: 56, hour: 20, line: 'rotor', open: { turbine: 1 }, front: 70, focus: 5 },
  { at: 0.4801, cam: [1.4, 3.25, 14.1], look: [9, 2.2, 12.8], fov: 72, hour: 21, line: 'outlet', open: { turbine: 1 }, front: 70, focus: 4, roll: 0.5 },
  // Flight: Out of the turbine, over the well
  { at: 0.4926, cam: [6.2, 5, 17.6], look: [16, 4, 12.6], fov: 62, open: { turbine: 1 }, roll: 0.24 },
  { at: 0.5058, cam: [9, 6, 27], look: [18, 7.4, 13], fov: 50, roll: 0.05 },
  // The cooling tower from outside, then inside it, looking up
  { at: 0.5181, cam: [8, 5, 37], look: [18.4, 8.8, 13], tall: [23, 9, 14], fov: 42, hour: 21.6, line: 'outlet', front: 70 },
  { at: 0.5404, cam: [11, 4.2, 33], look: [19.4, 8.6, 13], tall: [23, 9, 14], fov: 42, hour: 22, line: 'base', front: 70 },
  // Flight: Low through the strings into the cooling tower
  { at: 0.5538, cam: [16.4, 2.9, 25.6], look: [21.4, 7.6, 13.6], fov: 54 },
  { at: 0.566, cam: [20.9, 2.5, 18.8], look: [22.8, 10.6, 13.8], fov: 68 },
  { at: 0.5742, cam: [23.6, 1.8, 14.9], look: [22.8, 14, 13.1], fov: 74, hour: 22, line: 'base', front: 70 },
  { at: 0.6182, cam: [23.2, 9.6, 14.6], look: [21.5, 24, 13.1], fov: 70, hour: 23, line: 'mouth', front: 70, roll: 0.9 },
  // Flight: Out of the top with the steam, and down to the well
  { at: 0.6335, cam: [22.2, 16.6, 14.6], look: [12, 25, 9], fov: 66, roll: 0.55 },
  { at: 0.6496, cam: [20, 22.5, 20.5], look: [3, 13, 10], fov: 58, roll: 0.16 },
  { at: 0.6701, cam: [15.6, 17, 31.5], look: [2.4, 3, 21], fov: 48, roll: 0.02 },
  // The water comes home: down into the stepped well
  { at: 0.6884, cam: [10.5, 8.5, 37], look: [0, -2.4, 26], fov: 40, hour: 23.4, line: 'overwell', front: 70 },
  { at: 0.7303, cam: [3.4, -1.9, 29.6], look: [-0.4, -5.6, 25.6], fov: 52, hour: 23.8, line: 'water', front: 70, roll: 0.08 },
  { at: 0.7478, cam: [1.7, -4.3, 27.6], look: [-0.3, -6.4, 25.8], fov: 50, hour: 23.9, line: 'water', front: 70, roll: 0.16 },
  // Flight: The light leaps out of the water, and the camera follows it over the plant to the wires
  { at: 0.7605, cam: [1.4, 1.6, 32], look: [3.6, 0.4, 22], fov: 54, roll: 0.06 },
  { at: 0.7768, cam: [4.4, 11, 27], look: [12, 5.4, 11], fov: 52, roll: -0.05 },
  { at: 0.7929, cam: [11, 10, 15.5], look: [22, 3.6, 3], fov: 50, roll: -0.04 },
  // The power leaves: along the wires to the town
  { at: 0.8058, cam: [18.4, 6, 4.4], look: [32, 2.8, 1], fov: 46, hour: 24.2, line: 'yard', front: 70 },
  { at: 0.8267, cam: [47, 8.4, 8], look: [84, 5.4, -3], fov: 48, hour: 24.4, line: 'mast', front: 70, roll: -0.05 },
  { at: 0.8526, cam: [94.5, 4.4, 5], look: [116, 3.6, -4], fov: 46, hour: 24.7, line: 'town', front: 70 },
  { at: 0.8756, cam: [90, 15, 15], look: [117, 1.6, -5], fov: 40, hour: 24.8, line: 'back', front: 70 },
  // Flight: Back from the town, up over the whole plant
  { at: 0.8889, cam: [88, 25, 26], look: [101, 3, -6], fov: 44 },
  { at: 0.902, cam: [83, 34, 46], look: [70, 6, 2], fov: 44 },
  // From high up the whole plant is one ring
  { at: 0.9195, cam: [70, 40, 66], look: [6, 0, 4], fov: 40, hour: 25, line: 'gate', front: 70 },
  { at: 0.9755, cam: [0, 118, 0.6], look: [0, 0, 0], fov: 46, hour: 25.4, line: 'ring', front: 70 },
  { at: 1, cam: [0, 118, 0.6], look: [0, 0, 0], fov: 46, hour: 25.4, line: 'ring', front: 70 },
];

// The chapters. id is also the machine you can enter from there. word: when the big word stands in the landscape. type: where, how it is turned, how tall
// prettier-ignore
export const CHAPTERS = [
  { id: 'field', from: 0.035, to: 0.0945, word: [0.035, 0.0875], text: 'Hundreds of mirrors, one target.', type: { at: [-3, 0.1, -34], turn: 0.72, tall: 9.5 } },
  { id: 'tower', from: 0.1016, to: 0.1729, word: [0.105, 0.1359], text: 'Salt climbs up cooler and falls down hot.', type: { at: [9, 12.2, 21], turn: 2.82, tall: 9 } },
  { id: 'tanks', from: 0.2371, to: 0.2792, text: 'Sunlight, saved for the night.', type: { at: [2.6, 0.1, -3.4], turn: -0.72, tall: 3.4 } },
  { id: 'dial', from: 0.2904, to: 0.359, word: [0.3366, 0.359], text: 'A shadow runs over the scale, and the day is gone.', type: { at: [2, 4.6, 0], turn: -0.86, tall: 6.4 } },
  { id: 'steam', from: 0.3716, to: 0.4123, word: [0.3709, 0.3877], text: 'Salt from noon boils water at seven in the evening.', type: { at: [-1.3, 8.2, 2.2], turn: 0, tall: 2.1 } },
  { id: 'turbine', from: 0.4206, to: 0.4781, word: [0.4059, 0.4228], text: 'Nine rings of blades, one shaft, 50 turns a second.', type: { at: [7.6, 8, 8.1], turn: -1.135, tall: 3.4 } },
  { id: 'cooler', from: 0.5208, to: 0.6161, word: [0.5181, 0.5355], text: 'A curve made only of straight lines.', type: { at: [9.6, 9.6, 5.1], turn: -0.41, tall: 2.6 } },
  { id: 'well', from: 0.6932, to: 0.7458, text: 'The water comes home.', type: { at: [-8.4, 0.1, 17.4], turn: 0.72, tall: 3.6 } },
  { id: 'town', from: 0.8092, to: 0.8722, word: [0.8162, 0.861], text: "It is after midnight. The lamps run on yesterday's sun.", type: { at: [150, 5, -26], turn: -1.5, tall: 13 } },
];

// When things happen in the film: [start, end], in the same numbers as "at" above
export const CUES = {
  turnTall: [0.014, 0.0525], // on tall screens the camera first looks a little to the side
  fire: [0.0701, 0.098], // the head of the tower gets hot
  rays: [0.042, 0.112], // the mirrors light up
  raysEnd: [0.2876, 0.3226],
  asleep: [0.3226, 0.3541], // the mirrors turn away for the night
  dark: 0.3506, // from here on the plant runs on the tank
  flow: [0.3506, 0.3786], // salt runs through the pipes
  boil: [0.3646, 0.3856],
  steam: [0.3646, 0.4066],
  spinUp: [0.4066, 0.4767],
  hush: [0.3646, 0.3772], // at night only the machine we talk about is bright: first the steam maker ...
  toTurbine: [0.4101, 0.4192], // ... then the turbine ...
  toCooler: [0.4801, 0.518], // ... then the cooling tower ...
  hushEnd: [0.5404, 0.574], // ... then everything again
  town: [0.8162, 0.8568], // the lamps of the town
  trail: [0.8722, 0.965], // the light runs around the whole wall
  title: [0.0154, 0.0315], // the big title goes away
  hint: 0.0084,
  nightPage: 0.3422, // texts turn light on dark
  nightMenu: 0.3534,
};

// The music of the film. From the moment "at" on, the four layers are this loud, 0 to 1. What they are: see site/music.js.
// slow: how slowly it changes, in seconds (usually 1.4). open: cuts off everything above this tone, in Hz.
// prettier-ignore
export const MIX = [
  { at: 0,      tune: 0.8,  band: 0,    hum: 0,    bass: 0 },                 // sunrise: only the melody, far away
  { at: 0.0701, tune: 0.8,  band: 0.2,  hum: 0.5,  bass: 0 },                 // the head gets hot: the grid wakes up
  { at: 0.1016, tune: 0.85, band: 0.45, hum: 0.8,  bass: 0 },                 // the tower: the plant begins to play
  { at: 0.175,  tune: 0.8,  band: 0.8,  hum: 0.8,  bass: 0.5 },               // the fall out of the hot head
  { at: 0.2371, tune: 0.7,  band: 0.7,  hum: 1,    bass: 0.4, open: 2600 },   // the salt tanks: warm and dark
  { at: 0.2904, tune: 1,    band: 0.3,  hum: 0.5,  bass: 0 },                 // the sun clock
  { at: 0.3261, tune: 0.5,  band: 0,    hum: 0.2,  bass: 0, slow: 0.7 },      // the evening: everybody holds their breath
  { at: 0.3506, tune: 0.8,  band: 0.9,  hum: 1,    bass: 0.9, slow: 0.25 },   // night: the plant runs by itself
  { at: 0.4206, tune: 0.7,  band: 1.2,  hum: 1,    bass: 1 },                 // the turbine: everybody plays
  { at: 0.4801, tune: 1,    band: 0.25, hum: 0.5,  bass: 0 },                 // out into the air
  { at: 0.6182, tune: 1,    band: 0.7,  hum: 0.7,  bass: 0.5 },               // out of the top with the steam
  { at: 0.6932, tune: 0.9,  band: 0.35, hum: 0.5,  bass: 0, open: 900 },      // down in the well: under water
  { at: 0.7478, tune: 1,    band: 0.9,  hum: 0.9,  bass: 0.9, slow: 0.3 },    // the light leaps out
  { at: 0.8092, tune: 1,    band: 0.4,  hum: 0.9,  bass: 0.2 },               // the sleeping town
  { at: 0.8756, tune: 1,    band: 0.9,  hum: 0.9,  bass: 0.7 },               // up and away
  { at: 0.9195, tune: 1,    band: 1.1,  hum: 1,    bass: 1 },                 // the ring from above, until the logo
];
export const LOGO = 0.992; // here the music stops and the logo has its hit

// Sounds at one moment of the film
export const ACCENTS = [
  [0.175, 'flight'],
  [0.3261, 'evening'],
  [0.4801, 'flight'],
  [0.5404, 'flight'],
  [0.6182, 'flight'],
  [0.7478, 'flight'],
  [0.8756, 'flight'],
];

// The way of the light: name, x, y, z, how hot it is (1 white hot, 0 cold), and HID where it is not drawn: inside the hot tank and under water
const HID = true;
// prettier-ignore
export const ROUTE = [
  ['start', 118, 26, 230, 1], ['', 50, 11, 96, 1], ['', 9, 4.6, 6, 1],
  ['mirror', -12.2, 1, -21.6, 1], ['', -9, 6.2, -16, 1],
  ['beam', -4.2, 13.8, -7.4, 1],
  ['head', 0, 20.3, -0.6, 1], ['', 1.1, 20.6, 0.2, 1], ['', 0.4, 19.4, 1.1, 1],
  ['down', 0.2, 16.5, 0.6, 1], ['', 0, 7, 0, 1], ['', -0.6, 1, 1.4, 1], ['', -4.8, 0.5, 2.6, 1], ['', -8, 0.7, 3.6, 1, HID], ['', -9.4, 1.8, 6, 1, HID], ['', -9.2, 3.2, 8.4, 1, HID],
  ['tank', -7, 3.4, 8.6, 1, HID], ['', -6.4, 1.6, 7.2, 0.9, HID],
  ['tankout', -4.6, 0.7, 7, 0.9, HID], ['', -2.4, 1.2, 6.8, 0.85], ['', -1.4, 3, 6.6, 0.8], ['', 0, 1, 6.6, 0.75],
  ['steam', 1.3, 3, 6.6, 0.7], ['', 0.6, 5.5, 7, 0.65], ['', -3.2, 5.5, 9.4, 0.6],
  ['inlet', -5.6, 4.2, 12.4, 0.55], ['', -6.6, 2.3, 13, 0.5],
  ['rotor', -5.4, 2.1, 13, 0.45], ['', 0, 2.1, 13, 0.3],
  ['outlet', 8.4, 2.1, 13, 0.15], ['', 10.4, 0.7, 14.4, 0.08], ['', 16, 0.7, 14.6, 0.04],
  ['base', 21.6, 1.8, 13, 0], ['', 25, 4, 12.6, 0], ['', 25.2, 7, 15.6, 0], ['', 21.6, 10, 16, 0], ['', 20.9, 13, 13, 0],
  ['mouth', 23.4, 16.5, 11.6, 0], ['', 20, 22, 17, 0],
  ['overwell', 7, 12, 27, 0], ['', 0.6, 3, 26.2, 0],
  // out of the water in one leap, over the plant to the wires
  ['water', 0, -6.15, 26, 0, HID], ['', 3.6, 1.5, 23.4, 0], ['', 9, 7, 15, 0], ['', 15, 6.6, 6.4, 0], ['', 22, 3.6, 3, 0],
  ['yard', 28.6, 1.4, 3.4, 0], ['', 31, 3.6, 1.2, 0], ['', 40, 3.8, 0.6, 0], ['', 49, 6.2, 0, 0], ['', 56.5, 5.2, -1, 0], ['', 64, 6.4, -2, 0], ['', 71.5, 5.4, -3, 0],
  ['mast', 79, 6.6, -4, 0], ['', 86, 5.6, -4.5, 0], ['', 92, 6.8, -5, 0], ['', 102, 4, -4.6, 0],
  ['town', 114, 2.6, -4, 0], ['', 122, 1.4, 6, 0],
  ['back', 108, 0.8, 17, 0], ['', 74, 0.6, 14, 0], ['', 50, 0.8, 5, 0],
  ['gate', 40.65, 1.7, 0, 0],
  // and once around on top of the wall
  ...Array.from({ length: 48 }, (_, i) => {
    const a = (-(i + 1) / 48) * Math.PI * 2;
    return [i === 47 ? 'ring' : '', Math.cos(a) * 40.65, 1.7, Math.sin(a) * 40.65, 0];
  }),
];
