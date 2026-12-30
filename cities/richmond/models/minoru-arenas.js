// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Minoru Arenas, 7551 Minoru Gate: two ice rinks under dark pitched roofs with a blue gable, the covered walk before them and the two
// green gateways with their glass roofs. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan of 2016, the same in the provincial scan of 2024: both roofs with their ridges and slopes, the
// lower roofs, the covered walk (5.6 m) and the gateways. Outline: OpenStreetMap by way of Overture Maps, release 2026-12-16.
// From photos on Wikimedia Commons, taken 2006-05-01 and 2014-04-09 (links in ../landmarks.json): tan walls with upright fins, blue
// edges and gable with its lattice, pale split stone beside blue framed windows, the entrance, the letters, dark brown roofs.
// Guesses: all colours, the number of columns and fins, all of the back, the height of the ground floor. The photo of the front is
// from 2006, so newer paint or signs are not known. The banner on the wall is left out.
import { FINISH } from '../../../src/world/site.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { every, mix } from '../../../src/world/station.js';

export const at = { x: -320, y: -155, radius: 62 };

const tan = { c: '#c8b08f', r: .9 }, pier = { c: '#d0bb9d', r: .9 }, blue = { c: '#2c63a6', r: .7, finish: FINISH.boards }, edge = { c: '#2f69b0', r: .6 }, roof = { c: '#4b4038', r: .95, finish: FINISH.shingles, run: Math.PI / 2 }, tar = { c: '#6d6760', r: .97 }, split = { c: '#c9c1a9', r: .95, finish: FINISH.rough };
const green = { c: '#6f978d', r: .6, m: .1 }, pale = { c: '#a9c3bd' }, soffit = { c: '#9b8f7f', r: .9 }, concrete = { c: '#a7a39a', r: .92, finish: FINISH.concrete }, white = { c: '#eef0ee', r: .5 }, pane = { c: '#3a474c', r: .12, m: .1 }, lit = { c: '#3a474c', r: .12, glow: .3 };
const G = 2.2, WALK = 5.6;

