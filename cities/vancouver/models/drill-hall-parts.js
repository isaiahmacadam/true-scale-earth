// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What all parts of the drill hall on Beatty Street share: its surfaces, windows with green frames and bars, belts and foot of rough stone,
// and the rough parapet with battlements. Used by drill-hall-front.js, drill-hall-ends.js and drill-hall-yard.js.
// Source of the shapes and measurements: docs/OLD-BUILDINGS.md names the scan and every photo.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, pick, rnd } from '../../../src/world/front.js';
import { fill, flat, mould, plan, segment, wall } from '../../../src/world/gothic.js';

// u runs along Beatty Street towards Dunsmuir Street, from the middle of the building; v towards Beatty Street
export const TURN = 45.2 * Math.PI / 180, { pt, rect } = plan(749.44, -579.96, TURN);
// Walls by the way they face. Seen from outside the first number always grows to the right: it is -u on the street side and -v on the park side.
export const street = (v) => (x, z, d = 0) => pt(-x, v + d, z), rear = (v) => (x, z, d = 0) => pt(x, v - d, z), dunsmuir = (u) => (x, z, d = 0) => pt(u + d, x, z), park = (u) => (x, z, d = 0) => pt(u - d, -x, z);
// a round tower: the first number is the way round it, 0 at the point nearest to the street
export const round = (u, v, r) => { const f = (x, z, d = 0) => { const a = x / r; return pt(u - (r + d) * Math.sin(a), v + (r + d) * Math.cos(a), z); }; f.step = r * Math.PI / 18; return f; };

export const paint = { c: '#d6d2c7', r: .9 }, stone = { c: '#cbc5b4', r: .95 }, rough = { c: '#dcd6c6', r: .95, finish: FINISH.stone }, mossy = { c: '#c6bfa8', r: .95, finish: FINISH.stone }, smooth = { c: '#cfcaba', r: .9 }, shade = { c: '#8a8475', r: 1 };
export const green = { c: '#125c45', r: .55 }, door = { c: '#0e4f30', r: .6 }, leafed = { c: '#12603f', r: .6 }, iron = { c: '#1b1c1d', r: .6, m: .2 }, black = { c: '#17181a', r: .6 }, roof = { c: '#7d8375', r: .95, finish: FINISH.shingles }, tar = { c: '#8f8f8a', r: 1 };
export const NO = { back: false };
const GLASS = ['#2a363c', '#334248', '#212c32', '#3d4c50'].map((c) => ({ c, r: .11, m: .12 })), CLOTH = [{ c: '#8f8c80', r: .3 }, { c: '#7b796e', r: .3 }], LAMP = [{ c: '#6f6a58', r: .1, glow: .19 }, { c: '#a59879', r: .16, glow: .13 }], HALL_LIGHT = [{ c: '#8d774f', r: .1, glow: .2 }, { c: '#7c6a48', r: .1, glow: .17 }];
export const pane = (...k) => { const q = rnd(...k, 23); return q < .16 ? pick(LAMP, .5, ...k) : q < .34 ? pick(CLOTH, .5, ...k) : pick(GLASS, .25, ...k); };
export const lit = (...k) => HALL_LIGHT[rnd(...k, 31) < .5 ? 0 : 1];      // the panes of the great hall: dark by day, a dim warm room behind them after dark
const ends = (f, u0, u1) => { const n = f.step ? Math.max(1, Math.ceil((u1 - u0) / f.step - .01)) : 1; return Array.from({ length: n + 1 }, (_, i) => u0 + (u1 - u0) * i / n); };
export const spans = (F, f, u0, u1) => { const p = ends(F.far && f.step ? Object.assign((...q) => f(...q), { step: f.step * 2 }) : f, u0, u1); return p.slice(1).map((b, i) => [p[i], b]); };

