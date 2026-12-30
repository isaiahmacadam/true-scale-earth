// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The planted banks between Jack Poole Plaza and the seawall: two paths that cross them, the level walk half way up, and the
// stairs between them. Every edge and height is read from the federal LiDAR 2016 in cross-sections 3 to 10 m apart (within
// about 10 cm; the grass itself stands higher). Outlines also from OpenStreetMap. Finishes, low curbs, rails and the timbers in
// the grass: seen in photos of 2010 to 2025. The slope above the upper path is in plaza-restaurant-roof.js.
// 3D made with: Claude Opus 5.6
import { bar, edge, flight, handrail, lawn, lowgrass, pale, post, smooth, steel, tallgrass, tube, wall } from './convention-centre-finishes.js';
import { FOOT, LAST, parkSteps } from './convention-centre-park-steps.js';
import { Q } from './convention-centre-plaza.js';

// The upper path runs straight up the bank: p metres along it, v metres from it towards the harbour. The south-west end of the
// bank has its own cross-sections: c metres uphill, d metres along.
export const R = (p, v, z) => [182 + .773 * p - .634 * v, 557 + .634 * p + .773 * v, z];
const S = (c, d, z) => [161 + .5 * c + .866 * d, 540 - .866 * c + .5 * d, z], N = null, FLAT = 12.93;

// p, height of the upper path, then [v, height] of: lower path's upper side, its lower side, the shoulder of the bank
export const ROWS = [[6.5, 11.92, [3.2, 11.75], [6.5, 11.72], [17, 10.3]], [16.7, 12.5, [4, 11.46], [7.2, 11.45], [16.5, 10.4]], [25.5, 12.92, [4.7, 11.2], [8, 11.2], [15.3, 10.3]], [33.5, 13.3, [5.5, 11.02], [9, 11.02], [15, 10.05]], [41.7, 13.7, [6.3, 10.82], [9.9, 10.82], [13.6, 10.05]], [51.5, 14.17, [7.6, 10.57], [11.2, 10.57], [13, 9.95]], [61, 14.65, [8.4, 10.34], [12, 10.34], [13, 9.65]], [74, 15.05, [9.6, 10.02], [12.6, 10.02], [14, 9.55]]];
// d, then c of: outer edge, foot of the slope and its height, the level walk's two sides, top of the slope
const ENDS = [[9, -3.5, 3.2, 11.27, 5.9, 9.8, 14.2], [12, -4.7, 2.5, 11.33, 5.4, 8.7, 12.3], [15, -5.2, 1.3, 11.42, 4.3, 7.7, 12], [18, -6.8, .6, 11.5, 3.8, 6.3, 11.8], [21, -7.5, .3, 11.6, 2.6, 5.3, 10.2], [24, -8.3, -1, 11.67, 1.3, 4.6, 8.9]];
// the height of the upper path at p, and the line along which the slope above it begins, behind a low curb
const near = (p, f) => { const k = ROWS.findIndex(([q]) => q > p), i = Math.max(1, k < 0 ? ROWS.length - 1 : k), a = ROWS[i - 1], b = ROWS[i], t = (p - a[0]) / (b[0] - a[0]); return f(a).map((v, j) => v + (f(b)[j] - v) * t); };      // between two cross-sections
export const pathAt = (p) => near(p, ([, z]) => [z])[0];
export const CURB = -1.3;
// What the restaurant's own model lays beside this ground, for `ledges`: its planted slope begins 28 cm above the upper path, up to the foot of its stairs, and its paving goes on level with the plaza and the stairs of the level walk. Between the stairs to its roof and the wall beside them lies a wedge of mapped ground, up to 60 cm higher than the plaza
export const lot = (x, y) => { const p = (x - 182) * .773 + (y - 557) * .634, v = (y - 557) * .773 - (x - 182) * .634; if (v > -1.1 || p < 0 || p > 73.5 || v < Math.min(-43.6 + .698 * (p - 14.3), -21.9 - 2.27 * p)) return null; if (p < 2.75 && v > -16.68 && v < -13.3) return null; return v < -1.5 || p < 2.75 ? -Infinity : p < 66.8 ? pathAt(p) + .28 : 15.07; };

