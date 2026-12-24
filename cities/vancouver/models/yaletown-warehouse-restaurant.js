// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The warehouse on the corner of Davie and Hamilton Street in Yaletown, 357 Davie Street: four storeys of dark red brick over a foot of
// grey stone. The restaurant on its ground floor has its patio on the old loading dock, below a canopy that rises towards the street.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Roof, parapet, both canopies, dock: federal laser scan, 2018.
// Looks: street photos on Mapillary, 2019 to 2024. Looked at, none is in here. Guesses: number and size of the windows upstairs, the
// front on Homer Street, the rooms. The names and the emblem are our own jokes. The dock itself: src/world/docks.js.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { alu, board, chrome, dining, flat, glass, iron, leather, panes, sign, title, titleWidth, wood } from './parts/dining.js';

export const at = { x: -130.5, y: -1042, radius: 400 };

// u runs along Hamilton Street from the corner with Davie (north-east), v into the block, up Davie Street
const O = [-126.2, -1063.4], E = [.709, .705], TURN = Math.atan2(E[1], E[0]), p = (u, v, z) => [O[0] + u * E[0] - v * E[1], O[1] + u * E[1] + v * E[0], z], xy = (u, v) => p(u, v).slice(0, 2), F = (a, b) => frame(xy(...a), xy(...b)), D = dining(p, TURN);
const L = 24.8, W = 36.6, DOCK = 11.43, BAND = 16.2, ROOF = 27.1, TOP = 28.5, OUT = 5.1, EDGE = 7.15;      // floors and heights in metres above the sea; canopy and railing: distance from the wall
const brick = { c: '#5f3c35', r: .92, finish: FINISH.brick }, ashlar = { c: '#8b8a86', r: .92, finish: FINISH.ashlar }, sand = { c: '#b7a386', r: .9, finish: FINISH.concrete }, bars = { c: '#23282a', r: .6 }, felt = { c: '#6b6a67', r: .95 }, dark = { c: '#1d1f21', r: .5, m: .3 }, ribs = { c: '#cfd6d4', r: .5, glow: .05, finish: FINISH.ribs, run: TURN + Math.PI / 2 }, clear = { c: '#c3cccb', r: .1 }, warm = { c: '#ffdca6', r: .4, glow: 1 }, globe = { c: '#fff0d8', r: .3, glow: .9 }, tiles = { c: '#b3aca0', r: .7, finish: FINISH.tiles }, floor = { c: '#4b3626', r: .6, glow: .04, finish: FINISH.boards }, inside = { c: '#7d4637', r: .9, glow: .06, finish: FINISH.brick }, ceiling = { c: '#5b3f2a', r: .8, glow: .07, finish: FINISH.boards }, booth = { c: '#3a2620', r: .55 }, black = { c: '#26282a', r: .7 }, stone = { c: '#4b4a48', r: .85, finish: FINISH.tiles };
const white = { c: '#e6e1d6', r: .8, glow: .08 };
const pane = ['#ffd99a', '#2b3a42', '#33454d', '#26333a', '#3a4d54'].map((c, i) => i ? { c, r: .08, m: .2 } : { c, r: .1, glow: .5 });
const HAM = F([0, 0], [L, 0]), DAVIE = F([0, W], [0, 0]), BACK = F([L, W], [0, W]), SIDE = F([L, 0], [L, W]), FLOORS = [[17.1, 19.35], [20.6, 22.85], [24.1, 26.35]];
const bays = (l, n, m = 1.2) => Array.from({ length: n }, (_, i) => m + (l - 2 * m) * (i + .5) / n), COLS = [bays(L, 6), bays(W, 9), bays(W, 8)], WIDE = 2.35;

