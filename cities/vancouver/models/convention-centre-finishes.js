// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Colours and finishes shared by the convention centre's grounds. Source: seen in photos from Wikimedia Commons, 2009 to 2025.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const brick = { c: '#5f5e5b', r: .92, finish: FINISH.herring }, smooth = { c: '#77746d', r: .9, finish: FINISH.concrete }, kerb = { c: '#7b3a34', r: .9 }, edge = { c: '#a6a49c', r: .85, finish: FINISH.concrete }, wall = { c: '#a19e96', r: .9, finish: FINISH.formwork };
export const meadow = { c: '#6c7236', r: 1, finish: FINISH.meadow }, tallgrass = { ...meadow, tall: .5 }, lowgrass = { ...meadow, tall: .24 }, lawn = { c: '#557032', r: 1, finish: FINISH.meadow }, slab = { c: '#7c7a77', r: .85, finish: FINISH.slabs }, slate = { c: '#6f6e6b', r: .8, finish: FINISH.slabs }, pale = { c: '#a19b8f', r: .9, finish: FINISH.concrete }, night = { c: '#4f4543', r: .9, finish: FINISH.pavers }, paving = { c: '#855a48', r: .92, finish: FINISH.pavers };
export const tube = { c: '#a3a7a8', r: .3, m: .75 }, post = { c: '#2b2f32', r: .5, m: .4 }, bar = { c: '#7d8386', r: .4, m: .6 }, seat = { c: '#5f4a40', r: .8, finish: FINISH.slats }, white = { c: '#dfe0dd', r: .55 }, lampglow = { c: '#fff1d6', r: .4, glow: 1 };
export const steel = { c: '#80878b', r: .4, m: .6 }, black = { c: '#1d1f20', r: .6 }, frost = { c: '#a9c9c6', r: .12 }, aqua = { c: '#7fb3bd', r: .15, glow: .06 }, sea = { c: '#74b7bf', r: .12, glow: .09 }, plain = { c: '#8d9294', r: .5, m: .3 }, water = { c: '#182225', r: .04 }, foam = { c: '#e8efef', r: .5 }, mesh = { c: '#75655c', r: .7, m: .2, glow: .2 }, clear = { c: '#8fa9a6', r: .05 };

