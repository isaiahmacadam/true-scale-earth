// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The planted banks between Jack Poole Plaza and the seawall: two paths that cross them, the level walk half way up, and the
// stairs between them. Every edge and height is read from the federal LiDAR 2016 in cross-sections 3 to 10 m apart (within
// about 10 cm; the grass itself stands higher). Outlines also from OpenStreetMap. Finishes: seen in photos of 2010 to 2025.
// 3D made with: Claude Opus 5.6
import { bar, flight, handrail, lawn, meadow, pale, post, smooth, tube, wall } from './convention-centre-finishes.js';
import { Q } from './convention-centre-plaza.js';

// The upper path runs straight up the bank: p metres along it, v metres from it towards the harbour. The south-west end of the
// bank has its own cross-sections: c metres uphill, d metres along.
export const R = (p, v, z) => [182 + .773 * p - .634 * v, 557 + .634 * p + .773 * v, z];
const S = (c, d, z) => [161 + .5 * c + .866 * d, 540 - .866 * c + .5 * d, z], N = null, FLAT = 12.93;

// p, height of the upper path, then [v, height] of: lower path's upper side, its lower side, the shoulder of the bank
export const ROWS = [[6.5, 11.92, [3.2, 11.75], [6.5, 11.72], [17, 10.3]], [16.7, 12.5, [4, 11.46], [7.2, 11.45], [16.5, 10.4]], [25.5, 12.92, [4.7, 11.2], [8, 11.2], [15.3, 10.3]], [33.5, 13.3, [5.5, 11.02], [9, 11.02], [15, 10.05]], [41.7, 13.7, [6.3, 10.82], [9.9, 10.82], [13.6, 10.05]], [51.5, 14.17, [7.6, 10.57], [11.2, 10.57], [13, 9.95]], [61, 14.65, [8.4, 10.34], [12, 10.34], [13, 9.65]], [74, 15.05, [9.6, 10.02], [12.6, 10.02], [14, 9.55]]];
// d, then c of: outer edge, foot of the slope and its height, the level walk's two sides, top of the slope
const ENDS = [[9, -3.5, 3.2, 11.27, 5.9, 9.8, 14.2], [12, -4.7, 2.5, 11.33, 5.4, 8.7, 12.3], [15, -5.2, 1.3, 11.42, 4.3, 7.7, 12], [18, -6.8, .6, 11.5, 3.8, 6.3, 11.8], [21, -7.5, .3, 11.6, 2.6, 5.3, 10.2], [24, -8.3, -1, 11.67, 1.3, 4.6, 8.9]];
// where the slope meets the plaza, for the plaza's own ground
export const RIM = [[175.55, 528.6, 15.2], ...ENDS.map(([d, , , , , , c]) => S(c, d, 15.2)), S(8.6, 27, 15.2), S(7.8, 29.6, 15.2)];

// walk: the seawall's rows of [water side, land side]
export function bank(s, walk) {
  const foot = (i) => { const [x, y, z] = walk[i][1]; return [x, y, z + .45]; }, half = (a, b) => a.map((v, k) => (v + b[k]) / 2);
  const feet = [foot(2), foot(3), foot(4), half(foot(4), foot(5)), foot(5), half(foot(5), foot(6)), foot(6), foot(7)], start = [166.25, 578.75, 4.1];
  s.run(ROWS.map(([p, z]) => [R(p, -1, z), R(p, 2.5, z)]), smooth); s.run(ROWS.map(([p, , [v, z], [w, y]]) => [R(p, v, z), R(p, w, y)]), smooth);
  s.run(ROWS.map(([p, h, [v, z]]) => [R(p, 2.5, h), R(p, v, z)]), meadow); s.run(ROWS.map(([p, , , [w, y], [u, x]], i) => [R(p, w, y), R(p, u, x), feet[i]]), meadow);
  s.run([[R(3, 6.3, 11.77), R(3, 16.5, 10.3), start], [R(6.5, 6.5, 11.72), R(6.5, 17, 10.3), feet[0]]], meadow);
  // the lower path flattens out in front of the stairs from the plaza, beside the seawall
  const low = [Q(-17.4, 98.2, 9.56), Q(-10.5, 98.2, 9.56)], a = R(85, 11, 9.75), b = R(85, 13.5, 9.75), c = R(93, 10.5, 9.58), d = R(93, 13.5, 9.58), corner = Q(-17.4, 81.3, 15.05);
  s.run([[R(74, 9.6, 10.02), R(74, 12.6, 10.02)], [a, b], [c, d]], smooth); s.run([[R(74, 12.6, 10.02), R(74, 14, 9.55), feet[7]], [b, R(85, 15, 9.5), foot(8)]], meadow).ground([b, R(85, 15, 9.5), foot(8), foot(9), d], meadow);
  s.ground([low[0], low[1], Q(-10.5, 99.3, 9.55), [276, 613, 9.45], [280, 616.5, 9.37], [268, 621.5, 9.36], [257, 626.5, 9.45], [250.7, 629.4, 9.5], [247.6, 630.3, 9.5], [245, 631, 9.4], d, c], smooth);
  s.ground([R(74, 2.5, 15.05), corner, a, R(74, 9.6, 10.02)], meadow).ground([corner, low[0], c, a], meadow);
  // the broad stairs down from the plaza: three flights with two landings
  const at = (u, v, z) => Q(u, v, z), L = [[81.3, 15.05], [84.4, 13.7], [86.1, 13.7], [89, 12.32], [90.7, 12.32], [93.5, 10.94], [95.3, 10.94], [98.2, 9.56]];
  for (let i = 0; i < 7; i++) { const [v, z] = L[i], [w, y] = L[i + 1]; if (i % 2) s.ground([at(-17.4, v, z), at(-10.5, v, z), at(-10.5, w, y), at(-17.4, w, y)], pale); else flight(s, at(-17.4, w, y), at(-10.5, w, y), at(-17.4, v, z), at(-10.5, v, z), { rise: .172, lights: 0 }); }
  for (const u of [-17.2, -14, -10.8]) handrail(s, L.map(([v, z]) => at(u, v, z))); for (let i = 0; i < 7; i++) s.coping([at(-17.6, ...L[i]), at(-17.6, ...L[i + 1])], .12, .35, wall, { sink: 1.3, solid: false });
  southWest(s);
  const guard = [{ top: tube, post, bar }, { h: 1.05, bars: 5, lean: 0, every: 1.6 }]; s.seaRail([[163.5, 536.4, 11.05], S(-3.5, 9, 11.2), S(-4.7, 12, 11.33), S(-6.8, 18, 11.5), S(-8.3, 24, 11.67), R(3, 6.3, 11.77), R(3, 16.5, 10.3), start], ...guard);
  s.seaRail([[245, 631, 9.4], [247.6, 630.3, 9.5], [250.7, 629.4, 9.5], [257, 626.5, 9.45]], ...guard);      // the lower path where it still lies a metre above the seawall
}

