// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Minoru Chapel in Minoru Park: the white wooden church of 1891, moved here in 1967, with its shingled spire. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan of 2016, the same in the provincial scan of 2024: where every roof stands, its ridge and its
// slope, the tower and the tip of the spire (20.1 m), the ground, which falls away behind the church, and the flower beds.
// From photos on Wikimedia Commons, taken 2006-05-16, 2012 and 2013-07-17 (links in ../landmarks.json): lapped white boards and
// shingles of a pale green yellow in the gables, the large windows of three lancets below diamonds, the round windows, the two doors of the
// tower, the open belfry with its rails, the eight-sided spire, the ramp to the back door, the fences around the flower beds.
// Guesses: all colours, the thickness of trims, the side towards the big trees (east), which no photo shows, and what the vane looks like.
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -556, y: 154, radius: 30 };

const T = Math.atan2(-.8641, .5033), white = { c: '#e9e9e4', r: .7 }, boards = { c: '#e4e5e0', r: .75, finish: FINISH.boards }, scales = { c: '#dcdfbf', r: .85, finish: FINISH.shingles }, skirt = { c: '#d3d9bd', r: .85 }, concrete = { c: '#a5a199', r: .9, finish: FINISH.concrete };
const roof = (t) => ({ c: '#5b493c', r: .95, finish: FINISH.shingles, run: ((T + t) % Math.PI + Math.PI) % Math.PI }), along = roof(0), over = roof(Math.PI / 2), spire = { c: '#544236', r: .95, finish: FINISH.shingles }, dark = { c: '#241a17', r: .5 }, iron = { c: '#24272a', r: .5, m: .4 }, lead = { c: '#b9bdbb', r: .5, m: .3 };
const glass = ['#33434f', '#3f5260', '#4b4a55', '#35505a'].map((c) => ({ c, r: .15, glow: .06 })), blue = { c: '#4f7fa6', r: .15, glow: .08 };
// the church has its own directions: u towards the big trees, v towards the flower beds
const pt = (u, v, z) => { const p = [-556.5 + u * .5033 + v * .8641, 153.85 - u * .8641 + v * .5033]; return z === undefined ? p : [...p, z]; };
// a wall from a to b with the outside on the right hand: m metres along it, height z, d metres out of it
const wall = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / L, t = (b[1] - a[1]) / L, f = (m, z, d = 0) => pt(a[0] + c * m + t * d, a[1] + t * m - c * d, z); f.L = L; f.a = T + Math.atan2(t, c); return f; };
const quad = (s, f, m0, m1, z0, z1, d, st) => s.panel(f(m0, z0, d), f(m1, z0, d), f(m1, z1, d), f(m0, z1, d), st);
const fan = (s, f, p, d, st) => s.raw(p.slice(1, -1).flatMap((q, i) => [...f(...p[0], d), ...f(...q, d), ...f(...p[i + 2], d)].reduce((o, v, k, l) => k % 3 ? o : [...o, l[k], l[k + 2], -l[k + 1]], [])), st);
const line = (s, f, p, d, r, st) => { for (let i = 0; i < p.length - 1; i++) s.rod(f(...p[i], d), f(...p[i + 1], d), r, st, 4); };
const bar = (s, f, m0, m1, z0, z1, deep, st = white) => { const [x, y] = f((m0 + m1) / 2, 0, deep / 2); s.box(x, y, z0, m1 - m0, deep, z1 - z0, st, f.a); };
const ogive = (m, w, z0, z1, top) => [[m - w, z0], [m + w, z0], [m + w, z1], [m + w * .62, z1 + (top - z1) * .6], [m, top], [m - w * .62, z1 + (top - z1) * .6], [m - w, z1]];

export function build(s) { walls(s); roofs(s); tower(s); ramp(s); garden(s); }

