// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The low restaurant on the corner of Broadway and Ash Street, 575 West Broadway: a flat black roof on beams that stick out of its edge,
// big letters of steel on the canopy, a corner of black gridded glass, a patio behind a screen of woven metal. A pizza place next door.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Order and look of the parts along both streets: street
// photos on Mapillary, 2021 to 2024. Looked at, none is in here. Guesses: heights (counted in doors and people), the rooms, the back wall.
// Both names are our own jokes.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { alu, board, chrome, dining, flat, glass, iron, leather, panes, sign, standing, title, titleWidth, wood } from './parts/dining.js';

export const at = { x: 277, y: -2347, radius: 400 };

// u runs east along Broadway from the corner with Ash, v north, away from Broadway
const O = [261.7, -2356.4], E = [.99966, -.026], TURN = Math.atan2(E[1], E[0]), p = (u, v, z) => [O[0] + u * E[0] - v * E[1], O[1] + u * E[1] + v * E[0], z], xy = (u, v) => p(u, v).slice(0, 2), F = (a, b) => frame(xy(...a), xy(...b)), D = dining(p, TURN);
const L = 30.8, W = 18.8, SHOP = 24.4, IN = 3.1, SIDE = 3.7;      // length and depth of the roof, where the shop next door begins, how far the patios reach in from Broadway and from Ash
const black = { c: '#232427', r: .6, m: .2 }, frameSt = { c: '#17191b', r: .5, m: .3 }, felt = { c: '#4a4b4c', r: .95 }, cedar = { c: '#a8683a', r: .7, glow: .05, finish: FINISH.boards }, soffit = { c: '#8a5835', r: .7, glow: .12, finish: FINISH.slats, run: TURN }, ledge = { c: '#7d6f60', r: .95, finish: FINISH.ashlar }, plinth = { c: '#45484b', r: .9, finish: FINISH.concrete }, deck = { c: '#5b5d5e', r: .85, finish: FINISH.slabs }, floor = { c: '#3a3633', r: .6, glow: .03, finish: FINISH.boards }, plaster = { c: '#6f6a62', r: .9, finish: FINISH.concrete }, wire = { c: '#1c1e20', r: .5, m: .5 }, brass = { c: '#c29a52', r: .35, m: .5, glow: .35 }, warm = { c: '#ffdca6', r: .4, glow: 1 }, clear = { c: '#c3cccb', r: .1 }, walnut = { c: '#6e452a', r: .7, glow: .1, finish: FINISH.boards }, booth = { c: '#5a2f22', r: .55 }, silver = { c: '#d9dcdb', r: .3, m: .5, glow: .3 }, green = { c: '#4f7a3c', r: .7 }, cream = { c: '#e9e0cc', r: .8, glow: .12 };
const Z = 25.42, HEAD = Z + 2.75, CANOPY = Z + 3.05, EAVE = Z + 4.15, TOP = Z + 4.75;

