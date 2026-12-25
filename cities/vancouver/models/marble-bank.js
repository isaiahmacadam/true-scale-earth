// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The bank at 580 Granville Street, on the corner of Dunsmuir, opened in 1958, by McCarter & Nairne: a block of white Vermont marble that floats on
// elliptical columns of black granite over a hall of glass, with a long glass mosaic by B. C. Binning inside. Shops and offices today.
// Measured in the 2016 federal laser scan: outline, underside of the block, roof, parapet, the storey on the roof, the canopy, the storeys.
// In writing (see docs/OLD-BUILDINGS.md): marble, elliptical granite columns, the glass hall, the mosaic's length and about its size, and that it
// hangs opposite the entrance on Granville Street.
// Guessed, because no source we may use shows them: the number of windows on both streets, the frames round the lowest row, the pierced roof
// edge, the fields and colours of the mosaic. Also where the columns stand, the shops, the lane side, everything lit at night.
// The mosaic belongs to its artist and is not part of the open licence, see CREDITS.md. PLAIN puts a plain wall in its place at once.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { flat, plan, wall } from '../../../src/world/gothic.js';
import { glassFront, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { later } from '../../../src/world/later.js';

export const PLAIN = [];                              // 'mosaic'

// u along Granville Street towards the harbour, v towards Granville Street
const AT = [371, -114], { pt, wall: side, rect } = plan(...AT), U0 = -12, U1 = 11.1, V0 = -17.9, V1 = 18.8, FOOT = 23.5, IN = 1.9, UNDER = 33.5, ROOF = 51.1, TOP = 53.1, FLOOR = 29.6, SILL = 30.2;
const marble = { c: '#dad8d0', r: .55, finish: FINISH.slabs }, edge = { c: '#d3d1c9', r: .55 }, plain = { c: '#c4c1b8', r: .9 }, granite = { c: '#191b1d', r: .22 }, black = { c: '#24282a', r: .5 }, metal = { c: '#7d8384', r: .4, m: .45 }, tar = { c: '#77756f', r: 1 }, hole = { c: '#6c6b66', r: 1 }, light = { c: '#a9aaa5', r: 1 };
const clear = { c: '#a9c4c8' }, soffit = { c: '#dcdad2', r: .85, glow: .07 }, warm = { c: '#7d5536', r: .55, glow: .14 }, cream = { c: '#dcd0b8', r: .8, glow: .15 }, carpet = { c: '#6b5f52', r: .95, glow: .05 }, bulb = { c: '#fff1d6', r: .3, glow: 1 }, frosted = { c: '#7f97a6', r: .3, glow: .12 }, dim = { c: '#3b3a34', r: .1, glow: .15 };
const panes = ['#33414a', '#3f505b', '#2a343b', '#51636e', '#9a9c96'].map((c, i) => ({ c, r: i === 4 ? .5 : .12, m: i === 4 ? 0 : .15 })), lit = { c: '#7a6c52', r: .1, glow: .21 }, red = { c: '#b3202c', r: .5, glow: .2 }, white = { c: '#f4f2ec', r: .5, glow: .35 }, blue = { c: '#24497e', r: .5, glow: .2 };
const pane = (F, ...k) => F.far ? panes[Math.floor(rnd(...k) * 3)] : rnd(...k, 5) < .14 ? lit : panes[Math.floor(rnd(...k) * panes.length)], bar = (F, f, x0, z0, x1, z1, d, out, st, o) => F.block(f, x0, z0, x1, z1, d, d + out, st, { back: false, ...o });

const GRAN = side([U1, V1], [U0, V1]), DUNS = side([U0, V1], [U0, V0]), LANE = side([U0, V0], [U1, V0]), PARTY = side([U1, V0], [U1, V1]);
const ROWS = [[39.55, 41.8], [43.65, 45.92], [47.75, 50.1]], LOW = [34.95, 37.6], MID = 38.6, EVEN = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const G = EVEN(1.35, 21.4, 11), D = EVEN(7.05, 35.6, 14), CORNER = 1.9;      // middles of the windows on both streets, and the wide one beside the corner

// one row of windows in a wall: middles, width, sill and head. `halves` has an upright in the middle, `box` a metal frame that stands out
function row(F, f, a, b, z0, z1, list, id) {
  const at = list.map((o) => ({ ...flat(o.m, o.w / 2, o.sill, o.head), box: o.box, cols: o.cols || 1 })); if (F.far) { F.rect(f, a, z0, b, z1, 0, marble); at.forEach((o, i) => F.rect(f, o.m - o.w, o.sill, o.m + o.w, o.spring, .06, pane(F, id, i))); return; }
  wall(F, f, a, b, z0, z1, at.map((o) => [o, 0]), marble);
  at.forEach((o, i) => {
    const x0 = o.m - o.w, x1 = o.m + o.w, lo = o.sill, hi = o.spring, e = -.24, n = o.cols, low = lo + (hi - lo) * .27; for (let k = 0; k < n; k++) F.rect(f, x0 + 2 * o.w * k / n, lo, x0 + 2 * o.w * (k + 1) / n, hi, e, pane(F, id, i, k));
    F.quad(f(x0, lo, 0), f(x0, lo, e), f(x0, hi, e), f(x0, hi, 0), edge).quad(f(x1, lo, e), f(x1, lo, 0), f(x1, hi, 0), f(x1, hi, e), edge).quad(f(x0, lo, 0), f(x1, lo, 0), f(x1, lo, e), f(x0, lo, e), edge).quad(f(x0, hi, e), f(x1, hi, e), f(x1, hi, 0), f(x0, hi, 0), edge);
    F.rect(f, x0, low - .035, x1, low + .035, e + .06, metal); for (let k = 1; k < n; k++) { const x = x0 + 2 * o.w * k / n; bar(F, f, x - .05, lo, x + .05, hi, e, o.box ? .3 : .1, metal); }
    F.fine(() => { for (const [p, q] of [[x0, x0 + .05], [x1 - .05, x1]]) F.rect(f, p, lo, q, hi, e + .055, metal); for (const [p, q] of [[lo, lo + .05], [hi - .05, hi]]) F.rect(f, x0, p, x1, q, e + .055, metal); });
    if (o.box) { const t = .13, out = .18; for (const [p, q, y, w] of [[x0 - t, x0, lo - t, hi + t], [x1, x1 + t, lo - t, hi + t], [x0, x1, lo - t, lo], [x0, x1, hi, hi + t]]) F.block(f, p, y, q, w, 0, out, metal, { back: false }); }
  });
}
// the roof edge: slabs of marble pierced by four rows of small openings, in fields between narrow plain posts
function pierced(F, f, a, b, id) {
  const z0 = ROOF + .15; F.rect(f, a, ROOF, b, z0, 0, marble); if (F.far) return F.rect(f, a, z0, b, TOP, 0, marble); const n = Math.round((b - a) / 3.3), w = (b - a) / n, cols = []; for (let i = 0; i < n; i++) for (let k = 0; k < 7; k++) cols.push(a + i * w + w * (.13 + .74 * k / 6));
  F.grid(f, a, b, z0, TOP, cols, [0, 1, 2, 3].map((k) => [z0 + .2 + k * .42, z0 + .45 + k * .42]), { wall: edge, panes: [light, hole, hole, hole], w: .19, deep: .16, lit: .16, id }); F.fine(() => bar(F, f, a, ROOF - .02, b, ROOF + .06, 0, .035, edge));
}
// an elliptical column of polished black granite, longest along the street
function column(F, u, v, z0, a = .62, b = .42) { const n = F.far ? 6 : 16, p = Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return pt(u + Math.cos(t) * a, v + Math.sin(t) * b); }); p.forEach((q, i) => { const r = p[(i + 1) % n]; F.quad([...q, z0], [...r, z0], [...r, UNDER], [...q, UNDER], granite); }); return p; }

