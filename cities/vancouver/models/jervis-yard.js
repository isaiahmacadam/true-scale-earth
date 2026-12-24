// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Round St. Paul's Anglican Church: the steps to the porch, the ramp between church and hall, lawn and shrubs along both streets, the red notice box with its small roof,
// three tall cedars on Pendrell Street, benches, a planter and a fence in front of the hall. The rhododendrons bloom in May, the hydrangeas in summer.
// Worked out from an openly licensed photo of 2010: steps, landing, handrail, notice box, bench and the shrubs at the corner; the cedars from the laser scan of 2016.
// Estimated: every single shrub, the length of the ramp and its small roof, planter and fence by the hall to about a metre, the days of the flowers.
// 3D made with: Claude Opus 5.6
import { FINISH, Site } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { shrubBody } from '../../../src/world/vines.js';
import { BASE, NO, back, beam, doorRed, footing, iron, jervis, make, pendrell, pt, slope, step, tiles } from './jervis-parts.js';

const lawn = { c: '#4d5a32', r: 1, finish: FINISH.meadow }, soil = { c: '#4a3f33', r: 1 }, wood = { c: '#7a4230', r: .7 }, cast = { c: '#8d877b', r: .92, finish: FINISH.concrete }, shingles = tiles('#6b5a45', 'v'), glass = { c: '#39423f', r: .1, m: .1 }, paper = { c: '#dcdace', r: .8 }, steel = { c: '#8d8f90', r: .5, m: .3 };
const LEAF = { green: [.034, .075, .02], dark: [.022, .05, .017], light: [.062, .115, .026], copper: [.052, .03, .022], tips: [.13, .03, .022], gold: [.11, .125, .02] };
// Shrubs: [u, v, radius, height, colour, colour of the young leaves on top]. The large ones are made of many small ones
const BUSH = [
  [17.2, -3.4, 1.75, 3.9, 'green', 'tips'], [17.1, -.3, 1.6, 3.5, 'light'], [16.7, 2.5, 1.1, 2.8, 'copper'], [16.4, 4.1, .8, 2.4, 'light'], [17.3, 4.7, 1.05, 1.75, 'dark'], [17.3, 6.4, 1.1, 1.8, 'dark'], [16.4, 7.2, .95, 3.1, 'gold'], [17.2, 8.8, 1.25, 2.1, 'light'], [16.2, 10.1, .8, 2.7, 'dark'],
  [18.2, -5.2, 1.15, 1.5, 'dark'], [18.3, -2.6, .7, 1.2, 'green'], [18.2, 1.4, .6, .9, 'green'], [17.2, -6.6, 1.05, 2.3, 'green'], [18.7, -7.2, .8, 1.5, 'green'], [17.1, -8.7, .95, 1.7, 'dark'], [19.9, -10.1, .75, 1.25, 'light'], [20.1, -8.7, .75, 1.3, 'light'], [16.75, -11.6, .75, 1, 'green'],
  [11, -10.3, 1.5, 3.1, 'light'], [9.3, -9.2, 1.1, 2.3, 'green'], [6.4, -9.2, .9, 1.3, 'dark'], [1.2, -9.3, .9, 1.4, 'dark'], [-2.6, -9.6, .8, 1.2, 'green'], [-9.6, -9.6, .9, 1.5, 'green'], [-13, -9.4, 1, 1.7, 'dark'], [-16.4, -6, 1, 1.9, 'green'],
  [17, 17.6, .85, 2.1, 'dark', 'tips'], [17.05, 24.3, .75, 1.05, 'dark'], [17.05, 25.5, .7, 1, 'dark'], [17.35, 27, 1.05, 2.7, 'dark', 'tips'], [18.55, 22.95, .5, .6, 'green'],
];
const CEDAR = [[3, -11.6, 19.4, 4], [9, -11.9, 17.4, 3.5], [-7.4, -11.6, 19, 3.8]], RAMP = [18.2, 2, 11.2, 12.92], FLOOR = 2.3, BENCH = [[17.65, -10.4, -.75], [20.2, 24.2, 0], [20.4, 14.6, 0]], PLANTER = [20, 25.8, 20.75, 27.6];
const ground = (s, u, v) => s.height(pt(u, v)) - BASE;

