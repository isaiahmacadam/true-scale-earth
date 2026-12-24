// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Coastal Church between its two fronts: the side walls with their piers, the slate roof with a skylight and two air units, the painted walls, ramp and steps on Georgia Street,
// a row of evergreens and the rhododendron on the north side, a low roof over the stair beside the Alberni front, bamboo towards the hotel tower.
// Measured: roofs, skylight, walls, steps and terrace from the laser scan of 2016. The north wall is pink plaster between brick piers, as in a photo of 2022.
// Estimated: where each pier stands, to about half a metre; the south wall, brick as in a photo of 2007 taken from above; what lies under the low roof on Alberni Street; every single plant.
// 3D made with: Claude Opus 5.6
import { FINISH, Site } from '../../../../src/world/site.js';
import { rnd } from '../../../../src/world/front.js';
import { shrubBody } from '../../../../src/world/vines.js';
import { BASE, FRONT, HALF, NO, REAR, TURN, alberni, black, brick, cap, coping, georgia, make, metal, north, plinth, pt, ring, south, turned } from './coastal-parts.js';

const slate = { c: '#474c50', r: .9, finish: FINISH.shakes, run: TURN }, grey = { c: '#8f9596', r: .8, finish: FINISH.boards }, sheet = { c: '#a3a8a8', r: .75 }, pink = { c: '#a38175', r: .93, finish: FINISH.hall }, gutter = { c: '#454b50', r: .5, m: .2 }, unit = { c: '#a8acab', r: .55, m: .25 }, glazed = { c: '#8fa09f', r: .14, m: .25, glow: .16 }, step = { c: '#77736a', r: .92, finish: FINISH.concrete }, soil = { c: '#4a3f33', r: 1 }, pot = { c: '#2a2c2d', r: .7 };
const EAVE = 11.55, G0 = 12.55, G1 = -11.4, SH = 7.3, TOPZ = 13.88, ridge = (v) => TOPZ + .17 * (1 - Math.abs(v) / SH);      // the roof lies between two upright ends of grey boards
const PIERS = [[-9.8, .95], [-4.9, .95], [0, 1.9], [4.9, .95], [9.8, .95]];