// --- the mosaic: the riches of British Columbia in fields side by side, 13.4 by 3.7 m. Numbers are centimetres from its upper left corner
const inks = Object.fromEntries(Object.entries({ k: '#1b1e20', w: '#e6e3d2', r: '#c4402a', b: '#2458ae', y: '#d6cf36', o: '#d98a2b', g: '#2f6a50', m: '#8a3f4c', s: '#7f8a8c', t: '#c2a45e' }).map(([k, c]) => [k, { c, r: .35, glow: .13 }]));
const FIELDS = [[0, 0, 75, 370, '#8d8a3c'], [75, 0, 158, 168, '#c43f2c'], [158, 0, 215, 168, '#a5a14c'], [215, 0, 552, 102, '#4c7763'], [75, 168, 220, 370, '#3a4347'], [220, 102, 330, 370, '#bb9148'], [330, 102, 558, 262, '#2458ae'], [330, 262, 410, 370, '#202427'], [410, 262, 765, 370, '#7f8062'], [558, 0, 765, 262, '#ccc737'], [765, 0, 870, 178, '#575c58'], [870, 0, 940, 178, '#4c7066'], [765, 178, 942, 370, '#474e54'], [940, 0, 1165, 215, '#d0a478'], [942, 215, 1075, 370, '#1c1f20'], [1075, 215, 1165, 370, '#5e7364'], [1165, 0, 1340, 370, '#33373a']].map((q) => [...q.slice(0, 4), { c: q[4], r: .35, glow: .11 }]);
const BLOCKS = [[82, 8, 151, 160, 't'], [88, 40, 104, 74, 'w'], [112, 24, 126, 58, 'k'], [128, 60, 146, 96, 'w'], [92, 100, 122, 122, 'k'], [336, 108, 402, 256, 's'], [404, 108, 552, 256, 'k'], [342, 116, 366, 146, 'w'], [372, 116, 396, 146, 'w'], [342, 152, 364, 180, 'w'], [372, 152, 396, 178, 'o'], [342, 186, 366, 212, 'o'], [374, 188, 396, 216, 'w'], [420, 152, 452, 176, 'r'], [458, 158, 492, 186, 'w'], [424, 186, 452, 206, 'o'], [500, 180, 536, 206, 'w'], [470, 206, 494, 224, 'm'], [540, 318, 566, 366, 'w'], [568, 318, 592, 366, 'k'], [594, 318, 616, 366, 'm'], [954, 228, 1066, 362, 't'], [980, 286, 996, 340, 'w'], [1000, 286, 1016, 340, 'w'], [1020, 286, 1036, 340, 'w'], [1040, 286, 1056, 340, 'w'], [1086, 238, 1118, 262, 'o'], [1124, 224, 1156, 244, 't'], [1086, 296, 1156, 306, 't'], [1092, 308, 1100, 336, 't'], [1108, 308, 1116, 336, 't'], [1124, 308, 1132, 336, 't'], [1140, 308, 1148, 336, 't'], [1195, 38, 1222, 90, 'w'], [1264, 38, 1290, 90, 'w'], [1195, 112, 1222, 156, 'w'], [1264, 112, 1290, 156, 'w'], [1232, 20, 1260, 275, 'b'], [1195, 160, 1230, 184, 'r'], [1264, 212, 1316, 236, 'r'], [1264, 244, 1316, 276, 'r'], [1178, 294, 1210, 366, 'b'], [1228, 342, 1330, 366, 'r'], [905, 222, 938, 250, 'b'], [842, 252, 888, 272, 'b'], [1000, 40, 1016, 130, 'w'], [1036, 30, 1070, 140, 'w'], [90, 268, 160, 366, 'b'], [320, 38, 372, 48, 'y'], [340, 54, 392, 64, 'k'], [320, 70, 380, 80, 'y'], [346, 86, 390, 96, 'k'], [240, 170, 262, 200, 'k'], [270, 150, 294, 290, 'w'], [276, 160, 288, 280, 'k'], [300, 200, 320, 330, 'w']];
const DISCS = [[38, 42, 12, 'k'], [38, 110, 19, 'k'], [38, 110, 9, 'w'], [418, 26, 23, 'k'], [418, 26, 14, 'g'], [484, 30, 22, 'k'], [484, 30, 12, 'g'], [418, 74, 16, 's'], [518, 66, 20, 'y'], [682, 142, 46, 'w'], [682, 142, 40, 'y'], [706, 130, 18, 'o'], [864, 42, 22, 'o'], [864, 42, 9, 'k'], [966, 50, 18, 'w'], [1040, 20, 18, 'k'], [1138, 24, 18, 'r'], [1118, 86, 28, 'y'], [1118, 86, 5, 'k'], [1084, 130, 12, 'y'], [1010, 162, 20, 'r'], [1010, 162, 10, 'o'], [1140, 152, 12, 'r'], [1080, 192, 13, 'y'], [1138, 188, 12, 'r'], [976, 190, 9, 'r'], [446, 304, 30, 'g'], [508, 300, 30, 'g'], [652, 302, 32, 'g'], [436, 296, 8, 'r'], [456, 310, 8, 'r'], [444, 324, 7, 'r'], [500, 292, 7, 'm'], [516, 308, 7, 'm'], [642, 296, 8, 'y'], [660, 306, 8, 'y'], [650, 322, 8, 'y'], [562, 288, 20, 'r'], [596, 288, 17, 'o'], [728, 330, 34, 'r'], [716, 324, 10, 'y'], [742, 336, 10, 'o'], [372, 310, 36, 't'], [176, 212, 12, 'r'], [246, 330, 13, 'r'], [310, 340, 14, 'r'], [246, 152, 9, 'k']];
const SHAPES = [[[232, 100], [248, 10], [264, 100], 'k'], [[262, 100], [278, 20], [294, 100], 'g'], [[214, 100], [226, 30], [238, 100], 'k'], [[784, 92], [820, 60], [858, 92], [820, 108], 'o'], [[814, 40], [826, 40], [830, 162], [812, 162], 'o'], [[776, 134], [792, 112], [808, 134], 'k'], [[830, 136], [848, 116], [868, 136], 'k'], [[568, 60], [590, 20], [612, 140], [580, 150], 'k'], [[640, 180], [730, 180], [700, 246], [672, 246], 'k'], [[962, 140], [976, 60], [992, 140], 'k'], [[1070, 150], [1086, 60], [1106, 150], 'k'], [[850, 280], [890, 280], [878, 362], [858, 330], 'r'], [[892, 276], [936, 290], [920, 330], [900, 360], 'k'], [[868, 186], [936, 186], [900, 218], 'r'], [[1084, 292], [1120, 270], [1158, 292], 't'], [[1080, 240], [1102, 222], [1124, 240], 'g'], [[770, 360], [800, 330], [842, 366], 'b']];
const LINES = [[8, 170, 30, 368], [68, 170, 46, 368], [8, 170, 68, 170], [16, 230, 60, 230], [22, 290, 54, 290], [16, 230, 54, 290], [60, 230, 22, 290], [408, 128, 548, 128], [408, 236, 548, 236], [430, 112, 408, 180], [526, 112, 548, 180], [430, 252, 408, 180], [526, 252, 548, 180], [772, 190, 866, 184], [790, 190, 778, 366], [790, 366, 806, 196], [778, 240, 806, 270], [776, 300, 804, 330], [966, 34, 1118, 58], [960, 66, 996, 176], [1026, 146, 1118, 112], [1040, 36, 1010, 142], [990, 190, 1080, 204], [1084, 142, 1138, 176], [1180, 106, 1310, 52], [1180, 116, 1310, 62], [1180, 280, 1330, 280], [1180, 290, 1330, 290], [1214, 10, 1214, 366], [1224, 10, 1224, 366], [1300, 10, 1300, 200], [644, 196, 726, 196], [650, 212, 720, 212], [876, 10, 930, 90], [930, 10, 876, 90], [876, 90, 930, 172], [930, 90, 876, 172]];
export function mosaic(F, f, top) {
  const z = (y) => top - y / 100, x = (v) => v / 100, fan = (cx, cy, r, st, d, n = 10) => { for (let i = 0; i < n; i++) { const p = (k) => f(x(cx + Math.cos(k / n * 2 * Math.PI) * r), z(cy) + Math.sin(k / n * 2 * Math.PI) * r / 100, d); F.tri(f(x(cx), z(cy), d), p(i), p(i + 1), st); } };
  for (const [a, b, c, e, st] of FIELDS) F.rect(f, x(a), z(e), x(c), z(b), 0, st); for (const [a, b, c, e, i] of BLOCKS) F.rect(f, x(a), z(e), x(c), z(b), .055, inks[i]);
  F.fine(() => {
    DISCS.forEach(([a, b, r, i], k) => fan(a, b, r, inks[i], .11 + (k && Math.hypot(DISCS[k - 1][0] - a, DISCS[k - 1][1] - b) < DISCS[k - 1][2] ? .055 : 0))); for (const q of SHAPES) { const p = q.slice(0, -1); for (let i = 1; i < p.length - 1; i++) F.tri(...[p[0], p[i + 1], p[i]].map(([a, b]) => f(x(a), z(b), .11)), inks[q.at(-1)]); }
    for (const [a, b, c, e] of LINES) { const l = Math.hypot(c - a, e - b), n = [(b - e) / l * 1.4, (c - a) / l * 1.4]; F.quad(...[[a + n[0], b + n[1]], [c + n[0], e + n[1]], [c - n[0], e - n[1]], [a - n[0], b - n[1]]].map(([p, q]) => f(x(p), z(q), .22)), inks.k); }
  });
}

