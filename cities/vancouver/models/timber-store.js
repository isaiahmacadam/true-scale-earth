// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The outdoor store at 111 East 2nd Avenue, on the corner of Quebec Street (2020), here "Lifetime Membership": three storeys of timber.
// Outline: OpenStreetMap, 2026. Written down by its architects, the timber engineers and the store, 2018 to 2021
// (naturallywood.com, sabmagazine.com, fastepp.com, archdaily.com): three floors, two of them shop and offices above, columns and beams of glued timber in sight, a
// glass atrium that splits the south side, a timber canopy along that whole side, large shop windows, a roof that holds rainwater
// between two sloping green roofs, a rust-red steel chute that drops the water into a planted bed, stepped planters, climbing plants and
// painted walls on the lane, tall windows from the lane into the atrium, a mountain in metal on the front.
// Estimated, not measured: all heights, the slope of the roofs, the width of the atrium, the dark cladding, the place of the windows, the
// garage and the chute. The mountain, the wall paintings and the emblem are our own drawings. Left out: the terrace on the third floor.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { canopy, room } from '../../../src/world/lobby.js';
import { later } from '../../../src/world/later.js';

const NEUTRAL = false;                                              // true: the sign keeps its name and loses its emblem
const clad = { c: '#3b4144', r: .6, m: .2, finish: FINISH.panels }, edge = { c: '#2b3033', r: .5, m: .3 }, timber = { c: '#c4935c', r: .65, glow: .05 }, soffit = { c: '#cda06a', r: .7, glow: .16, finish: FINISH.boards }, stone = { c: '#6f6d69', r: .8 }, rust = { c: '#8a4a2a', r: .9 }, rustier = { c: '#6f3a22', r: .95 };
const meadow = { c: '#6b7f45', r: 1, finish: FINISH.meadow }, wet = { c: '#5b6c76', r: .25, m: .1 }, steel = { c: '#9da4a7', r: .35, m: .5 }, white = { c: '#f4f5f3', r: .5, glow: .5 }, green = { c: '#0a7a49', r: .5, glow: .5 }, leaf = [{ c: '#4e6b34', r: 1 }, { c: '#6a8240', r: 1 }];
const panes = [{ c: '#6a6355', r: .1, m: .4, glow: .5 }, { c: '#52646c', r: .06, m: .6 }, { c: '#5b6e76', r: .06, m: .6 }, { c: '#4a5c65', r: .06, m: .6 }], metal = ['#8e979b', '#b4bbbd', '#d5d9d9'].map((c) => ({ c, r: .35, m: .45 })), paint = ['#2f6f86', '#4f94a1', '#8fbcb2', '#e0c987'].map((c) => ({ c, r: .85 }));

const A = [1351.1, -1695.8], B = [1414.8, -1697.5], C = [1415.8, -1663.4], D = [1352, -1661.7], O = [A, B, C, D], S = frame(A, B), E = frame(B, C), N = frame(C, D), W = frame(D, A), L = S.l, U0 = 23, U1 = 37;   // the atrium lies between U0 and U1
const Z1 = 10.4, Z2 = 15, Z3 = 18.5, LOW = Z3 + .7, HIGH = Z3 + 3.6, BASE = 2.5;    // floors, the wet roof, the low and the high edge of the green roofs
export const at = { x: 1383, y: -1680, radius: 44 };

const n = (u) => N.l * (1 - u / L);                                 // the place on the lane side that lies behind a place on the front
const slope = (u) => u < U0 ? HIGH + (LOW - HIGH) * u / U0 : LOW + (HIGH - LOW) * (u - U1) / (L - U1);
const ridge = (id, u0, u1, z0, h, n = 9) => [[u0, z0], [u1, z0], ...Array.from({ length: n }, (_, i) => { const t = 1 - (i + .5) / n; return [u0 + (u1 - u0) * t, z0 + h * (.35 + .65 * Math.sin(Math.PI * (t * .8 + .1))) * (i % 2 ? .62 + rnd(id, i) * .2 : .85 + rnd(id, i, 2) * .15)]; })];