// Round steel handrail on posts: [x, y, z of the ground] from post to post.
export function handrail(s, line, h = .95) {
  line.forEach((p, i) => { s.rod(p, [p[0], p[1], p[2] + h], .024, tube, 6); const q = line[i + 1]; if (!q) return; s.rod([p[0], p[1], p[2] + h], [q[0], q[1], q[2] + h], .024, tube, 6); s.rails.push(p[0], p[1], q[0], q[1], Math.max(p[2], q[2]) + h, Math.min(p[2], q[2]) - .3); });
}
// A flight of pebble-finish steps with small black lights set into every other riser.
export function flight(s, a0, a1, b0, b1, { rise = .165, lights = 2.6, style = pale } = {}) {
  if ((a1[0] - a0[0]) * (b0[1] - a0[1]) - (a1[1] - a0[1]) * (b0[0] - a0[0]) > 0) [a0, a1, b0, b1] = [a1, a0, b1, b0];      // the same side first as in s.steps, so that lights and steps are counted alike
  s.steps(a0, a1, b0, b1, style, { rise }); const n = Math.max(1, Math.round((b0[2] - a0[2]) / rise)), m = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), k = Math.round(L / lights), a = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]); if (!lights) return;
  for (let i = 0; i < n; i += 2) for (let j = 0; j < k; j++) { const t = (j + (i % 4 ? .75 : .25)) / k, lo = m(m(a0, b0, i / n), m(a1, b1, i / n), t), z1 = m(m(a0, b0, (i + 1) / n), m(a1, b1, (i + 1) / n), t)[2]; if (z1 - lo[2] < .11) continue; s.box(lo[0], lo[1], lo[2] + .03, .26, .05, .09, black, a); s.box(lo[0], lo[1], lo[2] + .045, .2, .07, .02, lampglow, a); }
}
// Slim black bollards, an open frame of flat steel: every `gap` metres along a line.
export function bollards(s, line, gap = 1.6, h = 1) {
  for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)), t = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, z = s.land.at(x, y) ?? s.terrain.ground(x, y) + .15; for (const o of [-.055, .055]) s.box(x + Math.cos(t) * o, y + Math.sin(t) * o, z, .025, .1, h, black, t); for (const e of [.03, h * .5, h - .03]) s.box(x, y, z + e, .11, .1, .025, black, t); s.solid([[x - .06, y], [x + .06, y]], z + h, false); } }
}
// Plain round capitals as strokes, one unit high: width, then lines of points. arc: middle, radii, from and to in degrees.
const arc = (x, y, a, b, from, to, n = Math.ceil(Math.abs(to - from) / 24)) => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
const bowl = (y, r, w) => [[0, y - r], ...arc(w - r, y, r, r, -90, 90), [0, y + r]], O = arc(.46, .5, .46, .5, 0, 360, 18), TYPE = {
  A: [.78, [[0, 0], [.39, 1], [.78, 0]], [[.13, .33], [.65, .33]]], B: [.58, [[0, 0], [0, 1]], bowl(.76, .24, .52), bowl(.26, .26, .58)], C: [.8, arc(.46, .5, .46, .5, 48, 312)], D: [.72, [[0, 0], [0, 1]], [[0, 0], [.24, 0], ...arc(.24, .5, .48, .5, -80, 80), [.24, 1], [0, 1]]], E: [.5, [[.5, 1], [0, 1], [0, 0], [.5, 0]], [[0, .52], [.44, .52]]], G: [.88, [...arc(.46, .5, .46, .5, 48, 350), [.9, .46], [.52, .46]]], H: [.66, [[0, 0], [0, 1]], [[.66, 0], [.66, 1]], [[0, .52], [.66, .52]]],
  I: [0, [[0, 0], [0, 1]]], L: [.46, [[0, 1], [0, 0], [.46, 0]]], N: [.68, [[0, 0], [0, 1], [.68, 0], [.68, 1]]], O: [.92, O], Q: [.92, O, [[.56, .24], [.9, -.04]]], R: [.58, [[0, 0], [0, 1]], bowl(.74, .26, .54), [[.26, .48], [.58, 0]]], S: [.54, [...arc(.27, .75, .24, .25, 35, 270), ...arc(.27, .25, .27, .25, 90, -145)]], T: [.62, [[0, 1], [.62, 1]], [[.31, 0], [.31, 1]]], U: [.66, [[0, 1], [0, .33], ...arc(.33, .33, .33, .33, 180, 360), [.66, .33], [.66, 1]]], V: [.72, [[0, 1], [.36, 0], [.72, 1]]], W: [1.02, [[0, 1], [.26, 0], [.51, .9], [.76, 0], [1.02, 1]]] };
