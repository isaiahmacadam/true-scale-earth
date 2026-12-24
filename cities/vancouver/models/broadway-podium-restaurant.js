// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The office block on Broadway just west of Granville, 1530 West Broadway: three storeys of pale stone panels with bay windows over a
// deep dark ground floor, a tower of blue glass behind its east end. At its west end a restaurant with an old doorway of dark columns
// and a patio between weathered stone pillars.
// Outline and both heights: OpenStreetMap contributors through Overture Maps, December 2026. Looks: street photos on Mapillary, 2021.
// Looked at, none is in here. Guesses: sizes counted in people and doors, the sides away from Broadway, the room, the shops to the east.
// The names and the emblem are our own jokes. What business stands where: City of Vancouver, Storefronts Inventory.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, walls } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { alu, board, chrome, dining, flat, glass, iron, leather, panes, sign, title, titleWidth, wood } from './parts/dining.js';

export const at = { x: -1330, y: -2380, radius: 400 };

// u runs east along Broadway from the north-west corner, v north, out to the street
const O = [-1363.1, -2347.4], E = [.99967, -.0257], TURN = Math.atan2(E[1], E[0]), p = (u, v, z) => [O[0] + u * E[0] - v * E[1], O[1] + u * E[1] + v * E[0], z], xy = (u, v) => p(u, v).slice(0, 2), F = (a, b) => frame(xy(...a), xy(...b)), D = dining(p, TURN);
const BASE = 40.4, LOW = 45.6, ROOF = 55, HIGH = 76, IN = 3.2, REST = 28.4;                // sidewalk at the west end, underside of the stone, both roofs; how far the ground floor stands back; where the restaurant ends
const LOT = [[-1324.3, -2396.8], [-1334.6, -2396.6], [-1335.4, -2426.7], [-1298.8, -2427.7], [-1297, -2360.9], [-1298.8, -2360.8], [-1299.4, -2354.2], [-1301.1, -2349], [-1311.6, -2348.7], [-1327.7, -2348.2], [-1334.1, -2348.1], [-1363.1, -2347.4], [-1363.7, -2369], [-1357.7, -2369.2], [-1357.8, -2373.3], [-1334.8, -2373.9], [-1334.9, -2378], [-1329, -2378.3], [-1329.1, -2386.6], [-1324, -2386.7]];
const TOWER = [[-1327.7, -2348.2], [-1329, -2378.3], [-1329.1, -2386.6], [-1298.1, -2387.4], [-1297, -2360.9], [-1298.8, -2360.8], [-1299.4, -2354.2], [-1301.1, -2349], [-1311.6, -2348.7]];
const panel = { c: '#cfc8ba', r: .85, finish: FINISH.panels }, white = { c: '#e4e1d8', r: .8 }, felt = { c: '#77766f', r: .95 }, dark = { c: '#1f2123', r: .5, m: .3 }, bronze = { c: '#33302d', r: .6, m: .3 }, soffit = { c: '#4a4642', r: .8, glow: .03 }, old = { c: '#6b6154', r: .8, glow: .02 }, stone = { c: '#8d8272', r: .95, finish: FINISH.ashlar }, cap = { c: '#a09583', r: .9, finish: FINISH.concrete }, plinth = { c: '#4c4a47', r: .9, finish: FINISH.ashlar }, deck = { c: '#6a665f', r: .85, finish: FINISH.slabs }, round = { c: '#b9b3a6', r: .85, finish: FINISH.concrete }, roofGlass = { c: '#a9c4bf', r: .08, m: .1 }, line = { c: '#8fa3ad', r: .4, m: .5 }, warm = { c: '#ffdca6', r: .4, glow: 1 }, walnut = { c: '#6b4129', r: .7, glow: .09, finish: FINISH.boards }, floor = { c: '#40352c', r: .6, glow: .03, finish: FINISH.boards }, booth = { c: '#40261d', r: .55 }, cream = { c: '#ddd3bb', r: .75 }, black = { c: '#26282a', r: .7 };
const pane = ['#ffe0ad', '#4d6673', '#587280', '#445c69', '#627c88'].map((c, i) => i ? { c, r: .07, m: .3 } : { c, r: .1, glow: .4 }), G = (s, u, v) => s.height(xy(u, v));