// A slope of grass between a lower and an upper line, both [x, y, z] by t from 0 to 1: a grid whose inner points lie up to `rough`
// metres higher or lower, never on its edges, so that neighbours fit.
const hump = (x, y) => .6 * Math.sin(x * .71 + 1.3 * Math.sin(y * .43)) * Math.sin(y * .83 + x * .2) + .4 * Math.sin(x * 1.9 + y * 1.3) * Math.sin(y * 1.7 - x * .6);
export function slope(s, low, high, along, up, style, rough = .12) {
  const at = (i, j) => { const a = low(i / along), b = high(i / along), t = j / up, q = a.map((v, k) => v + (b[k] - v) * t); if (i && j && i < along && j < up) q[2] += rough * hump(q[0], q[1]); return q; };
  for (let i = 0; i < along; i++) for (let j = 0; j < up; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if ((i + j) % 2) { s.tri(a, b, c, style); s.tri(a, c, d, style); } else { s.tri(a, b, d, style); s.tri(b, c, d, style); } }
}
// a line through given points, by t from 0 to 1 in even steps of its first `n` stretches
export const line = (pts) => (t) => { const u = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)); return pts[i].map((v, k) => v + (pts[i + 1][k] - v) * (u - i)); };

// where the slope meets the plaza, for the plaza's own ground
export const RIM = [[175.55, 528.6, 15.2], ...ENDS.map(([d, , , , , , c]) => S(c, d, 15.2)), S(8.6, 27, 15.2), S(7.8, 29.6, 15.2)];

// walk: the seawall's rows of [water side, land side]
export function bank(s, walk) {
  const foot = (i) => { const [x, y, z] = walk[i][1]; return [x, y, z + .45]; }, half = (a, b) => a.map((v, k) => (v + b[k]) / 2);
  const feet = [foot(2), foot(3), foot(4), half(foot(4), foot(5)), foot(5), half(foot(5), foot(6)), foot(6), foot(7)], start = [166.25, 578.75, 4.1];
  s.run(ROWS.map(([p, z]) => [R(p, CURB, z), R(p, 2.5, z)]), smooth); s.run(ROWS.map(([p, , [v, z], [w, y]]) => [R(p, v, z), R(p, w, y)]), smooth);
  slope(s, line(ROWS.map(([p, , [v, z]]) => R(p, v, z))), line(ROWS.map(([p, h]) => R(p, 2.5, h))), 35, 3, lowgrass, .06);
  // the bank along the seawall: a gentle shoulder, then 45 to 50 degrees down to the walk
  slope(s, line(ROWS.map(([p, , , , [u, x]]) => R(p, u, x - .2))), line(ROWS.map(([p, , , [w, y]]) => R(p, w, y))), 35, 4, tallgrass, .2); slope(s, line(feet), line(ROWS.map(([p, , , , [u, x]]) => R(p, u, x - .2))), 35, 4, tallgrass, .2);
  slope(s, line([start, feet[0]]), line([R(3, 16.5, 10.1), R(6.5, 17, 10.1)]), 1, 4, tallgrass, 0); slope(s, line([R(3, 16.5, 10.1), R(6.5, 17, 10.1)]), line([R(3, 6.3, 11.77), R(6.5, 6.5, 11.72)]), 1, 4, tallgrass, 0);
  dressing(s);
  // the lower path flattens out in front of the stairs from the plaza, beside the seawall
  const low = [Q(-17.4, 98.2, 9.56), Q(-10.5, 98.2, 9.56)], a = R(85, 11, 9.75), b = R(85, 13.5, 9.75), c = R(93, 10.5, 9.58), d = R(93, 13.5, 9.58), corner = Q(-17.4, 81.3, 15.05);
  s.run([[R(74, 9.6, 10.02), R(74, 12.6, 10.02)], [a, b], [c, d]], smooth); slope(s, line([R(74, 14, 9.35), R(85, 15, 9.4)]), line([R(74, 12.6, 10.02), b]), 4, 1, tallgrass); slope(s, line([feet[7], foot(8)]), line([R(74, 14, 9.35), R(85, 15, 9.4)]), 4, 3, tallgrass, .12); s.ground([b, R(85, 15, 9.4), foot(8), foot(9), d], tallgrass);
  s.ground([low[0], low[1], Q(-10.5, 99.3, 9.55), [276, 613, 9.45], [280, 616.5, 9.37], [268, 621.5, 9.36], [257, 626.5, 9.45], [250.7, 629.4, 9.5], [247.6, 630.3, 9.5], [245, 631, 9.4], d, c], smooth);
  s.ground([R(74, 2.5, 15.05), corner, a, R(74, 9.6, 10.02)], lowgrass).ground([corner, low[0], c, a], lowgrass);
  // the broad stairs down from the plaza: three flights with two landings
  const at = (u, v, z) => Q(u, v, z), L = [[81.3, 15.05], [84.4, 13.7], [86.1, 13.7], [89, 12.32], [90.7, 12.32], [93.5, 10.94], [95.3, 10.94], [98.2, 9.56]];
  for (let i = 0; i < 7; i++) { const [v, z] = L[i], [w, y] = L[i + 1]; if (i % 2) s.ground([at(-17.4, v, z), at(-10.5, v, z), at(-10.5, w, y), at(-17.4, w, y)], pale); else flight(s, at(-17.4, w, y), at(-10.5, w, y), at(-17.4, v, z), at(-10.5, v, z), { rise: .172, lights: 0 }); }
  for (const u of [-17.2, -14, -10.8]) handrail(s, L.map(([v, z]) => at(u, v, z))); for (let i = 0; i < 7; i++) s.coping([at(-17.6, ...L[i]), at(-17.6, ...L[i + 1])], .12, .35, wall, { sink: 1.3, solid: false });
  southWest(s); parkSteps(s, walk);
  const guard = [{ top: tube, post, bar }, { h: 1.05, bars: 5, lean: 0, every: 1.6 }]; s.seaRail([LAST, S(-3.5, 9, 11.2), S(-4.7, 12, 11.33), S(-6.8, 18, 11.5), S(-8.3, 24, 11.67), R(3, 6.3, 11.77), R(3, 16.5, 10.1), start], ...guard);
  s.seaRail([[245, 631, 9.4], [247.6, 630.3, 9.5], [250.7, 629.4, 9.5], [257, 626.5, 9.45]], ...guard);      // the lower path where it still lies a metre above the seawall
}

