// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Jack Poole Plaza: four broad levels that step down to the harbour, the angular pool, the viewing deck above the seawall, and
// the ramp and stairs up to the terrace at the convention centre's west doors.
// Levels, steps, walls and the pool: federal LiDAR 2016, read at each corner (within about 5 cm). Outlines also from
// OpenStreetMap. Finishes: seen in photos of 2010 to 2025. Guesses: the shape of the two slim shelters on the viewing deck.
// 3D made with: Claude Opus 5.6
import { R, RIM } from './convention-centre-bank.js';
import { bar, black, brick, edge, flight, foam, frost, handrail, meadow, night, pale, paving, post, seat, slab, slate, smooth, steel, tube, wall, water } from './convention-centre-finishes.js';

// The plaza has its own square grid: u metres along the street side, v metres towards the harbour.
export const Q = (u, v, z) => [226 + .92 * u + .392 * v, 525.5 - .392 * u + .92 * v, z];
// The glass wall of the convention centre on the terrace side, t metres from its south end.
export const DOORS = (t, z) => [256.13 + .719 * t, 492.76 + .695 * t, z];
// the paved strip in front of the restaurant falls gently to the harbour: [v, u of the restaurant's edge, height]
export const WEST = [[4.3, -7.7, 16.07], [14, -9, 16.33], [24, -10.3, 16.47], [31.6, -11.3, 16.2], [38, -12.1, 16.06], [44, -13.1, 15.86], [50, -13.9, 15.66], [55.5, -14.7, 15.52], [60.3, -15.4, 15.38], [70, -16.2, 15.12], [75.6, -16.8, 15]];
export const westStrip = (v) => { const i = Math.max(0, Math.min(WEST.length - 2, WEST.findIndex(([w]) => w > v) - 1)), [a, , p] = WEST[i], [b, , q] = WEST[i + 1]; return p + (q - p) * Math.min(1, Math.max(0, (v - a) / (b - a))); };
const POOL = [[238.3, 541], [245.2, 538.2], [254.8, 535], [252.6, 528.8], [248.2, 519.6], [243.5, 520], [242.3, 527.3], [237.6, 522.4], [233.3, 524.5], [235, 532]];
const RAMP_UP = [[[270.5, 526.9, 16.63], [277.5, 522.6, 16.68]], [[274.5, 533.2, 17], [283.5, 530.6, 17.07]], [[278.5, 539.4, 17.37], [289.6, 538, 17.47]], [[283.2, 546.7, 17.75], [294, 543.5, 17.9]]];
const W = 28.6, N = null;

// brick-coloured paving below the restaurant's patio: a band along its front and one round the corner towards the street
const PATIO = [{ line: [[222.3, 527.1], [236.2, 578.3]], width: 6.6 }, { line: [[208.6, 522.6], [222, 517.6]], width: 5.6 }];

export function plaza(s) {
  const bands = PATIO.map((b) => ({ ...b, style: paving, on: brick })), line = (u0, v0, u1, v1, width, style) => bands.push({ line: [Q(u0, v0), Q(u1, v1)], width, style, on: brick });
  for (const u of [.55, W - .55]) line(u, 1, u, 74, 1.1, edge); for (const v of [9, 17.5, 26, 34.5, 42, 49, 61, 68]) line(-18, v, 44, v, .9, night);
  bands.push({ line: [[221.4, 488], [213, 503], [200, 524], [190, 541]], width: 3, style: smooth, on: brick }, { line: [[232, 487], [245, 512], [262, 519], [270, 533]], width: .35, style: edge, on: brick });
  s.inlay(bands, () => { approach(s); levels(s); }); terrace(s); pool(s); deck(s); furniture(s);
}

