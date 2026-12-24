// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Labour Temple of 1912 at 411 Dunsmuir Street: its plan, surfaces and windows, shared by the other labour-*.js files.
// Source: measured in three openly licensed photos of 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: what stands behind the panes, which blinds are down.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { rnd } from '../../../../src/world/front.js';
import { arc, flat, ogive, rib, wall } from '../../../../src/world/gothic.js';
import { reveal } from './hotels-parts.js';

// x runs along Dunsmuir Street from the lane to Homer Street, n into the block, z metres above the sea
export const W = 36.6, D = 22.86, END = 30.68, R = .7, A = 45.4 * Math.PI / 180, C = [544, -281.1], cos = Math.cos(A), sin = Math.sin(A);
export const pt = (x, n) => { const u = n - 15.25, v = 17.88 - x; return [C[0] + u * cos - v * sin, C[1] + u * sin + v * cos]; };
// walls: along the wall from left to right as one stands in front of it, height, metres out of it
export const dunsmuir = Object.assign((u, z, d = 0) => [...pt(u, -d), z], { l: W, a: A - Math.PI / 2 }), homer = Object.assign((u, z, d = 0) => [...pt(W + d, u), z], { l: END, a: A }), alley = Object.assign((u, z, d = 0) => [...pt(-d, -u), z], { l: END, a: A + Math.PI }), rear = (n) => (u, z, d = 0) => [...pt(-u, n + d), z], inward = (n) => (u, z, d = 0) => [...pt(u, n - d), z];

export const brick = { c: '#a68a6e', r: .92, finish: FINISH.brick }, ring = { c: '#9c8066', r: .92 }, joint = { c: '#6f5b4a', r: .95 }, stone = { c: '#a39c89', r: .9 }, sill = { c: '#bdbab2', r: .85 }, grey = { c: '#8b8d90', r: .65 }, seam = { c: '#5f6265', r: .8 }, ledge = { c: '#77736f', r: .7 }, frame = { c: '#4b4543', r: .55 }, marble = { c: '#b7b6b2', r: .55 }, smooth = { c: '#bcbbb6', r: .55 }, groove = { c: '#7e7d79', r: .8 }, plinth = { c: '#4f5254', r: .75 }, tan = { c: '#c2ab88', r: .7 }, tar = { c: '#5d5c59', r: .97 }, pale = { c: '#8b8982', r: .95 }, black = { c: '#17181a', r: .9 }, dark = { c: '#2a2725', r: .5 }, metal = { c: '#8f9496', r: .5, m: .3 }, iron = { c: '#212326', r: .5, m: .4 }, white = { c: '#d6d7d5', r: .6 };
const PANES = ['#1b2425', '#222d2d', '#192021', '#2a3535'].map((c) => ({ c, r: .08, m: .3 })), LIT = [{ c: '#3b3d38', r: .1, glow: .34 }, { c: '#45443a', r: .1, glow: .4 }], SHADE = ['#5d6a69', '#697574', '#4d5a5a'].map((c) => ({ c, r: .2, m: .1 })), BRACE = { c: '#3f4745', r: .3 }, SKY = ['#7d8088', '#6d7078', '#8a8790'].map((c) => ({ c, r: .18, m: .62 }));
export const pane = (lit, ...k) => rnd(...k, 4) < lit ? LIT[rnd(...k, 6) < .5 ? 0 : 1] : PANES[Math.floor(rnd(...k, 7) * 3.999)];