// What stands in the grass and along the two paths. Low curbs with small lights, thin rails on the harbour side: photos 2022 to 2026.
// The angled timbers: 17 of them, 1.97 m apart, found in the LiDAR and in photos; what they are for is not known, so they are
// drawn as they look.
function dressing(s) {
  const m = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), top = (p) => R(p, 2.5, pathAt(p)), foot = (p) => R(p, ...near(p, (r) => r[2]));
  const curb = (l, h) => { s.coping(l, h, .3, edge, { solid: false, sink: .4 }); for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.6); for (let k = 0; k < n; k++) { const q = m(a, b, (k + .5) / n); s.box(q[0], q[1], q[2] + h, .34, .16, .1, post, Math.atan2(b[1] - a[1], b[0] - a[0])); } } };
  curb([R(2.75, CURB, 11.85), ...ROWS.slice(0, 6).map(([p, z]) => R(p, CURB, z)), R(67.6, CURB, 14.86)], .3); curb(ROWS.map(([p, , [v, z]]) => R(p, v + .1, z)), .28);
  s.railing(ROWS.map(([p, z]) => R(p, 2.4, z)), 1.05, steel, 2.4); s.railing(ROWS.map(([p, , , [w, y]]) => R(p, w - .1, y)), 1.05, steel, 2.4);
  const timber = { c: '#b7a078', r: .9 }, grey = { c: '#6f6c66', r: .8 }, up = (q, h) => [q[0], q[1], q[2] + h], beam = (a, b, w, h, st) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / L * w / 2, y = (b[0] - a[0]) / L * w / 2, A = [a[0] + x, a[1] + y, a[2] - .15], B = [a[0] - x, a[1] - y, a[2] - .15], C = [b[0] - x, b[1] - y, b[2] - .15], D = [b[0] + x, b[1] + y, b[2] - .15], H = h + .15; s.panel(B, C, up(C, H), up(B, H), st).panel(D, A, up(A, H), up(D, H), st).panel(up(A, H), up(B, H), up(C, H), up(D, H), st).panel(A, B, up(B, H), up(A, H), st).panel(C, D, up(D, H), up(C, H), st); };
  for (let k = 0; k < 17; k++) { const p = 42.2 + k * 1.97, a = m(foot(p), top(p), .07), b = m(foot(p), top(p), .52), c = m(foot(p), top(p), .93), d = m(foot(p + 1.9), top(p + 1.9), .86); beam(a, b, .3, .3, timber); beam(b, d, .1, .26, timber); for (const o of [-.09, .09]) s.rod([b[0] + o, b[1] + o, b[2] + .24], [c[0] + o, c[1] + o, c[2] + .2], .025, grey, 5); }
}

