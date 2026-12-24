// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every sound of the city as a few lines of arithmetic. None of them is a recording. A recipe fills a list of samples and says how
// the result is used, so it runs the same in the game and in a test. To add a sound, add a line to RECIPES or call sound.learn().
//
//   make(k)  the samples; k is the small toolbox below
//   loop     true for a sound that goes on; its end is blended into its start
//   tone     true for a loop that is mostly one steady note, which is blended differently
//   level    how loud it is close by, as the average strength in decibels below full scale
//   near     metres up to which it keeps that level; from there it falls with distance
//   reach    metres at which it is gone
//   bus      which volume setting it follows: ride, city or nature
//   keep     higher numbers win when more sounds are asked for than the device should play at once (0 when left out)
import { even } from './kitchen.js';

const TAU = Math.PI * 2;

const mix = (k, s, ...layers) => { const d = k.empty(s); for (const [e, g] of layers) k.add(d, e, 0, g); return d; };
// A padded heel takes the load, then the ball of the foot. Only the latter slides very far.
// Both knocks come from brief pressure pulses. Let each one die away before the next.
const step = (ground) => (k) => {
  const wood = ground === 'boards', stone = ground === 'stone', wet = ground === 'wet', land = ground === 'land';
  const grass = ground === 'grass', sand = ground === 'sand', gravel = ground === 'gravel', loose = sand || grass || gravel;
  const s = loose ? .33 : .30, d = k.empty(s), heel = land ? .008 : k.span(.039, .06), toe = heel + (land ? .021 : k.span(.052, .09));
  const plank = k.span(143, 181), slide = k.span(.65, 1.42);
  for (const t of [heel, toe]) {
    const first = t === heel, load = first ? 1 : k.span(.36, .68);
    const width = (loose || land ? .006 : stone ? .0026 : .0037) * k.span(.85, 1.2) * (first ? 1 : 1.3);
    const tap = k.empty(.105);
    for (let i = 0; i < width * k.rate; i++) tap[i] = Math.sin(Math.PI * i / (width * k.rate)) ** 2;
    const shoe = k.filter(k.filter(tap.slice(), 'high', land ? 48 : 65), 'low', loose ? 135 : 215, .86);
    k.add(d, shoe, t, load * (land ? .9 : loose || wood ? .4 : .21));
    const weight = k.shape(k.noise(.135), [[0, 0], [.011, 1], [.03, .55], [.07, .14], [.135, 0]]);
    k.add(d, k.filter(weight, 'low', first ? 159 : 247, 1.1), t, load * (first ? 1.02 : .54));
    if (wood) {
      k.add(d, k.filter(tap.slice(), 'band', plank, 14), t, load * 4.6);
      k.add(d, k.filter(tap, 'band', plank * 2.43, 10), t, load * 4);
    }
    // The tread catches in small patches, especially as the front of the shoe comes down.
    if (!loose && !land) {
      const grip = k.grains(k.empty(.04), 370, { f: [1100, 4300], len: [.0006, .002], noise: .86 });
      k.add(d, k.filter(grip, 'low', stone ? 4350 : 3100), t, (first ? .018 : .033) * k.span(.6, 1.3));
    }
    const tread = k.shape(k.noise(.058), [[0, 0], [.002, 1], [.006, .7], [.016, .27], [.058, 0]]);
    const edge = k.filter(tread, 'band', k.span(440, 760), 1.35);
    k.add(d, k.filter(edge, 'low', stone ? 2600 : 1400), t, load * (loose ? .25 : stone ? .62 : .35));
  }
  // The sole brushes forward, catches, then twists free as the other foot swings through.
  const lift = k.span(.207, .245), grain = grass ? 2900 : sand ? 920 : k.span(1300, 2000);
  const drag = k.swell(k.filter(k.noise(s), 'band', grain, .72), .08, .009);
  if (!wood && !land) {
    const bits = k.grains(k.empty(s), gravel ? 185 : sand ? 1450 : loose || wet ? 430 : 150, {
      f: gravel ? [490, 3400] : wet ? [1350, 4800] : [1900, 6900],
      len: gravel ? [.001, .0035] : [.0004, .0018], noise: gravel ? .84 : wet ? .57 : .94,
    });
    k.add(drag, bits, 0, gravel ? 2.8 : wet ? 1.6 : loose ? .85 : 1.7);
  }
  if (!land) k.shape(drag, [[0, 0], [heel, k.span(.31, .9)], [heel + .016, loose ? .86 : .18], [toe - .015, .05],
    [toe + .01, 1], [toe + .05, loose ? .55 : .07], [lift, k.span(.12, loose ? .85 : .61)], [s, 0]]);
  else k.shape(drag, [[0, 0], [toe, 1], [.11, .24], [s, 0]]);
  const friction = gravel ? .089 : sand ? .14 : grass ? .08 : wet ? .115 : wood || land ? .055 : slide * (stone ? .033 : .045);
  k.add(d, k.filter(drag, 'low', sand ? 2250 : grass || wet ? 5600 : 3750), 0, friction);
  if (!land) {
    const brush = k.swell(k.filter(k.noise(s), 'low', k.span(830, 1380), .76), .35, .024);
    k.shape(brush, [[0, 0], [heel * .8, .62], [toe, .19], [lift - .015, 1], [s, 0]]);
    k.add(d, brush, 0, slide * .052);
  }
  // The ground and the shoe return a darker, scattered copy of the impact.
  const reflected = k.filter(d.slice(0, k.rate * .19), 'low', loose ? 460 : 1100);
  for (let t = .006; t < .09; t += k.span(.002, .006)) {
    k.add(d, reflected, t, k.span(-1, 1) * (loose ? .15 : .24) * Math.exp(-t * 25));
  }
  return k.filter(d, 'high', land ? 48 : loose ? 72 : 108);
};

