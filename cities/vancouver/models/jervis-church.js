// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// St. Paul's Anglican Church, 1130 Jervis Street: a wooden church of 1905 by the architect W. H. Archer, clad in red shingles under steep brown roofs.
// Measured: ridges, slopes, eaves, the crossing and the chimney from the laser scan of 2016; the gable to Jervis Street with its windows, the porch with its door, the two dormers beside it
// from two photos whose cameras were worked out, to about 10 cm. Estimated: everything behind the two cedars on Pendrell Street, the sides to the hall and to the back,
// the colours and pattern of the glass (our own), what is lit at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { fill, mould, ogive, rib, wall } from '../../../src/world/gothic.js';
import { NO, SKIRT, back, barge, beam, cream, dim, doorRed, footing, gutter, iron, jervis, lancet, lane, make, pendrell, pipe, pt, red, redTrim, siding, slope, tiles } from './jervis-parts.js';

const M = .78, TOP = 13.6, FALL = 1.309;                                // the ridge of the nave: where it lies, its height, how steep the roof is
const nave = (u, v) => TOP - FALL * Math.abs(v - M), aisle = (u, v) => 8.495 - .49 * (Math.abs(v - M) - 3.9), rear = (u, v) => 6.53 - .42 * (Math.abs(v - M) - 5.4);
const PORCH = { u: 14.13, z: 8.5, k: 1.36 }, WING = { u: 13.75, z: 8.3, k: 1.25 }, porch = (u) => PORCH.z - PORCH.k * Math.abs(u - PORCH.u), wing = (u) => WING.z - WING.k * Math.abs(u - WING.u);
const CROSS = { u: -4.5, z: 9.95, k: 1.05 }, cross = (u) => CROSS.z - CROSS.k * Math.abs(u - CROSS.u), loft = (u, v) => Math.min(9.25 - .3 * (-3.6 - v), 7.85 + .3 * (u + 10.7)), low = (u, v) => Math.min(6 + .4 * (u + 14.9), 6 + .45 * (v + 8.1));
const old = '#5d4c3a', young = '#86704f', along = tiles(old, 'u'), over = tiles(young, 'v'), overOld = tiles(old, 'v'), rake = { c: '#6d5b44', r: .95 }, lampBox = { c: '#23252a', r: .5 }, metal = { c: '#8f9498', r: .45, m: .4 }, stoneCross = { c: '#c9c4b6', r: .85 }, brick = { c: '#6b4236', r: .92, finish: FINISH.brick }, cap = { c: '#9b968a', r: .95 };

// the pointed windows: middle, half their clear width, sill, springing line, rise of the arch
export const GABLE = [[M - 3.47, .49, 4.68, 6.15, .853, 'q'], [M - 1.92, .49, 4.68, 6.15, .853, 'q'], [M, .82, 4.68, 6.5, 1.462, 's'], [M + 1.92, .49, 4.68, 6.15, .853, 'c'], [M + 3.47, .49, 4.68, 6.15, .853, 'c']];
const lancets = (F, f, list, more = {}) => list.map(([m, w, a, b, h, k], i) => lancet(F, f, ogive(m, w, a, b, h, F.far ? 2 : 6), k, { id: Math.round(m * 7) + i & 63, ...more }));
const small = (m, k = 'q') => [m, .46, 3.86, 4.57, .813, k];

