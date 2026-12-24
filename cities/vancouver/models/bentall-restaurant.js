// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The glass restaurant on the plaza at 588 Burrard Street, beside the tower Bentall 5: one high room under a roof that rises to the west,
// a curved front of glass to the plaza, a canopy of glass on steel tubes over the patio, a gallery at the back.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Edge, slope and heights of the roof, height and depth of the
// canopy, places of the sunshades: federal laser scan, 2016. Looks: photos of the plaza side, the patio and the room on
// firingyourimagination.blogspot.com, 2022. Looked at, none is in here. Guesses: the back wall, where bar and gallery end, the planters.
// The name and the emblem are our own joke.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { alu, chrome, dining, flat, iron, leather, panes, sign, standing, title, titleWidth, wood } from './parts/dining.js';

export const at = { x: 166, y: 98, radius: 400 };

// u runs along the front towards the tower (east-north-east), v out onto the plaza
const O = [145.1, 94.3], E = [.88, .475], TURN = Math.atan2(E[1], E[0]), p = (u, v, z) => [O[0] + u * E[0] - v * E[1], O[1] + u * E[1] + v * E[0], z], xy = (u, v) => p(u, v).slice(0, 2), F = (a, b) => frame(xy(...a), xy(...b));
const D = dining(p, TURN), TOP = (u, v) => 33.1 - .085 * (u - 4) + .115 * (v + .5), THICK = .42, CANOPY = 26, HEAD = 24.75, LOFT = 26.3;
// the edge of the roof and the glass below it, both from west to east along the plaza and back round behind
const ROOF = [[4, -.4], [10, 1], [18, 1.9], [26, 2], [34, 1.2], [40, -.2], [44.5, -2.4], [47.3, -5], [46.2, -9.8], [32.5, -14.6], [31, -10], [14, -17.5], [9, -18], [4.9, -16.4]], FRONT = [[5, -1.8], [10, -.5], [18, .4], [26, .5], [34, -.2], [40, -1.5], [44, -3.5], [46.1, -5.8]], BACK = [[45.2, -9.3], [32.8, -13.7], [31.3, -9.4], [13.8, -16.9], [9, -17.4], [5.6, -16]];
const LINE = [[5.2, 1.4], [10, 2.9], [18, 3.8], [26, 3.9], [34, 3.1], [39.6, 1.6]];      // outer edge of the canopy, and of the patio below it
const metal = { c: '#a4a9ab', r: .5, m: .45 }, panel = { c: '#b9bcbb', r: .55, m: .25, finish: FINISH.panels }, skin = { c: '#8d9293', r: .75, finish: FINISH.ribs, run: TURN }, tube = { c: '#b4b9ba', r: .4, m: .5 }, dark = { c: '#1f2224', r: .5, m: .4 }, pane = { c: '#a9c4bf', r: .08, m: .1 }, stone = { c: '#4b4a48', r: .85, finish: FINISH.tiles }, floor = { c: '#34363a', r: .6, glow: .02, finish: FINISH.slabs }, walnut = { c: '#7c4a2a', r: .7, glow: .15, finish: FINISH.slats, run: TURN }, maple = { c: '#c99a5e', r: .6, glow: .16, finish: FINISH.boards }, low = { c: '#2b2523', r: .8, glow: .03 }, brown = { c: '#6b3f28', r: .7, glow: .08, finish: FINISH.boards }, shade = { c: '#17161a', r: .8 }, warm = { c: '#ffdca6', r: .4, glow: 1 }, booth = { c: '#4a2c1f', r: .55 }, black = { c: '#26282a', r: .7 };
const G = (s, u, v) => s.height(xy(u, v)), ground = (s) => Math.max(...FRONT.map((q) => G(s, ...q))) + .03;