// One round corner of the brick house or of its marble base: `at` 0 at the lane, 1 at Homer Street; from the first wall to the second
const N = 5, turn = (at, out, far) => Array.from({ length: (far ? 1 : N) + 1 }, (_, i, l = 0) => { const a = i / (far ? 1 : N) * Math.PI / 2, r = R + out, c = at ? W - R : R; return at ? pt(c + Math.sin(a) * r, R - Math.cos(a) * r) : pt(c - Math.cos(a) * r, R - Math.sin(a) * r); });
export function corner(F, at, z0, z1, out, st) { const p = turn(at, out, F.far); for (let i = 1; i < p.length; i++) F.quad([...p[i - 1], z0], [...p[i], z0], [...p[i], z1], [...p[i - 1], z1], st); return F; }
// Where the brick steps back a little: [from, to, how far out] along each street
export const STEPS = { dunsmuir: [[R, 5.17, 0], [5.17, 12.13, -.1], [12.13, 24.47, 0], [24.47, 31.52, -.1], [31.52, W - R, 0]], homer: [[R, 4.7, 0], [4.7, 18.5, -.1], [18.5, D, 0]], alley: [[-D, -4.63, -.1], [-4.63, -R, 0]] };
// The outline that mouldings follow, from the back of the lane side round both corners to the back of Homer Street. steps: with the small steps of the brick
export function outline(F, { steps = true, from = D, to = D } = {}) {
  const p = [pt(0, from)]; if (steps && !F.far) p.splice(0, 1, pt(.1, from), pt(.1, 4.63), pt(0, 4.63)); p.push(...turn(0, 0, F.far)); if (steps && !F.far) for (const [x, a, b] of [[5.17, 0, .1], [12.13, .1, 0], [24.47, 0, .1], [31.52, .1, 0]]) p.push(pt(x, a), pt(x, b));
  p.push(...turn(1, 0, F.far)); if (steps && !F.far) for (const [n, a, b] of [[4.7, 0, .1], [18.5, .1, 0]]) p.push(pt(W - a, n), pt(W - b, n)); p.push(pt(W, to)); return p;
}

