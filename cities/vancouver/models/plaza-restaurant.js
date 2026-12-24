// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The restaurant building on Jack Poole Plaza: a planted roof that rises out of the bank, a path along its high edge, glass
// under it on three sides, a room behind the glass, a glass lift and yellow sunshades. No name on it.
// Levels and outline: federal LiDAR 2016 and OpenStreetMap. Roof edge, sunshades and lift: photos of 2010 to 2025. Guesses: the
// room itself (bar, benches, lamps), because no photo of it may be used, and the kind of tables and chairs.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { R } from './convention-centre-bank.js';
import { black, cactus, edge, lampglow, meadow, pale, smooth, steel, wall, words, wordsWidth } from './convention-centre-finishes.js';
import { Q, WEST } from './convention-centre-plaza.js';
import { shift } from './convention-centre-harbour.js';

const dark = { c: '#33383b', r: .5, m: .4, finish: FINISH.ribs }, bars = { c: '#2a2e30', r: .5, m: .4 }, timber = { c: '#a3683a', r: .7, glow: .16, finish: FINISH.slats }, glass = { c: '#8fa9a6', r: .05, finish: FINISH.hall, glow: .1 };
const floor = { c: '#5d4a3a', r: .6, glow: .14, finish: FINISH.slabs }, boards = { c: '#7b4d2a', r: .7, glow: .55, finish: FINISH.blocks }, plaster = { c: '#3c4143', r: .9, glow: .3 }, counter = { c: '#2e2a27', r: .4, glow: .12 }, top = { c: '#b8a68c', r: .35, glow: .25 }, shelf = { c: '#ffc877', r: .5, glow: .85 };
const bottle = ['#4f6b3a', '#8a4b1f', '#c9b27a', '#35505a'].map((c) => ({ c, r: .2, glow: .5 })), booth = { c: '#6d3f2a', r: .8, glow: .18 }, table = { c: '#3a3431', r: .5, glow: .08 }, frame = { c: '#26282a', r: .6, m: .3 }, weave = { c: '#4a443d', r: .85 }, cloth = { c: '#e0a92c', r: .85 }, cloth2 = { c: '#c9962a', r: .85 };

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), at = (p, z) => [p[0], p[1], z], far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// the high edge of the roof, from the corner at the stairs past the plaza to its low end, and the ground in front of it
const T = [[209.5, 529, 22.6], [217.5, 526, 23.2], [219.7, 532.5, 22.95], [228, 559, 21.9], [235.5, 587, 18.5]], GROUND = [15.7, 15.85, 16.05, 16, 15.2], LIP = 1.5, BACK = 1.6;
const M = [[203, 553, 20.4], [206.5, 567.5, 19.7], [221, 582, 17.6]], L = [[190.4, 555.6, 15.1], [203.5, 570, 13.95], [219.5, 584.4, 14.7]], FOOT = [[237.6, 600.7, 15.1], [240, 600.1, 15.1]];
// The west end: the roof stays high there and ends above an upright wall; W runs along its edge from the bank to the corner at the stairs
const W = [[191.5, 547.5, 17], [194.2, 545, 20.2], T[0]], CREST = [196.6, 549.6, 20.3];

export function restaurant(s) { roof(s); front(s); room(s); terrace(s); way(s); name(s); }