// a round window with four leaves cut out of a white disc
function rose(F, f, m, z, r) {
  const o = { round: true, m, z, r }, n = F.far ? 8 : 24, ring = (k, d, i) => f(m + Math.cos(i / n * Math.PI * 2) * k, z + Math.sin(i / n * Math.PI * 2) * k, d), loop = (a, d0, b, d1, st) => { for (let i = 0; i < n; i++) F.quad(ring(a, d0, i), ring(a, d0, i + 1), ring(b, d1, i + 1), ring(b, d1, i), st); };
  loop(r, 0, r, .06, cream); loop(r, .06, r * .86, .07, cream); loop(r * .86, .07, r * .84, .045, cream); const hole = r * .19, off = r * .24, c = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let i = 0; i < n; i++) F.tri(f(m, z, .045), ring(r * .84, .045, i), ring(r * .84, .045, i + 1), cream);
  F.fine(() => { for (const [x, y] of [...c, [0, 0]]) for (let i = 0; i < 10; i++) { const p = (j) => f(m + x * off + Math.cos(j / 10 * Math.PI * 2) * hole, z + y * off + Math.sin(j / 10 * Math.PI * 2) * hole, .053); F.tri(f(m + x * off, z + y * off, .053), p(i), p(i + 1), dim); } });
  if (!F.far) { const a = (k, i) => { const t = Math.PI * (-.08 + 1.16 * i / 12); return [m + Math.cos(t) * k, z + Math.sin(t) * k]; }; for (const [k0, k1, d] of [[r + .03, r + .13, .03], [r + .13, r + .25, .055]]) for (let i = 0; i < 12; i++) F.quad(f(...a(k0, i), d), f(...a(k1, i), d), f(...a(k1, i + 1), d), f(...a(k0, i + 1), d), redTrim).quad(f(...a(k1, i), d), f(...a(k1, i), 0), f(...a(k1, i + 1), 0), f(...a(k1, i + 1), d), redTrim); } return o;
}
// a three-sided dormer in the roof of the nave
function dormer(F, u, e) {
  const V = (d) => M + e * d, h = 1.4, top = 10.02, foot = 8.42, d1 = 4.36, st = tiles(old, 'v'), f = e < 0 ? pendrell(V(4.13)) : lane(V(4.13)), m = e < 0 ? u : -u;
  for (const s of [-1, 1]) { const at = (a, d, z) => [u + s * a, V(d), z], q = [at(0, d1, top), at(0, 2.74, top), at(h, 3.93, foot + .03), at(h, d1, foot + .03)]; F.flat(q.map((p) => pt(...p)), st).flat(q.map((p) => pt(p[0], p[1], p[2] - .1)), cream, false); barge(F, at(h, d1 - .01, foot + .03), at(0, d1 - .01, top), [0, e], { deep: .24, edge: rake }); }
  F.tri(f(m - h + .1, foot - .15, 0), f(m + h - .1, foot - .15, 0), f(m, top - .05, 0), cream); if (F.far) return;
  const g = [[m - .84, foot + .16], [m + .84, foot + .16], [m, foot + 1.13]], c = [m, foot + .47]; F.tri(...g.map((p) => f(...p, .03)), { c: '#3e474b', r: .1, m: .15, glow: .15 }); rib(F, f, g, .07, 0, .07, cream, { closed: true }); F.fine(() => { rib(F, f, [c, [m, foot + 1.1]], .035, .03, .06, cream); rib(F, f, [c, [m - .42, foot + .2]], .035, .03, .06, cream); rib(F, f, [c, [m + .42, foot + .2]], .035, .03, .06, cream); }); F.block(f, m - h + .05, foot - .12, m + h - .05, foot, 0, .22, cream, NO);
}
// a cross within a ring on the end of a ridge
function finial(F, u, v, z, h) { if (F.far) return; const f = jervis(u), st = stoneCross, c = z + h * .7, r = h * .2; F.block(f, v - .16, z - .3, v + .16, z + .06, -.35, .1, metal, { back: true }); F.block(f, v - .05, z, v + .05, z + h, -.05, .05, st, { back: true }).block(f, v - h * .3, c - .05, v + h * .3, c + .05, -.05, .05, st, { back: true }); const g = (x, y, d) => f(v + x, y, d), ring = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8) * r, c + Math.sin(i * Math.PI / 8) * r]); rib(F, g, ring, .055, -.035, .035, st, { closed: true }); rib(F, (x, y, d) => f(v - x, y, -d), ring, .055, -.035, .035, st, { closed: true }); }
const drain = (F, list) => F.fine(() => { for (let i = 1; i < list.length; i++) F.s.rod(pt(...list[i - 1]), pt(...list[i]), .045, pipe, 6); });