const FOOT = 2.72, EAVE = 6.95;
function lancet(s, f, m, w, z0, z1, top, i = 0, { trim = true } = {}) {
  const p = ogive(m, w, z0, z1, top); fan(s, f, p, .03, glass[i % 4]); if (trim) line(s, f, [...ogive(m, w + .05, z0, z1, top + .08), ogive(m, w + .05, z0, z1, top + .08)[0]], .04, .055, white); bar(s, f, m - w, m + w, (z0 + z1) / 2 - .03, (z0 + z1) / 2 + .03, .08); if (trim) bar(s, f, m - w - .14, m + w + .14, z0 - .13, z0 - .02, .13);
}
// the large window of a gable: three lancets with small diamonds above them, all in one white pointed frame
function great(s, f, m) {
  const o = [[m - 1.24, 3.45], [m + 1.24, 3.45], [m + 1.24, 5.95], [m, 7.95], [m - 1.24, 5.95]]; fan(s, f, o, .03, white); line(s, f, [...o, o[0]], .05, .07, white); for (const [i, x] of [-.76, 0, .76].entries()) { fan(s, f, ogive(m + x, .29, 3.6, i === 1 ? 5.75 : 5.6, i === 1 ? 6.45 : 6.25), .045, glass[i]); fan(s, f, [[m + x - .29, 3.6], [m + x + .29, 3.6], [m + x + .29, 3.95], [m + x - .29, 3.95]], .05, glass[3]); bar(s, f, m + x - .29, m + x + .29, 4.7, 4.76, .08); }
  for (const [x, z] of [[-.42, 6.58], [.42, 6.58], [0, 7.05]]) fan(s, f, [[m + x, z - .27], [m + x + .21, z], [m + x, z + .27], [m + x - .21, z]], .05, blue);
}
function gable(s, f, m, half, top, side) {
  quad(s, f, 0, f.L, EAVE - .08, EAVE + .1, .03, white); fan(s, f, [[m - half, EAVE], [m + half, EAVE], [m, top]], 0, scales); great(s, f, m); if (side) for (const e of [-1, 1]) lancet(s, f, m + e * side, .28, 3.5, 5.4, 6, e + 1);
}
function walls(s) {
  const P = [[-6.1, 2.1], [-6.1, -4.6], [-1.5, -4.6], [-1.5, -6.5], [8.1, -6.5], [8.1, 6.1], [-1.5, 6.1], [-1.5, 2.1]], W = P.map((p, i) => wall(p, P[(i + 1) % P.length]));
  for (const f of W) { quad(s, f, 0, f.L, .9, FOOT, .02, skirt); quad(s, f, 0, f.L, FOOT, EAVE, 0, boards); bar(s, f, 0, f.L, FOOT - .06, FOOT + .06, .06); for (const m of [.07, f.L - .07]) bar(s, f, m - .08, m + .08, FOOT, EAVE, .035); } s.solid(P.map(([u, v]) => pt(u, v)), 9);
  const [arm, long, nook, south, back, north, front, side] = W; gable(s, arm, 3.35, 3.35, 9.85, 0); gable(s, south, 4.8, 4.8, 11.25, 3.25); gable(s, north, 4.8, 4.8, 11.25, 3.25); fan(s, back, [[2.2, EAVE], [10.5, EAVE], [6.35, 10.85]], 0, scales); quad(s, back, 0, back.L, EAVE - .08, EAVE + .1, .03, white); for (const m of [3.1, 9.6]) lancet(s, back, m, .28, 3.5, 5.4, 6, 1);
  for (const m of [1.35, 3.05]) lancet(s, long, m, .3, 3.5, 5.4, 6, m > 2 ? 1 : 2); lancet(s, front, .8, .26, 3.5, 5.4, 6, 3); lancet(s, side, 3.6, .28, 3.5, 5.4, 6, 0);
  quad(s, nook, .45, 1.4, 2.85, 4.95, .03, dark); line(s, nook, [[.4, 2.85], [.4, 5], [1.45, 5], [1.45, 2.85]], .04, .06, white); for (const m of [.68, 1.17]) for (const z of [3.05, 4.05]) quad(s, nook, m - .17, m + .17, z, z + .75, .04, { c: '#33251f', r: .5 }); s.lamp(...nook(.9, 5.7, .4), .6, { reach: 5, power: .4, glow: false });
  // drain pipes at the corners
  for (const [u, v] of [[-1.62, -6.62], [8.2, 6.2], [-1.62, 6.2], [-6.2, -4.7]]) s.rod(pt(u, v, 1.6), pt(u, v, EAVE), .045, white, 6);
}
// a roof with its ridge at height z along u (or along v) between two ends; `out`: how far it reaches down to each side
function pitched(s, z, k, mid, e0, e1, out, alongV, style) {
  const q = (e, d) => alongV ? pt(mid + d, e, z - k * Math.abs(d)) : pt(e, mid + d, z - k * Math.abs(d)); for (const d of [-out, out]) { const p = [q(e0, 0), q(e1, 0), q(e1, d), q(e0, d)]; s.slab((d > 0) === !!alongV ? [...p].reverse() : p, .17, { top: style, edge: white, under: white }); }
  s.rod(q(e0, 0), q(e1, 0), .05, style, 5); for (const e of [e0, e1]) for (const d of [-out, out]) { const a = q(e, 0), b = q(e, d); s.panel([a[0], a[1], a[2] - .32], [b[0], b[1], b[2] - .32], b, a, white); s.panel(a, b, [b[0], b[1], b[2] - .32], [a[0], a[1], a[2] - .32], white); }
}
function roofs(s) {
  pitched(s, 11.55, .9, 3.3, -6.9, 6.5, 5.1, true, over); pitched(s, 10.1, .86, -1.25, -6.55, 1.5, 3.75, false, along); pitched(s, 11.12, .84, -.15, -1.3, 8.5, 4.55, false, along);
  const f = wall([-1.15, 4], [-1.15, -4]); fan(s, f, [[1.4, 8.1], [6.9, 8.1], [4.15, 10.9]], 0, scales); s.rod(pt(-.5, -3.2, 8), pt(-.5, -3.2, 11.1), .12, lead, 8).rod(pt(-.5, -3.2, 11.1), pt(-.5, -3.2, 11.3), .19, lead, 8);
}