// Brick upstairs in piers, with rows of windows set deep, a band of sandstone over and under them, a stepped cornice of brick
function shell(s) {
  const q = new Front(s), wall = { wall: brick, panes: pane, w: WIDE, deep: .3, sill: sand, lit: .22, between: brick, sd: .1 };
  q.grid(HAM, 0, L, BAND + .4, TOP, COLS[0], FLOORS, { ...wall, id: 1 }).grid(DAVIE, 0, W, BAND + .4, TOP, COLS[1], FLOORS, { ...wall, id: 2 }).grid(BACK, 0, L, 19.2, TOP, COLS[0], FLOORS.slice(1), { ...wall, id: 3 }).rect(SIDE, 0, 9, W, TOP, 0, brick);
  for (const [f, l, cols, band] of [[HAM, L, COLS[0], BAND], [DAVIE, W, COLS[1], BAND], [BACK, L, COLS[0], 18.98]]) {
    q.block(f, -.06, band, l + .06, band + .42, 0, .09, sand); q.block(f, -.12, TOP - .3, l + .12, TOP + .06, -.4, .16, sand); q.block(f, -.06, TOP - .62, l + .06, TOP - .3, 0, .08, brick); for (const [lo, hi] of FLOORS) if (lo > band) q.fine((k) => { for (const m of cols) k.block(f, m - WIDE / 2 - .18, hi, m + WIDE / 2 + .18, hi + .3, -.08, .05, sand).block(f, m - WIDE / 2 - .1, lo - .16, m + WIDE / 2 + .1, lo, -.1, .08, sand); });
  }
  q.parapet([[0, 0], [L, 0], [L, W], [0, W]].map((c) => xy(...c)), ROOF, TOP + .06, sand, brick, { t: .42 }).flat([[0, 0], [L, 0], [L, W], [0, W]].map((c) => p(...c, ROOF)), felt);
  // the head of the stairs and some machines on the roof
  q.prism([[14, 20], [19, 20], [19, 24], [14, 24]].map((c) => xy(...c)), ROOF, ROOF + 2.7, felt); q.prism([[6, 14], [9, 14], [9, 16.4], [6, 16.4]].map((c) => xy(...c)), ROOF, ROOF + 1.5, alu); q.prism([[8, 27], [10, 27], [10, 29], [8, 29]].map((c) => xy(...c)), ROOF, ROOF + 1.2, alu); q.done();
}

