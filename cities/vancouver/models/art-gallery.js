// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver Art Gallery: the granite courthouse of 1912 between Georgia, Howe and Hornby Streets, with its dome, columned porches,
// stone lions, copper roofs, the annex behind it and the dark stepped terrace on the Howe Street side.
// Measured in the 2016 federal laser scan to about 10 cm: the ground (30.4 m above sea level), every landing of the steps, terraces
// (35.1 and 34.1 m), cornices and parapets (45.2 m), the middle block (50.0 m), copper ridges (49.3 m) and the dome (60.2 m).
// Outlines: OpenStreetMap. Read from photos (Wikimedia Commons, 2011 to 2022): window rows and bays, pilasters, columns, the porch
// on the Robson side, the balustrades. Materials: Canadian Register of Historic Places. Estimated: the Hornby Street front and
// the back of the annex. The boats on the roof, the lions and the words on the gable are artworks, so the boats and lions here
// are simple ones of our own and the gable stays blank. Guessed: the hall behind the doors on Hornby Street, the cloths, the glass corner shop's size. 3D made with: Claude Opus 5.6
import { FINISH, Site } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { canopy, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const stone = { c: '#aba598', r: .88, finish: FINISH.slabs, glow: .01 }, plain = { c: '#b0aa9d', r: .85 }, base = { c: '#8a857b', r: .92, finish: FINISH.slabs }, trim = { c: '#b9b3a6', r: .8, glow: .012 }, shade = { c: '#968f83', r: .9 }, shaft = { c: '#b8b2a6', r: .7, glow: (x, y, z) => .012 + .075 * Math.exp(-Math.max(0, z - 35.4) / 3.4) }, inner = { c: '#a89c88', r: .85, glow: (x, y, z) => .02 + .06 * Math.exp(-Math.max(0, z - 35.4) / 4) };
const copper = { c: '#7fae9a', r: .6, finish: FINISH.ribs }, edge = { c: '#6f9f8b', r: .6 }, dome = { c: '#5b5d53', r: .55, m: .25 }, rib = { c: '#595649', r: .55, m: .3 }, gravel = { c: '#8f8b83', r: .95 }, bar = { c: '#2e2c29', r: .6 }, dark = { c: '#191a1b', r: .7 }, link = { c: '#33383a', r: .2, m: .5 };
const step = { c: '#9d978b', r: .9 }, slate = { c: '#45423d', r: .92 }, paved = { c: '#8d877c', r: .9, finish: FINISH.slabs }, hedge = { c: '#33472a', r: 1 }, granite = { c: '#a29e94', r: .9 }, mane = { c: '#87827a', r: .95 }, cloth = [{ c: '#1f5f66', r: .8 }, { c: '#e0a13a', r: .8 }, { c: '#c24d36', r: .8 }, { c: '#f0e7d2', r: .8 }];
const panes = [{ c: '#5c5140', r: .1, m: .3, glow: 1.0 }, { c: '#23282a', r: .06, m: .5 }, { c: '#2c3335', r: .06, m: .5 }, { c: '#1e2224', r: .07, m: .5 }], door = { c: '#5a4730', r: .2, glow: 1.0 };

// plan: u runs south-east towards Howe Street, v north-east towards Georgia Street, from the middle of the dome
const C = [43, -186.2], K = Math.SQRT1_2, pt = (u, v, z) => { const p = [C[0] + (u + v) * K, C[1] + (v - u) * K]; if (z !== undefined) p.push(z); return p; };
const rect = (u0, v0, u1, v1, z) => [pt(u0, v0, z), pt(u1, v0, z), pt(u1, v1, z), pt(u0, v1, z)], line = (a, b) => frame(pt(...a), pt(...b)), wallsOf = (p) => p.map((a, i) => line(a, p[(i + 1) % p.length]));
const G = 30.4, FOOT = 35.2, CORNICE = 44.1, PARAPET = 45.2, EAVES = 47.1, RIDGE = 49.3, TOP = 50;

export const at = { x: 20, y: -205, radius: 75 };

// Window bars, balusters, the teeth of the cornices, paving stones and the lions are put together only when the camera is near.
export function build(s) {
  const F = new Front(s, 'main'), parts = [gallery, porches, roofs, drum, annex]; for (const make of parts) make(s, F); terrace(s, F); plaza(s, F); F.done(); boats(s);
  const near = (make) => (d) => { const N = new Front(d, 'fine'); make(new Site(s.terrain), N); N.done(); };
  visited(s, C, 380, [...parts.map(near), (d) => { const N = new Front(d); stones(s, N); N.done(); }, lions]);
}

// A strip of wall between two heights with windows [middle, width, sill, head]; every window is set back and has a cross of bars
function strip(F, f, u0, u1, z0, z1, wins, wall, { deep = .4, d = 0, id = 0, lit = .22, frameOf = 0, cols = 2, rows = 2 } = {}) {
  let x = u0; for (const [c, w, a, b] of wins) {
    F.rect(f, x, z0, c - w / 2, z1, d, wall).hole(f, c - w / 2, z0, c + w / 2, z1, [c - w / 2, a, c + w / 2, b], deep, { wall, side: plain, d, pane: pick(panes, lit, id, Math.round(c * 10), Math.round(a * 10)) }).fine((F) => F.bars(f, [c - w / 2, a, c + w / 2, b], cols, rows, d - deep, .07, bar));
    F.block(f, c - w / 2 - .12, a - .18, c + w / 2 + .12, a, d, d + .14, trim); if (frameOf) { for (const e of [c - w / 2 - .22, c + w / 2]) F.block(f, e, a, e + .22, b, d, d + .1, trim); F.block(f, c - w / 2 - .22, b, c + w / 2 + .22, b + .28, d, d + .12, trim); if (frameOf > 1) F.block(f, c - w / 2 - .45, b + .28, c + w / 2 + .45, b + .5, d, d + .4, trim); } x = c + w / 2;
  } F.rect(f, x, z0, u1, z1, d, wall);
}
const pilaster = (F, f, u, z0, z1, w = .95, d = .22, st = shaft) => { F.block(f, u - w / 2, z0 + .35, u + w / 2, z1 - .55, 0, d, st, { top: false, under: false }).block(f, u - w / 2 - .1, z0, u + w / 2 + .1, z0 + .35, 0, d + .1, trim).block(f, u - w / 2 - .1, z1 - .55, u + w / 2 + .1, z1 - .12, 0, d + .1, trim).block(f, u - w / 2 - .18, z1 - .12, u + w / 2 + .18, z1, 0, d + .18, trim); };
// architrave, frieze, teeth and overhanging cornice along a wall or an outline
const MOULD = [[0, 42.5], [.12, 42.5], [.12, 42.9], [.04, 42.9], [.04, 43.35], [.3, 43.5], [.3, 43.62], [.75, 43.72], [.85, 44.0], [.85, CORNICE], [0, CORNICE]];
const teeth = (F, f, u0, u1, z, d) => F.fine(() => { const n = Math.round((u1 - u0) / .62); for (let i = 0; i < n; i++) { const u = u0 + (i + .25) * (u1 - u0) / n; F.block(f, u, z, u + .3, z + .16, d, d + .22, trim, { top: false }); } });
function balusters(F, f, u0, u1, z0 = CORNICE, z1 = PARAPET) {
  const n = Math.max(1, Math.round((u1 - u0) / 3.1)), w = (u1 - u0) / n; F.block(f, u0, z0, u1, z0 + .22, -.42, 0, trim, { ends: false, under: false }).block(f, u0, z1 - .2, u1, z1, -.45, .05, trim, { ends: false });
  for (let i = 0; i <= n; i++) F.block(f, u0 + i * w - .3, z0, u0 + i * w + .3, z1 - .2, -.45, .03, plain, { top: false, under: false });
  F.fine(() => { for (let i = 0; i < n; i++) for (let k = 0, m = 7; k < m; k++) { const u = u0 + i * w + .3 + (w - .6) * (k + .5) / m, rr = [[.07, .22], [.12, .42], [.055, .72], [.085, .9]]; for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) { const at = ([r, h], a) => f(u + Math.cos(a) * r, z0 + h, -.2 + Math.sin(a) * r), a = q * Math.PI / 2 + .785, b = a + Math.PI / 2; F.quad(at(rr[j], b), at(rr[j], a), at(rr[j + 1], a), at(rr[j + 1], b), trim); } } });
}
const solidRail = (F, f, u0, u1) => F.block(f, u0, CORNICE, u1, PARAPET - .18, -.4, -.05, plain, { under: false }).block(f, u0, PARAPET - .18, u1, PARAPET, -.48, .05, trim);
// a round column with a swelling shaft, a base and a capital with four scrolls; a is the way it faces
function column(s, u, v, z0, z1, r = .66, a = 0) {
  const [x, y] = pt(u, v), k = s.kit, c = (r0, r1, h0, h1, n, st) => k.cyl(r0, r1, h1 - h0, n, st, x, (h0 + h1) / 2, -y);
  k.box(r * 2.7, .3, r * 2.7, trim, x, z0 + .15, -y, 0, a, 0); c(r * 1.28, r * 1.28, z0 + .3, z0 + .48, 18, trim); c(r * 1.1, r * 1.1, z0 + .48, z0 + .64, 18, trim);
  const h = z1 - z0 - 1.5; c(r, r * .97, z0 + .64, z0 + .64 + h * .4, 20, shaft); c(r * .97, r * .84, z0 + .64 + h * .4, z1 - .86, 20, shaft); c(r * .9, r * 1.1, z1 - .86, z1 - .62, 18, trim);
  for (const e of [-1, 1]) for (const o of [-1, 1]) { const du = e * r * 1.02, dv = o * r * .78, q = pt(u + du * Math.cos(a) - dv * Math.sin(a), v + du * Math.sin(a) + dv * Math.cos(a)), w = [Math.cos(Math.PI / 4 + a), Math.sin(Math.PI / 4 + a)]; s.rod([q[0] - w[0] * .16 * o, q[1] - w[1] * .16 * o, z1 - .55], [q[0] + w[0] * .16 * o, q[1] + w[1] * .16 * o, z1 - .55], r * .44, trim, 10); }
  k.box(r * 2.5, .22, r * 2.2, trim, x, z1 - .3, -y, 0, Math.PI / 4 + a, 0); k.box(r * 2.7, .2, r * 2.7, trim, x, z1 - .1, -y, 0, Math.PI / 4 + a, 0);
}
// A gable: a flat triangle between two sloping mouldings, `half` wide on each side of `m`, standing `out` before the wall
function gable(F, f, m, half, z0, z1, out, back, { eye = true, roof = copper } = {}) {
  const L = Math.hypot(half, z1 - z0); F.tri(f(m - half, z0, out - .75), f(m + half, z0, out - .75), f(m, z1, out - .75), plain);
  for (const e of [-1, 1]) {
    const a = [m + e * half, z0], b = [m, z1], P = (p, dz, d) => f(p[0], p[1] + dz, d), q = (A, B, D, E, st) => e > 0 ? F.quad(B, A, E, D, st) : F.quad(A, B, D, E, st);
    q(P(a, -.05, out), P(b, -.05, out), P(b, .28, out), P(a, .28, out), trim); q(P(a, -.05, out - .75), P(b, -.05, out - .75), P(b, -.05, out), P(a, -.05, out), shade); q(P(a, -.45, out - .35), P(b, -.45, out - .35), P(b, -.05, out - .35), P(a, -.05, out - .35), trim); q(P(a, -.45, out - .75), P(b, -.45, out - .75), P(b, -.45, out - .35), P(a, -.45, out - .35), shade);
    q(P(a, .28, out + .05), P(b, .28, out + .05), P(b, .4, out + .05), P(a, .4, out + .05), edge); q(P(a, .4, out + .05), P(b, .4, out + .05), P(b, .4, back), P(a, .4, back), roof);
    const s = [f(a[0], z0, back), f(a[0], z0, out + .05), f(a[0], z0 + .4, out + .05), f(a[0], z0 + .4, back)]; F.quad(...(e > 0 ? [s[1], s[0], s[3], s[2]] : s), edge);      // its edge along the eaves
    const n = Math.round(L / .7); F.fine(() => { for (let i = 1; i < n; i++) { const u = m + e * half * i / n, z = z0 + (z1 - z0) * (1 - i / n) - .62; if (z > z0 + .15) F.block(f, u - .13, z, u + .13, z + .16, out - .75, out - .5, trim); } });
  }
  if (eye) F.block(f, m - 1, z0 + .35, m + 1, z0 + 1.35, out - .75, out - .6, trim).rect(f, m - .75, z0 + .5, m + .75, z0 + 1.2, out - .59, dark);
}

