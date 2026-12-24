// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 510 West Georgia Street at Seymour (2015): an office tower with two boxes pushed out of it, a glass box carried by steel trusses
// that reaches over the Seymour sidewalk, and between them and Georgia Street a roof of glass on curved wooden ribs.
// Measured in the 2016 federal laser scan: outlines and heights of the tower (118 m), its boxes and the truss box (61 m), the whole surface
// of the glass roof west of the tower, the lift house at the corner. Photos on Wikimedia Commons, looked at 2026-12-24: "Telus Garden
// (2025).jpg", Northwest, "Telus Garden exterior 2016.jpg", Daylen, "Telus Garden Entrance 201807.jpg", "... Lobby 201807.jpg" and "... view
// 201807.jpg", Wpcpey, 2018: ribs, white edge beam, trusses, solar panels, restaurant, glass in the ground, lobby with trees. Guessed: the roof's course inside the lobby, floors below 44 m on the other sides, shops and names. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, rnd } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';

const panes = [{ c: '#93a59c', r: .1, m: .35, glow: .6 }, { c: '#8aa8a7', r: .06, m: .45 }, { c: '#95b1af', r: .06, m: .45 }, { c: '#7f9e9e', r: .07, m: .45 }], band = { c: '#a9beb9', r: .16, m: .3 }, line = { c: '#c4cfcc', r: .4, m: .4 }, shell = { c: '#cbd8d1', r: .5, m: .2 }, steel = { c: '#53585b', r: .5, m: .4 }, white = { c: '#e9e9e4', r: .45 }, wood = { c: '#b07a45', r: .45, glow: .1 }, clear = { c: '#8fa5a3' }, stone = { c: '#cfcbc0', r: .6, finish: FINISH.slabs }, dark = { c: '#2a2f31', r: .45, m: .2 }, smoke = [{ c: '#7c6a4c', r: .12, m: .2, glow: .7 }, { c: '#2f3a3e', r: .07, m: .4 }, { c: '#3a474b', r: .07, m: .4 }], pv = { c: '#1f2c44', r: .2, m: .4 }, rust = { c: '#a9582f', r: .7 }, roof = { c: '#a5a39b', r: .95 }, concrete = { c: '#c3c1ba', r: .8 }, orange = { c: '#d88a2e', r: .5 }, paver = { c: '#79766f', r: .85, finish: FINISH.herring }, ice = { c: '#5fa08c', r: .2, glow: .35 }, oak = { c: '#8b6743', r: .5, finish: FINISH.slats, glow: .22 }, floor = { c: '#8a8174', r: .35, finish: FINISH.herring, glow: .07 }, bulb = { c: '#ffe4b6', glow: 1.3 }, cloth = { c: '#e9e4d8', r: .8 }, earth = { c: '#4a4034', r: 1 }, warm = { c: '#e0b67c', r: .7, glow: .32 }, ceiling = { c: '#d9d8d2', r: .8, glow: .12 }, amber = { c: '#dba03c', r: .4, glow: .5 }, cobalt = { c: '#2f58c4', r: .4, glow: .5 };

// s runs along Georgia Street to the south-east, away from Seymour Street, t across it towards the north-east, onto the street
const O = [254.8, -345.9], A = -44.45 * Math.PI / 180, [CO, SI] = [Math.cos(A), Math.sin(A)], pt = (s, t, z) => { const p = [O[0] + s * CO - t * SI, O[1] + s * SI + t * CO]; if (z !== undefined) p.push(z); return p; };
const wall = (s0, t0, s1, t1) => frame(pt(s0, t0), pt(s1, t1)), box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)];
export const at = { x: 296, y: -372, radius: 62 };

const FOOT = 44.4, ROOF = 117.2, TOP = 118.5, LOW = 43.7, DECK = 60, RAIL = 61.1, FL = 32.72;

export function build(s) {
  const F = new Front(s).glass(clear); tower(s, F); truss(s, F); canopy(s, F); lobby(s, F); corner(s, F); F.done();
}

// a beam of rectangular section along points [s, t, z]; `up` is the direction in which it is h thick, w is measured across
function beam(F, P, w, h, st, up = [0, 0, 1]) {
  const cut = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = b.map((v, k) => v - a[k]), n = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], l = Math.hypot(...n);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => pt(...p.map((v, k) => v + n[k] / l * w / 2 * x + up[k] * h / 2 * y)));
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; F.quad(cut[i][k], cut[i + 1][k], cut[i + 1][j], cut[i][j], st); }
  const e = cut[P.length - 1]; F.quad(...cut[0], st).quad(e[3], e[2], e[1], e[0], st);
}

function tower(s, F) {
  const curtain = (w, id, z0 = FOOT) => F.glazing(w, 0, w.l, z0, ROOF, { bay: 1.6, floor: 4.04, list: panes, lit: .26, id, line: null, d: 0, spandrel: 1.25, under: band });
  const W = [wall(79, 33.1, 46.8, 33.1), wall(46.8, 33.1, 46.8, 9), wall(46.8, 9, 45.2, 9), wall(45.2, 9, 45.2, -28.4), wall(45.2, -28.4, 79, -28.4), wall(79, -28.4, 79, 33.1)], plan = [[46.8, 33.1], [46.8, 9], [45.2, 9], [45.2, -28.4], [79, -28.4], [79, 33.1]].map((p) => pt(...p));
  W.forEach((w, i) => { if (i === 2) F.rect(w, 0, FOOT, w.l, TOP, 0, band); else { curtain(w, 11 + i); F.rect(w, 0, ROOF, w.l, TOP, 0, band); } });
  F.flat(plan.map((p) => [...p, ROOF]), roof).parapet(plan, ROOF, TOP, line, band, { t: .3 }).flat(plan.map((p) => [...p, FOOT]), ceiling, false);
  near(s, pt(62, 3), 330, (d) => { const E = new Front(d); W.forEach((w, i) => { if (i === 2) return; const n = Math.round(w.l / 3.2); for (let k = 0; k <= n; k++) E.bar(w, Math.min(w.l - .06, Math.max(.06, k * w.l / n)) - .05, FOOT, Math.min(w.l - .06, Math.max(.06, k * w.l / n)) + .05, TOP, -.01, .2, line); for (let k = 1; k <= 18; k++) E.bar(w, 0, FOOT + k * 4.0444 - .05, w.l, FOOT + k * 4.0444 + .05, -.01, .07, line); }); E.done(); });
  F.prism(box(56, -20, 71, 12), ROOF, 119, shell, roof).prism(box(58.5, 1.5, 66, 16.5), ROOF, 121.6, shell, roof);

  // two boxes that stand out of it, open at their fronts: slabs above and below, glass set back between them
  const pushed = (s0, t0, s1, t1, z0, z1) => { F.prism(box(s0, t0, s1, t1), z0, z0 + .9, shell, roof, true).prism(box(s0, t0, s1, t1), z1 - 1, z1, shell, roof, true); };
  const [a, b] = [90.5, 101]; pushed(42.4, 13.4, 58.8, 36.3, 89.6, 102); F.prism(box(42.4, 13.4, 46.8, 14.3), a, b, shell).prism(box(57.9, 33.1, 58.8, 36.3), a, b, shell);
  const screen = (w, id) => F.glazing(w, 0, w.l, a, b, { bay: 1.5, floor: 3.5, list: panes, lit: .5, id, line, w: .05, d: 0, out: .08 }); screen(wall(43.3, 28.6, 43.3, 14.3), 31); screen(wall(46.8, 28.6, 43.3, 28.6), 32); screen(wall(57.9, 34.9, 50, 34.9), 33); screen(wall(50, 34.9, 50, 33.1), 34);
  for (const [p, q] of [[[42.6, 28.7], [42.6, 36.1]], [[42.6, 36.1], [57.8, 36.1]]]) { s.rod(pt(...p, a + 1.1), pt(...q, a + 1.1), .04, steel, 5); F.rect(wall(...p, ...q), 0, a, Math.hypot(q[0] - p[0], q[1] - p[1]), a + 1.05, 0, clear); }
  pushed(44.3, -33, 61, -28.4, 74.6, 87.7); F.prism(box(44.3, -33, 45.2, -28.4), 75.5, 86.7, shell).prism(box(60.1, -33, 61, -28.4), 75.5, 86.7, shell); const r = wall(45.2, -32, 60.1, -32); F.glazing(r, 0, r.l, 75.5, 86.7, { bay: 1.5, floor: 3.73, list: panes, lit: .4, id: 35, line, w: .05, d: 0, out: .08 });

  // solar panels on a frame that stands over the edge of the roof
  const tilt = [0, -.5, .866], panel = (t, s0, s1) => beam(F, [[s0, t, 120.35], [s1, t, 120.35]], 1.75, .08, pv, tilt); for (let i = 0; i < 9; i++) panel(16.9 + i * 2.1, 44.4, 78.8); for (let i = 0; i < 19; i++) panel(-24 + i * 2.05, 71.5, 80.4);
  for (const x of [44.9, 50.5, 56, 61.6, 67.2, 72.8, 78.4]) { beam(F, [[x, 15.8, 119.6], [x, 34.4, 119.6]], .16, .3, rust); for (const t of [17, 25, 32.6]) if (x > 46.8) s.rod(pt(x, t, ROOF), pt(x, t, 119.5), .07, steel, 5); }
  for (const x of [72.8, 78.4]) { beam(F, [[x, -24.8, 119.6], [x, 14.2, 119.6]], .16, .3, rust); for (const t of [-23, -13, -3, 7]) s.rod(pt(x, t, ROOF), pt(x, t, 119.5), .07, steel, 5); }

  // below: the ground floor to Richards Street and the lane, behind the lobby; leaning columns carry the corner to Georgia Street
  const g = Math.min(...[[45, -28], [79, -28], [79, 14], [45, 14]].map((p) => s.height(pt(...p)))) - .8, east = wall(79, -28.4, 79, 14.2), south = wall(45.2, -28.4, 79, -28.4), west = wall(45.2, -.4, 45.2, -28.4);
  row(F, s, east, 37.6, ['Second Helping', '', 'Loose Change Bakery', 'The Long Lunch'], { wall: stone, ends: 1.6 }); for (const [w, z] of [[east, 37.6], [south, 36], [west, 36]]) F.glazing(w, 0, w.l, z, FOOT, { bay: 1.7, floor: 4, list: smoke, lit: .3, id: 40 + z, line: dark, w: .05, d: -.02, out: .06 });
  row(F, s, south, 36, ['GATE', '', 'GATE'], { wall: stone, ends: 3 }); F.rect(west, 0, g, west.l, 36, 0, stone); s.solid(box(45.2, -28.4, 79, 14.2), TOP);
  for (const [x, e] of [[62, -2.6], [66, 2.4], [74.2, -2.4], [78.2, .2]]) { const t = 33.4, [p, q] = [pt(x, t), pt(x + e, t - .6)], z = s.terrain.ground(...p) - .3; beam(F, [[x, t, z], [x + e, t - .9, FOOT]], .75, .95, concrete, [0, 1, 0]); s.solid(box(x - .5, t - .5, x + .5, t + .5), 36); }
}