// A wash of distant rain with closer impacts. Shelter takes the sharp edges off the drops.
const rain = (low, high, density, detail) => (k) => {
  const air = k.swell(k.filter(k.filter(k.noise(5), 'high', low), 'low', high), .58, .31);
  const drops = k.grains(k.empty(5), density, { f: [low, high], len: [.0007, .004], noise: .9 });
  const hits = k.swell(k.filter(k.filter(drops, 'high', low), 'low', high, .95), .26, .068);
  return k.add(air, hits, 0, detail);
};

// what the crossing signals of older design sound like; which tone means which direction belongs to the city
const cuckoo = (k) => { const d = k.empty(.62); k.add(d, k.shape(k.tone(.16, [[0, 1100], [.16, 1085]], [1, .06]), [[0, 0], [.012, 1], [.12, .8], [.16, 0]])); k.add(d, k.shape(k.tone(.24, [[0, 880], [.24, 870]], [1, .06]), [[0, 0], [.015, 1], [.17, .7], [.24, 0]]), .22); return d; };
const peep = (k) => k.shape(k.tone(.2, [[0, 2050], [.09, 2500], [.2, 2000]], [1]), [[0, 0], [.012, 1], [.14, .7], [.2, 0]]);

// the sea further out: many waves at once, none of them to be made out
const wash = (k) => { const s = 15; return mix(k, s, [k.swell(k.filter(k.noise(s), 'low', 380, .5), .5, 2.7), 1], [k.swell(k.filter(k.filter(k.noise(s), 'band', 900, .4), 'low', 2200), .22, 1.9), .8]); };
// One small wave in three parts that are played one after the other, each in several versions, so no two waves are the same.
// It tips over: a soft thud, then the water falling into itself, brighter at first than later.
const tips = (k) => { const s = 3.2, d = k.empty(s), top = k.span(.75, 1.15); k.add(d, k.shape(k.filter(k.noise(s), 'low', k.span(150, 230), .8), [[0, 0], [top * .6, .3], [top, 1], [top + .5, .25], [s, 0]]), 0, 1.4); k.add(d, k.shape(k.filter(k.filter(k.noise(s), 'band', k.span(520, 760), .5), 'low', 1900), [[0, 0], [top * .5, .15], [top + .1, 1], [top + .9, .4], [s, 0]])); return k.add(d, k.shape(k.swell(k.filter(k.noise(s), 'high', 2600, .5), .55, .09), [[0, 0], [top * .5, .03], [top, .2], [top + .35, .42], [top + .9, .16], [s, 0]]), 0, .8); };
// it runs up the sand: a hiss that opens, spreads and gets thinner
const runs = (k) => { const s = 3.4, d = k.empty(s), a = k.span(.6, 1), foam = k.swell(k.filter(k.filter(k.noise(s), 'high', 1500, .4), 'low', 7600), .5, .07); k.add(d, k.shape(foam, [[0, 0], [a, .9], [a + .6, 1], [2.3, .4], [s, 0]])); return k.add(d, k.shape(k.swell(k.filter(k.noise(s), 'band', k.span(620, 900), .5), .5, .3), [[0, 0], [a * .8, 1], [1.9, .35], [s, 0]]), 0, 1.1); };
// A thin sheet of water drains away. The foam breaks up first, leaving a little grit in the wash.
const draws = (k) => {
  const s = 4, peak = k.span(1.1, 1.6);
  const wash = k.swell(k.filter(k.noise(s), 'band', k.span(670, 930), .65), .48, .19);
  const foam = k.grains(k.empty(s), 930, { f: [1300, 4600], len: [.0008, .0025], noise: .84 });
  const grit = k.grains(k.empty(s), k.span(90, 155), { f: [580, 1950], len: [.001, .003], noise: .55 });
  k.shape(wash, [[0, 0], [peak, 1], [2.5, .62], [s, 0]]);
  k.add(wash, k.shape(foam, [[0, 0], [.8, 1], [1.7, .48], [3.3, 0], [s, 0]]), 0, .61);
  k.add(wash, k.shape(grit, [[0, 0], [peak, .55], [2.2, 1], [s, 0]]), 0, .48);
  return k.filter(wash, 'low', 4150, .6);
};
const lap = (k) => { const s = 9, d = k.empty(s); for (let t = .1; t < s - 1; t += k.span(.35, 1.1)) { const l = k.span(.35, .85), f = k.span(380, 950), e = k.shape(k.filter(k.noise(l), 'band', f, .8), [[0, 0], [l * .22, 1], [l * .5, .35], [l, 0]]); k.add(d, e, t, k.span(.35, 1)); for (let b = k.rnd() * 4 | 0; b > 0; b--) { const f0 = k.span(420, 1150), q = k.span(.03, .07); k.add(d, k.shape(k.tone(q, [[0, f0], [q, f0 * 1.5]], [1]), [[0, 0], [q * .2, 1], [q, 0]]), t + k.rnd() * l, k.span(.05, .2)); } } return k.add(d, k.filter(k.noise(s), 'low', 300, .6), 0, .12); };

