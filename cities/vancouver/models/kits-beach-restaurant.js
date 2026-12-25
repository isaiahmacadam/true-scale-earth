// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The restaurant at Kits Beach: two floors with a terrace over the sand, wooden slats under a thin white roof, a glass corner with a
// round grey gable, and the public washrooms in the low wing of grey blocks beside it.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Heights of all roofs: federal laser scan, 2016. Looks of
// the beach side: two open photos of 2013. Guesses: the street side and its doors, how the rooms are divided, everything inside.
// No real name: there is none on it.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { palm } from '../../../src/world/planted.js';

export const at = { x: -2378, y: -1128, radius: 900 };

// u runs from the beach front towards the street, v along the front from south to north, both in metres
const A = [-2388, -1145.1], N = [.3075, .9516], G = 3.45, UP = 7.1, SLAT = 10, EAVE = 11.38, p = (u, v, z) => [A[0] + u * N[1] + v * N[0], A[1] - u * N[0] + v * N[1], z], F = (a, b) => frame(p(...a), p(...b)), box = (u0, v0, u1, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)].map((q) => q.slice(0, 2));
const steel = { c: '#5f7480', r: .5, m: .3 }, foot = { c: '#a9a59b', r: .9, finish: FINISH.concrete }, slat = { c: '#a37a4b', r: .75 }, behind = { c: '#5d3f24', r: .85 }, soffit = { c: '#ab8558', r: .7, finish: FINISH.boards }, white = { c: '#e9ebe8', r: .6 }, tar = { c: '#83847f', r: .95 }, wall = { c: '#c9ccca', r: .85, finish: FINISH.concrete }, block = { c: '#8f9392', r: .92, finish: FINISH.rough }, glass = { c: '#33464e', r: .1, m: .4, glow: .32 }, pane = { c: '#a9c2c4', r: .08, m: .2, o: .3 }, grey = { c: '#7d878c', r: .55, m: .25, finish: FINISH.ribs }, yellow = { c: '#c9984d', r: .7, finish: FINISH.boards }, door = { c: '#51666f', r: .6 }, floor = { c: '#8a7a64', r: .85, finish: FINISH.boards }, dull = { c: '#9ba1a2', r: .5, m: .5 }, wood = { c: '#c79a4e', r: .7 }, iron = { c: '#33383a', r: .5, m: .5 }, soil = { c: '#4a3b2c', r: 1 }, pave = { c: '#a9a69d', r: .92, finish: FINISH.slabs }, ink = { c: '#22282b', r: .7 };
const flat = (s, f, a, b, z0, z1, st, d = 0) => s.panel(f(a, z0, d), f(b, z0, d), f(b, z1, d), f(a, z1, d), st);
// a plain block with a flat roof and a thin edge round it
const mass = (s, o, z0, z1, st) => { s.prism(o, z0, z1, st, { solid: true, top: tar }); s.coping([...o, o[0]].map((q) => [...q, z1 - .05]), .2, .2, white, { sink: .1, solid: false }); };
const STEP = 4.3, POSTS = Array.from({ length: 7 }, (_, i) => .15 + i * STEP);      // the columns along the front