function roofs(F) {
  const V = (e, d) => M + e * d;
  for (const e of [1, -1]) {      // the nave, from the back to Jervis Street, and below the break the shallow roofs of the aisles
    slope(F, [[-4.5, V(e, 0)], [15.65, V(e, 0)], [15.65, V(e, 3.9)], [-4.5, V(e, 3.9)]], nave, along); slope(F, [[13.6, V(e, 3.9)], [15.65, V(e, 3.9)], [15.65, V(e, 6.17)], [15.2, V(e, 6.17)]], nave, along);
    const d = e > 0 ? 5.4 : 4.7; slope(F, [[-18.35, V(e, 0)], [-4.5, V(e, 0)], [-4.5, V(e, d)], [-18.35, V(e, d)]], nave, along); slope(F, [[e > 0 ? -2 : -1.8, V(e, 3.9)], [13.75, V(e, 3.9)], [13.75, V(e, 8.8)], [e > 0 ? -2 : -1.8, V(e, 8.8)]], aisle, along);
    barge(F, [15.6, V(e, 6.17), nave(0, V(e, 6.17))], [15.6, V(e, 0), TOP], [1, 0], { edge: rake }); barge(F, [-18.3, V(e, d), nave(0, V(e, d))], [-18.3, V(e, 0), TOP], [-1, 0], { edge: rake });
    if (e > 0) slope(F, [[-18.35, V(e, 5.4)], [-7, V(e, 5.4)], [-7, V(e, 8.95)], [-18.35, V(e, 8.95)]], rear, along);
  }
  F.fine(() => F.s.rod(pt(-18.35, M, TOP + .01), pt(15.65, M, TOP + .01), .05, rake, 6)); finial(F, 15.35, M, TOP, 1.35); finial(F, -18, M, TOP, 1.35);
  // the porch at the corner and the wing on the other side: their ridges run into the nave
  slope(F, [[PORCH.u, -8.87], [PORCH.u, -3.12], [15.3, -4.31], [15.3, -3.62], [16.5, -3.62], [16.5, -8.87]], porch, over); slope(F, [[PORCH.u, -8.87], [PORCH.u, -3.12], [11.76, -5.2], [11.76, -8.87]], porch, over);
  slope(F, [[WING.u, 9.65], [WING.u, 4.83], [15.3, 6.32], [15.75, 6.74], [15.75, 9.65]], wing, overOld); slope(F, [[WING.u, 9.65], [WING.u, 4.83], [11.95, 6.5], [11.95, 9.65]], wing, overOld);
  for (const [R, h, v, e, a] of [[PORCH, porch, -8.82, -1, 2.37], [WING, wing, 9.6, 1, 1.95]]) for (const s of [-1, 1]) barge(F, [R.u + s * a, v, h(R.u + s * a)], [R.u, v, R.z], [0, e], { edge: rake });
  if (!F.far) { beam(F, [16.3, -8.97, 4.92], [.24, 0, 0], [0, .4, 0], [0, 0, .36], cream); beam(F, [11.72, -8.97, 4.92], [.24, 0, 0], [0, .4, 0], [0, 0, .36], cream); }
  // gutters
  beam(F, [16.44, -8.84, 5.12], [.13, 0, 0], [0, 5.2, 0], [0, 0, .13], gutter); beam(F, [15.7, 6.95, 5.68], [.13, 0, 0], [0, 2.66, 0], [0, 0, .13], gutter); beam(F, [-1.4, -8.13, 5.93], [13.3, 0, 0], [0, .13, 0], [0, 0, .12], gutter); beam(F, [-1, 9.5, 5.93], [13, 0, 0], [0, .13, 0], [0, 0, .12], gutter);
  drain(F, [[16.5, -3.75, 5.12], [16.3, -3.8, 4.95], [16.12, -3.98, 4.86], [15.38, -3.84, 4.8], [15.38, -3.84, .5]]); drain(F, [[15.76, 7.02, 5.7], [15.5, 6.85, 5.5], [15.24, 6.75, 5.4], [15.24, 6.75, .5]]);
  // the crossing: a gable on each side. On Pendrell Street its roof goes on towards the back at a gentler angle
  slope(F, [[-4.5, 11.7], [-4.5, 3.57], [-.7, 7.2], [-.7, 11.7]], cross, overOld); slope(F, [[-4.5, 11.7], [-4.5, 3.57], [-8.3, 7.2], [-8.3, 11.7]], cross, overOld); slope(F, [[-4.5, -8.65], [-4.5, -2.01], [-.75, -5], [-.75, -8.65]], cross, overOld); slope(F, [[-4.5, -8.65], [-4.5, -2.01], [-6.6, -2.6], [-6.6, -8.65]], cross, overOld);
  slope(F, [[-5.75, -8.65], [-5.75, -3.2], [-6.2, -3.2], [-8.75, -5.65], [-10.95, -7.85], [-10.95, -8.65]].map(([u, v]) => [u, Math.max(v, -8.65)]), loft, overOld);
  slope(F, [[-6.2, -3.2], [-10.95, -3.2], [-10.95, -7.85], [-8.75, -5.65]], loft, overOld); slope(F, [[-10.7, -3.3], [-15.15, -3.3], [-15.15, -8.35], [-10.7, -4.05]], low, overOld); slope(F, [[-10.7, -4.05], [-15.15, -8.35], [-10.7, -8.35]], low, overOld);
  barge(F, [-.75, -8.6, cross(-.75)], [-4.5, -8.6, CROSS.z], [0, -1], { edge: rake }); barge(F, [-6.3, -8.6, cross(-6.3)], [-4.5, -8.6, CROSS.z], [0, -1], { edge: rake }); for (const s of [-1, 1]) barge(F, [-4.5 + s * 3.8, 11.65, cross(-.7)], [-4.5, 11.65, CROSS.z], [0, 1], { edge: rake });
  for (const u of [13.5, 7, .45, -13.2]) for (const e of [1, -1]) dormer(F, u, e);
  beam(F, [-10.2, 5.3, 6], [1.5, 0, 0], [0, 1.4, 0], [0, 0, 8.65], brick); beam(F, [-10.28, 5.22, 14.6], [1.66, 0, 0], [0, 1.56, 0], [0, 0, .16], cap); for (const u of [-9.9, -9.2]) beam(F, [u, 5.75, 14.7], [.4, 0, 0], [0, .4, 0], [0, 0, .28], brick);
}