const voice = (k, s, f0, [a, b], g) => { const parts = []; for (let h = 1; h < 14; h++) { const f = f0 * h; parts.push((Math.exp(-(((f - a) / 160) ** 2)) + .5 * Math.exp(-(((f - b) / 220) ** 2)) + .04) / h ** .4); } const d = k.tone(s, [[0, f0 * k.span(.94, 1.06)], [s * .4, f0 * k.span(.98, 1.14)], [s, f0 * k.span(.82, .96)]], parts, .5); for (let i = 0; i < d.length; i++) d[i] *= g; return k.shape(d, [[0, 0], [s * .25, 1], [s * .7, .8], [s, 0]]); };
// many people at once, far too many to follow: vowels only, without a single word
const crowd = (k) => { const s = 8, d = k.empty(s), V = [[700, 1200], [500, 1700], [400, 2000], [450, 900], [600, 1050]]; for (let p = 0; p < 14; p++) { const f0 = k.rnd() < .5 ? k.span(95, 140) : k.span(170, 235), g = k.span(.3, 1); for (let t = k.rnd(); t < s - .4;) { const l = k.span(.09, .24); k.add(d, voice(k, l, f0 * k.span(.9, 1.15), V[k.rnd() * V.length | 0], g), t); t += l + (k.rnd() < .16 ? k.span(.3, 1.4) : k.span(.01, .06)); } } return k.filter(d, 'low', 1900, .6); };

// a cup on a saucer or a glass on a table: a few high, uneven overtones that are gone at once
const clink = (k, glass = false) => { const s = glass ? .5 : .22, d = k.empty(s), f = glass ? k.span(2300, 3400) : k.span(1900, 3000); for (const [m, g] of [[1, 1], [1.61, .55], [2.42, .3]]) k.add(d, k.shape(k.tone(s, [[0, f * m], [s, f * m]], [1]), [[0, 0], [.001, 1], [s * .18, .22], [s, 0]]), 0, g); return k.add(d, k.shape(k.filter(k.noise(.02), 'high', 2500), [[0, 0], [.001, 1], [.02, 0]]), 0, .4); };
// a room full of people heard through its open door: the murmur, dishes, and in a café now and then the steam of the machine
const room = (bar) => (k) => { const d = k.filter(crowd(k), 'low', bar ? 1100 : 1500, .6), s = d.length / k.rate; let top = 0; for (const v of d) top += v * v; top = Math.sqrt(top / d.length); for (let t = k.span(.2, .9); t < s - .6; t += k.span(.35, bar ? 2.6 : 1.7)) k.add(d, clink(k, bar || k.rnd() < .25), t, top * k.span(.3, 1.1)); if (!bar) k.add(d, k.shape(k.filter(k.filter(k.noise(2), 'band', 4200, .7), 'low', 8000), [[0, 0], [.12, 1], [1.5, .7], [2, 0]]), k.span(1, 5), top * .55); return d; };

const call = (k, at, len, f, parts, rough = 0) => { const d = k.shape(k.tone(len, f.map(([t, v]) => [t * len, v]), parts, .4), [[0, 0], [len * .12, 1], [len * .6, .8], [len, 0]]); if (rough) { let e = 0; for (let i = 0; i < d.length; i++) { e += (k.rnd() - .5 - e) * .12; d[i] *= .5 + .5 * Math.sin(TAU * rough * i / k.rate) + e * 1.6; } } return [d, at]; };
const several = (k, s, calls) => { const d = k.empty(s); for (const [e, at] of calls) k.add(d, e, at); return d; };
const gull = (long) => (k) => { const base = k.span(.92, 1.1), c = []; let t = .02; if (long) c.push(call(k, t, .55, [[0, 780 * base], [.25, 1330 * base], [1, 900 * base]], [.6, 1, .55, .3, .16, .08])), t += .66; for (let i = 0, n = long ? 5 : 1 + (k.rnd() * 3 | 0); i < n; i++) { const l = k.span(.2, .28); c.push(call(k, t, l, [[0, 950 * base], [.3, 1420 * base], [1, 1010 * base]], [.6, 1, .5, .26, .12])); t += l + k.span(.05, .1); } return several(k, t + .1, c); };
const crow = (k) => { const n = 2 + (k.rnd() * 3 | 0), base = k.span(.93, 1.08), c = []; let t = .02; for (let i = 0; i < n; i++) { const l = k.span(.22, .3); c.push(call(k, t, l, [[0, 480 * base], [.3, 560 * base], [1, 430 * base]], [.3, .7, 1, .9, .6, .35, .2, .1], 74)); t += l + k.span(.14, .24); } return several(k, t + .1, c); };
// short clear phrases, up and down, in the manner of a thrush
const song = (k) => { const c = []; let t = .02; for (let i = 0; i < 4 + (k.rnd() * 3 | 0); i++) { const l = k.span(.14, .24), a = k.span(2000, 2700), b = k.span(2300, 3300); c.push(call(k, t, l, [[0, a], [.5, b], [1, a * k.span(.9, 1.2)]], [1, .05])); t += l + k.span(.05, .16); } return several(k, t + .1, c); };
const chirp = (k) => { const c = [], f = k.span(3600, 4600); let t = .02; for (let i = 0; i < 2 + (k.rnd() * 4 | 0); i++) { c.push(call(k, t, .06, [[0, f * 1.15], [.4, f], [1, f * 1.1]], [1])); t += k.span(.1, .22); } return several(k, t + .06, c); };

