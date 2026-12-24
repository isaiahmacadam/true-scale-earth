// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What all parts of the old hospital on Burrard Street share: its surfaces, its windows with cream frames, belts, bands of two bricks,
// chequered bands, the row of small arches under a gable, and copings. Used by hospital-wings.js and hospital-centre.js.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { pick, rnd } from '../../../src/world/front.js';
import { arc, fill, flat, mould, ogive, plan, wall } from '../../../src/world/gothic.js';

// u runs along Burrard Street towards Comox Street, v away from Burrard Street
export const { pt, rect } = plan(-525, -445);
// Walls whose first number is the real place u or v: [towards Burrard, towards Comox, towards Helmcken, away from Burrard].
// Seen from outside it always grows to the right, so it is negative on the last two.
export const south = (v) => (x, z, d = 0) => pt(x, v - d, z), east = (u) => (x, z, d = 0) => pt(u + d, x, z), west = (u) => (x, z, d = 0) => pt(u - d, -x, z), north = (v) => (x, z, d = 0) => pt(-x, v + d, z);

export const brick = { c: '#5d3d37', r: .92, finish: FINISH.brick }, old = { c: '#50352f', r: .93, finish: FINISH.brick }, dark = { c: '#3b2526', r: .95 }, buff = { c: '#a48768', r: .92, finish: FINISH.brick }, mixed = { c: '#84604a', r: .95 };
export const cream = { c: '#cfc6b0', r: .8 }, trim = { c: '#c6bca4', r: .85, finish: FINISH.ashlar }, carved = { c: '#bcb197', r: .92 }, casing = { c: '#d3cbb6', r: .6 }, granite = { c: '#837f78', r: .95, finish: FINISH.ashlar };
export const copper = { c: '#2f4b43', r: .6, m: .15 }, soffit = { c: '#3b3a34', r: .95 }, verdigris = { c: '#4f8f80', r: .6 }, tile = { c: '#9c3a31', r: .62, finish: FINISH.ribs }, ridge = { c: '#8a322b', r: .65 }, tar = { c: '#77746d', r: 1 }, grey = { c: '#8b8982', r: .9 }, iron = { c: '#20262a', r: .5, m: .3 };
const GLASS = ['#2c3b46', '#37484e', '#232f37', '#40545c'].map((c) => ({ c, r: .11, m: .12 })), BLIND = [{ c: '#7f7d74', r: .3 }, { c: '#93907f', r: .3 }], LAMP = [{ c: '#6f6a58', r: .1, glow: .19 }, { c: '#a8a18c', r: .16, glow: .17 }, { c: '#5d6058', r: .1, glow: .16 }];
export const NO = { back: false }, line = { c: '#4b2f2c', r: .95 };
const paneOf = (up, ...k) => { const q = rnd(...k, 11); return q < .24 ? pick(LAMP, .4, ...k) : q < (up ? .56 : .3) ? pick(BLIND, .5, ...k) : pick(GLASS, .25, ...k, up ? 1 : 0); };

