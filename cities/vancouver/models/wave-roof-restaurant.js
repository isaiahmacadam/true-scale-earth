// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The restaurant on piles beside the seawall in Coal Harbour: a metal roof like a breaking wave, its end filled with wooden slats.
// Place, sizes and heights: federal laser scan 2018, read every half metre. A curved roof after hulls and waves, walls of folding glass, teak and
// stainless steel, finished in 2004: its architects, https://www.da-architects.ca/projects/lift-bar-grill/, read December 2026. Guessed: the
// colour of the roof, the slats at its end, the side to the seawall, the windows under the canopies, the piles. No name and no sign. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -469.8, y: 776.6, radius: 320 };

const zinc = { c: '#6d7479', r: .42, m: .55, finish: FINISH.ribs }, trim = { c: '#d9dad6', r: .55 }, white = { c: '#dfe0dc', r: .6, finish: FINISH.panels }, slats = { c: '#9a5f38', r: .75, finish: FINISH.slats }, frost = { c: '#9fb8ab', r: .3 }, wood = { c: '#a4683c', r: .7 };
const room = { c: '#8b928c', r: .1, glow: .3 }, cloth = { c: '#cfccc2', r: .85 }, under = { c: '#8a867c', r: .9 }, concrete = { c: '#97938a', r: .9, finish: FINISH.concrete }, boards = { c: '#8c7a66', r: .85, finish: FINISH.boards }, steel = { c: '#3a3d40', r: .5, m: .5 }, pane = { c: '#7f9396', r: .1 }, gravel = { c: '#a5a39b', r: .95 };
// u runs from the seawall out over the water, v along the shore to the north-west
const O = [-473.5, 757], f = (u, v, z) => [O[0] + .7 * u - .714 * v, O[1] + .714 * u + .7 * v, z], box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => f(u, v).slice(0, 2)), DECK = 3.25;

// the top of the wave as the scan has it, from its crest above the seawall to the end over the water
const WAVE = [[6.75, 10.2], [6.85, 11.1], [7.15, 11.95], [7.7, 12.6], [8.5, 12.95], [9.4, 13], [10.6, 12.85], [12, 12.4], [13.5, 11.85], [15, 11.4], [16.4, 11.2], [18, 11.45], [20, 11.85], [21.8, 12.05], [23.6, 11.85], [25.4, 11.3], [27.2, 10.7], [29, 10.28], [30.6, 10.22], [32.4, 10.42], [34.2, 10.58], [35.8, 10.42], [37.2, 10.15]], V0 = 1.4, V1 = 10.7;
const LOW = (v) => 9.1 - (v - 10.5) * .152;       // the pale roof beside the wave falls towards the marina

function wave(s) {
  const n = WAVE.length, deep = WAVE.map(([u, z], i) => { const a = WAVE[Math.max(i - 1, 0)], b = WAVE[Math.min(i + 1, n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [u + (b[1] - a[1]) / l * .34, z - (b[0] - a[0]) / l * .34]; });
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [WAVE[i], WAVE[i + 1], deep[i], deep[i + 1]]; s.panel(f(a[0], V0, a[1]), f(b[0], V0, b[1]), f(b[0], V1, b[1]), f(a[0], V1, a[1]), zinc); s.panel(f(c[0], V1, c[1]), f(d[0], V1, d[1]), f(d[0], V0, d[1]), f(c[0], V0, c[1]), under);
    s.panel(f(a[0], V1, a[1]), f(b[0], V1, b[1]), f(d[0], V1, d[1]), f(c[0], V1, c[1]), trim); s.panel(f(c[0], V0, c[1]), f(d[0], V0, d[1]), f(b[0], V0, b[1]), f(a[0], V0, a[1]), trim);
    // its two ends stand back under the edge: slats under the crest, glass further out
    if (b[0] > 36.2) continue; const foot = (u) => u < 14.5 ? 10 : 8.4, fill = b[0] < 16.5 ? slats : pane; for (const [v, k] of [[V1 - .45, 1], [V0 + .45, -1]]) { const z0 = k > 0 ? foot((a[0] + b[0]) / 2) : 7.5, q = [f(c[0], v, z0), f(d[0], v, z0), f(d[0], v, d[1] + .02), f(c[0], v, c[1] + .02)]; if (k > 0) q.reverse(); s.panel(...q, fill, fill === pane ? s.glass : undefined); if (fill === pane) s.rod(f(c[0], v, z0), f(c[0], v, c[1]), .05, trim, 4); }
  }
  const e = WAVE[n - 1], g = deep[n - 1], z = 10.1, u = deep[n - 2][0]; s.panel(f(e[0], V0, e[1]), f(g[0], V0, g[1]), f(g[0], V1, g[1]), f(e[0], V1, e[1]), trim); s.windows(f(u, V0 + .45, 6.8), f(u, V1 - .45, 6.8), f(u, V1 - .45, z), f(u, V0 + .45, z), pane, { lit: room, share: .5, bay: 1.5 });
}

// posts of wood and glass between them, from a to b
function front(s, a, b, z0, za, zb, bay = 1.55) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / bay)), at = (t, z) => [...f(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t).slice(0, 2), z], top = (t) => za + (zb - za) * t;
  s.windows(at(0, z0), at(1, z0), at(1, zb), at(0, za), pane, { lit: room, share: .7, bay }); for (let k = 0; k <= n; k++) s.rod(at(k / n, z0), at(k / n, top(k / n)), .07, wood, 4); for (const z of [z0 + .12, z0 + 2.35]) s.rod(at(0, z), at(1, z), .06, wood, 4);
}