// a rope or a plank that sticks and slips, heard through wood
const creak = (k) => { const s = k.span(.5, 1), d = k.empty(s), f0 = k.span(26, 48), f1 = f0 * k.span(1.3, 2.1); let t = .03; while (t < s - .06) { const u = t / s; k.add(d, k.shape(k.noise(.004), [[0, 0], [.001, 1], [.004, 0]]), t, Math.sin(Math.PI * u) * k.span(.6, 1)); t += 1 / (f0 + (f1 - f0) * u) * k.span(.9, 1.12); } const o = k.empty(s); for (const [f, q, g] of [[310, 9, 1], [720, 11, .7], [1240, 10, .35]]) k.add(o, k.filter(d.slice(), 'band', f, q), 0, g); return k.shape(o, [[0, 1], [s - .05, 1], [s, 0]]); };
const ting = (k) => { const d = k.empty(1.1), f = k.span(1500, 2100); let t = .01; for (let i = 0; i < 1 + (k.rnd() * 3 | 0); i++) { for (const [m, g] of [[1, 1], [2.32, .5], [3.9, .22]]) k.add(d, k.shape(k.tone(.55, [[0, f * m], [.55, f * m]], [1]), [[0, 0], [.002, 1], [.09, .28], [.55, 0]]), t, g); t += k.span(.12, .3); } return k.shape(d, [[0, 1], [.9, 1], [1.1, 0]]); };
const horn = (k, s, notes, parts, breath = .06) => { const d = k.empty(s); for (const f of notes) k.add(d, k.tone(s, [[0, f * .97], [.18, f], [s - .3, f], [s, f * .985]], parts, .25), 0, 1 / notes.length); k.add(d, k.filter(k.noise(s), 'band', notes[0] * 5, .7), 0, breath); return k.shape(d, [[0, 0], [.12, .9], [s * .5, 1], [s - .35, .9], [s, 0]]); };
// an engine or motor: overtones of one note, kept to a multiple of 4 hertz so that a loop of whole seconds closes, over the rush of `air`
const engine = (k, s, f, parts, dirt, air = .5) => { f = Math.round(f / 4) * 4; const d = k.empty(s), n = d.length; for (let i = 0; i < n; i++) { const p = TAU * f * i / k.rate; let y = 0; for (let h = 0; h < parts.length; h++) y += parts[h] * Math.sin(p * (h + 1) + h * h); d[i] = y; } return k.add(even(d), even(k.filter(k.filter(k.noise(s), 'low', dirt, .6), 'high', dirt / 6, .6)), 0, air); };

// The engine pushes against the exhaust in uneven strokes. Let the bus body pick up some of the sharper knock.
const traffic = (bus) => (k) => {
  const d = k.empty(4), cylinders = bus ? [1, .85, .95, .75, 1, .88] : [1, .86, .96, .9], hz = bus ? 48 : 60;
  const hit = k.empty(bus ? .003 : .0045);
  for (let i = 0; i < 4 * hz; i++) {
    for (let j = 0; j < hit.length; j++) hit[j] = k.span(.25, 1.35) * (1 - j / hit.length);
    k.add(d, hit, i / hz + k.span(0, .001), cylinders[i % cylinders.length] * k.span(.8, 1.2));
  }
  const body = k.filter(k.filter(d, 'high', 42), 'low', bus ? 350 : 215, .7);
  const tyres = k.swell(k.filter(k.filter(k.noise(4), 'band', bus ? 520 : 900, .65), 'low', 2350), .65, .23);
  k.add(tyres, k.swell(k.filter(k.noise(4), 'low', 270, 1), .45, .38), 0, 1.4);
  return k.add(tyres, k.swell(body, .65, .48), 0, bus ? 2.2 : .85);
};
// The valve knocks open. The bright rush falls away first, leaving a softer breath in the pipe.
const brake = (k) => {
  const d = k.empty(1.5), air = k.swell(k.filter(k.filter(k.noise(1.1), 'high', 1250), 'low', 7400), .7, .026);
  k.add(d, k.shape(k.filter(k.noise(.08), 'low', 470, 1.8), [[0, 0], [.004, 1], [.018, .3], [.08, 0]]), .006, 2.6);
  k.add(d, k.shape(air, [[0, 0], [.016, 1], [.13, .68], [k.span(.32, .54), .22], [1.1, 0]]), .02);
  return k.add(d, k.shape(k.filter(k.noise(1.47), 'band', k.span(600, 900), 1.2), [[0, 0], [.06, .65], [.5, .42], [1, .12], [1.47, 0]]), .03);
};

// Tyre pressure over uneven ground, with a faint rub from the tread. Grass folds
// over in soft patches. A patch of gravel gives way in several small cracks.
const trail = (gravel) => (k) => {
  const roll = k.filter(k.filter(k.noise(4), 'high', 90), 'low', gravel ? 380 : 270, .62);
  const tread = k.swell(k.noise(4), .21, gravel ? .006 : .01), patches = k.empty(4);
  for (let t = 0; t < 4; t += k.span(.003, gravel ? .027 : .039)) {
    const load = k.span(.22, 1), len = gravel ? k.span(.005, .016) : k.span(.015, .05);
    const touch = k.shape(k.noise(len), [[0, 0], [len * (gravel ? .05 : .3), 1], [len * .53, .35], [len, 0]]);
    if (gravel) for (let j = 0; j < 5; j++) {
      const i = Math.floor(k.rnd() * (touch.length - 2)), a = k.span(-1.1, 1.1);
      touch[i] += a; touch[i + 1] += a; touch[i + 2] += a * .5;
    }
    k.add(patches, touch, t, load);
  }
  const rub = k.filter(k.filter(tread, 'band', gravel ? 700 : 850, .63), 'low', 1650);
  const edge = k.filter(k.filter(patches, 'high', gravel ? 290 : 1050), 'low', 2850);
  k.add(even(k.swell(roll, .61, .031)), even(rub), 0, gravel ? .8 : .54);
  k.add(roll, even(edge), 0, gravel ? 1.02 : .42);
  return k.swell(roll, .74, .14);
};