// Windows: { m: middle, w: width, lo, hi, k: kind, key: a stone wedge over it, bare: no sill, arch: round head, on: lies on the wall instead of in a hole }.
// Every one is a cream frame with panes a little in front of it, so that rails and posts need no shapes of their own.
const KINDS = {
  s: [[0, 0, 1, .5], [0, .5, 1, 1]], d: [[0, 0, .5, .5], [.5, 0, 1, .5], [0, .5, .5, 1], [.5, .5, 1, 1]], t: [[0, 0, .5, .68], [.5, 0, 1, .68], [0, .68, 1, 1]],
  T: [[0, 0, .27, .68], [.27, 0, .73, .68], [.73, 0, 1, .68], [0, .68, .27, 1], [.27, .68, .73, 1], [.73, .68, 1, 1]], p: [[0, 0, .2, .27], [.2, 0, .8, .27], [.8, 0, 1, .27], [0, .27, .2, 1], [.2, .27, .8, 1], [.8, .27, 1, 1]], o: [[0, 0, 1, 1]], c: [[0, 0, .5, 1], [.5, 0, 1, 1]],
};
const holeOf = (o) => o.arch ? ogive(o.m, o.w / 2, o.lo, o.hi - o.w / 2, o.w / 2, 4) : flat(o.m, o.w / 2, o.lo, o.hi);
export function win(F, f, o, d = 0, st = brick) {
  const { m, w, lo, hi, k = 's' } = o, a = m - w / 2, b = m + w / 2, h = holeOf(o), on = F.far || o.on, e = on ? d + .05 : d - .2, id = [Math.round(m * 8), Math.round(lo * 4), Math.round(w * 9)];
  if (!on) { mould(F, f, h, [[0, d], [0, e]], st); F.quad(f(a, lo, d), f(b, lo, d), f(b, lo, e), f(a, lo, e), casing); } fill(F, f, h, e, casing);
  const g = .05, x = (t) => a + .05 + t * (w - .1), z = (t) => lo + .05 + t * (hi - lo - .1), lit = rnd(...id) < .3; for (const [i, [p, q, r, t]] of KINDS[k].entries()) {
    const up = t === 1, st = paneOf(up && !lit, ...id, lit ? 0 : up ? 1 : 0); if (up && o.arch) fill(F, f, { ...ogive(m, w / 2 - g - .04, z(q) + g * .7, h.spring, w / 2 - g - .04, 4) }, e + .05, st); else F.rect(f, x(p) + g * .8, z(q) + g * .7, x(r) - g * .8, z(t) - g * .7, e + .05, st);
  }
  if (!o.bare) { if (F.far) F.rect(f, a - .1, lo - .17, b + .1, lo, d + .05, cream); else F.block(f, a - .11, lo - .17, b + .11, lo, d, d + .11, cream, NO); }
  if (o.key && !F.far) F.shape(f, [[m - .13, hi], [m + .13, hi], [m + .2, hi + .46], [m - .2, hi + .46]], d, d + .08, cream);
}
// a wall with its windows; `top` is a height or a line of points for a gable
export function face(F, f, u0, u1, z0, top, list, { d = 0, st = brick, more = [] } = {}) { wall(F, f, u0, u1, z0, top, F.far ? [] : [...list.map((o) => [holeOf(o), 0]), ...more], st, d); for (const o of list) win(F, f, o, d, st); return F; }

// Ground floor: bands of red and buff brick on a granite foot. BANDS: where the buff ones begin and end
const BANDS = [[41.5, 41.86], [40.7, 41.1], [39.9, 40.3], [39.12, 39.5], [38.32, 38.7], [37.54, 37.92], [36.76, 37.14]];
export function striped(F, f, u0, u1, foot, plinth, list, { d = 0, top = 42.12 } = {}) {
  const cuts = [plinth, ...BANDS.flat().filter((z) => z > plinth + .05), top].sort((a, b) => a - b), clip = (o, z0, z1) => flat(o.m, o.w / 2, Math.max(o.lo, z0), Math.min(o.hi, z1));
  for (let i = 0; i < cuts.length - 1; i++) { const [z0, z1] = [cuts[i], cuts[i + 1]], m = (z0 + z1) / 2, on = F.far ? [] : list.filter((o) => o.lo < z1 - .001 && o.hi > z0 + .001).map((o) => [clip(o, z0, z1), 0]); wall(F, f, u0, u1, z0, z1, on, BANDS.some(([a, b]) => m > a && m < b) ? buff : old, d); }
  F.block(f, u0, foot, u1, plinth, d, d + .1, granite, { ends: true, under: false, back: false }); for (const o of list) win(F, f, o, d, old); return F;
}
// the stone belt over the ground floor and the smaller one under the top floor, along a line of corners
export const table = (F, line, closed = false) => F.cornice(line, F.far ? [[0, 42.1], [.22, 42.6], [0, 42.78]] : [[0, 42.1], [.05, 42.12], [.05, 42.42], [.12, 42.46], [.16, 42.52], [.16, 42.6], [.3, 42.66], [.3, 42.75], [0, 42.8]], trim, { closed });
export const belt = (F, line, z) => { F.cornice(line, F.far ? [[0, z], [.12, z + .2], [0, z + .42]] : [[0, z], [.06, z + .02], [.06, z + .18], [.1, z + .2], [.1, z + .32], [.18, z + .36], [.18, z + .42], [0, z + .44]], trim, { closed: false }); return F; };
// Chequered band: buff bricks in two staggered rows on dark ones, between the windows. runs: [[from, to], ...]
export function chequer(F, f, runs, z, d = 0) {
  for (const [a, b] of runs) { if (b - a < .12) continue; F.rect(f, a, z, b, z + .34, d + .05, F.far ? mixed : old); if (F.far) continue; F.block(f, a, z - .08, b, z, d, d + .06, dark, { ...NO, ends: false }).block(f, a, z + .34, b, z + .42, d, d + .06, dark, { ...NO, ends: false });
    F.fine(() => { const n = Math.max(1, Math.round((b - a) / .44)), s = (b - a) / n; for (let i = 0; i < n; i++) for (const r of [0, 1]) F.rect(f, a + (i + r * .5) * s + .01, z + .02 + r * .17, a + (i + r * .5 + .5) * s - .01, z + .15 + r * .17, d + .1, buff); }); } return F;
}
export const gaps = (u0, u1, list) => { const c = [...list].sort((a, b) => a.m - b.m), r = []; let u = u0; for (const o of c) { r.push([u, o.m - o.w / 2 - .02]); u = o.m + o.w / 2 + .02; } return [...r, [u, u1]]; };
// upright lines of dark brick between two rows of windows
export const reeds = (F, f, m, w, z0, z1, d = 0, n = 7) => F.fine(() => { for (let i = 0; i < n; i++) { const x = m - w / 2 + (i + .5) * w / n; F.rect(f, x - .04, z0 + (i % 2) * .16, x + .04, z1 - (i % 2 ? 0 : .16), d + .05, line); } });

