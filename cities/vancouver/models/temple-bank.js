// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The temple bank of 1908 at 698 West Hastings Street, on the corner of Granville (architects Darling and Pearson of Toronto): grey stone,
// two Ionic columns on Hastings Street and six on Granville, scroll brackets between the windows under a wide copper cornice, a dark iron
// canopy, and the street clock of 1906 in front. A jeweller's shop since 1994; here it carries no name. One of the buildings in old-banks.js.
// Measured in the 2016 federal laser scan: the ledge over the street storey, cornice, parapet, roof and the canopy. Outline: OpenStreetMap.
// Worked out from two openly licensed photos (2006 and 2011, listed in docs/OLD-BUILDINGS.md) set against the scan: every height between
// ledge and cornice, columns, piers, windows, doors and the clock. From postcards of 1908 to 1910: fourteen openings under the cornice on Granville.
// Estimated: the wall towards the lane, the boxes on the roof, the inside behind the shop windows, and which lights are on at night.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { plan } from '../../../src/world/gothic.js';
import { column, console as bracket, courses, lathe, roll, scrolls, sheet } from '../../../src/world/classical.js';

// u along Granville Street towards the harbour, v towards Granville Street. Depths `d` count from the faces of the corner piers, negative is inwards
const AT = [513, 42], { pt, wall: side, rect } = plan(...AT), U0 = -17.85, U1 = 17.85, V0 = -8.75, V1 = 9.35, FOOT = 18.6;
const washed = (x, y, z) => z > 24 ? .03 * Math.max(0, 1 - (z - 24) / 13) : 0;                 // small floodlights on the ledge shine up the columns
const stone = { c: '#b0ada5', r: .9, finish: FINISH.ashlar, glow: washed }, trim = { c: '#b7b4ab', r: .88, glow: washed }, carved = { c: '#aeaba1', r: .92, glow: washed }, foot = { c: '#aba8a0', r: .9 }, joint = { c: '#6f6d68', r: .95 }, rear = { c: '#a5a299', r: .95, finish: FINISH.ashlar };
const copper = { c: '#2c3936', r: .6, m: .25 }, soffit = { c: '#2a4a42', r: .75 }, patina = { c: '#6fae97', r: .8 }, sheets = ['#3a4643', '#35413f', '#3f4d48', '#4b6a5f'].map((c) => ({ c, r: .6, m: .2 })), tar = { c: '#6d6b66', r: 1 }, box = { c: '#a9a7a0', r: .85 };
const iron = { c: '#22272a', r: .5, m: .3 }, black = { c: '#17181a', r: .55 }, cloth = { c: '#191a1c', r: .95 }, wood = { c: '#6b4022', r: .45, glow: .02 }, brass = { c: '#a88a4c', r: .35, m: .7 }, bulb = { c: '#fff1d6', r: .3, glow: .8 }, spot = { c: '#fff0d2', r: .3, glow: .7 };
const curtains = ['#8d8c86', '#85847f', '#94938d'].map((c) => ({ c, r: .16 })), panes = ['#2b3236', '#343b3e', '#23292c'].map((c) => ({ c, r: .1, m: .15 })), lit = { c: '#6d6250', r: .1, glow: .2 }, display = { c: '#c9a26b', r: .5, glow: .2 }, cushion = { c: '#efe6d6', r: .8, glow: .28 }, clear = { c: '#a9c4c8' };
const casing = { c: '#26302f', r: .55, m: .35 }, dial = { c: '#eef0ea', r: .4, glow: .34 }, rim = { c: '#a9d8b1', r: .4, glow: .26 }, ink = { c: '#15171a', r: .6 };

const LEDGE = 23.6, TIER = 24.35, SHAFT = 24.12, CAP = 35.3, BEAM = 35.75, ATTIC = 38.03, HEAD = 39.75, EAVES = 40.8, EDGE = 41.5, TOP = 43.4, ROOF = 43.1;
const OUT = .62, WALL = -1.5, GLASS = -1.85, AXIS = -.92, SILL = 25.05, SPRING = 31.3, STRING = 34.3, JOINTS = [20.5, 21.05, 21.6, 22.15, 22.7];
const FOOTING = [[OUT, 22.78], [OUT, 22.9], [.68, 22.95], [.75, 23.1], [.75, LEDGE], [WALL, LEDGE]];
const ENTAB = [[WALL, BEAM], [.03, BEAM], [.03, 36.2], [.1, 36.24], [.1, 36.32], [.03, 36.34], [.03, 36.86], [.2, 36.9], [.26, 37], [.26, 37.72], [.34, 37.78], [.42, 37.94], [.42, 38], [-.95, ATTIC]];
const CROWN = [[0, EAVES], [.12, 40.86], [.12, 41], [1.15, 41], [1.15, 41.24], [1.24, 41.34], [1.3, EDGE - .02], [1.3, EDGE], [.15, EDGE + .1]];
const some = (list, ...k) => list[Math.floor(rnd(...k) * list.length)];
const CLOCK = [11.6, 14];

// The two fronts from left to right. a, b: the opening between the corner piers; cols: middles of the columns; n: windows under the cornice
const HAST = { id: 1, f: side([U1, V0], [U1, V1]), a: 2.6, b: 15.4, cols: [5.75, 12.25], n: 7 }, GRAN = { id: 2, f: side([U1, V1], [U0, V1]), a: 2.52, b: 33.18, cols: [-11.2, -6.72, -2.24, 2.24, 6.72, 11.2].map((u) => 17.85 + u), n: 14 };
const GAP = [7.05, 11.05];                             // the way in on Hastings Street, between the two halves of the street storey
const shops = (F, f, list) => list.map(([m, w, lo = 20.45, hi = 22.85]) => [m - w / 2, lo, m + w / 2, hi]);