// The main block: rough base, tall main floor and a row above it, five bays between pilasters on the Georgia side, corner pavilions
function gallery(s, F) {
  const O = [[-31, -16.9], [-24.6, -16.9], [-24.6, -16.6], [24.6, -16.6], [24.6, -16.9], [31, -16.9], [31, -6.2], [30.4, -6.2], [30.4, 6.1], [31, 6.1], [31, 16.3], [24.6, 16.3], [24.6, 16], [-24.6, 16], [-24.6, 16.3], [-31, 16.3], [-31, 6.1], [-30.4, 6.1], [-30.4, -6.2], [-31, -6.2]], q = O.map((p) => pt(...p)), low = [33.5, 1.2, 32.1, 33.4], up = (c, w = 1.4) => [c, w, 39.9, 42.05], main = (c, w = 1.55, a = 35.75) => [c, w, a, 38.9];
  s.solid(q, CORNICE); F.cornice(q, [[.16, 34.7], [.32, 34.85], [.32, 35.1], [0, FOOT]], trim); F.cornice(q, MOULD, trim); F.flat(q.map((p) => [...p, CORNICE - .02]), gravel);
  const corner = (f, id, pair) => { const m = f.l / 2, at = pair ? [m - 1.5, m + 1.5] : [m]; strip(F, f, -.16, f.l + .16, G - .4, FOOT, at.map((c) => [c, 1.15, 32.1, 33.4]), base, { id, d: .16, cols: 2, rows: 1 }); strip(F, f, 0, f.l, FOOT, 39.4, at.map((c) => [c, 1.3, 35.9, 38.5]), stone, { id, frameOf: 2 }); strip(F, f, 0, f.l, 39.4, 42.5, at.map((c) => [c, 1.15, 40.1, 41.7]), stone, { id, frameOf: 1 }); for (const u of [.5, f.l - .5]) pilaster(F, f, u, FOOT, 42.5, .8, .14, plain); teeth(F, f, 0, f.l, 43.35, .06); balusters(F, f, .1, f.l - .1); };
  const wing = (f, u0, u1, id) => {        // Georgia side: tall windows in recessed bays
    const n = 5, w = (u1 - u0) / n, mid = Array.from({ length: n }, (_, i) => u0 + (i + .5) * w); strip(F, f, u0, u1, G - .4, FOOT, mid.map((c) => [c, 1.25, 32.1, 33.4]), base, { id, d: .16, rows: 1 });
    strip(F, f, u0, u1, FOOT, 39.35, mid.map((c) => [c, 1.95, 35.6, 38.95]), inner, { id, deep: .3 }); strip(F, f, u0, u1, 39.35, 42.5, mid.map((c) => [c, 1.95, 39.85, 42.0]), inner, { id, deep: .3, cols: 3 }); for (let i = 0; i <= n; i++) pilaster(F, f, u0 + i * w, FOOT, 42.5, .95, .42); teeth(F, f, u0, u1, 43.35, .06); balusters(F, f, u0, u1);
  };
  const back = (f, u0, u1, id, n = 8) => { const w = (u1 - u0) / n, mid = Array.from({ length: n }, (_, i) => u0 + (i + .5) * w); strip(F, f, u0, u1, G - .4, FOOT, [], base, { d: .16 }); strip(F, f, u0, u1, FOOT, 39.2, mid.map((c) => [c, 1.15, 36.1, 38.3]), stone, { id }); strip(F, f, u0, u1, 39.2, 42.5, mid.map((c) => [c, 1.15, 40.05, 41.75]), stone, { id }); teeth(F, f, u0, u1, 43.35, .06); solidRail(F, f, u0, u1); };
  const W = wallsOf(O); for (const w of W) if (w.l < 1) F.rect(w, -.16, G - .4, w.l + .16, FOOT, 0, base).rect(w, 0, FOOT, w.l, 42.6, 0, plain);      // the small steps in the outline
  const [cs, , side, ce] = [W[0], W[1], W[2], W[4]]; corner(cs, 1); corner(ce, 2); back(side, .0, 24.6 - 9.2, 3); back(side, 24.6 + 9.2, 49.2, 4);
  corner(W[5], 5, true); corner(W[9], 6, true); corner(W[10], 7); corner(W[14], 8); corner(W[15], 9, true); corner(W[19], 10, true); wing(W[12], 0, 24.6 - 9.2, 11); wing(W[12], 24.6 + 9.2, 49.2, 12);
  // Howe and Hornby Street sides: a deep recess with round columns below the copper gable
  for (const [f, id, e] of [[W[7], 13, 1], [W[17], 14, -1]]) { const m = f.l / 2; strip(F, f, 0, f.l, G - .4, FOOT, [m - 3.6, m, m + 3.6].map((c) => [c, 1.25, 32.1, 33.4]), base, { id, d: .16, rows: 1 }); strip(F, f, 0, f.l, FOOT, 39.35, [m - 3.6, m, m + 3.6].map((c) => [c, 2, 35.6, 38.95]), inner, { id }); strip(F, f, 0, f.l, 39.35, 42.5, [m - 3.6, m, m + 3.6].map((c) => [c, 2, 39.9, 42]), inner, { id, cols: 3 }); for (const u of [.5, f.l - .5]) pilaster(F, f, u, FOOT, 42.5, .9, .3); for (const v of [-1.85, 1.75]) column(s, e * 31, v, FOOT, 42.5, .5, 0); teeth(F, f, 0, f.l, 43.35, .06); solidRail(F, f, 0, f.l); }
}