// The foot of grey stone. On Davie Street the sidewalk climbs past it: the windows get lower towards the lane and end there.
const DOOR = [28.4, 31], G = (s, v) => s.height(xy(-.6, v));
function foot(s) {
  const q = new Front(s); let u = 0;
  COLS[1].forEach((m, i) => { const a = i ? (COLS[1][i - 1] + m) / 2 : 0, b = i < 8 ? (m + COLS[1][i + 1]) / 2 : W, g = Math.max(G(s, W - m + 1.2), G(s, W - m - 1.2)), lo = Math.min(G(s, W - a), G(s, W - b)) - .5, door = i === 7; u = b;
    if (door) { q.hole(DAVIE, a, lo, b, BAND, [DOOR[0], g - .1, DOOR[1], 14.75], .7, { wall: ashlar }); return; }
    const sill = Math.max(g + .75, DOCK + 1.2); if (15.5 - sill > .8) q.hole(DAVIE, a, lo, b, BAND, [m - WIDE / 2, sill, m + WIDE / 2, 15.5], .35, { wall: ashlar, side: sand, pane: i > 4 ? null : pane[1 + i % 4] }); else q.rect(DAVIE, a, lo, b, BAND, 0, ashlar); });
  // Hamilton Street: wide openings between stone piers, with folding windows onto the patio
  let x = 0; COLS[0].forEach((m, i) => { const b = i < 5 ? (m + COLS[0][i + 1]) / 2 : L; q.hole(HAM, x, 9.6, b, BAND, [m - 1.55, i === 2 ? DOCK : DOCK + .75, m + 1.55, 15.3], .4, { wall: ashlar, side: sand }); x = b; });
  // Homer Street lies a whole storey higher: a shop for the home, stone piers, big panes, a canopy
  const zs = [0, 6, 12, 18, L].map((t) => s.height(BACK(t, 0, .5).slice(0, 2))), z0 = Math.max(...zs), low = Math.min(...zs) - .4; x = 0; COLS[0].forEach((m, i) => { const b = i < 5 ? (m + COLS[0][i + 1]) / 2 : L; q.hole(BACK, x, low, b, 19, [m - 1.6, i === 3 ? z0 + .02 : z0 + .5, m + 1.6, 18.4], .35, { wall: ashlar, side: sand }); x = b; }); q.done();
  COLS[0].forEach((m, i) => panes(s, (a, z, d = 0) => BACK(a, z, d - .31), m - 1.6, m + 1.6, i === 3 ? z0 + .02 : z0 + .5, 18.4, i === 3 ? 3 : 2, [z0 + 2.3], bars, .04)); s.slab([BACK(.8, 18.55, 1.7), BACK(L - .8, 18.55, 1.7), BACK(L - .8, 18.7, .02), BACK(.8, 18.7, .02)], .08, { top: dark, edge: dark, under: dark }); for (const m of COLS[0]) s.rod(BACK(m, 18.6, 1.5), BACK(m, 20, .02), .018, dark, 4);
  { board(s, BACK, 'THE MILDLY ANNOYED DECOR', L / 2, 18.72, .34, sign, 1.72); const r = (a, y, z) => BACK(a, z, -y), y = 7; s.face([r(.5, .4, z0), r(L - .5, .4, z0), r(L - .5, y, z0), r(.5, y, z0)], floor); s.face([r(.5, .4, 18.8), r(L - .5, .4, 18.8), r(L - .5, y, 18.8), r(.5, y, 18.8)], white, false); s.panel(r(.5, y, z0), r(L - .5, y, z0), r(L - .5, y, 18.8), r(.5, y, 18.8), white); s.panel(r(.5, .4, z0), r(.5, y, z0), r(.5, y, 18.8), r(.5, .4, 18.8), white); s.panel(r(L - .5, y, z0), r(L - .5, .4, z0), r(L - .5, .4, 18.8), r(L - .5, y, 18.8), white);
    for (let i = 0; i < 8; i++) { const a = 2.4 + i * 2.8; s.box(...r(a, 2.2, z0), 1.6, .8, i % 2 ? .45 : .75, i % 2 ? booth : wood, BACK.a); s.box(...r(a, 6.6, z0), 1.8, .4, 1.9, ceiling, BACK.a); s.box(...r(a, 2.6, 18.75), .9, .14, .04, warm, BACK.a); } }
  COLS[0].forEach((m, i) => { const f = (a, z, d = 0) => HAM(a, z, d - .36); panes(s, f, m - 1.55, m + 1.55, i === 2 ? DOCK : DOCK + .75, 15.3, 4, [14.3], bars, .035); });
  [5, 6, 8].forEach((i) => { const m = COLS[1][i], g = Math.max(G(s, W - m + 1.2), G(s, W - m - 1.2)), sill = Math.max(g + .75, DOCK + 1.2); panes(s, (a, z, d = 0) => DAVIE(a, z, d - .31), m - WIDE / 2, m + WIDE / 2, sill, 15.5, 4, [14.5], bars, .03); });
  // the door on Davie Street, below a dark canopy on two rods, the name in white above
  const g = G(s, W - 29.7), f = (a, z, d = 0) => DAVIE(a, z, d - .62); panes(s, f, ...DOOR, g + .04, 14.75, 4, [g + 2.35], dark, .045); for (const m of [29.55, 29.85]) s.rod(f(m, g + .8, .1), f(m, g + 1.8, .1), .02, chrome, 5); s.prism([[-1.35, 4.8], [0, 4.8], [0, 9], [-1.35, 9]].map((c) => xy(...c)), 14.86, 15.1, dark); for (const m of [28, 31.4]) s.rod(DAVIE(m, 15.1, 1.2), DAVIE(m, 16.1, .05), .018, dark, 4);
  const h = .5; title(s, DAVIE(0, 0), DAVIE(W, 0), 29.7 - titleWidth(h) / 2, 15.36, h, sign, { out: .07 });
}

// the canopy over the dock: ribs of milky sheet on black beams that get thinner outwards, a dark board with the name along its edge
const HIGH = (v) => 16.2 + .172 * v, C0 = .3, C1 = 21.5;
function canopy(s) {
  const n = 7, q = (u, v, d = 0) => p(u, -v, HIGH(v) + d); s.slab([q(C0, OUT), q(C1, OUT), q(C1, .02), q(C0, .02)], .05, { top: ribs, edge: dark, under: ribs });
  for (let i = 0; i <= n; i++) { const u = C0 + .15 + (C1 - C0 - .3) * i / n; for (const k of [-.06, .06]) { const c = [q(u + k, 0, -.75), q(u + k, OUT, -.2), q(u + k, OUT, -.05), q(u + k, 0, -.05)]; s.panel(...(k > 0 ? c : c.reverse()), dark); } s.panel(q(u + .06, 0, -.75), q(u - .06, 0, -.75), q(u - .06, OUT, -.2), q(u + .06, OUT, -.2), dark); s.box(...p(u, -OUT + .12, DOCK), .11, .11, HIGH(OUT) - DOCK - .1, dark, TURN); }
  for (const v of [1.7, 3.4]) s.rod(q(C0, v, -.1), q(C1, v, -.1), .035, dark, 4); const f = F([C0, -OUT], [C1, -OUT]); s.box(...f(f.l / 2, HIGH(OUT) - .42, .04), f.l, .08, .5, dark, f.a); const h = .34; title(s, f(0, 0), f(f.l, 0), f.l / 2 - titleWidth(h) / 2, HIGH(OUT) - .33, h, sign, { out: .1 });
  s.roofs.push(HIGH(OUT), 1, 4, ...[[C0, -OUT], [C1, -OUT], [C1, 0], [C0, 0]].flatMap((c) => xy(...c)), 0);
}

