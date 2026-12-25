// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The planted roof of the restaurant on Jack Poole Plaza: an even slope of 28 degrees up from the upper path, a gentle one on top, the
// path and the stairs along its high edge, and the box with the big window that stands out of the slope towards the harbour.
// Heights, edges, paths and landings: federal LiDAR 2016, read from the heights and from how brightly each surface sends the light back
// (paving dark, grass bright, the roof of the box darkest). Window, its lean and its grey edge: photos of 2022 to 2026. Guess: the room
// behind it and what covers the box.
// 3D made with: Claude Opus 5.6
import { CURB, line, pathAt, R, slope } from './convention-centre-bank.js';
import { edge, lampglow, lowgrass, smooth, steel, wall } from './convention-centre-finishes.js';
import { FINISH } from '../../../src/world/site.js';

// Along the high edge: d metres from its corner towards the harbour, o metres in from the paving's edge; the roof ends 1.2 m outside of it
export const G = (d, o, z) => R(13.6 + .814 * d - .58 * o, -42.8 + .58 * d + .814 * o, z), OUT = -1.2, INN = 2.6;
export const T = [[209.5, 529, 22.6], [217.5, 526, 23.2], [219.7, 532.5, 22.95], G(49, OUT, 20.65), G(57.5, OUT, 18.05)], LIP = 1.5;
// the west end stands upright above the stairs beside it: from the upper path to the corner at the upper stairs
export const W = [R(1.4, -13.2, 18.5), R(1.55, -17, 20.5), T[0]];
const SIDE = [[2.75, CURB, 11.85, 11.7], [2.3, -4.44, 13.45, 12.8], [1.8, -7.5, 15.15, 12.8], [1.3, -12.3, 17.95, 14.9]];
const crest = (p) => [p, -17 + .0694 * (p - 1.55), 20.5 + .0021 * p], CREST = crest(50.3);
// the stairs from the top down to the plaza, with three landings: d and height of each break
const STAIRS = [[49, 20.6], [51.5, 19.45], [55, 19.45], [57.5, 18.05], [60.3, 18.05], [62.9, 16.6], [66, 16.6], [69.2, 15.07]];
// the box with the window: its roof's corners, counter-clockwise from the harbour side's west corner; the glass leans out over its sill
const BOX = [R(24.6, -5.6, 19.62), R(43.7, -3, 19.62), R(43, -14.1, 19.1), R(28.3, -15.1, 19.1)], SILL = [R(25.5, -6.9, 15.2), R(43.4, -4.4, 15.2)];
const roofing = { c: '#3a3c3d', r: .95, finish: FINISH.rough }, frame = { c: '#2a2e30', r: .5, m: .4 }, rim = { c: '#8f9291', r: .55, m: .35 }, glass = { c: '#8fa9a6', r: .05, finish: FINISH.hall, glow: .1 }, floor = { c: '#5d4a3a', r: .6, glow: .14, finish: FINISH.slabs }, boards = { c: '#7b4d2a', r: .7, glow: .4, finish: FINISH.blocks }, timber = { c: '#a3683a', r: .7, glow: .16, finish: FINISH.slats }, plaster = { c: '#3c4143', r: .9, glow: .2 }, table = { c: '#3a3431', r: .5, glow: .08 }, chair = { c: '#6d3f2a', r: .8, glow: .18 };
const at = (p, z) => [p[0], p[1], z], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function roof(s) { grass(s); path(s); box(s); inside(s); }