// Openings: { m: middle, w: width, lo, hi, k: kind }. Kinds: '' two sashes, 'x' with an upright bar in each sash, 'b' iron bars in front, 'd' a closed green door. `low`: how far the head is arched
export const holeOf = (o, t = 0) => o.low ? segment(o.m, o.w / 2 + t, o.lo, o.hi - o.low, o.low, 3) : flat(o.m, o.w / 2 + t, o.lo, o.hi);
export function win(F, f, o, st = paint, d = 0) {
  const { m, w, lo, hi, k = '', deep = .27 } = o, a = m - w / 2, b = m + w / 2, e = d - deep, h = holeOf(o), id = [Math.round(m * 8), Math.round(lo * 4), Math.round(w * 9)], mid = (lo + hi) / 2;
  if (F.far) { fill(F, f, h, d + .03, k === 'd' ? leafed : GLASS[id[0] & 3]); return; }
  mould(F, f, h, [[0, d], [0, e]], st); F.quad(f(a, lo, d), f(b, lo, d), f(b, lo, e), f(a, lo, e), smooth); if (k === 'd') { fill(F, f, h, e, door); F.bar(f, a, lo + .02, a + .07, hi - (o.low || 0), e, e + .05, leafed).bar(f, b - .07, lo + .02, b, hi - (o.low || 0), e, e + .05, leafed); return; }
  fill(F, f, h, e, green); const g = .075, lit = pane(...id); F.rect(f, a + g, lo + g + .02, b - g, mid - .025, e + .02, lit); F.rect(f, a + g, mid + .03, b - g, hi - g - (o.low || 0), e + .035, rnd(...id) < .5 ? lit : pane(...id, 1)); if (o.low) fill(F, f, { ...holeOf({ ...o, w: w - 2 * g, hi: hi - g }), spring: hi - g - (o.low || 0) }, e + .035, lit, { from: hi });
  F.bar(f, a, mid - .03, b, mid + .035, e, e + .07, green); if (k === 'x') F.fine(() => F.rect(f, m - .018, lo + g, m + .018, hi - g, e + .05, green));
  if (k === 'b') F.fine(() => { const n = Math.max(4, Math.round(w / .135)); for (let i = 0; i <= n; i++) { const x = a + .035 + (w - .07) * i / n; F.bar(f, x - .013, lo - .04, x + .013, hi - .04 - (o.low || 0) * (Math.abs(2 * (x - m) / w) ** 2), d - .06, d - .034, green); } for (const z of [lo + .1, mid]) F.block(f, a - .03, z - .02, b + .03, z + .02, d - .055, d - .02, green, NO); });
}
// a wall with its windows; a round one follows its curve
export function face(F, f, u0, u1, z0, top, list, { d = 0, st = paint, more = [] } = {}) { const p = spans(F, f, u0, u1), line = Array.isArray(top) ? top : [[u0, top], ...p.slice(1).map(([u]) => [u, top]), [u1, top]]; wall(F, f, u0, u1, z0, line, F.far ? more.map((o) => [o, 0]) : [...list.map((o) => [holeOf(o), 0]), ...more.map((o) => [o, 0])], st, d); for (const o of list) win(F, f, o, st, d); return F; }
// a moulding along a wall: points [out, height] from the bottom up
export function band(F, f, u0, u1, profile, st, d = 0) { const p = F.far ? [profile[0], [Math.max(...profile.map((q) => q[0])), (profile[0][1] + profile.at(-1)[1]) / 2], profile.at(-1)] : profile; for (const [a, b] of spans(F, f, u0, u1)) for (let i = 0; i < p.length - 1; i++) F.quad(f(a, p[i][1], d + p[i][0]), f(b, p[i][1], d + p[i][0]), f(b, p[i + 1][1], d + p[i + 1][0]), f(a, p[i + 1][1], d + p[i + 1][0]), st); return F; }
export const belt = (F, f, u0, u1, z0, z1, { out = .09, seed = 0, d = 0 } = {}) => { band(F, f, u0, u1, [[0, z0], [out * .5, z0 + .02], [out * .5, z1 - .02], [0, z1]], rough, d); return blocks(F, f, u0, u1, z0 + .02, z1 - .02, d + out * .5, z1 - z0, 1.05, out, seed); };
// The foot of the walls: a belt at the height of the window sills over rough blocks that go into the ground
export function foot(F, f, u0, u1, low, { top = 20.46, seed = 0, d = 0 } = {}) {
  const z = top - .3, out = d + .1, row = (z - low) / Math.max(1, Math.round((z - low) / .46)); for (const [a, b] of spans(F, f, u0, u1)) F.quad(f(a, low, out), f(b, low, out), f(b, z, out), f(a, z, out), rough);
  band(F, f, u0, u1, [[.1, z], [.07, top - .04], [0, top]], smooth, d); blocks(F, f, u0, u1, low, z, out, row, 1.05, .14, seed); return blocks(F, f, u0, u1, z + .01, top - .05, d + .075, .24, 1.3, .06, seed + 3);
}
// Rows of hand-broken stone under many coats of paint: every block is a small landscape of facets, and all meet in shallow joints that lie on one plane.
// `row` and `long` are the size of the blocks, `out` how far the stone stands out
export function blocks(F, f, u0, u1, z0, z1, d, row, long, out, seed = 0, st = rough) {
  const rows = Math.max(1, Math.round((z1 - z0) / row)), h = (z1 - z0) / rows, m = Math.max(2, Math.round(h / .14)); if (u1 - u0 < .06) return F;
  return F.fine(() => { for (let k = 0; k < rows; k++) { const n = Math.max(1, Math.round((u1 - u0) / long)), cut = Array.from({ length: n + 1 }, (_, i) => i === 0 ? u0 : i === n ? u1 : u0 + (u1 - u0) * (i + (rnd(seed, k, i) - .5) * .55 + (k % 2 ? .2 : -.1)) / n); for (let i = 0; i < n; i++) {
    const [a, b] = [cut[i], cut[i + 1]], w = Math.max(2, Math.round((b - a) / .22)), bulge = .45 + .55 * rnd(seed, k, i, 5), at = (x, y) => { const edge = x === 0 || x === w || y === 0 || y === m, r = (q) => rnd(seed + q, k * 9 + y, i, x) - .5; return f(a + (b - a) * (x + (edge ? 0 : r(1) * .7)) / w, z0 + h * (k + (y + (edge ? 0 : r(2) * .6)) / m), d + (edge ? .008 : out * bulge * (.7 + r(3) * .4))); };
    for (let x = 0; x < w; x++) for (let y = 0; y < m; y++) { const q = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]; if ((x + y + i) % 2) F.tri(q[0], q[1], q[2], st).tri(q[0], q[2], q[3], st); else F.tri(q[0], q[1], q[3], st).tri(q[1], q[2], q[3], st); }
  } } });
}

