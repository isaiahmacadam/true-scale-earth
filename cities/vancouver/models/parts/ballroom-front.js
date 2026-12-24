// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The upper front of the ballroom at 868 Granville Street: bricks in many colours, white terracotta trim with stepped tops, arched windows, bands of coloured clay tiles, the name.
// Measured: everything here, on a straightened photo of 2010 that was fitted to the laser scan of 2016, to about 10 cm. Colour of the window frames from a photo of 2013.
// Estimated: how far each part stands out of the wall, the pattern inside the small coloured tiles, which windows are lit. The name on the plaque is our own.
// Source: open photos and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../../src/world/front.js';
import { arc, ogive, wall } from '../../../../src/world/gothic.js';
import { channel, GLYPHS } from '../../../../src/world/neon.js';
import { BLOCKS, BRICKS, NO, back, both, brick, cream, ends, gold, hole, hopper, iron, main, make, mirror, moss, navy, pink, pt, render, round, shade, slab, some, stroke, voussoirs, white, wine } from './ballroom-parts.js';

const f = main, g = ends, TILE = { c: '#8b6d62', r: .8 };
const LARGE = [0, -4.97, 4.97, -9.25, 9.25, -12.95, 12.95], SMALL = [-1.6, 1.6, -6.57, -3.37, 3.37, 6.57], PIL = [[2.5, 16.65, 16.1, 14.5, 14.02], [7.55, 14.5, 14.0, 13.1, 12.95], [11.2, 14.45, 13.95, 13.05, 12.95]];
export const BAND = [[-14.85, -7.65, 6.7, 6.88], [-7.65, 7.05, 6.45, 6.6], [7.05, 14.7, 6.1, 6.27]];      // the white band over the shops goes down with the street
const foot = [[-14.85, 6.75], [-7.65, 6.75], [-7.645, 6.5], [7.05, 6.5], [7.055, 6.15], [14.75, 6.15]];