function roof(s) {
  const [t1, t2, t3, t4, t5] = T, [m1, m2, m3] = M, [l1, l2, l3] = L, g = [R(6.5, -1, 11.92), R(25.5, -1, 12.92), R(41.7, -1, 13.7), R(74, -1, 15.05)], w = [t3, t4, t5].map((p) => [p[0] - 2.6, p[1] + .65, p[2]]), [foot, f1] = FOOT;
  s.ground([t1, w[0], w[1], m2, m1, CREST, W[1]], meadow).ground([CREST, m1, l1], meadow).ground([W[1], CREST, l1, W[0]], meadow).ground([m2, w[1], w[2], m3], meadow).ground([t1, t2, t3, w[0]], smooth).run([[w[0], t3], [w[1], t4], [w[2], t5]], smooth);      // the roof, and the path on its high edge
  s.steps(foot, f1, w[2], t5, smooth); s.ground([l1, m1, m2], meadow).ground([l1, m2, l2], meadow).ground([l1, l2, g[1], g[0]], meadow).ground([l2, l3, g[2], g[1]], meadow).ground([l3, m3, w[2], foot, g[2]], meadow).ground([g[2], foot, g[3]], meadow);
  // the side of those stairs towards the plaza is a wall down to the paving
  s.panel(at(f1, 14.4), at(t5, 14.4), at(t5, t5[2]), at(f1, f1[2] + .05), wall); s.solid([f1, t5], 17, false); s.coping([f1, t5].map((p) => [p[0], p[1], p[2] + .02]), .12, .3, edge, { solid: false, sink: .25 });
  s.railing([t1, t2, t3, t4, t5, [f1[0], f1[1], f1[2]]], 1.05, steel, 2); s.solid([t2, t3, t4, t5], 21, false);
  s.railing([W[0], W[1], t1], 1.05, steel, 2);      // the planted roof above the stairs
  s.railing([l2, m2, m3, l3], 1.05, steel, 2);      // the roof above the window to the harbour
}

// dark ribbed edge, wood ceiling below it, glass set back. The low end is closed by a wall between the glass and the bank.
const INNER = shift(T, BACK);
function front(s) {
  T.slice(1).forEach((b, i) => { const a = T[i], A = INNER[i], B = INNER[i + 1], za = a[2] - LIP, zb = b[2] - LIP; s.panel(at(a, za), at(b, zb), b, a, dark); s.face([at(a, za), at(b, zb), at(B, zb), at(A, za)], timber, false); s.curtain(at(A, GROUND[i]), at(B, GROUND[i + 1]), at(A, za), at(B, zb), { bay: 1.9, row: 2.4, glass, frame: bars }); s.solid([A, B], 22, false); });
  // a dark plinth below the glass, up to the floor inside, and the paving between it and the plaza
  const base = INNER.map((p, i) => at(p, [16.24, 16.24, 16.24, 16.04, 15.24][i])), o = shift(T, BACK - .05); for (let i = 0; i < 4; i++) s.panel(at(o[i], 14.9), at(o[i + 1], 14.9), at(o[i + 1], base[i + 1][2]), at(o[i], base[i][2]), dark);
  const foot_ = (x, y) => { let best = [1e9]; for (let i = 1; i < 4; i++) { const a = INNER[i], b = INNER[i + 1], t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / far(a, b) ** 2)), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = far(p, [x, y]); if (d < best[0]) best = [d, p]; } return best[1]; };
  s.run(WEST.map(([v, u, z]) => { const p = Q(u, v, z); return [[...foot_(p[0], p[1]), z], p]; }), smooth);
  const end = T.at(-1), e = INNER.at(-1), p = [end[0] - 4, end[1] + 1.05]; s.panel(at(end, 14.6), at(p, 14.6), at(p, end[2]), end, wall); s.solid([end, e], 18, false);      // the wall at the low end
  // the west end above the stairs: glass between dark posts below the ribbed edge of the roof, and a concrete wall where the bank begins
  const [c, d, a] = W, l1 = L[0], u = shift([a, d], .35), [a2, d2] = u, foot = 15.3; s.panel(at(d, d[2] - 1.1), at(a, a[2] - 1.5), a, d, dark); s.face([at(a, a[2] - 1.5), at(d, d[2] - 1.1), at(d2, d[2] - 1.1), at(a2, a[2] - 1.5)], timber, false);
  s.curtain(at(d2, foot), at(a2, foot), at(d2, d[2] - 1.1), at(a2, a[2] - 1.5), { bay: 1.9, row: 2.4, glass, frame: bars }); s.solid([a, d, c, l1], 21, false);
  s.panel(at(c, 15), at(d, 15), d, c, wall).panel(at(l1, 14.9), at(c, 15), c, l1, wall).panel(at(d, 15), at(d2, 15), at(d2, d[2] - .2), d, wall).panel(at(a, 15), at(INNER[0], 15), at(INNER[0], a[2] - LIP), at(a, a[2] - LIP), wall);
  // window band in the bank, facing the harbour
  s.curtain(L[1], L[2], M[1], M[2], { bay: 2.2, row: 2.6, glass, frame: bars }); s.solid([L[1], L[2]], 18, false);
  for (const [a, b] of [[L[1], M[1]], [L[2], M[2]]]) s.rod(a, b, .14, bars, 4);
}