// Each joint goes under the front wheel and then the back. Planks ring longer than paving stones.
const joints = (wood) => (k) => {
  const d = k.filter(k.noise(4), 'band', wood ? 300 : 460, .8);
  for (let x = 0; x < 20; x += wood ? k.span(.14, .16) : k.span(.16, .27)) {
    const hit = k.shape(k.noise(.018), [[0, 0], [.001, 1], [.006, .38], [.018, 0]]), g = k.span(.4, 1.5) * (wood ? 13 : 4);
    const knock = k.filter(k.add(k.empty(wood ? .075 : .03), hit), 'band', wood ? k.span(165, 220) : k.span(320, 500), wood ? 8 : 1.8);
    k.add(knock, hit, 0, .04);
    k.add(d, knock, x / 5, g);
    k.add(d, knock, (x + 1.09) / 5, g * .75);
  }
  return k.filter(d, 'low', wood ? 1050 : 1650);
};
// The pawls strike a little apart. Fit nine wheel turns into the 3.75 seconds left after blending the loop.
const freewheel = (k) => {
  const d = k.empty(4), interval = 3.75 / (9 * 22);
  for (let t = 0; t < 4; t += interval) {
    const hit = k.shape(k.noise(.004), [[0, 0], [.00025, 1], [.001, .4], [.004, 0]]);
    const tick = k.filter(k.add(k.empty(.009), hit), 'band', k.span(1550, 1850), 1.9);
    k.add(tick, k.filter(hit, 'band', 860, 1.3), 0, 1.25);
    k.add(d, tick, t, k.span(.7, 1.1));
    k.add(d, tick, t + k.span(.001, .002), .4);
  }
  return k.swell(d, .62, .13);
};

// a plucked nylon string: a short push that runs round and round the string and gets duller each time, and the wood around it
const pluck = (f) => (k) => {
  const s = 3.2, d = k.empty(s), n = d.length, period = k.rate / f, damp = Math.min(.42, 95 / f), w = TAU / period, late = Math.atan2(damp * Math.sin(w), 1 - damp + damp * Math.cos(w)) / w, whole = Math.floor(period - late - .1), part = period - late - whole, a = Math.sin((1 - part) * w / 2) / Math.sin((1 + part) * w / 2), ring = new Float32Array(whole), loss = 10 ** (-3 / (f * (4.6 - 2.6 * Math.min(1, f / 800))));
  const push = k.filter(k.noise(whole / k.rate), 'low', 1500 + f * 2.2, .5), at = Math.round(whole * .19); for (let i = 0; i < whole; i++) ring[i] = push[i] - push[(i + at) % whole]; let last = 0, x1 = 0, y1 = 0; for (let i = 0; i < n; i++) { const j = i % whole, x = ring[j], y = loss * (x * (1 - damp) + last * damp); last = x; const z = a * y + x1 - a * y1; x1 = y; y1 = z; ring[j] = z; d[i] = x; }
  const wood = even(k.filter(d.slice(), 'band', 105, 3)), top = even(k.filter(d.slice(), 'band', 215, 3)); even(d); k.add(d, wood, 0, .16); k.add(d, top, 0, .2); return k.shape(k.filter(d, 'high', 70), [[0, 0], [.002, 1], [2.3, 1], [s, 0]]);
};
// a piano with felt on its hammers, heard from the next room
const felt = (f) => (k) => { const s = 4.6, d = k.empty(s), n = d.length; for (let h = 1; h < 9; h++) { const g = f * h * Math.sqrt(1 + .0004 * h * h); if (g > 5200) break; const amp = Math.exp(-(h - 1) * (.62 + f / 900)) * (h === 2 ? 1.2 : 1), fall = (.75 + f / 420) * (1 + h * .32), w = TAU * g / k.rate, w2 = w * 1.0006, p = k.rnd() * TAU; for (let i = 0; i < n; i++) { const t = i / k.rate; d[i] += amp * (Math.sin(w * i + p) * .6 + Math.sin(w2 * i + p) * .4) * (.75 * Math.exp(-t * fall * 1.5) + .25 * Math.exp(-t * fall * .45)); } } k.add(d, k.shape(k.filter(k.noise(.09), 'low', 420, .8), [[0, 0], [.004, 1], [.09, 0]]), 0, .1); return k.shape(d, [[0, 0], [.012, 1], [3.4, 1], [s, 0]]); };
// a soft cloud of slightly different tones
const cloud = (f) => (k) => { const s = 8, d = k.empty(s), n = d.length; for (const [m, g] of [[1, 1], [2, .32], [3, .1]]) for (const [cents, part] of [[-5, .4], [0, 1], [6, .4]]) { const hz = Math.round(f * m * 2 ** (cents / 1200) * 6) / 6, p = k.rnd() * TAU, q = k.rnd() * TAU, w = TAU * hz / k.rate; for (let i = 0; i < n; i++) d[i] += g * part * Math.sin(w * i + p) * (.75 + .25 * Math.sin(TAU * i / n * 2 + q)); } return d; };
const pitch = (m) => 440 * 2 ** ((m - 69) / 12), scale = (name, from, to, by, make, more) => { const o = {}; for (let m = from; m <= to; m += by) o[`${name}-${m}`] = { bus: 'music', ...more, make: make(pitch(m)) }; return o; };

// a bark: the voice jumps up and drops, through a throat of size `f`, with breath in it; one to three in a row
const bark = (f, len) => (k) => { const n = 1 + (k.rnd() * 3 | 0), d = k.empty(.5 * n + .1), base = f * k.span(.92, 1.08); let t = .02; for (let i = 0; i < n; i++) { const l = len * k.span(.85, 1.15), p = base * k.span(.94, 1.06), v = k.tone(l, [[0, p * .75], [l * .25, p * 1.25], [l * .6, p], [l, p * .6]], [.5, 1, .9, .7, .45, .3, .2, .12], 2), a = k.filter(k.noise(l), 'band', f * 3.2, .8); for (let j = 0; j < v.length; j++) v[j] = Math.tanh(v[j] * 1.4) + a[j] * .7; k.add(d, k.shape(k.filter(v, 'band', f * 2.4, .45), [[0, 0], [l * .1, 1], [l * .55, .7], [l, 0]]), t, k.span(.75, 1)); t += l + k.span(.12, .28); } return d; };

