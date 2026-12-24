// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the parts of Coastal Church on West Georgia Street share: the plan, surfaces, round-arched windows with lead and pale glass, brick arches, copings, lamps.
// Source: photos and the laser scan of 2016, see docs/CHURCHES.md.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { Front, rnd } from '../../../../src/world/front.js';
import { arc, fill, mould, plan, rib } from '../../../../src/world/gothic.js';

// u runs from Alberni Street towards Georgia Street, v along both streets towards the north-west. Heights are metres above 30 m: the sidewalk of Georgia Street lies at 0.5, that of Alberni Street at 2.5
export const TURN = 45.3 * Math.PI / 180, BASE = 30, P = plan(-279.536, 199.907, TURN), pt = (u, v, z) => z === undefined ? P.pt(u, v) : P.pt(u, v, z + BASE);
// Walls by the way they face, numbers grow to the right for whoever stands in front of them
export const georgia = (u) => (x, z, d = 0) => pt(u + d, x, z), alberni = (u) => (x, z, d = 0) => pt(u - d, -x, z), north = (v) => (x, z, d = 0) => pt(-x, v + d, z), south = (v) => (x, z, d = 0) => pt(x, v - d, z);
export const turned = (f, d0) => (x, z, d = 0) => f(-x, z, d0 - d);      // the inner side of a wall whose front is f, seen from behind
export const NO = { back: false }, HALF = 9.85, FRONT = 16.2, REAR = -15.25;

export const brick = { c: '#6b5b50', r: .86, finish: FINISH.clinker }, ring = { c: '#5c4b43', r: .86 }, joint = { c: '#968d80', r: .95 }, stone = { c: '#b9b9b4', r: .82, finish: FINISH.ashlar }, coping = { c: '#a9adad', r: .7 }, cream = { c: '#efe3bd', r: .55 }, creamDark = { c: '#d6c99f', r: .6 };
export const plinth = { c: '#a3a5a6', r: .85, finish: FINISH.concrete }, lead = { c: '#3b3a33', r: .5 }, black = { c: '#17181a', r: .45, m: .2 }, bronze = { c: '#6b4a34', r: .45, m: .5 }, metal = { c: '#5d656b', r: .5, m: .25 }, bulb = { c: '#f6ecd0', r: .35, glow: 1.1 };
// Panes: textured amber glass upstairs, clear dark glass in the doors and over them
const AMBER = ['#7f6c44', '#897346', '#766a47', '#846a40'].map((c) => ({ c, r: .15, m: .12, glow: .32 })), DARK = ['#22282b', '#2a3033', '#1d2326'].map((c) => ({ c, r: .1, m: .15 })), LOBBY = [{ c: '#38332f', r: .1, glow: .3 }, { c: '#403933', r: .1, glow: .36 }];
export const amber = (...k) => AMBER[Math.floor(rnd(...k, 3) * 3.999)], pane = (lit, ...k) => rnd(...k, 4) < lit ? LOBBY[Math.floor(rnd(...k, 6) * 1.999)] : DARK[Math.floor(rnd(...k, 7) * 2.999)];
export const make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });

// a round or low arch as a line of points at `t` outside, `n` steps
const along = (o, t, n) => arc(o, t, n), wide = (o, z) => z <= o.spring ? o.w : Math.sqrt(Math.max(0, o.w ** 2 - (z - o.spring) ** 2));
// Lead: upright and level lines over a pane, cut off by the arch
function quarries(F, f, o, d, [w, h], from = o.sill) {
  F.fine(() => { const n = Math.round(2 * o.w / w), top = o.spring + o.h, m = Math.round((top - from) / h), t = .006; for (let i = 1; i < n; i++) { const x = o.w * (2 * i / n - 1), hi = o.spring + (o.h > .5 ? Math.sqrt(Math.max(0, o.w ** 2 - x * x)) : o.h * .8); F.rect(f, o.m + x - t, from, o.m + x + t, hi, d, lead); } for (let i = 1; i < m; i++) { const z = from + (top - from) * i / m, x = o.h > .5 ? wide(o, z) : o.w; F.rect(f, o.m - x, z - t, o.m + x, z + t, d, lead); } });
}
// A window with a round head: frame, an inner arch with three spokes, uprights below it, bars across at `cross`. Gives back what wall() leaves open
export function round(F, f, o, { ups = [], inner = 0, cross = [], id = 0, deep = .2, glass = amber(id, 1), bar = .075, grid = [.145, .19], spokes = true } = {}) {
  const e = -deep; if (F.far) { mould(F, f, o, [[0, 0], [-.07, .015]], cream); fill(F, f, o, .012, glass); return [o, 0]; }
  mould(F, f, o, [[0, 0], [0, -.05], [-.03, -.05], [-.075, -.09], [-.075, e]], cream); F.quad(f(o.m - o.w, o.sill, 0), f(o.m + o.w, o.sill, 0), f(o.m + o.w, o.sill, e), f(o.m - o.w, o.sill, e), stone); fill(F, f, o, e, glass); quarries(F, f, o, e + .006, grid);
  const put = (a, b, c, g, w = bar) => F.bar(f, o.m + a, b, o.m + c, g, e, e + .1, cream, w), W = o.w - .05; for (const x of ups) put(x - bar / 2, o.sill, x + bar / 2, o.spring); put(-W, o.spring - .06, W, o.spring + .05); for (const z of cross) put(-W, z - bar / 2, W, z + bar / 2); put(-W, o.sill, W, o.sill + .08);
  if (inner) { const q = { ...o, w: inner, h: inner, R: inner }; rib(F, f, along(q, 0, 6), bar, e, e + .1, cream); if (spokes) for (const a of [40, 90, 140]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); rib(F, f, [[o.m + c * inner, o.spring + s * inner], [o.m + c * W, o.spring + s * W]], bar, e, e + .09, cream); } }
  return [o, 0];
}
// The arch of upright bricks over an opening, `w` wide, with its stone in the middle [half at the foot, half at the head, foot, head] and bricks counted out close by
export function voussoirs(F, f, o, w, key = null, { out = .02 } = {}) {
  mould(F, f, o, F.far ? [[w, .012], [0, .012]] : [[w, 0], [w, out], [0, out], [0, 0]], ring, { foot: o.low ? null : o.spring });
  if (!F.far) { if (!o.low) for (const s of [-1, 1]) { const a = o.m + s * o.w, b = o.m + s * (o.w + w); F.quad(f(Math.min(a, b), o.spring, 0), f(Math.max(a, b), o.spring, 0), f(Math.max(a, b), o.spring, out), f(Math.min(a, b), o.spring, out), ring); }
    F.fine(() => { const n = Math.round((o.low ? 2 * o.w : Math.PI * o.w) / .095 / 2), a = arc(o, .01, n), b = arc(o, w - .005, n), c = arc(o, w / 2 - .005, n), e = arc(o, w / 2 + .005, n), t = .005; for (let i = 1; i < 2 * n; i++) { const [p, q] = [a[i], b[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / l * t, y = -(q[0] - p[0]) / l * t; F.quad(f(p[0] + x, p[1] + y, out + .004), f(q[0] + x, q[1] + y, out + .004), f(q[0] - x, q[1] - y, out + .004), f(p[0] - x, p[1] - y, out + .004), joint); } for (let i = 0; i < 2 * n; i++) F.quad(f(...c[i], out + .004), f(...c[i + 1], out + .004), f(...e[i + 1], out + .004), f(...e[i], out + .004), joint); }); }
  if (key) { const [a, b, lo, hi] = key; F.shape(f, [[o.m - a, lo], [o.m + a, lo], [o.m + b, hi], [o.m - b, hi]], -.05, F.far ? .02 : .07, stone); }
}
// a stone, or a row of them, lying in the brick
export const band = (F, f, a, z0, b, z1, d = .035, st = stone) => F.block(f, a, z0, b, z1, 0, d, st, NO);
// the cover of a parapet along a straight stretch, dropping to both sides: between depths d0 and d1, h high, closed at the ends
export function cap(F, f, a, b, z, d0, d1, h = .16, st = coping) { F.block(f, a, z, b, z + h, d0, d1, st, { back: true }); return F; }
// The lamp beside the doors: a torch of black iron with a flame of white glass, `z` the foot of the glass
export function torch(F, f, x, z) {
  F.block(f, x - .035, z - .34, x + .035, z - .22, 0, .2, black, NO).block(f, x - .055, z - .5, x + .055, z - .12, 0, .03, black, NO); const s = F.s, o = (h, k = 0) => f(x + k, z + h, .2);
  if (F.mute || F.far) return; s.rod(o(-.46), o(-.3), .03, black, 6); s.rod(o(-.3), o(-.02), .05, black, 8); s.rod(o(-.04), o(.02), .085, black, 8); s.rod(o(.02), o(.2), .075, bulb, 8); s.rod(o(.2), o(.3), .045, bulb, 7);
}