const along = (line, u) => { for (let i = 1; i < line.length; i++) if (u <= line[i][0] + 1e-6) { const [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); } return line.at(-1)[1]; };
// A row of small brick arches on stone blocks that follows the line of a coping, `drop` below it
export function arcade(F, f, line, { drop = 1.12, every = .62, d = 0 } = {}) {
  const a = line[0][0] + .18, b = line.at(-1)[0] - .18, n = Math.round((b - a) / every), s = (b - a) / n, y = (u) => along(line, u); if (F.far) return F;
  for (let i = 0; i < n; i++) { const x0 = a + i * s + .1, x1 = a + (i + 1) * s - .1, m = (x0 + x1) / 2, r = (x1 - x0) / 2, foot = (u) => y(u) - drop + .22, arch = Array.from({ length: 6 }, (_, k) => { const t = k / 5 * Math.PI, u = m - Math.cos(t) * r; return [u, foot(u) + Math.sin(t) * r + .02]; }); F.shape(f, [[x0, foot(x0) - .06], [x1, foot(x1) - .06], ...arch.slice(1, -1).reverse().map(([u, z]) => [u, z])], d, d + .05, dark); F.shape(f, [[x0 - .1, y(x0 - .1) - .2], [x0 - .1, foot(x0 - .1)], ...arch, [x1 + .1, foot(x1 + .1)], [x1 + .1, y(x1 + .1) - .2]], d, d + .16, brick); }
  for (let i = 0; i <= n; i++) { const x = a + i * s, z = y(x) - drop; F.shape(f, [[x - .1, z + .24], [x - .1, z + .08], [x - .04, z + .02], [x + .04, z + .02], [x + .1, z + .08], [x + .1, z + .24]], d, d + .2, trim); } return F;
}
// the stone on top of a wall, `t` high, its line is its upper edge; `inn` how thick the wall behind is
export function coping(F, f, line, { t = .34, out = .16, inn = .42, d = 0 } = {}) {
  for (let i = 0; i < line.length - 1; i++) { const [[a, za], [b, zb]] = [line[i], line[i + 1]], q = (x, z, e) => f(x, z, d + e); F.quad(q(a, za - t, out), q(b, zb - t, out), q(b, zb, out), q(a, za, out), trim).quad(q(a, za, out), q(b, zb, out), q(b, zb, -inn), q(a, za, -inn), trim).quad(q(b, zb - t, -inn), q(a, za - t, -inn), q(a, za, -inn), q(b, zb, -inn), trim).quad(q(b, zb - t, 0), q(a, za - t, 0), q(a, za - t, out), q(b, zb - t, out), trim); }
  for (const [[x, z], s] of [[line[0], 0], [line.at(-1), 1]]) { const p = [f(x, z - t, d - inn), f(x, z - t, d + out), f(x, z, d + out), f(x, z, d - inn)]; F.quad(...(s ? p.reverse() : p), trim); } return F;
}
export const bigCross = (F, f, m, z, h, d, { w = .2, arm = h * .3, st = cream, t = .06 } = {}) => F.block(f, m - w / 2, z, m + w / 2, z + h, d, d + t, st, { back: d < -.05 }).block(f, m - arm, z + h * .64, m + arm, z + h * .64 + w, d, d + t + .001, st, { back: d < -.05 });
// a flat ring of stone or dark brick round an arch
export const ring = (F, f, o, t0, t1, d0, d1, st, foot = o.spring) => mould(F, f, o, [[t1, d0], [t1, d1], [t0, d1], [t0, d0]], st, { foot });
export { arc, fill, flat, mould, ogive, wall };