// The two columned porches, and the taller middle block between them
function porches(s, F) {
  const H = 9.2, box = [[-H, -17.1], [H, -17.1], [H, 17.1], [-H, 17.1]], q = box.map((p) => pt(...p)); s.solid(q, TOP);
  for (const f of wallsOf(box)) { F.rect(f, 0, CORNICE, f.l, TOP - .5, 0, stone); const w = f.l < 20 ? 1.5 : .6; for (const u of [0, f.l - w]) F.rect(f, u, G - .4, u + w, CORNICE, 0, stone); }
  F.cornice(q, [[0, EAVES - .9], [.12, EAVES - .8], [.35, EAVES - .4], [.7, EAVES - .3], [.75, EAVES], [0, EAVES + .05]], trim); F.cornice(q, [[0, TOP - .75], [.28, TOP - .55], [.35, TOP - .3], [.35, TOP], [-.7, TOP], [-.7, 48.6]], trim); F.flat(rect(-H + .7, -16.4, H - .7, 16.4, 48.6), gravel);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const b = [u * 7.6, u * 9.4].sort((a, c) => a - c), d = [v * 14, v * 17.4].sort((a, c) => a - c); F.prism(rect(b[0], d[0], b[1], d[1]), TOP, 51.1, plain); F.cornice(rect(b[0], d[0], b[1], d[1]), [[0, 50.8], [.15, 50.9], [.15, 51.15], [-.2, 51.15]], trim); F.flat(rect(b[0], d[0], b[1], d[1], 51.12), gravel); }
  for (const [e, floor, face] of [[1, 33.9, 20.5], [-1, 35.12, 19.1]]) {
    const v = (d) => e * d, W = 7.9, f = line([e * W, v(face)], [-e * W, v(face)]), wall = line([e * W, v(17.1)], [-e * W, v(17.1)]), deep = face - 17.1, m = W, open = e > 0;
    // back wall with the doors, a row of windows above
    strip(F, wall, 0, 2 * W, floor, 39.4, [[m - 3.95, 1.7, floor + (open ? 1.4 : 0), 38.2], [m, 2.3, floor, 38.6], [m + 3.95, 1.7, floor + (open ? 1.4 : 0), 38.2]], inner, { id: 20 + e, d: .05, frameOf: 2, lit: .9, rows: 3 }); strip(F, wall, 0, 2 * W, 39.4, CORNICE, [-3.95, 0, 3.95].map((c) => [m + c, 1.6, 40.2, 42.4]), inner, { id: 24 + e, d: .05, frameOf: 1 });
    F.rect(line([e * W, v(17.1)], [e * W, v(face)]), 0, CORNICE - .3, deep, CORNICE, 0, plain);
    // entablature on three sides, ceiling, gable and its roof
    const n = [[-W, v(17)], [W, v(17)], [W, v(face)], [-W, v(face)]], o = e > 0 ? n : [n[3], n[2], n[1], n[0]]; for (const w of wallsOf(o)) if (w.l > 10 || deep > 2.5) { F.rect(w, 0, CORNICE, w.l, EAVES - .85, 0, plain); }
    for (const a of [-1, 1]) { const w = a * e > 0 ? line([a * W, v(17.1)], [a * W, v(face)]) : line([a * W, v(face)], [a * W, v(17.1)]); F.rect(w, 0, CORNICE, deep, EAVES - .85, 0, plain); }
    F.block(f, -.1, CORNICE, 2 * W + .1, CORNICE + .35, 0, .1, trim).block(f, -.1, CORNICE + .75, 2 * W + .1, CORNICE + .9, 0, .16, trim).block(f, -.45, EAVES - .45, 2 * W + .45, EAVES - .28, -.5, .45, trim).block(f, -.6, EAVES - .28, 2 * W + .6, EAVES, -deep, .62, trim); teeth(F, f, 0, 2 * W, EAVES - .68, .02);
    F.flat(rect(-W, Math.min(v(17.1), v(face)), W, Math.max(v(17.1), v(face)), CORNICE), inner, false); gable(F, f, m, W + .6, EAVES, RIDGE - .3, .62, -deep - .05);
    // piers at the ends, four columns
    for (const a of [-1, 1]) { const c = a * (W - .55), r = [Math.min(v(face - 1.15), v(face - .05)), Math.max(v(face - 1.15), v(face - .05))]; F.prism(rect(c - .5, r[0], c + .5, r[1]), floor, CORNICE - .5, stone); F.prism(rect(c - .6, r[0] - .1, c + .6, r[1] + .1), CORNICE - .5, CORNICE, trim); F.prism(rect(c - .6, r[0] - .1, c + .6, r[1] + .1), floor, floor + .4, trim); s.solid(rect(c - .5, r[0], c + .5, r[1]), CORNICE); }
    for (const c of [-5.9, -1.98, 1.98, 5.9]) { column(s, c, v(face - .75), floor, CORNICE, .66, 0); s.solid(rect(c - .7, v(face - .75) - .7, c + .7, v(face - .75) + .7), CORNICE); }
  }
  // our own hanging cloth before the Georgia Street columns: sun, hills and sea
  const f = line([5.1, 20.56], [-5.1, 20.56]), z = 37.6, T = 44.1; F.rect(f, .1, z, 10.1, T, 0, cloth[3]); const hill = (p, d, st) => F.shape(f, p, d, d + .01, st); hill([[.1, z], [10.1, z], [10.1, z + 1.6], [7, z + 2.0], [3.4, z + 1.5], [.1, z + 1.9]], .01, cloth[0]); hill([[.1, z + 1.9], [3.4, z + 1.5], [7, z + 2], [8.4, z + 3.6], [6.2, z + 5], [4.3, z + 3.3], [2.4, z + 4.4]], .012, cloth[2]); hill(Array.from({ length: 16 }, (_, i) => [2.4 + Math.cos(i * Math.PI / 8) * .8, z + 5.5 + Math.sin(i * Math.PI / 8) * .8]), .014, cloth[1]); F.rect(line([-5.1, 19.18], [5.1, 19.18]), .1, z, 10.1, T, 0, cloth[3]);
  steps(s, F);
}