const GAP = .24; export const wordsWidth = (text, h) => ([...text].reduce((n, c) => n + (TYPE[c]?.[0] ?? .16) + GAP, 0) - GAP) * h;
const plane = (a, b, rise = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; return (t, y, d) => [a[0] + dx * t + dy * d, a[1] + dy * t - dx * d, y + rise * t]; };
// a flat band of width w along points [x, y], with cut corners, laid on a wall by f(along, height, distance)
function stroke(s, f, line, w, out, style) {
  const n = line.length - 1, side = (i) => { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; }, at = (i) => { if (!i) return side(0); if (i === n) return side(n - 1); const p = side(i - 1), q = side(i), x = p[0] + q[0], y = p[1] + q[1], k = Math.min(3, w * w / 2 / (x * x + y * y || 1e-9)); return [x * k, y * k]; };
  for (let i = 0; i < n; i++) { const [a, b, p, q] = [line[i], line[i + 1], at(i), at(i + 1)]; s.panel(f(a[0] - p[0], a[1] - p[1], out), f(b[0] - q[0], b[1] - q[1], out), f(b[0] + q[0], b[1] + q[1], out), f(a[0] + p[0], a[1] + p[1], out), style); }
}
// Flat letters, `h` high, written from point a towards point b (both [x, y]) as seen by someone who has a on the left. They start
// `u` metres after a, with their feet at height z; the line climbs by `rise` per metre.
export function words(s, text, a, b, u, z, h, style, { bold = .13, rise = 0, out = .02 } = {}) {
  const f = plane(a, b, rise); let x = u; for (const c of text) { const [w = .16, ...lines] = TYPE[c] || []; for (const l of lines) stroke(s, f, l.map((p) => [x + p[0] * h, z + p[1] * h]), h * bold, out, style); x += (w + GAP) * h; }
}
// A cactus with two arms in white strokes with round ends, 1 high and .8 wide times h: the emblem of the restaurant on the plaza
export function cactus(s, a, b, u, z, h, style, { rise = 0, out = .02 } = {}) {
  const f = plane(a, b, rise), k = h / 100, P = ([x, y], d = out) => f(u + x * k, z + (100 - y) * k, d);
  for (const [w, line] of [[18, [[40, 82], [40, 18]]], [12, [[40, 62], [22, 62], [16, 60], [14, 54], [14, 40]]], [12, [[40, 74], [58, 74], [64, 72], [66, 64], [66, 46]]]]) { line.forEach((p, i) => { s.face(Array.from({ length: 10 }, (_, j) => P([p[0] + w / 2 * Math.cos(j * Math.PI / 5), p[1] + w / 2 * Math.sin(j * Math.PI / 5)])), style); const q = line[i + 1]; if (!q) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / l * w / 2, y = (p[0] - q[0]) / l * w / 2; s.panel(P([p[0] + x, p[1] + y]), P([q[0] + x, q[1] + y]), P([q[0] - x, q[1] - y]), P([p[0] - x, p[1] - y]), style); }); }
  for (const y of [26, 44, 80]) s.panel(P([34, y - 1.3], out + .004), P([46, y - 1.3], out + .004), P([46, y + 1.3], out + .004), P([34, y + 1.3], out + .004), black);
}
// Concrete wall that carries a long wedge of blue-green glass. The words on it are our own.
export function signWall(s, a, b, top, sink, h0, h1, text) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L, p = (q, k, z) => [q[0] + nx * k, q[1] + ny * k, top + z]; s.coping([[...a, top], [...b, top]], 0, .62, wall, { sink }).coping([[...a, top + .14], [...b, top + .14]], 0, .54, steel, { solid: false, sink: .13 });
  const mid = (t, k, z) => { const q = [0, 1].map((i) => a[i] + (b[i] - a[i]) * t); return p(q, k, z * (h0 + (h1 - h0) * t) + .14); }; s.panel(mid(0, .2, 0), mid(1, .2, 0), mid(1, .2, 1), mid(0, .2, 1), sea); s.panel(mid(0, -.12, 0), mid(1, -.12, 0), mid(1, -.12, 1), mid(0, -.12, 1), aqua); s.panel(mid(0, -.12, 1), mid(1, -.12, 1), mid(1, .2, 1), mid(0, .2, 1), white);
  // broad pale strokes across the glass, like light through water
  for (const [t, w] of [[.42, .16], [.66, .1], [.8, .15]]) s.panel(mid(t, .206, .02), mid(t + w, .206, .02), mid(t + w + .06, .206, .98), mid(t + .1, .206, .98), { ...aqua, c: t > .7 ? '#4f9fb8' : '#b9dcdc' });
  const h = Math.min(.34, (L - 1) / wordsWidth(text, 1)), w = wordsWidth(text, h); words(s, text, a, b, L - w - .35, top + .3, h, white, { out: .215 }); s.solid([a, b], top + h1, false);
}
// Tall bent marker of flat grey steel plates with metal mesh between them, open in front and behind: foot [x, y, z], height, direction it bends away from.
export function marker(s, [x, y, z], H, [dx, dy]) {
  const at = (u, v, o = 0) => [x + dx * u * H - dy * o, y + dy * u * H + dx * o, z + v * H], L = [[0, 0], [0, .54], [-.1, .805], [-.033, 1]], R = [[.094, 0], [.094, .434], [-.02, .797], [.012, .906], [-.025, 1]], w = H * .026, t = .0065;
  const plate = (l, side) => { for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], c = (q, k, o) => at(q[0] + k * t * side, q[1], o); for (const k of [-1, 1]) s.panel(c(a, k, -w), c(b, k, -w), c(b, k, w), c(a, k, w), k < 0 ? steel : plain); for (const o of [-w, w]) s.panel(c(a, -1, o), c(a, 1, o), c(b, 1, o), c(b, -1, o), steel); } }; plate(L, 1); plate(R, -1);
  for (const v of [.08, .2]) s.rod(at(0, v), at(.094, v), H * .008, steel, 4); s.rod(at(0, .09), at(.094, .19), H * .005, steel, 4).rod(at(0, .19), at(.094, .09), H * .005, steel, 4);
  // the mesh folds along a diagonal, as in the photos: its lower half looks one way, the upper half another
  const m = w * .55; s.panel(at(0, .2, m), at(.094, .2, -m), at(.094, .434, m), at(0, .54, -m), mesh).panel(at(0, .54, -m), at(.094, .434, m), at(-.02, .797, 0), at(-.1, .805, 0), mesh).panel(at(-.1, .805, 0), at(-.02, .797, 0), at(.012, .906, 0), at(-.033, 1, 0), { ...mesh, c: '#a0643c', glow: .5 });
  for (const [a, b] of [[[0, .54], [.094, .434]], [[-.1, .805], [-.02, .797]]]) s.rod(at(...a), at(...b), H * .006, steel, 4); s.solid([at(0, 0), at(.094, 0)], z + H * .5, false);
}
// Slim sign of layered glass: two pale panes, held by steel fins, one of which stands in front of the glass.
// Blue light from its foot fades upward after dark, as in a photo of 2009. `lines` are short words of our own, one below the other.
export function pylon(s, x, y, z, a, h = 3.1, lines = ['CONVERSE', 'EAST', 'WEST']) {
  const c = Math.cos(a), n = Math.sin(a), q = (u, o) => [x + c * u - n * o, y + n * u + c * o];
  s.box(x, y, z, 1.35, .7, .12, edge, a);
  for (const o of [-.11, .11]) { s.box(...q(0, o), z + .12, .74, .03, h * .58, { c: '#4f9ade', r: .16, glow: (_, __, t) => .02 + .20 * Math.exp((z - t) / h * 2.2) }, a); s.box(...q(0, o), z + .12 + h * .58, .74, .03, h * .42 - .08, { c: '#8fc4d6', r: .1, glow: .03 }, a); }
  for (const u of [-.43, .43]) s.box(...q(u, 0), z + .12, .09, .34, h, plain, a); for (const o of [-.19, .19]) s.box(...q(o < 0 ? -.2 : .2, o), z + .12, .13, .03, h + .05, white, a);
  const ink = { c: '#2d5a68', r: .5 }; for (const o of [-1, 1]) { const l = q(-.37 * -o, .13 * o), r = q(.37 * -o, .13 * o); lines.forEach((w, i) => { const e = Math.min(i ? .055 : .075, .4 / wordsWidth(w, 1)); words(s, w, l, r, .3, z + h * .84 - i * .13 - (i ? .1 : 0), e, ink, { bold: .15 }); }); }
  const e = c * .5, d = n * .5; s.solid([[x - e, y - d], [x + e, y + d]], z + h, false);
}