// What one sees through the glass: a core with kitchen and bar, benches along it, tables, and lamps hung low over them.
function room(s) {
  const depth = [6.6, 6.6, 7.2, 7.2, 2.6], c = shift(T, depth), core = [...c.slice(1).map((p, i) => [p[0], p[1], T[i + 1][2] - LIP]), [217.5, 577.2, 17.1], [209, 562, 19.1], [206.8, 551, 19.6], [210.5, 536.5, 20.9]], n = core.length;
  s.face([at(L[0], 15.05), at(W[0], 15.05), at(W[1], 15.3), at(T[0], 15.6), at(INNER[0], 15.6), at(INNER[1], 16.2), at(INNER[2], 16.2), at(INNER[3], 16), at(INNER[4], 15.2), at(L[2], 14.7), at(L[1], 14)], floor);
  core.forEach((p, i) => { const q = core[(i + 1) % n], front_ = i > 0 && i < 3; s.panel(at(p, 14), at(q, 14), at(q, q[2]), at(p, p[2]), front_ ? boards : plaster); });
  // ceilings between the glass and the core
  for (let i = 1; i < 4; i++) s.face([at(INNER[i], T[i][2] - LIP), at(INNER[i + 1], T[i + 1][2] - LIP), core[i], core[i - 1]], timber, false);
  s.face([at(INNER[0], T[0][2] - LIP), at(INNER[1], T[1][2] - LIP), core[0], core[6]], timber, false); const low = (p, d = .4) => [p[0], p[1], p[2] - d], under = (...l) => s.face(l, timber, false); under(at(INNER[0], T[0][2] - LIP), core[6], core[5], low(M[0]), low(W[1], 1.1)); under(low(W[1], 1.1), low(M[0]), low(CREST, .6)); under(low(CREST, .6), low(M[0]), low(L[0])); under(low(W[1], 1.1), low(CREST, .6), low(L[0]), low(W[0]));
  under(low(L[0]), low(M[0]), low(M[1])); under(low(L[0]), low(M[1]), low(L[1])); under(low(M[0]), core[5], core[4], low(M[1])); under(low(M[1]), core[4], core[3], low(M[2])); s.face([at(INNER[4], T[4][2] - LIP), core[3], core[2]], timber, false).face([at(INNER[4], T[4][2] - LIP), at(M[2], 17.5), core[3]], timber, false).panel(at(L[2], 14.5), at(INNER[4], 14.5), at(INNER[4], T[4][2]), at(M[2], 17.6), plaster);
  // the bar along the long wall, with lit shelves behind it, then benches with tables
  const a = core[1], b = core[2], len = far(a, b), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], v = [u[1], -u[0]], rot = Math.atan2(u[1], u[0]), P = (d, o, z) => [a[0] + u[0] * d + v[0] * o, a[1] + u[1] * d + v[1] * o, z], box = (d, o, z, l, w, h, k) => s.box(...P(d, o, z), l, w, h, k, rot), lamps = [];
  box(8.5, 2, 16.1, 11, .7, 1.02, counter); box(8.5, 1.95, 17.12, 11.2, .85, .05, top); for (const z of [17.3, 17.85, 18.4]) { box(8.5, .16, z - .06, 9.6, .3, .04, counter); for (let k = 0; k < 40; k++) box(3.9 + k * .235, .17, z - .02, .07, .07, .2 + (k * 7 % 5) * .03, bottle[(k * 5 + z * 10 | 0) % 4]); } box(8.5, .05, 17.1, 9.8, .05, 1.65, shelf); for (let k = 0; k < 7; k++) { const p = P(3.9 + k * 1.55, 2.75, 16.1); s.rod(p, [p[0], p[1], 16.82], .03, frame, 4); s.rod([p[0], p[1], 16.8], [p[0], p[1], 16.86], .19, booth, 8); }
  const set = (p, z) => { s.box(p[0], p[1], z + .7, .75, .75, .05, table, rot); s.rod([p[0], p[1], z], [p[0], p[1], z + .7], .04, frame, 4); for (const e of [-.65, .65]) s.box(p[0] + u[0] * e, p[1] + u[1] * e, z + .42, .42, .42, .06, booth, rot).box(p[0] + u[0] * (e + Math.sign(e) * .2), p[1] + u[1] * (e + Math.sign(e) * .2), z + .45, .05, .42, .45, booth, rot); };
  for (let k = 0; k < 5; k++) set(P(17 + k * 2.1, 1.2, 0), 16.1); box(21.2, .35, 16.1, 10.6, .55, .45, booth); box(21.2, .1, 16.5, 10.6, .12, .6, booth);
  for (let k = 0; k < 12; k++) set(P(1.4 + k * 2.2, 4.3, 0), 16.1); for (let k = 0; k < 13; k++) { const p = P(1.4 + k * 2.2, k % 2 ? 4.3 : 2.1, 18.5); s.rod(p, [p[0], p[1], 20.2], .012, frame, 3); s.kit.ball(.17, lampglow, p[0], p[2], -p[1], 8); lamps.push(p); }
  const c0 = core[2], c1 = core[3]; for (let k = 0; k < 3; k++) { const p = mix(c0, INNER[4], .22 + k * .26), q = [p[0] + 1.6 - k * .3, p[1] - 1.2]; set(q, 15.7 - k * .2); } for (let k = 0; k < 4; k++) { const p = mix(mix(L[1], L[2], .2 + k * .2), mix(core[4], core[3], .2 + k * .2), .35); set(p, 14.35); lamps.push([p[0], p[1], 16.6]); s.kit.ball(.17, lampglow, p[0], 16.6, -p[1], 8); }
  s.sparks(lamps, { c: '#ffcf8f', size: 1.1, power: .8 }); for (let k = 0; k < 5; k++) { const p = mix(INNER[2], INNER[3], (k + .5) / 5); s.lamp(p[0] + 1.6, p[1] - .4, 18.6, 2.6, { reach: 9, power: .55, glow: false }); }
}

