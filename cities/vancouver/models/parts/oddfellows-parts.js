// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Odd Fellows Hall of 1906 at Hamilton and Pender Streets: its plan, surfaces, arched windows with rough wedge stones, shared by the other oddfellows-*.js files.
// Source: measured in three openly licensed photos of 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: how the curtains hang, which rooms are lit.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { rnd } from '../../../../src/world/front.js';
import { arc, mould, ogive, rib, segment } from '../../../../src/world/gothic.js';

// x runs along Pender Street from the corner of Hamilton Street, n into the block (up Hamilton Street), z metres above the sea
export const W = 15.95, L = 36.5, A = 45.5 * Math.PI / 180, C = [698.6, -281.8], cos = Math.cos(A), sin = Math.sin(A);
export const pt = (x, n) => { const u = 18.2 - n, v = x - 7.55; return [C[0] + u * cos - v * sin, C[1] + u * sin + v * cos]; };
export const pender = Object.assign((u, z, d = 0) => [...pt(u, -d), z], { l: W, a: A + Math.PI / 2 }), hamilton = Object.assign((u, z, d = 0) => [...pt(-d, -u), z], { l: L, a: A }), rear = (u, z, d = 0) => [...pt(W - u, L + d), z], party = (u, z, d = 0) => [...pt(W + d, u), z];

export const stone = { c: '#86827b', r: .95, finish: FINISH.rough }, pale = { c: '#8d8982', r: .95, finish: FINISH.rough }, foot = { c: '#6f6b65', r: .97 }, soot = { c: '#5a554f', r: .97, finish: FINISH.rough }, dull = { c: '#67625b', r: .97 }, ledge = { c: '#5b574f', r: .97 }, joint = { c: '#4d4840', r: .95 }, band = { c: '#878d87', r: .85 }, frame = { c: '#777a72', r: .6 }, deep = { c: '#5f625b', r: .7 }, cap = { c: '#5a5c5e', r: .6 }, tar = { c: '#4b4b4a', r: .97 }, slate = { c: '#3d3e40', r: .95, finish: FINISH.shakes }, iron = { c: '#1c1d1f', r: .5, m: .4 }, common = { c: '#6b4438', r: .92, finish: FINISH.brick }, glassy = { c: '#1d2427', r: .1, m: .25 }, leaf = { c: '#26282a', r: .55 }, white = { c: '#dfe2e0', r: .5, glow: .2 }, steel = { c: '#a9adb0', r: .35, m: .5 }, bars = { c: '#c4c7c5', r: .6 };
const TONES = ['#8b8780', '#908b83', '#86817a', '#968f85', '#817c74', '#757069', '#6a655e'].map((c) => ({ c, r: .95 }));
// Every block has its own shade: paler where rain washes it, sooty under the ledges and in streaks that run down from them
export const blocks = (u, z, q) => { const under = [34.2, 29.2, 28.55].some((e) => z < e && z > e - .75), streak = rnd(Math.floor(u * 1.4) + 70) < .22; return TONES[q < (under ? .55 : streak ? .4 : .08) ? (q * 97 % 1 < .5 ? 5 : 6) : Math.floor((q * 31 % 1) * 4.999)]; }, tone = (q) => TONES[Math.floor(q * 5.999)];
const VEIL = [['#94969d', '#9fa1a7'], ['#97959d', '#a3a1a7'], ['#8d9095', '#989b9f']].map((p) => p.map((c) => ({ c, r: .2, m: .05 }))), LIT = ['#a49d94', '#aea79d'].map((c) => ({ c, r: .3, glow: .13 })), SKY = { c: '#8b929b', r: .16, m: .62 };

// Openings: the large round ones of the hall upstairs, the narrow ones, the low arches of the shop floor
export const HALL = 29.9, large = (m, w = 1.18) => ogive(m, w, HALL, 33.33 - w, w, 8), narrow = (m, w = .8, top = 33.5) => ogive(m, w, HALL, top - w, w, 7), shop = (m, w, sill = 23.9) => segment(m, w, sill, 26.79, .28, 5);