// A ripple folds against the hull. Air trapped in the water escapes in smaller bubbles as it drains.
const hull = (k) => {
  const s = k.span(.81, 1.16), peak = k.span(.12, .24), d = k.swell(k.filter(k.noise(s), 'band', k.span(205, 330), .85), .35, .04);
  k.add(d, k.grains(k.empty(s), 270, { f: [1020, 5100], len: [.0007, .003], noise: .58 }), .01, .33);
  for (let i = 0; i < 43; i++) {
    const u = k.rnd() ** 1.7, f = k.span(360, 1360) * (1 + u), l = k.span(.011, .032);
    const bubble = k.tone(l, [[0, f], [l, f * k.span(1.06, 1.35)]], [1, .08]);
    k.add(d, k.shape(bubble, [[0, 0], [.001, 1], [l * .35, .35], [l, 0]]), peak * .7 + u * (s - peak), k.span(.033, .15));
  }
  return k.shape(d, [[0, 0], [peak, 1], [peak + .13, .35], [s * .54, .52], [s, 0]]);
};

// A gust brushes one patch of leaves, then stirs the next branch as the first settles.
const canopy = (k) => {
  const s = k.span(1.22, 1.74), peak = s * k.span(.23, .44);
  const air = k.swell(k.filter(k.noise(s), 'band', k.span(440, 610), .89), .58, .13);
  const leaves = k.grains(k.empty(s), 260, { f: [1900, 5600], len: [.001, .004], noise: .95 });
  k.swell(k.filter(leaves, 'band', k.span(2000, 3100), .68), .09, .042);
  k.add(k.filter(air, 'low', 3400), leaves, 0, .3);
  return k.shape(air, [[0, 0], [peak, 1], [s * .52, .47], [s * .69, k.span(.29, .77)], [s, 0]]);
};