// The letters of the name as even strokes `T` thick, one unit high: lines through the middle of each stroke, and slanted pieces [four corners]
const T = .17, lo = T / 2, hi = 1 - T / 2, bow = (x, z, r, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * r, z + Math.sin(t) * r]; }), stem = [[0, 0], [0, 1]], R1 = .25, Q = (1 - T) / 4;
const ABC = {
  L: [.52, [[[0, 1], [0, lo], [.52, lo]]]], I: [0, [stem]], F: [.5, [[[0, 0], [0, hi], [.52, hi]], [[lo, .5], [.44, .5]]]], E: [.52, [[[.54, hi], [0, hi], [0, lo], [.54, lo]], [[lo, .5], [.46, .5]]]], T: [.64, [[[-lo, hi], [.64 + lo, hi]], [[.32, 1 - T], [.32, 0]]]],
  M: [.76, [stem, [[.76, 0], [.76, 1]]], [[[lo, 1 - T * 1.7], [.38, .3], [.38, .3 + T * 1.7], [lo, 1]], [[.38, .3], [.76 - lo, 1 - T * 1.7], [.76 - lo, 1], [.38, .3 + T * 1.7]]]], H: [.6, [stem, [[.6, 0], [.6, 1]], [[lo, .5], [.6 - lo, .5]]]],
  P: [.55, [stem, [[lo, hi], ...bow(.3, hi - R1, R1, 90, -90), [lo, hi - 2 * R1]]]], R: [.56, [stem, [[lo, hi], ...bow(.3, hi - R1, R1, 90, -90), [lo, hi - 2 * R1]]], [[[.46, 0], [.46 + T * 1.25, 0], [.42, hi - 2 * R1 - lo], [.42 - T * 1.25, hi - 2 * R1 - lo]]]],
  B: [.55, [stem, [[lo, hi], ...bow(.3, hi - Q, Q, 90, -90)], [[lo, .5], ...bow(.33, lo + Q, Q, 90, -90), [lo, lo]]]], S: [.52, [[...bow(.26, hi - Q, Q * 1.15, 25, 270), ...bow(.26, lo + Q, Q * 1.15, 90, -155).slice(1)]]],
};
const GAP = .3, wideOf = (t) => [...t].reduce((n, c) => n + (c === ' ' ? .4 : ABC[c][0] + GAP), -GAP);
function name(F, f, t, u, z, h, d0, d1, st) {
  const at = (x, y, d = d1) => f(u + x * h, z + y * h, d); let x = 0;
  for (const c of t) {
    if (c === ' ') { x += .4; continue; } const [w, lines, slants = []] = ABC[c]; for (const q of slants) F.quad(...q.map(([a, b]) => at(x + a, b)), st);
    lines.forEach((p, k) => {
      const dir = (i) => { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, e = d1 + k * .004;
      const side = p.map((q, i) => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(p.length - 2, i)), m = T / 2 / (1 + a[0] * b[0] + a[1] * b[1]), v = [(a[0] + b[0]) * m, (a[1] + b[1]) * m]; return [[x + q[0] + v[0], q[1] + v[1]], [x + q[0] - v[0], q[1] - v[1]]]; });
      for (let i = 0; i + 1 < side.length; i++) { const [[a, b], [a1, b1]] = [side[i], side[i + 1]]; F.quad(at(...b, e), at(...b1, e), at(...a1, e), at(...a, e), st).quad(at(...a, e), at(...a1, e), at(...a1, d0), at(...a, d0), edge).quad(at(...b1, e), at(...b, e), at(...b, d0), at(...b1, d0), edge); }
    }); x += w + GAP;
  }
}