function roof(s) {
  const o = [[-.7, -.7], [L, -.7], [L, W], [-.7, W]]; s.prism(o.map((q) => xy(...q)), EAVE, TOP, black, { top: felt }); s.face(o.map((q) => p(...q, EAVE - .01)), soffit, false); s.prism([[-.7, -.7], [L, -.7], [L, -.45], [-.7, -.45]].map((q) => xy(...q)), TOP, TOP + .18, black); s.prism([[-.7, -.45], [-.45, -.45], [-.45, W], [-.7, W]].map((q) => xy(...q)), TOP, TOP + .18, black);
  // beams stick out of the edge on both streets
  for (let u = .6; u < SHOP; u += 1.7) D.put(s, u, -.95, EAVE + .12, .16, .6, .3, black); for (let v = 1.2; v < W; v += 1.7) D.put(s, -.95, v, EAVE + .12, .6, .16, .3, black);
  // machines behind a screen
  D.put(s, 14, 11.5, TOP, 9, 4.6, 1.5, { c: '#7f8486', r: .7, m: .2, finish: FINISH.ribs }); D.put(s, 23, 13.6, TOP, 1.8, 1.8, 1, alu); D.put(s, 27.5, 9, TOP, 2.2, 1.4, .9, alu);
  // the canopy over the sidewalk: a black channel with small lamps in its belly, a band of cedar above it at the corner
  s.prism([[-1.5, -1.7], [12.9, -1.7], [12.9, 0], [-1.5, 0]].map((q) => xy(...q)), CANOPY, CANOPY + .28, black, { top: felt }); s.prism([[-1.5, 0], [-.02, 0], [-.02, W], [-1.5, W]].map((q) => xy(...q)), CANOPY, CANOPY + .28, black, { top: felt }); s.face([p(-1.45, -1.65, CANOPY - .006), p(12.85, -1.65, CANOPY - .006), p(12.85, 0, CANOPY - .006), p(-1.45, 0, CANOPY - .006)], soffit, false);
  const f = F([0, 0], [L, 0]), g = F([0, W], [0, 0]); flat(s, f, 0, 12.9, CANOPY + .28, EAVE, cedar, .02); flat(s, g, 0, g.l, CANOPY + .28, EAVE, cedar, .02); standing(s, xy(-1.2, -1.55), xy(12, -1.55), .3, CANOPY + .3, .78, silver, .12);
}