// from the street up to the first level, and the sloping strips on both sides of the levels
function approach(s) {
  const foot = [Q(0, -.75, 15.97), Q(W, -.75, 16.03)], [f0, f1] = foot;
  const B = [[174.2, 524.6, 15.23], [192, 514, 15.45], [208, 508, 15.55], [224, 500, 15.69], [236, 493, 15.66], [247.4, 489.5, 15.74]];
  // along the sidewalk the paving takes the height of the mapped ground every few metres: a straight line over 24 m lay up to 22 cm below it, and one looked in under the sidewalk
  s.ground([[170, 521, N], [188, 506, N], B[1], B[0]], brick);
  s.run([[[188, 506, N], B[1]], [[206, 498.5, N], B[2]], [[221, 491.5, N], B[3]], [[231, 484.3, N], B[4]]], brick); s.ground([[231, 484.3, N], [239, 483.65, N], [240.9, 483.5, 15.42], B[5], B[4]], brick);
  s.panel([238.9, 483.64, 15.2], [240.95, 483.47, 15.2], [240.95, 483.47, 15.58], [238.9, 483.64, 15.55], brick);
  s.run([B.slice(1), [[190, 530, 15.35], [205, 524, 15.64], [224, 513, 15.83], [240, 505, 15.86], [252.3, 494.9, 15.93]]], brick);
  s.ground([[170, 521, N], B[0], [173.65, 526.2, 15.2]], brick).ground([B[0], B[1], [190, 530, 15.35], [196, 540, 15.35], [193.206, 544.657, 15.257], [191.5, 547.5, 15.2], ...[...RIM].reverse(), [173.65, 526.2, 15.2]], brick).ground([[190, 530, 15.35], [205, 524, 15.64], [210, 530.5, 15.76], [196, 540, 15.35]], brick);
  s.ground([[205, 524, 15.64], [224, 513, 15.83], f0, Q(0, 4.3, 16.12), Q(-7.7, 4.3, 16.05), [210, 530.5, 15.76]], brick);
  s.ground([[224, 513, 15.83], [240, 505, 15.86], [252.3, 494.9, 15.93], [252.9, 501, 16.02], f1, f0], brick);
  // under the roof, along the glass, to the foot of the ramp
  s.ground([[252.3, 494.9, 15.93], [253.3, 494.2, 15.93], [257.99, 494.55, 16.02], DOORS(14, 16.35), DOORS(25.2, 16.55), [271.8, 512.2, 16.53], [269, 515.1, 16.48], Q(W, 6, 16.16), f1, [252.9, 501, 16.02]], brick);
  s.ground([[271.8, 512.2, 16.53], DOORS(25.2, 16.55), DOORS(29.5, 16.6), [275.6, 515.9, 16.6]], slate);
  s.ground([Q(W, 6, 16.16), [269, 515.1, 16.48], [272.8, 518.75, 16.55], [277.5, 522.6, 16.68], [270.5, 526.9, 16.63], Q(W, 16, 16.41)], brick);
  s.run(WEST.map(([v, u, z], i) => [Q(u, v, z), Q(0, v, i ? z : 16.12)]), brick);
  s.run([[Q(W, 16, 16.41), [270.5, 526.9, 16.63]], [Q(W, 26, 16.44), [274.5, 533.2, 16.5]], [Q(W, 33.4, 16.16), [278.5, 539.4, 16.2]], [Q(W, 41.9, 15.9), [283.2, 546.7, 15.93]], [Q(W, 46.3, 15.76), [285.5, 550.5, 15.78]], [Q(W, 55.5, 15.5), Q(46.5, 55.5, 15.48)], [Q(W, 65, 15.25), Q(48.2, 65, 15.12)], [Q(W, 75.6, 15.02), Q(50, 75.6, 14.72)]], brick);
  s.ground([Q(0, -.75, 15.97), Q(0, 4.3, 16.12), Q(0, .3, 16.45)], brick);
}

function levels(s) {
  flight(s, Q(0, -.75, 15.97), Q(W, -.75, 16.03), Q(0, .3, 16.45), Q(W, .3, 16.45), { rise: .16, lights: 0 });
  // the first level is laid round the pool: outline, a cut to the pool, round it and back
  const rim = [Q(0, .3, 16.45), Q(W, .3, 16.45), Q(W, 16, 16.52), Q(W, 26, 16.5), Q(W, 36.3, 16.35), Q(0, 36.3, 16.35), Q(0, 24, 16.5)], hole = POOL.map((p) => [...p, 16.5]), k = 8; s.ground([rim[0], ...Array.from({ length: hole.length + 1 }, (_, i) => hole[(k + i) % hole.length]), ...rim], brick);
  flight(s, Q(0, 37.3, 16.05), Q(W, 37.3, 16.05), Q(0, 36.3, 16.35), Q(W, 36.3, 16.35), { rise: .15, lights: 0 });
  s.ground([Q(0, 37.3, 16.05), Q(W, 37.3, 16.05), Q(W, 54.8, 15.87), Q(0, 54.8, 15.87)], brick); flight(s, Q(0, 55.9, 15.49), Q(W, 55.9, 15.49), Q(0, 54.8, 15.87), Q(W, 54.8, 15.87), { rise: .19, lights: 0 });
  s.ground([Q(0, 55.9, 15.49), Q(W, 55.9, 15.49), Q(W, 73.1, 15.38), Q(0, 73.1, 15.38)], brick); flight(s, Q(0, 74.2, 15.02), Q(W, 74.2, 15.02), Q(0, 73.1, 15.38), Q(W, 73.1, 15.38), { rise: .18, lights: 0 });
  s.ground([Q(0, 74.2, 15.02), Q(W, 74.2, 15.02), Q(W, 75.6, 15.02), Q(42.6, 75.6, 15.02), Q(42.6, 81.2, 15), Q(-10.5, 81.2, 15), Q(-10.5, 81.3, 15.05), Q(-17.4, 81.3, 15.05), R(74, 2.5, 15.05), R(74, -1, 15.05), Q(-16.8, 75.6, 15), Q(0, 75.6, 15)], brick);
  s.ground([Q(42.6, 75.6, 14.78), Q(50, 75.6, 14.72), [305.8, 581.9, 14.38], Q(51.19, 86.9, 14.23), Q(42.6, 86.9, 14.24), Q(42.6, 81.2, 14.42)], brick);
}