const front = (s, a, b, z0, z1, m, d = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / L * d, y = -(b[0] - a[0]) / L * d, h = (z, i) => Array.isArray(z) ? z[i] : z; s.panel([a[0] + x, a[1] + y, h(z0, 0)], [b[0] + x, b[1] + y, h(z0, 1)], [b[0] + x, b[1] + y, h(z1, 1)], [a[0] + x, a[1] + y, h(z1, 0)], m); };
const block = (s, x0, x1, y0, y1, z0, z1, m) => s.box((x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, z1 - z0, m);
const write = (s, t, x, y, z, h, m) => letters({ quad: (a, b, c, d, st) => s.panel(a, b, c, d, st) }, (u, v, d) => [x + u, y - d, z + v], t, 0, 0, h, .03, m);

export function build(s) { east(s); west(s); between(s); walk(s); for (const [x0, x1] of [[-329.6, -319.3], [-292.4, -282.2]]) gateway(s, x0, x1); }

// the larger rink: a steep roof on a wide lower one, whose south end is open towards a blue gable
const RIDGE = [-303, 16.35], high = (x) => RIDGE[1] - Math.abs(x - RIDGE[0]) * .405;
function east(s) {
  const X = [-323.7, -281.2], Y = [-199.3, -122], N = -128.8, S = -192.6, x0 = -319.2, x1 = -286.8, e0 = 8.75, e1 = 8.6;
  for (const [a, b, z] of [[x0, RIDGE[0], 1], [RIDGE[0], x1, 1]]) s.slab([[a, S - .9, high(a)], [b, S - .9, high(b)], [b, N + .6, high(b)], [a, N + .6, high(a)]], .35 * z, { top: roof, edge, under: soffit }); s.rod([RIDGE[0], S - .9, RIDGE[1]], [RIDGE[0], N + .6, RIDGE[1]], .12, tar, 5);
  // the lower roof all round it, falling outwards
  const inner = [[x0, S], [x1, S], [x1, N], [x0, N]], outer = [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]], zi = [9.85, 9.8, 9.8, 9.85], zo = [e0, e1, e1, e0]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.panel([...outer[i], zo[i]], [...outer[j], zo[j]], [...inner[j], zi[j]], [...inner[i], zi[i]], roof); front(s, outer[i], outer[j], [zo[i] - .5, zo[j] - .5], [zo[i] + .04, zo[j] + .04], edge, .06); front(s, outer[i], outer[j], 1.3, [zo[i] - .5, zo[j] - .5], tan); } s.solid(outer, 9.5);
  // the gables: tan with blue boards along the slopes, and a lattice of blue slats in the middle of the south one
  for (const [y, o, m] of [[S, 1, tan], [N, -1, tan]]) { const p = [[x0 + .2, 9.7], [x1 - .2, 9.7], [RIDGE[0], high(RIDGE[0]) - .35]].map(([x, z]) => [x, y, z]); s.panel(...(o > 0 ? [p[0], p[1], p[2], p[2]] : [p[1], p[0], p[2], p[2]]), m); }
  const y = S - .05; for (const [a, b] of [[x0, RIDGE[0]], [RIDGE[0], x1]]) s.panel([a, y, high(a) - 1.35], [b, y, high(b) - 1.35], [b, y, high(b) - .3], [a, y, high(a) - .3], blue); s.panel([x0, y, 9.7], [x1, y, 9.7], [x1, y, 10.15], [x0, y, 10.15], edge);
  s.panel([-307.2, y - .02, 10.1], [-298.8, y - .02, 10.1], [-298.8, y - .02, 14.3], [-307.2, y - .02, 14.3], { c: '#244f86', r: .8 }); for (const x of every(-307.2, -298.8, .62)) block(s, x - .05, x + .05, y - .22, y - .04, 10.1, high(x) - .7, edge); for (const z of every(10.5, 14, .62)) block(s, -307.2, -298.8, y - .28, y - .2, z - .04, z + .04, edge);
  // upright fins along the walls, blue boards between them at the corners
  for (const [a, b, n] of [[-292.4, -284.4, 9], [-322.6, -319.2, 3]]) for (const x of every(a, b, (b - a) / n)) block(s, x - .13, x + .13, Y[0] - .75, Y[0], WALK + .2, 8.15, pier); for (const [a, b] of [[-284.1, -281.3], [-323.6, -318.4]]) front(s, [a, Y[0]], [b, Y[0]], WALK + .3, 8.1, blue, .03);
  for (const y of every(Y[0] + .5, Y[1] - .5, 3.6)) { block(s, X[1], X[1] + .55, y - .2, y + .2, 1.4, 8.1, pier); block(s, X[0] - .5, X[0], y - .2, y + .2, 1.4, 8.2, pier); }
  // the plain wall that stands forward in the middle, with the letters in its corner
  const P = [[-318.3, Y[0]], [-318.3, -203.2], [-292.9, -203.2], [-292.9, Y[0]]]; s.prism(P, WALK, 8.45, tan, { solid: true, top: tar }); for (let i = 0; i < 3; i++) front(s, P[i], P[i + 1], 7.95, 8.5, edge, .06);
  s.panel([-296.6, -203.26, 6.9], [-293.4, -203.26, 6.9], [-293.4, -203.26, 7.8], [-296.6, -203.26, 7.8], { c: '#d9dcd6', r: .7 }); for (const [t, z] of [['MINORU', 7.42], ['ARENAS', 7.02]]) write(s, t, -295 - textWidth(t, .28) / 2, -203.28, z, .28, edge);
}
// the smaller rink to the west
function west(s) {
  const X = [-359.3, -326.2], Y = [-175.2, -110.1], R = [-343.3, 13.05], z = (x) => R[1] - Math.abs(x - R[0]) * .335; for (const [a, b] of [[X[0] - .5, R[0]], [R[0], X[1] + .3]]) s.slab([[a, Y[0] - .5, z(a)], [b, Y[0] - .5, z(b)], [b, Y[1] + .5, z(b)], [a, Y[1] + .5, z(a)]], .35, { top: roof, edge, under: soffit }); s.rod([R[0], Y[0] - .5, R[1]], [R[0], Y[1] + .5, R[1]], .12, tar, 5);
  const P = [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]]; s.solid(P, 9); for (const [i, h] of [[1, z(X[1]) - .3], [3, z(X[0]) - .3]]) front(s, P[i], P[(i + 1) % 4], 1, h, tan); for (const [a, b] of [[P[0], P[1]], [P[2], P[3]]]) { const m = [R[0], a[1]]; for (const [p, q] of [[a, m], [m, b]]) { front(s, p, q, 1, [z(p[0]) - 1.6, z(q[0]) - 1.6], tan); front(s, p, q, [z(p[0]) - 1.6, z(q[0]) - 1.6], [z(p[0]) - .3, z(q[0]) - .3], blue); } }
  for (const y of every(Y[0] + .6, Y[1] - .6, 5.3)) block(s, X[0] - .5, X[0], y - .22, y + .22, .9, z(X[0]) - .35, pier); s.box(-347.6, Y[0] - .9, 4.75, 11, 1.8, .22, edge); for (const x of [-350.5, -346]) front(s, [x, Y[0]], [x + 1.9, Y[0]], 1.7, 3.95, { c: '#54606a', r: .6 }, .05);
}
// the low part between them, whose west front goes back in steps: pale split stone, and windows in blue frames that look south-west
const STEPS = [[-340.8, -175.2], [-340.9, -177.7], [-339.2, -177.7], [-339.2, -180.7], [-337.7, -180.7], [-337.8, -183.8], [-336.4, -183.8], [-336.4, -186.9], [-335, -186.9], [-335, -190], [-333.8, -190.1], [-333.9, -200.2], [-329.7, -200.2], [-329.7, -199.2], [-323.7, -199.2], [-323.7, -175.2]];
function between(s) {
  s.face(STEPS.map((p) => [...p, 6.7]), tar); s.solid(STEPS, 6.7); for (let i = 0; i < 14; i++) { const [a, b] = [STEPS[i], STEPS[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), glazed = Math.abs(a[1] - b[1]) > 2 && i < 10; if (i === 13) continue;
    if (!glazed) { front(s, a, b, 1, 6.85, split); continue; } front(s, a, b, 1, 2.7, blue); s.windows([...a, 2.7], [...b, 2.7], [...b, 5.6], [...a, 5.6], pane, { lit, share: .4, bay: 4, id: i }); front(s, a, b, 5.6, 6.85, blue); for (let k = 0; k <= 4; k++) { const p = [mix(a[0], b[0], k / 4), mix(a[1], b[1], k / 4)]; s.rod([...p, 2.7], [...p, 5.6], .04, edge, 4); } for (const z of [2.72, 3.3, 5.58]) s.rod([...a, z], [...b, z], .04, edge, 4); void L; }
  // the board beside the entrance
  block(s, -333.4, -330.2, -200.42, -200.2, 4.3, 6.35, edge); s.panel([-333.25, -200.44, 4.45], [-330.35, -200.44, 4.45], [-330.35, -200.44, 5.8], [-333.25, -200.44, 5.8], { c: '#dfe0d6', r: .5, glow: .1 }); write(s, 'MINORU ARENAS', -331.8 - textWidth('MINORU ARENAS', .27) / 2, -200.44, 5.92, .27, white); for (const z of [4.9, 5.35]) block(s, -333.25, -330.35, -200.46, -200.44, z - .01, z + .01, { c: '#8f918b', r: .8 });
  // the rooms at the north end
  const N = [[-334.4, -110.3], [-334.4, -103.7], [-321.5, -103.8], [-321.6, -114.7], [-323.7, -114.7], [-323.7, -127.4], [-326.2, -127.4], [-326.2, -110.3]].reverse(); s.prism(N, 1.2, 6.7, tan, { solid: true, top: tar }); for (let i = 0; i < N.length; i++) front(s, N[i], N[(i + 1) % N.length], 6.2, 6.75, edge, .05); s.face([[-326.2, -175.2], [-323.7, -175.2], [-323.7, -127], [-326.2, -127]].map((p) => [...p, 7.3]), tar);
}
// the covered walk along the south side: a flat roof with a blue edge on pairs of tan piers, the doors at its west end
function walk(s) {
  const x0 = -329.7, x1 = -282.7, y0 = -206.1, y1 = -199.2; s.prism([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], WALK - .55, WALK - .06, edge, { top: tar }); s.slab([[x0 - .1, y0 - .1, WALK], [x1 + .1, y0 - .1, WALK], [x1 + .1, y1, WALK], [x0 - .1, y1, WALK]], .12, { top: tar, edge: { c: '#3a3a3c', r: .8 } }); s.face([[x0 + .1, y0 + .1], [x1 - .1, y0 + .1], [x1 - .1, y1], [x0 + .1, y1]].map((p) => [...p, WALK - .57]), soffit, false);
  for (const x of every(x0 + 3.2, x1 - .7, 4.85)) for (const e of [-.62, .62]) { if (x + e > x1) continue; block(s, x + e - .24, x + e + .24, y0 + .35, y0 + .85, G - .7, WALK - .55, pier); }
  // glass doors below the board, plain wall and a few windows further along
  s.panel([-329.7, -199.3, 1.9], [-324, -199.3, 1.9], [-324, -199.3, WALK - .5], [-329.7, -199.3, WALK - .5], pane); for (const x of every(-329.6, -324.1, 1.38)) s.rod([x, -199.36, 1.9], [x, -199.36, WALK - .5], .05, edge, 4); for (const z of [4.3, 4.5]) s.rod([-329.7, -199.36, z], [-324, -199.36, z], .045, edge, 4); for (const x of [-314, -303, -293, -286]) { s.windows([x, -199.36, 3], [x + 3.2, -199.36, 3], [x + 3.2, -199.36, 4.6], [x, -199.36, 4.6], pane, { lit, share: .5, bay: 5, id: 40 - x }); for (const k of [0, 1.6, 3.2]) s.rod([x + k, -199.4, 3], [x + k, -199.4, 4.6], .035, edge, 4); }
  for (const x of [-326, -312, -298, -286]) s.lamp(x, -203, G, 2.8, { reach: 9, power: .6, glow: false });
}
// a gateway: two rows of green steel posts under a glass gable roof, the name on its beam and a rising sun of bars at either end
function gateway(s, x0, x1) {
  const y0 = -211.1, y1 = -208.1, m = (y0 + y1) / 2, base = 1.6, beam = 4.55, eave = 5.15, top = 6.62, A = every(x0 + .3, x1 - .3, 3.25);
  for (const y of [y0, y1]) { for (const x of A) { for (const e of [-.14, .14]) s.rod([x + e, y, base], [x + e, y, eave], .085, green, 6); s.box(x, y, beam - .08, .5, .16, .16, green); } for (const z of [beam, eave]) block(s, x0, x1, y - .08, y + .08, z - .1, z + .1, green); }
  for (const x of A) { for (const [a, b] of [[y0, m], [m, y1]]) s.rod([x, a, a === m ? top : eave], [x, b, b === m ? top : eave], .07, green, 5); s.rod([x, y0, eave], [x, y1, eave], .06, green, 5); s.rod([x, m, eave], [x, m, top], .05, green, 5); if (x === A[0] || x === A.at(-1)) for (let k = 1; k < 6; k++) { const t = Math.PI * k / 6; s.rod([x, m + Math.cos(t) * .35, eave + Math.sin(t) * .25], [x, m + Math.cos(t) * 1.05, eave + Math.sin(t) * .8], .035, green, 4); } }
  for (const [a, b, za, zb] of [[y0 - .35, m, eave - .18, top], [m, y1 + .35, top, eave - .18]]) { s.panel([x0 - .3, a, za + .06], [x1 + .3, a, za + .06], [x1 + .3, b, zb + .06], [x0 - .3, b, zb + .06], pale, s.glass); for (const x of every(x0 - .3, x1 + .3, .9)) s.rod([x, a, za + .08], [x, b, zb + .08], .025, green, 4); } s.rod([x0 - .3, m, top + .08], [x1 + .3, m, top + .08], .07, green, 6); for (const y of [y0 - .35, y1 + .35]) s.rod([x0 - .3, y, eave - .12], [x1 + .3, y, eave - .12], .06, green, 5);
  // two words, one on either side of the middle post
  const h = .42, mid = (x0 + x1) / 2; for (const [t, x] of [['MINORU', mid - 2.5], ['ARENAS', mid + 2.5]]) { letters({ quad: (a, b, c, d, st) => s.panel(a, b, c, d, st) }, (u, v, d) => [x + u, y0 - .1 - d, beam + .12 + v], t, -textWidth(t, h) / 2, 0, h * .95, .03, white); }
  for (const e of [x0 + .3, x1 - .3]) { s.box(e, m, 1.4, .9, 3.6, .95, concrete); s.solid([[e - .45, m - 1.8], [e + .45, m - 1.8], [e + .45, m + 1.8], [e - .45, m + 1.8]], 2.35); }
}