// Windows of the jeweller: a wooden box with something bright in it, a black awning without a name over the glass
function showcase(F, s, f, [x0, z0, x1, z1], awning = true) {
  const back = OUT - .75, d = OUT - .14, top = awning ? z1 - .5 : z1; if (F.far) return F.rect(f, x0, z0, x1, z1, d, panes[0]);
  for (const [p, q, a, b] of [[x0, x0, OUT, back], [x1, x1, back, OUT]]) F.quad(f(p, z0, a), f(q, z0, b), f(q, z1, b), f(p, z1, a), wood); F.quad(f(x0, z0, OUT + .04), f(x1, z0, OUT + .04), f(x1, z0, back), f(x0, z0, back), brass).quad(f(x0, z1, back), f(x1, z1, back), f(x1, z1, OUT), f(x0, z1, OUT), wood).rect(f, x0, z0, x1, z1, back, display);
  if (F.part !== 'fine') s.panel(f(x0, z0, d), f(x1, z0, d), f(x1, top, d), f(x0, top, d), clear, s.thin);
  for (const [a, b, c, e] of [[x0, z0, x0 + .07, top], [x1 - .07, z0, x1, top], [x0, z0, x1, z0 + .06]]) F.block(f, a, b, c, e, d - .02, d + .06, wood);
  if (awning) F.block(f, x0 - .04, top, x1 + .04, z1 + .02, d, OUT + .22, cloth, { back: true });
  F.fine(() => { const n = Math.max(1, Math.round((x1 - x0) / .55)); for (let i = 0; i < n; i++) { const m = x0 + (i + .5) * (x1 - x0) / n, h = .22 + .3 * rnd(m * 10, i); F.block(f, m - .13, z0, m + .13, z0 + h, back + .15, back + .42, some([cushion, brass, wood], m * 9, i, 2)); } });
}
// a small case with a frame of its own beside the corner
function vitrine(F, f, m) { const [x0, x1, z0, z1] = [m - .36, m + .36, 21, 22.05]; if (F.far) return; F.block(f, x0 - .12, z0 - .14, x1 + .12, z0, OUT, OUT + .1, casing).block(f, x0 - .12, z1, x1 + .12, z1 + .14, OUT, OUT + .1, casing).block(f, x0 - .18, z1 + .14, x1 + .18, z1 + .22, OUT, OUT + .16, casing).block(f, x0 - .12, z0, x0, z1, OUT, OUT + .1, casing).block(f, x1, z0, x1 + .12, z1, OUT, OUT + .1, casing).rect(f, x0, z0, x1, z1, OUT + .03, display); F.fine(() => F.block(f, m - .12, z0, m + .12, z0 + .4, OUT + .03, OUT + .08, cushion)); }

// a wreath with a shield in the round field over a window
function wreath(F, f, m, z, r, d) {
  F.fine(() => {
    const ring = (rx, ry, w, h, n, a0 = 0, a1 = Math.PI * 2) => { const p = (i, e) => { const a = a0 + (a1 - a0) * i / n; return [m + Math.cos(a) * (rx + e), z + Math.sin(a) * (ry + e)]; }; for (let i = 0; i < n; i++) { const [A, B, C, D] = [p(i, w), p(i + 1, w), p(i + 1, -w), p(i, -w)]; F.quad(f(...A, d + h), f(...B, d + h), f(...C, d + h), f(...D, d + h), carved).quad(f(...B, d + h), f(...A, d + h), f(...A, d), f(...B, d), carved).quad(f(...D, d + h), f(...C, d + h), f(...C, d), f(...D, d), carved); } };
    ring(r * .4, r * .36, r * .05, .1, 16); for (const e of [0, 1]) { const a = (t) => e ? Math.PI - t : t; ring(r * .58, r * .5, r * .045, .07, 10, a(-.9), a(1.35)); ring(r * .76, r * .66, r * .06, .09, 10, a(-.7), a(1.2)); ring(r * .92, r * .82, r * .035, .05, 10, a(-.3), a(1)); for (let i = 0; i < 6; i++) { const t = a(-.5 + i * .34); roll(F, f, m + Math.cos(t) * r * .84, z + Math.sin(t) * r * .72, r * .1, d, d + .1, carved, e ? -1 : 1, { turns: 1, n: 7, back: false }); } }
    roll(F, f, m - r * .17, z + r * .56, r * .14, d, d + .12, carved, -1, { turns: 1, n: 7, back: false }); roll(F, f, m + r * .17, z + r * .56, r * .14, d, d + .12, carved, 1, { turns: 1, n: 7, back: false });
    F.block(f, m - r * .2, z - r * .62, m + r * .2, z - r * .46, d, d + .1, carved);
  });
}
// two or three plain windows side by side under the beam, with stone between them
function upper(F, f, m, w, n, post, id) { const W = n * w + (n - 1) * post, x = m - W / 2; for (let i = 0; i < n; i++) { const a = x + i * (w + post), b = a + w, z = STRING + (BEAM - STRING) * .52, st = some(panes, id, i, 3); F.quad(f(a, STRING, WALL), f(a, STRING, GLASS), f(a, BEAM, GLASS), f(a, BEAM, WALL), trim).quad(f(b, STRING, GLASS), f(b, STRING, WALL), f(b, BEAM, WALL), f(b, BEAM, GLASS), trim).rect(f, a, STRING, b, BEAM, GLASS, rnd(id, i, 8) < .3 ? lit : st); if (!F.far) F.block(f, a, z - .035, b, z + .035, GLASS, GLASS + .07, black, { ends: false }).block(f, a, STRING, a + .06, BEAM, GLASS, GLASS + .06, black, { top: false, under: false }).block(f, b - .06, STRING, b, BEAM, GLASS, GLASS + .06, black, { top: false, under: false }); } return Array.from({ length: n }, (_, i) => [x + i * (w + post), STRING, x + i * (w + post) + w, BEAM]); }
// a tall window behind the columns: curtains, dark bars
function tall(F, f, x0, x1, z0, z1, bars, id, d = GLASS) { F.rect(f, x0, z0, x1, z1, d, some(curtains, id, 5)); if (F.far) return; for (const x of bars) F.block(f, x - .055, z0, x + .055, z1, d, d + .1, black, { top: false, under: false }); for (const z of [z0 + .05, z0 + (z1 - z0) * .8]) F.block(f, x0, z - .05, x1, z + .05, d, d + .09, black, { ends: false }); F.fine(() => { const n = Math.round((x1 - x0) / .17); for (let i = 1; i < n; i++) { const x = x0 + i * (x1 - x0) / n; if (bars.every((b) => Math.abs(b - x) > .1)) F.block(f, x - .012, z0 + .1, x + .012, z1, d, d + .03, curtains[1], { top: false, under: false }); } }); }