// what lies under the block: columns, shops below the canopy, the hall of glass above it
function below(F, s) {
  const land = (x, y) => s.height([x, y]), high = (f, a, b) => Math.max(...[a, (a + b) / 2, b].map((u) => land(...f(u, 0, -IN + .3).slice(0, 2)))) + .02, u0 = U0 + IN, v1 = V1 - IN, gx = GRAN.l - IN, wx = 30.6, end = DUNS.l - .5, CEIL = 29.5;
  for (const u of [-10.9, -4.8, 1.3, 7.4]) column(F, u, V1 - 1, FOOT); for (const v of [10.9, 4, -2.9, -9.8, -16.4]) column(F, U0 + 1, v, FOOT, .42, .62);
  F.flat([[U0, V0], [U1, V0], [U1, V1], [U0, V1]].map((q) => pt(...q, UNDER)), soffit, false); bar(F, GRAN, 0, FOOT, .5, UNDER, -IN, IN, marble, { top: false }); bar(F, DUNS, end, FOOT, DUNS.l, UNDER, -IN, IN, marble, { top: false });
  for (const [f, a, b] of [[GRAN, .5, gx], [DUNS, IN, end]]) F.block(f, a, CEIL - .02, b + (f === GRAN ? .06 : 0), SILL, -IN, -IN + .06, black, { ends: false, back: false });
  // the canopy: a flat roof round the corner, and a lighter one of glass up Dunsmuir Street
  { const o = [[U1, v1], [U1, V1 + 2.6], [U0 - 2.8, V1 + 2.6], [U0 - 2.8, 0], [u0, 0], [u0, v1]].map((q) => pt(...q)), z0 = 29.62, z1 = 29.95; F.flat(o.map((q) => [...q, z1]), tar).flat(o.map((q) => [...q, z0]), black, false); for (let i = 0; i < 4; i++) { const f = side([[U1, v1], [U1, V1 + 2.6], [U0 - 2.8, V1 + 2.6], [U0 - 2.8, 0]][i], [[U1, V1 + 2.6], [U0 - 2.8, V1 + 2.6], [U0 - 2.8, 0], [u0, 0]][i]); F.rect(f, 0, z0, f.l, z1, 0, metal); } }
  if (F.far) { F.rect(GRAN, .5, FOOT, gx, CEIL, -IN, dim).rect(DUNS, IN, FOOT, wx, CEIL, -IN, dim).rect(DUNS, wx, FOOT, end, CEIL, -IN, granite).rect(GRAN, .5, SILL, gx, UNDER, -IN, dim).rect(DUNS, IN, SILL, end, UNDER, -IN, dim); return; }
  { const f = DUNS, a = V1 + .15, b = end; F.block(f, a, 29.78, b, 29.84, -IN + .06, 1.7, metal, { back: false }); F.fine(() => { for (let u = a + .6; u < b; u += 3.4) F.s.rod(f(u, 29.84, 1.6), f(u, 32, -IN + .1), .02, metal, 4, true); }); }
  // a dark band stands on the canopy round the corner
  { const z0 = 30.35, z1 = 31.35; F.block(GRAN, 15.6, z0, GRAN.l + .3, z1, .1, .4, black, { back: true }).block(DUNS, 0, z0, 10.4, z1, .1, .4, black, { back: true }); const t = 'POINTS & PRESCRIPTIONS'; for (const [f, x] of [[GRAN, 16], [DUNS, .8]]) letters(F, f, t, x, z0 + .33, .36, .43, white, 1.2); }
  // shops
  const one = F.part !== 'fine', R = (f, a, b, id, kind, doors = [], deep = 3.2) => { const z = high(f, a, b); F.rect(f, a, FOOT, b, z, -IN, granite); if (one) room(F, s, f, a, b, z, CEIL, { kind, deep, id, d: -IN, doors, land, bar: black }); }, post = (f, u) => bar(F, f, u - .1, FOOT, u + .1, CEIL, -IN, .1, black);
  R(GRAN, .6, 7.5, 811, 'shop', [4.4]); R(GRAN, 7.7, 12.1, 812, 'lobby', [8.8]); R(GRAN, 12.3, gx - .3, 813, 'shop', [15.4]); F.rect(GRAN, gx - .3, FOOT, gx - .1, CEIL, -IN, black); R(DUNS, 6.4, 14.6, 814, 'shop'); for (const u of [.55, 7.6, 12.2, gx]) post(GRAN, u); for (const u of [IN + .05, 6.3, 14.7, wx]) post(DUNS, u);
  { const f = DUNS, z = high(f, IN, 6.2); F.rect(f, IN, FOOT, 6.2, z, -IN, granite); if (one) glassFront(F, s, f, IN + .1, 6.2, z, CEIL, { d: -IN, bar: black, land }); F.rect(f, IN, z, 6.3, CEIL, -IN - .24, cream); for (const [x, st] of [[2.5, red], [4.4, blue]]) { F.rect(f, x, z + .7, x + 1.4, z + 2.3, -IN - .18, st); F.fine(() => { F.rect(f, x + .57, z + 1.1, x + .83, z + 1.9, -IN - .12, white).rect(f, x + .3, z + 1.37, x + .57, z + 1.63, -IN - .12, white).rect(f, x + .83, z + 1.37, x + 1.1, z + 1.63, -IN - .12, white); }); } }
  { const f = DUNS, n = 9, w = (wx - 14.8) / n; for (let i = 0; i < n; i++) { const a = 14.8 + i * w, z = high(f, a, a + w) + .45; F.rect(f, a, FOOT, a + w, z, -IN, granite).rect(f, a, z, a + w, CEIL, -IN, [cream, dim, frosted, dim, panes[1]][i % 5]); bar(F, f, a - .04, z, a + .04, CEIL, -IN, .08, black); bar(F, f, a, z - .05, a + w, z, -IN, .08, black); } F.rect(f, wx, FOOT, end, CEIL, -IN, granite); bar(F, f, 32, FOOT, 33.1, 29.3, -IN, .07, metal); }
  bar(F, GRAN, 15.7, 28.72, 20.7, 29.42, -IN, .22, red); { const t = 'POINTS & PRESCRIPTIONS', h = .27; letters(F, GRAN, t, 18.2 - textWidth(t, h) / 2, 28.93, h, -IN + .26, white, 1.3); } bar(F, GRAN, 2, 28.8, 6.2, 29.4, -IN, .2, blue); { const t = 'LENS CAP', h = .32; letters(F, GRAN, t, 4.1 - textWidth(t, h) / 2, 28.94, h, -IN + .24, white, 1.2); } letters(F, GRAN, '580', 9.9 - textWidth('580', .4) / 2, 30.42 - .5, .22, -IN + .1, white, 1.2);
  // the hall above: clear glass, a ceiling with lamps, a core of walnut, the mosaic on the far wall
  if (one) for (const [f, a, b] of [[GRAN, .5, gx], [DUNS, IN, end]]) { s.panel(f(a, SILL, -IN), f(b, SILL, -IN), f(b, UNDER, -IN), f(a, UNDER, -IN), clear, s.glass); s.glass.parts.at(-1).userData.street = true; }
  for (const [f, a, b, n] of [[GRAN, .5, gx, 10], [DUNS, IN, end, 17]]) { for (let k = 0; k <= n; k++) { const u = a + (b - a) * k / n; bar(F, f, u - .05, SILL, u + .05, UNDER, -IN - .06, .14, black); } bar(F, f, a, UNDER - .1, b, UNDER, -IN - .06, .14, black); }
  F.flat(rect(u0, V0 + .5, U1 - .4, v1).map((q) => [...q, FLOOR]), carpet); { const f = side([U1 - .4, V0 + .5], [u0, V0 + .5]), g = side([U1 - .4, v1], [U1 - .4, V0 + .5]); F.rect(f, 0, FLOOR, f.l, UNDER, 0, cream).rect(g, 0, FLOOR, g.l, UNDER, 0, cream); F.prism(rect(3.5, -7, U1 - .4, 5), FLOOR, UNDER, warm); }
  if (!PLAIN.includes('mosaic')) mosaic(F, side([3.8, V0 + .6], [-9.6, V0 + .6]), 33.35);      // B. C. Binning, 1958, Venetian glass
  const glow = []; for (let u = -8; u < 3; u += 3.6) for (let v = -13; v < 16; v += 4.8) { const q = rect(u - .6, v - .3, u + .6, v + .3).map((p) => [...p, UNDER - .07]); F.flat(q, bulb, false); glow.push([...pt(u, v), UNDER - .2]); } for (let u = -9; u < 11; u += 4) glow.push([...pt(u, V1 + 1), 29.5]); for (let v = 2; v < 18; v += 4) glow.push([...pt(U0 - 1, v), 29.5]); if (one) s.sparks(glow, { c: '#ffe9c8', size: .6, power: .5 });
}