// bricks and windows of the long middle part
function field(F) {
  const holes = []; for (const m of LARGE) { const o = ogive(m, .83, 9.2, 11.13, .82, 7); holes.push(round(F, f, o, { fan: .48, ups: [-.5, .5], cross: [10.8, 9.5], id: m * 7 })); voussoirs(F, f, o, .3); }
  for (const m of SMALL) { const o = ogive(m, .33, 9.2, 11.1, .36, 5); holes.push(round(F, f, o, { cross: [10.8, 9.5], id: m * 5 })); voussoirs(F, f, o, .19); }
  wall(F, f, -14.85, 14.75, foot, [[-14.85, 13.3], [-6.05, 13.3], [-6.05, 14.2], [-2.3, 14.4], [-2.3, 15.2], [2.3, 15.2], [2.3, 14.4], [6.05, 14.2], [6.05, 13.3], [14.75, 13.3]], holes, brick);
  F.block(f, -14.85, 8.27, 14.62, 8.45, 0, .13, white, NO); if (F.far) return;
  for (const m of LARGE) F.block(f, m - 1, 9.06, m + 1, 9.17, 0, .07, white, NO); for (const m of SMALL) F.block(f, m - .48, 9.06, m + .48, 9.17, 0, .07, white, NO); F.block(f, -14.85, 8.2, 14.62, 8.27, 0, .07, shade, NO);
  F.fine(() => { for (const m of LARGE) lattice(F, m); for (const m of SMALL) quatrefoil(F, m); for (const [a, b] of [[-13.6, -8.2], [-6.5, -3.3], [-1.6, 1.6], [3.3, 6.5], [8.2, 13.6]]) basket(F, a, b); for (const m of [-12.95, -9.25, 9.25, 12.95]) if (m > 0) leaded(F, m); });
}
// the coloured panel under a large window: a tan shield between two crosses of cream lines on dark blue, with gold flowers
function lattice(F, m) {
  const z0 = 8.53, z1 = 8.88, z = (z0 + z1) / 2, d = .02, l = (p, q, w = .016, st = cream, e = d + .004) => stroke(F, f, [m + p[0], z + p[1]], [m + q[0], z + q[1]], w, e, st); F.rect(f, m - .8, z0 - .02, m + .8, z1 + .02, .01, BRICKS[1]).rect(f, m - .78, z0, m + .78, z1, d - .004, cream).rect(f, m - .755, z0 + .025, m + .755, z1 - .025, d, navy);
  for (const s of [-1, 1]) { const c = s * .43; for (const k of [-.15, 0, .15]) for (const [a, b] of [[[c + k - .14, 0], [c + k, .14]], [[c + k, .14], [c + k + .14, 0]], [[c + k + .14, 0], [c + k, -.14]], [[c + k, -.14], [c + k - .14, 0]]]) l(a, b, k ? .013 : .02); for (const k of [-.24, 0, .24]) { l([c + k - .045, 0], [c + k + .045, 0], .02, gold, d + .008); l([c + k, -.045], [c + k, .045], .02, gold, d + .008); } l([c - .035, -.035], [c + .035, .035], .014, gold, d + .008); l([c - .035, .035], [c + .035, -.035], .014, gold, d + .008); l([s * .115, -.15], [s * .115, .15], .014); }
  F.shape(f, [[m - .085, z + .15], [m - .085, z - .07], [m - .05, z - .13], [m, z - .15], [m + .05, z - .13], [m + .085, z - .07], [m + .085, z + .15]], d, d + .012, { c: '#a9825f', r: .5 }); for (const x of [-.03, .03]) l([x, -.09], [x, .12], .016, gold, d + .018);
}
// under a small window: one rosette with four leaves
function quatrefoil(F, m) {
  const z = 8.705, d = .02; F.rect(f, m - .26, 8.51, m + .26, 8.9, .01, BRICKS[1]).rect(f, m - .24, 8.53, m + .24, 8.88, d - .004, cream).rect(f, m - .215, 8.555, m + .215, 8.855, d, navy);
  const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = .085 + .035 * Math.abs(Math.cos(a * 2)); p.push([m + Math.cos(a) * r * 1.1, z + Math.sin(a) * r]); } p.forEach((q, i) => stroke(F, f, q, p[(i + 1) % 24], .018, d + .004, cream)); stroke(F, f, [m - .04, z], [m + .04, z], .02, d + .004, gold); stroke(F, f, [m, z - .04], [m, z + .04], .02, d + .004, gold);
}
// two rows of square tiles with bricks on end between them
function basket(F, a, b) {
  const n = Math.round((b - a) / .27), w = (b - a) / n; for (let i = 0; i < n; i++) for (const [k, z] of [[0, 7.16], [1, 7.42]]) { const x = a + i * w, e = (i + k) % 2 ? .05 : 0; F.rect(f, x + .01, z + e * .5, x + .175, z + .165 + e * .5, .008, TILE); F.rect(f, x + .19, z - .02, x + .245, z + .2, .008, some(i, k, a * 3)); if ((i + k) % 2) F.rect(f, x + .01, z - .04, x + .175, z + .015, .007, some(i, k, a * 5)); else F.rect(f, x + .01, z + .175, x + .175, z + .23, .007, some(i, k, a * 7)); }
}
// pale lead lines in the four plain windows at the right: uprights with small rings and a curved Y between them
const lead = { c: '#b9b8ae', r: .5, m: .3 };
function leaded(F, m) {
  const d = -.19, l = (p) => { for (let i = 1; i < p.length; i++) stroke(F, f, [m + p[i - 1][0], p[i - 1][1]], [m + p[i][0], p[i][1]], .014, d, lead); }; for (const s of [-1, 1]) { l([[s * .5, 10.05], [s * .5, 10.88]]); l([[s * .66, 10.05], [s * .66, 10.88]]); for (const z of [10.2, 10.72]) l(Array.from({ length: 11 }, (_, i) => [s * .58 + Math.cos(i / 5 * Math.PI) * .07, z + Math.sin(i / 5 * Math.PI) * .07])); l([[s * .24, 10.88], [s * .17, 10.7], [s * .08, 10.52], [0, 10.4]]); } l([[0, 10.4], [0, 10.05]]); l([[-.72, 10.88], [.72, 10.88]]); l([[-.72, 10.05], [.72, 10.05]]);
}