function roof(s) {
  const up = ROOF.map(([u, v]) => p(u, v, TOP(u, v))), down = up.map(([x, y, z]) => [x, y, z - THICK]); s.face(up, skin); s.face(down, panel, false);
  ROOF.forEach((a, i) => { const j = (i + 1) % ROOF.length; s.panel(down[j], down[i], up[i], up[j], metal); }); s.roofs.push(TOP(24, -7), 1, ROOF.length, ...[...ROOF].reverse().flatMap((q) => xy(...q)), 0);
  // the hood over the kitchen, which the scan sees behind the west end
  s.prism([[9.6, -17.3], [14, -17.2], [14.2, -12.2], [9.8, -12]].map((q) => xy(...q)), 30.6, 33.5, panel, { top: skin });
}

// tall panes from the plaza to the roof, with thin dark posts, a bar at the height of the doors and two above
function front(s, Z) {
  const under = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return (t) => TOP(a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l) - THICK; };
  for (let i = FRONT.length - 1; i > 0; i--) { const a = FRONT[i], b = FRONT[i - 1], f = F(a, b), n = Math.max(1, Math.round(f.l / 1.75)); panes(s, f, 0, f.l, Z, under(a, b), n, [HEAD, CANOPY + .15, 28.4], dark, .045); flat(s, f, 0, f.l, Z - .3, Z + .1, dark, .03); }
  const w0 = FRONT[0], w1 = BACK.at(-1), m = [5.2, -8.5], w = F(w0, m); panes(s, w, 0, w.l, Z, under(w0, m), 4, [HEAD, CANOPY + .15, 28.4], dark, .045); flat(s, w, 0, w.l, Z - .3, Z + .1, dark, .03);
  const e = FRONT.at(-1), g = F(BACK[0], e); panes(s, g, 0, g.l, Z, under(BACK[0], e), 2, [HEAD, CANOPY + .15], dark, .045);
  // behind: stone below, a band of windows below the roof, a door for the kitchen
  const ring = [m, w1, ...BACK.slice(0, -1).reverse()]; for (let i = 0; i < ring.length - 1; i++) { const a = ring[i], b = ring[i + 1], f = F(a, b), h = under(a, b), open = i > 2 && i < 6; if (!open) { s.panel(f(0, Z - .4), f(f.l, Z - .4), f(f.l, h(f.l)), f(0, h(0)), i ? panel : stone); continue; } flat(s, f, 0, f.l, Z - .4, 28.6, panel); panes(s, f, 0, f.l, 28.6, h, Math.round(f.l / 2), [], dark, .045); }
  const k = F(BACK[3], BACK[2]); flat(s, k, 3, 4.1, Z, Z + 2.15, dark, .03); flat(s, k, 8, 10.4, Z, Z + 2.5, dark, .03);
  s.solid([...FRONT].reverse().concat([...BACK].reverse()).map((q) => xy(...q)), 28.4, false); const a = xy(...FRONT.at(-1)), b = xy(...BACK[0]); s.walls.push(...a, ...b, 28.4);
}

// round steel columns stand before the glass and carry the edge of the roof; tubes and tie rods hold the panes of the canopy
const along = (list, u) => { let i = 1; while (i < list.length - 1 && u > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); }, POSTS = [6.2, 12, 18, 24, 30, 36, 41.5];
function canopy(s, Z) {
  for (const u of POSTS) { const v = along(ROOF, u) - .45, top = TOP(u, v) - THICK, out = u < 40 ? along(LINE, u) : 0; s.rod(p(u, v, Z - .1), p(u, v, top), .16, tube, 12); s.solid([xy(u - .1, v), xy(u + .1, v)], top, false); if (u > 40) continue; s.rod(p(u, v, CANOPY - .05), p(u, out, CANOPY + .02), .07, tube, 8); s.rod(p(u, v, 28.6), p(u, out - .15, CANOPY + .08), .018, tube, 4); }
  for (let i = 0; i < LINE.length - 1; i++) {
    const [a, b] = [LINE[i], LINE[i + 1]], q = (t, k) => { const u = a[0] + (b[0] - a[0]) * t, o = a[1] + (b[1] - a[1]) * t, w = along(FRONT, u) + .06; return p(u, w + (o - w) * k, CANOPY + .1 + .1 * k); }; s.panel(q(0, 0), q(1, 0), q(1, 1), q(0, 1), pane, s.glass); s.rod(p(...a, CANOPY + .05), p(...b, CANOPY + .05), .11, tube, 10); s.rod(q(0, .5), q(1, .5), .05, tube, 6); const n = Math.round((b[0] - a[0]) / 2); for (let k = 0; k < n; k++) s.rod(q((k + .5) / n, 0), q((k + .5) / n, 1), .022, tube, 4);
  }
  // the name stands on the tube, to be read from the plaza
  const a = xy(33.6, along(LINE, 33.6) + .02), b = xy(26, 3.92), h = .6; standing(s, a, b, 0, CANOPY + .24, h);
}