const glazed = (q, f, z0, z1) => q.glazing(f, 0, f.l, z0, z1, { bay: 1.7, floor: 3.5, list: pane, lit: .2, id: f.l * 7 + z0, line, w: .07, every: 1, d: 0, out: .06, spandrel: .9, under: spandrel });
function block(s) {
  const q = new Front(s), low = LOT.map((c) => [...c]).reverse(), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .3;       // counter-clockwise from above
  const poly = signed(low) > 0 ? low : low.reverse(), tower = signed(TOWER) > 0 ? TOWER : [...TOWER].reverse(); q.flat(poly.map(([x, y]) => [x, y, ROOF]), felt); q.parapet(poly, ROOF, ROOF + .7, white, panel, { t: .35 });
  for (const f of walls(poly)) {
    const north = f.a > 2.9 || f.a < -2.9, m = f(f.l / 2, 0); if (north && m[1] > -2352) { if (m[0] > -1328) { q.rect(f, 0, LOW, f.l, LOW + .7, 0, panel); glazed(q, f, LOW + .7, ROOF); } else q.rect(f, 0, LOW, f.l, ROOF + .7, 0, panel); continue; } if (f.l < .5) continue;
    const g = Math.min(s.height(f(0, 0, .6).slice(0, 2)), s.height(f(f.l, 0, .6).slice(0, 2))) - .4; if (f.l < 9) { q.rect(f, 0, g, f.l, ROOF + .7, 0, panel); continue; }
    if (f.l > 60) { q.rect(f, 0, g, 2, LOW, 0, panel).rect(f, 65, g, f.l, LOW, 0, panel); for (const [a, b, name, k] of EAST) shop(s, f, a, b, name, k); s.panel(f(.5, 47, 1.6), f(f.l - .5, 47, 1.6), f(f.l - .5, 47.2, .02), f(.5, 47.2, .02), roofGlass, s.glass); s.rod(f(.5, 47, 1.6), f(f.l - .5, 47, 1.6), .05, bronze, 4); } else q.rect(f, 0, g, f.l, LOW, 0, panel); const n = Math.round(f.l / 5), cols = Array.from({ length: n }, (_, i) => f.l * (i + .5) / n); q.grid(f, 0, f.l, LOW, ROOF + .7, cols, [[46.7, 48.8], [49.9, 52], [53, 54.6]], { wall: panel, panes: pane, w: 2.6, deep: .2, id: f.l });
  }
  // the tower: blue glass in bands
  for (const f of walls(tower)) glazed(q, f, ROOF, HIGH);
  q.flat(tower.map(([x, y]) => [x, y, HIGH]), felt).parapet(tower, HIGH, HIGH + .9, white, line, { t: .3 }); for (const f of walls(tower)) q.rect(f, 0, HIGH, f.l, HIGH + .9, .03, white); q.prism([[44, -14], [58, -14], [58, -28], [44, -28]].map((c) => xy(...c)), HIGH, HIGH + 3.6, line, felt);
  // bay windows over the sidewalk: blue panes over a white box, one to every field of the stone
  const n = F([64.4, 0], [0, 0]); for (let i = 0; i < 5; i++) { const m = n.l - 3.6 - i * 5.6; for (const [lo, hi] of [[46.5, 49.4], [50.5, 53.6]]) q.fine((k) => { k.block(n, m - 1.35, lo - .45, m + 1.35, lo, 0, .72, white).block(n, m - 1.35, hi, m + 1.35, hi + .16, 0, .72, white); }).block(n, m - 1.25, lo, m + 1.25, hi, 0, .62, pane[1 + (i + (lo > 48)) % 4], { back: false }).bars(n, [m - 1.25, lo, m + 1.25, hi], 3, 2, .62, .06, bronze, .04); }
  q.done(); s.solid(tower, HIGH); s.roofs.push(ROOF, 1, poly.length, ...poly.flat(), 0);
}
const spandrel = { c: '#547386', r: .3, m: .3 }, signed = (q) => q.reduce((n, a, i) => { const b = q[(i + 1) % q.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0);

// The ground floor stands back under the stone. Round columns, a long glass canopy on steel arms with white tips, black gridded windows.
const POSTS = [1, 8.2, 14.6, 21, 28.4, 34.6, 41, 47.4, 53.8, 60.4], DOOR = [17.4, 20.9];
function under(s) {
  const Z = Math.max(G(s, 0, -1), G(s, 28, -1)) + .02, f = F([62, -IN], [0, -IN]), U = (u) => 62 - u; s.face([[0, 0], [62, 0], [62, -IN], [0, -IN]].map((q) => p(...q, LOW)), soffit, false);
  for (const [a, b] of [[[.03, -IN], [.03, 0]], [[61.97, 0], [61.97, -IN]]]) { const g = F(b, a); s.panel(g(g.l, BASE - 1), g(0, BASE - 1), g(0, LOW), g(g.l, LOW), panel); }
  for (const u of POSTS) { const [x, y] = xy(u, -.75), g = s.height([x, y]) - .1; s.rod([x, y, g], [x, y, LOW], .36, round, 16); s.solid(Array.from({ length: 6 }, (_, i) => [x + .36 * Math.cos(i * Math.PI / 3), y + .36 * Math.sin(i * Math.PI / 3)]), LOW, false); }
  // the canopy
  s.panel(p(.4, 2.5, 44.9), p(63.4, 2.5, 44.9), p(63.4, .05, 45.2), p(.4, .05, 45.2), roofGlass, s.glass); for (let u = 1; u < 64; u += 3.12) { const c = (k) => [p(u + k, 0, 44.75), p(u + k, 2.62, 44.72), p(u + k, 2.62, 44.9), p(u + k, 0, 45.2)]; s.panel(...c(.05), bronze); s.panel(...c(-.05).reverse(), bronze); s.box(...p(u, 2.68, 44.7), .14, .16, .24, white, TURN); } s.rod(p(.4, 2.5, 44.88), p(63.4, 2.5, 44.88), .04, bronze, 4); s.roofs.push(44.9, 1, 4, ...[[.4, 0], [63.4, 0], [63.4, 2.5], [.4, 2.5]].flatMap((q) => xy(...q)), 0);
  // the restaurant's front: dark wall, windows of black steel, the board with the name
  const low = BASE - .8, wins = [[1.6, 7.4], [8.8, 13.8], [22, 27.6]]; let u = 0; for (const [a, b] of [...wins, [REST, REST]]) { flat(s, f, U(a), U(u), low, LOW, bronze); u = b; if (a === b) continue; flat(s, f, U(b), U(a), low, Z + .7, bronze); flat(s, f, U(b), U(a), 44.2, LOW, bronze); panes(s, f, U(b), U(a), Z + .7, 44.2, Math.round((b - a) / .95), [Z + 1.55, Z + 2.4, Z + 3.2], dark, .032); }
  s.prism([[.2, .06], [REST - .2, .06], [REST - .2, .24], [.2, .24]].map((q) => xy(...q)), 44.02, 44.66, dark); const h = .34, a = F([REST - .2, .24], [.2, .24]); title(s, a(0, 0), a(a.l, 0), a.l / 2 - titleWidth(h) / 2, 44.17, h, sign, { out: .03 }); for (const x of [.3, 14.3, REST - .3]) s.rod(p(x, .15, 44.6), p(x, .15, LOW), .025, dark, 4);
  // further east up the street: a noodle bar and the glass lobby of the offices
  shop(s, f, U(45), U(28.4), 'DJINN & TONKOTSU'); shop(s, f, U(62), U(45), '', 1);
  const b = xy(62, -IN), c = xy(0, -IN); s.walls.push(...b, ...c, LOW); door(s, Z);
}

// A shop between a and b along a wall: a cream frame, clear glass with a door, the name above, a bright room with a few things in it.
function shop(s, f, a, b, name, k = 0) {
  const n = 4, z = Array.from({ length: n + 1 }, (_, i) => s.height(f(a + (b - a) * i / n, 0, .4).slice(0, 2))), g = Math.max(...z), low = Math.min(...z) - .4, top = g + 3.1, d = a + 1.9; flat(s, f, a, b, low, g + .35, cream); flat(s, f, a, b, top, LOW, cream); for (const u of [a, b - .35]) flat(s, f, u, u + .35, g + .3, top + .1, cream);
  panes(s, f, d + .1, b - .35, g + .35, top, Math.max(2, Math.round((b - d) / 2.4)), [], white, .05); panes(s, f, a + .35, d + .1, g + .05, top, 1, [g + 2.25], white, .05); if (name) board(s, f, name, (a + b) / 2, g + 3.45, .34, bronze);
  const q = (u, y, e) => f(u, g + e, -y), H = 3.4, box = (u, y, w, dp, hi, st) => s.box(...q(u, y, 0), w, dp, hi, st, f.a); s.face([q(a, .1, .04), q(b, .1, .04), q(b, 7, .04), q(a, 7, .04)], deck); s.face([q(a, .1, H), q(b, .1, H), q(b, 7, H), q(a, 7, H)], white, false); s.panel(q(a, 7, 0), q(b, 7, 0), q(b, 7, H), q(a, 7, H), white); s.panel(q(a + .02, 0, 0), q(a + .02, 7, 0), q(a + .02, 7, H), q(a + .02, 0, H), cream); s.panel(q(b - .02, 7, 0), q(b - .02, 0, 0), q(b - .02, 0, H), q(b - .02, 7, H), cream);
  for (let u = a + 2.6, i = 0; u < b - 1.4; u += 2.7, i++) { box(u, 2, .9, .14, .01, deck); s.box(...q(u, 2, H - .05), .9, .14, .04, warm, f.a); if (k === 1) { if (i % 2) box(u, 4.6, 1.9, .7, .46, booth); } else { box(u, 4.4, 1.5, .7, .74, wood); if (k === 2) box(u, 6.7, 2.2, .3, 2, walnut); } }
}
const EAST = [[2, 24, 'PERFECTLY GOOD BEFORE'], [24, 42, 'WRONG MANE COFFEE'], [42, 65, 'INFRARED BOOKS', 2]];      // along Granville Street, from the south

// An old doorway of dark wood: two columns on each side with leafy capitals, a heavy moulding above
function door(s, Z) {
  const f = F([DOOR[1], -IN + .05], [DOOR[0], -IN + .05]), q = new Front(s), l = f.l; q.block(f, -.2, 43.75, l + .2, 44.15, 0, .95, old).block(f, -.32, 44.15, l + .32, 44.32, 0, 1.1, old).block(f, -.42, 44.32, l + .42, 44.5, 0, 1.22, old).block(f, -.1, 43.6, l + .1, 43.76, 0, .85, old); q.done();
  for (const u of [.12, .68, l - .68, l - .12]) { const [x, y] = f(u, 0, .6); s.box(x, y, Z - .1, .46, .46, .5, old, TURN); s.kit.cyl(.17, .2, 2.62, 14, old, x, Z + 1.7, -y); s.kit.cyl(.24, .24, .1, 14, old, x, Z + .45, -y); s.kit.cyl(.29, .17, .34, 8, old, x, 43.36, -y); s.box(x, y, 43.52, .56, .56, .09, old, TURN); }
  panes(s, (a, z, d = 0) => f(a, z, d + .1), .95, l - .95, Z + .05, 43.6, 2, [Z + 2.3], old, .07); for (const u of [l / 2 - .14, l / 2 + .14]) s.rod(f(u, Z + .8, .22), f(u, Z + 1.8, .22), .022, chrome, 5);
}

// The patio on a low plinth: pillars of weathered stone that get narrower upwards, a round dark medallion on each, iron between them
const OUT = 1.95, PILLARS = [[.5, 3.75, 7, 10.25, 13.5], [21.6, 24.8, 28]], floorAt = (s) => Math.max(G(s, 0, 0), G(s, 27, 0)) + .05;
function patio(s) {
  const Z = floorAt(s); for (const row of PILLARS) {
    const a = row[0] - .3, b = row.at(-1) + .3; s.prism([[a, -IN + .02], [b, -IN + .02], [b, OUT + .3], [a, OUT + .3]].map((q) => xy(...q)), BASE - .7, Z, plinth, { top: deck, solid: false });
    row.forEach((u, i) => { const [w, t] = [.34, .25], ring = (r, z) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => p(u + x, OUT + y, z)), lo = ring(w, Z), hi = ring(t, Z + 1.35); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; s.panel(lo[k], lo[j], hi[j], hi[k], stone); } D.put(s, u, OUT, Z + 1.35, .66, .66, .1, cap); D.put(s, u, OUT, Z + 1.45, .5, .5, .09, cap); const m = (r, z) => p(u + r, OUT + .315 - (z - Z - .85) * .066, z); for (let k = 0; k < 10; k += 2) { const c = (e) => { const t = (k + e) * Math.PI / 5; return m(-.16 * Math.cos(t), Z + .85 + .16 * Math.sin(t)); }; s.panel(m(0, Z + .85), c(0), c(1), c(2), bronze); } s.solid([xy(u - .34, OUT + .34), xy(u + .34, OUT + .34)], Z + 1.45, false);
      if (i < row.length - 1) { const f = F([row[i + 1] - .3, OUT], [u + .3, OUT]); s.rails.push(...f(0, 0).slice(0, 2), ...f(f.l, 0).slice(0, 2), Z + 1.1, Z - .7); s.rod(f(0, Z + 1.08), f(f.l, Z + 1.08), .03, iron, 5); s.rod(f(0, Z + .12), f(f.l, Z + .12), .022, iron, 4); } });
    for (const u of [a, b]) { const f = F([u, OUT - .3], [u, -IN + (u === b && b < 20 || u === a && a > 20 ? 1.5 : .1)]); if (u < 1 || u > 27) { s.railing([f(0, Z), f(f.l, Z)], 1.08, iron, .16); } else s.railing([f(0, Z), f(f.l, Z)], 1.08, iron, 1.4); }
  }
  for (const [u, v] of TABLES) D.block(s, u, v, Z);
}
const TABLES = [2.1, 4.4, 6.7, 9, 11.4, 23.2, 25.8].flatMap((u) => [[u, .75], [u + .3, -1.75]]);
function outside(s) {
  const Z = floorAt(s); for (const row of PILLARS) for (let i = 0; i < row.length - 1; i++) { const a = row[i] + .3, l = row[i + 1] - .3 - a, n = Math.round(l / .14); for (let k = 1; k < n; k++) s.rod(p(a + l * k / n, OUT, Z + .12), p(a + l * k / n, OUT, Z + 1.08), .009, iron, 3, true);
    // rings and scrolls between the bars
    for (let k = 0; k < 5; k++) { const m = a + l * (k + .5) / 5, c = (t, r) => p(m + r * Math.cos(t), OUT + .015, Z + .62 + r * 1.35 * Math.sin(t)); for (let t = 0; t < 9; t++) s.rod(c(t * .75, .23 - t * .018), c(t * .75 + .75, .23 - t * .018 - .018), .011, iron, 3, true); } }
  TABLES.forEach(([u, v], i) => D.four(s, u, v, Z, { id: i, l: 1, seat: alu })); for (const [u, v] of [[3.3, .1], [7.9, .1], [12.4, .1], [24.5, .1]]) D.shade(s, u, v, Z, { n: 8, r: 1.45, h: 2.85, low: 2.25 }); for (const [u, v] of [[5.6, -.9], [10.2, -.9], [22.4, -.6], [27.2, -.9]]) D.heater(s, u, v, Z);
}
function room(s) {
  const Z = Math.max(G(s, 0, -1), G(s, 28, -1)) + .02, c = [[.2, -IN - .1], [.2, -14], [REST - .1, -14], [REST - .1, -IN - .1]]; s.face(c.map((q) => p(...q, Z)), floor); s.face(c.map((q) => p(...q, 44.9)), soffit, false); for (let i = 0; i < 3; i++) { const f = F(c[i + 1], c[i]); flat(s, f, 0, f.l, Z, 44.9, walnut); s.panel(f(f.l, Z), f(0, Z), f(0, 44.9), f(f.l, 44.9), walnut); }
  D.put(s, 14, -10.8, Z, 10, .7, 1.08, plinth); D.put(s, 14, -10.75, Z + 1.08, 10.3, .9, .06, black); D.rack(s, 10.5, -13.7, Z + 1.15, 7, 1);
  for (const [u, v] of [[2.6, -5], [6, -5], [10, -5], [13, -5], [23, -5], [26.4, -5], [4, -9], [11, -10.6], [14, -10.6], [17, -10.6], [24, -9]]) { const [x, y] = p(u, v); s.kit.cyl(.34, .34, .36, 14, black, x, Z + 2.5, -y); s.kit.ball(.12, warm, x, Z + 2.3, -y, 8); s.rod([x, y, Z + 2.6], [x, y, 44.9], .01, iron, 3, true); }
  for (const u of [3, 6.5, 10, 13, 16, 19.2, 23, 26.4]) { const [x, y] = p(u, -1.3); s.kit.box(.16, .03, .16, warm, x, LOW - .02, -y); }
}
function guests(s) { const Z = Math.max(G(s, 0, -1), G(s, 28, -1)) + .02; for (const u of [2.6, 5.4, 9.6, 12.6, 23.2, 26.2]) D.four(s, u, -5, Z, { id: 60 + u, l: 1.2 }); for (const u of [2.4, 4.8, 23, 25.6]) { D.put(s, u, -9.9, Z, 1.9, .14, 1.15, booth); D.put(s, u, -9.55, Z, 1.8, .55, .46, booth); D.put(s, u, -8.8, Z + .72, 1.1, .7, .05, wood); } for (let i = 0; i < 9; i++) { const u = 10 + i; D.put(s, u, -9.95, Z + .74, .4, .4, .05, leather); s.rod(p(u, -9.95, Z), p(u, -9.95, Z + .74), .03, iron, 5, true); } D.put(s, 19.2, -6.6, Z, 1.6, .55, 1.1, walnut); D.bottles(s, 10.5, -13.7, Z + 1.18, 7, 1); }

export function build(s) {
  block(s); under(s); patio(s); room(s); for (const u of [4, 11, 19, 25]) s.lamp(...p(u, -.9, LOW - .2), 4.8, { reach: 7, power: .6, glow: false }); visited(s, xy(14, 0), 120, [outside, guests]);
}