function draw(F, s) {
  const one = (m, w = 1.16) => ({ m, w }), rows = (list, f, id) => { let z = MID; ROWS.forEach(([sill, head], k) => { const to = k < 2 ? (head + ROWS[k + 1][0]) / 2 : ROOF; row(F, f, 0, f.l, z, to, list.map((o) => ({ ...o, sill, head })), id + k); z = to; }); };
  below(F, s); rows(G.map((m) => one(m)), GRAN, 1); rows([{ m: CORNER, w: 2.05, cols: 2 }, ...D.map((m) => one(m, 1.26))], DUNS, 11);
  row(F, GRAN, 0, GRAN.l, UNDER, MID, G.map((m) => ({ m, w: 1.44, sill: LOW[0], head: LOW[1], box: true })), 21); row(F, DUNS, 0, DUNS.l, UNDER, MID, [{ m: CORNER, w: 2.05, cols: 2, sill: LOW[0], head: LOW[1], box: true }, { m: (D[0] + D[13]) / 2, w: D[13] - D[0] + 1.5, cols: 14, sill: LOW[0], head: LOW[1], box: true }], 31);
  // the lane side and the wall towards the neighbour
  { const f = LANE, l = EVEN(2.4, 20.7, 8); F.rect(f, 0, FOOT, f.l, 28.1, 0, plain).rect(f, 0, 28.1, 2.4, 29.4, 0, plain).rect(f, 2.4, 28.1, 15.8, 29.4, 0, frosted).rect(f, 15.8, 28.1, f.l, 29.4, 0, plain).rect(f, 0, 29.4, f.l, UNDER, 0, plain); let z = UNDER; [LOW, ...ROWS].forEach(([sill, head], k, a) => { const to = k < 3 ? (head + a[k + 1][0]) / 2 : ROOF; row(F, f, 0, f.l, z, to, l.map((m) => ({ m, w: 1.16, sill, head })), 41 + k); z = to; }); F.rect(f, 0, ROOF, f.l, TOP, 0, marble); if (!F.far) { const g = (u) => s.height(f(u, 0, 1).slice(0, 2)); bar(F, f, 15.2, FOOT, 19.6, g(17.4) + 2.9, 0, .06, metal); bar(F, f, 21, FOOT, 22, g(21.5) + 2.15, 0, .06, black); for (let u = 2.4; u < 16; u += 2.233) bar(F, f, u - .04, 28.1, u + .04, 29.4, 0, .06, metal); } }
  F.rect(PARTY, 0, FOOT, PARTY.l, TOP, 0, plain);
  pierced(F, GRAN, 0, GRAN.l, 51); pierced(F, DUNS, 0, DUNS.l, 52);
  // roof, the inner side of its edge, the storey set back on it and the box for the lifts
  const o = [[U0, V0], [U1, V0], [U1, V1], [U0, V1]]; F.flat(o.map((q) => pt(...q, ROOF)), tar); o.forEach((p, i) => { const q = o[(i + 1) % 4], f = side(p, q), g = side(q, p); F.rect(g, 0, ROOF, g.l, TOP, .3, edge).quad(f(0, TOP, 0), f(f.l, TOP, 0), f(f.l, TOP, -.3), f(0, TOP, -.3), edge); });
  F.prism(rect(-6, -12, 10, 12), ROOF, 55.5, plain, tar).prism(rect(5, -5, 9, -3), 55.5, 59, plain, tar).prism(rect(-4, -16, 6, -12), ROOF, 54, light, tar); for (const f of [side([10, 12], [-6, 12]), side([-6, 12], [-6, -12])]) { const n = Math.round(f.l / 2); for (let i = 0; i < n; i++) { const a = (i + .5) * f.l / n; F.rect(f, a - .7, 52.4, a + .7, 54.4, .06, pane(F, 61, i)); } }
}

export const at = { x: AT[0], y: AT[1], radius: 28 };
export function build(s) {
  s.solid([[U0 + IN, V0], [U1, V0], [U1, V1], [U1 - .5, V1], [U1 - .5, V1 - IN], [U0 + IN, V1 - IN]].map((q) => pt(...q)), ROOF); for (const u of [-10.9, -4.8, 1.3, 7.4]) s.solid(rect(u - .55, V1 - 1.35, u + .55, V1 - .65), UNDER); for (const v of [10.9, 4, -2.9, -9.8, -16.4]) s.solid(rect(U0 + .65, v - .55, U0 + 1.35, v + .55), UNDER);
  for (const [u, v] of [[6, V1 + 1], [-2, V1 + 1], [-10, V1 + 1], [U0 - 1, 9]]) s.lamp(...pt(u, v), 29.5, 3, { reach: 7, power: .5, glow: false });
  return later(s, [{ at: [...AT, 40], r: 24, far(k) { const F = new Front(k, 'main'); F.far = true; draw(F, k); F.done(); }, near(k) { const F = new Front(k, 'main'); draw(F, k); F.done(); }, fine(k) { const F = new Front(k, 'fine'); draw(F, k); F.done(); } }]);
}