function sides(F) {
  for (const [f, e, st] of [[north(HALF), -1, pink], [south(-HALF), 1, brick]]) {
    const X = (u) => e * u, span = (a, b) => a < b ? [a, b] : [b, a], face = (u0, u1, z0, z1, d, s) => { const [a, b] = span(X(u0), X(u1)); F.rect(f, a, z0, b, z1, d, s); };
    face(12.6, FRONT, -.6, 12.1, 0, brick); face(REAR, -12.6, .2, 12.1, 0, brick); face(-12.6, 12.6, -.6, EAVE, 0, st);
    // both ends rise as high as the fronts and carry the same cover
    for (const [u0, u1, x] of [[14.55, FRONT, 14.55], [REAR, -13.35, -13.35]]) { const [a, b] = span(X(u0), X(u1)); cap(F, f, a, b, 12.1, -.5, .11, .15); F.rect(turned(f, -.45), Math.min(-a, -b), 11.5, Math.max(-a, -b), 12.1, 0, brick); { const g = x > 0 ? e : -e, [p, q] = span(g * HALF, g * (HALF - .45)); F.rect(x > 0 ? alberni(x) : georgia(x), p, 11.5, q, 12.1, 0, brick); } if (!F.far) F.block(f, a, 11.62, b, 12.1, 0, .08, ring, { ...NO, top: false }); }
    for (const [u0, u1] of [[12.6, 14.55], [-13.35, -12.6]]) face(u0, u1, 11.5, 11.72, .001, brick);
    for (const [u, w] of PIERS) { const [a, b] = span(X(u - w / 2), X(u + w / 2)), d = .38; F.block(f, a, -.6, b, 11.02, 0, d, brick, { back: false, top: false, under: false }); F.quad(f(a - .04, 10.98, d + .05), f(b + .04, 10.98, d + .05), f(b + .04, 11.5, .02), f(a - .04, 11.5, .02), coping); if (!F.far) { F.rect(f, a - .04, 10.9, b + .04, 10.98, d + .05, coping); for (const [x, s] of [[a - .04, -1], [b + .04, 1]]) { const q = [f(x, 10.9, 0), f(x, 10.9, d + .05), f(x, 10.98, d + .05), f(x, 11.5, .02)]; F.quad(...(s < 0 ? q : q.reverse()), coping); } F.quad(f(a - .04, 10.9, 0), f(b + .04, 10.9, 0), f(b + .04, 10.9, d + .05), f(a - .04, 10.9, d + .05), coping); } }
    { const [a, b] = span(X(G0 + .1), X(G1 - .1)); F.block(f, a, EAVE - .17, b, EAVE + .02, 0, .3, gutter, { back: true }); } if (F.far) continue; F.fine(() => { for (const u of [12.2, -11.2, 2.4]) { const x = X(u); F.s.rod(f(x, EAVE - .1, .16), f(x, .3, .1), .05, gutter, 6); } });
  }
}
function roof(F) {
  const q = (list, h, st) => F.flat(list.map(([u, v]) => pt(u, v, h(u, v))), st), tilt = (v) => EAVE + .02 + (TOPZ - EAVE - .02) * (HALF + .22 - Math.abs(v)) / (HALF + .22 - SH);
  for (const s of [-1, 1]) { q([[G1 - .12, s * (HALF + .22)], [G0 + .12, s * (HALF + .22)], [G0 + .12, s * SH], [G1 - .12, s * SH]], (u, v) => tilt(v), slate); q([[G1 - .12, s * SH], [G0 + .12, s * SH], [G0 + .12, 0], [G1 - .12, 0]], (u, v) => ridge(v), sheet); }
  const end = [[-HALF - .1, 11.4], [HALF + .1, 11.4], [HALF + .1, EAVE], [SH, TOPZ - .02], [0, ridge(0) - .02], [-SH, TOPZ - .02], [-HALF - .1, EAVE]]; F.shape(georgia(G0), end, -.05, 0, grey); F.shape(alberni(G1), end.map(([x, z]) => [-x, z]).reverse(), -.05, 0, grey);
  // the flat roofs behind both parapets
  for (const [a, b] of [[G0 - .1, FRONT - .3], [REAR + .3, G1 + .1]]) for (const s of [-1, 1]) q([[a, 0], [b, 0], [b, s * HALF], [a, s * HALF]], (u, v) => 11.72 + .33 * (1 - Math.abs(v) / HALF), sheet);
  // a later room at the back, under a flat roof of its own
  { const [u0, u1, v0, v1, z] = [-13.9, G1 + .3, .9, 7.25, 13.76]; F.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => pt(u, v)), BASE + 11.6, BASE + z, grey, sheet); }
  if (F.far) { F.flat([[-3.6, -2.05], [4.45, -2.05], [4.45, 2], [-3.6, 2]].map(([u, v]) => pt(u, v, 14.5 + (v + 2) * .22)), glazed); }
  // the edges of the slates, vents in the grey boards
  for (const [u, f, e] of [[G0, georgia(G0), 1], [G1, alberni(G1), -1]]) { const l = [[-HALF - .22, EAVE + .02], [-SH, TOPZ], [0, ridge(0)], [SH, TOPZ], [HALF + .22, EAVE + .02]]; if (!F.far) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; F.quad(f(a[0], a[1] - .16, .125), f(b[0], b[1] - .16, .125), f(b[0], b[1] + .01, .125), f(a[0], a[1] + .01, .125), gutter).quad(f(a[0], a[1] - .16, 0), f(b[0], b[1] - .16, 0), f(b[0], b[1] - .16, .125), f(a[0], a[1] - .16, .125), gutter); } F.fine(() => { for (const x of [-6.2, 0, 6.2]) { if (e < 0 && Math.abs(x) > 1 && x < 0) continue; F.rect(f, x - .25, 12.5, x + .25, 13.35, .012, gutter); for (let k = 0; k < 8; k++) F.rect(f, x - .22, 12.54 + k * .1, x + .22, 12.6 + k * .1, .02, sheet); } }); }
  // skylight: a glass roof in one slope, higher to the north
  { const [u0, u1, v0, v1, a, b] = [-3.6, 4.45, -2.05, 2, 14.38, 15.36], z = (v) => a + (b - a) * (v - v0) / (v1 - v0); F.rect(south(v0), u0, 13.9, u1, a, 0, gutter).rect(north(v1), -u1, 13.9, -u0, b, 0, grey); F.shape(georgia(u1), [[v0, 13.9], [v1, 13.9], [v1, b], [v0, a]], -.03, 0, grey).shape(alberni(u0), [[-v1, 13.9], [-v0, 13.9], [-v0, a], [-v1, b]], -.03, 0, grey); F.flat([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => pt(u, v, z(v) + .01)), glazed);
    F.fine(() => { const bar = (p, r, w) => { const o = .05; F.quad(pt(p[0] - w[0], p[1] - w[1], z(p[1] - w[1]) + o), pt(p[0] + w[0], p[1] - w[1], z(p[1] - w[1]) + o), pt(r[0] + w[0], r[1] + w[1], z(r[1] + w[1]) + o), pt(r[0] - w[0], r[1] + w[1], z(r[1] + w[1]) + o), coping); }; for (let i = 0; i <= 12; i++) { const u = u0 + (u1 - u0) * i / 12; bar([u, v0], [u, v1], [i % 6 ? .025 : .06, 0]); } F.quad(pt(u0, -.05, z(-.05) + .055), pt(u1, -.05, z(-.05) + .055), pt(u1, .05, z(.05) + .055), pt(u0, .05, z(.05) + .055), coping); }); }
  for (const [u0, u1] of [[5.65, 9.1], [-8.35, -4.65]]) { const v0 = -.75, v1 = 1.05; F.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => pt(u, v)), BASE + 13.9, BASE + 15.75, unit); const n = F.far ? 2 : 6, m = (v0 + v1) / 2, p = Array.from({ length: n + 1 }, (_, i) => [m - Math.cos(i / n * Math.PI) * .9, 15.75 + Math.sin(i / n * Math.PI) * .38]); for (let i = 0; i < n; i++) F.quad(pt(u0, ...p[i]), pt(u1, ...p[i]), pt(u1, ...p[i + 1]), pt(u0, ...p[i + 1]), unit); F.shape(georgia(u1), p, -.02, 0, unit).shape(alberni(u0), p.map(([x, z]) => [-x, z]).reverse(), -.02, 0, unit);
    F.fine(() => { for (let k = 0; k < 9; k++) F.rect(south(v0), u0 + .3, 14.3 + k * .13, u0 + 1.7, 14.37 + k * .13, .012, gutter).rect(north(v1), -u0 - 1.7, 14.3 + k * .13, -u0 - .3, 14.37 + k * .13, .012, gutter); }); }
}