// Everything that looks the same from near and far: closed walls, roofs, the canopy's place, the lane
function body(F) {
  const top = (f, u0, u1, z, za, zb, st = clad) => F.quad(f(u0, z, 0), f(u1, z, 0), f(u1, zb, 0), f(u0, za, 0), st), windows = (f, u0, u1, z0, z1, id, bay = 2.4) => { F.glazing(f, u0, u1, z0, z1, { bay, floor: z1 - z0, list: panes, lit: .34, id, line: edge, d: .04, out: .1, w: .08 }); };
  // the south side above the canopy: a dark wing on each side of the glass
  for (const [a, b] of [[0, U0], [U1, L]]) { F.rect(S, a, Z1 - .75, b, Z3, 0, clad); top(S, a, b, Z3, slope(a), slope(b)); windows(S, a + 1.4, b - 1.4, Z2 + 1, Z2 + 3.1, a + 1); }
  windows(S, 1.4, U0 - 1.4, Z1 + .3, Z1 + 2.2, 3); F.rect(S, U0, Z3 - .6, U1, Z3 + .25, .02, timber);
  // the lane: the wings turned round, tall windows into the atrium
  for (const [a, b] of [[0, n(U1)], [n(U0), N.l]]) { F.rect(N, a, BASE, b, Z3, 0, clad); top(N, a, b, Z3, slope(L - a * L / N.l), slope(L - b * L / N.l)); windows(N, a + 1.6, b - 1.6, Z2 + 1, Z2 + 2.9, a + 5); }
  F.rect(N, n(U1), BASE, n(U0), 5, 0, stone); F.glazing(N, n(U1), n(U0), 5, Z3, { bay: 2, floor: 4.5, list: panes, lit: .6, id: 9, line: edge, d: -.05, out: .08 }); F.rect(N, n(U1), Z3, n(U0), Z3 + .25, .02, edge);
  F.rect(E, 0, BASE, E.l, HIGH, 0, clad).rect(W, 0, Z1 - .75, W.l, HIGH, 0, clad); windows(E, 14, E.l - 4, Z2 + 1, Z2 + 2.9, 7); windows(W, 3, W.l - 9, Z2 + 1, Z2 + 3.1, 8); windows(W, 3, W.l - 9, Z1 + .6, Z1 + 3.1, 10);
  // roofs: green, falling towards the middle, with timber under their edges, and the wet one between them
  for (const [a, b] of [[-.5, U0], [U1, L + .5]]) {
    const p = [S(a, slope(a), 1.7), S(b, slope(b), 1.7), N(n(b), slope(b), .6), N(n(a), slope(a), .6)], down = (q, d) => [q[0], q[1], q[2] - d]; F.quad(...p.map((q) => down(q, -.42)), meadow).quad(...[p[3], p[2], p[1], p[0]].map((q) => down(q, .02)), soffit);
    p.forEach((q, i) => { const r = p[(i + 1) % 4]; F.quad(down(q, .02), down(r, .02), down(r, -.5), down(q, -.5), edge); }); const u = a < 0 ? b : a, f = a < 0 ? [N(n(u), 0, 0), S(u, 0, 0)] : [S(u, 0, 0), N(n(u), 0, 0)]; F.quad(...(a < 0 ? [[...f[1].slice(0, 2), Z3], [...f[0].slice(0, 2), Z3], [...f[0].slice(0, 2), LOW], [...f[1].slice(0, 2), LOW]] : [[...f[1].slice(0, 2), Z3], [...f[0].slice(0, 2), Z3], [...f[0].slice(0, 2), LOW], [...f[1].slice(0, 2), LOW]]), clad);
  }
  F.quad(S(U0, Z3, 0), S(U1, Z3, 0), N(n(U1), Z3, 0), N(n(U0), Z3, 0), wet);
}

// a canoe that hangs below the roof of the atrium: its middle, half its length, the way it points
function canoe(F, [x, y, z], a, st) {
  const at = (t, k) => { const w = .44 * Math.sqrt(1 - t * t), b = k / 6 * Math.PI, v = Math.cos(b) * w, h = -Math.sin(b) * .34 * (1 - .35 * t * t) + .16 * t * t; return [x + Math.cos(a) * t * 2.4 - Math.sin(a) * v, y + Math.sin(a) * t * 2.4 + Math.cos(a) * v, z + h]; }, T = [-1, -.9, -.6, -.2, .2, .6, .9, 1];
  for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) { const q = [at(T[i], k), at(T[i], k + 1), at(T[i + 1], k + 1), at(T[i + 1], k)]; F.quad(...q, st).quad(...q.reverse(), timber); }
}

function far(s) {
  const F = new Front(s); body(F); for (const [f, a, b, z0, z1, id] of [[S, 0, U0, BASE, Z1 - .75, 1], [S, U0, U1, BASE, Z3 - .6, 2], [S, U1, L, BASE, Z1 - .75, 3], [W, 0, W.l, BASE, Z1 - .75, 4]]) F.glazing(f, a, b, z0, z1, { bay: 3.4, floor: 7, list: panes, lit: .6, id, line: edge, d: 0 });
  F.block(S, -.6, Z1 - .75, L + .3, Z1 - .4, 0, 3.2, timber); F.done();
}