// Georgia Street steps: three broad flights round a landing, then one between the lions up to the doors
function steps(s, F) {
  const L = 31.75, D = 33.9, g = (poly, st) => s.ground(poly.map(([u, v, z]) => pt(u, v, z ?? null)), st), st = (a, b, c, d) => s.steps(pt(...a), pt(...b), pt(...c), pt(...d), step, { rise: .16 });
  st([12.3, 30.4], [-12.3, 30.4], [9.1, 27.1, L], [-9.1, 27.1, L]); st([-12.3, 30.4], [-12.3, 17.2], [-9.1, 27.1, L], [-9.1, 17.2, L]); st([12.3, 17.2], [12.3, 30.4], [9.1, 17.2, L], [9.1, 27.1, L]);
  g([[-9.1, 25.7, L], [9.1, 25.7, L], [9.1, 27.1, L], [-9.1, 27.1, L]], step); for (const e of [-1, 1]) g([[e * 8.1, 17.2, L], [e * 9.1, 17.2, L], [e * 9.1, 25.7, L], [e * 8.1, 25.7, L]], step);
  st([5, 25.7, L], [-5, 25.7, L], [5, 21.3, D], [-5, 21.3, D]); g([[-8.1, 17.2, D], [8.1, 17.2, D], [8.1, 21.3, D], [-8.1, 21.3, D]], step);
  for (const e of [-1, 1]) { const r = rect(Math.min(e * 5, e * 8.1), 21.3, Math.max(e * 5, e * 8.1), 25.7); F.prism(r, L - .3, 34.05, base, granite); F.cornice(r, [[0, 33.45], [.2, 33.6], [.2, 33.9], [0, 34.06]], granite); F.cornice(r, [[.15, L - .3], [.15, L + .35], [0, L + .45]], granite); s.solid(r, 34.05); }
  s.ledges(step);
}

// copper ridge roofs over a row of tall windows, along both wings
function roofs(s, F) {
  for (const e of [-1, 1]) {
    const u = [e * 9.2, e * 30.3].sort((a, b) => a - b), box = [[u[0], -8.1], [u[1], -8.1], [u[1], 8.1], [u[0], 8.1]]; s.solid(box.map((p) => pt(...p)), EAVES);
    wallsOf(box).forEach((f, k) => { if (k % 2) { F.rect(f, 0, CORNICE, f.l, EAVES, 0, stone); if ((k === 1) === (e > 0)) gable(F, f, f.l / 2, 8.5, EAVES, RIDGE - .3, .55, -21.3); return; } const n = 7, w = f.l / n; strip(F, f, 0, f.l, CORNICE, EAVES, Array.from({ length: n }, (_, i) => [(i + .5) * w, 2.1, 44.7, 46.4]), stone, { id: 30 + k + e, cols: 4, rows: 3 }); for (let i = 0; i <= n; i++) pilaster(F, f, i * w, CORNICE, 46.7, .5, .12, plain); F.block(f, -.2, EAVES - .3, f.l + .2, EAVES + .1, 0, .5, trim); });
  }
}