// A thin surface laid over the ground: rows [v, from u, to u], v falling
function drape(F, rows, st, up = .05, n = 4) {
  const h = (u, v) => { const p = pt(u, v); return [p[0], p[1], F.s.height(p) + up]; }, all = []; rows.slice(1).forEach(([v1, a1, b1], i) => { const [v0, a0, b0] = rows[i], k = Math.max(1, Math.ceil(Math.abs(v1 - v0) / 2.5)); for (let j = i ? 1 : 0; j <= k; j++) { const t = j / k; all.push([v0 + (v1 - v0) * t, a0 + (a1 - a0) * t, b0 + (b1 - b0) * t]); } });
  for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < n; j++) { const q = ([v, a, b], k) => h(a + (b - a) * k / n, v); F.quad(q(all[i], j), q(all[i], j + 1), q(all[i + 1], j + 1), q(all[i + 1], j), st); }
}
function bench(F, u, v, turn) {      // wooden slats on iron feet; it looks along +u, turned by `turn`
  const c = Math.cos(turn), s = Math.sin(turn), z = ground(F.s, u, v), B = (a, b, h, da, db, dh, st) => beam(F, [u + a * c - b * s, v + a * s + b * c, z + h], [da * c, da * s, 0], [-db * s, db * c, 0], [0, 0, dh], st); for (const b of [-.75, .7]) { B(-.22, b, 0, .05, .05, .85, iron); B(.2, b, 0, .05, .05, .42, iron); B(-.2, b, .36, .42, .05, .05, iron); }
  for (let i = 0; i < 4; i++) B(-.17 + i * .11, -.9, .42, .09, 1.8, .035, wood); for (let i = 0; i < 3; i++) B(-.215 - i * .012, -.9, .54 + i * .12, .03, 1.8, .095, wood);
}
function box(F) {      // the notice box: a red cupboard with a glass front and a gable roof of shingles
  const u = 19, v = -9.6, w = .42, d = .3, z = ground(F.s, u, v), H = 1.8; beam(F, [u - d, v - w, z - .2], [2 * d, 0, 0], [0, 2 * w, 0], [0, 0, H + .2], doorRed); F.rect(pendrell(v - w), u - d + .06, z + .75, u + d - .06, z + H - .12, .01, glass); F.fine(() => { F.rect(pendrell(v - w), u - .16, z + .95, u + .14, z + 1.5, .016, paper); F.rect(jervis(u + d), v - .005, z + .1, v + .005, z + H - .1, .006, iron).rect(jervis(u + d), v + .03, z + 1.02, v + .11, z + 1.06, .012, steel); });
  const e = w + .16, k = 1.15, top = z + H + k * e - .08, h = (_, y) => top - k * Math.abs(y - v); for (const [a, b] of [[v - e, v], [v, v + e]]) slope(F, [[u - d - .14, a], [u + d + .14, a], [u + d + .14, b], [u - d - .14, b]], h, shingles, { thick: .07, under: doorRed });
  for (const [f, a] of [[jervis(u + d), 1], [back(u - d), -1]]) F.tri(f(a * v - w, z + H), f(a * v + w, z + H), f(a * v, z + H + k * w), doorRed); F.fine(() => { for (const s of [-1, 1]) beam(F, [u + d + .14, v, top - .08], [.03, 0, 0], [0, s * e, -k * e], [0, 0, .09], doorRed); });
}