function granvilleBay(F, f, x0, x1, m, id) {
  const w = 1.15, crown = 1.42, holes = upper(F, f, m, .95, 2, .36, id);
  // the wall round the window: up to the ledge under the small windows an arch, above it the openings
  F.arch(f, x0, LEDGE, x1, STRING, [m - w, SILL, m + w, SPRING], WALL - GLASS, { wall: stone, side: trim, pane: null, d: WALL, n: F.far ? 6 : 14 }); courses(F, f, x0, x1, STRING, BEAM, WALL, [], holes, stone);
  sheet(F, f, [[m - w, 30.75], [m + w, 30.75], ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return [m + Math.cos(a) * w, SPRING + Math.sin(a) * w]; })], GLASS + .1, trim); F.quad(f(m - w, 30.75, GLASS), f(m + w, 30.75, GLASS), f(m + w, 30.75, GLASS + .1), f(m - w, 30.75, GLASS + .1), trim);
  tall(F, f, m - w, m + w, SILL, 30.75, [m - w + .05, m - .62, m + .62, m + w - .05], id); wreath(F, f, m, SPRING + .28, .98, GLASS + .1);
  if (F.far) return; F.block(f, m - w, 30.02, m + w, 30.75, GLASS, GLASS + .3, cloth, { ends: true }).block(f, x0, SILL - .24, x1, SILL, WALL, WALL + .16, trim, { ends: false });
  const n = 14, p = (i, r) => { const a = Math.PI - i / n * Math.PI; return [m + Math.cos(a) * r, SPRING + Math.sin(a) * r]; }; for (let i = 0; i < n; i++) { const [A, B, C, D] = [p(i, w), p(i + 1, w), p(i + 1, crown), p(i, crown)], d = WALL + .07; F.quad(f(...A, d), f(...B, d), f(...C, d), f(...D, d), trim).quad(f(...D, d), f(...C, d), f(...C, WALL), f(...D, WALL), trim).quad(f(...B, d), f(...A, d), f(...A, WALL), f(...B, WALL), trim); }      // the moulding round the arch
}
// Hastings Street: a wide bay over the way in, with a framed panel, and a narrow one on either side
function hastingsBay(F, f, x0, x1, m, k) {
  const mid = k === 1, w = mid ? 1.35 : .55, lo = mid ? 25.75 : SILL, hi = 30.75, holes = upper(F, f, m, mid ? .92 : .85, mid ? 3 : 1, .3, 40 + k); courses(F, f, x0, x1, STRING, BEAM, WALL, [], holes, stone);
  courses(F, f, x0, x1, mid ? 24.6 : LEDGE, STRING, WALL, [], [[m - w, lo, m + w, hi]], stone); for (const [p, a, b] of [[m - w, WALL, GLASS], [m + w, GLASS, WALL]]) F.quad(f(p, lo, a), f(p, lo, b), f(p, hi, b), f(p, hi, a), trim); F.quad(f(m - w, hi, GLASS), f(m + w, hi, GLASS), f(m + w, hi, WALL), f(m - w, hi, WALL), trim).quad(f(m - w, lo, WALL), f(m + w, lo, WALL), f(m + w, lo, GLASS), f(m - w, lo, GLASS), trim);
  tall(F, f, m - w, m + w, lo, hi, mid ? [m - w + .05, m - .75, m + .75, m + w - .05] : [m - w + .05, m + w - .05], 50 + k); if (F.far) return;
  for (const [a, b, d] of [[31.05, 31.2, .14], [31.2, 31.38, .24], [31.38, 31.46, .3]]) F.block(f, x0, a, x1, b, WALL, WALL + d, trim, { ends: false }); if (!mid) F.block(f, m - w, hi - .7, m + w, hi, GLASS, GLASS + .3, cloth);
  const [p0, p1] = [Math.max(x0 + .2, m - (mid ? 1.95 : .8)), Math.min(x1 - .2, m + (mid ? 1.95 : .8))]; for (const [e, d, t] of [[0, .1, .26], [.26, .05, .1]]) for (const [a, b, c, g] of [[p0 + e, 31.75 + e, p1 - e, 31.75 + e + t], [p0 + e, 33.45 - e - t, p1 - e, 33.45 - e], [p0 + e, 31.75 + e + t, p0 + e + t, 33.45 - e - t], [p1 - e - t, 31.75 + e + t, p1 - e, 33.45 - e - t]]) F.block(f, a, b, c, g, WALL, WALL + d, trim);
  F.block(f, x0, SILL - .24 + (mid ? .7 : 0), x1, SILL + (mid ? .7 : 0), WALL, WALL + .16, trim, { ends: false });
  F.fine(() => { for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const t = i / 6, x = m + e * (p1 - p0) * (.06 + .32 * t), z = 33.62 - .28 * t * t + .1 * Math.sin(t * 9), r = .13 - .06 * t; lathe(F, f(x, 0, WALL + .06), [[.02, z - r], [r, z], [.02, z + r]], carved, { sides: 6 }); F.block(f, m + e * (i + .5) * (p1 - p0) * .06 - .1, 31.7 - .08 * Math.cos(i), m + e * (i + .5) * (p1 - p0) * .06 + .1, 31.86, WALL + .08, WALL + .16, carved); } });
}