function near(s) {
  const F = new Front(s), land = (x, y) => s.height([x, y]), level = (f, ...u) => Math.max(...u.map((q) => land(...f(q, 0, .8).slice(0, 2)))) + .03, head = Z1 - .75; body(F);
  // shop floors behind clear glass; each wing has its floor at the height of the sidewalk there
  const a = level(S, 1, U0), m = level(S, U0, 30, U1), b = level(S, U1, L - 1), w = level(W, 10, 26), shop = { kind: 'shop', bar: edge, land }, pier = (f, u0, u1) => F.rect(f, u0, BASE, u1, head, 0, clad);
  pier(S, 0, .7); room(F, s, S, .7, U0 - .3, a, head, { ...shop, deep: 6.5, id: 1 }); pier(S, U0 - .3, U0); room(F, s, S, U0, U1, m, Z3 - .6, { ...shop, deep: 11, id: 2, bay: 2, doors: [27.5, 30.2], lamps: 3 }); pier(S, U1, U1 + .3); room(F, s, S, U1 + .3, L - .7, b, head, { ...shop, deep: 6.5, id: 3 }); pier(S, L - .7, L);
  pier(W, 0, 8); room(F, s, W, 8, 25.5, w, head, { ...shop, deep: 5, id: 4 }); pier(W, 25.5, W.l); for (const [f, u0, u1, z] of [[S, 0, U0, a], [S, U0, U1, m], [S, U1, L, b], [W, 7.95, 25.55, w]]) F.block(f, u0, BASE, u1, z, -.2, .06, stone, { top: false, under: false });
  // the timber frame: columns, beams, a bridge and a stair in the atrium, two canoes above them
  for (const [u0, u1, z, h] of [[1.6, U0 - 1, a, head], [U1 + 1, L - 1.6, b, head], [U0 + .5, U1 - .5, m, Z3 - .6]]) { const k = Math.round((u1 - u0) / 4.4); for (let i = 0; i <= k; i++) { const u = u0 + (u1 - u0) * i / k; if (h < Z3 - 1 || i % 3 !== 1 && i % 3 !== 2) F.block(S, u - .2, z, u + .2, h, -1.7, -1.3, timber); F.block(S, u - .16, h - .55, u + .16, h - .02, -6.4, -1.3, timber); } F.block(S, u0, h - .5, u1, h - .05, -1.66, -1.36, timber); }
  F.block(S, U0, Z1 - .5, U1, Z1, -9.4, -7, timber).bar(S, U0, Z1 + 1.02, U1, Z1 + 1.08, -7.1, -7, steel); for (let u = U0 + 1; u < U1; u += 1.6) F.bar(S, u - .02, Z1, u + .02, Z1 + 1.05, -7.08, -7.03, steel);
  F.block(S, U0, Z2 - .5, U1, Z2, -10.9, -9, timber); s.slab([S(25, m + .3, -4.4), S(34.6, Z1, -4.4), S(34.6, Z1, -6.3), S(25, m + .3, -6.3)], .3, { top: timber, edge: steel }); F.block(S, 34.6, Z1 - .3, 36.6, Z1, -7, -4.4, timber);
  canoe(F, S(27.4, Z2 + .6, -3.4), .35, { c: '#b5352b', r: .4 }); canoe(F, S(32.6, Z2 + 1.4, -4.2), -.2, { c: '#d9a62c', r: .4 });
  // the canopy of solid timber along the whole front, and the sign
  canopy(F, s, S, -.6, L + .3, head, 3.2, soffit, { thick: .35, lamps: 3.4 }); F.block(S, -.62, head - .03, L + .32, head + .4, 3.2, 3.26, edge);
  const h = .95, title = 'LIFETIME MEMBERSHIP', wide = wideOf(title) * h, e = NEUTRAL ? 0 : 2.6, u = (U0 - wide - e) / 2 + e, z = Z1 + 3.45; name(F, S, title, u, z, h, .02, .12, white);
  if (!NEUTRAL) { const x = u - e, y = z - .4; F.block(S, x, y, x + 2, y + 1.75, 0, .1, green); F.shape(S, [[.22, .5], [1.78, .5], [1.36, 1.12], [1.1, .9], [.82, 1.36]].map(([p, q]) => [x + p, y + q]), .1, .14, white); for (const [p, q] of [[.22, .8], [.92, 1.78]]) F.block(S, x + p, y + .24, x + q, y + .34, .1, .14, white); }
  // a mountain in three sheets of metal on the other wing
  metal.forEach((st, i) => F.shape(S, ridge(20 + i, U1 + 1.6 + i * 1.1, L - 1.6 - i * 2.2, Z1 + .5, 3.9 - i * 1.05), .06 + i * .12, .12 + i * .12, st));
  F.done();
}