const low = (p) => R(p, CURB, pathAt(p) + .28), high = (p) => R(...crest(p));
function grass(s) {
  // the slope, left out where the box stands: west of it, below it, east of it
  const ground = (p, v) => { const y = pathAt(p) + .28, [, w, z] = crest(p); return R(p, v, y + (z - y) * (v - CURB) / (w - CURB)); };
  const left = (t) => { const v = CURB + (crest(24.4)[1] - CURB) * t; return ground(v > -5.9 ? 24.4 : 24.4 + (-5.9 - v) * .4, v); }, right = (t) => { const v = CURB + (crest(43.9)[1] - CURB) * t; return ground(43.9, v); };
  const edgeOf = [...SIDE.map(([p, v, z]) => R(p, v, z)), W[0], W[1]], N = 7, sheet = (l, r, n, rough) => { for (let k = 0; k < N; k++) slope(s, (t) => mix(l(k / N), r(k / N), t), (t) => mix(l((k + 1) / N), r((k + 1) / N), t), n, 2, lowgrass, rough); };
  sheet((t) => { const v = CURB + (-17 - CURB) * t; let i = 1; while (i < edgeOf.length - 1 && back(edgeOf[i])[1] > v) i++; const A = edgeOf[i - 1], B = edgeOf[i], x = back(A)[1], y = back(B)[1]; return mix(A, B, Math.min(1, Math.max(0, (v - x) / (y - x)))); }, left, 8, .05);
  sheet(right, (t) => ground(50.3, CURB + (crest(50.3)[1] - CURB) * t), 3, .05);
  s.ground([low(24.4), low(43.9), right(1 / 7), at(BOX[1], 15.06), at(SILL[1], 15.1), at(SILL[0], 15.1), at(BOX[0], 15.06), left(2 / 7)], lowgrass);
  // the green goes on up to the walls at both ends of the box, a shallow dip along them
  beside(s, left, 2, SILL[0], BOX[3], BOX[0]); beside(s, right, 1, SILL[1], BOX[2], BOX[1]);
  // the last piece runs out in a point between the path and the stairs
  const stair = [[47.4, 20.6], [49, 20.45], [51.5, 19.5], [55, 19.05], [57.5, 18.05], [60.3, 17.4], [63, 16.8], [66, 16.05], [67.3, 15.1]].map(([d, z], i, l) => i ? i === l.length - 1 ? R(66.8, CURB, z) : G(d, INN - .2, z) : high(50.3)), foot = stair.map((_, i) => low(50.3 + (66.8 - 50.3) * i / (stair.length - 1))); foot[foot.length - 1] = stair.at(-1);
  slope(s, line(foot), line(stair), 16, 6, lowgrass, .06); s.ground([G(66, INN - .2, 16.05), R(66.8, CURB, 15.1), G(69.2, INN - .2, 15.07)], lowgrass);
  // on top it rises slowly towards the plaza
  s.ground([W[1], high(24.4), high(43.9), high(50.3), G(49, INN - .2, 20.45), G(36, INN - .2, 21.1), G(24, INN - .2, 21.7), G(12, INN - .2, 22.25), G(0, INN - .2, 22.8), R(8, -41, 22.5), R(6.2, -36.4, 22.2), R(1.9, -36.4, 22.15)], lowgrass);
  // the wall beside the stairs of the level walk, with a rail on it
  const top = edgeOf.slice(0, 5); for (let i = 0; i < 4; i++) { const A = top[i], B = top[i + 1], za = SIDE[i][3], zb = SIDE[i + 1]?.[3] ?? 15; s.panel(at(A, Math.min(za, zb) - .4), at(B, Math.min(za, zb) - .4), B, A, wall); }
  s.coping([...top, W[1]].map((q) => at(q, q[2] + .02)), .22, .3, wall, { solid: false, sink: .3 }); s.railing([...top, W[1]].map((q) => at(q, q[2] + .24)), .85, steel, 2.4).railing([W[1], T[0]], 1.05, steel, 2.4); s.solid([top[0], top[2], top[4], W[1]], 19, false);
}
// `edge` is the side of a sheet of the slope, whose rows lie at every seventh of it: from the row `from` on, the ground between it and the wall from `foot` to `end`
function beside(s, edge, from, foot, end, eave) {
  const a = back(foot)[1], b = back(end)[1], rows = []; for (let k = from + 1; k <= 7; k++) { const q = edge(k / 7), t = Math.min(1, Math.max(0, (back(q)[1] - a) / (b - a))), w = mix(foot, end, t); rows.push([q, at(w, Math.min(q[2] - .04, 15.1 + .75 * t * (a - b), 19.75 - .5 * t))]); }
  s.ground([edge(from / 7), rows[0][0], rows[0][1], at(foot, 15.1), at(eave, 15.06)], lowgrass); for (let i = 1; i < rows.length; i++) s.ground([rows[i - 1][0], rows[i][0], rows[i][1], rows[i - 1][1]], lowgrass); s.ground([rows.at(-1)[0], high(back(end)[0]), rows.at(-1)[1]], lowgrass);
}
const back = ([x, y]) => [(x - 182) * .773 + (y - 557) * .634, -(x - 182) * .634 + (y - 557) * .773];