// Its name, our own joke, on the edge of the roof towards the street and once more along the plaza. The door below it, a line on the
// glass, and cacti in pots, because the line asks for them. Where the door is, is a guess.
function name(s) {
  const ink = { c: '#f4f4f2', r: .5, glow: .55 }, board = { c: '#101011', r: .5 }, leaf = { c: '#4d7044', r: .85 }, bloom = { c: '#d9577f', r: .8, glow: .06 }, pot = { c: '#c9c4b8', r: .8, finish: FINISH.concrete }, soil = { c: '#3b322a', r: 1 };
  for (const [i, h, u0] of [[0, .62, .7], [2, .5, 6]]) { const a = T[i], b = T[i + 1], L = far(a, b), rise = (b[2] - a[2]) / L, w = wordsWidth('CACTUS CLIQUE', h) + h * 1.75, z = a[2] - LIP / 2 - h / 2 - .03, p = (u, y, o) => [a[0] + (b[0] - a[0]) * u / L + (b[1] - a[1]) / L * o, a[1] + (b[1] - a[1]) * u / L - (b[0] - a[0]) / L * o, y + rise * u], m = h * .42, u1 = u0 + w;
    s.panel(p(u0 - m, z - m, .03), p(u1 + m, z - m, .03), p(u1 + m, z + h + m, .03), p(u0 - m, z + h + m, .03), board); cactus(s, a, b, u0, z - h * .1, h * 1.2, ink, { rise, out: .045 }); words(s, 'CACTUS CLIQUE', a, b, u0 + h * 1.55, z, h, ink, { rise, out: .045, bold: .125 }); }
  const [A, B] = INNER, L = far(A, B), on = (u, o, z) => [A[0] + (B[0] - A[0]) * u / L + (B[1] - A[1]) / L * o, A[1] + (B[1] - A[1]) * u / L - (B[0] - A[0]) / L * o, z], g = (u) => 15.6 + .6 * u / L, D = L * .5;
  for (const u of [D - 1, D, D + 1]) s.rod(on(u, .08, g(u)), on(u, .08, g(u) + 2.35), .05, black, 4); s.rod(on(D - 1.05, .08, g(D) + 2.35), on(D + 1.05, .08, g(D) + 2.35), .05, black, 4); for (const u of [D - .12, D + .12]) s.rod(on(u, .16, g(D) + .8), on(u, .16, g(D) + 1.6), .022, steel, 6);
  // the line runs across the whole window at the front, above the door and the plants, and once more along the plaza past the bar
  const line = 'BRING A CACTUS TO THE CLUB', high = (L - .8) / wordsWidth(line, 1); words(s, line, A, B, .4, g(D) + 2.62, high, ink, { out: .07, bold: .13 }); words(s, line, INNER[2], INNER[3], 9, 18.05, .36, ink, { out: .07, bold: .13 });
  const plant = ([x, y, z], k, two) => { const c = (r0, r1, h, at, n, st, dx = 0, dy = 0) => s.kit.cyl(r0 * k, r1 * k, h * k, n, st, x + dx * k, z + at * k + h * k / 2, -(y + dy * k)), b = (r, at, dx = 0, dy = 0, st = leaf) => s.kit.ball(r * k, st, x + dx * k, z + at * k, -(y + dy * k), 8);
    c(.2, .27, .42, 0, 12, pot); c(.24, .24, .02, .41, 12, soil); c(.12, .13, .85, .42, 9, leaf); b(.13, 1.27); if (two) for (const [d, e, t] of [[.3, .72, .34], [-.29, .9, .26]]) { s.rod([x, y, z + e * k], [x + d * k, y, z + e * k], .065 * k, leaf, 8); c(.07, .07, t, e, 8, leaf, d); b(.07, e, d); b(.07, e + t, d); } b(.04, 1.42, .03, .02, bloom); s.solid([[x - .15, y], [x + .15, y]], z + .9, false); };
  for (const [u, o, k, two] of [[D - 1.5, .5, 1, true], [D - 2.1, .55, .7, false], [D + 1.5, .5, 1.15, true], [D + 2.15, .6, .8, true], [D + 2.6, .5, .55, false]]) plant(on(u, o, g(u)), k, two);
}

