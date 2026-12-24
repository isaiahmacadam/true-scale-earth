// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Colours and finishes shared by the convention centre's grounds. Source: seen in photos from Wikimedia Commons, 2009 to 2025.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const brick = { c: '#5f5e5b', r: .92, finish: FINISH.herring }, smooth = { c: '#77746d', r: .9, finish: FINISH.concrete }, kerb = { c: '#7b3a34', r: .9 }, edge = { c: '#a6a49c', r: .85, finish: FINISH.concrete }, wall = { c: '#a19e96', r: .9, finish: FINISH.formwork };
export const meadow = { c: '#6c7236', r: 1, finish: FINISH.meadow }, lawn = { c: '#557032', r: 1, finish: FINISH.meadow }, slab = { c: '#7c7a77', r: .85, finish: FINISH.slabs }, slate = { c: '#6f6e6b', r: .8, finish: FINISH.slabs }, pale = { c: '#a19b8f', r: .9, finish: FINISH.concrete }, night = { c: '#4f4543', r: .9, finish: FINISH.pavers };
export const tube = { c: '#a3a7a8', r: .3, m: .75 }, post = { c: '#2b2f32', r: .5, m: .4 }, bar = { c: '#7d8386', r: .4, m: .6 }, seat = { c: '#5f4a40', r: .8, finish: FINISH.slats }, white = { c: '#dfe0dd', r: .55 }, lampglow = { c: '#fff1d6', r: .4, glow: 1 };
export const steel = { c: '#80878b', r: .4, m: .6 }, black = { c: '#1d1f20', r: .6 }, frost = { c: '#a9c9c6', r: .12 }, aqua = { c: '#7fb3bd', r: .15, glow: .06 }, water = { c: '#182225', r: .04 }, foam = { c: '#e8efef', r: .5 }, mesh = { c: '#7b7f80', r: .6, m: .3, glow: .12, finish: FINISH.ribs }, clear = { c: '#8fa9a6', r: .05 };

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
// Concrete wall that carries a long leaning band of blue-green glass. The real one has the building's name on it; here it stays plain.
export function signWall(s, a, b, top, sink, lean, h) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * lean, ny = (a[0] - b[0]) / L * lean, p = (q, k, z) => [q[0] + nx * k, q[1] + ny * k, top + z]; s.coping([[...a, top], [...b, top]], 0, .62, wall, { sink }).coping([[...a, top + .14], [...b, top + .14]], 0, .54, steel, { solid: false, sink: .13 });
  s.panel(p(a, 0, .14), p(b, 0, .14), p(b, 1, h), p(a, 1, h), aqua); for (const k of [-.02, .02]) s.rod(p(a, 1 + k, h), p(b, 1 + k, h), .015, white, 4); s.solid([a, b], top + h, false);
}
// Tall bent marker of grey steel with metal mesh between its two rails: foot [x, y, z], height, direction it bends away from.
export function marker(s, [x, y, z], H, [dx, dy]) {
  const at = (u, v, o = 0) => [x + dx * u * H - dy * o, y + dy * u * H + dx * o, z + v * H], L = [[0, 0], [0, .54], [-.1, .805], [-.033, 1]], R = [[.094, 0], [.094, .434], [-.02, .797], [.012, .906], [-.025, 1]];
  for (const l of [L, R]) for (let i = 0; i < l.length - 1; i++) s.rod(at(...l[i]), at(...l[i + 1]), H * .013, steel, 4);
  for (const v of [.08, .2, .33]) s.rod(at(0, v), at(.094, v), H * .007, steel, 4); s.rod(at(0, .09), at(.094, .19), H * .005, steel, 4).rod(at(0, .19), at(.094, .09), H * .005, steel, 4);
  s.panel(at(0, .2), at(.094, .2), at(.094, .434), at(0, .54), mesh).panel(at(0, .54), at(.094, .434), at(-.02, .797), at(-.1, .805), mesh).panel(at(-.1, .805), at(-.02, .797), at(.012, .906), at(-.033, 1), { ...mesh, c: '#a0643c', glow: .5 }); s.solid([at(0, 0), at(.094, 0)], z + H * .5, false);
}
// Upright slab of frosted glass between two steel edges. Blue light from its foot fades upward, as in a photo of 2009 at dusk. Plain: no name on it.
export function pylon(s, x, y, z, a, h = 2.7) {
  s.box(x, y, z, 1.5, .8, .12, edge, a); s.box(x, y, z + .12, .95, .2, h, { c: '#5b9fd8', r: .15, glow: (_, __, t) => .035 + .13 * Math.exp((z - t) / h * 2.2) }, a); for (const o of [-.52, .52]) s.box(x + Math.cos(a) * o, y + Math.sin(a) * o, z + .12, .1, .34, h, white, a); const c = Math.cos(a) * .55, n = Math.sin(a) * .55; s.solid([[x - c, y - n], [x + c, y + n]], z + h, false);
}