function path(s) {
  const cap = { c: '#5b5f61', r: .6, m: .3 }, deck = [[0, 22.9], [12, 22.35], [24, 21.8], [36, 21.2], [49, 20.6]], z0 = 22.9;
  s.ground([T[0], T[1], T[2], G(0, 0, z0), G(0, INN - .2, z0), R(8, -41, 22.6), R(6.2, -36.4, 22.3), R(1.9, -36.4, 22.3)], smooth);
  s.run(deck.map(([d, z]) => [G(d, 0, z), G(d, INN - .2, z)]), [smooth]); for (let i = 1; i < deck.length; i++) { const [[d, z], [e, y]] = [deck[i - 1], deck[i]]; s.face([G(d, OUT, z + .05), G(e, OUT, y + .05), G(e, 0, y), G(d, 0, z)], cap); }      // nobody stands on the cap, it lies outside the railing
  // four flights and three landings, on solid concrete towards the plaza
  for (let i = 0; i < STAIRS.length - 1; i++) { const [d, z] = STAIRS[i], [e, y] = STAIRS[i + 1]; if (y < z) { s.steps(G(e, OUT, y), G(e, INN - .2, y), G(d, OUT, z), G(d, INN - .2, z), smooth, { rise: .165 }); } else s.ground([G(d, OUT, z), G(e, OUT, y), G(e, INN - .2, y), G(d, INN - .2, z)], smooth);
    if (d >= 57) s.panel(G(d, OUT, 14.4), G(e, OUT, 14.4), G(e, OUT, y), G(d, OUT, z), wall); }
  // above the dark edge of the roof, which falls in one straight line, the side of the landing and of the flight below it is closed as well
  const line_ = (d) => T[3][2] + (T[4][2] - T[3][2]) * (d - 49) / 8.5, meet = 49 + 8.5 * (T[3][2] - 19.45) / (T[3][2] - T[4][2]); s.panel(G(meet, OUT, 19.45), G(55, OUT, line_(55)), G(55, OUT, 19.45), G(meet, OUT, 19.45), wall).panel(G(55, OUT, line_(55)), G(57.5, OUT, 18.05), G(57.5, OUT, 18.05), G(55, OUT, 19.45), wall);
  s.ground([G(69.2, OUT, 15.07), G(69.2, INN - .2, 15.07), R(66.8, CURB, pathAt(66.8)), R(74, CURB, 15.05), R(74, -1, 15.05), G(73.5, OUT, 15.07)], smooth);
  // a low edge stone goes on from the wall and closes the wedge between the landing and the plaza. It lies on the height of the ground that the map has there
  const stone = [[68.7, OUT + .1], [73.5, OUT + .1], [73.5, OUT - .65], [68.7, OUT - .65]].map(([d, o]) => G(d, o, 15.285 - .034 * (d - 69))); s.ground(stone, smooth, { under: .5 }); stone.forEach((p, i) => { const q = stone[(i + 1) % 4]; s.panel(at(p, 14.7), at(q, 14.7), q, p, wall); });
  const rim_ = [...deck, ...STAIRS.slice(1)]; s.coping(rim_.map(([d, z]) => G(d, INN - .1, z)), .14, .2, edge, { solid: false, sink: .9 });
  s.railing([T[0], T[1], T[2], ...rim_.map(([d, z]) => G(d, 0, z))], 1.05, steel, 2.2); s.solid([T[0], T[1], T[2], T[3]], 21, false); s.solid([T[3], T[4]], 18, false); s.solid([T[4], G(68, OUT)], 16, false);
}

