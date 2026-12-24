// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the parts of St. Paul's Anglican Church and its hall at Jervis and Pendrell Street share: the plan, surfaces, walls of painted
// shingles, pointed windows with their glass, sloping roofs. Used by jervis-church.js, jervis-hall.js and jervis-yard.js.
// Source of the shapes and measurements: docs/CHURCHES.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { arc, fill, mould, plan, wall } from '../../../src/world/gothic.js';

// u runs from the lane behind the church towards Jervis Street, v from Pendrell Street towards the lane beside the hall. Heights are metres above 41 m, the sidewalk at the corner lies at 0.5
export const TURN = 135.23 * Math.PI / 180, BASE = 41, P = plan(-929.4, -155.76, TURN), pt = (u, v, z) => z === undefined ? P.pt(u, v) : P.pt(u, v, z + BASE);
// Walls by the way they face. Seen from outside the first number always grows to the right: v on Jervis Street, u on Pendrell Street, -u on the lane, -v at the back.
export const jervis = (u) => (x, z, d = 0) => pt(u + d, x, z), pendrell = (v) => (x, z, d = 0) => pt(x, v - d, z), lane = (v) => (x, z, d = 0) => pt(-x, v + d, z), back = (u) => (x, z, d = 0) => pt(u - d, -x, z);
export const NO = { back: false };

const C = { shakes: FINISH.shakes, rough: FINISH.rough };
export const red = { c: '#824a44', r: .82, finish: C.shakes }, redTrim = { c: '#7a403a', r: .75 }, doorRed = { c: '#80322b', r: .5 }, cream = { c: '#d9cfb6', r: .7 }, sashes = { c: '#cfc6b0', r: .65 }, gutter = { c: '#bfb396', r: .6 }, pipe = { c: '#3a2422', r: .5 };
export const footing = { c: '#8b8a84', r: .95, finish: C.rough }, step = { c: '#a19d92', r: .92, finish: FINISH.concrete }, iron = { c: '#17181a', r: .45, m: .2 }, lead = { c: '#23262a', r: .5 }, dim = { c: '#2a3034', r: .3 };
// Roofs of wooden shingles. The finish needs to know which way the rows run where a roof is shallow
export const tiles = (c, along) => ({ c, r: .95, finish: C.shakes, run: ((along === 'u' ? TURN : TURN + Math.PI / 2) % Math.PI + Math.PI) % Math.PI });
export const GLOW = ['#5a2a33', '#2f3d5c', '#665230', '#314a3e', '#485661', '#5e3226'].map((c) => ({ c, r: .16, m: .1, glow: .55 })), QUARRY = ['#5b6156', '#666a5a', '#525c58', '#6c6a54'].map((c) => ({ c, r: .15, m: .1, glow: .16 }));
export const CLEAR = { c: '#59656c', r: .14, m: .2, glow: .1 };