// The box of steel and glass: trusses with five bays along its sides, over the entrance, the restaurant and the sidewalk
function truss(s, F) {
  const [S0, T0, T1] = [-.9, -.4, 16.2], face = (w, id, n) => { F.glazing(w, 0, w.l, LOW, DECK + .3, { bay: 1.45, floor: 4.15, list: panes, lit: .5, id, line: null, d: 0, spandrel: .5, under: band }); for (let i = 0; i <= n; i++) F.bar(w, Math.max(0, i * w.l / n - .04), LOW, Math.min(w.l, i * w.l / n + .04), DECK, -.01, .1, steel); };
  const north = wall(46.8, T1, S0, T1), end = wall(S0, T1, S0, T0), y = [0, 1, 0], x = [1, 0, 0]; face(north, 51, 16); face(end, 52, 6); F.rect(wall(S0, T0, 46.8, T0), 0, LOW, 47.7, RAIL, 0, steel);
  const out = T1 + .32, bay = 9.4; for (const z of [LOW + .45, RAIL - .45]) { beam(F, [[S0 - .35, out, z], [46.8, out, z]], .9, .66, steel, y); beam(F, [[S0 - .33, T0, z], [S0 - .33, out, z]], .9, .66, steel, x); }
  for (let i = 0; i < 5; i++) { const a = S0 + i * bay; beam(F, [[a, out, LOW + .9], [a, out, RAIL - .9]], .62, .6, steel, y); beam(F, [[a + .5, out, LOW + .8], [a + bay - .3, out, RAIL - .8]], .55, .5, steel, y); } beam(F, [[S0 - .33, T0 + .3, LOW + .9], [S0 - .33, T0 + .3, RAIL - .9]], .6, .6, steel, x);
  // the stub that comes out on the other side of the tower
  const stub = box(79, T0, 85.2, T1); F.flat(stub.map((p) => [...p, LOW]), shell, false).flat(stub.map((p) => [...p, DECK]), roof); [wall(79, T0, 85.2, T0), wall(85.2, T0, 85.2, T1), wall(85.2, T1, 79, T1)].forEach((w, i) => { face(w, 55 + i, i === 1 ? 6 : 2); F.rect(w, 0, DECK + .3, w.l, RAIL, 0, steel); }); F.parapet(stub, DECK, RAIL, steel, steel, { skip: [3], t: .3 });
  // underside with coloured light, roof garden
  F.flat(box(S0, T0, 46.8, T1).map((p) => [...p, LOW]), shell, false); for (let i = 0; i < 6; i++) F.flat(box(S0 + .9 + i * .98, 1, S0 + 1.8 + i * .98, 15).map((p) => [...p, LOW - .02]), i % 2 ? cobalt : amber, false);
  const deck = box(S0, T0, 46.8, T1); F.flat(deck.map((p) => [...p, DECK]), roof).parapet(deck, DECK, RAIL, steel, steel, { skip: [1], t: .35 }); s.roofs.push(DECK, 1, 4, ...deck.flat(), 0);
  for (const [p, q, l] of [[2.4, 9, 6], [15, 12.6, 9], [28, 12.6, 9], [23, 3, 12], [40, 9, 5]]) { s.box(...pt(p + l / 2, q), DECK, l, 1.8, .75, concrete, A); for (let i = 0; i < l * 1.2; i++) s.shrub(...pt(p + .5 + (l - 1) * rnd(i, p, 1), q + (rnd(i, p, 2) - .5) * 1.1), DECK + .7, .5 + rnd(i, p, 3) * .3, .7 + rnd(i, p, 4) * .6); for (let i = 1.4; i < l; i += 3.3) s.tree(...pt(p + i, q), 4.2 + rnd(i, p) * 1.6, 1.5, 0, DECK + .7); } F.prism(box(33, 6, 38.5, 11), DECK, 63.6, shell, roof);
  // the restaurant and offices under it, set back from Seymour Street
  const B = box(5, T0, 46.8, 15.6), g = s.height(pt(5, 0)) - .8, f = wall(46.8, 15.6, 5, 15.6), side = wall(5, 15.6, 5, T0), up = 36.7; F.glazing(f, 0, f.l - 6, up, LOW, { bay: 1.7, floor: 3.5, list: smoke, lit: .4, id: 61, line: dark, w: .05, d: 0, out: .07 }).rect(f, f.l - 6, g, f.l, LOW, 0, stone).rect(f, 0, g, f.l - 6, up, 0, oak);
  const lane = wall(5, T0, 46.8, T0); F.rect(lane, 0, g, lane.l, LOW, 0, stone); F.rect(side, 0, g, 2.2, LOW, 0, stone); row(F, s, frame(pt(5, 13.4), pt(5, T0)), up, ['The Slow Fork'], { wall: dark, ends: 1.2 }); F.glazing(side, 2.2, side.l, up, LOW, { bay: 1.7, floor: 3.5, list: smoke, lit: .4, id: 62, line: dark, w: .05, d: 0, out: .07 }); s.solid(B, LOW);
}