// The corner pier or the pier at an end, from a to b, with a stepped foot and a moulded head; l, r: side faces towards a street front of its own ('turn') or into the bay
function pier(F, f, a, b, l, r) {
  const boxed = (e, z0, z1, st) => { const x0 = a - (l === 'turn' ? e : l ? e : 0), x1 = b + (r ? e : 0); F.rect(f, x0, z0, x1, z1, e, st); if (l === true) F.quad(f(x0, z0, WALL), f(x0, z0, e), f(x0, z1, e), f(x0, z1, WALL), st); if (r === true) F.quad(f(x1, z0, e), f(x1, z0, WALL), f(x1, z1, WALL), f(x1, z1, e), st); }, lid = (e, z, up) => { const x0 = a - (l ? e : 0), x1 = b + (r ? e : 0), q = [f(x0, z, e), f(x1, z, e), f(x1, z, WALL), f(x0, z, WALL)]; F.quad(...(up ? q : q.reverse()), trim); };
  boxed(0, SHAFT, CAP, stone); boxed(.4, LEDGE, 24.1, stone); if (F.far) { boxed(.2, CAP, BEAM, trim); lid(.4, 24.1, true); return; }
  boxed(.62, 24.1, 24.2, trim); lid(.62, 24.1, false); boxed(.55, 24.2, TIER, trim); lid(.62, 24.2, true); lid(.55, TIER, true);
  for (const [e, z0, z1] of [[.3, TIER, 24.62], [.24, 24.62, 24.72], [.12, 24.72, 24.86], [.05, 24.86, 24.96]]) { boxed(e, z0, z1, trim); lid(e, z1, true); }
  for (const [e, z0, z1] of [[.05, CAP - .12, CAP - .04], [.1, CAP + .05, CAP + .18], [.17, CAP + .18, CAP + .3], [.24, CAP + .3, BEAM]]) { boxed(e, z0, z1, trim); lid(e, z0, false); if (z1 < BEAM - .01) lid(e, z1, true); }
}
// the storey under the cornice: deep windows with a scroll bracket in front of every pier
function attic(F, o) {
  const { f, a, b, n, id } = o, w = .7, c = (b - a - (n - 1) * w) / n, back = -.95; F.rect(f, 0, ATTIC, a, HEAD, 0, stone).rect(f, b, ATTIC, f.l, HEAD, 0, stone).rect(f, 0, HEAD, f.l, EAVES, 0, stone);
  F.quad(f(a, HEAD, back), f(b, HEAD, back), f(b, HEAD, 0), f(a, HEAD, 0), trim).quad(f(a, ATTIC, 0), f(a, ATTIC, back), f(a, HEAD, back), f(a, HEAD, 0), stone).quad(f(b, ATTIC, back), f(b, ATTIC, 0), f(b, HEAD, 0), f(b, HEAD, back), stone);
  for (let i = 0; i < n; i++) {
    const x = a + i * (c + w), y = x + c; F.rect(f, x, ATTIC, y, HEAD, back, rnd(id, i, 6) < .25 ? lit : some(panes, id, i, 7)); if (i < n - 1) { F.block(f, y + .04, ATTIC, y + w - .04, HEAD, back, -.52, trim, { top: false, under: false }).rect(f, y, ATTIC, y + .04, HEAD, back, trim).rect(f, y + w - .04, ATTIC, y + w, HEAD, back, trim); bracket(F, f, y + w / 2, .52, ATTIC, HEAD, -.52, -.04, trim); }
    if (!F.far) F.block(f, x, ATTIC + .7, y, ATTIC + .77, back, back + .07, black, { ends: false });
  }
}
// everything carved on the bands: blocks with drops, the chain of rings, blocks under the copper
function bands(F, o) {
  const { f, a, b, id } = o; F.fine(() => {
    const n = Math.round((b - a) / .76); for (let i = 0; i < n; i++) { const m = a + (i + .5) * (b - a) / n; F.block(f, m - .19, 36.34, m + .19, 36.86, .03, .13, trim, { top: false }).block(f, m - .22, 36.78, m + .22, 36.87, .03, .17, trim, { top: false }); for (const e of [-.11, 0, .11]) F.block(f, m + e - .035, 36.26, m + e + .035, 36.35, .1, .15, trim); }
    for (const [p, q] of [[.25, a - .35], [b + .35, f.l - .25]]) if (q - p > 1) for (const [x, y] of [[p, (p + q) / 2 - .3], [(p + q) / 2 + .3, q]]) F.block(f, x, 36.48, y, 36.7, .03, .1, carved);
    const k = Math.round((f.l + .4) / .52), r = .24, z = 37.36; for (let i = 0; i < k; i++) { const m = -.2 + (i + .5) * (f.l + .4) / k, p = (j, e) => { const t = j / 8 * Math.PI * 2; return f(m + Math.cos(t) * (r + e), z + Math.sin(t) * (r + e), .31); }, g = (j, e) => { const t = j / 8 * Math.PI * 2; return f(m + Math.cos(t) * (r + e), z + Math.sin(t) * (r + e), .26); }; for (let j = 0; j < 8; j++) F.quad(p(j, .04), p(j + 1, .04), p(j + 1, -.05), p(j, -.05), carved).quad(g(j, .04), g(j + 1, .04), p(j + 1, .04), p(j, .04), carved).quad(p(j, -.05), p(j + 1, -.05), g(j + 1, -.05), g(j, -.05), carved); F.block(f, m - .07, z - .07, m + .07, z + .07, .26, .32, carved); }
    const t = Math.round((f.l + 1.6) / 1.08); for (let i = 0; i < t; i++) { const m = -.8 + (i + .5) * (f.l + 1.6) / t; F.block(f, m - .24, 40.84, m + .24, 41, .12, 1.02, soffit, { top: false }); F.block(f, m - .16, 40.8, m + .16, 40.85, .35, .85, patina, { top: false }); }
  });
}
// the copper parapet in sheets, green where the water runs
function parapet(F, o) {
  const { f, id } = o, n = Math.round(f.l / .95), d = .15; if (F.far) return F.rect(f, -d, EDGE + .05, f.l + d, TOP, d, sheets[0]);
  for (let i = 0; i < n; i++) { const x = -d + i * (f.l + 2 * d) / n, y = -d + (i + 1) * (f.l + 2 * d) / n; F.rect(f, x, EDGE + .05, y, TOP, d, some(sheets, id, i, 3)); F.fine(() => { F.block(f, y - .025, EDGE + .1, y + .025, TOP, d, d + .05, copper, { under: false }); for (let k = 0; k < 3; k++) if (rnd(id, i, k, 9) < .45) { const u = x + .1 + rnd(id, i, k) * .7, h = .3 + 1.1 * rnd(id, i, k, 1), w = .05 + .12 * rnd(id, i, k, 2), t = TOP - .1; F.quad(f(u - w * .3, t - h, d + .03), f(u + w * .4, t - h * .9, d + .03), f(u + w, t, d + .03), f(u - w, t, d + .03), patina); } }); }
  F.block(f, -d - .06, TOP, f.l + d + .06, TOP + .07, -.35, d + .06, patina);
}