// The front yard: a terrace behind painted walls at either side of the steps, the ramp on the right
const U = 21.2, T = .95, L0 = 21.95;
const WALLS = [[-9.98, U, -5.8, U], [-9.98, FRONT, -9.98, U], [5.8, U, 8.05, U], [8.05, 17.8, 8.05, U], [9.95, FRONT, 9.95, U + .1]];
function yard(F) {
  for (const [v0, u0, v1, u1] of WALLS) { const o = .13, a = [Math.min(u0, u1) - (u0 === u1 ? o * 2 : 0), Math.min(v0, v1) - (v0 === v1 ? o : v0 < 0 ? o : 0)], b = [Math.max(u0, u1), Math.max(v0, v1) + (v0 === v1 ? o : v1 > 8 ? o : 0)], q = (g) => [[a[0] - g, a[1] - g], [b[0] + g, a[1] - g], [b[0] + g, b[1] + g], [a[0] - g, b[1] + g]].map((p) => pt(...p)); F.prism(q(0), BASE - .3, BASE + 1.84, plinth); if (!F.far) { F.prism(q(.03), BASE + 1.82, BASE + 1.92, plinth, plinth, true); } }
  const f = georgia(U); if (F.far) { F.prism([[U - .1, -6.1], [22.3, -6.1], [22.3, 5.95], [U - .1, 5.95]].map((p) => pt(...p)), BASE + .2, BASE + .85, step); return; }
  F.block(f, -7.2, 1.02, -6.48, 1.54, .03, .045, coping, NO).rect(f, -7.12, 1.1, -6.56, 1.46, .05, gutter); F.fine(() => { for (const x of [-6.98, -6.76]) F.rect(f, x, 1.2, x + .12, 1.34, .055, black); F.block(f, 5.75, 1.58, 5.95, 1.8, .03, .1, coping, NO).rect(f, 5.79, 1.62, 5.91, 1.76, .104, black); });
  for (const v of [-4.2, 4.25]) { const z = T + BASE, q = (r) => [[21.62 - r, v - r], [21.62 + r, v - r], [21.62 + r, v + r], [21.62 - r, v + r]].map((p) => pt(...p)); F.prism(q(.27), z, z + .62, pot, soil); }
}
// The low roof beside the front on Alberni Street: a short back slope, a long one towards the street
function shed(F) {
  const [v0, v1] = [-9.85, -5.95], Z = [[-18.45, 4.02], [-16.55, 4.95], [-15.27, 4.3]], face = alberni(-18.35); F.rect(face, -v1, 1.8, -v0, 4.02, 0, plinth); for (const [f, e] of [[south(v0), 1], [north(v1), -1]]) { const p = [[-18.35, 1.2], [-15.27, 1.2], [-15.27, 4.28], [-16.55, 4.92], [-18.35, 4]].map(([u, z]) => [e * u, z]); F.shape(f, e > 0 ? p : p.reverse(), -.02, 0, brick); }
  for (let i = 1; i < 3; i++) { const [a, b] = [Z[i - 1], Z[i]], o = .12; F.flat([pt(a[0], v0 - o, a[1]), pt(b[0], v0 - o, b[1]), pt(b[0], v1, b[1]), pt(a[0], v1, a[1])], metal); F.flat([pt(a[0], v0 - o, a[1] - .1), pt(b[0], v0 - o, b[1] - .1), pt(b[0], v1, b[1] - .1), pt(a[0], v1, a[1] - .1)], metal, false); const g = south(v0 - o); F.quad(g(a[0], a[1] - .1), g(b[0], b[1] - .1), g(b[0], b[1]), g(a[0], a[1]), metal); } F.quad(face(-v1, 3.92, .1), face(-v0 + .12, 3.92, .1), face(-v0 + .12, 4.02, .1), face(-v1, 4.02, .1), metal);
  F.fine(() => { for (let v = v0; v < v1; v += .42) for (let i = 1; i < 3; i++) { const [a, b] = [Z[i - 1], Z[i]]; F.quad(pt(a[0], v, a[1] + .03), pt(b[0], v, b[1] + .03), pt(b[0], v + .03, b[1] + .03), pt(a[0], v + .03, a[1] + .03), gutter); } F.rect(face, 6.9, 2.45, 8, 3.85, .012, gutter).rect(face, 7.43, 2.45, 7.46, 3.85, .02, black); });
}