// tables outside, each with four chairs and a sunshade, in two rows clear of the tall light posts
function terrace(s) {
  for (let i = 0; i < 11; i++) for (const o of [2.15, 4.95]) {
    const t = (i + .5) / 11, x = 220.6 + 14.9 * t ** 1.15 + o, y = 533 + 55 * t - o * .25, z = s.land.at(x, y) ?? 16.3 - t, a = 1.31 + (i * 7 % 3 - 1) * .04, c = Math.cos(a), n = Math.sin(a), at_ = (d, e, h) => [x + d * c - e * n, y + d * n + e * c, z + h], R1 = 1.28;
    s.rod([x, y, z], [x, y, z + 2.95], .025, steel, 6); s.box(x, y, z, .5, .5, .07, frame, a); s.box(x, y, z + .71, .85, .85, .04, table, a);
    const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([d, e]) => at_(d * R1, e * R1, 2.3)), tip = [x, y, z + 2.9]; q.forEach((p, k) => { const w = q[(k + 1) % 4], m = mix(p, w, .5); m[2] -= .05; s.raw([p, m, tip, m, w, tip].flatMap(([a, b, h]) => [a, h, -b]), k % 2 ? cloth : cloth2); s.panel([p[0], p[1], p[2] - .16], [m[0], m[1], m[2] - .16], m, p, cloth2).panel([m[0], m[1], m[2] - .16], [w[0], w[1], w[2] - .16], w, m, cloth2); });
    for (const [d, e] of [[.78, 0], [-.78, 0], [0, .78], [0, -.78]]) { const r = Math.atan2(e, d) + a, k = Math.cos(r), l = Math.sin(r), [cx, cy] = at_(d, e, 0); s.box(cx, cy, z + .42, .44, .44, .05, weave, r); s.box(cx + k * .21, cy + l * .21, z + .47, .04, .42, .4, weave, r); for (const [g, h] of [[-.19, -.19], [-.19, .19], [.19, -.19], [.19, .19]]) s.rod([cx + k * g - l * h, cy + l * g + k * h, z], [cx + k * g - l * h, cy + l * g + k * h, z + .42], .014, frame, 3); }
    s.solid([[x - .3, y - .3], [x + .3, y + .3]], z + .75, false);
  }
}