// panes of black steel with level bars, as at an old workshop
function front(s) {
  const f = F([0, 0], [L, 0]), low = Z - .5;
  panes(s, f, 0, 3.9, Z + .1, CANOPY, 4, [Z + .7, Z + 1.2, Z + 1.7, Z + 2.2, HEAD], frameSt, .035); const g = F([0, 3.1], [0, 0]); panes(s, g, 0, g.l, Z + .1, CANOPY, 3, [Z + .7, Z + 1.2, Z + 1.7, Z + 2.2, HEAD], frameSt, .035); flat(s, f, 0, 3.9, low, Z + .12, black, .02); flat(s, g, 0, g.l, low - .3, Z + .12, black, .02);
  // a dark door with one tall pane, then two wide windows over boxes of green, a pier of brown stone with a lantern
  flat(s, f, 3.9, 5.2, low, CANOPY, black); s.panel(f(4.2, Z + .25, .03), f(4.9, Z + .25, .03), f(4.9, Z + 2.15, .03), f(4.2, Z + 2.15, .03), glass, s.glass); s.rod(f(5, Z + .7, .09), f(5, Z + 1.6, .09), .02, chrome, 5);
  flat(s, f, 5.2, 11.4, low, Z + .5, plinth); flat(s, f, 5.2, 11.4, HEAD, CANOPY, black); panes(s, f, 5.2, 8.2, Z + .5, HEAD, 2, [], frameSt, .05); panes(s, f, 8.4, 11.4, Z + .5, HEAD, 2, [], frameSt, .05); flat(s, f, 8.2, 8.4, Z, HEAD, black);
  s.prism([[11.4, -.25], [12.9, -.25], [12.9, IN], [11.4, IN]].map((q) => xy(...q)), low, EAVE, ledge); s.box(...p(12.15, -.36, Z + 1.75), .2, .2, .42, brass, TURN); s.box(...p(12.15, -.36, Z + 2.17), .26, .26, .05, frameSt, TURN);
  // the way to the patio below a dark board with the name, then the back wall of the patio: folding panes, open to the room behind
  s.prism([[12.9, -.35], [SHOP, -.35], [SHOP, -.02], [12.9, -.02]].map((q) => xy(...q)), CANOPY - .1, EAVE, black); title(s, xy(12.9, -.35), xy(SHOP, -.35), .4, CANOPY + .22, .36, sign);
  const b = F([12.9, IN], [SHOP, IN]); panes(s, b, 0, b.l, Z, EAVE, 9, [HEAD], frameSt, .04); const c = F([SIDE, W - 3], [SIDE, IN]); panes(s, c, 0, c.l, Z, EAVE, 9, [HEAD], frameSt, .04); const e = F([0, IN], [SIDE, IN]); panes(s, e, 0, e.l, Z, EAVE, 3, [HEAD], frameSt, .04);
  // the shop next door, the plain walls to the lane and to the neighbour
  flat(s, f, SHOP, L, low, Z + .55, green); flat(s, f, SHOP, L, HEAD + .1, EAVE, { c: '#2f5a34', r: .6 }, .02); panes(s, f, SHOP + .15, 28.4, Z + .55, HEAD + .1, 3, [], frameSt, .04); panes(s, f, 28.4, L - .1, Z + .08, HEAD + .1, 2, [Z + 2.15], frameSt, .04); flat(s, f, 28.4, L, low, Z + .56, green, -.02); board(s, f, 'TEMPO TANTRUM', (SHOP + L) / 2, HEAD + .52, .42, sign, .06);
  const n = F([L, W], [0, W]), r = F([L, 0], [L, W]); s.panel(n(0, 22), n(n.l, 22), n(n.l, EAVE), n(0, EAVE), plaster); s.panel(r(0, 22), r(r.l, 22), r(r.l, EAVE), r(0, EAVE), plaster); for (const u of [3, 11, 19]) flat(s, n, u, u + 1.1, s.height(n(u, 0, .5).slice(0, 2)) - .1, s.height(n(u, 0, .5).slice(0, 2)) + 2.1, black, .03); flat(s, n, 24, 27.4, s.height(n(25, 0, .5).slice(0, 2)) - .1, s.height(n(25, 0, .5).slice(0, 2)) + 2.7, alu, .03);
  const w = F([0, W], [0, W - 3]), m = F([0, W - 3], [SIDE, W - 3]); s.panel(w(0, 22), w(w.l, 22), w(w.l, EAVE), w(0, EAVE), ledge); s.panel(m(0, Z), m(m.l, Z), m(m.l, EAVE), m(0, EAVE), ledge);
  s.solid([[3.9, 0], [12.9, 0], [12.9, IN], [SHOP, IN], [SHOP, 0], [L, 0], [L, W], [0, W], [0, W - 3], [SIDE, W - 3], [SIDE, IN], [0, IN], [0, 0], [3.9, 0]].map((q) => xy(...q)), EAVE, false); s.roofs.push(TOP, 1, 4, ...[[-.7, -.7], [L, -.7], [L, W], [-.7, W]].flatMap((q) => xy(...q)), 0);
}