function pool(s) {
  s.ground(POOL.map((p) => [...p, 16.2]), night); s.face(POOL.map((p) => [...p, 16.62]), water); s.coping([...POOL, POOL[0]].map((p) => [...p, 16.5]), .45, .55, edge, { sink: .4 });
  // nine low foaming jets, close together (photos 2010 and 2013)
  for (let i = 0; i < 9; i++) { const x = 246.2 + (i % 3 - 1) * .55 + (i / 3 | 0) * .15, y = 533.2 + ((i / 3 | 0) - 1) * .55, h = .3 + (i * 7 % 5) * .045, up = (r0, r1, z, t, n = 7) => s.kit.cyl(r0, r1, t, n, foam, x, z + t / 2, -y); up(.2, .13, 16.6, .06, 9); up(.12, .075, 16.64, h * .6); up(.075, .015, 16.64 + h * .6, h * .4, 6); }
}

function terrace(s) {
  s.run(RAMP_UP, slate); const top = [272.8, 518.75], inner = [275.6, 515.9];
  flight(s, [271.8, 512.2, 16.53], [269, 515.1, 16.48], [...inner, 18], [...top, 18], { lights: 2 });
  s.run([[[...inner, 18], DOORS(29.5, 18)], [[278.9, 519.4, 18], DOORS(33.5, 18)]], slate, { under: 1.3 }).ground([[...top, 18], [...inner, 18], [278.9, 519.4, 18], [277.5, 522.6, 18]], slate);
  s.run([[[277.5, 522.6, 18], [278.9, 519.4, 18], DOORS(33.5, 18)], [[283.5, 530.6, 17.95], [286, 527.6, 17.97], DOORS(47, 17.97)], [[289.6, 538, 17.92], [293, 535, 17.95], DOORS(57, 17.97)], [[294, 543.5, 17.9], [298.07, 540.37, 17.93], DOORS(64, 17.97)]], slate);
  s.run([[[283.2, 546.7, 17.75], [294, 543.5, 17.9], DOORS(64, 17.97)], [[285.5, 550.5, 17.95], [297, 546.5, 17.95], DOORS(68.5, 17.97)], [[305.8, 581.9, 18.08], [325, 572, 18], DOORS(118, 18)]], slab);
  s.ground([[305.8, 581.9, 18.08], [311.8, 597.2, 18.1], [316, 597.5, 18.1], [343.5, 583.3, 18.05], [347.6, 581.17, 18], DOORS(118, 18), [325, 572, 18]], slab);
  s.ground([[316, 597.5, 9.42], [322, 595.4, 9.34], [343.5, 583.3, 9.46]], brick);            // paving below its north edge, on the level of the seawall
  // a concrete wall and planters hold the upper strip beside the ramp, glass and steel rails the open edges
  s.coping([[269, 515.1, 17.55], [...top, 19]], 0, .25, wall, { sink: 1.6 }).coping([[...top, 19], [277.5, 522.6, 19]], 0, .25, wall, { sink: 2.5 });
  const rail = { top: tube, post, bar }, guard = { h: 1.05, bars: 5, lean: 0, every: 1.6 }; s.seaRail([[277.5, 522.6, 18], [283.5, 530.6, 17.95], [289.6, 538, 17.92], [292.8, 542, 17.9]], rail, guard).seaRail([...RAMP_UP.map(([a]) => a), [285.5, 550.5, 17.95], [305.8, 581.9, 18.08], [311.8, 597.2, 18.1]], rail, guard).seaRail([[316, 597.5, 18.1], [343.5, 583.3, 18.05]], rail, guard);
  handrail(s, [[270.3, 513.6, 16.5], [274.2, 517.4, 18]]); handrail(s, [[271.7, 512.4, 16.53], [275.5, 516.1, 18]]);
  for (let i = 0; i < 6; i++) { const t = i / 5, x = 279 + 11.5 * t, y = 523 + 13.6 * t; s.box(x, y, 17.95, 1.5, .8, .62, edge, .85); s.box(x, y, 18.57, 1.35, .65, .3, meadow, .85); s.solid([[x - .5, y - .55], [x + .5, y + .55]], 18.8, false); }
}