// The patio: a railing of dark pipe on the edge of the dock, clear screens, a gate towards the stairs.
function patio(s) {
  const f = F([.6, -EDGE], [21, -EDGE]), a = F([.6, -.2], [.6, -EDGE]), b = F([21, -EDGE], [21, -1.9]); for (const g of [f, a, b]) { s.railing([g(0, DOCK), g(g.l, DOCK)], 1.1, dark, 1.7); const n = Math.round(g.l / 1.7); for (let i = 0; i < n; i++) s.panel(g(g.l * i / n + .08, DOCK + .12, -.05), g(g.l * (i + 1) / n - .08, DOCK + .12, -.05), g(g.l * (i + 1) / n - .08, DOCK + 1.02, -.05), g(g.l * i / n + .08, DOCK + 1.02, -.05), clear, s.thin); }
  // higher screens against the wind on both short sides, below the canopy
  for (const u of [.6, 21]) { const g = F([u, u > 9 ? -1.9 : -.2], [u, -OUT]); s.panel(g(0, DOCK + 1.15), g(g.l, DOCK + 1.15), g(g.l, 15.4), g(0, 15.4), clear, s.thin); s.rod(g(0, 15.4), g(g.l, 15.4), .03, dark, 4); for (const t of [0, g.l / 2, g.l]) s.rod(g(t, DOCK), g(t, 15.4), .03, dark, 4); }
  // a long bench along the wall under the windows
  for (const [u0, u1] of [[1.2, 8.6], [13.4, 20.4]]) { D.put(s, (u0 + u1) / 2, -.38, DOCK, u1 - u0, .5, .42, booth); D.put(s, (u0 + u1) / 2, -.12, DOCK + .42, u1 - u0, .1, .42, booth); }
  for (const [u, v] of TABLES) D.block(s, u, v, DOCK);
}
const TABLES = [2, 4, 6, 7.8, 14.2, 16, 17.8, 19.5].map((u) => [u, -1.15]).concat([2.2, 5, 7.8, 10.6, 13.4, 16.2, 19].flatMap((u) => [[u, -3.6], [u + .6, -5.95]]));
function outside(s) {
  TABLES.forEach(([u, v], i) => { if (v < -2) D.four(s, u, v, DOCK, { id: i, l: 1.05, seat: i % 3 ? leather : alu }); else { D.put(s, u, v, DOCK + .71, .75, .7, .045, wood); s.rod(p(u, v, DOCK), p(u, v, DOCK + .71), .04, iron, 5, true); D.chair(s, u, v - .62, DOCK, Math.PI / 2, leather); } }); for (const u of [3.9, 9.6, 14.9, 20.3]) D.heater(s, u, -5, DOCK); for (const u of [4.2, 9.8, 15.4]) D.shade(s, u, -6.7, DOCK, { folded: true, h: 2.8 });
  // cages of wire with a white ball in each, hanging ferns between them
  for (let i = 0; i < 7; i++) { const [x, y] = p(2.4 + i * 2.9, -2.6), z = HIGH(2.6) - 1.5; s.rod([x, y, z + .34], [x, y, HIGH(2.6) - .1], .01, dark, 3, true); s.kit.ball(.12, globe, x, z, -y, 10); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, c = (r, h) => [x + r * Math.cos(a), y + r * Math.sin(a), z + h]; s.rod(c(.03, .34), c(.24, .02), .008, dark, 3, true); s.rod(c(.24, .02), c(.1, -.22), .008, dark, 3, true); } }
  for (let i = 0; i < 6; i++) { const [x, y] = p(3.85 + i * 2.9, -OUT + .55), z = HIGH(4.5) - .95; s.kit.cyl(.17, .1, .2, 10, black, x, z, -y); s.rod([x, y, z + .1], [x, y, HIGH(4.5) - .1], .008, dark, 3, true); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = .28 + .1 * Math.sin(k * 5), c = (t, h) => [x + r * t * Math.cos(a), y + r * t * Math.sin(a), z + h], w = [-Math.sin(a) * .045, Math.cos(a) * .045], m = c(.6, .24), e = c(1.15, -.12), o = c(.1, .1); s.panel([m[0] - w[0], m[1] - w[1], m[2]], [m[0] + w[0], m[1] + w[1], m[2]], o, o, fern); s.panel([m[0] + w[0], m[1] + w[1], m[2]], [m[0] - w[0], m[1] - w[1], m[2]], o, o, fern); s.panel([m[0] - w[0], m[1] - w[1], m[2]], e, e, [m[0] + w[0], m[1] + w[1], m[2]], fern); s.panel([m[0] + w[0], m[1] + w[1], m[2]], e, e, [m[0] - w[0], m[1] - w[1], m[2]], fern); } }
  // glazing bars in every window upstairs: four panes wide, three high
  const q = new Front(s); for (const [f, cols] of [[HAM, COLS[0]], [DAVIE, COLS[1]], [BACK, COLS[0]]]) for (const [lo, hi] of f === BACK ? FLOORS.slice(1) : FLOORS) for (const m of cols) q.bars(f, [m - WIDE / 2, lo, m + WIDE / 2, hi], 4, 3, -.4, .055, bars, .06); q.done();
}
const fern = { c: '#47682f', r: 1 };

