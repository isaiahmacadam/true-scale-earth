// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street level of the Labour Temple at 411 Dunsmuir Street: grey marble piers with their brackets, the entrance between two Ionic columns with the name
// cut into the stone above it, the carved tablets with lanterns, shop windows with rooms behind them, black awnings.
// Source: measured in three openly licensed photos of 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the rooms. The three businesses are real kinds of business at these doors (City list of 2026), their names here are our own.
// 3D made with: Claude Opus 5.6
import { frame as between, rnd } from '../../../../src/world/front.js';
import { FINISH } from '../../../../src/world/site.js';
import { column, lathe, scrolls } from '../../../../src/world/classical.js';
import { mould, rib, segment, wall } from '../../../../src/world/gothic.js';
import { room } from '../../../../src/world/lobby.js';
import { neon } from '../../../../src/world/oldfront.js';
import { sheetOn, wash } from '../../../../src/world/wash.js';
import { NO, caps, make, words } from './hotels-parts.js';
import { alley, black, corner, D, dark, dunsmuir, frame, groove, homer, iron, marble, outline, plinth, pt, R, smooth, tan, W, white } from './labour-parts.js';

const f = dunsmuir, TOP = 34.23, FLOOR = 30.15, wood = { c: '#7d4425', r: .5 }, leaf = { c: '#20262a', r: .1, m: .25 }, maroon = { c: '#6d2a26', r: .6 }, beige = { c: '#d8c39c', r: .6 }, lit = { c: '#f2ead6', r: .5, glow: .35 }, amber = { c: '#ffc56b', r: .4, glow: 1 }, red = { c: '#d8342a', r: .5, glow: .5 }, leafy = { c: '#8fb56a', r: .6, glow: .15 }, cloth = { c: '#1a1b1e', r: .95 }, under = { c: '#101113', r: .95 };
const carpet = { c: '#4a332a', r: .9 }, plank = { c: '#7d6248', r: .55, finish: FINISH.boards }, clay = { c: '#6e4636', r: .85, finish: FINISH.brick, glow: .03 }, cream = { c: '#c2a67f', r: .85, glow: .045 }, ceiling = { c: '#5a4a3b', r: .9, glow: .06 }, seat = { c: '#5b2d28', r: .7 }, table = { c: '#8a6240', r: .45, glow: .05 };
const PIERS = [[f, [[R, 1.1], [4.34, 5.18], [8.22, 8.86], [12.16, 12.75], [23.89, 24.53], [27.81, 28.41], [31.46, 32.26], [35.5, W - R]]], [homer, [[R, 1.13], [4.14, 4.7], [7.71, 8.36], [11.25, 11.95], [14.64, 15.41], [18.38, 19.11], [21.74, D]]], [alley, [[-4.53, -3.87], [-.9, -R]]]];

