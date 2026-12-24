// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Engine 374: the black steam locomotive that pulled the first passenger train across Canada into Vancouver on 23 May 1887
// (source: wcra.org/engine-374, read 2026-12-23). It stands indoors at the roundhouse in Yaletown.
// Photos on Wikimedia Commons, looked at 2026-12-24: "CPR Steam engine No 374 2011.jpg", Nils Öberg, and "Canadian steam.jpg": funnel chimney,
// square headlamp, bell, two domes, wide cowcatcher, four small and four big wheels with white rims, cab.
// Guessed: the tender and its number in gold, all sizes, from the wheels in the photos (big ones taken as 1.6 m) and the length of the pavilion. 3D made with: Claude Opus 5.6
import { letters, textWidth } from '../../../src/world/oldfront.js';

const black = { c: '#17181a', r: .32, m: .35 }, soot = { c: '#232426', r: .6, m: .2 }, iron = { c: '#3a3c3f', r: .4, m: .6 }, rim = { c: '#dedcd2', r: .6 }, gold = { c: '#c9a03a', r: .4, m: .5, glow: .05 }, brass = { c: '#b88a3a', r: .25, m: .8 }, red = { c: '#7d2320', r: .7 }, lens = { c: '#e9dca6', r: .15, glow: .5 }, dark = { c: '#0f1215', r: .1, m: .4 }, coal = { c: '#1a1a1b', r: .95 };
const { PI, cos, sin, hypot } = Math;