function southWest(s) {
  s.seaRail([[171.4, 552, 11.4], [169, 550.1, 11.3], [157.8, 558.6, 9.3], [156, 550.5, 8.3]], { top: tube, post, bar }, { h: 1.05, bars: 5, lean: 0, every: 1.6 });      // the high wall at the end of the park
  const first = [[163.5, 536.4, 11.05], [164.6, 538.4, 11.1], [167.15, 535.4, 11.12], [169.85, 533.2, FLAT], [171.95, 531.5, FLAT], RIM[0]], last = [R(3, 6.3, 11.77), S(-6, 27, 11.75), S(-2.4, 27, 11.73), S(.3, 27, FLAT), S(3.5, 27, FLAT), S(8.6, 27, 15.2)];
  s.run([first, ...ENDS.map(([d, o, a, z, b, c, e]) => [S(o, d, z), S(Math.max(o + .4, a - 3.6), d, z), S(a, d, z), S(b, d, FLAT), S(c, d, FLAT), S(e, d, 15.2)]), last], [lawn, smooth, meadow, smooth, meadow]);
  const g = R(6.5, -1, 11.92), wing = [190.4, 555.6, 15.1], end = [S(-2.7, 29.6, 11.8), S(-.2, 29.6, FLAT), S(2.9, 29.6, FLAT), S(7.8, 29.6, 15.2)];
  s.ground([last[2], end[0], g, R(6.5, 2.5, 11.92), R(6.5, 3.2, 11.75), R(6.5, 6.5, 11.72), last[0], last[1]], smooth);
  // stairs at both ends of the level walk, down to the lower path and up to the plaza
  flight(s, last[2], end[0], last[3], end[1], { rise: .17, lights: 0 }); s.ground([last[3], end[1], end[2], last[4]], smooth); flight(s, last[4], end[2], last[5], end[3], { rise: .165, lights: 0 });
  flight(s, [165.25, 533, 11.1], [167.15, 535.4, 11.12], [167.95, 530.8, FLAT], [169.85, 533.2, FLAT], { rise: .165, lights: 0 }); s.ground([[167.95, 530.8, FLAT], [169.85, 533.2, FLAT], [171.95, 531.5, FLAT], [170.05, 529.1, FLAT]], smooth); flight(s, [170.05, 529.1, FLAT], [171.95, 531.5, FLAT], [173.65, 526.2, 15.2], RIM[0], { rise: .165, lights: 0 });
  for (const [a, b, c, d] of [[last[2], last[3], last[4], last[5]], [end[0], end[1], end[2], end[3]], [[167.15, 535.4, 11.12], [169.85, 533.2, FLAT], [171.95, 531.5, FLAT], RIM[0]], [[165.25, 533, 11.1], [167.95, 530.8, FLAT], [170.05, 529.1, FLAT], [173.65, 526.2, 15.2]]]) handrail(s, [a, b, c, d]);
  s.ground([end[0], g, wing, end[1]], meadow).ground([end[1], wing, end[2]], meadow).ground([end[2], wing, [191.5, 547.5, 15.2], end[3]], meadow);
  s.ground([[161, 540, N], [170, 521, N], [173.65, 526.2, 15.2], [170.05, 529.1, FLAT], [167.95, 530.8, FLAT], [165.25, 533, 11.1], [167.15, 535.4, 11.12], [164.6, 538.4, 11.1], [163.5, 536.4, 11.05]], lawn);
  // the terrace of lawn above the yard, and the yard at the level of the seawall
  s.ground([[163.5, 536.4, 11.05], [161, 540, N], [156, 550.5, N], [157.8, 558.6, 9.3], S(-4.7, 12, 11.33), S(-3.5, 9, 11.27)], lawn);
  s.ground([[143, 575.5, N], [150, 562, N], [157.8, 558.6, 3.6], S(-4.7, 12, 3.6), S(-5.2, 15, 3.6), S(-6.8, 18, 3.6), S(-7.5, 21, 3.5), S(-8.3, 24, 3.45), R(3, 6.3, 3.3), R(3, 16.5, 3.3), [166.25, 578.75, 3.65], [161, 577.5, 3.45]], lawn).ground([[156, 550.5, N], [150, 562, N], [157.8, 558.6, 3.6]], lawn);
}