function walls(F) {
  const under = (h, k = .1) => h - k;
  { const f = jervis(15.3), list = lancets(F, f, GABLE), r = rose(F, f, M + .03, 10.64, .52); siding(F, f, -4.3, 6.65, [[-4.3, under(nave(0, -4.3))], [M, TOP - .1], [6.65, under(nave(0, 6.65))]], [...list, [r, 0]], { out: [0, 1] }); }
  // the wing towards the hall, and the long wall of the aisle behind it
  { const f = jervis(15.15); siding(F, f, 6.65, 9.23, under(wing(15.15)), lancets(F, f, [small(7.79)]), { out: [0, 1] }); const g = lane(9.23), top = [[-15.15, under(wing(15.15))], [-13.75, WING.z - .1], [-12.2, under(wing(12.2))], [-12.1, 6.15], [.8, 6.15]]; siding(F, g, -15.15, .8, top, lancets(F, g, [small(-13.75), ...[-10, -7.5, -5, -2.5].map((u) => small(u, 'c'))]), { out: [1, 0] });
    F.rect(lane(6.65), -15.3, -.6, -15.15, 5.8, 0, red); F.fine(() => { F.block(f, 8.66, 3.76, 9.2, 3.92, 0, .02, { c: '#2b4777', r: .5 }, NO); letters(F, f, '1130 JERVIS', 8.93 - textWidth('1130 JERVIS', .085) / 2, 3.8, .085, .025, { c: '#e8e4d8', r: .6 }); }); }
  // the porch: its door looks down to Pendrell Street
  { const f = pendrell(-8.4), door = ogive(13.93, .8, SKIRT + .02, 3.95, 1.16, F.far ? 2 : 8); siding(F, f, 12.22, 16.05, [[12.22, under(porch(12.22))], [PORCH.u, PORCH.z - .1], [16.05, under(porch(16.05))]], [[door, .01]], { out: [1, 1] }); entrance(F, f, door);
    const j = jervis(16.05); siding(F, j, -8.4, -3.9, under(porch(16.05)), lancets(F, j, [[-6.16, .48, 3.86, 4.23, .56, 'q']]), { out: [1, 1] }); siding(F, lane(-3.9), -16.05, -15.3, [[-16.05, under(porch(16.05))], [-15.3, under(porch(15.3))]], [], { out: [1, 0] }); siding(F, back(12.22), 7.67, 8.4, under(porch(12.22)), [], { out: [0, 1] });
    F.fine(() => { F.block(j, -6.74, 3.38, -5.44, 3.6, 0, .03, { c: '#e6e2d6', r: .6 }, NO); letters(F, j, 'ST PAULS CHURCH', -6.09 - textWidth('ST PAULS CHURCH', .12) / 2, 3.43, .12, .035, { c: '#23282e', r: .6 }); F.block(f, 15.58, 3.49, 15.9, 3.87, 0, .025, { c: '#6b5836', r: .5, m: .3 }, NO).rect(f, 15.6, 3.64, 15.88, 3.85, .028, { c: '#2c4a7c', r: .5 }).rect(f, 15.62, 3.72, 15.86, 3.77, .031, { c: '#c9a64c', r: .5 }); }); }
  // Pendrell Street behind the trees: the aisle, the gable of the crossing, the lower rooms at the back
  { const f = pendrell(-7.67); siding(F, f, -1.2, 12.22, 6.15, lancets(F, f, [1.1, 3.9, 6.95, 9.75].map((u) => small(u))), { out: [0, 0] }); }
  { const f = pendrell(-8.25), big = [[-4.5, .6, 3.9, 5.7, 1.07, 's'], [-6, .4, 3.9, 5.2, .7, 'q'], [-3, .4, 3.9, 5.2, .7, 'q']]; siding(F, f, -10.7, -1.2, [[-10.7, 7.55], [-6.45, 7.72], [-4.5, CROSS.z - .1], [-1.2, under(cross(-1.2))]], lancets(F, f, [...big, small(-8.7)]), { out: [0, 1] }); siding(F, jervis(-1.2), -8.25, -7.67, under(cross(-1.2)), [], { out: [1, 0] }); F.rect(back(-10.7), 3.3, 5.5, 8.25, 7.75, 0, red).rect(back(-10.7), 8, -.6, 8.25, 5.5, 0, red); }
  { const f = pendrell(-8); siding(F, f, -14.9, -10.7, 5.95, lancets(F, f, [small(-12.8, 'c')]), { out: [1, 0] }); siding(F, back(-14.9), 3.57, 8, 5.95, [], { out: [0, 1] }); }
  { siding(F, pendrell(-3.57), -18.05, -14.9, 7.7, [], { out: [1, 0] }); const f = back(-18.05); siding(F, f, -9.3, 3.57, [[-9.3, 5.05], [-6.18, 6.4], [-M, TOP - .1], [3.57, 7.75]], lancets(F, f, [[-M, .82, 5.2, 7, 1.46, 's'], [-M - 1.95, .49, 5.2, 6.7, .853, 'q'], [-M + 1.95, .49, 5.2, 6.7, .853, 'q'], small(-7.6)]), { out: [1, 1] }); siding(F, lane(9.3), 8.2, 18.05, 5.05, [], { out: [0, 1] }); }
  { const f = lane(11.3); siding(F, f, .8, 8.2, [[.8, under(cross(-.8))], [4.5, CROSS.z - .1], [8.2, under(cross(-8.2))]], lancets(F, f, [[4.5, .5, 5.2, 6.5, .87, 'q']]), { out: [1, 1] }); const g = jervis(-.8); siding(F, g, 9.23, 11.3, under(cross(-.8)), [], { out: [0, 1] }); F.block(g, 9.75, 2.35, 10.95, 4.55, 0, .04, cream, NO); F.rect(g, 9.85, 2.35, 10.85, 4.45, .05, doorRed); F.rect(back(-8.2), -11.3, -.6, -9.2, 7, 0, red); }
  F.fine(() => { const f = pendrell(-7.67), z = [1.1, 1.8]; for (const u of [-.4, 3.1, 8.2]) { F.block(f, u, z[0], u + 1, z[1], 0, .07, cream, NO); for (let i = 0; i < 5; i++) F.rect(f, u + .07, z[0] + .07 + i * .12, u + .93, z[0] + .11 + i * .12, .075, footing); } });
}
// the red double door: a cream frame, a light over it, four hinges of wrought iron with scrolls
function entrance(F, f, o) {
  const d = -.24, bar = 4.5; if (F.far) { mould(F, f, o, [[.17, .02], [0, .02]], cream); fill(F, f, o, .015, doorRed); return; }
  mould(F, f, o, [[.17, 0], [.17, .06], [.135, .075], [.03, .075], [0, .04], [0, d]], cream); const e = o.spring + .05; mould(F, f, o, [[.62, 0], [.62, .03], [.48, .03], [.46, .06], [.33, .06], [.31, .035], [.17, .035]], redTrim, { foot: e }); for (const s of [1, -1]) { const x = (k) => o.m + s * (.8 + k), q = [f(x(.17), e, 0), f(x(.62), e, 0), f(x(.62), e, .05), f(x(.17), e, .05)]; F.quad(...(s > 0 ? q : q.reverse()), redTrim); }
  fill(F, f, o, d, { c: '#565a48', r: .13, m: .15, glow: .16 }, { from: bar }); fill(F, f, o, d + .012, doorRed, { to: bar }); { const p = [[-.8, bar], [.8, bar]]; F.rect(f, o.m - .8, o.spring, o.m + .8, bar, d + .012, doorRed); F.block(f, o.m + p[0][0], bar - .04, o.m + p[1][0], bar + .05, d, d + .07, cream, NO); } F.quad(f(o.m - .8, o.sill, .06), f(o.m + .8, o.sill, .06), f(o.m + .8, o.sill, d), f(o.m - .8, o.sill, d), footing);
  F.fine(() => {
    F.rect(f, o.m - .008, o.sill, o.m + .008, bar - .04, d + .016, dim); F.block(f, o.m + .05, 3.3, o.m + .11, 3.55, d + .012, d + .05, iron, NO); const D = d + .014;
    for (const s of [-1, 1]) for (const z of [2.92, 3.87]) { const x = (a) => o.m + s * (.78 - a), draw = (p, w) => rib(F, f, s > 0 ? p : p.slice().reverse(), w, D, D + .02, iron); F.block(f, Math.min(x(0), x(.46)), z - .022, Math.max(x(0), x(.46)), z + .022, D, D + .022, iron, NO);
      for (const y of [1, -1]) draw(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = -Math.PI / 2 + t * 5.4, r = .125 * (1 - t * .62); return [x(.17 + Math.cos(a) * r), z + y * (.15 + Math.sin(a) * r)]; }), .026); F.tri(f(x(.46), z - .05, D + .015), f(x(.46) + (s < 0 ? .1 : -.1), z, D + .015), f(x(.46), z + .05, D + .015), iron).tri(f(x(.46), z + .05, D + .015), f(x(.46) + (s < 0 ? .1 : -.1), z, D + .015), f(x(.46), z - .05, D + .015), iron); }
    F.block(f, o.m - .11, 5.47, o.m + .06, 5.62, .12, .3, lampBox, { back: true }).block(f, o.m - .05, 5.5, o.m, 5.72, 0, .16, lampBox, NO); F.rect(f, o.m - .09, 5.49, o.m + .04, 5.6, .302, { c: '#e8dcb8', r: .4, glow: 1.4 });
  });
}

export function base(s) {
  const o = (l, z) => s.solid(l.map(([u, v]) => pt(u, v)), z + 41); o([[-18.05, -3.57], [-14.9, -3.57], [-14.9, -8], [-10.7, -8], [-10.7, -8.25], [-1.2, -8.25], [-1.2, -7.67], [12.22, -7.67], [12.22, -8.4], [16.05, -8.4], [16.05, -3.9], [15.3, -3.9], [15.3, 6.65], [15.15, 6.65], [15.15, 9.23], [-.8, 9.23], [-.8, 11.3], [-8.2, 11.3], [-8.2, 9.3], [-18.05, 9.3]], 9);
  const a = pt(13.93, -9.6); s.lamp(...a, 5.4 + 41, 3.1, { reach: 7, power: .55, glow: false });
}
export const parts = [make([...pt(-1, 1, 6)], 21, (F) => { walls(F); roofs(F); })];