const C = [-2.5, 2.9], H = 1.6, BELT = 10.25, SHUT = 13.6;
function tower(s) {
  const q = [[-H, -H], [H, -H], [H, H], [-H, H]].map(([u, v]) => [C[0] + u, C[1] + v]), W = q.map((p, i) => wall(p, q[(i + 1) % 4])); s.solid(q.map((p) => pt(...p)), 20);
  const ring = (h, z0, z1, st) => s.prism([[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => pt(C[0] + u, C[1] + v)), z0, z1, st);
  ring(H + .02, .9, FOOT, skirt); ring(H + .12, BELT, BELT + .12, white); ring(H + .22, BELT + .12, BELT + .4, white); ring(H + .1, SHUT - .32, SHUT - .16, white); ring(H + .3, SHUT - .02, SHUT + .16, white);
  W.forEach((f, i) => {
    quad(s, f, 0, 2 * H, FOOT, BELT, 0, boards); for (const m of [.09, 2 * H - .09]) bar(s, f, m - .1, m + .1, FOOT, SHUT - .3, .035);
    // the belfry is open on all sides, with rails and carved corners
    const a = .82, b = 2 * H - .82, z0 = BELT + .75, z1 = 12.6; for (const d of [0, -.16]) for (const [m0, m1, h0, h1] of [[0, 2 * H, BELT + .3, z0], [0, 2 * H, z1, SHUT], [0, a, z0, z1], [b, 2 * H, z0, z1]]) d ? s.panel(f(m1, h0, d), f(m0, h0, d), f(m0, h1, d), f(m1, h1, d), white) : quad(s, f, m0, m1, h0, h1, d, boards);
    line(s, f, [[a, z0], [b, z0], [b, z1], [a, z1], [a, z0]], .03, .055, white); s.rod(f(a, z0 + .62, -.05), f(b, z0 + .62, -.05), .035, white, 4); for (let k = 1; k < 10; k++) s.rod(f(a + (b - a) * k / 10, z0, -.05), f(a + (b - a) * k / 10, z0 + .62, -.05), .022, white, 4);
    for (const [m, e] of [[a, 1], [b, -1]]) { const p = [[m, z1], [m, z1 - .62], [m + e * .2, z1 - .42], [m + e * .3, z1 - .3], [m + e * .62, z1]]; fan(s, f, e > 0 ? p : [...p].reverse(), -.03, white); fan(s, f, e > 0 ? [...p].reverse() : p, -.05, white); } line(s, f, [[a, z0 + .95], [H, z1 - .08], [b, z0 + .95]], -.04, .035, white);
    for (let m = .1; m < 2 * H; m += .3) bar(s, f, m, m + .13, SHUT - .16, SHUT - .02, .24);
    if (i !== 2 && i !== 3) return;      // the two sides with a door, a pointed light over it and a round window
    quad(s, f, H - .58, H + .58, 2.8, 5.15, .03, dark); fan(s, f, ogive(H, .58, 5.25, 5.4, 6.25), .035, glass[1]); line(s, f, [[H - .66, 2.75], [H - .66, 5.45], [H - .42, 6.02], [H, 6.42], [H + .42, 6.02], [H + .66, 5.45], [H + .66, 2.75]], .04, .065, white); bar(s, f, H - .6, H + .6, 5.13, 5.26, .08); s.rod(f(H, 2.8, .04), f(H, 5.1, .04), .015, iron, 4); for (const e of [-.3, .3]) s.rod(f(H + e * .5, 5.26, .05), f(H + e * .5, 5.95, .05), .02, white, 4);
    const o = (r, k) => [H + Math.cos(k * Math.PI / 12) * r, 8.55 + Math.sin(k * Math.PI / 12) * r], round = (r) => Array.from({ length: 24 }, (_, k) => o(r, k)); fan(s, f, round(.8), .03, white); line(s, f, [...round(.8), o(.8, 0)], .04, .05, white); for (let k = 0; k < 8; k++) fan(s, f, [o(.14, k * 3), o(.45, k * 3 - .85), o(.62, k * 3 - .7), o(.66, k * 3), o(.62, k * 3 + .7), o(.45, k * 3 + .85)], .05, glass[k % 2]);
    for (const [k, z] of [[0, FOOT - .05], [1, 2.53], [2, 2.36]]) { const [x, y] = f(H, 0, .45 + k * .16); s.box(x, y, 1.7, 1.9 + k * .1, .9 + k * .32, z - 1.7, concrete, f.a); } for (const e of [-.95, .95]) line(s, f, [[H + e, 3.6]], .1, .02, iron), s.rod(f(H + e, 3.65, .1), f(H + e, 3.3, 1.2), .025, iron, 5).rod(f(H + e, 3.3, 1.2), f(H + e, 2.2, 1.2), .025, iron, 5); s.lamp(...f(H, 6.7, .3), .5, { reach: 6, power: .5, glow: false });
  }); s.face(q.map((p) => pt(...p, BELT + .5)), white);
  // the spire: square at its foot, eight-sided above
  const h = H + .36, rows = [[SHUT + .16, h], [15.1, 1.24], [16.7, .84], [20, .09]], edge = (k, r) => { const a = (k + .5) * Math.PI / 4; return [C[0] + Math.cos(a) * r / Math.cos(Math.PI / 8), C[1] + Math.sin(a) * r / Math.cos(Math.PI / 8)]; }, corner = (k) => { const a = (k + .5) * Math.PI / 2; return pt(C[0] + Math.sign(Math.cos(a)) * h, C[1] + Math.sign(Math.sin(a)) * h, rows[0][0]); };
  for (let k = 0; k < 4; k++) { const a = pt(...edge(2 * k - 1, rows[1][1]), 15.1), b = pt(...edge(2 * k, rows[1][1]), 15.1), c = pt(...edge(2 * k + 1, rows[1][1]), 15.1); s.panel(corner(k + 3), corner(k), b, a, spire); s.panel(corner(k), corner(k), c, b, spire); }
  for (let i = 1; i < 3; i++) for (let k = 0; k < 8; k++) s.panel(pt(...edge(k, rows[i][1]), rows[i][0]), pt(...edge(k + 1, rows[i][1]), rows[i][0]), pt(...edge(k + 1, rows[i + 1][1]), rows[i + 1][0]), pt(...edge(k, rows[i + 1][1]), rows[i + 1][0]), spire);
  const top = pt(...C); s.rod([...top, 19.9], [...top, 20.35], .11, lead, 8).rod([...top, 20.3], [...top, 21.15], .025, iron, 5); s.box(...top, 20.98, .62, .02, .16, iron, .6); s.box(...top, 20.72, .34, .02, .03, iron, .6 + Math.PI / 2);
}
// the ramp along the wall up to the back door, with its iron rail
function ramp(s) {
  const z = (u) => u > -2.8 ? 2.82 : 2.82 - (-2.8 - u) * .06, p = (u, v) => pt(u, v, z(u)); s.slab([p(-5.6, -6.1), p(-2.8, -6.1), p(-2.8, -4.65), p(-5.6, -4.65)], 1.2, { top: concrete }); s.slab([p(-2.8, -6.1), p(-1.52, -6.1), p(-1.52, -4.65), p(-2.8, -4.65)], 1.5, { top: concrete });
  for (const [a, b] of [[-5.5, -2.8], [-2.8, -1.6]]) { for (const h of [.12, .98]) s.rod(pt(a, -6.02, z(a) + h), pt(b, -6.02, z(b) + h), .025, iron, 5); const n = Math.round((b - a) / .17); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; s.rod(pt(u, -6.02, z(u) + (i % 6 ? .12 : 0)), pt(u, -6.02, z(u) + .98), i % 6 ? .01 : .022, iron, 4); } } s.solid([pt(-5.5, -6.02), pt(-1.6, -6.02)], 3.9, false);
}
// the two star-shaped flower beds in the lower garden, each inside a white fence
function garden(s) {
  const soil = { c: '#4b3a2a', r: 1 }, timber = { c: '#5b4636', r: .9 }, flowers = [{ c: '#b3303a', r: 1 }, { c: '#d9b62c', r: 1 }, { c: '#6b4d92', r: 1 }, { c: '#4c6b2e', r: 1 }];
  for (const [u, v] of [[3, 24], [-6.2, 24]]) {
    const g = s.terrain.ground(...pt(u, v + 3.2)) + .03, star = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r = i % 2 ? 2.45 : 3.1; return pt(u + Math.cos(a) * r, v + Math.sin(a) * r); }), z = Math.max(g, 1.2) + .22; s.prism(star, z - .6, z, timber, { top: soil }); s.solid(star, z + .5);
    for (let i = 0; i < 12; i++) { const a = star[i], b = star[(i + 1) % 12], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); s.box(...a, z, .07, .07, .62, white, t); for (const h of [.12, .42]) s.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z + h, L, .025, .05, white, t); const n = Math.round(L / .13); for (let k = 1; k < n; k++) s.box(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, z + .03, .04, .02, .52, white, t); }
    for (let i = 0; i < 1000; i++) { const a = i * 2.39996, r = 2.3 * Math.sqrt(i / 1000), h = Math.sin(i * 91.7) * 43758.5453, q = h - Math.floor(h), [x, y] = pt(u + Math.cos(a) * r, v + Math.sin(a) * r), up = z + (2.3 - r) * .2; s.kit.take(new THREE.OctahedronGeometry(.05 + q * .03, 0), q < .34 ? flowers[3] : flowers[r < .7 ? 2 : Math.floor((a / Math.PI * 6 + r) % 2)], x, up + .1 + q * .06, -y, q * 3, q * 7, 0); }
  }
}
