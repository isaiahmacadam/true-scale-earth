// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Victory Square with its war memorial, and the old corner buildings that look at it: the red and yellow tower with the curved
// roof, the grey stone block with the cut corner, and the south side of Hastings. Outlines from OpenStreetMap, heights from the
// federal laser scan of 2016, colours and windows from photos where an entry in the .json says `seen`, otherwise a guess.
// The memorial: 9.1 m of pale granite, three sides, on three low steps, stone wreaths and a long sword, a half circle of lamps with round
// hoods behind it, 4.3 m high (Park Board lighting plan 2001; photos of 2006, 2012). It is a real memorial: nothing may be stood on.
// Estimated: the exact places of lamps, seat walls and rails. Shop names are invented. 3D made with: Claude Opus 5.6
import { rows } from '../../../src/world/oldfront.js';
import '../../../src/world/worn.js';
import { Front } from '../../../src/world/front.js';
import { later } from '../../../src/world/later.js';
import { FINISH } from '../../../src/world/site.js';
import data from './victory-square.json' with { type: 'json' };

const granite = { c: '#a8a59b', r: .85, finish: FINISH.concrete }, worn = { c: '#96938a', r: .9, finish: FINISH.concrete }, rough = { c: '#a39a8b', r: .95, finish: FINISH.rough }, post = { c: '#8b8f8e', r: .5, m: .3 }, hood = { c: '#6f7474', r: .45, m: .4 }, lit = { c: '#ffe9c4', r: .4, glow: 1.2 }, iron = { c: '#26352f', r: .6 };
const C = [805.6, -236.8], polar = (r, deg) => [C[0] + r * Math.cos(deg * Math.PI / 180), C[1] + r * Math.sin(deg * Math.PI / 180)];
export const at = { x: 845, y: -245, radius: 105 };

// a triangle with its corners cut off; one side faces the crossing of Hastings and Cambie
const look = 48, plan = (r, cut) => [0, 120, 240].flatMap((a) => { const [p, q] = [a + 60 + look - cut, a + 60 + look + cut]; return [polar(r, p), polar(r, q)]; });
const LAMPS = Array.from({ length: 11 }, (_, k) => polar(13.6, 150 + k * 14.5));                  // a half circle, "at attention"

// what counts at any distance: the stone to bump into and the light on the ground
function ground(s) { s.solid(plan(3.4, 17), s.terrain.ground(...C) + 9.1); for (const [x, y] of LAMPS) s.lamp(x, y, s.terrain.ground(x, y) + 3.9, 4, { reach: 7, power: .55, glow: false }); }

function memorial(s) {
  const F = new Front(s), z = s.terrain.ground(...C) + .12;
  const ring = (r, cut, h) => plan(r, cut).map(([x, y]) => [x, y, z + h]);
  const skin = (rings, st) => { for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; F.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], st); } F.flat(rings.at(-1), st); };
  for (const [r, h] of [[4.6, .17], [4.0, .34], [3.4, .51]]) F.prism(plan(r, 17), z - .4, z + h, worn, worn);
  skin([ring(2.75, 17, .5), ring(2.7, 17, 1.95), ring(2.25, 18, 2.1)], granite); skin([ring(2.2, 18, 2.05), ring(1.5, 20, 8.5), ring(1.35, 20, 8.75), ring(1.1, 20, 9.1)], granite);
  for (const a of [0, 120, 240]) {
    const [x, y] = polar(2.45, a + 60 + look); s.kit.ball(.3, granite, x, z + 1.98, -y, 9);                          // stone helmets on the corners
    const e = [Math.cos((a + look) * Math.PI / 180), Math.sin((a + look) * Math.PI / 180)], d = (h) => (2.2 - .7 * (h - 2.05) / 6.45) * Math.cos(41 * Math.PI / 180) + .1, on = (u, h, o = 0) => [C[0] + e[0] * (d(h) + o) - e[1] * u, C[1] + e[1] * (d(h) + o) + e[0] * u, z + h];
    if (a) { for (let k = 0; k < 18; k++) s.rod(on(Math.cos(k / 9 * Math.PI) * .52, 6.4 + Math.sin(k / 9 * Math.PI) * .52), on(Math.cos((k + 1) / 9 * Math.PI) * .52, 6.4 + Math.sin((k + 1) / 9 * Math.PI) * .52), .1, granite, 6); }
    else { s.rod(on(0, 2.9), on(0, 6.9), .07, granite, 6).rod(on(-.42, 6.1), on(.42, 6.1), .06, granite, 6); }                       // the long sword
    for (let k = -3; k < 4; k++) F.quad(on(k * .17 - .035, 7.75, .02), on(k * .17 + .035, 7.75, .02), on(k * .17 + .035, 8.25, .02), on(k * .17 - .035, 8.25, .02), hood);
  }
  // the half circle of lamps, "at attention"
  for (const [x, y] of LAMPS) { const g = s.terrain.ground(x, y); s.rod([x, y, g - .3], [x, y, g + 4.05], .055, post, 8); s.kit.cyl(.24, .05, .22, 12, hood, x, g + 4.22, -y).cyl(.31, .24, .05, 12, hood, x, g + 4.09, -y).cyl(.17, .17, .05, 10, lit, x, g + 4.04, -y); }
  // curved seat walls that hold the slope behind them, open where the stairs go up
  for (const [r, h, from, to] of [[15.2, .5, 168, 213], [15.2, .5, 233, 262], [17, .5, 172, 212], [17, .5, 234, 258]]) { const n = Math.round((to - from) / 5); for (let k = 0; k < n; k++) { const a = from + (to - from) * k / n, b = from + (to - from) * (k + 1) / n, p = [polar(r, a), polar(r + .6, a), polar(r + .6, b), polar(r, b)], g = Math.min(...p.map((q) => s.terrain.ground(...q))), top = s.terrain.ground(...polar(r + .6, (from + to) / 2)) + h; if (top - g < .15) continue; F.prism(p, g - .5, Math.max(top, g + .35), rough, worn); } }
  // low rails around the grass
  for (const [from, to] of [[62, 128], [282, 336]]) { const line = []; for (let a = from; a <= to; a += 8) { const [x, y] = polar(9.6, a); line.push([x, y, s.terrain.ground(x, y) + .02]); } for (let k = 0; k < line.length; k++) { const [x, y, g] = line[k]; s.rod([x, y, g - .2], [x, y, g + .5], .04, iron, 6); if (k) s.rod([line[k - 1][0], line[k - 1][1], line[k - 1][2] + .45], [x, y, g + .45], .03, iron, 6); } }
  F.done();
}

// from afar only the pale shaft on its steps
function shaft(s) { const F = new Front(s), z = s.terrain.ground(...C) + .12, at = (r) => [0, 120, 240].map((a) => polar(r, a + 60 + look)); F.prism(at(4.4), z - .4, z + .4, worn, worn); const a = at(2.4), b = at(1.3); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; F.quad([...a[i], z + .4], [...a[j], z + .4], [...b[j], z + 9.1], [...b[i], z + 9.1], granite); } F.done(); }

export const build = (s) => { ground(s); later(s, [{ at: [...C, 12], r: 18, far: shaft, near: memorial, fine() {} }]); return rows(s, data.buildings); };
