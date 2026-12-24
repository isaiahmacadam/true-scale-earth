// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The lanes of Granville Island: old rails left in the paving, rows of round timber posts tied together with coloured pipes, yellow
// bollards, barrels of flowers, picnic tables, benches, bike racks, and the gate with the island's name under the bridge. The rails
// are where OpenStreetMap has them. What stands along the lanes follows photos on Wikimedia Commons (2009 to 2023); its exact places
// were set by rule along the walls, clear of doors and roadway, and are a guess, as is the place of the gate.
// 3D made with: Claude Opus 5.6
import { Front, frame, rnd } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { st, STEEL, DARK, WOOD } from '../../../src/world/sheds.js';
import { textWidth, letters, neon } from '../../../src/world/oldfront.js';
import { FINISH } from '../../../src/world/site.js';
import data from './granville-island-lanes.json' with { type: 'json' };

export const at = { x: -985, y: -1480, radius: 260 };
const RAIL = st('#8c8580', { r: .38, m: .75 }), GROOVE = st('#3b3936', { r: .95 }), POST = st('#7a6248', { r: .95 }), YELLOW = st('#e0ac2b', { r: .6 }), PIPES = ['#2b62a5', '#2b62a5', '#2b62a5', '#c0392b', '#dba328'].map((c) => st(c, { r: .4, m: .15 }));
const STAVE = st('#7b5434', { r: .9 }), LEAF = [st('#4b7a3b', { r: 1 }), st('#6a8f45', { r: 1 })], BLOOM = ['#d8456a', '#e9bb3c', '#d6cdf0', '#e3703a'].map((c) => st(c, { r: .9 })), CONCRETE = st('#b3b0a7', { r: .9, finish: FINISH.formwork }), WHITE = st('#e8e8e2', { r: .5 }), NEON = st('#ff2c1a', { r: .4, glow: .6 }), GREEN = st('#2f7a56', { r: .9 }), BOARD = st('#2b3135', { r: .7 }), PALE = st('#f3efe2', { r: .7, glow: .3 });
const KERB = .15;

// Two rails and the dark groove beside each, flush with the blocks: `overlay` lays 15 cm higher beside a roadway, here there is no kerb.
const rails = (d, line) => { for (const e of [-.7175, .7175]) { const side = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * e, p[1] + (b[0] - a[0]) / l * e]; }); d.overlay(side, .19, GROOVE, .008 - KERB).overlay(side, .07, RAIL, .014 - KERB); } };

function row(d, x, y, a, n, id) {
  const c = Math.cos(a), s = Math.sin(a), g = d.terrain.ground(x, y), tone = PIPES[Math.floor(rnd(id, 3) * PIPES.length)], P = (i, h) => { const u = i * 3.6; return [x + c * u, y + s * u, (d.terrain.ground(x + c * u, y + s * u) + g) / 2 + h]; };
  for (let i = 0; i < n; i++) { const p = P(i, 0), h = 3.3 + rnd(id, i) * .25; d.rod([p[0], p[1], p[2] - .4], [p[0], p[1], p[2] + h], .15, POST, 8); d.solid([[p[0] - .15, p[1] - .15], [p[0] + .15, p[1] - .15], [p[0] + .15, p[1] + .15], [p[0] - .15, p[1] + .15]], p[2] + h); }
  // the pipe climbs and drops from post to post
  for (let i = 0; i < n - 1; i++) { const up = i % 2, b = P(i, up ? 3 : 2.45), e = P(i + 1, up ? 2.45 : 3); d.rod(b, e, .05, tone, 6); if (i % 3 === 1) d.rod(P(i, 3), P(i + 1, 3), .05, tone, 6); }
  for (let i = 1; i < n; i += 3) { const p = P(i, 2.75), q = [p[0] - s * .55, p[1] + c * .55]; d.rod(p, [...q, p[2] + .1], .025, DARK, 4).rod([...q, p[2] + .1], [...q, p[2] - .12], .11, DARK, 7); d.lamp(...q, p[2] - .1, 2.6, { reach: 7, power: .8 }); }
}
const barrel = (d, x, y, i) => { const z = d.terrain.ground(x, y); d.rod([x, y, z - .05], [x, y, z + .28], .29, STAVE, 9).rod([x, y, z + .28], [x, y, z + .56], .29, STAVE, 9).rod([x, y, z + .12], [x, y, z + .17], .3, DARK, 9).rod([x, y, z + .4], [x, y, z + .45], .3, DARK, 9); for (let k = 0; k < 7; k++) { const a = k * 2.4 + i, r = k ? .19 : 0, h = .16 + rnd(i, k) * .14; d.box(x + Math.cos(a) * r, y + Math.sin(a) * r, z + .54, .2, .2, h, k % 3 ? LEAF[k % 2] : BLOOM[i % 4], a); } };
const bollard = (d, x, y) => { const z = d.terrain.ground(x, y); d.rod([x, y, z - .1], [x, y, z + .92], .085, YELLOW, 9); d.solid([[x - .09, y - .09], [x + .09, y - .09], [x + .09, y + .09], [x - .09, y + .09]], z + .9); };
const around = (x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * l / 2 * c - j * w / 2 * s, y + i * l / 2 * s + j * w / 2 * c]); };
const table = (d, x, y, a) => { const z = d.terrain.ground(x, y), c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + u * c - v * s, y + u * s + v * c]; for (const v of [-.29, 0, .29]) d.box(...p(0, v), z + .71, 1.8, .26, .045, WOOD, a); for (const v of [-.72, .72]) d.box(...p(0, v), z + .42, 1.8, .26, .045, WOOD, a); for (const u of [-.6, .6]) { d.box(...p(u, 0), z + .36, .07, 1.5, .06, WOOD, a); for (const e of [-1, 1]) d.rod([...p(u, .55 * e), z], [...p(u, .16 * e), z + .71], .045, WOOD, 4); } d.solid(around(x, y, a, 1.8, 1.7), z + .75); };
const bench = (d, x, y, a) => { const z = d.terrain.ground(x, y), c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + u * c - v * s, y + u * s + v * c]; for (const v of [-.14, .06]) d.box(...p(0, v), z + .43, 1.7, .17, .05, WOOD, a); for (const h of [.62, .8]) d.box(...p(0, .22), z + h, 1.7, .04, .13, WOOD, a); for (const u of [-.65, .65]) { d.box(...p(u, 0), z, .06, .4, .43, DARK, a); d.box(...p(u, .25), z, .05, .05, .92, DARK, a); } d.solid(around(x, y, a, 1.7, .5), z + .45); };
const rack = (d, x, y, a, tone) => { const z = d.terrain.ground(x, y), c = Math.cos(a), s = Math.sin(a); for (let i = -2; i <= 2; i++) { const p = [x + c * i * .75, y + s * i * .75], q = (v, h) => [p[0] - s * v, p[1] + c * v, z + h]; d.rod(q(-.35, 0), q(-.35, .72), .028, tone, 5).rod(q(.35, 0), q(.35, .72), .028, tone, 5).rod(q(-.35, .72), q(0, .88), .028, tone, 5).rod(q(0, .88), q(.35, .72), .028, tone, 5); } };