// the head of a pilaster that stands over the roof: a block with a dark opening and a mossy cap
function head(F, x, z0, z1, w = .26, d = .24) {
  F.block(f, x - w, z0, x + w, z1 - .14, -.42, d, white, { back: true, top: false, under: false }); const c = f(x, z1 + .04, (d - .42) / 2), q = [f(x - w - .02, z1 - .14, d + .02), f(x + w + .02, z1 - .14, d + .02), f(x + w + .02, z1 - .14, -.44), f(x - w - .02, z1 - .14, -.44)]; for (let i = 0; i < 4; i++) F.tri(q[i], q[(i + 1) % 4], c, moss);
  if (!F.far) { const h = z1 - z0; F.rect(f, x - w * .5, z1 - .2 - Math.min(.34, h * .6), x + w * .5, z1 - .22, d + .006, hole); for (const s of [-1, 1]) F.block(f, x + s * w * .62 - .02, z1 - .24 - Math.min(.34, h * .6), x + s * w * .62 + .02, z1 - .2, d, d + .03, shade, NO); F.block(f, x - w - .02, z1 - .18, x + w + .02, z1 - .14, -.44, d + .02, shade, { back: true }); }
}
function pilasters(F) {
  both((s) => PIL.forEach(([u, top, hi, lo, tip], i) => { const x = s * u, d = .16; F.block(f, x - .25, i < 2 ? 8.45 : 8.45, x + .25, hi, 0, d, white, { back: false, top: false, under: false }); head(F, x, hi - .02, top); if (F.far) return;
    for (const k of [-1, 1]) F.rect(f, x + k * .115 - .03, lo, x + k * .115 + .03, hi - .03, d + .006, wine); F.block(f, x - .055, tip, x + .055, hi - .02, d, d + .06, white, NO); F.tri(f(x - .055, tip, d + .06), f(x, tip - .1, d), f(x + .055, tip, d + .06), white); F.block(f, x - .27, lo - .12, x + .27, lo - .06, d, d + .02, shade, NO); F.fine(() => { for (let z = lo - .8; z > 9; z -= .92) F.rect(f, x - .25, z, x + .25, z + .012, d + .003, shade); });
    if (i === 2) return; F.block(f, x - .4, 8.32, x + .4, 8.5, 0, .4, white, NO); hopper(F, f, x, 7.98, 8.32, [.2, .22], [.38, .38], white); F.block(f, x - .17, 7.5, x + .17, 7.98, 0, .22, white, NO); F.rect(f, x - .025, 7.58, x + .025, 7.86, .226, hole); F.block(f, x - .19, 7.46, x + .19, 7.52, 0, .24, shade, NO); }));
}
// what the wall shows towards the roof
function behind(F) { const g0 = back(-.49), m = (p) => F.shape(g0, p, -.01, 0, render); m([[-6.05, 13], [6.05, 13], [6.05, 14.2], [2.3, 14.4], [2.3, 15.2], [-2.3, 15.2], [-2.3, 14.4], [-6.05, 14.2]]); for (const c of BLOCKS) F.rect(back(-.47), -c - 4.05, 13, -c + 4.05, 14.42, 0, render); }
// the white parapet: a level piece at each side, a slope, an ogee and the stepped top in the middle
function crown(F) {
  const T = .07, W = -.4; both((s) => { const m = (p) => s > 0 ? p : mirror(p);
    slab(F, f, m([[5.95, 13.05], [14.75, 13.05], [14.75, 13.9], [5.95, 13.9]]), W, T, white); const [a, b] = s > 0 ? [6.2, 14.75] : [-14.75, -6.2]; F.block(f, a, 13.9, b, 13.98, W - .04, .15, shade, { back: true });
    slab(F, f, m([[5.85, 12.9], [6.25, 12.9], [6.25, 14.5], [3.9, 14.99], [3.12, 15.04], [2.96, 15.3], [2.72, 15.44], [2.2, 15.44], [2.2, 14.2], [2.8, 14.18], [4.2, 14.24], [5.85, 14.0]]), W, T + .02, white);
    const l = [[6.3, 14.5], [3.9, 14.99], [3.12, 15.04], [2.96, 15.3], [2.72, 15.46], [2.74, 15.46]]; for (let i = 1; i < 5; i++) { const p = m([l[i - 1], l[i]]).sort((p, q) => p[0] - q[0]), o = .15; F.quad(f(...p[0], o), f(...p[1], o), f(p[1][0], p[1][1] + .08, o), f(p[0][0], p[0][1] + .08, o), shade).quad(f(p[0][0], p[0][1] + .08, o), f(p[1][0], p[1][1] + .08, o), f(p[1][0], p[1][1] + .08, W), f(p[0][0], p[0][1] + .08, W), shade).quad(f(...p[0], T), f(...p[1], T), f(...p[1], o), f(...p[0], o), shade); }
    if (F.far) return; { const [a, b] = s > 0 ? [6.3, 14.75] : [-14.75, -6.3]; F.block(f, a, 13.5, b, 13.56, T, .1, shade, NO); }
    // small blocks under the line, two high, one behind the other
    F.fine(() => { for (const x of [6.75, 8.35, 9.3, 10.3, 12.0, 12.95, 13.85, 14.55]) { F.block(f, s * x - .12, 13.2, s * x + .12, 13.5, T, .14, white, NO).block(f, s * x - .08, 12.98, s * x + .08, 13.2, T, .12, white, NO); } });
    F.fine(() => { for (const x of [3.2, 3.75, 4.35, 4.95, 5.5]) { const z = x < 4.3 ? 14.22 : 14.24 - (x - 4.2) * .145; F.block(f, s * x - .11, z + .22, s * x + .11, z + .5, T + .02, .16, white, NO).block(f, s * x - .075, z - .06, s * x + .075, z + .22, T + .02, .13, white, NO); } });
  });
  // the middle: an arch hangs from it, a wedge comes down in front, and it climbs in steps to a point
  const bow = (s) => Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [s * (.87 - .57 * (1 - Math.cos(a))), 14.66 + .57 * Math.sin(a)]; });
  slab(F, f, [[-2.3, 15.62], [-2.3, 14.95], [-1.25, 14.95], [-1.25, 14.66], ...bow(-1), ...bow(1).reverse(), [1.25, 14.66], [1.25, 14.95], [2.3, 14.95], [2.3, 15.62]], W, T, white); both((s) => { const [a, b] = s > 0 ? [.75, 2.3] : [-2.3, -.75]; F.block(f, a, 15.62, b, 15.7, W - .04, .14, shade, { back: true }); });
  for (const [w, z0, z1, d] of [[.75, 15.55, 16.05, .1], [.55, 15.55, 16.5, .15], [.3, 15.2, 17.08, .21]]) F.block(f, -w, z0, w, z1, W, d, white, { back: true, under: false }); F.shape(f, [[-.28, 15.25], [-.13, 14.27], [.13, 14.27], [.28, 15.25]], 0, .21, white); { const c = f(0, 17.26, -.1), q = [f(-.34, 17.06, .25), f(.34, 17.06, .25), f(.34, 17.06, -.44), f(-.34, 17.06, -.44)]; for (let i = 0; i < 4; i++) F.tri(q[i], q[(i + 1) % 4], c, moss); F.flat(q, moss, false); }
  both((s) => { const x = s * 1.08; F.block(f, x - .18, 14.32, x + .18, 15.9, 0, .17, white, { back: true, top: false }); head(F, x, 15.86, 16.35, .2, .2); if (F.far) return; for (const k of [-1, 1]) F.rect(f, x + k * .07 - .022, 15.42, x + k * .07 + .022, 15.82, .176, wine); F.block(f, x - .1, 14.24, x + .1, 14.32, 0, .14, white, NO); });
  if (F.far) return; both((s) => { for (const x of [1.5, 1.95]) F.block(f, s * x - .09, 14.9, s * x + .09, 15.2, T, .13, white, NO); const [a, b] = s > 0 ? [1.27, 2.26] : [-2.26, -1.27]; F.block(f, a, 15.25, b, 15.3, T, .1, shade, NO); }); F.fine(() => { for (const z of [15.8, 16.45]) F.rect(f, -.29, z, .29, z + .014, .214, shade); });
}
// The name in gold letters on dark blue tiles, in a frame of bricks on end
const NAME = 'COMMOTION';
function plaque(F) {
  F.rect(f, -1.62, 12.77, 1.62, 13.59, .012, BRICKS[0]).block(f, -1.47, 12.87, 1.47, 13.49, 0, .032, cream, NO).rect(f, -1.44, 12.9, 1.44, 13.46, .046, navy); for (const z of [12.94, 13.4]) F.rect(f, -1.4, z, 1.4, z + .022, .06, cream); for (const x of [-1.4, 1.378]) F.rect(f, x, 12.962, x + .022, 13.4, .06, cream); if (F.far) return F.rect(f, -1.2, 13.08, 1.2, 13.28, .06, gold);
  F.fine(() => { for (let i = 0; i < 38; i++) { const x = -1.6 + i * .0843; for (const z of [12.775, 13.495]) F.rect(f, x, z, x + .07, z + .092, .022, BRICKS[rnd(i, z * 9) < .6 ? 0 : 1]); } for (let i = 0; i < 6; i++) for (const x of [-1.615, 1.48]) F.rect(f, x, 12.88 + i * .102, x + .135, 12.965 + i * .102, .022, BRICKS[rnd(i, x * 9) < .6 ? 0 : 1]); for (const x of [-1.3, 1.3]) for (const z of [13.0, 13.36]) F.rect(f, x - .03, z - .02, x + .03, z + .02, .06, cream); });
  const w = (c) => c === 'I' ? .13 : c === 'M' ? .3 : .24, all = [...NAME].reduce((n, c) => n + w(c) + .035, -.035); let x = -all / 2; for (const c of NAME) { channel(F, f, GLYPHS.plain[c], c === 'I' ? x - .06 : x, 13.02, c === 'I' ? .25 : w(c), .32, .046, .066, gold); x += w(c) + .035; }
}