// the room behind both fronts
function room(s) {
  const c = [[.5, .5], [L - .4, .5], [L - .4, 11], [.5, 11]]; s.face(c.map((q) => p(...q, DOCK + .02)), floor); s.face(c.map((q) => p(...q, 15.85)), ceiling, false); for (const [a, b] of [[[.5, 11], [L - .4, 11]], [[L - .4, 11], [L - .4, .5]]]) { const f = F(a, b); flat(s, f, 0, f.l, DOCK, 15.85, inside); }
  for (const u of [6.2, 12.4, 18.6]) { D.put(s, u, 5.6, DOCK, .34, .34, 4.42, ceiling); D.put(s, u, 5.7, 15.45, .3, 10.4, .38, ceiling); } D.put(s, 14.5, 8.4, DOCK, 9, .7, 1.08, stone); D.put(s, 14.5, 8.35, DOCK + 1.08, 9.3, .9, .06, black); D.rack(s, 11, 10.8, DOCK + 1.15, 7, 1);
  for (const [u, v] of [[3.2, 2.4], [7.2, 2.4], [10.8, 2.4], [14.4, 2.4], [18, 2.4], [21.8, 2.4], [3.2, 6.6], [11.5, 8.2], [14.5, 8.2], [17.5, 8.2]]) { const [x, y] = p(u, v); s.kit.cyl(.12, .34, .24, 12, black, x, DOCK + 2.6, -y); s.kit.ball(.11, warm, x, DOCK + 2.47, -y, 8); s.rod([x, y, DOCK + 2.7], [x, y, 15.85], .01, iron, 3, true); }
}
function guests(s) { for (let i = 0; i < 7; i++) D.four(s, 3 + i * 3.1, 2.4, DOCK, { id: 40 + i }); for (let i = 0; i < 3; i++) { D.put(s, 3.2, 5.2 + i * 2, DOCK, .12, 1.7, 1.1, booth); D.put(s, 3.6, 5.2 + i * 2, DOCK, .5, 1.6, .46, booth); D.put(s, 4.4, 5.2 + i * 2, DOCK + .72, .7, 1.1, .05, wood); } for (let i = 0; i < 9; i++) { const u = 10.6 + i; D.put(s, u, 7.55, DOCK + .74, .4, .4, .05, leather); s.rod(p(u, 7.55, DOCK), p(u, 7.55, DOCK + .74), .03, iron, 5, true); } D.bottles(s, 11, 10.8, DOCK + 1.18, 7, 1); }

export function build(s) {
  shell(s); foot(s); canopy(s); patio(s); room(s); s.solid([[0, 0], [L, 0], [L, W], [0, W]].map((q) => xy(...q)), TOP); s.roofs.push(ROOF, 1, 4, ...[[0, 0], [L, 0], [L, W], [0, W]].flatMap((q) => xy(...q)), 0);
  for (const u of [4, 11, 18]) s.lamp(...p(u, -2.8, 15.6), 4.1, { reach: 8, power: .7, glow: false }); s.lamp(...p(-.9, 6.9, 14.8), 3.2, { reach: 6, power: .5, glow: false }); visited(s, xy(11, 0), 120, [outside, guests]);
}