// The three windows of one bay above each other: [sill, head, transom] of the two level ones, and the round one of the top floor
export const FLOORS = [[35.33, 37.67, 36.91], [39.0, 41.39, 40.62]], TOP = { sill: 42.76, spring: 44.69, h: 1.13 };
export const arched = (m, w) => ogive(m, w, TOP.sill, TOP.spring, TOP.h, 7), level = (m, w, [a, b]) => flat(m, w, a, b);
const DEEP = .17, T = .075;
function sashes(F, f, m, w, z0, z1, d, meet) {      // two narrow sliding sashes beside one broad pane
  const q = w * .575, e = d + .07; for (const x of [-q, q]) F.bar(f, m + x - .05, z0, m + x + .05, z1, d, e + .015, frame); if (F.far) return; F.bar(f, m - w + T, meet - .025, m - q - .05, meet + .025, d, e, frame).bar(f, m + q + .05, meet - .025, m + w - T, meet + .025, d, e, frame);
  F.fine(() => { for (const [a, b, c, g] of [[-q + .05, z0, -q + .1, z1], [q - .1, z0, q - .05, z1], [-q + .1, z0, q - .1, z0 + .06], [-q + .1, z1 - .05, q - .1, z1]]) F.bar(f, m + a, b, m + c, g, d, e - .02, frame); });
}
// what one sees behind the panes: rooms, blinds half way down, and in some bays the steel braces put in against earthquakes
function behind(F, f, m, w, z0, z1, d, brace, ...k) {
  const g = pane(.34, ...k), t = rnd(...k, 11), h = t < .45 ? z1 : z1 - (z1 - z0) * (.12 + .5 * rnd(...k, 5)); F.rect(f, m - w, z0, m + w, h, d, g); if (h < z1) F.rect(f, m - w, h, m + w, z1, d, SHADE[Math.floor(rnd(...k, 9) * 2.999)]);
  if (brace && !F.far) for (const e of brace) { const a = [m - e * w * .95, z0], b = [m + e * w * (brace.length > 1 ? .95 : .1), z1 - .05], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * .1, y = (b[0] - a[0]) / l * .1, o = d + .006, v = [f(a[0] - x, a[1] - y, o), f(b[0] - x, b[1] - y, o), f(b[0] + x, b[1] + y, o), f(a[0] + x, a[1] + y, o)]; F.quad(...v, BRACE); }
}
const BRACES = [null, null, null, null, null, null, [1, -1], null];
// one storey's window with its stone lintel and sill; `foot` null leaves the sill out, where a moulding already runs
export function window(F, f, m, w, [z0, z1, mid], d0, foot, ...k) {
  const d = d0 - DEEP, v = BRACES[Math.floor(rnd(...k, 3) * 7.999)]; behind(F, f, m, w, z0, z1, d, v, ...k); reveal(F, f, [m - w, z0, m + w, z1], d, brick, sill, d0); if (F.far) { F.bar(f, m - w, mid - .05, m + w, mid + .05, d, d + .05, frame); return F.rect(f, m - w - .17, z1, m + w + .17, z1 + .29, d0 + .02, stone); }
  for (const [a, b, c, e] of [[-w, z0, -w + T, z1], [w - T, z0, w, z1], [-w + T, z1 - T, w - T, z1], [-w + T, z0, w - T, z0 + T], [-w + T, mid - .06, w - T, mid + .06]]) F.bar(f, m + a, b, m + c, e, d, d + .1, frame);
  sashes(F, f, m, w, z0 + T, mid - .06, d, (z0 + mid) / 2 + .02); for (const x of [-w * .575, w * .575]) F.bar(f, m + x - .05, mid + .06, m + x + .05, z1 - T, d, d + .085, frame);
  F.block(f, m - w - .17, z1, m + w + .17, z1 + .29, d0, d0 + .025, stone, { back: false }); if (foot) F.block(f, m - w - .13, z0 - .2, m + w + .13, z0, d0, d0 + .1, sill, { back: false }); return F;
}
export function round(F, f, m, w, d0, ...k) {
  const o = arched(m, w), d = d0 - DEEP, S = o.spring, line = arc(o, 0, F.far ? 2 : o.n); behind(F, f, m, w, o.sill, S, d, BRACES[Math.floor(rnd(...k, 3) * 7.999)], ...k); const g = rnd(...k, 13) < .6 ? SKY[Math.floor(rnd(...k, 14) * 2.999)] : pane(.34, ...k); for (let i = 1; i < line.length; i++) F.tri(f(m, S, d), f(...line[i], d), f(...line[i - 1], d), g);
  F.quad(f(m - w, o.sill, d0), f(m - w, o.sill, d), f(m - w, S, d), f(m - w, S, d0), brick).quad(f(m + w, o.sill, d), f(m + w, o.sill, d0), f(m + w, S, d0), f(m + w, S, d), brick); for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]]; F.quad(f(...a, d), f(...b, d), f(...b, d0), f(...a, d0), brick); }
  F.quad(f(m - w, o.sill, d0), f(m + w, o.sill, d0), f(m + w, o.sill, d), f(m - w, o.sill, d), ledge); F.bar(f, m - w, S - .14, m + w, S - .01, d, d + .1, frame); if (F.far) return F;
  for (const [a, b, c, e] of [[-w, o.sill, -w + T, S], [w - T, o.sill, w, S], [-w + T, o.sill, w - T, o.sill + T]]) F.bar(f, m + a, b, m + c, e, d, d + .1, frame); sashes(F, f, m, w, o.sill + T, S - .14, d, (o.sill + S) / 2 - .02);
  rib(F, f, arc(o, -.05), .1, d, d + .1, frame); const r = .68, n = 12, P = (i, r) => [m - Math.cos(i / n * Math.PI) * r, S + Math.sin(i / n * Math.PI) * r]; rib(F, f, Array.from({ length: n + 1 }, (_, i) => P(i, r)), .085, d, d + .08, frame); for (const i of [3, 6, 9]) rib(F, f, [P(i, r + .03), P(i, w - .08)], .045, d, d + .06, frame);
  // the ring of upright bricks over it
  const out = arc(o, .28), low = arc(o, 0), e = d0 + .012; for (let i = 1; i < out.length; i++) F.quad(f(...low[i - 1], e), f(...low[i], e), f(...out[i], e), f(...out[i - 1], e), ring).quad(f(...out[i - 1], e), f(...out[i], e), f(...out[i], d0), f(...out[i - 1], d0), joint);
  F.fine(() => { const a = arc(o, .01, 21), b = arc(o, .27, 21); for (let i = 1; i < a.length - 1; i++) { const p = a[i], q = b[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = -(q[1] - p[1]) / l * .006, y = (q[0] - p[0]) / l * .006; F.quad(f(p[0] - x, p[1] - y, e + .004), f(q[0] - x, q[1] - y, e + .004), f(q[0] + x, q[1] + y, e + .004), f(p[0] + x, p[1] + y, e + .004), joint); } }); return F;
}
export { wall };