function house(s) {
  // on the seawall's side: a low passage, then the kitchen under the crest, and the white box with frosted glass
  s.prism(box(1, 34.4, -1, 1.5), DECK, 7.7, white, { top: gravel }); s.prism(box(1, 3, 1.5, 23), 7.35, 7.7, trim, { top: gravel }); s.prism(box(3, 7.2, 1.5, 11), DECK, 10.3, zinc, { top: gravel }).stand(box(3, 7.2, 1.5, 11), 10.3); s.prism(box(3, 7.2, 11, 23.2), DECK, 8.5, white, { top: gravel }); s.prism(box(5, 14.6, 10.9, 16.6), 6.6, 10.4, white, { top: gravel });
  for (const [v0, v1] of [[2.4, 3.3], [6, 6.9], [9.4, 10.3]]) s.panel(f(2.97, v1, 4.2), f(2.97, v0, 4.2), f(2.97, v0, 9.4), f(2.97, v1, 9.4), pane, s.glass);      // tall narrow windows in the zinc
  for (let k = 0; k < 5; k++) s.panel(f(2.97, 13.55 + k * 1.55, 4.1), f(2.97, 12.1 + k * 1.55, 4.1), f(2.97, 12.1 + k * 1.55, 6.9), f(2.97, 13.55 + k * 1.55, 6.9), frost);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) s.panel(f(9.6 + i * 1.6, 16.63, 6.75 + j * 1.75), f(8.05 + i * 1.6, 16.63, 6.75 + j * 1.75), f(8.05 + i * 1.6, 16.63, 8.4 + j * 1.75), f(9.6 + i * 1.6, 16.63, 8.4 + j * 1.75), frost);
  // the rooms themselves, all glass towards the marina and the harbour
  s.prism(box(7.2, 34.4, 1.5, 22.6), DECK, DECK + .12, boards); front(s, [34.4, 22.6], [7.2, 22.6], DECK, 7.1, 7.1); front(s, [34.4, 10.7], [34.4, 22.6], DECK, LOW(10.7) - .15, LOW(22.6) - .15); front(s, [35.9, 1.5], [35.9, 10.4], DECK, 6.8, 6.8); s.prism(box(34.4, 36, 1.5, 10.7), 6.45, 6.8, trim);
  // pale roofs: one falls from the wave, one lies over the terrace on thin posts
  const roof = (u0, u1, v0, v1, z0, z1) => { const q = [f(u0, v0, z0), f(u1, v0, z0), f(u1, v1, z1), f(u0, v1, z1)], d = q.map((p) => [p[0], p[1], p[2] - .16]); s.panel(...q, cloth).panel(...[...d].reverse(), under); q.forEach((p, i) => { const j = (i + 1) % 4; s.panel(d[i], d[j], q[j], p, trim); }); };
  roof(14.6, 34.9, 10.4, 16.6, LOW(10.4), LOW(16.6)); roof(7.2, 34.9, 16.6, 23.4, LOW(16.6), LOW(23.4)); roof(5, 28.3, 23.5, 28.1, 6.95, 6.35);
  for (let u = 5.3; u < 28.4; u += 5.7) s.rod(f(u, 27.8, DECK), f(u, 27.8, 6.25), .06, steel, 8);
}

function base(s) {
  const plan = [[.4, -1.3], [36.6, -1.3], [36.6, 11], [35.2, 11], [35.2, 23.6], [30, 28.6], [.4, 28.6]].map(([u, v]) => f(u, v).slice(0, 2)); s.prism(plan, DECK - .5, DECK, concrete, { top: boards });
  for (let u = 2; u < 36; u += 6.6) for (let v = 0; v < 28; v += 6.8) s.rod(f(u, v, -4), f(u, v, DECK - .45), .3, concrete, 10);
  s.prism(box(-2.3, .5, 23.6, 27.4), DECK - .3, DECK, concrete, { top: boards }); for (const v of [23.7, 27.3]) s.railing([f(-2.2, v, DECK), f(.5, v, DECK)], 1.07, steel, 1.4);
  s.railing([f(.5, 27.3, DECK), f(.5, 28.5, DECK), f(29.9, 28.5, DECK), f(35.1, 23.4, DECK)], 1.07, steel, 1.8);
}

export function build(s) {
  s.floor([...box(.4, 35, 22.6, 28.6)], DECK).floor(box(-2.3, .5, 23.6, 27.4), DECK); s.solid(box(3, 34.4, 1.5, 22.6), 9); s.solid(box(1, 34.4, -1, 1.5), 7.7); s.lamp(...f(12, 25.6, DECK), 2.6, { reach: 9, power: .5, glow: false }); s.lamp(...f(24, 25.6, DECK), 2.6, { reach: 9, power: .5, glow: false });
  base(s); wave(s); house(s);
}