// The four-sided street clock on the sidewalk: iron post, a case with a round dial on every side, a ball on top
function clock(F, s, z) {
  const c = pt(...CLOCK), g = side([CLOCK[0] + 1, CLOCK[1]], [CLOCK[0] - 1, CLOCK[1]]), sq = (e) => rect(CLOCK[0] - e, CLOCK[1] - e, CLOCK[0] + e, CLOCK[1] + e), rows = [[.55, -.4, .22], [.44, .22, .34], [.38, .34, .6], [.33, .6, 1.95], [.37, 1.95, 2.02], [.33, 2.02, 2.16], [.4, 2.16, 2.24]];
  if (F.far) { F.prism(sq(.4), z - .4, z + 2.2, casing); F.prism(sq(.17), z + 2.2, z + 4.1, casing); F.prism(sq(.6), z + 4.1, z + 5.7, casing, casing, true); return; }
  for (const [e, a, b] of rows) F.prism(sq(e), z + a, z + b, casing, casing, true); lathe(F, c, [[.3, 2.24], [.3, 2.32], [.22, 2.4], [.22, 2.75], [.25, 2.78], [.25, 2.86], [.19, 2.9]].map(([r, h]) => [r, z + h]), casing); lathe(F, c, [[.185, z + 2.9], [.15, z + 3.82]], casing, { flutes: 12, deep: .025 }); lathe(F, c, [[.15, 3.82], [.2, 3.86], [.17, 3.92], [.28, 4.06], [.2, 4.1], [.3, 4.16], [.48, 4.24], [.56, 4.34]].map(([r, h]) => [r, z + h]), casing);
  const m = z + 4.96, R = .5; F.prism(sq(.5), z + 4.3, z + 5.62, casing, casing, true); F.prism(sq(.57), z + 5.56, z + 5.66, casing, casing, true); lathe(F, c, [[.24, 5.66], [.14, 5.76], [.09, 5.98], [.17, 6.05], [.215, 6.2], [.17, 6.34], [.02, 6.41]].map(([r, h]) => [r, z + h]), casing);
  for (const [a, b] of [[[1, .5], [-1, .5]], [[-1, -.5], [1, -.5]], [[.5, -1], [.5, 1]], [[-.5, 1], [-.5, -1]]].map((l) => l.map(([x, y]) => [CLOCK[0] + x, CLOCK[1] + y]))) {
    const f = side(a, b), n = 24, p = (i, r, d) => { const t = i / n * Math.PI * 2; return f(1 + Math.cos(t) * r, m + Math.sin(t) * r, d); };
    for (let i = 0; i < n; i++) F.quad(p(i, R + .1, 0), p(i + 1, R + .1, 0), p(i + 1, R + .1, .1), p(i, R + .1, .1), casing).quad(p(i, R + .1, .1), p(i + 1, R + .1, .1), p(i + 1, R - .03, .12), p(i, R - .03, .12), casing).quad(p(i, R - .03, .12), p(i + 1, R - .03, .12), p(i + 1, R - .03, .06), p(i, R - .03, .06), casing).quad(p(i, R, .06), p(i + 1, R, .06), p(i + 1, R - .1, .06), p(i, R - .1, .06), rim).tri(f(1, m, .06), p(i, R - .1, .06), p(i + 1, R - .1, .06), dial);
    F.fine(() => { for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2, [x, y] = [Math.sin(t), Math.cos(t)], q = (r, w) => f(1 + x * r + y * w, m + y * r - x * w, .068), w = i % 3 ? .016 : .028; F.quad(q(.27, -w), q(.39, -w), q(.39, w), q(.27, w), ink); } for (const e of [-1, 1]) { const q = [[0, .72], [.1, .84], [.26, .78], [.42, .68], [.58, .73], [.55, .62], [0, .62]].map(([x, y]) => [1 + e * x, m + y]); F.shape(f, q, .02, .08, casing); } });
  }
}