function box(s) {
  const [a, b, c, d] = BOX, [e, f] = SILL, H = .5, under = 18.7;
  s.ground([a, b, c, d], roofing, { under: H }); BOX.forEach((p, i) => { const q = BOX[(i + 1) % 4]; if (i !== 2) s.panel(at(p, under), at(q, under), at(q, q[2] + .1), at(p, p[2] + .1), rim); }); s.coping([d, a, b, c].map((p) => at(p, p[2])), .1, .22, rim, { solid: false, sink: .05 });
  const m = back(c), n = back(d); s.panel(at(d, 18.6), at(c, 18.6), high(m[0]), high(n[0]), wall);      // where the box meets the crest
  s.curtain(e, f, at(mix(a, b, .015), under), at(mix(a, b, .985), under), { bay: 2.7, row: 9, glass, frame });
  // the ends: glass beside the front, then a concrete wall that follows the slope
  for (const [p, q, r] of [[e, a, d], [f, b, c]]) { const u = mix(q, r, .42); s.panel(at(p, 15), at(u, 15), at(u, under), at(q, under), glass, s.glass); s.panel(at(u, 15), at(r, 15), at(r, under), at(u, under), wall); s.rod(at(p, 15.1), at(q, under), .09, rim, 4).rod(at(u, 15.1), at(u, under), .07, frame, 4); }
  s.railing([high(24.4), high(43.9)], 1.05, steel, 2.4);      // a guess: something must keep people on the green from the drop behind the box
  s.coping([at(SILL[0], 15.1), at(SILL[1], 15.1)], .12, .5, edge, { solid: false, sink: .3 }); s.solid([d, e, f, c], 19.6, false);
}

// a dining room: floor, warm wall at the back, tables along the window with a lamp over each
function inside(s) {
  const [e, f] = SILL, c = R(42.8, -13.6, 0), d = R(28.6, -14.6, 0); s.face([e, f, c, d].map((p) => at(p, 15.15)), floor); s.face([BOX[0], BOX[1], c, d].map((p) => at(p, 18.55)), timber, false); s.panel(at(d, 15.1), at(c, 15.1), at(c, 19), at(d, 19), boards); s.panel(at(f, 15.1), at(c, 15.1), at(c, 19), at(f, 19), plaster).panel(at(d, 15.1), at(e, 15.1), at(e, 19), at(d, 19), plaster);
  const lamps = [], r = Math.atan2(f[1] - e[1], f[0] - e[0]); for (const v of [.2, .55]) for (let k = 0; k < 6; k++) { const [x, y] = mix(mix(e, f, (k + .6) / 6.2), mix(d, c, (k + .6) / 6.2), v), z = 15.15; s.box(x, y, z + .7, .9, .8, .05, table, r); s.rod([x, y, z], [x, y, z + .7], .04, table, 4); for (const o of [-.75, .75]) { const u = x + Math.cos(r) * o, w = y + Math.sin(r) * o; s.box(u, w, z + .42, .45, .45, .06, chair, r).box(u + Math.cos(r) * Math.sign(o) * .21, w + Math.sin(r) * Math.sign(o) * .21, z + .45, .05, .45, .42, chair, r); } s.rod([x, y, 17.1], [x, y, 18.95], .012, table, 3); s.kit.ball(.16, lampglow, x, 17, -y, 8); lamps.push([x, y, 17]); }
  s.sparks(lamps, { c: '#ffcf8f', size: 1, power: .7 });
}