function southWest(s) {
  const first = [LAST, [164.6, 538.4, 11.1], [167.15, 535.4, 11.12], [169.85, 533.2, FLAT], [171.95, 531.5, FLAT], RIM[0]], last = [R(3, 6.3, 11.77), S(-6, 27, 11.75), S(-2.4, 27, 11.73), S(.3, 27, FLAT), S(3.5, 27, FLAT), S(8.6, 27, 15.2)];
  s.run([first, ...ENDS.map(([d, o, a, z, b, c, e]) => [S(o, d, z), S(Math.max(o + .4, a - 3.6), d, z), S(a, d, z), S(b, d, FLAT), S(c, d, FLAT), S(e, d, 15.2)]), last], [lawn, smooth, lowgrass, smooth, lowgrass]);
  const g = R(6.5, CURB, 11.92), end = [S(-2.7, 29.6, 11.8), S(-.2, 29.6, FLAT), S(2.9, 29.6, FLAT), S(7.8, 29.6, 15.2)];
  s.ground([last[2], end[0], g, R(6.5, 2.5, 11.92), R(6.5, 3.2, 11.75), R(6.5, 6.5, 11.72), last[0], last[1]], smooth);
  // stairs at both ends of the level walk, down to the lower path and up to the plaza
  flight(s, last[2], end[0], last[3], end[1], { rise: .17, lights: 0 }); s.ground([last[3], end[1], end[2], last[4]], smooth); flight(s, last[4], end[2], last[5], end[3], { rise: .165, lights: 0 });
  flight(s, [165.25, 533, 11.1], [167.15, 535.4, 11.12], [167.95, 530.8, FLAT], [169.85, 533.2, FLAT], { rise: .165, lights: 0 }); s.ground([[167.95, 530.8, FLAT], [169.85, 533.2, FLAT], [171.95, 531.5, FLAT], [170.05, 529.1, FLAT]], smooth); flight(s, [170.05, 529.1, FLAT], [171.95, 531.5, FLAT], [173.65, 526.2, 15.2], RIM[0], { rise: .165, lights: 0 });
  for (const [a, b, c, d] of [[last[2], last[3], last[4], last[5]], [end[0], end[1], end[2], end[3]], [[167.15, 535.4, 11.12], [169.85, 533.2, FLAT], [171.95, 531.5, FLAT], RIM[0]], [[165.25, 533, 11.1], [167.95, 530.8, FLAT], [170.05, 529.1, FLAT], [173.65, 526.2, 15.2]]]) handrail(s, [a, b, c, d]);
  s.ground([[164, 530, N], [170, 521, N], [173.65, 526.2, 15.2], [170.05, 529.1, FLAT], [167.95, 530.8, FLAT], [165.25, 533, 11.1]], lawn);
  // the end of the park's lawn, below the bank
  s.ground([...FOOT, S(-4.7, 12, 3.6), S(-5.2, 15, 3.6), S(-6.8, 18, 3.6), S(-7.5, 21, 3.5), S(-8.3, 24, 3.45), R(3, 6.3, 3.3), R(3, 16.5, 3.3), [166.25, 578.75, 3.65], [161, 577.5, 3.45], [159, 568, 3.62]], lawn);
}