function yard(F, s) {
  drape(F, [[10.9, 18, 22], [-3.6, 18.1, 22], [-6.8, 19.5, 22], [-10.8, 20.7, 22], [-11.6, 18.6, 22], [-12.4, 16.4, 22], [-14.9, 16.4, 22]], lawn); drape(F, [[10.9, 15.1, 18], [-3.6, 15.1, 18.1], [-6.8, 15.1, 19.5], [-8.4, 15.1, 20], [-10.8, 16.2, 20.7], [-11.6, 16.2, 18.6], [-12.4, 16.2, 16.4]], soil);
  drape(F, [[-7.4, -18.4, 12.6], [-10.2, -18.4, 12.6]], soil, .05, 10); drape(F, [[-10.2, -18.4, 12.6], [-14.9, -18.4, 12.6]], lawn, .05, 10); drape(F, [[-11.9, 12.7, 16.3], [-14.9, 12.7, 16.3]], step, .06, 2); if (F.far) return;
  // the sides of steps and landing, the wall that carries the ramp
  for (const [f, a] of [[jervis(16.02), 1], [back(12.65), -1]]) { const q = [[-12.05, .2], [-8.3, .2], [-8.3, 2.29], [-9.6, 2.29], [-12.05, .66]].map(([v, z]) => [a * v, z]); F.shape(f, a > 0 ? q : q.reverse(), -.02, .16, step); const g = [[-9.55, .2], [-8.35, .2], [-8.35, 2.08], [-9.55, 2.08]].map(([v, z]) => [a * v, z]); F.rect(f, Math.min(g[0][0], g[1][0]), .2, Math.max(g[0][0], g[1][0]), 2.08, .165, footing); }
  const [u0, u1, v0, v1] = RAMP, f = pendrell(v0), low = ground(s, u0, v0); F.shape(f, [[u1, .3], [u0, low - .2], [u0, low + .05], [u1, FLOOR]], -.12, 0, cast); F.rect(pendrell(9.38), -.8, .3, u1, FLOOR, 0, cast).rect(jervis(u1), 9.38, .3, v0, FLOOR, 0, cast);
  // small roof over the side door
  slope(F, [[-.75, 9.35], [2.3, 9.35], [2.3, 12.9], [-.75, 12.9]], (u) => 5.05 - .12 * u, tiles('#5f5a52', 'v'), { thick: .12, under: doorRed }); beam(F, [2.24, 9.35, 4.58], [.07, 0, 0], [0, 3.55, 0], [0, 0, .24], doorRed); for (const v of [9.5, 12.75]) F.block(jervis(2.1), v - .06, FLOOR, v + .06, 4.66, -.06, .06, doorRed, { back: true });
  F.fine(() => F.block(jervis(1), 11, 4.74, 11.25, 4.84, -.12, .12, { c: '#efe2bd', r: .4, glow: 1.2 }, { back: true }));
  box(F); for (const b of BENCH) bench(F, ...b);
  { const [a, b, c, d] = PLANTER, z = ground(s, 20.4, 26.6), q = [[a, b], [c, b], [c, d], [a, d]].map((p) => pt(...p)); F.prism(q, z + BASE - .2, z + BASE + .62, cast, soil); F.cornice(q, [[0, z + .5], [.04, z + .5], [.04, z + .68], [-.12, z + .68], [-.12, z + .6]].map(([o, h]) => [o, h + BASE]), cast); }
}

// Flowers that open for some weeks: [shrub, how many, colours, first day, last day]
const BLOOM = [[12, 80, ['#efe9e2', '#f3dfe0'], 122, 154], [13, 90, ['#c3202b', '#d43438'], 118, 148], [1, 46, ['#f0e6d8'], 128, 156], [7, 60, ['#e8ecd6', '#dfe6c4'], 172, 262], [15, 26, ['#e6ead2'], 176, 262], [16, 26, ['#e6ead2'], 176, 262]];
export const open = (day, a, b) => day >= a && day <= b;
function flowers(s) {
  for (const [a, b] of [...new Set(BLOOM.map((q) => `${q[3]},${q[4]}`))].map((q) => q.split(',').map(Number))) {
    const d = new Site(s.terrain); for (const [n, count, tones] of BLOOM.filter((q) => q[3] === a && q[4] === b)) { const [u, v, r, h] = BUSH[n]; for (let i = 0; i < count; i++) { const e = .1 + rnd(n, i, 1) * 1.05, t = i * 2.39996, o = Math.cos(e) * r * (.8 + .22 * rnd(n, i, 4)), q = pt(u + Math.cos(t) * o, v + Math.sin(t) * o), z = s.height(pt(u, v)) + h * (.42 + .56 * Math.sin(e)), k = .05 + rnd(n, i, 2) * .045; d.kit.add(shrubBody(.7).scale(k, k, k), { c: tones[i % tones.length], r: .8 }, q[0], z, -q[1], t, e, 0); } }
    const m = d.finish(); m.visible = false; s.extra.push(m); let on = false; s.moving.push((dt, w) => { if (w.day !== undefined) on = open(w.day, a, b); m.visible = on; });
  }
}