// Both patios stand on a dark plinth under the roof, with posts, a screen of bent wire, clear curtains and lamps.
function patio(s) {
  s.prism([[13, -.3], [SHOP, -.3], [SHOP, IN], [13, IN]].map((q) => xy(...q)), Z - .8, Z, plinth, { top: deck, solid: false }); s.prism([[-.1, IN], [SIDE, IN], [SIDE, W - 3], [-.1, W - 3]].map((q) => xy(...q)), 22.5, Z, ledge, { top: deck, solid: false });
  const south = F([14.7, -.2], [SHOP, -.2]), west = F([0, W - 3], [0, IN]);
  for (const [f, n] of [[south, 4], [west, 5]]) {
    for (let i = 0; i <= n; i++) s.box(...f(f.l * i / n, Z), .12, .12, EAVE - Z, black, f.a); s.box(...f(f.l / 2, Z + 1.06), f.l, .1, .07, black, f.a); s.box(...f(f.l / 2, Z + .06), f.l, .06, .05, black, f.a);
    for (let i = 0; i < n; i++) s.panel(f(f.l * i / n + .1, Z + 1.13, -.06), f(f.l * (i + 1) / n - .1, Z + 1.13, -.06), f(f.l * (i + 1) / n - .1, EAVE - .15, -.06), f(f.l * i / n + .1, EAVE - .15, -.06), clear, s.thin); s.walls.push(...f(0, 0).slice(0, 2), ...f(f.l, 0).slice(0, 2), Z + 1.13);
  }
  for (const q of [[[SHOP, 0], [SHOP, -.14]], [[SHOP, -.14], [SHOP, 0]]]) flat(s, F(...q), 0, .14, Z, EAVE, black);      // between the last post and the wall of the shop next door
  for (const x of [18, 21, 24]) s.rod(p(x - 1, IN - .05, EAVE - .1), p(x - 1, -.2, EAVE - .1), .05, black, 4);
  // boxes with a hedge along the sidewalk, in front of the windows and in front of the screen
  const q = (u) => s.height(xy(u, -.6)); D.planter(s, 5.3, -.75, 8.1, -.15, q(6), .5, black, .4); D.planter(s, 8.5, -.75, 11.3, -.15, q(9), .5, black, .4); D.planter(s, 15, -.85, SHOP - .1, -.35, q(20), .42, plinth, .42); s.rails.push(...xy(5.3, -.75), ...xy(11.3, -.75), Z + .6, Z - .4, ...xy(15, -.85), ...xy(SHOP, -.85), Z + .6, Z - .4);
}
const TABLES = [...[15.9, 17.9, 19.9, 21.9, 23.5].map((u) => [u, 1.45, 0]), ...[4.7, 6.9, 9.1, 11.3, 13.5].map((v) => [1.7, v, 1])];
function outside(s) {
  // wire scribbled across a frame, three strands to a field
  for (const [f, n] of [[F([14.7, -.2], [SHOP, -.2]), 4], [F([0, W - 3], [0, IN]), 5]]) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = f.l * i / n + .06, w = f.l / n - .12, m = 13, at = (j) => { const t = j / m; return f(a + w * Math.min(1, Math.max(0, t + .11 * Math.sin(j * 2.1 + k * 1.7 + i))), Z + .58 + .44 * Math.sin(j * (1.9 + k * .23) + k * 1.3 + i * 2.2), .01 * (k - 1.5)); }; for (let j = 0; j < m; j++) s.rod(at(j), at(j + 1), .012, wire, 3, true); }
  TABLES.forEach(([u, v, a], i) => D.four(s, u, v, Z, { id: i, a: a ? Math.PI / 2 : 0, seat: i % 2 ? alu : leather, l: 1 })); for (const [u, v] of [[14.4, 2.5], [22.9, 2.6], [.7, 8], [.7, 12.4]]) D.heater(s, u, v, Z); for (const u of [16.8, 20.8]) D.shade(s, u, .35, Z, { folded: true, h: 2.7 });
  // leaves on the rail of the pizza place, hoops for bicycles on the sidewalk
  for (let i = 0; i < 9; i++) { const u = SHOP + .5 + i * .42; s.rod(p(u, -.9, Z - .3), p(u + .2, -.9, Z + .6), .02, green, 4); s.rod(p(u + .4, -.9, Z - .3), p(u + .2, -.9, Z + .6), .02, green, 4); } s.rod(p(SHOP + .4, -.9, Z + .62), p(SHOP + 4.4, -.9, Z + .62), .025, green, 5);
  for (const u of [6.4, 7.6, 8.8]) { const q = (d, h) => { const [x, y] = xy(u + d, -4.4); return [x, y, s.height([x, y]) + h]; }; s.rod(q(-.35, 0), q(-.35, .8), .025, iron, 6); s.rod(q(.35, 0), q(.35, .8), .025, iron, 6); s.rod(q(-.35, .8), q(.35, .8), .025, iron, 6); }
}