function draw(F, s) {
  const { f: h } = HAST, { f: g } = GRAN, land = (f, u, d = 1) => { const [x, y] = f(u, 0, d); return s.height([x, y]); }, glow = [], cut = (p) => F.far ? [p[0], ...p.slice(1, -1).filter((q, i, l) => i % 3 === 0 || i === l.length - 1), p.at(-1)] : p;
  const all = [[U1, V0], [U1, V1], [U0, V1], [U0, V0]].map((q) => pt(...q)), line = (o, ...p) => p.map(([u, v]) => pt(u, v));
  // the street storey: blocks with deep joints, small windows, and the ledge on which the columns stand
  const vg = V0 + GAP[0], vh = V0 + GAP[1], floor = land(h, 9) + .55, near = [[[U1, V0], [U1, vg - OUT], [U1 + WALL, vg - OUT]], [[U1 + WALL, vh + OUT], [U1, vh + OUT], [U1, V1], [U0, V1], [U0, V0]]]; for (const p of near) F.cornice(line(0, ...p), cut(FOOTING), trim, { closed: false });
  const hw = shops(F, h, [[4.1, 1], [14.55, 1]]), gw = shops(F, g, [[3.75, 1], [5.45, 1], ...[8.89, 13.37, 17.85, 26.81].map((m) => [m, 1.85]), [30.3, 1], [31.9, 1]]), door = [21.4, FOOT, 23.26, 22.85], small = [.75, FOOT, 1.5, 21.3];
  courses(F, h, 0, GAP[0], FOOT, 22.8, OUT, JOINTS, [hw[0], small], foot, { shade: joint }); courses(F, h, GAP[1], h.l + OUT, FOOT, 22.8, OUT, JOINTS, [hw[1]], foot, { shade: joint }); courses(F, g, -OUT, g.l + OUT, FOOT, 22.8, OUT, JOINTS, [...gw, door], foot, { shade: joint });
  for (const x of hw) showcase(F, s, h, x); for (const x of gw) showcase(F, s, g, x); vitrine(F, h, 17.05); vitrine(F, g, 1.2); F.rect(h, small[0], FOOT, small[2], small[3], OUT - .2, iron); for (const [p, a, b] of [[small[0], OUT, OUT - .2], [small[2], OUT - .2, OUT]]) F.quad(h(p, FOOT, a), h(p, FOOT, b), h(p, 21.3, b), h(p, 21.3, a), foot); F.quad(h(.75, 21.3, OUT - .2), h(1.5, 21.3, OUT - .2), h(1.5, 21.3, OUT), h(.75, 21.3, OUT), foot);
  // the way in on Hastings Street: three steps between the two halves, a carved frame, bronze doors
  { const l = side([U1 + OUT, vg], [U1 + WALL, vg]), r = side([U1 + WALL, vh], [U1 + OUT, vh]), t = OUT - WALL, m = 9.05, d = WALL, z = 23.5; for (const w of [l, r]) courses(F, w, 0, t, FOOT, 22.8, 0, JOINTS, [], foot, { shade: joint });
    F.rect(h, GAP[0] - OUT, LEDGE, GAP[1] + OUT, 24.6, d, stone); courses(F, h, GAP[0], GAP[1], FOOT, LEDGE, d, [], [[m - 1.05, FOOT, m + 1.05, z]], stone); F.quad(h(m - 1.05, floor, d), h(m - 1.05, floor, d - .5), h(m - 1.05, z, d - .5), h(m - 1.05, z, d), trim).quad(h(m + 1.05, floor, d - .5), h(m + 1.05, floor, d), h(m + 1.05, z, d), h(m + 1.05, z, d - .5), trim).quad(h(m - 1.05, z, d - .5), h(m + 1.05, z, d - .5), h(m + 1.05, z, d), h(m - 1.05, z, d), trim).rect(h, m - 1.05, FOOT, m + 1.05, z, d - .5, F.far ? panes[0] : lit);
    F.quad(h(GAP[0], floor, .05), h(GAP[1], floor, .05), h(GAP[1], floor, d - .5), h(GAP[0], floor, d - .5), foot); for (let i = 0; i < 3; i++) F.block(h, GAP[0], FOOT, GAP[1], floor - i * .183, .05 - (i ? 0 : .06) + (i - 1) * .3 * (i ? 1 : 0), .05 + i * .3, foot, { ends: false, under: false });
    if (!F.far) { for (const [a, b] of [[m - 1.35, m - 1.05], [m + 1.05, m + 1.35]]) F.block(h, a, floor, b, z + .1, d, d + .14, trim, { under: false }); F.block(h, m - 1.45, z + .1, m + 1.45, z + .5, d, d + .18, trim).block(h, m - 1.7, z + .5, m + 1.7, z + .66, d, d + .42, trim); F.fine(() => { for (let i = 0; i < 5; i++) { const x = m - 1.2 + i * .6; F.block(h, x - .09, z + .16, x + .09, z + .5, d + .18, d + .36, carved); } });
      const e = d - .5; F.block(h, m - .06, floor, m + .06, z, e, e + .1, brass).block(h, m - 1.05, 22.4, m + 1.05, 22.52, e, e + .1, brass); for (const x of [m - 1.05, m + .97]) F.block(h, x, floor, x + .08, z, e, e + .09, brass); for (const x of [m - .55, m + .55]) F.block(h, x - .5, floor, x + .5, floor + .3, e, e + .06, brass); F.fine(() => { for (const x of [m - .2, m + .2]) F.block(h, x - .02, floor + .8, x + .02, floor + 1.6, e + .1, e + .15, brass); }); } }
  // the canopy over it, hung from the wall, with a crest of iron leaves and no name on it
  { const [a, b, z, o] = [6.72, 11.9, 25.3, 4.05]; F.block(h, a, z - .62, b, z, F.far ? 0 : -.2, o, iron, { back: false }); if (!F.far) { for (const [y, e] of [[z - .62, .05], [z - .1, .08]]) F.block(h, a - e, y, b + e, y + .1, -.2, o + e, iron); F.fine(() => { for (const [w, L] of [[(t) => h(a + t, z, o + .04), b - a], [(t) => h(a - .02, z, t), o], [(t) => h(b + .02, z, o - t), o]]) { const n = Math.round(L / .2); for (let i = 0; i < n; i++) { const p = w((i + .15) * L / n), q = w((i + .85) * L / n), m = w((i + .5) * L / n); m[2] += .17; F.tri(p, q, m, iron).tri(q, p, m, iron); } } for (const x of [a + .3, b - .3]) s.rod(h(x, z, o - .3), h(x, z + 2.6, WALL), .03, iron, 5); });
      for (let i = 0; i < 6; i++) { const [x, d] = [a + .9 + (i % 3) * 1.7, i < 3 ? 1.1 : 3]; F.quad(h(x - .14, z - .63, d - .14), h(x + .14, z - .63, d - .14), h(x + .14, z - .63, d + .14), h(x - .14, z - .63, d + .14), bulb); glow.push([...h(x, z - .7, d)]); } } }
  // the way in on Granville Street, under a black awning
  { const [a, , b, top] = door, d = OUT - .8, z = land(g, 22.3), c = 23.45; for (const [p, x, y] of [[a, OUT, d], [b, d, OUT]]) F.quad(g(p, FOOT, x), g(p, FOOT, y), g(p, top, y), g(p, top, x), foot); F.quad(g(a, top, d), g(b, top, d), g(b, top, OUT), g(a, top, OUT), foot).rect(g, a, FOOT, b, top, d, F.far ? panes[0] : lit).quad(g(a, z + .03, OUT), g(b, z + .03, OUT), g(b, z + .03, d), g(a, z + .03, d), foot); if (!F.far) { F.bars(g, [a, z, b, top], 2, 1, d, .1, brass, .08); F.block(g, a, 22.2, b, 22.3, d, d + .08, brass); } F.block(g, 20.2, 22.75, 24.46, c, OUT, OUT + 1.5, cloth, { back: true }); }
  // piers, columns and the walls behind them
  pier(F, h, 0, HAST.a, false, true); pier(F, h, HAST.b, h.l, true, 'turn'); pier(F, g, 0, GRAN.a, 'turn', true); pier(F, g, GRAN.b, g.l, true, 'turn');
  for (const o of [HAST, GRAN]) { const { f, a, b, cols } = o; for (const m of cols) { F.block(f, m - 1.05, LEDGE, m + 1.05, SHAFT, AXIS - .6, AXIS + 1.05, trim, { under: false }); column(F, f, m, AXIS, SHAFT, BEAM, .76, trim, { flutes: 24, capital: 1.02, order: scrolls }); }
    const x = [a, ...cols, b]; for (let i = 0; i < x.length - 1; i++) { const m = o === GRAN ? (i === 0 ? a + 1.72 : i === cols.length ? b - 1.72 : (x[i] + x[i + 1]) / 2) : i === 0 ? a + 1.25 : i === 2 ? b - 1.25 : 9; o === GRAN ? granvilleBay(F, f, x[i], x[i + 1], m, i) : hastingsBay(F, f, x[i], x[i + 1], m, i); }
    if (!F.far) for (const [z0, z1, d] of [[STRING - .42, STRING - .26, .08], [STRING - .26, STRING - .12, .16], [STRING - .12, STRING, .28]]) F.block(f, a, z0, b, z1, WALL, WALL + d, trim, { ends: false });
    attic(F, o); bands(F, o); parapet(F, o); if (!F.far) F.block(f, 0, 40.12, f.l, 40.22, 0, .06, trim).block(f, -.1, 40.22, f.l + .1, 40.36, 0, .12, trim);
    F.fine(() => { const y = [a, ...cols, b]; for (let i = 0; i < y.length - 1; i++) { if (o === HAST && i === 1) continue; const m = (y[i] + y[i + 1]) / 2; for (const e of o === HAST ? [0] : [-.5, 0, .5]) F.block(f, m + e - .17, LEDGE, m + e + .17, LEDGE + .1, .2, .5, black).quad(f(m + e - .13, LEDGE + .105, .24), f(m + e + .13, LEDGE + .105, .24), f(m + e + .13, LEDGE + .105, .42), f(m + e - .13, LEDGE + .105, .42), spot); } }); }
  // slots in the corner piers
  { const slot = (f, u, z0, z1, w = .17) => { if (F.far) return; F.block(f, u - w - .05, z0 - .05, u + w + .05, z1 + .05, -.02, .02, trim).rect(f, u - w, z0, u + w, z1, .026, black); }; slot(h, 16.75, 38.35, 39.4); slot(h, 1.05, 38.35, 39.4); const w = side([U1, V0 + HAST.a], [U1 + WALL, V0 + HAST.a]); for (const z of [26.5, 29.7, 32.9]) slot(w, .75, z, z + .95, .13); }
  for (const p of [ENTAB, CROWN]) F.cornice(all, cut(p), p === CROWN ? copper : trim, { closed: false });
  // the plain walls: towards the lane, and towards the taller neighbour, with the outline of the fronts at their end
  const section = [[OUT, FOOT], [OUT, 22.78], ...FOOTING.slice(1, -1), [0, LEDGE], [0, BEAM], ...ENTAB.slice(1, -1), [0, ATTIC], ...CROWN.slice(0, -1), [.15, EDGE + .1], [.15, TOP]];
  { const f = side([U0, V1], [U0, V0]); courses(F, f, -OUT, f.l, FOOT, 22.8, OUT, JOINTS, [], foot, { shade: joint }); F.rect(f, 0, LEDGE, f.l, BEAM, 0, rear).rect(f, 0, ATTIC, f.l, EAVES, 0, rear).rect(f, -.15, EDGE + .05, f.l, TOP, .15, sheets[1]); for (const z of [25.4, 29, 32.4, 38.4]) for (const u of [4.2, 8.6, 13]) { F.rect(f, u - .55, z, u + .55, z + (z > 38 ? 1.2 : 2), .055, some(panes, z * 3, u)); if (!F.far) F.block(f, u - .7, z - .14, u + .7, z, 0, .12, trim); } F.rect(f, 6, FOOT, 7.1, land(f, 6.5) + 2.15, OUT + .055, iron); }
  { const f = side([U0, V0], [U1, V0]), L = f.l; sheet(F, f, [...section.map(([d, z]) => [L + d, z]), ...[...section].reverse().map(([d, z]) => [-d, z])], 0, rear); }
  // roof, the inner side of the parapet and what stands up there
  F.flat(all.map((q) => [...q, ROOF]), tar); for (const [p, q] of [[[U1, V0], [U1, V1]], [[U1, V1], [U0, V1]], [[U0, V1], [U0, V0]]]) { const f = side(q, p); F.rect(f, 0, ROOF - .1, f.l, TOP, .3, sheets[1]).quad(f(-.15, TOP, .3), f(f.l + .15, TOP, .3), f(f.l + .15, TOP, -.15), f(-.15, TOP, -.15), patina); } { const f = side([U1, V0], [U0, V0]); F.rect(f, 0, ROOF - .1, f.l, TOP, .2, sheets[1]).quad(f(0, TOP, .2), f(f.l, TOP, .2), f(f.l, TOP, 0), f(0, TOP, 0), patina); }
  F.prism(rect(-17.2, -7.6, -13.3, 1.6), ROOF - .1, 46.2, box, tar); F.prism(rect(5.4, -6.4, 10.4, -.6), ROOF - .1, 45.6, box, tar); F.prism(rect(6, -5, 9, -1.2), 45.5, 47.2, box, tar); if (!F.far) F.prism(rect(-4, 2, -1.5, 4), ROOF - .1, 44.4, box, box);
  clock(F, s, s.height(pt(...CLOCK))); if (glow.length && F.part !== 'fine') s.sparks(glow, { c: '#ffdca8', size: .6, power: .5 });
}