const LEAF = [[.026, .055, .018], [.03, .066, .02], [.036, .075, .022]], RHODO = [-11.7, 11.05, 1.5, 2.6];
const ground = (s, u, v) => s.height(pt(u, v));
function plants(s) {
  // a row of narrow evergreens, and one rhododendron that flowers pink in May
  for (let i = 0; i < 13; i++) { const u = -8.9 + i * 1.28 + rnd(i, 2) * .3, v = 10.95 + rnd(i, 3) * .25, h = 3.4 + rnd(i, 4) * 1.5; s.tree(...pt(u, v), h, .62 + rnd(i, 5) * .16, 17, ground(s, u, v)); }
  const [u, v, r, h] = RHODO, z = ground(s, u, v); s.tree(...pt(u, v), h * 1.5, r, 19, z - h * .5); for (let j = 0; j < 7; j++) s.shrub(...pt(u + Math.cos(j * 1.05) * r * .55, v + Math.sin(j * 1.05) * r * .5), z + (j % 2) * h * .4, r * .6, h * .5, [...LEAF[j % 3], 1]);
  // bamboo and shrubs in the strip towards the tower
  for (let i = 0; i < 9; i++) { const a = -11 + i * 2.8 + rnd(i, 6) * .8, b = -11.6 - rnd(i, 7) * .5; s.tree(...pt(a, b), 6.4 + rnd(i, 8) * 2.6, 1.25 + rnd(i, 9) * .3, 19, ground(s, a, b) - .8); }
  for (const [a, b, h] of [[14.2, -11.7, 12.5], [16.6, -12.2, 10.5], [12.1, -12.3, 11]]) s.tree(...pt(a, b), h, 1.9, 19, ground(s, a, b) - .6);
  for (const w of [-4.2, 4.25]) { s.shrub(...pt(21.62, w), T + BASE + .6, .34, .62, [.04, .085, .02, 1]); for (const e of [-1, 1]) s.shrub(...pt(21.62, w + e * .16), T + BASE + .45, .24, .34, [.09, .14, .03, 1]); }
  const d = new Site(s.terrain); for (let i = 0; i < 90; i++) { const e = .05 + rnd(i, 1) * 1.1, t = i * 2.39996, o = Math.cos(e) * r * (.82 + .2 * rnd(i, 4)), q = pt(u + Math.cos(t) * o, v + Math.sin(t) * o), k = .06 + rnd(i, 2) * .05; d.kit.add(shrubBody(.7).scale(k, k, k), { c: ['#c86fae', '#d587bd', '#b95a9c'][i % 3], r: .8 }, q[0], z + h * (.36 + .6 * Math.sin(e)), -q[1], t, e, 0); }
  const m = d.finish(); m.visible = false; s.extra.push(m); let on = false; s.moving.push((dt, w) => { if (w.day !== undefined) on = w.day >= 112 && w.day <= 148; m.visible = on; });
}
export function base(s) {
  const Z = (u, v, z = T) => pt(u, v, z), o = (list, z) => s.solid(list.map((p) => pt(...p)), z + BASE), low = .57;
  o([[REAR, -HALF], [FRONT, -HALF], [FRONT, HALF], [REAR, HALF]], 12.2); o([[FRONT, -5.8], [U, -5.8], [U, 5.8], [FRONT, 5.8]], 7.3); o([[-18.8, -5.8], [REAR, -5.8], [REAR, 5.8], [-18.8, 5.8]], 7.3); o([[-18.35, -9.85], [REAR, -9.85], [REAR, -5.8], [-18.35, -5.8]], 4.6);
  for (const [v0, u0, v1, u1] of WALLS) o([[Math.min(u0, u1) - .13, Math.min(v0, v1) - .1], [Math.max(u0, u1) + .02, Math.min(v0, v1) - .1], [Math.max(u0, u1) + .02, Math.max(v0, v1) + .1], [Math.min(u0, u1) - .13, Math.max(v0, v1) + .1]], 1.9);
  // landing with two steps round three sides, terraces behind the walls, the ramp
  s.ground([Z(U, -6.1), Z(L0, -6.1), Z(L0, 5.95), Z(U, 5.95)], step); s.steps(Z(L0 + .66, -6.76, low), Z(L0 + .66, 6.61, low), Z(L0, -6.1), Z(L0, 5.95), step, { rise: .13 }); s.steps(Z(U, -6.76, low), Z(L0 + .66, -6.76, low), Z(U, -6.1), Z(L0, -6.1), step, { rise: .13 }); s.steps(Z(U, 6.61, low), Z(L0 + .66, 6.61, low), Z(U, 5.95), Z(L0, 5.95), step, { rise: .13 });
  s.ground([Z(FRONT, -HALF), Z(U - .3, -HALF), Z(U - .3, -5.8), Z(FRONT, -5.8)], step); s.ground([Z(FRONT, 5.8), Z(U - .3, 5.8), Z(U - .3, 7.95), Z(FRONT, 7.95)], step);
  s.ground([Z(FRONT, 7.95), Z(17.7, 7.95), Z(17.7, 9.85), Z(FRONT, 9.85)], step); s.ground([Z(17.7, 8.15), Z(U + .1, 8.15, .6), Z(U + .1, 9.85, .6), Z(17.7, 9.85)], step);
  s.railing([Z(17.4, 9.7), Z(U, 9.7, .62)], .9, metal, 1.6); plants(s); s.lamp(...pt(18.95, -6.1), 3.4 + BASE, 2.5, { reach: 5, power: .4, glow: false });
}
export const parts = [make([...pt(0, 0), 40], 20, (F) => { sides(F); roof(F); yard(F); shed(F); })];