// The gate: two pairs of concrete columns with haunches, a white steel truss that rises to a gable, and the name in red tubes.
function gate(d, D, { x, y, a, w }) {
  const n = [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)], f = frame([x + n[0] * w / 2, y + n[1] * w / 2], [x - n[0] * w / 2, y - n[1] * w / 2]), z = Math.min(...[0, w].map((u) => d.terrain.ground(...f(u, 0).slice(0, 2)))), lo = z + 5.6, hi = z + 9.6, m = w / 2;
  for (const u of [0, w]) { const [cx, cy] = f(u, 0); d.box(cx, cy, z - .5, .85, .85, lo - z + .5, CONCRETE, f.a); d.solid(around(cx, cy, f.a, .85, .85), lo); for (let k = 0; k < 4; k++) { const q = f(u + (u ? -1 : 1) * (.42 + k * .22), 0); d.box(q[0], q[1], lo - .9 + k * .22, .24, .7, .9 - k * .22, CONCRETE, f.a); } }
  const top = (u) => lo + .5 + (hi - lo - .5) * (1 - Math.abs(u - m) / m), N = 12; for (const e of [-.35, .35]) { d.rod(f(-.3, lo + .1, e), f(w + .3, lo + .1, e), .09, WHITE, 7).rod(f(-.3, lo + .4, e), f(m, hi, e), .09, WHITE, 7).rod(f(m, hi, e), f(w + .3, lo + .4, e), .09, WHITE, 7); for (let k = 0; k <= N; k++) { const u = w * k / N; d.rod(f(u, lo + .1, e), f(u, top(u), e), .045, WHITE, 5); if (k < N) { const v = w * (k + 1) / N, up = k < N / 2; d.rod(f(u, up ? lo + .1 : top(u), e), f(v, up ? top(v) : lo + .1, e), .04, WHITE, 5); } } } for (let k = 0; k <= N; k += 2) { const u = w * k / N; d.rod(f(u, top(u), -.35), f(u, top(u), .35), .04, WHITE, 5).rod(f(u, lo + .1, -.35), f(u, lo + .1, .35), .04, WHITE, 5); }
  // readable from both sides
  const g = frame(f(w, 0).slice(0, 2), f(0, 0).slice(0, 2)); for (const q of [f, g]) { D.block(q, m - textWidth('GRANVILLE', 1.05) / 2 - .35, lo + 1.6, m + textWidth('GRANVILLE', 1.05) / 2 + .35, lo + 2.95, .37, .41, BOARD).block(q, m - textWidth('ISLAND', 1.05) / 2 - .35, lo + .24, m + textWidth('ISLAND', 1.05) / 2 + .35, lo + 1.6, .37, .41, BOARD); neon(d, (u, h) => q(u, h, .5), 'GRANVILLE', m - textWidth('GRANVILLE', 1.05) / 2, lo + 1.75, 1.05, NEON); neon(d, (u, h) => q(u, h, .5), 'ISLAND', m - textWidth('ISLAND', 1.05) / 2, lo + .42, 1.05, NEON); D.block(q, m - 3.4, lo - .72, m + 3.4, lo - .02, .4, .44, GREEN); letters(D, q, 'MARKET AND ARTS', m - textWidth('MARKET AND ARTS', .4) / 2, lo - .57, .4, .47, PALE, 1.5); }
}

export function build(s) {
  const { rows, barrels, bollards, tables, benches, racks, rails: lines } = data;
  visited(s, [-1030, -1520], 330, [
    (d) => rows.forEach(([x, y, a, n], i) => row(d, x, y, a, n, i)), (d) => { barrels.forEach(([x, y], i) => barrel(d, x, y, i)); bollards.forEach(([x, y]) => bollard(d, x, y)); tables.forEach((t) => table(d, ...t)); }, (d) => benches.forEach((t) => bench(d, ...t)),
    (d) => racks.forEach((t, i) => rack(d, ...t, [STEEL, PIPES[0], YELLOW][i % 3])), (d) => lines.forEach((l) => rails(d, l)), (d) => { const D = new Front(d); gate(d, D, data.gate); D.done(); },
  ], { solid: true });
}