export function base(s) {
  const Z = (u, v, z) => pt(u, v, z), low = ground(s, 14, -12) + .06; s.steps(Z(12.65, -12, low), Z(16.02, -12, low), Z(12.65, -9.6, 2.32), Z(16.02, -9.6, 2.32), step, { rise: .2 }); s.ground([Z(12.65, -9.6, 2.32), Z(16.02, -9.6, 2.32), Z(16.02, -8.3, 2.32), Z(12.65, -8.3, 2.32)], step);
  s.railing([Z(15.9, -8.5, 2.32), Z(15.9, -9.55, 2.32), Z(15.45, -9.55, 2.32), Z(15.45, -11.85, low + .1)], .92, iron, 1.2); s.railing([Z(12.8, -8.5, 2.32), Z(12.8, -9.55, 2.32), Z(12.8, -11.85, low + .1)], .92, iron, 1.2);
  const [u0, u1, v0, v1] = RAMP, g = ground(s, u0, 12) + .05; s.ground([Z(u0, v0, g), Z(u0, v1, g), Z(u1, v1, FLOOR), Z(u1, v0, FLOOR)], cast); s.ground([Z(u1, 9.38, FLOOR), Z(u1, v1, FLOOR), Z(-.78, v1, FLOOR), Z(-.78, 9.38, FLOOR)], cast);
  s.railing([Z(u0, v0 + .06, g), Z(u1, v0 + .06, FLOOR), Z(u1, 9.44, FLOOR)], .95, iron, 1.8); s.railing([Z(u0, v1 - .08, g), Z(u1 + .5, v1 - .08, FLOOR - .05)], .95, iron, 1.8);
  { const z = ground(s, 20.4, 28); s.railing([Z(20.75, 27.75, z), Z(20.2, 28.75, z), Z(16.3, 28.75, ground(s, 16.3, 28.7))], 1.05, iron, 1.7); }
  const o = (list, z) => s.solid(list.map((p) => pt(...p)), z + BASE), q = (u, v, a, b, z) => o([[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]], z); q(19, -9.6, .3, .42, 3); q(20.38, 26.7, .38, .9, 1.4); for (const [u, v, t] of BENCH) { const c = Math.cos(t), n = Math.sin(t); o([[-.25, -.9], [.25, -.9], [.25, .9], [-.25, .9]].map(([a, b]) => [u + a * c - b * n, v + a * n + b * c]), ground(s, u, v) + .5); }
  for (const [i, [u, v, r, h, c, tip]] of BUSH.entries()) { const z = s.height(pt(u, v)), put = (a, k, y, rr, hh, t) => { const m = .82 + rnd(i, Math.round(a * 50), Math.round(y * 9)) * .36; s.shrub(...pt(u + Math.cos(a) * k, v + Math.sin(a) * k), z + y, rr, hh, [...t.map((x) => x * m), 1]); }, t = LEAF[c], up = LEAF[tip] || t;
    s.tree(...pt(u, v), h * 1.5, r, 19, z - h * .5); for (let j = 0; j < 4; j++) put(j * 1.5708 + i, r * .5, 0, r * .56, h * .42, t); for (let j = 0; j < 3; j++) put(j * 2.0944 + i, r * .4, h * .42, r * .5, h * .42, up); }      // a small tree sunk into the ground gives the leaves for the distance, shrubs those near the eye
  for (const [i, x] of [-.6, 0, .55].entries()) s.shrub(...pt(20.38, 26.7 + x), s.height(pt(20.38, 26.7)) + .56, .3, .36, i === 1 ? [.05, .09, .03, 1] : undefined);
  for (const [u, v, h, r] of CEDAR) s.tree(...pt(u, v), h, r, 17, s.height(pt(u, v))); s.lamp(...pt(1, 11.1), 4.74 + BASE, 2.4, { reach: 5, power: .4, glow: false }); flowers(s);
}
export const parts = [make([...pt(2, 0, 2)], 28, yard)];