// eight-sided drum with half-round windows, and the ribbed dome with its open crown
function drum(s, F) {
  const r = 6.55, c = 3.1, O = [[c, -r], [r, -c], [r, c], [c, r], [-c, r], [-r, c], [-r, -c], [-c, -r]], q = O.map((p) => pt(...p)), top = 55.4; s.solid(q, top);
  wallsOf(O).forEach((f, k) => { const m = f.l / 2; if (k % 2) { F.arch(f, 0, 48.6, f.l, top - .6, [m - 1.7, 51, m + 1.7, 51.2], .4, { wall: stone, side: plain, pane: panes[1 + k % 3], n: 12 }); for (let i = 1; i < 4; i++) { const a = i * Math.PI / 4; F.bar(f, m + Math.cos(a) * .9 - .05, 51.2, m + Math.cos(a) * .9 + .05, 51.2 + Math.sin(a) * 1.6, -.4, -.33, bar); } F.block(f, m - 1.95, 50.8, m + 1.95, 51, 0, .15, trim); } else strip(F, f, 0, f.l, 48.6, top - .6, [[m, 1, 50.3, 52.5]], stone, { id: 40 + k, frameOf: 1 }); });
  F.cornice(q, [[0, top - .8], [.15, top - .7], [.5, top - .45], [.55, top - .1], [.55, top], [-1, top + .05]], trim); F.flat(q.map((p) => [...p, top]), gravel);
  const prof = [[6.05, 55.35], [6.0, 55.75], [5.5, 56.2], [5, 56.85], [4.5, 57.45], [4, 57.95], [3.3, 58.5], [2.6, 58.95], [2.3, 59.1]], N = 40, ring = (rr, z) => Array.from({ length: N + 1 }, (_, i) => { const a = i / N * Math.PI * 2, p = pt(Math.cos(a) * rr, Math.sin(a) * rr); return [p[0], z, -p[1]]; });
  s.kit.loft(prof.map(([rr, z]) => ring(rr, z)), dome);
  F.fine(() => { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, f = frame(pt(0, 0), pt(Math.cos(a) * 7, Math.sin(a) * 7)); for (let j = 1; j < prof.length - 1; j++) { const [p, t] = [prof[j], prof[j + 1]], P = ([rr, z], d, h) => f(rr, z + h, d); F.quad(P(p, -.05, .1), P(p, .05, .1), P(t, .05, .1), P(t, -.05, .1), rib).quad(P(p, .05, 0), P(t, .05, 0), P(t, .05, .1), P(p, .05, .1), rib).quad(P(t, -.05, 0), P(p, -.05, 0), P(p, -.05, .1), P(t, -.05, .1), rib); } } });
  const [x, y] = C, k = s.kit; k.cyl(2.45, 2.45, .45, 32, dome, x, 59.2, -y); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, p = pt(Math.cos(a) * 2.35, Math.sin(a) * 2.35); k.ball(.17, rib, p[0], 59.52, -p[1], 6); } k.cyl(2.1, .3, .75, 24, { c: '#5b6d70', r: .15, m: .4, glow: .5 }, x, 59.8, -y);
}

// the annex of 1914 in the same order, with copper gables on three sides and its own porch towards Robson Street
function annex(s, F) {
  const A = [-30.6, -64.4, -6.5, -29.8], O = [[-30.6, -64.4], [-25.8, -64.4], [-25.8, -68.6], [-11.8, -68.6], [-11.8, -64.4], [-6.5, -64.4], [-6.5, -55.3], [-6.2, -55.3], [-6.2, -39.7], [-6.5, -39.7], [-6.5, -29.8], [-30.6, -29.8], [-30.6, -39.7], [-30.9, -39.7], [-30.9, -55.3], [-30.6, -55.3]], q = O.map((p) => pt(...p)), W = wallsOf(O);
  s.solid(q, CORNICE); F.cornice(q, [[.16, 34.7], [.32, 34.85], [.32, 35.1], [0, FOOT]], trim); F.cornice(q, MOULD, trim); F.flat(q.map((p) => [...p, CORNICE - .02]), gravel);
  W.forEach((f, k) => {
    if (f.l < 1) { F.rect(f, -.16, G - .4, f.l + .16, FOOT, 0, base).rect(f, 0, FOOT, f.l, CORNICE, 0, plain); return; } if (k === 2) return; const big = k === 7 || k === 13, n = big ? 3 : f.l > 20 ? 7 : f.l > 8 ? 2 : 1, w = f.l / n, mid = Array.from({ length: n }, (_, i) => (i + .5) * w);
    strip(F, f, -.16, f.l + .16, G - .4, FOOT, mid.map((c) => [c, big ? 1.9 : 1.3, 31.9, 33.9]), base, { id: 50 + k, d: .16, rows: 1 }); strip(F, f, 0, f.l, FOOT, 39.4, mid.map((c) => [c, big ? 2.3 : 1.3, 35.8, 38.6]), big ? inner : stone, { id: 50 + k, frameOf: big ? 0 : 1, cols: big ? 3 : 2 }); strip(F, f, 0, f.l, 39.4, 42.5, mid.map((c) => [c, big ? 2.3 : 1.25, 40, 41.8]), big ? inner : stone, { id: 50 + k, frameOf: big ? 0 : 1, cols: big ? 3 : 2 });
    if (big) { for (let i = 0; i <= n; i++) pilaster(F, f, i === 0 ? .55 : i === n ? f.l - .55 : i * w, FOOT, 42.5, 1, .3); for (const [u, a, b] of [[0, -5, -.05], [f.l, -.05, -5]]) F.quad(f(u, CORNICE, a), f(u, CORNICE, b), f(u, EAVES, b), f(u, EAVES, a), plain); F.rect(f, 0, CORNICE, f.l, EAVES - .3, -.05, plain).block(f, -.4, EAVES - .3, f.l + .4, EAVES, -.6, .55, trim); teeth(F, f, 0, f.l, EAVES - .5, -.05); gable(F, f, f.l / 2, 8.4, EAVES, RIDGE - .3, .55, -12.1); } else { teeth(F, f, 0, f.l, 43.35, .06); balusters(F, f, .1, f.l - .1); }
  });
  // porch towards Robson Street: columns before a dark recess, the gable above
  const f = W[2], m = f.l / 2; F.rect(f, 0, G - .4, f.l, 33.8, 0, base).rect(f, 0, 33.8, f.l, CORNICE, -2.4, inner); for (const c of [-4.2, 0, 4.2]) F.rect(f, m + c - 1, 33.8, m + c + 1, c ? 38.2 : 38.6, -2.35, c ? panes[1] : door).fine((F) => F.bars(f, [m + c - 1, 33.8, m + c + 1, c ? 38.2 : 38.6], 2, 3, -2.3, .09, bar)).block(f, m + c - 1.25, 38.6, m + c + 1.25, 38.9, -2.4, -2, trim);
  for (const c of [-5.2, -1.75, 1.75, 5.2]) column(s, -18.8 + c, -69.4, 33.8, 42.5, .55, 0);
  const long = [[-26.8, -69.9], [-10.8, -69.9], [-10.8, -29.8], [-26.8, -29.8]]; wallsOf(long).forEach((w, k) => { F.rect(w, 0, k === 0 ? 42.5 : CORNICE, w.l, EAVES + (k % 2 ? .35 : -.3), 0, plain); if (k !== 1 && k !== 3) { F.block(w, -.4, EAVES - .3, w.l + .4, EAVES, -.6, .55, trim); teeth(F, w, 0, w.l, EAVES - .5, 0); gable(F, w, w.l / 2, 8.4, EAVES, RIDGE - .3, .55, -20.4); } }); F.flat(rect(-26.8, -69.9, -10.8, -64.4, 42.5), inner, false); s.solid(long.map((p) => pt(...p)), EAVES);
  for (const [a, b, c, d, z] of [[-18, -41.2, -11.6, -37.6, 50.8], [-17.2, -58.4, -11.2, -53.2, 51.2]]) F.prism(rect(a, b, c, d), EAVES, z, shade, gravel);
  // its steps between two blocks
  const D = 33.8, u0 = -24.6, u1 = -13; s.ground([[u0, -71.2], [u1, -71.2], [u1, -68.6], [u0, -68.6]].map((p) => pt(...p, D)), step); s.steps(pt(u0, -77.4), pt(u1, -77.4), pt(u0, -71.2, D), pt(u1, -71.2, D), step, { rise: .16 }); for (const [a, b] of [[-27.4, u0], [u1, -10.2]]) { const r = rect(a, -76.8, b, -68.6); F.prism(r, G - .4, 34.4, base, granite); s.solid(r, 34.4); }
  // the glass link to the main building
  const g = rect(-26, -29.8, -8.6, -16.9); hornby(s, F); F.prism(rect(-21, -29.8, -19.5, -16.9), G - .4, 43.3, plain, gravel); const l = rect(-19.5, -29.8, -8.6, -16.9); for (const w of [1, 3]) F.glazing(frame(l[w], l[(w + 1) % 4]), 0, 12.9, G, 39.1, { bay: 1.6, floor: 2.9, list: panes, lit: .4, id: 60 + w, line: link, d: 0 }); F.flat(l.map((p) => [...p, 39.1]), gravel); s.solid(g, 39.1);
}