export function base(s) {
  const o = OUT, vg = V0 + GAP[0], vh = V0 + GAP[1]; s.solid([[U0 - o, V0], [U1 + o, V0], [U1 + o, vg], [U1 + .3, vg], [U1 + .3, vh], [U1 + o, vh], [U1 + o, V1 + o], [U0 - o, V1 + o]].map((q) => pt(...q)), ROOF);
  const z = s.height(pt(...CLOCK)), e = .5; s.solid(rect(CLOCK[0] - e, CLOCK[1] - e, CLOCK[0] + e, CLOCK[1] + e), z + 5.6); s.lamp(...pt(U1 + 2.4, .5), 24.6, 5, { reach: 8, power: .6, glow: false });
  // the hands of the clock show the time in the game
  const all = new THREE.Group(), hand = (l, w, tail) => s.part((k) => { const q = new THREE.Shape(); q.moveTo(-w, -tail); q.lineTo(w, -tail); q.lineTo(w * .7, l * .6); q.lineTo(w * 1.9, l * .72); q.lineTo(0, l); q.lineTo(-w * 1.9, l * .72); q.lineTo(-w * .7, l * .6); k.add(new THREE.ShapeGeometry(q), ink); }), hands = [];
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [l, w, tail, d, turn] of [[.24, .022, .06, .575, 12], [.37, .014, .08, .582, 1]]) { const g = new THREE.Group(), [x, y] = pt(CLOCK[0] + u * d, CLOCK[1] + v * d), [a, b] = pt(u, v); g.position.set(x, z + 4.96, -y); g.rotation.y = Math.atan2(a - AT[0], -(b - AT[1])); const m = hand(l, w, tail); g.add(m); all.add(g); hands.push([m, turn]); }
  s.extra.push(all); const [cx, cy] = pt(...CLOCK); const show = (hour) => { for (const [m, turn] of hands) m.rotation.z = -(hour % turn) / turn * Math.PI * 2; }; show(10.15);
  s.moving.push((dt, w) => { all.visible = Math.hypot(w.x - cx, w.y - cy) < 110; if (all.visible && w.hour !== undefined) show(w.hour); });
}
export const part = {
  at: [...AT, 32], r: 27,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