// what one sees through the glass
function room(s) {
  const poly = [[.1, .1], [12.9, .1], [12.9, IN], [SHOP, IN], [SHOP, 12], [SIDE, 12], [SIDE, IN], [.1, IN]]; s.face(poly.map((q) => p(...q, Z + .02)), floor); flat(s, F([SHOP, 12], [SIDE, 12]), 0, SHOP - SIDE, Z, EAVE, walnut); s.panel(...((f) => [f(0, Z), f(f.l, Z), f(f.l, EAVE), f(0, EAVE)])(F([SIDE, 12], [SHOP, 12])), walnut); s.panel(...((f) => [f(0, Z), f(f.l, Z), f(f.l, EAVE), f(0, EAVE)])(F([SHOP, 12], [SHOP, 0])), walnut);
  D.put(s, 14, 9.6, Z, 9, .7, 1.08, ledge); D.put(s, 14, 9.55, Z + 1.08, 9.3, .9, .06, frameSt); D.rack(s, 10.5, 11.8, Z + 1.15, 7, 1);
  s.face([[SHOP + .05, .1], [L - .1, .1], [L - .1, 8], [SHOP + .05, 8]].map((q) => p(...q, Z + .02)), deck); for (const [a, b] of [[[SHOP + .05, 8], [L - .1, 8]], [[L - .1, 8], [L - .1, 0]], [[SHOP + .05, 0], [SHOP + .05, 8]]]) { const f = F(a, b); flat(s, f, 0, f.l, Z, EAVE, cream); } D.put(s, 27.5, 5.6, Z, 4.4, .7, 1.1, green); D.put(s, 27.5, 7.3, Z, 1.5, 1.1, 1.5, booth);
  for (const [u, v] of [[2, 1.6], [6.5, 1.8], [9.8, 1.8], [6.5, 5.5], [9.8, 5.5], [14, 5.5], [18, 5.5], [22, 5.5], [26, 2.5], [29, 2.5]]) { const [x, y] = p(u, v); s.kit.cyl(.16, .3, .26, 12, frameSt, x, Z + 2.45, -y); s.kit.ball(.1, warm, x, Z + 2.34, -y, 8); s.rod([x, y, Z + 2.55], [x, y, EAVE], .01, iron, 3, true); }
  for (const [u, v] of [[16, 1.4], [19, 1.4], [22, 1.4], [1.8, 5], [1.8, 8.5], [1.8, 12], [1, -1], [4, -1], [7, -1], [10, -1]]) { const [x, y] = p(u, v); s.kit.box(.16, .03, .16, warm, x, (v < 0 ? CANOPY : EAVE) - .03, -y); }
}
function guests(s) {
  for (const [i, u] of [6.6, 9.9].entries()) for (const v of [2, 5.6]) { D.put(s, u, v + .75, Z, 2, .14, 1.1, booth); D.put(s, u, v + .4, Z, 1.9, .5, .46, booth); D.four(s, u, v - .5, Z, { id: i + v, l: 1.3 }); } for (let i = 0; i < 5; i++) D.four(s, 13.6 + i * 2.4, 5.4, Z, { id: 30 + i }); for (let i = 0; i < 9; i++) { const u = 10 + i; D.put(s, u, 8.75, Z + .74, .4, .4, .05, leather); s.rod(p(u, 8.75, Z), p(u, 8.75, Z + .74), .03, iron, 5, true); } D.bottles(s, 10.5, 11.8, Z + 1.18, 7, 1); D.four(s, 26.4, 2.2, Z, { id: 50 }); D.put(s, 2, 2.2, Z, 1.6, .5, 1.1, walnut);
}

export function build(s) {
  roof(s); front(s); patio(s); room(s); for (const [u, v] of [[2, -1.2], [8, -1.2], [16.5, 1.3], [21.5, 1.3], [1.8, 6], [1.8, 12]]) s.lamp(...p(u, v, v < 0 ? CANOPY - .1 : EAVE - .1), 3, { reach: 7, power: .6, glow: false });
  visited(s, xy(12, 4), 120, [outside, guests]);
}