function pier(F, s, w, a, b) {
  const e = [a === R || b === -R || b === W - R, false], round = a === R || a === W - R || b === -R || b === W - R, g = s.height(w((a + b) / 2, 0, .2).slice(0, 2)) - .35, m = round ? (a === R ? b - .3 : b === W - R || b === -R ? a + .3 : (a + b) / 2) : (a + b) / 2, foot = g + .35 < 29.6 ? g + 1.35 : 30.55;
  F.block(w, a, g, b, TOP + .02, -.36, .03, marble, { top: false, under: false, back: true }).block(w, round && a === R ? a : a - .05, g, round && b !== m && (b === W - R || b === -R) ? b : b + .05, foot, -.1, .1, marble, { back: false, under: false }); if (F.far) return e;
  // the bracket under the cornice, with three grooves
  F.block(w, m - .24, 34.3, m + .24, 34.92, .04, .15, smooth, NO).block(w, m - .3, 34.92, m + .3, 35.06, .04, .22, smooth, NO); F.fine(() => { for (const x of [-.14, 0, .14]) F.rect(w, m + x - .022, 34.36, m + x + .022, 34.7, .155, groove); for (const z of [31.42, 32.55, 33.68]) F.rect(w, a, z, b, z + .016, .034, groove); });
}
// the marble itself: piers, round corners, beam and cornice
function stonework(F, s) {
  for (const [w, l] of PIERS) for (const [a, b] of l) pier(F, s, w, a, b); for (const k of [0, 1]) { const foot = k ? 28.9 : 29.3; corner(F, k, foot, TOP + .02, .03, marble); corner(F, k, foot, 30.55, .1, marble); if (!F.far) F.fine(() => { for (const z of [31.42, 32.55, 33.68]) corner(F, k, z, z + .016, .034, groove); }); }
  const p = outline(F, { steps: false, from: 4.53 }), end = (w, u, e) => { const v = [w(u, TOP, -.3), w(u, TOP, .06), w(u, 35.3, .06), w(u, 35.3, -.3)]; F.quad(...(e ? v : v.reverse()), marble); };
  F.cornice(p, F.far ? [[-.36, TOP], [.05, TOP], [.05, 35.05], [.35, 35.12], [.35, 35.27], [0, 35.33]] : [[-.36, TOP], [.05, TOP], [.05, 34.41], [.085, 34.43], [.085, 34.49], [.04, 34.52], [.04, 35.0], [.1, 35.03], [.13, 35.08], [.3, 35.1], [.35, 35.15], [.35, 35.24], [.31, 35.28], [0, 35.335]], marble, { closed: false }); end(alley, -4.53, 1); end(homer, D, 0);
}
// A room with several glass sides: pts [x, n] counter-clockwise, `open`: the edges that are glass. Tables, benches and hanging lamps
function den(F, s, pts, open, z0, z1, id, { deck = carpet, walls = clay, tables = [], lamps = [] } = {}) {
  if (F.part === 'fine') return; const p = pts.map((q) => pt(...q)); F.flat(p.map((q) => [...q, z0]), deck).flat(p.map((q) => [...q, z1]), ceiling, false); p.forEach((a, i) => { if (open.includes(i)) return; const w = between(p[(i + 1) % p.length], a); F.rect(w, 0, z0, w.l, z1, 0, i % 2 ? walls : cream); });
  if (F.far) return; const hang = lamps.map(([x, n, z = 32.6]) => [...pt(x, n), z]); s.sparks(hang, { c: '#ffc985', size: .6, power: .6 }); for (const [x, y, z] of hang) { s.kit.rod([x, z1, -y], [x, z + .1, -y], .01, iron, 4); s.kit.rod([x, z - .14, -y], [x, z + .1, -y], .1, amber, 8); }
  const w0 = f.a; for (const [x, n, k = 1] of tables) { const [a, b] = pt(x, n); s.box(a, b, z0 + .7, .7, .7, .05, table, w0); s.box(a, b, z0, .08, .08, .7, iron, w0); for (const e of [-1, 1]) { const [c, d] = pt(x + (k ? e * .72 : 0), n + (k ? 0 : e * .72)); s.box(c, d, z0, .42, .46, .46, seat, w0); const [g, h] = pt(x + (k ? e * .94 : 0), n + (k ? 0 : e * .94)); s.box(g, h, z0 + .4, k ? .06 : .44, k ? .44 : .06, .55, seat, w0); } }
}
// a shop window over its closed foot: frame, one or two uprights and a rail
function sash(F, w, a, b, g, z0, posts, d = -.3) {
  F.block(w, a, g - .4, b, z0, d - .05, d + .2, plinth, { ends: false, back: false, under: false }); if (F.far) return; F.bar(w, a, z0, b, z0 + .1, d, d + .24, frame).bar(w, a, TOP - .12, b, TOP, d - .02, d + .12, frame).bar(w, a, 33.08, b, 33.2, d - .02, d + .1, frame); for (const u of [a + .06, ...posts, b - .06]) F.bar(w, u - .06, z0 + .1, u + .06, TOP - .12, d - .02, d + .11, frame);
}
const pane = (F, s, w, a, b, z0, d = -.3) => { if (F.far) return F.rect(w, a, z0, b, TOP, d, leaf); if (F.part !== 'fine') s.panel(w(a, z0, d), w(b, z0, d), w(b, TOP, d), w(a, TOP, d), { c: '#a9c4c8' }, s.glass); };
function doors(F, w, u, z, wide, high, d, st) { const h = wide / 2; for (const x of [u, u + h]) { for (const q of [[x + .01, z, x + .15, z + high], [x + h - .15, z, x + h - .01, z + high], [x + .15, z, x + h - .15, z + .28], [x + .15, z + high - .16, x + h - .15, z + high]]) F.block(w, ...q, d, d + .06, st, { back: false }); F.rect(w, x + .15, z + .28, x + h - .15, z + high - .16, d + .02, leaf); } F.fine(() => { for (const x of [-.1, .1]) F.s.rod(w(u + h + x, z + .85, d + .12), w(u + h + x, z + 1.35, d + .12), .016, iron, 5); }); }
// an awning: black cloth from the beam out over the sidewalk. Gives back the frame of its slope for letters: metres along the wall, up the cloth, out of it
function awning(F, w, a, b, z1 = TOP - .04, z0 = 32.97, out = 1) {
  const t = .07, h = z1 - z0, L = Math.hypot(out - t, h); F.quad(w(a, z0, out), w(b, z0, out), w(b, z1, t), w(a, z1, t), cloth); if (!F.far) { F.quad(w(b, z0, out - .05), w(a, z0, out - .05), w(a, z1 - .06, t), w(b, z1 - .06, t), under).quad(w(a, z0, out - .05), w(b, z0, out - .05), w(b, z0, out), w(a, z0, out), under); }
  for (const [u, e] of [[a, 0], [b, 1]]) { const v = [w(u, z0, t), w(u, z0, out), w(u, z1, t)]; F.tri(...(e ? v : [v[0], v[2], v[1]]), cloth); const k = u + (e ? -.05 : .05), i = [w(k, z0, t), w(k, z0, out - .06), w(k, z1 - .08, t)]; if (!F.far) F.tri(...(e ? [i[0], i[2], i[1]] : i), under); }
  return (u, z, d = 0) => w(u, z0 + z * h / L + d * (out - t) / L, out - z * (out - t) / L + d * h / L);
}
const oval = (F, w, m, z, rx, rz, d0, d1, st) => F.shape(w, Array.from({ length: 28 }, (_, i) => [m + Math.cos(i / 14 * Math.PI) * rx, z + Math.sin(i / 14 * Math.PI) * rz]), d0, d1, st);
function dot(F, w, m, z, big, d = .012) { if (F.far) return; F.fine(() => { if (big) { oval(F, w, m, z, .66, .52, 0, d, maroon); oval(F, w, m, z, .56, .43, d, d + .006, cloth); } caps(F, w, 'THE BEIGE DOT', m, z - .13, .25, d + (big ? .012 : 0), lit, { deep: .012, w: .72 }); oval(F, w, m, z + (big ? .27 : .36), .1, .1, big ? d + .006 : 0, big ? d + .012 : d, beige); }); }