// The front to the beach: glass doors set back under the terrace, the terrace behind the columns, slats above it.
function front(s) {
  const a = 0, b = 26.1, low = F([2.4, b], [2.4, a]), high = F([3, b], [3, a]), l = low.l, slab = box(.1, a, 3, b), roof = [p(-1.15, a - .1, 11.62), p(4.5, a - .1, 11.45), p(4.5, b + .1, 11.45), p(-1.15, b + .1, 11.62)];
  flat(s, low, 0, l, G - .2, UP - .3, white); flat(s, high, 0, l, UP, EAVE, glass); s.prism(slab, UP - .34, UP, white, { top: floor }); s.face(slab.map((q) => [...q, UP - .345]), soffit, false); s.slab(roof, .2, { top: tar, edge: white, under: soffit });
  for (let i = 0; i < 6; i++) { const t = l - (POSTS[i] - a + STEP / 2); flat(s, low, t - 1.85, t + 1.85, G + .08, UP - .62, glass, .02); }
  for (const v of POSTS) { for (const u of [.25, -.05]) s.rod(p(u, v, G + .5), p(u, v, EAVE + .1), .06, steel, 8); s.prism(box(-.25, v - .22, .45, v + .22), G - .3, G + .55, foot, { solid: true }); s.rod(p(.25, v, UP - .15), p(3, v, UP - .15), .09, steel, 4); }
  // the band of slats: dark behind, nine boards in front
  const band = F([-.12, b], [-.12, a]), back = F([.02, a], [.02, b]); flat(s, band, 0, l, SLAT, EAVE + .1, behind, -.1); flat(s, back, 0, l, SLAT, EAVE + .1, behind); for (let i = 0; i < 8; i++) flat(s, band, 0, l, SLAT + .02 + i * .18, SLAT + .15 + i * .18, slat);
  const c = p(2.4, a), d = p(2.4, b), e = p(.15, a), g = p(.15, b); s.walls.push(c[0], c[1], d[0], d[1], EAVE); s.rails.push(e[0], e[1], g[0], g[1], UP + 1.1, UP - .4); for (const t of [3, 8, 13, 18, 23]) s.lamp(...p(1.3, t, UP - .5), 3, { reach: 7, power: .6, glow: false });
  // both ends of the terrace
  for (const [v, k] of [[a, 1], [b, -1]]) { const f = k > 0 ? F([-.12, v], [3, v]) : F([3, v], [-.12, v]); flat(s, f, 0, f.l, SLAT, EAVE + .1, slat); }
}
// the paving runs on under the terrace, 3 cm above the mapped ground
const floorOf = (s) => { const row = (v, us) => us.map((u) => { const q = p(u, v); return [q[0], q[1], s.height(q.slice(0, 2)) + .03]; }); s.run([26.1, 13, 0].map((v) => row(v, [-.4, 2.4])), pave); s.run([0, -6.5].map((v) => row(v, [-1.7, 1.6])), pave); s.run([-6.5, -8.2].map((v) => row(v, [-1.7, 4, 10.7])), pave).ledges(pave); };
// The glass corner in the south-west, its floor on a pier of yellow boards, with rails of wood across it and the round gable behind.
function corner(s) {
  const u0 = -1.6, u1 = 3, v0 = -8, v1 = -.1, z0 = UP - .2, z1 = 10.75, west = F([u0, v1], [u0, v0]), south = F([u0, v0], [10.7, v0]), o = box(u0, v0, u1, v1), roof = [p(-2.9, v0 - .7, 11.5), p(u1, v0 - .7, 10.85), p(u1, v1 + .1, 10.85), p(-2.9, v1 + .1, 11.5)];
  s.slab(o.map((q) => [...q, z0]), .35, { top: floor, edge: white, under: soffit }); flat(s, west, 0, west.l, z0, 11.15, glass); flat(s, south, 0, south.l, z0, z1, glass); s.slab(roof, .22, { top: tar, edge: white, under: soffit }); const n = F([.1, v1], [u0, v1]); flat(s, n, 0, n.l, z0 - .35, 11.2, slat);
  s.prism(box(u0 + .1, v0 + .1, .9, v0 + 1.5), G - .3, z0 - .35, yellow, { solid: true }); const deep = [F([1.6, v1], [1.6, v0 + 1.5]), F([.9, v0 + 1.5], [10.7, v0 + 1.5])]; for (const f of deep) { flat(s, f, 0, f.l, G - .3, z0 - .35, glass); const a = f(0, 0), b = f(f.l, 0); s.walls.push(a[0], a[1], b[0], b[1], EAVE); } s.face(box(u1, v0, 10.7, v0 + 1.6).map((q) => [...q, z0 - .02]), soffit, false);
  for (const v of [v0 + .15, -4, -.4]) s.rod(p(u0 + .1, v, G), p(u0 + .1, v, 11.1), .08, steel, 8); for (const u of [3, 6.8, 10.6]) s.rod(p(u, v0 + .1, G), p(u, v0 + .1, z1), .08, steel, 8);
  const at = p(u0 + .4, v0 + .2), to = p(10.7, v0 + .2), up = p(u0 + .1, v1); s.rails.push(at[0], at[1], to[0], to[1], 12, z0 - .5, at[0], at[1], up[0], up[1], 12, z0 - .5);
  // the round gable: an arch over v that looks at the beach, its roof runs back towards the street
  const w = 5, m = -2.6, arch = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [m + Math.cos(a) * w, 10.8 + Math.sin(a) * 1.38]; }); for (let i = 0; i < 8; i++) { const [a, z] = arch[i], [b, y] = arch[i + 1]; s.panel(p(2.7, a, z), p(9.6, a, z), p(9.6, b, y), p(2.7, b, y), tar); s.panel(p(2.95, b, 10.8), p(2.95, a, 10.8), p(2.95, a, z - .06), p(2.95, b, y - .06), grey); s.panel(p(9.4, a, 10.8), p(9.4, b, 10.8), p(9.4, b, y - .06), p(9.4, a, z - .06), grey); s.panel(p(2.7, b, y - .22), p(2.7, a, z - .22), p(2.7, a, z), p(2.7, b, y), white); s.panel(p(2.7, a, z - .22), p(2.7, b, y - .22), p(2.95, b, y - .22), p(2.95, a, z - .22), white); }
  s.roofs.push(12, 1, 4, ...box(u0, v0, 10.7, v1 + 2.4).flat(), 0);
}
// Everything behind and beside: the body of the house, the part at the street, the low wing with the washrooms, the block in the north.
function body(s) {
  s.prism(box(3.15, 0, 10.8, 26.1), G - .4, 10.8, wall, { solid: true, top: tar }); s.prism(box(4.5, 21.6, 11.2, 26.2), 10.7, 11.5, white, { top: tar }); s.prism(box(10.4, 3.4, 11.1, 21.7), 10.7, 11.65, white, { top: tar }); s.prism(box(3, -6.5, 10.7, .1), G - .4, 10.8, wall, { solid: true, top: tar });
  mass(s, box(10.7, -5.8, 18, -.6), G - .4, 10.2, wall); mass(s, box(10.8, -.6, 20.2, 17.8), G - .4, 10.65, wall); mass(s, box(.1, 26.1, 13.6, 37.5), G - .4, 7.25, block); mass(s, box(3.6, 37.5, 11.4, 46.2), G - .4, 7.25, block); mass(s, box(-2.7, 37.5, 3.6, 44.5), G - .4, 10.2, white);
  const base = (a, b) => { const f = F(a, b); flat(s, f, 0, f.l, G - .4, G + 1, block, .03); }; base([10.7, -5.8], [18, -5.8]); base([18, -5.8], [18, -.6]); base([18, -.6], [20.2, -.6]); base([20.2, 17.8], [10.8, 17.8]); base([20.2, 5], [20.2, 10.8]); base([20.2, 13.6], [20.2, 17.8]); base([10.8, 17.8], [10.8, 26.1]);
  // on the roof: what the scan sees between the kitchen's vents
  for (const [u, v, l, w, h] of [[13.5, 7.5, 2.4, 4, 1.5], [17.4, 6, 2.2, 1.6, 1.2], [14, 12.6, 1.6, 2.4, .9], [16.6, 1.8, 3, 1.2, 1.3], [7.2, 27.4, .9, .9, 1.4]]) s.box(...p(u, v, u < 8 ? 7.25 : 10.6), l, w, h, dull, Math.atan2(-N[0], N[1]));
  // washrooms: a strip of high windows and the doors to the beach
  const w = F([.1, 37.4], [.1, 26.1]); flat(s, w, .7, 10.6, 5.9, 6.6, glass, .02); for (const t of [2.4, 8.4]) flat(s, w, t - .55, t + .55, G, 5.65, door, .02); s.lamp(...p(-.3, 31.5, 6.75), 3.3, { reach: 6, power: .5 });
  const n = F([-2.7, 44.5], [-2.7, 37.5]); flat(s, n, 1, 6, G + .9, G + 2.9, glass, .02); flat(s, n, .8, 6.2, 7.6, 9.3, glass, .02); const n2 = F([3.6, 44.5], [-2.7, 44.5]); flat(s, n2, 1, 5.3, 7.6, 9.3, glass, .02); const n3 = F([-2.7, 37.5], [3.6, 37.5]); flat(s, n3, 1, 5.3, 7.7, 9.3, glass, .02);
  // towards the street and the lawn: windows above, a wide way in and a gate for deliveries
  const e = F([20.2, -.6], [20.2, 17.8]), e2 = F([13.6, 26.1], [13.6, 37.5]); for (let i = 0; i < 4; i++) flat(s, e, 1.6 + i * 4.2, 4.2 + i * 4.2, 7.5, 9.4, glass, .02); flat(s, e, 2, 5.4, G, G + 2.9, door, .02); flat(s, e, 11.6, 14, G, G + 2.5, glass, .02); s.box(...p(21, 12.2, G + 2.75), 2.2, 3.4, .16, white, Math.atan2(-N[0], N[1])); for (const t of [2, 7]) flat(s, e2, t, t + 2.4, 5.7, 6.6, glass, .02); flat(s, e2, 5, 6, G, 5.6, door, .02); s.lamp(...p(20.9, 12.2, G + 2.6), 2.6, { reach: 6, power: .6 });
  const so = F([10.7, -5.8], [18, -5.8]); for (const t of [1, 4.2]) flat(s, so, t, t + 2.2, 7.5, 9.3, glass, .02); const no = F([20.2, 17.8], [10.8, 17.8]); for (const t of [1, 5]) flat(s, no, t, t + 2.4, 7.5, 9.3, glass, .02); const nu = F([10.8, 26.1], [.1, 26.1]); for (const t of [1.2, 5.6]) flat(s, nu, t, t + 3, 8.2, 9.9, glass, .02);
}
// long planters with three palms each, benches of yellow wood along both sides
const BEDS = [[-5.8, 4.6, 9], [-5.9, 28.6, 9]];
function plaza(s) {
  BEDS.forEach(([u, v, l], n) => {
    const g = s.height(p(u, v).slice(0, 2)), o = box(u - .8, v - l / 2, u + .8, v + l / 2); s.prism(o, g - .3, g + .42, foot, { solid: true, top: soil });
    for (const e of [-1, 1]) for (const k of [0, 1, 2]) s.box(...p(u + e * (1 + k * .17), v, g + .42), .14, l - .6, .05, wood, Math.atan2(-N[0], N[1])); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) s.box(...p(u + e * 1.17, v + (i - 2) * (l - 1.4) / 4, g), .42, .06, .42, iron, Math.atan2(-N[0], N[1]));
    for (let i = 0; i < 3; i++) { const [x, y] = p(u, v + (i - 1) * 3.1); palm(s, x, y, g + .4, 3.3 + ((i + n) % 3) * .55, i * 2 + n); }
  });
  const f = p(-3.3, 26.6), g = s.height(f.slice(0, 2)); s.rod([f[0], f[1], g - .1], [f[0], f[1], g + .85], .2, foot, 10).rod([f[0], f[1], g + .85], [f[0], f[1], g + .92], .24, foot, 10);
}
// seen only from close by: frames, rails, tables on the terrace, letters at the washrooms
function details(s) {
  const low = F([2.4, 26.1], [2.4, 0]), high = F([3, 26.1], [3, 0]), bar = (f, a, y, b, z, st = white, r = .035, d = .05) => s.rod(f(a, y, d), f(b, z, d), r, st, 4);
  for (let i = 0; i < 6; i++) { const t = 26.1 - (POSTS[i] + STEP / 2); for (let k = 0; k <= 4; k++) bar(low, t - 1.85 + k * .925, G + .08, t - 1.85 + k * .925, UP - .62); for (const z of [G + .1, G + 2.35, UP - .64]) bar(low, t - 1.85, z, t + 1.85, z); }
  for (let t = 0; t < 26; t += 1.44) bar(high, t, UP, t, EAVE); bar(high, 0, UP + 2.4, 26.1, UP + 2.4);
  const edge = F([.15, 26.1], [.15, 0]); for (let i = 0; i < 6; i++) { const a = 26.1 - POSTS[i + 1] + .1, b = 26.1 - POSTS[i] - .1; for (const d of [.01, -.01]) { const q = [edge(a, UP + .12, d), edge(b, UP + .12, d), edge(b, UP + 1.02, d), edge(a, UP + 1.02, d)]; s.panel(...(d > 0 ? q : q.reverse()), pane, s.glass); } bar(edge, a, UP + 1.06, b, UP + 1.06, steel, .03, 0); }
  const west = F([-1.6, -.1], [-1.6, -8]), south = F([-1.6, -8], [10.7, -8]); for (const f of [west, south]) { for (let i = 0; i < 6; i++) bar(f, 0, UP + .15 + i * .52, f.l, UP + .15 + i * .52, slat, .055, .14); for (let t = 0; t <= f.l + .01; t += f.l / Math.round(f.l / 1.5)) bar(f, t, UP - .2, t, 10.8, steel, .04, .04); }
  for (let i = 0; i < 7; i++) { const [x, y] = p(1.55, 2.1 + i * 3.65); s.rod([x, y, UP], [x, y, UP + .72], .035, iron, 6).rod([x, y, UP + .72], [x, y, UP + .75], .38, wood, 12); for (const e of [-.68, .68]) { const [a, b] = p(1.55, 2.1 + i * 3.65 + e); s.box(a, b, UP + .42, .4, .4, .04, iron, Math.atan2(-N[0], N[1])); s.box(...p(1.55, 2.1 + i * 3.65 + e * 1.28, UP + .46), .4, .03, .4, iron, Math.atan2(-N[0], N[1])); for (const k of [-.16, .16]) for (const m of [-.16, .16]) s.rod(p(1.55 + k, 2.1 + i * 3.65 + e + m, UP), p(1.55 + k, 2.1 + i * 3.65 + e + m, UP + .42), .015, iron, 3, true); } }
  const w = F([.1, 37.4], [.1, 26.1]), say = (text, t, z, h) => { const m = textWidth(text, h); letters({ quad: (a, b, c, d, st) => s.panel(a, b, c, d, st) }, (u, v, d) => w(t - m / 2 + u, v, .03 + d), text, 0, z, h, .012, white, 1.2); }; say('MEN', 2.4, 5.72, .13); say('WOMEN', 8.4, 5.72, .13); for (let t = .7; t < 10.7; t += .9) bar(w, t, 5.9, t, 6.6, white, .03, .04);
}
export function build(site) { const s = site; floorOf(s); front(s); corner(s); body(s); plaza(s); visited(s, p(-2, 14), 120, [details]); }