// The glass roof: two wings that rise from a low line in the middle, like the ribs of a leaf. Rows of [s, t of the low line, its height, top of the
// wing to the street, top of the wing to the building], as the scan has them up to s 41; from there on they fall towards Richards Street
const LEAF = [[0, 21.3, 33.7, 0, 35.9], [6, 22.6, 35.1, 40.3, 36.6], [10, 22.9, 36.2, 41, 38.3], [15, 23.6, 37.1, 41.65, 39.5], [20, 23.8, 37.9, 42.15, 40.45], [25, 24.5, 38.6, 42.5, 41.25], [30, 24.9, 39.15, 42.7, 41.95], [35, 25.6, 39.45, 42.75, 42.4], [41, 26.1, 39.5, 42.65, 42.65], [47, 26.2, 39.3, 42.3, 42.6], [53, 26, 38.6, 41.4, 41.9], [59, 25.7, 37.5, 40.1, 40.7], [65, 25.4, 36, 38.3, 39], [70, 25.2, 34.6, 36.6, 37.1], [74, 25, 33.3, 35, 35.3]];
const BOW = [[0, 0], [.13, .17], [.24, .46], [.34, .72], [.45, .89], [.58, .98], [.72, 1], [.86, .97], [1, .9]], EDGE = [16.7, 32.2], START = 5.6;
const leaf = (x) => { const i = Math.min(LEAF.length - 1, Math.max(1, LEAF.findIndex((r) => r[0] >= x))), [a, b] = [LEAF[i - 1], LEAF[i]], k = (x - a[0]) / (b[0] - a[0]); return a.map((v, j) => v + (b[j] - v) * k); };
const skin = (x, wing, j) => { const r = leaf(x), [w, h] = BOW[j]; return [x, r[1] + (EDGE[wing] - r[1]) * w, r[2] + (r[wing ? 3 : 4] - r[2]) * h]; };