export const RECIPES = {
  // instruments, one sound every few half tones, for music.js; `guitar` is the person who plays, heard from where they are
  guitar: { bus: 'city', live: true, level: -20, near: 8, reach: 130, keep: 3 }, ...scale('pluck', 40, 84, 4, pluck, { level: -30 }), ...scale('piano', 36, 96, 6, felt, { level: -37 }), ...scale('cloud', 48, 72, 6, cloud, { level: -43, loop: true, tone: true, blend: 2 }),

  // under your wheels and feet; loops are laid down for 5 m/s and played faster or slower
  'tyre-asphalt': { bus: 'ride', loop: true, level: -27, make: (k) => k.add(k.swell(k.filter(k.filter(k.noise(4), 'band', 900, .65), 'low', 2400), .65, .09), k.swell(k.filter(k.noise(4), 'band', 185, 1.1), .4, .22), 0, 1.4) },
  'tyre-stone': { bus: 'ride', loop: true, level: -21, make: joints(false) },
  'tyre-boards': { bus: 'ride', loop: true, level: -19, make: joints(true) },
  'tyre-gravel': { bus: 'ride', loop: true, level: -26, make: trail(true) },
  'tyre-grass': { bus: 'ride', loop: true, level: -29, make: trail(false) },
  'tyre-sand': { bus: 'ride', loop: true, level: -26, make: (k) => k.add(k.swell(k.filter(k.filter(k.noise(4), 'band', 1100, .4), 'low', 2600), .45, .07), k.grains(k.empty(4), 700, { f: [1800, 5200], len: [.0005, .0015], noise: .85 }), 0, .12) },
  'tyre-wet': { bus: 'ride', loop: true, level: -30, make: (k) => k.add(k.swell(k.filter(k.filter(k.noise(4), 'high', 980, .5), 'low', 4000), .48, .07), k.swell(k.filter(k.noise(4), 'band', 740, .75), .19, .17), 0, 1.25) },
  freewheel: { bus: 'ride', loop: true, level: -44, make: freewheel },
  'step-asphalt': { bus: 'ride', level: -39, make: step('asphalt') },
  'step-stone': { bus: 'ride', level: -38, make: step('stone') },
  'step-boards': { bus: 'ride', level: -37, make: step('boards') },
  'step-gravel': { bus: 'ride', level: -36, make: step('gravel') },
  'step-grass': { bus: 'ride', level: -39, make: step('grass') },
  'step-sand': { bus: 'ride', level: -39, make: step('sand') },
  'step-wet': { bus: 'ride', level: -37, make: step('wet') },
  land: { bus: 'ride', keep: 2, level: -26, make: step('land') },

  // wind and leaves
  breeze: { bus: 'nature', loop: true, level: -31, make: (k) => k.swell(k.filter(k.filter(k.noise(9), 'band', 330, .45), 'low', 900), .25, 1.7) },
  canopy: { bus: 'nature', level: -37, near: 7, reach: 40, make: canopy },
  hull: { bus: 'nature', level: -34, near: 6, reach: 40, make: hull },
  leaves: { bus: 'nature', loop: true, level: -29, make: (k) => { const a = k.swell(k.filter(k.filter(k.noise(8), 'band', 3400, .5), 'low', 7000), .12, 1.3); return k.add(k.swell(a, .45, .05), k.grains(k.empty(8), 90, { f: [2500, 6500], len: [.001, .004], noise: .9 }), 0, .1); } },
  needles: { bus: 'nature', loop: true, level: -31, make: (k) => k.swell(k.filter(k.filter(k.noise(9), 'band', 950, .5), 'low', 2600), .2, 1.9) },

  // water
  lap: { bus: 'nature', loop: true, level: -27, near: 8, reach: 130, make: lap },
  surf: { bus: 'nature', loop: true, level: -27, near: 25, reach: 700, make: wash },
  'wave-tips': { bus: 'nature', level: -20, near: 9, reach: 260, keep: 1, make: tips }, 'wave-runs': { bus: 'nature', level: -24, near: 7, reach: 170, keep: 1, make: runs }, 'wave-draws': { bus: 'nature', level: -33, near: 5, reach: 80, keep: 1, make: draws },

  // rain, by what it falls on
  'rain-air': { bus: 'nature', loop: true, level: -34, make: (k) => k.swell(k.filter(k.filter(k.noise(5), 'high', 400, .5), 'low', 3550), .65, .6) },
  'rain-street': { bus: 'nature', loop: true, level: -29, make: rain(450, 3700, 520, 2.8) },
  'rain-leaves': { bus: 'nature', loop: true, level: -29, make: rain(320, 3300, 220, 5.4) },
  'rain-water': { bus: 'nature', loop: true, level: -30, make: rain(720, 4600, 770, 2.1) },
  'rain-roof': { bus: 'nature', loop: true, level: -27, make: rain(145, 1350, 160, 6) },
  drip: { bus: 'nature', level: -26, near: 3, reach: 30, make: (k) => { const f = k.span(900, 1700); return k.shape(k.tone(.09, [[0, f], [.09, f * 1.7]], [1, .1]), [[0, 0], [.003, 1], [.03, .35], [.09, 0]]); } },

  // animals and the harbour
  gull: { bus: 'nature', level: -23, near: 12, reach: 420, make: gull(false) }, 'gull-long': { bus: 'nature', level: -22, near: 12, reach: 500, make: gull(true) },
  crow: { bus: 'nature', level: -23, near: 12, reach: 400, make: crow }, song: { bus: 'nature', level: -27, near: 10, reach: 200, make: song }, chirp: { bus: 'nature', level: -29, near: 8, reach: 110, make: chirp },
  dog: { bus: 'city', level: -22, near: 6, reach: 180, make: bark(330, .19) }, 'dog-small': { bus: 'city', level: -25, near: 5, reach: 130, make: bark(690, .12) },
  // games in the park and on the sand
  'frisbee-throw': { bus: 'city', level: -33, near: 3, reach: 35, make: (k) => k.shape(k.swell(k.filter(k.noise(.7), 'band', k.span(700, 950), .9), .5, .05), [[0, 0], [.12, 1], [.35, .4], [.7, 0]]) },
  'frisbee-catch': { bus: 'city', level: -27, near: 4, reach: 60, make: (k) => { const f = k.span(280, 360); return k.add(k.shape(k.filter(k.noise(.16), 'band', 1500, .7), [[0, 0], [.002, 1], [.02, .25], [.16, 0]]), k.shape(k.tone(.16, [[0, f], [.16, f * .92]], [1, .3, .4]), [[0, 0], [.003, 1], [.05, .3], [.16, 0]]), 0, .5); } },
  'ball-hit': { bus: 'city', level: -24, near: 6, reach: 110, make: (k) => { const f = k.span(165, 210); return k.add(k.shape(k.tone(.2, [[0, f * 1.35], [.04, f], [.2, f * .95]], [1, .35, .25, .1]), [[0, 0], [.003, 1], [.05, .4], [.2, 0]]), k.shape(k.filter(k.noise(.06), 'band', 1100, .7), [[0, 0], [.001, 1], [.012, .3], [.06, 0]]), 0, .6); } },
  'ball-sand': { bus: 'city', level: -30, near: 5, reach: 50, make: (k) => k.add(k.shape(k.filter(k.noise(.3), 'low', 260, .8), [[0, 0], [.006, 1], [.08, .3], [.3, 0]]), k.shape(k.grains(k.empty(.3), 900, { f: [1600, 5000], len: [.0005, .0016], noise: .9 }), [[0, 0], [.02, 1], [.3, 0]]), 0, .25) },
  creak: { bus: 'nature', level: -27, near: 4, reach: 60, make: creak }, ting: { bus: 'nature', level: -31, near: 5, reach: 110, make: ting },
  'ship-horn': { bus: 'city', level: -13, near: 60, reach: 5000, keep: 3, make: (k) => horn(k, 4.2, [73.4, 110], [1, .8, .6, .42, .3, .2, .13, .08]) },

  // streets and people
  hum: { bus: 'city', loop: true, level: -30, make: (k) => k.add(k.swell(k.filter(k.noise(11), 'low', 260, .5), .55, 2.3), k.swell(k.filter(k.filter(k.noise(11), 'band', 700, .5), 'low', 1300), .05, 2.8), 0, .5) },
  car: { bus: 'city', loop: true, level: -23, near: 8, reach: 48, make: traffic(false) },
  bus: { bus: 'city', loop: true, tone: true, level: -21, near: 6, reach: 58, make: traffic(true) },
  crowd: { bus: 'city', loop: true, level: -26, near: 6, reach: 90, make: crowd },
  // what comes out of the doors of a street, and what passes through it now and then
  cafe: { bus: 'city', loop: true, level: -27, near: 3, reach: 38, make: room(false) }, bar: { bus: 'city', loop: true, level: -25, near: 3, reach: 45, make: room(true) },
  'door-bell': { bus: 'city', level: -31, near: 3, reach: 30, make: (k) => { const d = k.empty(1.2), f = k.span(1900, 2500); for (let i = 0, t = .01; i < 4; i++, t += k.span(.06, .15)) for (const [m, g] of [[1, 1], [2.76, .35], [5.1, .12]]) k.add(d, k.shape(k.tone(.6, [[0, f * m * (1 - i * .004)], [.6, f * m * (1 - i * .004)]], [1]), [[0, 0], [.002, 1], [.14, .3], [.6, 0]]), t, g * (1 - i * .2)); return d; } },
  'air-brake': { bus: 'city', level: -25, near: 6, reach: 130, make: brake },
  siren: { bus: 'city', level: -18, near: 40, reach: 1700, make: (k) => { const s = 12, w = []; for (let t = 0; t <= s; t += .25) w.push([t, 690 + 420 * (.5 - .5 * Math.cos(TAU * t / 4)) ** .7]); return k.shape(k.filter(k.tone(s, w, [1, .5, .5, .25, .15]), 'low', 2200, .6), [[0, 0], [2, .7], [6, 1], [9.5, .7], [s, 0]]); } },
  'back-up': { bus: 'city', level: -26, near: 6, reach: 220, make: (k) => { const d = k.empty(6.4); for (let i = 0; i < 6; i++) k.add(d, k.shape(k.tone(.45, [[0, 1180], [.45, 1180]], [1, .12, .2]), [[0, 0], [.01, 1], [.43, 1], [.45, 0]]), .05 + i * 1.02); return d; } },
  'train-leaves': { bus: 'city', level: -22, near: 8, reach: 300, make: (k) => { const s = 3.6, d = k.empty(s), n = [[0, 174], [.75, 218], [1.45, 277], [2.1, 370]]; n.forEach(([t, f], i) => { const l = i < 3 ? n[i + 1][0] - t + .08 : s - t; k.add(d, k.shape(k.tone(l, [[0, f], [l * .5, f * 1.03], [l, f * (i < 3 ? 1.06 : 1.5)]], [1, .4, .5, .2, .22, .1]), [[0, 0], [.05, 1], [l - .09, i < 3 ? .9 : .1], [l, 0]]), t, 1 - i * .14); }); return k.add(d, k.shape(k.filter(k.noise(s), 'band', 640, .7), [[0, 0], [2.4, 1], [s, 0]]), 0, .35); } },
  cuckoo: { bus: 'city', level: -27, near: 5, reach: 70, make: cuckoo }, peep: { bus: 'city', level: -29, near: 5, reach: 70, make: peep },

  // trains and aircraft, for whoever brings them to life
  skytrain: { bus: 'city', loop: true, tone: true, level: -19, near: 8, reach: 420, make: (k) => k.add(k.filter(k.filter(k.noise(4), 'band', 620, .6), 'low', 3000), engine(k, 4, 392, [.5, .16, .22, .05], 300, .1), 0, .07) },
  'train-diesel': { bus: 'city', loop: true, tone: true, level: -16, near: 10, reach: 700, make: (k) => k.swell(engine(k, 4, 36, [1, .9, .8, .8, .6, .5, .5, .4, .3, .3, .2, .2], 900, .6), .8, .2) },
  'train-wheels': { bus: 'city', loop: true, level: -20, near: 8, reach: 350, make: (k) => { const d = k.filter(k.noise(4.8), 'low', 700, .6); k.add(d, d.slice(), 0, -.5); for (const b of [0, 1.6, 3.2]) for (const t of [.1, .28, .92, 1.1]) k.add(d, k.shape(k.filter(k.noise(.09), 'band', 210, 1.6), [[0, 0], [.004, 1], [.09, 0]]), b + t, 5); return d; } },
  'train-horn': { bus: 'city', level: -13, near: 30, reach: 3000, keep: 2, make: (k) => horn(k, 2.2, [311, 370, 466], [1, .8, .7, .5, .3, .15]) },
  'train-bell': { bus: 'city', level: -22, near: 10, reach: 350, make: (k) => { const d = k.empty(1); for (const [m, g] of [[1, 1], [2.1, .6], [2.95, .45], [4.4, .2]]) k.add(d, k.shape(k.tone(1, [[0, 690 * m], [1, 690 * m]], [1]), [[0, 0], [.003, 1], [.3, .35], [1, 0]]), 0, g); return d; } },
  'rail-clank': { bus: 'city', level: -19, near: 15, reach: 900, make: (k) => { const d = k.empty(1.3); for (const [t, g] of [[.02, 1], [.2, .5], [.33, .7]]) for (const f of [180, 415, 930, 1630]) k.add(d, k.shape(k.tone(.6, [[0, f], [.6, f * .99]], [1]), [[0, 0], [.003, 1], [.12, .25], [.6, 0]]), t, g * 180 / f + g * .2); return k.shape(d, [[0, 1], [1.1, 1], [1.3, 0]]); } },
  'port-hum': { bus: 'city', loop: true, tone: true, level: -23, near: 40, reach: 1600, make: (k) => engine(k, 6, 60, [1, .7, .3, .4, .2, .2, .1, .1], 700, .8) },
  seabus: { bus: 'city', loop: true, tone: true, level: -20, near: 12, reach: 700, make: (k) => engine(k, 5, 44, [1, .7, .7, .5, .4, .35, .3, .2, .2], 900, .8) },
  floatplane: { bus: 'city', loop: true, tone: true, level: -14, near: 25, reach: 3000, keep: 1, make: (k) => engine(k, 4, 88, [1, .85, .7, .6, .5, .4, .3, .25, .2, .15], 900, .4) },
  helicopter: { bus: 'city', loop: true, tone: true, level: -14, near: 25, reach: 2600, keep: 1, make: (k) => { const s = 4, d = k.empty(s); for (let i = 0; i < 48; i++) k.add(d, k.shape(k.filter(k.noise(.07), 'low', 260, 1.2), [[0, 0], [.012, 1], [.07, 0]]), i / 12, 1); return k.add(even(d), engine(k, s, 120, [.3, .2, .16, .1], 1500, 1), 0, .45); } },
  jet: { bus: 'city', loop: true, level: -16, near: 120, reach: 9000, keep: 1, make: (k) => k.swell(k.filter(k.noise(8), 'low', 420, .5), .6, 1.4) },
};