// F takes the shapes; `tip` is the nose on the rails, `go` the direction it looks in; x runs back from the nose, y to its left
export function engine(F, tip, go) {
  const P = (x, y, z) => [tip[0] - go[0] * x - go[1] * y, tip[1] - go[1] * x + go[0] * y, tip[2] + z];
  // four corners, turned so that they face away from `from`
  const q = (a, b, c, d, from, st) => { const u = [0, 1, 2].map((k) => c[k] - a[k]), v = [0, 1, 2].map((k) => d[k] - b[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = [0, 1, 2].reduce((s, k) => s + n[k] * ((a[k] + b[k] + c[k] + d[k]) / 4 - from[k]), 0); if (o > 0) F.quad(a, b, c, d, st); else F.quad(d, c, b, a, st); };
  const box = (x0, y0, z0, x1, y1, z1, st) => { const m = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c = (i, j, k) => P(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0); for (const [a, b, d, e] of [[[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]]) q(c(...a), c(...b), c(...d), c(...e), m, st); };
  // a bar between two points
  const rod = (a, b, r, st) => { const A = P(...a), B = P(...b), l = hypot(...A.map((v, k) => B[k] - v)), d = A.map((v, k) => (B[k] - v) / l), h = Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = (u) => { const m = hypot(...u); return u.map((v) => v / m); }, e = n(cr(d, h)), f = cr(d, e), at = (Q, w) => Q.map((v, k) => v + (e[k] * cos(w) + f[k] * sin(w)) * r), m = A.map((v, k) => (v + B[k]) / 2); for (let i = 0; i < 5; i++) { const w = [i, i + 1].map((k) => k / 5 * 2 * PI); q(at(A, w[0]), at(A, w[1]), at(B, w[1]), at(B, w[0]), m, st); } };
  // turned shapes: along the engine (a boiler), upright (a chimney) or across it (a wheel); list of [place, radius]
  const turned = (list, spot, n, st) => { for (let k = 0; k < list.length - 1; k++) for (let i = 0; i < n; i++) { const w = [i, i + 1].map((j) => j / n * 2 * PI), [[a, r], [b, t]] = [list[k], list[k + 1]], m = spot((a + b) / 2, 0, 0), into = Math.abs(a - b) < .001 ? spot(a + (list.flip ? 1 : -1) * (r > t ? 1 : -1), 0, 0) : m; q(spot(a, r, w[0]), spot(a, r, w[1]), spot(b, t, w[1]), spot(b, t, w[0]), into, st); } };
  const along = (z) => (a, r, w) => P(a, cos(w) * r, z + sin(w) * r), up = (x, y = 0) => (a, r, w) => P(x + cos(w) * r, y + sin(w) * r, a), over = (x, z, y0) => (a, r, w) => P(x + cos(w) * r, y0 + a, z + sin(w) * r);

  // wheels: a white rim, spokes, a hub
  const wheel = (x, r, side, spokes) => { const y = side * .72, n = r > .6 ? 24 : 16, o = side * .13, at = over(x, r + .02, y); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => k / n * 2 * PI), c = P(x, y, r); q(at(0, r, a), at(0, r, b), at(o, r, b), at(o, r, a), c, iron); for (const [r0, r1, st] of [[r * .91, r, rim], [r * .8, r * .91, black]]) { q(at(o, r0, a), at(o, r1, a), at(o, r1, b), at(o, r0, b), P(x, 0, r), st); q(at(0, r0, a), at(0, r1, a), at(0, r1, b), at(0, r0, b), P(x, side * 3, r), black); } } for (let i = 0; i < spokes; i++) { const w = i / spokes * 2 * PI; rod([x, y + o * .7, r + .02], [x + cos(w) * r * .82, y + o * .7, r + .02 + sin(w) * r * .82], r * .045, black); } turned([[-.02, r * .2], [side > 0 ? .2 : -.2, r * .2], [side > 0 ? .2 : -.2, 0]].map(([a, t]) => [a, t]), at, 8, soot); };
  for (const side of [1, -1]) { for (const x of [2.5, 4.25]) wheel(x, .4, side, 10); for (const x of [6.35, 8.85]) wheel(x, .8, side, 16); for (const x of [11.75, 13.1, 14.75, 16.1]) wheel(x, .42, side, 8);
    // cylinder, rods, running board, handrail, steps
    turned([[2.75, 0], [2.75, .34], [2.85, .36], [3.85, .36], [3.95, .34], [3.95, 0]], (a, r, w) => P(a, side * 1.06 + cos(w) * r, .98 + sin(w) * r), 14, black); box(2.8, side * 1.06 - .27, 1.3, 3.9, side * 1.06 + .27, 1.62, black);
    rod([3.95, side * 1.06, .98], [5.2, side * 1.06, .98], .035, iron); rod([5.2, side * 1.02, .98], [8.85, side * 1.02, .62], .06, iron); rod([6.35, side * .97, .6], [8.85, side * .97, .6], .055, iron); box(5, side * 1.06 - .1, .85, 5.35, side * 1.06 + .1, 1.12, iron); box(3.9, side * 1.06 - .05, 1.12, 5.7, side * 1.06 + .05, 1.18, iron);
    box(4.2, side * .72, 1.68, 8.5, side * 1.2, 1.74, black); rod([2.6, side * .74, 2.62], [8.4, side * .74, 2.62], .02, brass); rod([1.95, side * .75, 1.05], [2.75, side * .5, 1.95], .035, black); }
  // frame, boiler with its bands, smokebox door with the number
  box(1.95, -.42, .72, 10.6, .42, 1.1, soot); turned([[2.55, 0], [2.5, .3], [2.55, .62], [2.55, .74], [4.1, .74], [4.15, .7], [7.4, .74], [7.9, .82], [8.6, .82], [8.6, 0]], along(2.08), 20, black); for (const x of [2.57, 4.12, 5.2, 6.3, 7.4]) turned([[x, .765], [x + .06, .765]], along(2.08), 20, x > 4 ? iron : soot);
  const face = (r) => Array.from({ length: 16 }, (_, i) => P(2.43, cos(i / 8 * PI) * r, 2.08 + sin(i / 8 * PI) * r)); for (const [r, st, d] of [[.36, gold, 0], [.32, black, .02]]) { const p = face(r).map((v) => [v[0] + go[0] * d, v[1] + go[1] * d, v[2]]); for (let i = 0; i < 16; i++) q(P(2.43 - d, 0, 2.08), p[i], p[(i + 1) % 16], P(2.43 - d, 0, 2.08), P(5, 0, 2.08), st); }
  letters(F, (u, z, d) => P(2.41 - d, u - .001, z), '374', -textWidth('374', .22) / 2, 1.97, .22, .03, gold, 1.3);
  box(7.5, -.6, .95, 8.6, .6, 1.7, soot);
  // chimney like a funnel, square headlamp, bell, two domes, whistle
  turned([[2.75, .3], [2.95, .23], [3.55, .23], [3.62, .27], [4.22, .7], [4.34, .72], [4.4, .66], [4.5, .5], [4.5, 0]], up(3.35), 18, black); turned([[4.24, .725], [4.31, .735]], up(3.35), 18, iron);
  box(2.1, -.4, 2.82, 2.75, .4, 2.88, black); box(2.2, -.32, 2.9, 2.72, .32, 3.58, black); turned([[3.58, .3], [3.68, .16], [3.68, 0]], up(2.46), 8, black); { const at = (r, w) => P(2.185, cos(w) * r, 3.24 + sin(w) * r); for (let i = 0; i < 16; i++) { const [a, b] = [i, i + 1].map((k) => k / 8 * PI); q(at(0, 0), at(.25, a), at(.25, b), at(0, 0), P(4, 0, 3.24), lens); q(at(.25, a), at(.3, a), at(.3, b), at(.25, b), P(4, 0, 3.24), brass); } }
  turned([[2.98, .19], [3.04, .16], [3.22, .11], [3.28, 0]], up(4.35), 10, brass); for (const y of [-.24, .24]) rod([4.35, y, 2.75], [4.35, y, 3.3], .03, black); rod([4.35, -.24, 3.3], [4.35, .24, 3.3], .03, black);
  for (const [x, r] of [[5.25, .33], [6.65, .36]]) turned([[2.7, r + .1], [2.82, r], [3.2, r], [3.24, r + .05], [3.3, r + .05], [3.44, r * .5], [3.46, 0]], up(x), 14, black); rod([6.65, 0, 3.4], [6.65, 0, 3.78], .05, brass); rod([7.35, .15, 2.8], [7.35, .15, 3.25], .06, brass);
  // cab with a curved roof and windows
  const W = 1.32; for (const s of [1, -1]) { box(8.6, s * W, 1.5, 10.35, s * (W - .06), 2.32, black); for (const x of [8.6, 9.42, 10.25]) box(x, s * W, 2.32, x + .1, s * (W - .06), 3.25, black); box(8.6, s * W, 3.12, 10.35, s * (W - .06), 3.28, black); q(P(8.7, s * (W - .03), 2.32), P(9.42, s * (W - .03), 2.32), P(9.42, s * (W - .03), 3.12), P(8.7, s * (W - .03), 3.12), P(9, 0, 2.7), dark); letters(F, s > 0 ? (u, z, d) => P(8.8 + u, W + d, z) : (u, z, d) => P(10.1 - u, -W - d, z), '374', .4, 1.8, .24, .02, gold, 1.2); }
  box(8.6, -W, 1.5, 8.66, W, 3.3, black); box(8.6, -W, 1.42, 10.5, W, 1.52, soot); for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((k) => { const t = k / 4 - 1; return [t * 1.5, 3.62 - t * t * .34]; }); q(P(8.35, ...a), P(8.35, ...b), P(10.75, ...b), P(10.75, ...a), P(9.5, 0, 2), black); q(P(8.35, a[0], a[1] - .05), P(8.35, b[0], b[1] - .05), P(10.75, b[0], b[1] - .05), P(10.75, a[0], a[1] - .05), P(9.5, 0, 6), red); }
  for (const y of [-.75, .75]) box(8.56, y - .3, 2.45, 8.6, y + .3, 3.05, dark);
  // tender: tank, flared rim, coal, number in a gold ring
  box(11, -1.2, .82, 16.9, 1.2, 1.12, soot); box(11.1, -1.25, 1.12, 16.8, 1.25, 2.42, black); for (const s of [1, -1]) { q(P(11.1, s * 1.25, 2.42), P(16.8, s * 1.25, 2.42), P(16.8, s * 1.42, 2.62), P(11.1, s * 1.42, 2.62), P(14, 0, 2), black); q(P(11.1, s * 1.23, 2.42), P(16.8, s * 1.23, 2.42), P(16.8, s * 1.4, 2.62), P(11.1, s * 1.4, 2.62), P(14, s * 5, 2.5), soot); const f = s > 0 ? (u, z, d) => P(12.7 + u, 1.25 + d, z) : (u, z, d) => P(15.1 - u, -1.25 - d, z); letters(F, f, '374', 1.2 - textWidth('374', .62) / 2, 1.45, .62, .03, gold, 1.3); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const h = (a, b) => 2.42 + (a > 0 && a < 6 && b > 0 && b < 4 ? .35 + .16 * sin(a * 7 + b * 5) : .02), v = (a, b) => P(11.2 + a * .62, -1.1 + b * .55, h(a, b)); q(v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1), P(13, 0, -4), coal); }
  // buffer beam and the slatted cowcatcher
  box(1.8, -1.3, .78, 2.05, 1.3, 1.12, black); for (let i = 0; i <= 14; i++) { const t = i / 7 - 1, y = t * 1.25; rod([1.8, y * .92, 1.02], [.12 + Math.abs(t) * 1.35, y, .16], .035, black); } for (const s of [1, -1]) rod([.05, 0, .14], [1.5, s * 1.3, .14], .06, black); rod([1.5, -1.3, .14], [1.5, 1.3, .14], .05, black); rod([1.8, 0, 1.08], [.3, 0, .3], .05, iron);
  for (const s of [1, -1]) rod([1.9, s * 1.1, 1.12], [1.9, s * 1.1, 1.55], .02, brass);
  // rails under it
  for (const s of [1, -1]) box(-.6, s * .72 - .04, -.13, 17.4, s * .72 + .04, .02, iron);
}