function fine(s) {
  const F = new Front(s), land = (f, u, d) => s.height(f(u, 0, d).slice(0, 2));
  // Quebec Street: the chute from the roofs and the bed it runs into
  F.block(W, 27.6, Z1 - 1.6, 30.4, HIGH - .6, .05, .1, rustier).block(W, 27.5, Z1 - 1.6, 27.7, HIGH - .5, 0, .55, rust).block(W, 30.3, Z1 - 1.6, 30.5, HIGH - .5, 0, .55, rust); F.quad(W(27.7, Z1 - 1.6, .1), W(30.3, Z1 - 1.6, .1), W(30.3, Z1 - 2, 1.1), W(27.7, Z1 - 2, 1.1), rust);
  const beds = [[W, 26, 32.6, .25, 1.5, .55], ...[0, 1, 2, 3].map((k) => [N, n(U0) + 1 + k * 5, n(U0) + 5.7 + k * 5, .1, 1, .6 + (k % 2) * .45])];
  beds.forEach(([f, u0, u1, d0, d1, h], id) => {
    const z = Math.max(land(f, u0, d1), land(f, u1, d1)) + h; F.block(f, u0, z - h - .8, u1, z, d0, d1, rust); F.rect(Object.assign((u, q, d) => f(u, z + .015, d0 + .06 + q), { l: f.l }), u0 + .06, 0, u1 - .06, d1 - d0 - .12, 0, leaf[0]);
    for (let u = u0 + .5; u < u1 - .3; u += .8) { const [x, y] = f(u, 0, (d0 + d1) / 2), t = .75 + rnd(id, Math.round(u * 9)) * .5; s.kit.ball(.36 * t, leaf[Math.round(u * 3) % 2], x, z + .2 * t, -y, 7); s.shrub(x, y, z, .42 * t, .62 * t); }
  });
  // the lane: garage and loading doors in painted walls, wires with climbing plants
  const g = Math.max(land(N, 5, .5), land(N, 18, .5)); F.block(N, .6, BASE, n(U1) - .6, Z1 - .5, 0, .04, paint[3]); for (let k = 0; k < 3; k++) F.shape(N, ridge(40 + k, .6, n(U1) - .6, g, 5.4 - k * 1.5, 11), .04 + k * .02, .06 + k * .02, paint[k]);
  for (const [a, b] of [[3, 9], [13, 17.4]]) { F.block(N, a - .15, g - .5, b + .15, g + 3.75, .1, .16, edge); for (let z = g + .04; z < g + 3.5; z += .3) F.block(N, a, z, b, z + .26, .16, .2, steel, { back: false }); }
  for (let u = n(U0) + 1.2; u < N.l - 1; u += 1.1) { const z = land(N, u, .4); F.bar(N, u - .015, z, u + .015, Z2 + .4, .22, .25, steel); const top = z + 3 + rnd(3, Math.round(u * 7)) * 6; for (let q = z + 1; q < top; q += .55) { const a = .16 + rnd(5, Math.round(u * 5), Math.round(q * 5)) * .22, o = (rnd(6, Math.round(u * 5), Math.round(q * 5)) - .5) * .5; F.quad(N(u + o - a, q - a, .28), N(u + o + a, q - a * .6, .34), N(u + o + a * .7, q + a, .28), N(u + o - a * .8, q + a * .8, .36), pick([leaf[0], leaf[1], leaf[0]], .3, Math.round(u * 9), Math.round(q * 9))); } }
  // bicycle hoops under the canopy
  for (let i = 0; i < 7; i++) { const u = 41 + i * 1.3, [x, y] = S(u, 0, 2.2), [p, q] = S(u, 0, 1.5), z = s.height([x, y]); s.rod([x, y, z], [x, y, z + .8], .03, steel, 6).rod([p, q, z], [p, q, z + .8], .03, steel, 6).rod([x, y, z + .8], [p, q, z + .8], .03, steel, 6); }
  F.done();
}

export const build = (s) => { s.solid(O, HIGH); return later(s, [{ at: [at.x, at.y, 10], r: 36, far, near, fine }]); };