// a solid with six sides from a corner and three edges, all in u, v, z
export function beam(F, o, X, Y, Z, st) {
  const at = (a, b, c) => pt(...[0, 1, 2].map((k) => o[k] + X[k] * a + Y[k] * b + Z[k] * c)), det = X[0] * (Y[1] * Z[2] - Y[2] * Z[1]) - X[1] * (Y[0] * Z[2] - Y[2] * Z[0]) + X[2] * (Y[0] * Z[1] - Y[1] * Z[0]);
  const q = (...p) => { p = p.map((k) => at(...k)); F.quad(...(det > 0 ? p : p.reverse()), st); };
  q([0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]); q([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); q([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]); q([0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]); q([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]); q([1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]); return F;
}
// One slope of a roof: corners [u, v], its height as a function of u and v, and the same again a little lower as the underside
export function slope(F, list, h, st, { thick = .13, under = cream } = {}) { F.flat(list.map(([u, v]) => pt(u, v, h(u, v))), st); if (under) F.flat(list.map(([u, v]) => pt(u, v, h(u, v) - thick)), under, false); return F; }
// The board that hides the ends of the rafters along a sloping edge, from a up to b, standing out by `out` = [du, dv]: broad board, a fillet on it and the edge of the shingles
export function barge(F, a, b, out, { deep = .33, st = cream, edge = null } = {}) {
  const d = [0, 1, 2].map((k) => b[k] - a[k]), o = [out[0] * .055, out[1] * .055, 0], w = [out[0] * .11, out[1] * .11, 0], low = (p, z) => [p[0], p[1], p[2] - z]; beam(F, low(a, deep), d, o, [0, 0, deep - .06], st); if (F.far) return F;
  beam(F, low(a, .14), d, w, [0, 0, .1], st); return beam(F, low(a, .045), d, [out[0] * .14, out[1] * .14, 0], [0, 0, .05], edge || st);
}

// A wall of painted shingles over a foot of stone. It spreads a little above the board that sheds the water. `out`: how many of its two ends are outer corners
export const SKIRT = 2.42;
export function siding(F, f, u0, u1, top, holes, { out = [1, 1], low = -.6, skirt = SKIRT, st = red } = {}) {
  wall(F, f, u0, u1, skirt + .36, top, holes, st); const e = (d) => [u0 - (out[0] ? d : 0), u1 + (out[1] ? d : 0)], [a, b] = e(.12), [a1, b1] = e(.05), [a2, b2] = e(.09), [a3, b3] = e(.045);
  F.quad(f(a, skirt, .12), f(b, skirt, .12), f(b1, skirt + .17, .05), f(a1, skirt + .17, .05), st).quad(f(a1, skirt + .17, .05), f(b1, skirt + .17, .05), f(u1, skirt + .36, 0), f(u0, skirt + .36, 0), st).quad(f(a, skirt, 0), f(b, skirt, 0), f(b, skirt, .12), f(a, skirt, .12), redTrim);
  F.rect(f, a2, skirt - .15, b2, skirt, .09, cream).quad(f(a2, skirt - .15, 0), f(b2, skirt - .15, 0), f(b2, skirt - .15, .09), f(a2, skirt - .15, .09), cream); return F.rect(f, a3, low, b3, skirt - .15, .045, footing);
}

// what fills a window: small diamonds in lead, our own pattern of coloured pieces, or plain glass
function panes(F, f, o, d, kind, id) {
  const base = kind === 's' ? GLOW[4] : kind === 'q' ? QUARRY[id & 3] : CLEAR; if (F.far) return fill(F, f, o, d, base); fill(F, f, o, d, kind === 's' ? lead : base); const { m, w, sill, spring, h } = o, top = spring + h, inside = (x, z) => { if (z <= spring) return Math.abs(x - m) < w; const c = o.R - w; return Math.hypot(Math.abs(x - m) + c, z - spring) < o.R; };
  if (kind === 'q') F.fine(() => { const g = .115, k = 1.45, cells = Math.ceil((2 * w + (top - sill) / k) / g); for (let i = -cells; i < cells; i++) for (const s of [1, -1]) { const p = []; for (let j = 0; j <= 24; j++) { const z = sill + (top - sill) * j / 24, x = m + i * g * 1.5 + s * (z - sill) / k; if (inside(x, z)) p.push([x, z]); } if (p.length < 2) continue; const [a, b] = [p[0], p.at(-1)], t = .0065; F.quad(f(a[0] - t, a[1], d + .008), f(a[0] + t, a[1], d + .008), f(b[0] + t, b[1], d + .008), f(b[0] - t, b[1], d + .008), lead); } });
  if (kind === 's') F.fine(() => {      // pieces of many shapes, as a glazier cuts them, in two halves that mirror each other, with a panel of small squares at the foot and a border at the sides. The figure in the middle is only hinted at by its colours
    const bar = .035, edge = .1, t = .008, foot = Math.min(.55, (top - sill) * .17), piece = (p, c) => { for (let i = 1; i < p.length - 1; i++) F.tri(f(...p[0], d + .006), f(...p[i], d + .006), f(...p[i + 1], d + .006), GLOW[c]); }, box = (x0, z0, x1, z1, c) => piece([[x0 + t, z0 + t], [x1 - t, z0 + t], [x1 - t, z1 - t], [x0 + t, z1 - t]], c), w1 = w - edge;
    for (const s of [-1, 1]) { const at = (x0, z0, x1, z1, c) => box(...(s > 0 ? [m + x0, z0, m + x1, z1] : [m - x1, z0, m - x0, z1]), c);
      for (let z = sill, i = 0; z < spring + h * .45; z += .11, i++) at(w1, z, w, z + .11, [0, 2, 3][i % 3]); const n = Math.max(3, Math.round((w1 - bar) / .1)), g = (w1 - bar) / n, k = Math.max(3, Math.round(foot / g)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const r = Math.hypot(i - (n - 1) / 2, j - (k - 1) / 2); at(bar + i * g, sill + j * foot / k, bar + i * g + g, sill + (j + 1) * foot / k, r < 1.2 ? 2 : (i + j) % 2 ? 1 : 3); } }
    const dx = Math.max(.15, w * .23), dz = dx * 1.45, seeds = []; for (let j = 0, z = sill + foot; z < top + dz; j++, z += dz) for (let i = 0; i <= Math.ceil(w1 / dx); i++) seeds.push([(i + (j % 2 ? .5 : .1) + (rnd(id, i, j) - .5) * .7) * dx + bar, z + rnd(id, j, i, 3) * dz * .75]);
    for (const a of seeds) { if (a[0] > w || !inside(m + Math.max(0, a[0] - dx * .6), a[1] - dz * .4)) continue; let p = [[bar, a[1] - 1], [w1, a[1] - 1], [w1, a[1] + 1], [bar, a[1] + 1]].map(([x, z]) => [x, Math.max(sill + foot, z)]);
      for (const b of seeds) { const X = b[0] - a[0], Z = b[1] - a[1], l = Math.hypot(X, Z); if (l < .01 || l > .9) continue; const k = (q) => ((q[0] - a[0]) * X + (q[1] - a[1]) * Z) / l - l / 2 + t, o = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length], e = k(q), g = k(r); if (e <= 0) o.push(q); if (e * g < 0) { const y = e / (e - g); o.push([q[0] + (r[0] - q[0]) * y, q[1] + (r[1] - q[1]) * y]); } }); p = o; }
      if (p.length < 3) continue; const y = (a[1] - sill) / (top - sill), x = a[0] / w, q = rnd(id, Math.round(a[0] * 90), Math.round(a[1] * 90)), head = Math.hypot(x * w, a[1] - (sill + (top - sill) * .70)), c = head < .17 ? 2 : head < .36 ? 5 : y < .66 && x < .42 ? (q < .72 ? 0 : 5) : y < .3 ? (q < .7 ? 3 : 2) : q < .66 ? 1 : q < .88 ? 4 : 2; for (const s of [1, -1]) { const r = p.map(([u, z]) => [m + s * u, z]); piece(s > 0 ? r : r.reverse(), c); } }
  }); return F;
}
// A pointed window: a broad cream frame, a sill, a sash, its glass, and over it two bands of red boards bent along the arch. Gives back what wall() has to leave open
export function lancet(F, f, o, kind = 'q', { t = .13, hood = .42, id = 0, sill = true, deep = .13 } = {}) {
  const { m, w } = o; if (F.far) { mould(F, f, o, [[t, .02], [0, .02]], cream); panes(F, f, o, .015, kind, id); return [o, 0]; }
  mould(F, f, o, [[t, 0], [t, .05], [t - .035, .065], [.03, .065], [0, .03], [0, -deep], [-.055, -deep], [-.055, -deep - .04]], cream); panes(F, f, o, -deep - .03, kind, id);
  if (sill) F.block(f, m - w - t - .05, o.sill - .13, m + w + t + .05, o.sill, -deep - .04, .11, cream, NO);
  if (hood) { const e = o.spring - .06, a = t + hood, b = t + .2; mould(F, f, o, [[a, 0], [a, .06], [b + .02, .06], [b + .02, .035], [t, .035]], redTrim, { foot: e }); for (const s of [1, -1]) { const x = (k) => m + s * (w + k), q = [f(x(t), e, 0), f(x(a), e, 0), f(x(a), e, .06), f(x(t), e, .06)]; F.quad(...(s > 0 ? q : q.reverse()), redTrim); } }
  return [o, .01];
}
export const make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });
export { arc };