// Wedge stones round an arch: `t` wide, each one rough and standing out a little differently, with dark joints between them
export function wedges(F, f, o, t, count, d, { st = null, out = .06, skip = [] } = {}) {
  if (F.far) return F; const half = Math.ceil(count / 2) * 2, a = arc(o, .015, half), b = arc(o, t, half), s = Math.max(1, Math.round((a.length - 1) / count)); mould(F, f, { ...o, n: 8 }, [[t + .02, d + .006], [0, d + .006]], joint, { foot: null, n: 8 });
  F.fine(() => { for (let i = 0, k = 0; i < a.length - 1; i += s, k++) { if (skip.includes(k)) continue; const j = Math.min(a.length - 1, i + s), P = [a[i], a[j], b[j], b[i]], m = [0, 1].map((q) => P.reduce((n, p) => n + p[q], 0) / 4), to = (p, g) => [p[0] + (m[0] - p[0]) * g, p[1] + (m[1] - p[1]) * g], e = d + out * (.5 + .7 * rnd(o.m * 9, k, 3)), lo = P.map((p) => f(...to(p, .035), d)), hi = P.map((p, q) => f(...to(p, .12 + .1 * rnd(o.m * 7, k, q)), e)), own = st || tone(rnd(o.m * 5, k, 8)), q = (A, B, C, D) => F.quad(D, C, B, A, own); q(...hi); for (let n = 0; n < 4; n++) q(lo[n], lo[(n + 1) % 4], hi[(n + 1) % 4], hi[n]); } }); return F;
}
// What closes a window: `back` metres behind the wall; curtains in folds, sheer and closed, or none
export function veil(F, f, o, d, id, { lit = .3, share = 1 } = {}) {
  const p = arc(o, 0, F.far ? 2 : o.n), top = (u) => { for (let i = 1; i < p.length; i++) if (u <= p[i][0] + 1e-6) { const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); } return p.at(-1)[1]; }, x0 = o.m - o.w, x1 = o.m + o.w, on = rnd(id, 5) < lit, k = Math.floor(rnd(id, 7) * 2.999), n = F.far ? 2 : 12;
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, gap = share < 1 && Math.abs((a + b) / 2 - o.m) < o.w * (1 - share), st = gap ? glassy : on ? LIT[i % 2] : VEIL[k][i % 2]; F.quad(f(a, o.sill, d), f(b, o.sill, d), f(b, top(b), d), f(a, top(a), d), st); } return F;
}
// The wooden frame that follows the opening in steps, then a transom, a second one below it and one upright
export function joinery(F, f, o, d, { transoms = [], post = false, wide = .17 } = {}) {
  mould(F, f, o, F.far ? [[0, 0], [0, d]] : [[0, 0], [0, d + .2], [-.05, d + .2], [-.06, d + .14], [-wide * .65, d + .13], [-wide * .7, d + .07], [-wide, d + .07], [-wide, d]], frame); F.quad(f(o.m - o.w, o.sill, 0), f(o.m + o.w, o.sill, 0), f(o.m + o.w, o.sill, d), f(o.m - o.w, o.sill, d), ledge);
  const at = (z) => { const h = z - o.spring; return h <= 0 ? o.w : o.low ? o.w : Math.sqrt(Math.max(0, o.w * o.w - h * h)); }; for (const z of transoms) F.bar(f, o.m - at(z) + .04, z - .06, o.m + at(z) - .04, z + .06, d, d + .12, frame);
  if (post) F.bar(f, o.m - .09, o.sill, o.m + .09, transoms[0] ?? o.spring, d, d + .13, frame); if (!F.far) F.bar(f, o.m - o.w + .1, o.sill, o.m + o.w - .1, o.sill + .1, d, d + .12, frame); return F;
}
// a flat pier of rough stone with a cap and a foot
export function pilaster(F, f, a, b, z0, z1, d, out = .13) {
  F.block(f, a, z0, b, z1, d, d + out, pale, { back: false, top: false, under: false }); if (F.far) return; F.block(f, a - .09, z1 - .28, b + .09, z1 - .12, d, d + out + .13, dull, { back: false }).block(f, a - .05, z1 - .12, b + .05, z1, d, d + out + .08, dull, { back: false }).block(f, a - .04, z0, b + .04, z0 + .3, d, d + out + .05, dull, { back: false, under: false });
  F.fine(() => { for (let z = z0 + .72, k = 0; z < z1 - .4; z += .42, k++) { F.rect(f, a, z - .01, b, z + .01, d + out + .003, joint); const e = d + out + .02 + .05 * rnd(a * 9, k); F.block(f, a + .04, z + .05, b - .04, z + .36, d + out, e, tone(rnd(b * 7, k)), { back: false }); } });
}
export const SKYLIT = SKY; export { rib };