// The link seen from Hornby Street, the gallery's address: a lit hall with doors below a stone wall with windows (the hall is a guess, no photo found)
function hornby(s, F) {
  const w = line([-26, -16.9], [-26, -29.8]), z = 30.5, land = (x, y) => s.land.at(x, y) ?? s.terrain.ground(x, y), pier = 1.3, a = pier, b = w.l - pier;
  for (const [c, d] of [[0, a], [b, w.l]]) F.block(w, c, G - .6, d, 34.7, -.6, .1, base, { back: true }); F.block(w, 0, 34.7, w.l, FOOT, -.6, .22, trim, { back: true });
  strip(F, w, 0, w.l, FOOT, 39.4, [2.6, w.l / 2, w.l - 2.6].map((c) => [c, 1.5, 35.9, 38.5]), stone, { id: 80, frameOf: 2 }); strip(F, w, 0, w.l, 39.4, 42.7, [2.6, w.l / 2, w.l - 2.6].map((c) => [c, 1.3, 40.1, 41.7]), stone, { id: 81, frameOf: 1 }); F.block(w, 0, 42.7, w.l, 43.3, -.4, .35, trim, { back: true }); F.flat(rect(-26, -29.8, -21, -16.9, 43.28), gravel);
  room(F, s, w, a, b, z, 34.7, { kind: 'lobby', id: 3, d: -.35, deep: 4.4, doors: [w.l / 2 - 2.5, w.l / 2 + .2], bar, land }); canopy(F, s, w, a + 1.2, b - 1.2, 33.4, 2.6, { c: '#3a3d3e', r: .4, m: .4 }, { thick: .22 });
  const name = 'ART GALLERY'; letters(F, w, name, (w.l - textWidth(name, .5)) / 2, 33.64, .5, 2.5, { c: '#e8e2d2', r: .4, glow: .6 }, 1.1);
  s.run(Array.from({ length: 6 }, (_, j) => Array.from({ length: 6 }, (_, i, all, q = pt(-26.2 - j * 1.4, -20 - i * 1.36), h = s.height(q) + (j === 5 || i === 0 || i === 5 ? -.03 : .07)) => [...q, h + Math.max(0, z - h) * (1 - j / 5)])), { c: '#8f897d', r: .88, finish: FINISH.slabs + .275 });
}