function canopy(s, F) {
  const xs = [0, 1.9, 3.8, START]; while (xs.at(-1) < 73) xs.push(+(xs.at(-1) + 2.28).toFixed(2)); const n = BOW.length - 1, glow = [], thick = [1.5, 1.05, 1.05, .95, .75, .58, .5, .43, .35];
  for (const wing of [0, 1]) {
    const X = wing ? xs.filter((x) => x >= START) : xs, e = wing ? 1 : -1, face = (a, b, c, d, st) => e > 0 ? F.quad(a, b, c, d, st) : F.quad(d, c, b, a, st);
    X.forEach((x, i) => {
      // a rib of glued wood, deepest at the low line, where it ends in a blunt point
      const P = BOW.map((_, j) => skin(x, wing, j)), lo = P.map(([, t, z], j) => [t, z - thick[j]]), hi = P.map(([, t, z]) => [t, z - .2]), g = (o, [t, z]) => pt(x + o, t, z), h = .15;
      for (let j = 0; j < n; j++) { face(g(h, lo[j]), g(h, lo[j + 1]), g(h, hi[j + 1]), g(h, hi[j]), wood); face(g(-h, lo[j + 1]), g(-h, lo[j]), g(-h, hi[j]), g(-h, hi[j + 1]), wood); face(g(-h, lo[j]), g(-h, lo[j + 1]), g(h, lo[j + 1]), g(h, lo[j]), wood); face(g(h, hi[j]), g(h, hi[j + 1]), g(-h, hi[j + 1]), g(-h, hi[j]), wood); }
      if (i % 2 && P[7][2] > 35.5) glow.push(pt(x + .4, P[7][1], P[7][2] - .75));
      if (!i) return; const y = X[i - 1]; for (let j = 0; j < n; j++) { const [a, b, c, d] = [skin(y, wing, j), skin(x, wing, j), skin(x, wing, j + 1), skin(y, wing, j + 1)].map((p) => pt(...p)); face(a, b, c, d, clear); if (j && j < n) s.rod([d[0], d[1], d[2] - .13], [c[0], c[1], c[2] - .13], .035, white, 4); }
      // the white gutter between the ribs
      const q = [skin(y, wing, 0), skin(x, wing, 0), skin(x, wing, 1), skin(y, wing, 1)].map(([a, t, z]) => pt(a, t, z - .24)); face(q[3], q[2], q[1], q[0], white);
    });
    beam(F, X.map((x) => { const p = skin(x, wing, n); return [p[0], p[1] + e * .12, p[2] - .12]; }), .24, .55, white); const c = X[0] - .16; beam(F, BOW.map((_, j) => { const p = skin(X[0], wing, j); return [c, p[1], p[2] - .1]; }), .3, .6, white);
  }
  beam(F, xs.map((x) => { const r = leaf(x); return [x, r[1], r[2] - .1]; }), .36, .2, white); s.sparks(glow.map(([x, y, z]) => [x, y, z]), { c: '#ffd79a', size: .8, power: .8 }); for (const p of glow) s.kit.cyl(.09, .12, .2, 7, bulb, p[0], p[2] + .1, -p[1]); for (const [x, t] of [[14, 28], [28, 28.5], [40, 28], [20, 21.4], [34, 21.6]]) s.lamp(...pt(x, t), s.height(pt(x, t)), 5, { reach: 11, power: .8, glow: false });
  // dark paving in a herringbone with panes of lit glass
  const rows = Array.from({ length: 25 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const p = pt(.6 + i * 1.92, 15.7 + j * 2.1); return [...p, s.height(p) + (i % 24 && j % 8 ? .05 : .015)]; })); s.run(rows, paver, { step: 4 });
  for (const [x, t] of [[12, 28.6], [18.4, 28.6], [24.8, 28.6]]) F.flat([[x, t], [x + 5, t], [x + 5, t + 2.2], [x, t + 2.2]].map((p) => { const q = pt(...p); return [...q, s.height(q) + .1]; }), ice);
}