function deck(s) {
  const a = Q(-10.5, 83.4, 15.82), b = Q(-10.5, 99.3, 15.95), c = [294, 606, 15.93], d = Q(42.6, 99.3, 15.9), e = Q(42.6, 83.4, 15.85);
  s.ground([a, b, [276, 613, 15.95], c, d, e], brick); flight(s, Q(-10.5, 81.2, 15), Q(42.6, 81.2, 15), a, e, { lights: 4 });
  s.ground([[276, 613, 9.45], [294, 606, 9.45], Q(42.6, 99.3, 9.5), Q(42.6, 98.4, 9.55), Q(50.84, 98.4, 9.55), [311.8, 597.2, 9.5], [316, 597.5, 9.42], [322, 595.4, 9.34], [314, 601.4, 9.37], [309.6, 603.6, 9.37], [297, 610, 9.32], [280, 616.5, 9.37]], brick);
  // broad stairs from the end of the plaza to the seawall: three flights with two landings
  const side = (v, z) => Q(51.3 - (v - 83.2) * .0305, v, z), L = [[86.9, 14.23], [89.8, 12.82], [91, 12.82], [94.2, 10.98], [95.4, 10.98], [98.4, 9.55]]; for (let i = 0; i < 5; i++) { const [v, z] = L[i], [w, y] = L[i + 1]; if (i % 2) s.ground([Q(42.6, v, z), side(v, z), side(w, y), Q(42.6, w, y)], pale); else flight(s, Q(42.6, w, y), side(w, y), Q(42.6, v, z), side(v, z), { rise: .172, lights: 0 }); }
  for (const u of [42.85, 46.7, 50.55]) handrail(s, L.map(([v, z]) => Q(u, v, z))); for (const u of [-4, 6, 16, 26]) handrail(s, [Q(u, 81, 15), Q(u, 83.6, 15.82)]);
  s.seaRail([e, d, c, [276, 613, 15.95], b, a], { top: tube, post, bar }, { h: 1.15, bars: 6, lean: 0, every: 1.6 });
  // two slim shelters: a flat roof on steel posts over a narrow block. The scan gives their size, not what they look like.
  const shelter = (u, v, w, l, z, h) => { s.slab([Q(u, v, h), Q(u + w, v, h), Q(u + w, v + l, h), Q(u, v + l, h)], .16, { top: steel, under: frost }); for (const x of [u + .3, u + w - .3]) for (let k = 0; k < 4; k++) s.rod(Q(x, v + .4 + (l - .8) * k / 3, z), Q(x, v + .4 + (l - .8) * k / 3, h - .1), .06, steel, 6); const m = [Q(u + w * .3, v + 1.5), Q(u + w * .7, v + 1.5), Q(u + w * .7, v + l - 1.5), Q(u + w * .3, v + l - 1.5)].map((p) => p.slice(0, 2)); s.prism(m, z - .1, z + 1.9, smooth, { solid: true }); };
  shelter(-6.4, 83.6, 2.2, 14.4, 15.85, 19.3); shelter(30.7, 83.9, 3.6, 14, 15.85, 18.1);
  for (let i = 0; i < 5; i++) { const p = Q(37.5, 85.8 + i * 2.7); s.box(p[0], p[1], 16.52, 4.2, .75, .06, seat, -.4); for (const o of [-1.7, 1.7]) s.box(p[0] + .92 * o, p[1] - .39 * o, 15.85, .08, .6, .67, black, -.4); }
}

function furniture(s) {
  // two dark blocks beside the pool, long low plinths along the sides of the levels, a bench by the street
  for (const [x, y] of [[231.6, 530.6], [251.4, 522.2]]) { s.box(x, y, 16.4, 2.4, 5.4, .62, wall, -.4); s.box(x, y, 17.02, 2.5, 5.5, .08, black, -.4); const c = [Q(-1.2, -2.7), Q(1.2, -2.7), Q(1.2, 2.7), Q(-1.2, 2.7)].map((p) => [p[0] - 226 + x, p[1] - 525.5 + y]); s.solid(c, 17.1); }
  for (const [u, v, l, z] of [[1.1, 24.5, 8.4, 16.5], [W - 1.1, 24.2, 9.4, 16.5], [1.1, 42.6, 9, 15.98], [W - 1.1, 42.4, 9.6, 15.98], [1.1, 62, 8, 15.44], [W - 1.1, 61, 9.4, 15.44]]) { const [x, y] = Q(u, v + l / 2); s.box(x, y, z - .15, 1.25, l, .4, edge, -.4027); }
  s.box(218, 512.9, 15.7, 11.6, .6, .42, edge, .09); s.box(218, 512.9, 16.12, 11.4, .55, .06, seat, .09); s.solid([[212.3, 512.4], [223.7, 513.4]], 16.15, false);
}