// Stairs along the west end: a flight up to a long landing, a second one to the roof, all on solid concrete, and the lift with its
// bridge. Width, landing (18.2 m) and upper flight: LiDAR. Where the lower flight starts is a guess, the scan sees only its top.
function way(s) {
  const O = [195, 543.6], u = [.685, -.729], q = (t, o, z) => [O[0] + u[0] * t + u[1] * o, O[1] + u[1] * t - u[0] * o, z], F = 15.35, Z = 18.2, H = 22.6, out = 3.7, mid = 1.45, inn = .1;
  s.steps(q(-2, out, F), q(-2, inn, F), q(3.4, out, Z), q(3.4, inn, Z), pale, { rise: .17, under: .4 }); s.steps(q(9.6, out, Z), q(9.6, mid, Z), q(18.2, out, H), q(18.2, mid, H), pale, { rise: .17, under: .4 });
  s.ground([q(3.4, out, Z), q(3.4, inn, Z), q(16.6, inn, Z), q(16.6, mid, Z), q(9.6, mid, Z), q(9.6, out, Z)], smooth, { under: .35 }); s.ground([q(18.2, out, H), q(18.2, inn - .4, H), T[0], q(21.4, -.4, H), q(21.4, 2.08, H), q(18.45, 3.16, H)], smooth, { under: .35 });
  const side = (o, l) => { for (let i = 0; i < l.length - 1; i++) { const [a, z] = l[i], [b, y] = l[i + 1]; s.panel(q(a, o, 14.9), q(b, o, 14.9), q(b, o, y), q(a, o, z), wall); } s.solid([q(l[0][0], o), q(l.at(-1)[0], o)], l.at(-1)[1] > 20 ? 19 : l.at(-1)[1], false); };
  side(out, [[-2, F], [3.4, Z], [9.6, Z], [18.2, H]]); side(inn, [[-2, F], [3.4, Z], [16.6, Z]]); s.panel(q(9.6, mid, Z), q(18.2, mid, Z), q(18.2, mid, H), q(9.6, mid, Z), wall); s.panel(q(16.6, mid, 14.9), q(16.6, inn - .4, 14.9), q(16.6, inn - .4, Z), q(16.6, mid, Z), wall);
  s.panel(q(18.2, mid, 14.9), q(18.2, inn - .4, 14.9), q(18.2, inn - .4, H), q(18.2, mid, H), wall).panel(q(21.4, 2.08, 14.9), q(21.4, -.4, 14.9), q(21.4, -.4, H), q(21.4, 2.08, H), wall).panel(q(21.4, -.4, 14.9), at(T[0], 14.9), T[0], q(21.4, -.4, H), wall).panel(q(18.2, out, 14.9), q(18.45, 3.16, 14.9), q(18.45, 3.16, H), q(18.2, out, H), wall);
  const guard = [q(-2, out - .12, F), q(3.4, out - .12, Z), q(9.6, out - .12, Z), q(18.2, out - .12, H), q(18.4, 3.2, H)]; s.railing(guard, 1.05, steel, 2); s.railing([q(21.3, 2.1, H), q(21.3, -.9, H)], 1.05, steel, 2); s.railing([q(-2, inn + .1, F), q(3.4, inn + .1, Z), q(16.5, inn + .1, Z), q(16.5, mid, Z)], 1.05, steel, 2); s.railing([q(9.6, mid, Z), q(18.2, mid, H), q(18.2, inn, H)], 1.05, steel, 2);
  const lift = [[203.6, 524.6], [207.2, 522.6], [208.9, 526.2], [205.3, 528]]; lift.forEach((p, i) => { const q = lift[(i + 1) % 4]; s.rod([...p, 15.4], [...p, 26.4], .09, bars, 6); s.curtain([...p, 15.4], [...q, 15.4], [...p, 26.3], [...q, 26.3], { bay: 2, row: 2.7, glass, frame: bars }); }); s.slab(lift.map((p) => [...p, 26.6]), .3, { top: dark }); s.solid(lift, 26); s.box(206.2, 525.3, 18.5, 2, 2, 2.4, steel, .5);
}