// The lobby stands under the end of the wooden roof: glass to the street that follows its curve, trees in planters, a wall of wood behind
function lobby(s, F) {
  const [S0, S1, T0, T1] = [46.8, 73, 14.2, 31.4], under = (x, t) => { const r = leaf(x), wing = t > r[1] ? 1 : 0, w = (t - r[1]) / (EDGE[wing] - r[1]), i = Math.min(BOW.length - 1, Math.max(1, BOW.findIndex((b) => b[0] >= w))), [a, b] = [BOW[i - 1], BOW[i]]; return r[2] + (r[wing ? 3 : 4] - r[2]) * (a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0])) - .1; };
  F.flat(box(S0, T0, S1, T1).map((p) => [...p, FL]), floor); s.floor(box(S0, T0, S1, T1), FL); const low = s.height(pt(S1, T1)) - .7;
  const street = wall(S1, T1, S0, T1), front = wall(S0, T1, S0, T0), n = 12; F.rect(street, 0, low, street.l, FL, .02, dark).rect(front, 0, low, front.l, FL, .02, dark);
  for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => k * street.l / n), [p, q] = [under(S1 - a, T1), under(S1 - b, T1)]; F.quad(street(a, FL), street(b, FL), street(b, q), street(a, p), clear); F.bar(street, a - .03, FL, a + .03, p, -.05, .05, dark); for (let z = FL + 2.6; z < Math.min(p, q); z += 2.6) F.bar(street, a, z - .025, b, z + .025, -.04, .04, dark); }
  const m = [T1, 29, 27.4, 26.2, 25, 23.4, 21.6, 19.5, 17, T0]; for (let i = 0; i < m.length - 1; i++) { const [a, b] = [T1 - m[i], T1 - m[i + 1]], door = m[i] < 27.5 && m[i + 1] > 23.3, z0 = door ? FL + 3.2 : FL, c = Math.max(EDGE[0], m[i]), d = Math.max(EDGE[0], m[i + 1]); F.quad(front(a, z0), front(b, z0), front(b, under(S0, d)), front(a, under(S0, c)), clear); F.bar(front, a - .03, z0, a + .03, under(S0, c), -.05, .05, dark); if (!door) F.bar(front, a, FL + 3.17, b, FL + 3.23, -.04, .04, dark); }
  // a dark frame round the doors
  const D = box(44.4, 23, 47, 27.8), z = FL + 2.75; F.prism(D, z, FL + 3.25, dark, dark, true); for (const t of [23, 27.5]) F.prism(box(44.4, t, 47, t + .3), low, z, dark); for (const t of [24.4, 25.4, 26.4]) s.rod(pt(45.6, t, FL), pt(45.6, t, z), .03, steel, 5); F.flat(box(44.4, 23, 46.8, 27.8).map((p) => [...p, s.height(p) + .07]), dark); s.solid([pt(S0, 27.8), pt(S0, T1), pt(S1, T1), pt(S1, T0)], 42, false); s.solid([pt(S0, 23), pt(S0, T0)], 42, false);
  // what one sees inside, up to the floors of the tower
  const back = wall(S1 + 5.8, T0 + .05, S0, T0 + .05); F.rect(back, 0, low, back.l, 38, 0, oak).rect(back, 0, 38, back.l, FOOT, 0, stone); const mid = wall(60, T0 + .1, 52, T0 + .1); F.rect(mid, 0, FL, mid.l, FL + 3, 0, warm); for (let u = .3; u < 8; u += 2.6) F.block(mid, u, FL, u + 1.9, FL + 2.5, .01, .06, steel); F.rect(wall(S1, T0, S1, T1), 0, low, T1 - T0, 34, 0, stone).rect(wall(S1 - .1, T1, S1 - .1, T0), 0, FL, T1 - T0, 34, 0, stone);
  s.box(...pt(62.6, 18.4), FL, 5, .9, 1.1, oak, A); for (const [x, t] of [[49.6, 28.8], [55.4, 28.8], [61.2, 28.8]]) { s.box(...pt(x + 2, t), FL, 4.4, 1.8, .7, concrete, A); s.tree(...pt(x + 1.6, t), 5.2 + rnd(x) * .9, 1.7, 0, FL + .6); for (let i = 0; i < 7; i++) s.shrub(...pt(x + .3 + i * .58, t + (rnd(i, x) - .5)), FL + .65, .36, .5 + rnd(i, x, 2) * .3); for (const o of [.6, 3.4]) { const [p, q] = pt(x + o, t - 2.2); s.kit.cyl(.12, .34, .42, 9, cloth, p, FL + .5, -q); s.kit.cyl(.22, .05, .3, 6, steel, p, FL + .15, -q); } }
  s.lamp(...pt(54, 24), FL, 5, { reach: 12, power: .9, glow: false }).lamp(...pt(64, 24), FL, 4, { reach: 11, power: .9, glow: false });
}