function dunsmuirSide(F, s) {
  const G = (u) => s.height(pt(u, -.3)), low = (a, b) => Math.min(G(a), G(b)), eat = (a, b, z) => pane(F, s, f, a, b, z);
  // the lunch place and the restaurant are one long room each, behind all their windows
  den(F, s, [[5, .3], [14.55, .3], [15.9, 1.8], [15.9, 4.8], [5, 4.8]], [0, 1], FLOOR, TOP, 2, { deck: plank, walls: cream, tables: [[9.7, 1.4], [11.4, 1.5, 0], [13.5, 1.5], [12.6, 3.4], [9.2, 3.5]], lamps: [[9.7, 1.4], [11.4, 1.5], [13.5, 1.5], [14.6, 2.9], [6.8, 2.6], [12.6, 3.4]] });
  den(F, s, [[20.75, 1.8], [22.1, .3], [W - .3, .3], [W - .3, 21.8], [31.8, 21.8], [31.8, 4.8], [20.75, 4.8]], [0, 1, 2], FLOOR, TOP, 4, { tables: [[23, 1.5], [25.2, 1.4, 0], [27, 1.5], [33.2, 1.4, 0], [35.1, 1.5], [35.1, 3.2], [35.1, 5.6], [35.1, 7], [35.1, 9.1], [35.1, 10.4], [35.1, 16.2], [35.1, 17.7], [35.1, 20.2]], lamps: [[22.4, 1.7], [22.9, 2.3, 32.4], [23.3, 1.3, 32.8], [25.2, 1.4], [27, 1.5], [26.2, 3.2, 32.8], [30, 2], [33.2, 1.4], [35.2, 1.5], [33.6, 3], [35.1, 5.6], [34.6, 6.4, 32.8], [35.1, 7], [35.1, 9.1], [34.5, 9.9, 32.8], [35.1, 10.4], [34.8, 12.8, 32.3], [35.0, 13.4, 32.7], [35.1, 16.2], [35.1, 17.7], [34.4, 17, 32.8], [35.1, 20.2]] });
  // 425: the café at the lane
  pane(F, s, f, 1.1, 4.34, 31.34); sash(F, f, 1.1, 4.34, low(1.1, 4.34), 31.34, [2.7]); pane(F, s, alley, -3.8, -.9, 31.1); sash(F, alley, -3.87, -.9, 29.5, 31.1, [-2.35]);
  den(F, s, [[.3, .3], [4.34, .3], [4.34, 3.9], [.3, 3.9]], [0, 3], FLOOR, TOP, 1, { deck: plank, walls: cream, tables: [[1.7, 1.3], [3.3, 1.6, 0]], lamps: [[1.7, 1.3], [3.3, 1.6], [2.5, 2.9]] });
  // 415: door and window of the lunch place
  eat(5.18, 8.22, G(6.7) + .04); if (!F.far) { doors(F, f, 5.75, G(6.7) + .04, 1.7, 2.35, -.24, dark); for (const [a, b] of [[5.18, 5.72], [7.48, 8.22]]) F.block(f, a, G(6.7) - .4, b, 31.34, -.35, -.14, plinth, { back: false, under: false }); }
  eat(8.86, 12.16, 31.34); sash(F, f, 8.86, 12.16, low(8.86, 12.16), 31.34, [10.5]);
  // the two windows beside the entrance bend back towards it
  for (const [flip, w0, w1] of [[0, 12.75, 14.55], [1, 22.1, 23.89]]) {
    const i = flip ? 20.75 : 15.9, e = flip ? w0 : w1, b = flip ? between(pt(i, 1.8), pt(e, .3)) : between(pt(e, .3), pt(i, 1.8)); pane(F, s, f, w0, w1, 31.34); sash(F, f, w0, w1, low(w0, w1), 31.34, []); pane(F, s, b, 0, b.l, 31.34, 0); sash(F, b, 0, b.l, 30.2, 31.34, [], 0); for (const [o, g, z0, z1, st] of [[.2, -.1, 29.4, 31.34, plinth], [.11, -.19, 31.34, TOP, frame]]) { const p = (z) => f(e, z, g), q = (z) => b(flip ? b.l : 0, z, o), [l, r] = flip ? [q, p] : [p, q]; F.quad(l(z0), r(z0), r(z1), l(z1), st); }
  }
  // 405: the restaurant round the corner
  eat(24.53, 27.81, 31.34); sash(F, f, 24.53, 27.81, low(24.5, 27.8), 31.34, [26.2]); const z = G(29.9) + .04; eat(28.41, 31.46, z); if (!F.far) { doors(F, f, 29.0, z, 1.86, 2.3, -.24, wood); for (const [a, b] of [[28.41, 28.96], [30.9, 31.46]]) F.block(f, a, z - .4, b, 31.34, -.35, -.14, plinth, { back: false, under: false }); }
  pane(F, s, f, 32.26, 35.59, 31.34); sash(F, f, 32.26, 35.59, low(32.26, 35.59), 31.34, [33.9]);
  // the entrance: two columns, behind them a wall with a low arch, doors of dark metal and a fan of bars over them
  if (F.far) F.rect(f, 15.9, 29.6, 20.75, TOP, -1.8, smooth).rect(f, 17, 30.3, 19.7, 33.5, -1.75, leaf); else {
    const o = segment(18.325, 1.515, 30.35, 32.99, .77, 9), q = (l, z) => l.map((p) => [...pt(...p), z]); wall(F, f, 15.9, 20.75, 30.3, TOP, [[o, 0]], smooth, -1.8); mould(F, f, o, [[.2, -1.8], [.2, -1.72], [.13, -1.69], [.05, -1.72], [0, -1.8], [0, -2.1]], smooth); if (F.part !== 'fine') room(F, s, f, 16.85, 19.8, 30.35, 33.78, { d: -2.08, deep: 4.5, kind: 'lobby', bar: black, doors: [17.195], id: 411 });
    F.bar(f, 16.8, 32.84, 19.85, 33.04, -2.08, -1.94, black); F.fine(() => { for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI; rib(F, f, [[18.325 - Math.cos(a) * .32, 33.04 + Math.sin(a) * .14], [18.325 - Math.cos(a) * 1.5, 33.02 + Math.sin(a) * .74]], .035, -2.08, -2.0, black); } });
    F.flat(q([[15.9, .34], [20.75, .34], [20.75, 2.1], [15.9, 2.1]], 30.35), smooth).flat(q([[16.75, 0], [19.85, 0], [19.85, .36], [16.75, .36]], 30.18), smooth).rect(f, 15.9, 29.6, 20.75, 30.35, -.34, smooth).rect(f, 16.75, 29.6, 19.85, 30.18, 0, smooth); F.flat(q([[14.5, .25], [22.15, .25], [22.15, 2.0], [14.5, 2.0]], TOP + .005), smooth, false);
    const [x, y] = pt(18.325, 1.0); F.fine(() => { F.s.rod([x, y, TOP], [x, y, 33.75], .012, iron, 5); lathe(F, [x, y], [[.02, 33.8], [.15, 33.68], [.16, 33.3], [.05, 33.18]], { c: '#e9d3a0', r: .4, glow: .7 }, { sides: 6 }); });
  }
  for (const u of [16.4, 20.2]) column(F, f, u, -.37, 30.22, TOP, .345, smooth, { flutes: 0, capital: .44, foot: marble, order: (F, f, u, d, z0, z1, r) => scrolls(F, f, u, d, z0, z1, r * .92, tan) }).block(f, u - .5, 29.5, u + .5, 30.24, -.87, .1, marble, { back: true, under: false });
  for (const u of [16.4, 20.2]) if (!F.far) { F.block(f, u - .24, 34.3, u + .24, 34.92, .04, .15, smooth, NO).block(f, u - .3, 34.92, u + .3, 35.06, .04, .22, smooth, NO); F.fine(() => { for (const x of [-.14, 0, .14]) F.rect(f, u + x - .022, 34.36, u + x + .022, 34.7, .155, groove); }); }
  F.fine(() => { caps(F, f, 'LABOR TEMPLE', 18.3, 34.63, .25, .042, groove, { deep: .003, w: .74, gap: .2 }); });
  // carved tablets with a lantern each
  for (const u of [16.4, 20.2]) { if (F.far) continue; F.shape(f, [[-.26, 35.4], [.26, 35.4], [.26, 36.28], [.36, 36.42], [.46, 36.46], [.46, 36.86], [.34, 36.98], [.3, 37.16], [-.3, 37.16], [-.34, 36.98], [-.46, 36.86], [-.46, 36.46], [-.36, 36.42], [-.26, 36.28]].map(([x, z]) => [u + x, z]), 0, .09, tan); const c = f(u, 0, .72); F.fine(() => {
    F.block(f, u - .17, 35.7, u + .17, 36.2, .09, .12, tan, NO); F.s.rod(f(u, 36.3, .08), f(u, 36.3, .72), .025, iron, 6); F.s.rod(f(u, 36.05, .08), f(u, 36.29, .5), .018, iron, 5); F.s.rod(f(u, 36.3, .72), f(u, 36.5, .72), .03, iron, 6);
    lathe(F, c, [[.03, 36.44], [.1, 36.5], [.12, 36.56]], iron, { sides: 6 }); lathe(F, c, [[.12, 36.56], [.2, 37.06]], { c: '#e8d5a6', r: .35, glow: .85 }, { sides: 6 }); lathe(F, c, [[.24, 37.05], [.25, 37.09], [.14, 37.24], [.06, 37.34], [.025, 37.38], [.02, 37.54]], iron, { sides: 6 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; F.s.rod([c[0] + Math.cos(a) * .12, c[1] + Math.sin(a) * .12, 36.56], [c[0] + Math.cos(a) * .205, c[1] + Math.sin(a) * .205, 37.07], .012, iron, 4); } }); }
  const cafe = awning(F, f, 1.0, 4.42), lunch = awning(F, f, 5.05, 8.3); awning(F, f, 8.75, 12.25); dot(F, awning(F, f, 24.42, 27.9), 26.15, .72, false); dot(F, awning(F, f, 28.3, 31.55), 29.93, .72, true); dot(F, awning(F, f, 32.12, 35.62), 33.88, .72, false);
  F.fine(() => { caps(F, cafe, 'GG COFFEYY', 2.7, .5, .27, .012, red, { deep: .012, w: .72 }); words(F, lunch, '415', 6.67, .4, .2, .012, white, 1.3); words(F, f, 'BIG LEAF ENERGY', 10.5, 31.75, .15, -.28, lit, 1.5); words(F, f, 'BIG LEAF ENERGY', 13.65, 31.75, .13, -.28, lit, 1.5); words(F, f, 'SALAD, BUT CONFIDENT', 10.5, 31.56, .08, -.28, lit, 1.3); words(F, f, 'BREAKFAST', 34.75, 32.3, .2, -.28, lit, 1.6); words(F, f, 'ALL AFTERNOON', 34.75, 32.08, .12, -.28, lit, 1.5);
    F.block(f, 1.62, 32.4, 2.42, 32.42, -.3, -.29, iron, NO); const x = pt(1.9, -1.15), a = f.a + .3, y = s.height(x); for (const e of [-1, 1]) { const k = (u, z, d) => { const o = e * (.05 + (1 - z / .95) * .22) + e * d; return [x[0] + Math.cos(a) * u * e * 1 + Math.sin(a) * o, x[1] + Math.sin(a) * u * e - Math.cos(a) * o, y + z]; }; F.quad(k(-.3, 0, 0), k(.3, 0, 0), k(.3, .95, 0), k(-.3, .95, 0), under); words(F, k, 'GG', 0, .55, .22, .006, red, 2.2); words(F, k, 'OPENN', 0, .28, .13, .006, white, 1.8); } });
}
function homerSide(F, s) {
  const w = homer, G = (n) => s.height(pt(W + .3, n)), BAYS = [[1.13, 4.14], [4.7, 7.71], [8.36, 11.25], [11.95, 14.64], [15.41, 18.38], [19.11, 21.74]]; BAYS.forEach(([a, b], i) => {
    const g = Math.min(G(a), G(b)), door = i === 3, z = door ? G(13.2) + .04 : FLOOR; pane(F, s, w, a, b, door ? z : 31.25);
    if (door) { if (!F.far) { doors(F, w, 12.24, z, 1.91, 2.3, -.24, wood); F.bar(w, a, z + 2.3, b, z + 2.46, -.3, -.12, frame); for (const [p, q] of [[a, 12.2], [14.2, b]]) F.block(w, p, z - .4, q, z + .5, -.35, -.14, plinth, { back: false, under: false }); } } else sash(F, w, a, b, g, 31.25, [(a + b) / 2]);
    dot(F, awning(F, w, a - .12, b + .1), (a + b) / 2, .72, i % 2 === 0);
  });
  if (F.far) return; F.fine(() => { neon(s, (u, z) => w(u, z, -.24), 'OPEN', 1.32, 31.55, .2, { c: '#ff4a3a', r: .3, glow: 1 }); const q = [[1.32, 31.48], [2.0, 31.48]]; F.s.rod(w(...q[0], -.24), w(...q[1], -.24), .008, { c: '#4a78ff', r: .3, glow: 1 }, 5); words(F, w, 'BURGERS', 3.4, 32.2, .16, -.28, lit, 1.7); words(F, w, 'WITH A', 3.4, 32.0, .1, -.28, lit, 1.5); words(F, w, 'SECRET', 3.4, 31.8, .16, -.28, lit, 1.7); });
  // the sign that hangs out over the corner
  const c = [W - R + Math.SQRT1_2 * R, R - Math.SQRT1_2 * R], out = (k) => pt(c[0] + k * Math.SQRT1_2, c[1] - k * Math.SQRT1_2), a = out(0), b = out(2.4);
  for (const z of [37.32, 36.02]) F.s.rod([...a, z], [...out(1.0), z], .03, iron, 6); for (const [g, m] of [[between(a, b), 1.32], [between(b, a), 1.08]]) { oval(F, g, m, 36.68, .82, .74, 0, .07, beige); oval(F, g, m, 36.68, .77, .69, .07, .08, maroon); oval(F, g, m, 36.72, .52, .46, .08, .09, beige); F.block(g, m - .98, 36.46, m + .98, 36.9, 0, .11, dark, { back: false }); F.block(g, m - .62, 35.6, m + .62, 35.86, 0, .06, dark, { back: false }); F.fine(() => { caps(F, g, 'THE BEIGE DOT', m, 36.57, .22, .11, lit, { deep: .012, w: .56, gap: .14 }); words(F, g, 'SINCE LUNCH', m, 35.67, .12, .065, lit, 1.5); }); }
}
export function base(s) {
  const lamps = [16.4, 20.2].map((u) => ({ at: f(u, 36.85, .72), c: '#ffc47a', power: .28 })); wash(s, [[sheetOn(f, 13.2, 35.42, 23.4, 39.6, .035), 26, 12, lamps]], { veil: .4 });
  for (const [w, u, z, d, power, reach] of [[f, 16.4, 36.8, .72, .4, 9], [f, 20.2, 36.8, .72, .4, 9], [f, 18.3, 33.4, -.8, .3, 6], [f, 29.9, 32.6, .5, .4, 6], [f, 6.7, 32.6, .5, .35, 5], [homer, 13.2, 32.4, .5, .4, 6]]) { const p = w(u, z, d); s.lamp(...p, z - s.height(p.slice(0, 2)), { reach, power, glow: false }); }
}
export const parts = [make([...pt(18.3, 4), 32], 20, stonework), make([...pt(18.3, 1), 32], 19, dunsmuirSide), make([...pt(W, 11.4), 32], 13, homerSide)];