// The dark stepped terrace on the Howe Street side, with a round end behind a hedge
function terrace(s, F) {
  const g = (poly, st, o) => s.ground(poly.map(([u, v, z]) => pt(u, v, z ?? null)), st, o), st = (a, b, c, d) => s.steps(pt(...a), pt(...b), pt(...c), pt(...d), slate, { rise: .17 }), H = 35.1, M = 34.15, L = 31.5, cu = 22.3, cv = -22, R = 5.2;
  g([[-8.6, -29.4, H], [14, -29.4, H], [14, -16.7, H], [-8.6, -16.7, H]], paved, { under: .9 }); st([18.2, -29.4, M], [18.2, -16.7, M], [14, -29.4, H], [14, -16.7, H]);
  const arc = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i / 9 * Math.PI; return [cu + Math.cos(a) * R, cv + Math.sin(a) * R, M]; }); g([[18.2, -29.4, M], [cu, -29.4, M], ...arc, [18.2, -16.7, M]], paved);
  // the pyramid of steps to the south and east, over a broad landing
  st([12, -34.2, L], [18, -34.2, L], [8, -29.4, H], [14, -29.4, H]); st([18, -34.2, L], [22.5, -34.2, L], [14, -29.4, H], [18.2, -29.4, M]); st([22.5, -34.2, L], [27, -34.2, L], [18.2, -29.4, M], [cu, -29.4, M]); st([27, -34.2, L], [27, -25.6, L], [cu, -29.4, M], [cu + 1.5, -26.9, M]);
  st([10, -36.6], [29.4, -36.6], [12, -34.2, L], [27, -34.2, L]); st([29.4, -36.6], [29.4, -17], [27, -34.2, L], [27, -17, L]); g([[27, -25.6, L], [27, -17, L], [cu + R, -17, L], [cu + R, -22, L], [cu + 4.5, -24.6, L], [cu + 1.5, -26.9, L]], slate);
  const wallStone = { c: '#9a9484', r: .88 }, rail = arc.map((p) => pt(...p)), wall = arc.map((p) => pt(p[0], p[1])); g([[cu, -29.4, M], [cu + 1.5, -26.9, M], arc[1], arc[0]], paved); s.solid(wall.slice(1), M + .9, false); for (let i = 1; i < 9; i++) { const f = frame(wall[i], wall[i + 1]); F.block(f, 0, G - .3, f.l, M + .35, -.35, 0, wallStone, { ends: false, back: true }).block(f, 0, M + .35, f.l, M + .95, -1, -.05, hedge, { ends: false, back: true }); } s.railing(rail.slice(1).map((p) => [p[0], p[1], M + .35]), .7, bar); s.railing([pt(12.1, -34.1, L), pt(8.1, -29.5, H)], 1.05, bar);
  // the entrance below the terrace: short round columns, dark glass behind, a deep blank beam
  const f = line([-8.4, -29.4], [8, -29.4]), cast = { c: '#87816f', r: .9, finish: FINISH.concrete }, name = 'VANCOUVER ART GALLERY'; F.block(f, 0, 33.7, f.l, H + .35, -.5, .9, cast).block(f, 0, H + .35, f.l, H + .95, -.7, .5, hedge, { back: true }); letters(F, f, name, (f.l - textWidth(name, .62)) / 2, 34.3, .62, .98, { c: '#c9ccc9', r: .3, m: .5, glow: .25 }); s.solid([pt(-8.4, -29.4), pt(8, -29.4)], H + .9, false); F.glazing(line([-8.4, -26.6], [8, -26.6]), 0, 16.4, G, 34.2, { bay: 2, floor: 3.8, list: panes, lit: .7, id: 70, line: bar, d: 0 }); for (let i = 0; i < 6; i++) { const p = pt(-6.6 + i * 2.7, -28.9); s.kit.cyl(.42, .42, 3.4, 16, plain, p[0], 32, -p[1]); } s.solid([pt(-8.4, -26.6), pt(8, -26.6)], H, false);
  { const e = (u, v) => pt(u, v, s.height(pt(u, -30.2)) + .06); F.flat([e(-8.6, -30.4), e(8.4, -30.4), e(8.4, -26.5), e(-8.6, -26.5)], slate); }      // its floor: the terrace above took the mapped ground away
  // sunshades and tables
  for (const [u, v] of [[-3, -23], [1.8, -20.5], [6.4, -24], [10.2, -20.5]]) { const p = pt(u, v), k = s.kit; k.cyl(.03, .03, 2.6, 6, bar, p[0], H + 1.3, -p[1]); k.cyl(1.7, .06, .55, 8, cloth[3], p[0], H + 2.6, -p[1]); k.cyl(.45, .45, .04, 12, dark, p[0], H + .74, -p[1]); for (let i = 0; i < 3; i++) { const a = i * 2.1 + u; s.box(p[0] + Math.cos(a) * .85, p[1] + Math.sin(a) * .85, H, .42, .42, .45, bar, a); } }
  for (let i = 0; i < 5; i++) { const p = pt(-7.6 + i * 1.75, -28.2); s.kit.cyl(.5, .42, 1.6, 9, hedge, p[0], H + .8, -p[1]); s.kit.cyl(.45, .05, 3.6, 9, hedge, p[0], H + 3.4, -p[1]); }
  for (const [c, a, b] of [[0, 1, 3], [3.94, 2, 0]]) { const w = line([c - .8, -18.5], [c + .8, -18.5]); F.block(w, 0, 36.7, w.l, 42.6, -.02, .02, cloth[a], { back: true }); F.block(w, .25, 37.2, w.l - .25, 39.6, .02, .03, cloth[b], { back: false }); }
  // the glass corner shop between the round wall and the building
  { const box = rect(25.4, -20, 28, -16.95), top = 34.3; wallsOf([[25.4, -20], [28, -20], [28, -16.95], [25.4, -16.95]]).slice(0, 2).forEach((w, k) => F.glazing(w, 0, w.l, L, top, { bay: 1.3, floor: 2.8, list: panes, lit: 1, id: 74 + k, line: bar, d: 0 })); F.prism(rect(25.1, -20.3, 28.3, -16.95), top, top + .3, plain); s.solid(box, top); }
  court(s);
  s.ledges(slate);
}

// The paved court between the terrace, the annex and the sunken squares, out to Howe Street: long brown-grey slabs (photo of 2016). A bed of
// grass stays at the corner
function court(s) {
  const slab = { c: '#7f7465', r: .85, finish: FINISH.slabs + .275 }, curb = { c: '#98917f', r: .9 };
  for (const [u0, v0, u1, v1] of [[-5.9, -47, 39.5, -36.7], [-6.3, -36.7, 10, -29.7], [29.5, -36.7, 40, -27], [-5.9, -78, -2.6, -46.8]]) { const n = Math.ceil((v1 - v0) / 1.6), m = Math.max(1, Math.ceil((u1 - u0) / 1.6)); const rows = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: m + 1 }, (_, i, u = u0 + (u1 - u0) * i / m, q = pt(u, v0 + (v1 - v0) * j / n), h = s.height(q)) => [...q, j || v0 !== -47 || u < 25 ? h + .07 : h + Math.max(.07, (30.7 - h) * Math.min(1, (39.5 - u) / 6.5))])); if (v0 === -47) rows.unshift(rows[0].map(([x, y, z]) => [x - .35, y - .35, z - .16])); s.run(rows, slab, { step: 4 }); }        // laid just over the mapped lawn, its south edge meets the paving round the sunken square
  s.coping([pt(29.7, -17.2), pt(29.7, -27), pt(40, -27)].map(([x, y]) => [x, y, (s.land.at(x, y) ?? s.terrain.ground(x, y)) + .1]), .28, .4, curb);
}

// The plaza towards Georgia Street: thousands of trapezoid pavers in taupe with pale ones scattered through, red chairs, planters
function plaza(s, F) {
  for (const u of [-30, -18, 0, 18, 30]) s.lamp(...pt(u, 32, 33.6), 3, { reach: 17, power: .6, glow: false });      // warm light in front of the steps and the wings (a photo of 2019, strength estimated)
  const bed = { c: '#6f685e', r: .95 };
  for (const [u0, v0, u1, v1] of PAVED) {
    const rows = Array.from({ length: Math.ceil((v1 - v0) / 4) + 1 }, (_, j, a = Math.ceil((v1 - v0) / 4)) => Array.from({ length: 6 }, (_, i) => pt(u0 + (u1 - u0) * i / 5, v0 + (v1 - v0) * j / a, null))); s.run(rows, bed, { step: 4 });
  }
  const red = { c: '#c5342b', r: .5 }, tub = { c: '#4d4b48', r: .9 };
  for (const [u, v] of [[-17, 37], [-13.5, 40], [-18.5, 44], [15, 36], [19, 39], [22.5, 35.5]]) {
    const at = (a, r) => pt(u + Math.cos(a) * r, v + Math.sin(a) * r), p = pt(u, v), z = s.land.at(...p) ?? G; s.kit.cyl(.03, .03, .7, 6, red, p[0], z + .36, -p[1]); s.kit.cyl(.42, .42, .03, 14, red, p[0], z + .72, -p[1]);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + u, c = at(a, .85), k = Math.PI / 4 - a, b = at(a, 1.06); s.box(c[0], c[1], z + .43, .44, .44, .03, red, -k); s.box(b[0], b[1], z + .46, .04, .42, .4, red, -k); for (const e of [-.18, .18]) for (const o of [-.18, .18]) s.rod([c[0] + e, c[1] + o, z], [c[0] + e, c[1] + o, z + .43], .013, red, 4); }
    const t = pt(u + 2.1, v + 1.3), h = s.land.at(...t) ?? G; F.prism(rect(u + 1.75, v + .95, u + 2.45, v + 1.65), h - .05, h + .62, tub); s.kit.ball(.42, hedge, t[0], h + .8, -t[1], 8); s.solid(rect(u + 1.75, v + .95, u + 2.45, v + 1.65), h + .62);
  }
}