// The restaurant's glass room under the wooden roof, its hedge, and the lift house at the corner of the two streets
function corner(s, F) {
  const [S0, S1, T0, T1] = [12.6, 42, 15.6, 19.3], g = Math.max(...[[S0, T1], [S1, T1], [S0, T0]].map((p) => s.height(pt(...p)))) + .08, w = wall(S1, T1, S0, T1), hi = 36.5, lo = g + 2.85, glow = [];
  F.flat(box(S0, T0, S1, T1).map((p) => [...p, g]), floor); F.quad(pt(S1, T1 + .5, lo + .2), pt(S0, T1 + .5, lo + .2), pt(S0, T0, hi), pt(S1, T0, hi), dark).quad(pt(S1, T0, hi - .1), pt(S0, T0, hi - .1), pt(S0, T1 + .5, lo + .1), pt(S1, T1 + .5, lo + .1), dark); F.block(w, -.1, lo, w.l + .1, lo + .42, -.1, .12, orange).rect(w, 0, g, w.l, lo, 0, clear); const n = 14;
  for (let i = 0; i <= n; i++) F.bar(w, Math.min(w.l - .06, i * w.l / n), g, Math.min(w.l, i * w.l / n + .06), lo, -.05, .05, steel); for (const [a, b] of [[wall(S0, T1, S0, T0), 0], [wall(S1, T0, S1, T1), 1]]) F.quad(a(0, g), a(a.l, g), a(a.l, b ? lo : hi), a(0, b ? hi : lo), clear);
  s.solid(box(S0, T0, S1, T1), hi); for (let i = 0; i < n; i++) { const [x, y] = pt(S0 + 1.1 + i * 2.08, T0 + 2.1); s.kit.cyl(.42, .42, .05, 10, cloth, x, g + .75, -y); s.kit.cyl(.2, .04, .72, 6, steel, x, g + .37, -y); for (const o of [-.75, .75]) { const [p, q] = pt(S0 + 1.1 + i * 2.08 + o, T0 + 2.1); s.box(p, q, g + .42, .42, .42, .07, dark, A).box(p, q, g, .3, .3, .42, dark, A); } if (i % 2) { const z = g + 2.35; s.kit.ball(.2, bulb, x, z, -y, 8); glow.push([x, y, z]); } }
  s.sparks(glow, { c: '#ffb866', size: .8, power: .8 }); for (let x = S0 + .2; x < S1 - 1.8; x += 2.45) { const [p, q] = pt(x + 1.05, T1 + 1.25); s.box(p, q, s.height([p, q]), 2.1, .6, .55, dark, A); for (let i = 0; i < 4; i++) s.shrub(...pt(x + .3 + i * .5, T1 + 1.25), s.height([p, q]) + .45, .34, .6); }
  const L = box(-3.5, 22.5, -.9, 25.3), z = s.height(pt(-2, 24)); for (const f of [wall(-3.5, 22.5, -.9, 22.5), wall(-.9, 22.5, -.9, 25.3), wall(-.9, 25.3, -3.5, 25.3), wall(-3.5, 25.3, -3.5, 22.5)]) { F.rect(f, 0, z - .2, f.l, 36.7, 0, clear); for (const u of [.04, f.l / 2, f.l - .04]) F.bar(f, u - .04, z - .2, u + .04, 36.7, -.04, .04, dark); F.bar(f, 0, z + 2.3, f.l, z + 2.4, -.04, .05, dark); } F.prism(L, 36.7, 37, dark, dark, true); F.prism(box(-2.9, 23.1, -1.5, 24.7), z - .1, z + 2.4, steel, steel); s.solid(L, 37);
}