// the patio: glass between dark posts, open at the doors, boxes with green, sunshades outside on the plaza
const DOOR = [8.4, 11.6], SHADES = [[14.6, 5.6], [20.2, 6], [26, 6.1], [31.4, 5.6]];
function patio(s, Z) {
  const fence = (u0, u1) => { const c = [u0, ...LINE.map((q) => q[0]).filter((u) => u > u0 && u < u1), u1].map((u) => [u, along(LINE, u) - .15]); for (let i = c.length - 1; i > 0; i--) { const f = F(c[i], c[i - 1]), n = Math.max(1, Math.round(f.l / 1.5)), z = [G(s, ...c[i]), G(s, ...c[i - 1])]; for (let k = 0; k <= n; k++) s.box(...f(f.l * k / n, Math.min(...z) - .1), .05, .05, 1.25, dark, f.a); s.panel(f(.03, z[0] + .1), f(f.l - .03, z[1] + .1), f(f.l - .03, z[1] + 1.1), f(.03, z[0] + 1.1), pane, s.glass); s.rod(f(0, z[0] + 1.13), f(f.l, z[1] + 1.13), .025, dark, 5); s.rails.push(...xy(...c[i]), ...xy(...c[i - 1]), Math.max(...z) + 1.13, Math.min(...z) - .3); } };
  fence(LINE[0][0], DOOR[0]); fence(DOOR[1], 39.6); for (const [a, b] of [[[5.2, 1.25], [5.2, -1.4]], [[39.6, -1.2], [39.6, 1.45]]]) { const f = F(a, b), z = G(s, ...a); s.panel(f(0, z + .1), f(f.l, z + .1), f(f.l, z + 1.1), f(0, z + 1.1), pane, s.glass); s.railing([f(0, z), f(f.l, z)], 1.13, dark, 1.3); }
  // tall panes on both sides of the way in, and the doors with their bright frames
  for (const u of DOOR) { const f = F([u, along(LINE, u) - .15], [u, along(FRONT, u) + .1]), z = G(s, u, 1); s.panel(f(0, z + .05), f(f.l, z + .05), f(f.l, HEAD + .9), f(0, HEAD + .9), pane, s.glass); for (const t of [0, f.l / 2, f.l]) s.rod(f(t, z), f(t, HEAD + .9), .03, dark, 4); s.rod(f(0, HEAD + .9), f(f.l, HEAD + .9), .03, dark, 4); s.rails.push(...f(0, 0).slice(0, 2), ...f(f.l, 0).slice(0, 2), z + 2, z - .3); }
  const f = F([DOOR[1], along(FRONT, DOOR[1]) + .05], [DOOR[0], along(FRONT, DOOR[0]) + .05]); for (const t of [.6, 1.6, 2.6]) s.box(...f(t, Z), .09, .08, 2.55, chrome, f.a); s.box(...f(1.6, Z + 2.5), 2.1, .08, .16, chrome, f.a); for (const t of [1.42, 1.78]) s.rod(f(t, Z + .8, .1), f(t, Z + 1.7, .1), .02, chrome, 5); const h = .2; title(s, f(0, 0), f(f.l, 0), (f.l - titleWidth(h)) / 2, Z + 2.84, h, sign, { out: .07 });
  for (const [u, v] of TABLES) D.block(s, u, v, G(s, u, v));
  for (const [u0, u1] of [[12.4, 17], [22, 24.6], [28, 30], [34.5, 38.6]]) { const v = Math.max(along(LINE, u0), along(LINE, u1)) + .1, z = Math.min(G(s, u0, v), G(s, u1, v)) - .05; D.planter(s, u0, v, u1, v + .5, z, .55, black, .42); s.rails.push(...xy(u0, v + .5), ...xy(u1, v + .5), z + .7, z - .3); }
}
const TABLES = [...[14, 16.4, 18.8, 21.2, 23.6, 26, 28.4, 30.8, 33.2, 35.6].flatMap((u) => [[u, along(FRONT, u) + .95], [u + .7, along(LINE, u) - .85]]), ...SHADES.flatMap(([u, v]) => [[u - .95, v + .1], [u + .95, v - .1]])];

