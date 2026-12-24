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
// a step: the heel, then the ball of the foot
const step = (f, grit, len, tone = 0) => (k) => { const d = k.empty(.3), heel = k.filter(k.noise(.12), 'low', f, 1.1), sole = k.filter(k.noise(.16), 'band', f * 2.6, .7); k.shape(heel, [[0, 0], [.004, 1], [len, .12], [.12, 0]]); k.shape(sole, [[0, 0], [.02, .7], [.05 + len, .1], [.16, 0]]); k.add(d, heel, .002); k.add(d, sole, .045 + k.rnd() * .03, .5); if (tone) k.add(d, k.shape(k.tone(.14, [[0, tone * k.span(.92, 1.08)], [.14, tone * .9]], [1, .4, .15]), [[0, 0], [.003, .9], [.05, .2], [.14, 0]]), .002); if (grit) { const g = k.grains(k.empty(.2), 260, { f: [1500, 6000], len: [.0008, .003], noise: .7 }); k.add(d, k.shape(g, [[0, 0], [.02, 1], [.2, 0]]), .01, grit); } return d; };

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
// it draws back: thousands of small bubbles burst, and pebbles and bits of shell roll along
const draws = (k) => { const s = 4, d = k.empty(s), fizz = k.grains(k.empty(s), 1500, { f: [2600, 9000], len: [.0005, .0022], noise: .7 }), roll = k.grains(k.empty(s), k.span(60, 120), { f: [900, 3300], len: [.0015, .005], noise: .25 }); k.add(d, k.shape(fizz, [[0, 0], [.7, .8], [1.5, 1], [3, .35], [s, 0]])); k.add(d, k.shape(roll, [[0, 0], [1, .7], [2.1, 1], [s, 0]]), 0, .8); return k.add(d, k.shape(k.filter(k.noise(s), 'band', k.span(1300, 1900), .6), [[0, 0], [1, 1], [2.4, .4], [s, 0]]), 0, .2); };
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