// A parapet of rough stone with battlements: a line of smooth stone at its foot, two rows of blocks, then teeth with smooth sloping caps.
// z: its foot, high: from there to the notches, tooth: the height of a tooth, first: where the first tooth begins, back: thickness. The inner side goes down to `roofAt`
export function battlement(F, f, u0, u1, z, { high = .98, tooth = .52, wide = .76, gap = .44, first = 0, back = .42, roofAt = z, seed = 0, d = 0, last = true } = {}) {
  const top = z + high, o = d + .07, i = d - back, run = spans(F, f, u0, u1); band(F, f, u0, u1, [[0, z], [.1, z + .06], [.1, z + .14], [.07, z + .18]], smooth, d);
  for (const [a, b] of run) { F.quad(f(a, z + .18, o), f(b, z + .18, o), f(b, top - .1, o), f(a, top - .1, o), mossy).quad(f(a, top - .1, o + .05), f(b, top - .1, o + .05), f(b, top, i), f(a, top, i), smooth).quad(f(b, roofAt, i), f(a, roofAt, i), f(a, top, i), f(b, top, i), stone); if (!F.far) F.quad(f(a, top - .19, o + .05), f(b, top - .19, o + .05), f(b, top - .1, o + .05), f(a, top - .1, o + .05), smooth).quad(f(a, top - .19, o), f(b, top - .19, o), f(b, top - .19, o + .05), f(a, top - .19, o + .05), smooth); }
  blocks(F, f, u0, u1, z + .2, top - .2, o, (high - .4) / 2, .8, .11, seed, mossy);
  for (let u = u0 + first, k = 0; u < u1 - .2; u += wide + gap, k++) { const b = Math.min(u1, u + wide), cap = top + tooth - .2; if (b - u < .25 || (!last && b === u1)) break;
    F.block(f, u, top - .12, b, cap, i, o, F.far ? stone : mossy, { top: false, under: false, back: true }); F.block(f, u - .02, cap, b + .02, cap + .1, i - .03, o + .07, smooth, { top: false, back: true }).quad(f(u - .02, cap + .1, o + .07), f(b + .02, cap + .1, o + .07), f(b + .02, cap + .2, o - .16), f(u - .02, cap + .2, o - .16), smooth).quad(f(u - .02, cap + .2, o - .16), f(b + .02, cap + .2, o - .16), f(b + .02, cap + .16, i - .03), f(u - .02, cap + .16, i - .03), smooth).quad(f(b + .02, cap + .1, i - .03), f(u - .02, cap + .1, i - .03), f(u - .02, cap + .16, i - .03), f(b + .02, cap + .16, i - .03), smooth);
    for (const [x, s] of [[u - .02, 1], [b + .02, -1]]) { const p = [f(x, cap + .1, i - .03), f(x, cap + .1, o + .07), f(x, cap + .2, o - .16), f(x, cap + .16, i - .03)]; F.quad(...(s > 0 ? p : p.reverse()), smooth); } blocks(F, f, u + .01, b - .01, top - .1, cap - .01, o, tooth, 1.2, .11, seed + k + 40, mossy); }
  return F;
}
export const make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });
