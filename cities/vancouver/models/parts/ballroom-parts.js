// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the parts of the ballroom at 868 Granville Street share: the plan, surfaces, round-arched windows, arches of bricks in many colours, rounded shop openings.
// Source: open photos of 2006 to 2016 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { Front, rnd } from '../../../../src/world/front.js';
import { arc, fill, mould, rib } from '../../../../src/world/gothic.js';

// x runs along Granville Street from the middle of the front, to the right for whoever stands before it, d out towards the street, z in metres above 27 m.
// The sidewalk falls from 2.1 at the left end to 1.3 at the right one
export const BASE = 27, WEST = -22.9, EAST = 22.8, REAR = -36.3, R = [-.71005, -.70415], N = [-.70415, .71005], pt = (x, d) => [27.4232 + R[0] * x + N[0] * d, -433.5743 + R[1] * x + N[1] * d];
export const wallAt = (d0) => (x, z, d = 0) => [...pt(x, d0 + d), z + BASE], main = wallAt(-.1), ends = wallAt(0), back = (d0) => (x, z, d = 0) => [...pt(-x, d0 - d), z + BASE];      // back: the same wall seen from the lane, x to the other side
export const right = (x0) => (u, z, d = 0) => [...pt(x0 + d, -u), z + BASE], left = (x0) => (u, z, d = 0) => [...pt(x0 - d, u), z + BASE];      // walls that look along the street, u grows to the right of the one who faces them
export const level = (d0) => Object.assign((x, z, d = 0) => [...pt(x, d0 + d), z], { l: 46, a: Math.atan2(R[1], R[0]) });      // the front with heights above the sea, for rooms and doors
export const NO = { back: false }, BLOCKS = [-18.75, 18.75], both = (draw) => { draw(-1); draw(1); }, mirror = (p) => p.map(([x, z]) => [-x, z]);

export const brick = { c: '#8d7567', r: .9, finish: FINISH.tapestry }, white = { c: '#cfcec8', r: .62, finish: FINISH.ashlar }, shade = { c: '#b3b1a9', r: .7 }, moss = { c: '#77735a', r: .95 }, hole = { c: '#24211f', r: .95 }, wine = { c: '#5a2c2d', r: .5 }, pink = { c: '#9d6a66', r: .6 };
export const tile = { c: '#d3bba4', r: .4, finish: FINISH.tiles, run: 3.1 }, black = { c: '#1a1b1e', r: .3, finish: FINISH.tiles, run: 3.1 }, plaster = { c: '#ddd4c0', r: .9 }, iron = { c: '#1c1d1f', r: .5, m: .4 }, navy = { c: '#20233b', r: .3 }, cream = { c: '#d2bfa4', r: .5 }, gold = { c: '#c9a765', r: .4, m: .25 }, render = { c: '#9a9288', r: .95, finish: FINISH.painted }, tar = { c: '#5a5a58', r: .95 };
export const BRICKS = ['#463a38', '#6e4e43', '#8a6152', '#86705f', '#b39c86', '#977d6b'].map((c) => ({ c, r: .9 })), some = (...k) => BRICKS[Math.floor(rnd(...k) * 5.999)];
const DARK = ['#20262b', '#262d33', '#1c2126'].map((c) => ({ c, r: .08, m: .2 })), WARM = [{ c: '#3a2f26', r: .1, glow: .3 }, { c: '#43342a', r: .1, glow: .4 }];
export const pane = (lit, ...k) => rnd(...k, 4) < lit ? WARM[rnd(...k, 6) < .5 ? 0 : 1] : DARK[Math.floor(rnd(...k, 7) * 2.999)];
export const make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });

// a flat figure with a face on both sides, for what stands free over the roof
export function slab(F, f, p, d0, d1, st, behind = render) { F.shape(f, p, d0, d1, st); return F.shape((x, z, d) => f(-x, z, d0 - d), mirror(p), 0, .002, behind); }
// a line `w` wide on a wall from p to q
export const stroke = (F, f, p, q, w, d, st) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = -(q[1] - p[1]) / l * w / 2, y = (q[0] - p[0]) / l * w / 2; return F.quad(f(p[0] - x, p[1] - y, d), f(q[0] - x, q[1] - y, d), f(q[0] + x, q[1] + y, d), f(p[0] + x, p[1] + y, d), st); };
// a body that narrows downwards: half widths and depths at the top and at the foot
export function hopper(F, f, x, z0, z1, [a0, d0], [a1, d1], st) {
  F.quad(f(x - a0, z0, d0), f(x + a0, z0, d0), f(x + a1, z1, d1), f(x - a1, z1, d1), st).quad(f(x - a0, z0, 0), f(x - a0, z0, d0), f(x - a1, z1, d1), f(x - a1, z1, 0), st).quad(f(x + a0, z0, d0), f(x + a0, z0, 0), f(x + a1, z1, 0), f(x + a1, z1, d1), st); return F.quad(f(x - a0, z0, 0), f(x + a0, z0, 0), f(x + a0, z0, d0), f(x - a0, z0, d0), st);
}
// A round-headed window in a wall: frame, a level bar where the arch begins, a half circle with spokes in the head, thin bars below. Gives back what wall() leaves open
export function round(F, f, o, { fan = 0, ups = [], cross = [], id = 0, deep = .22, lit = .3 } = {}) {
  const e = -deep, glass = pane(lit, id, 3); if (F.far) { mould(F, f, o, [[0, 0], [-.09, .015]], wine); fill(F, f, o, .012, glass); return [o, 0]; }
  mould(F, f, o, [[0, 0], [0, -.06], [-.045, -.06], [-.045, -.12], [-.1, -.12], [-.1, e]], wine); F.quad(f(o.m - o.w, o.sill, 0), f(o.m + o.w, o.sill, 0), f(o.m + o.w, o.sill, e), f(o.m - o.w, o.sill, e), white); fill(F, f, o, e, glass);
  const W = o.w - .09, put = (a, b, c, g, st = wine, t = .05) => F.bar(f, o.m + a, b, o.m + c, g, e, e + t, st); put(-W, o.spring - .05, W, o.spring + .05, wine, .12); put(-W, o.sill, W, o.sill + .07, wine, .1);
  F.fine(() => { for (const x of ups) put(x - .012, o.sill, x + .012, o.spring); for (const z of cross) put(-W, z - .012, W, z + .012); if (!fan) return; rib(F, f, arc({ ...o, w: fan, h: fan, R: fan }, 0, 7), .028, e, e + .05, wine); for (const a of [45, 90, 135]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); rib(F, f, [[o.m, o.spring], [o.m + c * W, o.spring + s * W]], .028, e, e + .045, wine); } });
  return [o, 0];
}
// the arch over it, `w` wide: bricks on end, every one with a colour of its own when seen from close by
export function voussoirs(F, f, o, w, { dark = false, out = .012 } = {}) {
  const st = BRICKS[dark ? 0 : 1]; mould(F, f, o, [[w, out], [0, out]], st, { foot: null }); if (F.far) return;
  F.fine(() => { const n = Math.round(Math.PI * (o.w + w / 2) / .082 / 2), a = arc(o, .004, n), b = arc(o, w, n), m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < 2 * n; i++) { const k = dark ? BRICKS[Math.floor(rnd(o.m * 9, i) * 2.4)] : some(o.m * 9, i, 2), t = .09; F.quad(f(...m(b[i], b[i + 1], t), out + .012), f(...m(a[i], a[i + 1], t), out + .012), f(...m(a[i], a[i + 1], 1 - t), out + .012), f(...m(b[i], b[i + 1], 1 - t), out + .012), k); } });
}
// The line round a wide opening with rounded shoulders, from its left foot to its right one
export function shoulders(x0, x1, top, foot, r = .42, h = .62, n = 6) { const p = [[x0, foot]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([x0 + r * (1 - Math.cos(a)), top - h * (1 - Math.sin(a))]); } for (let i = n; i >= 0; i--) { const a = i / n * Math.PI / 2; p.push([x1 - r * (1 - Math.cos(a)), top - h * (1 - Math.sin(a))]); } p.push([x1, foot]); return p; }