export const RECIPES = {
  // instruments, one sound every few half tones, for music.js; `guitar` is the person who plays, heard from where they are
  guitar: { bus: 'city', live: true, level: -20, near: 8, reach: 130, keep: 3 }, ...scale('pluck', 40, 84, 4, pluck, { level: -30 }), ...scale('piano', 36, 96, 6, felt, { level: -37 }), ...scale('cloud', 48, 72, 6, cloud, { level: -43, loop: true, tone: true, blend: 2 }),

  // under your wheels and feet; loops are laid down for 5 m/s and played faster or slower
  'tyre-asphalt': { bus: 'ride', loop: true, level: -27, make: (k) => mix(k, 4, [k.filter(k.filter(k.noise(4), 'band', 900, .5), 'low', 2600), 1], [k.grains(k.empty(4), 260, { f: [1800, 5200], len: [.0006, .002], noise: .6 }), .08]) },
  'tyre-stone': { bus: 'ride', loop: true, level: -21, make: (k) => { const d = k.filter(k.noise(4), 'band', 480, .6); k.add(d, d.slice(), 0, -.6); for (let x = 0; x < 20; x += k.span(.19, .23)) { const e = k.filter(k.noise(.03), 'low', k.span(300, 620), 1.4); k.add(d, k.shape(e, [[0, 0], [.003, 1], [.03, 0]]), x / 5, k.span(1.1, 2.2)); } return d; } },
  'tyre-boards': { bus: 'ride', loop: true, level: -19, make: (k) => { const d = k.filter(k.noise(4), 'low', 340, .7); k.add(d, d.slice(), 0, -.7); for (let x = 0; x < 20; x += .15) { const f = k.span(150, 240), e = k.shape(k.tone(.07, [[0, f], [.07, f * .9]], [1, .45, .3, .12]), [[0, 0], [.003, 1], [.03, .3], [.07, 0]]); k.add(d, e, x / 5, k.span(.5, 1.1)); } return d; } },
  'tyre-gravel': { bus: 'ride', loop: true, level: -21, make: (k) => k.add(k.grains(k.empty(4), 900, { f: [900, 5200], len: [.0008, .004], noise: .75 }), k.filter(k.noise(4), 'band', 420, .6), 0, .25) },
  'tyre-grass': { bus: 'ride', loop: true, level: -28, make: (k) => k.swell(k.filter(k.filter(k.noise(4), 'band', 2300, .4), 'low', 4200), .4, .06) },
  'tyre-sand': { bus: 'ride', loop: true, level: -26, make: (k) => k.add(k.swell(k.filter(k.filter(k.noise(4), 'band', 1100, .4), 'low', 2600), .45, .07), k.grains(k.empty(4), 700, { f: [1800, 5200], len: [.0005, .0015], noise: .85 }), 0, .12) },
  'tyre-wet': { bus: 'ride', loop: true, level: -24, make: (k) => k.swell(k.filter(k.filter(k.noise(4), 'high', 2000, .5), 'low', 8200), .6, .05) },
  freewheel: { bus: 'ride', loop: true, level: -39, make: (k) => { const d = k.empty(4); for (let x = 0; x < 20; x += .095) k.add(d, k.shape(k.filter(k.noise(.006), 'band', 3600, 2), [[0, 0], [.0008, 1], [.006, 0]]), x / 5, k.span(.7, 1.1)); return d; } },
  'step-stone': { bus: 'ride', level: -27, make: step(420, .15, .03) }, 'step-boards': { bus: 'ride', level: -24, make: step(300, 0, .05, 135) }, 'step-gravel': { bus: 'ride', level: -26, make: step(500, 1.1, .06) }, 'step-grass': { bus: 'ride', level: -32, make: step(700, .5, .07) },
  'step-sand': { bus: 'ride', level: -31, make: (k) => { const d = k.empty(.42), press = k.shape(k.filter(k.noise(.3), 'low', k.span(650, 900), .6), [[0, 0], [.05, 1], [.14, .4], [.3, 0]]), grit = k.shape(k.grains(k.empty(.4), 900, { f: [1600, 6000], len: [.0005, .0016], noise: .9 }), [[0, 0], [.06, .8], [.16, .3], [.23, .7], [.4, 0]]); return k.add(k.add(d, press), grit, .01, .5); } },

  // wind and leaves
  breeze: { bus: 'nature', loop: true, level: -31, make: (k) => k.swell(k.filter(k.filter(k.noise(9), 'band', 330, .45), 'low', 900), .25, 1.7) },
  leaves: { bus: 'nature', loop: true, level: -29, make: (k) => { const a = k.swell(k.filter(k.filter(k.noise(8), 'band', 3400, .5), 'low', 7000), .12, 1.3); return k.add(k.swell(a, .45, .05), k.grains(k.empty(8), 90, { f: [2500, 6500], len: [.001, .004], noise: .9 }), 0, .1); } },
  needles: { bus: 'nature', loop: true, level: -31, make: (k) => k.swell(k.filter(k.filter(k.noise(9), 'band', 950, .5), 'low', 2600), .2, 1.9) },

  // water
  lap: { bus: 'nature', loop: true, level: -27, near: 8, reach: 130, make: lap },
  surf: { bus: 'nature', loop: true, level: -27, near: 25, reach: 700, make: wash },
  'wave-tips': { bus: 'nature', level: -20, near: 9, reach: 260, keep: 1, make: tips }, 'wave-runs': { bus: 'nature', level: -24, near: 7, reach: 170, keep: 1, make: runs }, 'wave-draws': { bus: 'nature', level: -29, near: 5, reach: 80, keep: 1, make: draws },

  // rain, by what it falls on
  'rain-air': { bus: 'nature', loop: true, level: -31, make: (k) => k.swell(k.filter(k.filter(k.noise(5), 'high', 1500, .5), 'low', 7500), .8, .6) },
  'rain-street': { bus: 'nature', loop: true, level: -27, make: (k) => k.grains(k.empty(5), 1100, { f: [1400, 6000], len: [.0006, .003], noise: .5 }) },
  'rain-leaves': { bus: 'nature', loop: true, level: -28, make: (k) => k.filter(k.grains(k.empty(5), 620, { f: [500, 2300], len: [.001, .006], noise: .6 }), 'low', 3200) },
  'rain-water': { bus: 'nature', loop: true, level: -29, make: (k) => k.add(k.grains(k.empty(5), 800, { f: [2200, 9000], len: [.001, .005] }), k.filter(k.noise(5), 'high', 5000), 0, .02) },
  'rain-roof': { bus: 'nature', loop: true, level: -27, make: (k) => k.filter(k.grains(k.empty(5), 420, { f: [160, 850], len: [.004, .016], noise: .25 }), 'low', 1500) },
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
  car: { bus: 'city', loop: true, level: -23, near: 13, reach: 90, make: (k) => k.add(k.filter(k.filter(k.noise(4), 'band', 850, .5), 'low', 2400), engine(k, 4, 60, [.5, .35, .2, .1], 300, .6), 0, .07) },
  bus: { bus: 'city', loop: true, tone: true, level: -21, near: 6, reach: 80, make: (k) => k.add(engine(k, 4, 48, [.8, 1, .8, .7, .55, .5, .4, .4, .3, .3], 420, .4), even(k.filter(k.noise(4), 'band', 800, .5)), 0, .75) },
  crowd: { bus: 'city', loop: true, level: -26, near: 6, reach: 90, make: crowd },
  // what comes out of the doors of a street, and what passes through it now and then
  cafe: { bus: 'city', loop: true, level: -27, near: 3, reach: 38, make: room(false) }, bar: { bus: 'city', loop: true, level: -25, near: 3, reach: 45, make: room(true) },
  'door-bell': { bus: 'city', level: -31, near: 3, reach: 30, make: (k) => { const d = k.empty(1.2), f = k.span(1900, 2500); for (let i = 0, t = .01; i < 4; i++, t += k.span(.06, .15)) for (const [m, g] of [[1, 1], [2.76, .35], [5.1, .12]]) k.add(d, k.shape(k.tone(.6, [[0, f * m * (1 - i * .004)], [.6, f * m * (1 - i * .004)]], [1]), [[0, 0], [.002, 1], [.14, .3], [.6, 0]]), t, g * (1 - i * .2)); return d; } },
  'air-brake': { bus: 'city', level: -25, near: 6, reach: 130, make: (k) => { const s = 1.5; return k.shape(k.filter(k.filter(k.noise(s), 'high', 900), 'low', 6500), [[0, 0], [.02, 1], [.3, .55], [.9, .3], [1, .02], [1.06, .3], [s, 0]]); } },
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