// the paving stones on it
const PAVED = [[-22, 30.6, 28, 70.5], [-31, 16.8, -12.6, 30.6], [12.6, 16.8, 31, 30.6]];
function stones(s, F) {
  const tones = ['#7f7469', '#8b8074', '#756b61', '#918579', '#84796d'].map((c) => ({ c, r: .9 })), pale = { c: '#c9c2b6', r: .85 }, W = .98, D = .62;
  for (const [u0, v0, u1, v1] of PAVED) {
    const n = Math.round((u1 - u0) / W), m = Math.round((v1 - v0) / D);
    // corners shared by neighbours are pushed about, so every stone is a different four-sided one
    const X = (i, j) => { const e = i === 0 || i === n, g = j === 0 || j === m, u = u0 + (u1 - u0) * i / n + (e ? 0 : (rnd(i, j, 1) - .5) * .62), v = v0 + (v1 - v0) * j / m + (g ? 0 : (rnd(i, j, 2) - .5) * .36); return [u, v]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const c = [X(i, j), X(i + 1, j), X(i + 1, j + 1), X(i, j + 1)], mu = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, mv = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4, r = rnd(i, j, 3), st = r < (Math.sin(mu * .55 + mv * .38 + Math.sin(mv * .21) * 2) > .45 ? .42 : .09) ? pale : tones[Math.floor(rnd(i, j, 4) * 5)];
      const q = c.map(([u, v]) => { const l = Math.hypot(u - mu, v - mv), k = 1 - .03 / l, p = pt(mu + (u - mu) * k, mv + (v - mv) * k); return [...p, (s.land.at(...p) ?? s.terrain.ground(...p) + .15) + .012]; }); F.quad(...q, st);
    }
  }
}

// Two lions lying on the blocks beside the steps, paws over the edge, looking out over the plaza
function lions(s) {
  for (const e of [-1, 1]) {
    const cu = e * 6.55, z = 34.05;
    const ball = (u, v, h, ru, rv, rh, st, n = 12, wild = 0) => { const rows = [], N = wild ? 12 : 7; for (let j = 0; j <= N; j++) { const t = j / N * Math.PI, r = Math.sin(t) + 1e-3, y = -Math.cos(t); rows.push(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, w = 1 + (rnd(i % n, j, 9) - .5) * wild * Math.sin(t), p = pt(cu + u + Math.cos(a) * r * ru * w, v + Math.sin(a) * r * rv * w); return [p[0], z + h + y * rh * w, -p[1]]; })); } s.kit.loft(rows, st); };
    ball(0, 22.7, .72, .85, 1.35, .74, granite, 14); ball(0, 21.8, .62, 1.02, .75, .66, granite, 14); ball(0, 23.7, 1.1, .98, .85, 1.12, mane, 22, .22); ball(0, 24.15, 1.55, 1.0, .62, 1.0, mane, 24, .26); ball(0, 24.8, 1.72, .52, .5, .56, granite, 14); ball(0, 24.6, 2.12, .44, .4, .26, granite); ball(0, 25.12, 1.52, .38, .32, .32, granite); ball(0, 25.36, 1.66, .17, .1, .1, mane, 8); ball(0, 25.0, 1.2, .3, .3, .2, granite, 10);
    // the mane in locks: rings round the face, longer ones down the chest
    for (let k = 0; k < 3; k++) for (let i = 0; i < 15; i++) { const t = (i + k * .5) / 15 * Math.PI * 2, R = .55 + k * .19, w = .8 + rnd(i, k, 7) * .5; ball(Math.cos(t) * R, 24.62 - k * .24, 1.68 + Math.sin(t) * R * 1.02, .22 * w, .16, .25 * w, mane, 7); }
    for (let i = 0; i < 16; i++) { const c = (i % 4 - 1.5) * .3 + (rnd(i, 3) - .5) * .12, h = 1.2 - Math.floor(i / 4) * .3; ball(c, 24.62 + (1.2 - h) * .16, h, .13, .16, .28, mane, 7); }
    for (const o of [-1, 1]) { ball(o * .5, 24.5, 2.22, .15, .1, .17, granite, 8); ball(o * .23, 25.1, 1.95, .07, .06, .06, bar, 6); ball(o * .16, 25.32, 1.47, .16, .14, .15, granite, 8); ball(o * .7, 24.85, .25, .27, 1.0, .25, granite); for (let i = 0; i < 4; i++) ball(o * .7 + (i - 1.5) * .14, 25.7, .13, .1, .24, .13, granite, 8); ball(o * .92, 22.1, .45, .34, .85, .46, granite); }
  }
}

// four small boats of our own on the roof corners
function boats(s) {
  const spots = [[8.5, 15.7, 0, '#2f7f8a', 0], [-8.5, 15.7, 0, '#e6e1d2', 1], [8.5, -15.7, Math.PI, '#d98a2b', 0], [-8.5, -15.7, Math.PI, '#39506b', 1]];
  for (const [u, v, a, c, mast] of spots) {
    const paint = { c, r: .5 }, z = 51.5, sec = (t) => { const w = .62 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.4)) + .02, k = .22 * t * t; return [[-w, .62 + k], [-w * .75, .2 + k], [0, k], [w * .75, .2 + k], [w, .62 + k]].map(([d, h]) => { const p = pt(u + (t * 2.4) * Math.cos(a) - d * Math.sin(a), v + (t * 2.4) * Math.sin(a) + d * Math.cos(a)); return [p[0], z + h, -p[1]]; }); };
    s.kit.loft(Array.from({ length: 11 }, (_, i) => sec(i / 5 - 1)), paint); s.kit.loft(Array.from({ length: 11 }, (_, i) => sec(i / 5 - 1).reverse()), { c: '#7d6a4f', r: .8 }); const p = pt(u, v); s.box(p[0], p[1], 51.1, 1, .5, .42, shade, -Math.PI / 4 + a); if (mast) { s.rod([...p, z + .2], [...p, z + 3], .05, bar, 6); const q = pt(u + 1.5 * Math.cos(a), v); s.raw([p[0], z + 2.9, -p[1], p[0], z + .8, -p[1], q[0], z + .8, -q[1], p[0], z + 2.9, -p[1], q[0], z + .8, -q[1], p[0], z + .8, -p[1]], cloth[3]); }
  }
}