// one of the two blocks at the ends: brick piers, a bay that stands out a little, three windows, panels of diamond bricks, a white crown
function block(F, c) {
  const X = (x) => c + x, o = ogive(c, .93, 8.5, 11.1, .95, 8), q = [-2.3, 2.3].map((x) => ogive(X(x), .45, 8.5, 11.08, .47, 6)), low = c < 0 ? 6.7 : 6.1, B = .13;
  // the recess with the side windows, the bay in front of it
  const sides = q.map((e, i) => { voussoirs(F, g, e, .22, { dark: true }); return round(F, g, e, { cross: [10.2], id: c * 3 + i }); }); wall(F, g, X(-4.05), X(-1.7), low, 14.42, [sides[0]], brick); wall(F, g, X(1.7), X(4.05), low, 14.42, [sides[1]], brick);
  const bay = (x, z, d = 0) => g(x, z, d + B); voussoirs(F, bay, o, .33, { dark: true }); wall(F, bay, X(-1.7), X(1.7), low, [[X(-1.7), 14.1], [X(-.6), 14.3], [X(.6), 14.3], [X(1.7), 14.1]], [round(F, bay, o, { fan: .54, ups: [-.55, .55], cross: [10.7, 8.95], id: c })], brick); for (const s of [-1, 1]) { const [a, b] = [0, B]; F.quad(...(s > 0 ? [g(X(1.7), low, b), g(X(1.7), low, a), g(X(1.7), 14.3, a), g(X(1.7), 14.3, b)] : [g(X(-1.7), low, a), g(X(-1.7), low, b), g(X(-1.7), 14.3, b), g(X(-1.7), 14.3, a)]), brick); }
  // piers with a narrow step at the inner side
  for (const s of [-1, 1]) { const at = (a, b, d) => { const [p, r] = [X(s * a), X(s * b)].sort((m, n) => m - n); F.block(g, p, low, r, 14.5, -.12, d, brick, { back: false, top: false, under: false }); }; at(3.35, 4.07, .16); if (!F.far) at(3.08, 3.35, .08); }
  crownOf(F, c, bay); if (F.far) return;
  for (const [x, w] of [[0, 1.12], [-2.3, .62], [2.3, .62]]) F.block(x ? g : bay, X(x) - w, 8.38, X(x) + w, 8.5, 0, .08, white, NO);
  F.shape(bay, [[X(-.1), 11.98], [X(.1), 11.98], [X(.16), 12.42], [X(-.16), 12.42]], 0, .06, cream);
  F.fine(() => { for (const x of [-2.3, 2.3]) diamonds(F, X(x)); medallion(F, bay, c, 13.42); if (c < 0) balcony(F, c); });
}
// squares of three bricks each set on their points, light and dark in turn
function diamonds(F, m) {
  const r = .15, z0 = 11.98, at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let j = 0; j < 12; j++) for (let i = -1; i <= 1; i++) { const x = m + (i + (j % 2 ? .5 : 0)) * 2 * r, z = z0 + r * (j + 1); if (x + r > m + .5) continue;
    const a = [x, z - r + .012], b = [x + r - .012, z], c = [x, z + r - .012], d = [x - r + .012, z], [p, q, u, v] = j % 2 ? [a, b, c, d] : [b, c, d, a]; for (let k = 0; k < 3; k++) { const t0 = k / 3 + .03, t1 = (k + 1) / 3 - .03, st = j % 2 ? BRICKS[[0, 1, 0][k]] : BRICKS[[4, 5, 4][(k + i + 3) % 3]]; F.quad(g(...at(p, q, t0), .012), g(...at(p, q, t1), .012), g(...at(v, u, t1), .012), g(...at(v, u, t0), .012), st); } }
}
function medallion(F, w, m, z) {
  const n = 22; for (let i = 0; i < n; i++) { const a = (i + .06) / n * Math.PI * 2, b = (i + .94) / n * Math.PI * 2, p = (t, r) => w(m + Math.cos(t) * r, z + Math.sin(t) * r, .014); F.quad(p(a, .22), p(a, .33), p(b, .33), p(b, .22), BRICKS[rnd(i, m) < .7 ? 0 : 1]); } F.shape(w, Array.from({ length: 16 }, (_, i) => [m + Math.cos(i / 8 * Math.PI) * .22, z + Math.sin(i / 8 * Math.PI) * .22]), 0, .01, BRICKS[1]); for (const s of [-1, 1]) stroke(F, w, [m - .14, z - .14 * s], [m + .14, z + .14 * s], .1, .02 + s * .003, cream);
}
function crownOf(F, c, bay) {
  const X = (p) => p.map(([x, z]) => [c + x, z]), W = -.5; { const p = [[-1.72, 13.58], [-1.55, 13.55], [-1.5, 13.82], [-1.0, 13.82], [-.98, 14.12], [-.6, 14.14], [-.3, 14.2], [0, 14.22], [.3, 14.2], [.6, 14.14], [.98, 14.12], [1.0, 13.82], [1.5, 13.82], [1.55, 13.55], [1.72, 13.58], [1.72, 14.48], [1.42, 14.52], [1.38, 14.7], [.8, 14.86], [0, 14.95], [-.8, 14.86], [-1.38, 14.7], [-1.42, 14.52], [-1.72, 14.48]]; slab(F, bay, X(p), W, .09, white);
    const l = p.slice(15); for (let i = 1; i < l.length; i++) { const [a, b] = [l[i], l[i - 1]], h = .06, o = .16; F.quad(bay(c + a[0], a[1], o), bay(c + b[0], b[1], o), bay(c + b[0], b[1] + h, o), bay(c + a[0], a[1] + h, o), shade).quad(bay(c + a[0], a[1] + h, o), bay(c + b[0], b[1] + h, o), bay(c + b[0], b[1] + h, W - .04), bay(c + a[0], a[1] + h, W - .04), shade).quad(bay(c + a[0], a[1], .09), bay(c + b[0], b[1], .09), bay(c + b[0], b[1], o), bay(c + a[0], a[1], o), shade); } }
  for (const s of [-1, 1]) {
    { const [a, b] = [c + s * 1.72, c + s * 3.2].sort((p, q) => p - q); F.block(g, a, 14.4, b, 14.47, W, .1, white, { back: true }); }
    // the cap of the pier: a white T with a long tongue
    const x = c + s * 3.62; F.block(g, x - .52, 14.5, x + .52, 14.78, W, .24, white, { back: true }).block(g, x - .56, 14.78, x + .56, 14.84, W - .04, .28, shade, { back: true }); if (F.far) continue; F.block(g, x - .24, 14.25, x + .24, 14.5, .16, .22, white, NO).block(g, x - .1, 13.62, x + .1, 14.25, .16, .23, white, NO); F.rect(g, x - .035, 13.7, x + .035, 14.45, .236, pink); F.tri(g(x - .1, 13.62, .23), g(x, 13.52, .16), g(x + .1, 13.62, .23), white);
    // two long capsules on the crown
    const y = c + s * 1.24; F.block(bay, y - .17, 13.4, y + .17, 13.95, .09, .13, white, NO).block(bay, y - .095, 12.78, y + .095, 14.0, 0, .17, white, NO); F.shape(bay, Array.from({ length: 9 }, (_, i) => [y + Math.cos(i / 8 * Math.PI) * .17, 13.95 + Math.sin(i / 8 * Math.PI) * .13]), .09, .13, white); F.rect(bay, y - .035, 12.86, y + .035, 13.96, .176, pink);
  }
  // the ends of the block where it rises over the middle part
  { const s = c < 0 ? 1 : -1, x = c + s * 4.07, o = s > 0 ? [g(x, 13.5, .0), g(x, 13.5, W), g(x, 14.5, W), g(x, 14.5, 0)] : [g(x, 13.5, W), g(x, 13.5, 0), g(x, 14.5, 0), g(x, 14.5, W)]; F.quad(...o, brick); }
}
function balcony(F, c) {
  const w = 1.42, z = 8.36, d0 = .13, d1 = .85, bar = (x, d, h = .62) => F.s.rod(g(x, z, d), g(x, z + h, d), .009, iron, 4); if (F.mute) return; F.block(g, c - w, z - .06, c + w, z, d0, d1, iron, { back: false });
  for (const h of [.1, .34, .64]) { F.block(g, c - w, z + h, c + w, z + h + .025, d1 - .03, d1, iron, { back: true }); for (const x of [-w, w - .03]) F.block(g, c + x, z + h, c + x + .03, z + h + .025, d0, d1, iron); } for (let i = 0; i <= 26; i++) bar(c - w + .015 + i * (2 * w - .03) / 26, d1 - .015); for (const x of [-w + .015, w - .015]) for (let i = 1; i < 6; i++) bar(c + x, d0 + (d1 - d0) * i / 6);
  for (const x of [-1.1, 0, 1.1]) F.s.rod(g(c + x, z - .05, d1 - .1), g(c + x, z - .55, d0), .02, iron, 5);
}

function draw(F) { field(F); pilasters(F); crown(F); behind(F); plaque(F); for (const c of BLOCKS) block(F, c); }
export const parts = [make([...pt(0, 0), 38], 24, draw)];