// what the glass shows, by day and above all at night
function room(s, Z) {
  const inner = [...FRONT, ...BACK].map(([u, v]) => { const c = [24, -7], l = Math.hypot(u - c[0], v - c[1]), k = 1 - .12 / l; return [c[0] + (u - c[0]) * k, c[1] + (v - c[1]) * k]; }); s.face(inner.map((q) => p(...q, Z)), floor); s.face(inner.map((q) => p(...q, TOP(...q) - THICK - .02)), walnut, false);
  // the gallery over the back of the room: maple in front, a glass rail, a dark ceiling below
  const edge = [[8.5, -8.4], [31, -6.6], [40, -7]], loft = [...edge, [44.6, -9.2], [32.7, -13.3], [31.2, -9], [13.7, -16.4], [9, -16.9]]; s.face(loft.map((q) => p(...q, LOFT)), floor); s.face(loft.map((q) => p(...q, LOFT - .75)), low, false); for (let i = edge.length - 1; i > 0; i--) { const f = F(edge[i], edge[i - 1]); flat(s, f, 0, f.l, LOFT - .8, LOFT + .3, maple); s.panel(f(0, LOFT + .3), f(f.l, LOFT + .3), f(f.l, LOFT + 1.1), f(0, LOFT + 1.1), pane, s.thin); s.rod(f(0, LOFT + 1.12), f(f.l, LOFT + 1.12), .03, iron, 5); }
  const side = F(edge[0], [9, -16.9]); flat(s, side, 0, side.l, LOFT - .8, LOFT + .3, maple); for (const u of [13, 20, 27, 34]) s.prism([[u - .4, -9.4], [u + .4, -9.4], [u + .4, -8.6], [u - .4, -8.6]].map((q) => xy(...q)), Z, LOFT - .75, stone);
  // walls behind: brown boards, the bright boards of the bar
  const back = [[8.9, -16.7], [13.6, -16.2], [31.2, -8.9], [32.6, -13.2], [44.8, -9.1]]; for (let i = back.length - 1; i > 0; i--) { const f = F(back[i], back[i - 1]); flat(s, f, 0, f.l, Z, LOFT - .75, brown, .02); flat(s, f, 0, f.l, LOFT, 28.6, brown, .02); }
  D.put(s, 24.5, -5.4, Z, 9, .7, 1.08, stone); D.put(s, 24.5, -5.3, Z + 1.08, 9.3, .95, .06, black); D.rack(s, 21, -7.4, Z + 1.15, 7, 1);
  // black drums hang low over the long tables by the glass, small lamps in the ceiling and below the gallery
  for (const u of [15, 19, 23, 27, 31, 35]) { const v = along(FRONT, u) - 2.2, [x, y] = p(u, v), t = TOP(u, v) - THICK; s.kit.cyl(.52, .52, .55, 16, shade, x, Z + 2.55, -y); s.face(Array.from({ length: 12 }, (_, k) => [x + .48 * Math.cos(k * Math.PI / 6), y + .48 * Math.sin(k * Math.PI / 6), Z + 2.26]), warm, false); s.rod([x, y, Z + 2.8], [x, y, t], .01, iron, 3, true); }
  for (let u = 9; u < 45; u += 3.2) for (const v of [-3.4, -10.5]) { if (v < -9 && u > 28 && u < 33) continue; if (v < -9 && u > 40) continue; const [x, y] = p(u, v); s.kit.box(.14, .02, .14, warm, x, TOP(u, v) - THICK - .05, -y); if (v < -9) s.kit.box(.14, .02, .14, warm, x, LOFT - .79, -y); }
}
function guests(s) {
  const Z = ground(s); for (let i = 0; i < 11; i++) { const u = 13.4 + i * 2.5; D.four(s, u, along(FRONT, u) - 2.2, Z, { id: i, l: 1.3 }); } for (let i = 0; i < 4; i++) D.four(s, 11.4 + i * 2.2, -4.9, Z, { id: 20 + i });
  for (let i = 0; i < 8; i++) { const u = 14.5 + i * 2.2; D.put(s, u, -8.1, Z, 1.9, .14, 1.15, booth); D.put(s, u, -7.75, Z, 1.8, .55, .46, booth); D.put(s, u, -7, Z + .72, 1.1, .7, .05, wood); }
  for (let i = 0; i < 9; i++) { const u = 20.6 + i * .95; D.put(s, u, -4.5, Z + .74, .4, .4, .05, leather); D.put(s, u, -4.32, Z + .79, .38, .035, .3, leather); s.rod(p(u, -4.5, Z), p(u, -4.5, Z + .74), .03, iron, 5, true); } D.bottles(s, 21, -7.4, Z + 1.18, 7, 1);
  for (let i = 0; i < 9; i++) D.four(s, 11 + i * 2.3, -9.7 + i * .1, LOFT, { id: 40 + i, l: .9 }); D.put(s, 10, -3.2, Z, 1.6, .55, 1.1, stone); D.put(s, 10, -3.2, Z + 1.1, 1.75, .65, .05, black);
}
function outside(s) {
  TABLES.forEach(([u, v], i) => D.four(s, u, v, G(s, u, v), { seat: i % 2 ? alu : leather, l: 1, id: 60 + i })); for (const [u, v] of SHADES) D.shade(s, u, v, G(s, u, v), { n: 4, r: 1.95, h: 2.9, low: 2.3 }); for (const u of [12.9, 19.9, 27.2, 34.4]) D.heater(s, u, along(LINE, u) - 1.9, G(s, u, 1));
  // strings of small lamps from the glass to the outer tube
  const bulbs = []; for (let u = 12; u < 39; u += 1.5) { const a = along(FRONT, u) + .1, b = along(LINE, u + .8), n = 6; for (let k = 0; k < n; k++) { const q = (t) => p(u + .8 * t, a + (b - a) * t, CANOPY - .12 - .9 * t * (1 - t)); s.rod(q(k / n), q((k + 1) / n), .006, dark, 3, true); if (k) { const [x, y, z] = q(k / n); s.kit.ball(.035, warm, x, z - .04, -y, 5); bulbs.push([x, y, z - .04]); } } } s.sparks(bulbs, { c: '#ffd89a', size: .3, power: .5 });
}

export function build(s) {
  const Z = ground(s); roof(s); front(s, Z); canopy(s, Z); patio(s, Z); room(s, Z);
  for (const u of [10, 16, 22, 28, 34]) s.lamp(...p(u, along(LINE, u) - 1.4, CANOPY - .2), 3.9, { reach: 8, power: .6, glow: false });
  visited(s, xy(24, 0), 120, [outside, guests]);
}
