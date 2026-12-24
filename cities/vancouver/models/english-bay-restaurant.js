// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The restaurant on the beach at English Bay, built in 2012: two floors of glass and timber set into the slope between Beach Avenue and
// the seaside path. From the street one sees only the upper floor, from the beach both, with a patio behind a low wall full of grass.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Heights of roofs, terrace, patio, yard and stairs, and
// where the trees stand: federal laser scan, 2016. Rooms and levels: the architects' plans shown to the Park Board in 2008. Looks: two
// photos of the beach side of 2012, photos of the street side and the rooms on greenbuildingaudiotours.com. Looked at, none is in here.
// Guesses: the gate of the terrace, the colours of single glass panels, what stands in the yard, how the tables are counted out.
// The name and the emblem are our own joke.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { cactus, words, wordsWidth } from './convention-centre-finishes.js';
import { BAY, F, V0, Z, box, flat, inside, p, patio, rooms, solids } from './english-bay-restaurant-inside.js';

export const at = { x: -1578, y: 238, radius: 900 };

const { PATIO, LAND, UP } = Z;
const frost = { c: '#c9cfcf', r: .45, m: .35 }, steel = { c: '#8b979c', r: .5, m: .45 }, dark = { c: '#23272a', r: .5, m: .4 }, glass = { c: '#9db4b3', r: .06, m: .1 }, green = { c: '#8fc3b4', r: .1, m: .1 }, soffit = { c: '#a8622f', r: .75, glow: .05, finish: FINISH.boards }, glulam = { c: '#c98a4a', r: .7 }, cedar = { c: '#a9552c', r: .75, finish: FINISH.boards }, planted = { c: '#69713f', r: 1, finish: FINISH.meadow }, cement = { c: '#b5b2aa', r: .9, finish: FINISH.concrete }, band = { c: '#d3d4d0', r: .7 }, louvre = { c: '#8a8f90', r: .55, m: .3, finish: FINISH.cladding }, pave = { c: '#a19e97', r: .92, finish: FINISH.slabs }, brick = { c: '#8d4b3d', r: .9, finish: FINISH.herring }, soil = { c: '#4a3b2c', r: 1 }, hedge = { c: '#2f4a2a', r: 1 }, sign = { c: '#fbf9f2', r: .16, glow: 1 }, grey = { c: '#59666b', r: .5, m: .4 }, bin = { c: '#2c3033', r: .7 };
// panes of coloured glass with streaks, from pale yellow to dark wine red
const GLOW = ['#b5481f', '#c9651f', '#9c3a20', '#d58a3a', '#b0572c', '#83342a', '#c47d55'].map((c) => ({ c, r: .18, m: .05, glow: .035 })), tone = (i, k) => GLOW[(i * 5 + k * 3 + (i * k) % 4) % 7];
const ROOF = [[1.75, 6.3], [10.5, 6.3], [10.5, 29.6], [5.8, 29.6], [5.8, 26.9], [1.75, 26.9]], TOP = 10.95, WING = [6.4, 29.4, 9.35, 40.7], HIGH = 10.15;

// a wall of panes with coloured streaks: `n` panes, each of a few strips
function streaks(s, f, a, b, z0, z1, n, rows, id) {
  const w = (b - a) / n, h = (z1 - z0) / rows; flat(s, f, a, b, z0, z1, dark); for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { const y = (j) => j <= 0 ? z0 + .03 : j >= rows ? z1 - .03 : z0 + h * (j + .5 * Math.sin((id + i) * 2.7 + j * 1.9)); flat(s, f, a + i * w + .03, a + (i + 1) * w - .03, y(k), y(k + 1), tone(id + i, k), .03); }
}
// glass from a to b between dark or pale posts, with one bar across it
function windows(s, f, a, b, z0, z1, n, mid, st, r = .05) {
  s.panel(f(a, z0), f(b, z0), f(b, z1), f(a, z1), glass, s.thin); for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; s.rod(f(t, z0), f(t, z1), r, st, 4); } for (const z of [z0 + .04, mid, z1 - .04]) if (z) s.rod(f(a, z), f(b, z), r * .8, st, 4);
}

// The thin roof: boards below, timber beams that stick out, a rim of coloured glass between two strips of metal, plants on top.
function roof(s) {
  const pts = ROOF.map((q) => p(...q, 0).slice(0, 2)), n = ROOF.length; s.face(ROOF.map((q) => p(...q, TOP - .04)), planted); s.face(ROOF.map((q) => p(...q, 10.27)), soffit, false);
  ROOF.forEach((a, i) => { const f = F(a, ROOF[(i + 1) % n]), l = f.l, m = Math.max(1, Math.round(l / 2.6)); flat(s, f, -.03, l + .03, 10.27, 10.38, frost, .03); streaks(s, f, 0, l, 10.38, 10.78, m, 1, i * 3); flat(s, f, -.05, l + .05, 10.78, TOP, frost, .05); s.panel(f(-.05, TOP, .05), f(l + .05, TOP, .05), f(l + .05, TOP, -.12), f(-.05, TOP, -.12), frost); s.panel(f(-.05, 10.78, 0), f(l + .05, 10.78, 0), f(l + .05, 10.78, .05), f(-.05, 10.78, .05), frost); });
  for (let v = V0; v < 26.5; v += BAY * 2) { const o = box(1.82, v - .11, 10.2, v + .11); s.prism(o, 9.98, 10.28, glulam); } s.solid(pts, TOP);
  // what the scan sees on the wing: one flat roof, lower than the other, and behind its panels the lift, bins and pipes
  const [u0, v0, u1, v1] = WING; s.prism(box(u0, v0, u1, v1), PATIO - .3, HIGH - .06, louvre, { solid: true, top: planted }); s.coping([...box(u0, v0, u1, v1), p(u0, v0)].map((q) => [q[0], q[1], HIGH - .12]), .12, .14, frost, { solid: false, sink: .02 });
}

// The upper floor: tall windows to the sea and the street, the wall of cedar with the name, the door below a tilted plate.
function upper(s) {
  const G = UP + .1, H = 10.27, end = V0 + BAY * 12, west = F([2.7, end], [2.7, V0]); windows(s, west, 0, west.l, G, H, 12, 8.8, frost, .06);
  for (const [a, b, n] of [[[6.5, 26], [2.7, end], 3], [[6.5, 29.4], [6.5, 26], 2], [[2.7, V0], [10, V0], 5]]) { const f = F(a, b); windows(s, f, 0, f.l, G, H, n, 8.8, frost, .05); }
  const e = F([10, V0], [10, 29.4]), door = 24.05 - V0; flat(s, e, 0, e.l, UP - .4, UP + .16, cement, .04); windows(s, e, 0, door, UP + .16, H, 11, 10, dark, .055); windows(s, e, door + 1.05, 25.7 - V0, UP + .16, H, 1, 10, dark, .055); s.panel(e(door, 10), e(door + 1.05, 10), e(door + 1.05, H), e(door, H), glass, s.thin);
  // the door: a frame of bright metal round one pane, and its handle
  s.panel(e(door + .1, UP + .1), e(door + .95, UP + .1), e(door + .95, 9.85), e(door + .1, 9.85), glass, s.thin); for (const t of [door + .05, door + 1]) s.box(...e(t, UP), .1, .12, 2.6, frost, e.a); s.box(...e(door + .525, 9.84), 1.05, .12, .16, frost, e.a); s.box(...e(door + .525, UP), .85, .08, .22, frost, e.a); s.rod(e(door + .2, UP + .8, .1), e(door + .2, UP + 1.7, .1), .02, frost, 5);
  // the plate above it rises towards the street, with lamps in its lower side
  const q = [p(10.05, 21.9, 10.42), p(12, 21.5, 10.72), p(12, 26, 10.72), p(10.05, 25.6, 10.42)]; s.slab(q, .1, { top: frost, edge: frost, under: { c: '#a8a294', r: .6, glow: .07 } }); s.rod(p(11.3, 25.45, 7.3), p(11.3, 25.45, 10.55), .06, steel, 8); s.solid([p(11.25, 25.45), p(11.35, 25.45)], 10, false);
  for (const v of [22.3, 23.3, 24.3, 25.2]) s.kit.ball(.045, sign, ...((a) => [a[0], a[2], -a[1]])(p(11, v, 10.45)), 6);
  // cedar, with a bench that carries a clipped hedge
  const a = 25.7 - V0, b = 29.55 - V0; flat(s, e, a, b, UP + .1, 10.27, cedar, .12); s.panel(e(a, UP + .1, 0), e(a, UP + .1, .12), e(a, 10.27, .12), e(a, 10.27, 0), cedar); s.prism(box(9.9, 25.75, 10.6, 29.9), 7.22, 7.5, cement, { solid: true }); s.prism(box(10, 25.7, 10.68, 29.95), 7.5, 8, cedar, { solid: true, top: cedar }); s.prism(box(10.16, 26.35, 10.58, 29.1), 7.98, 8.42, hedge);
  // north of it the low wing: panes in fiery colours, with one dark door
  const w = F([9.35, 29.4], [9.35, 40.7]), w2 = F([9.35, 40.7], [6.4, 40.7]), w3 = F([6.4, 40.7], [6.4, 29.4]); flat(s, w, .4, 1.7, 7.3, 9.75, dark, .05); streaks(s, w, 1.8, w.l, 7.42, HIGH - .1, 6, 11, 2); flat(s, w, 0, 1.8, 9.75, HIGH - .1, tone(1, 2), .03); streaks(s, w2, 0, w2.l, 7.42, HIGH - .1, 2, 11, 11); streaks(s, w3, 0, w3.l, 7.42, HIGH - .1, 7, 11, 14);
  for (const [t, n] of [[2.6, 1], [5.4, 2], [8.6, 1]]) for (let k = 0; k < n; k++) { flat(s, w3, t + k * 1.05, t + 1 + k * 1.05, PATIO, PATIO + 2.3, grey, .03); }
}

// The lower floor: glass to the patio between grey posts, below a long pane of green glass, and in the north a pale band above it.
function lower(s) {
  const T = 6.98, top = V0 + BAY * 12, n = Math.floor((top - .5) / BAY), w = F([.45, top], [.45, 0]), end = n * BAY; windows(s, w, 0, end, PATIO + .06, T, n, 6.3, steel, .06); flat(s, w, end, w.l, PATIO - .4, T, cement); flat(s, w, 0, w.l, T, UP + .02, steel, .02);
  for (const [a, b, m] of [[[4.85, top], [.45, top], 3], [[4.85, 29.4], [4.85, top], 2], [[6.4, 29.4], [4.85, 29.4], 1]]) { const f = F(a, b); windows(s, f, 0, f.l, PATIO + .06, T, m, 0, steel, .05); flat(s, f, -.05, f.l + .05, T, UP + .3, band, .06); flat(s, f, 0, f.l, PATIO - .4, PATIO + .1, cement, .02); s.panel(f(-.05, UP + .3, .06), f(f.l + .05, UP + .3, .06), f(f.l + .05, UP + .3, -.2), f(-.05, UP + .3, -.2), band); }
  s.face([[.45, top], [2.7, top], [2.7, V0 - .9], [.45, V0 - .9]].map((q) => p(...q, UP + .02)), green); s.face([[4.85, 29.4], [4.85, 26.02], [6.5, 26.02], [6.5, 29.4]].map((q) => p(...q, UP + .02)), soil);
  const s0 = F([.45, 0], [10.2, 0]); flat(s, s0, 0, s0.l, LAND - .5, UP - .02, cement); flat(s, s0, 1.4, 2.4, LAND, LAND + 2.1, grey, .03);
  // green glass on thin brackets over the first tables, and the name standing on its edge
  const u0 = -1.35; s.panel(p(u0, 0, 7.17), p(.45, 0, 7.29), p(.45, top + .1, 7.29), p(u0, top + .1, 7.17), green, s.glass); const c = F([u0, top + .15], [u0, -.05]); flat(s, c, 0, c.l, 7.05, 7.2, steel); s.panel(c(0, 7.05, -.05), c(0, 7.2, -.05), c(c.l, 7.2, -.05), c(c.l, 7.05, -.05), steel); for (let i = 0; i <= n; i += 1) { const v = top - i * BAY; s.rod(p(u0, v, 7.1), p(.45, v, 7.12), .035, steel, 4); }
  const o = [[.45, 0], [.45, top], [4.85, top], [4.85, 29.4], [6.4, 29.4]].map((q) => p(...q, 0)); for (let i = 0; i < o.length - 1; i++) s.rails.push(...o[i].slice(0, 2), ...o[i + 1].slice(0, 2), 7.3, 3); const a = p(.45, 0), b = p(10.2, 0); s.rails.push(a[0], a[1], b[0], b[1], 7.3, 3);
}

// Where the wall along the path runs: [along the building, how far out]; the grass grows between it and the tables.
const BED = [[-3.5, 28], [.2, 26.1], [4.82, 26.1], [4.82, 29.4], [4.7, 36.3], [-2.6, 36.3]], EDGE = [[-.3, -1.95], [4, -2.3], [8, -2.8], [12, -3.2], [16, -3.55], [20, -3.95], [22.6, -4.2]], REST = 10.2, WAY = .55;
function ground(s) {
  s.clear(box(6.8, -.1, 9.95, 29.4)); s.run([0, 13, 26].map((v) => [p(.45, v, PATIO), p(6.9, v, PATIO)]), rooms.floor); s.run([26, 29.4].map((v) => [p(4.85, v, PATIO), p(6.9, v, PATIO)]), rooms.floor);
  s.run(EDGE.map(([v, u]) => [p(u, v, PATIO), p(.45, v, PATIO)]).concat([[p(-4.2, 22.61, PATIO), p(.45, 22.61, PATIO)], [p(-4.3, 26, PATIO), p(.45, 26, PATIO)]]), pave).ground([p(-4.3, 26, PATIO), p(.45, 26, PATIO), p(.2, 26.1, PATIO), p(-3.5, 28, null)], pave).ground(BED.map((q) => p(...q, PATIO + .45)), soil); s.run(EDGE.map(([v, u]) => [[...p(u - WAY, v).slice(0, 2), null], [...p(u - .02, v).slice(0, 2), null]]), cement); s.run([22.6, 26, 28, 32, 36.3].map((v, i) => [[...p([-4.8, -5, -5.1, -5.6, -5.8][i], v).slice(0, 2), null], i < 2 ? p([-4.22, -4.3][i], v, PATIO) : [...p([-3.5, -3.1, -2.6][i - 2], v).slice(0, 2), null]]), pave);
  // the yard with the bins, reached from the path in the north
  s.run([29.4, 36.3].map((v) => [p(4.7, v, PATIO), p(6.4, v, PATIO + .05)]), cement); s.run([36.3, 41.4].map((v, i) => [[...p([-5.8, -2.2][i], v).slice(0, 2), null], [...p([-2.6, -1][i], v).slice(0, 2), null], p(4.7, v, PATIO + .05), p(6.4, v, PATIO + .05)]), cement);
  // terrace above the lower floor, paving to the street with a mat of red brick before the door
  s.run([0, 3.6, V0].map((v) => [p(.45, v, UP), p(10, v, UP)]), rooms.deck, { under: .3 });
  const out = [[-5.8, 19.9], [-.6, 19.6], [4, 19], [9, 17.9], [14, 17.1], [21, 16.9], [27, 17.1], [31, 17.9], [37, 18.9]]; s.inlay([{ line: [p(12, 23.7).slice(0, 2), p(15.6, 23.7).slice(0, 2)], width: 3.6, style: brick }], () => { s.run(out.slice(0, 2).map(([v, u]) => [p(14.3, v, UP - .04), [...p(u, v).slice(0, 2), null]]), pave); s.run(out.slice(1).map(([v, u]) => [p(v > 29 ? 9.3 : 10, v, UP), p(14.3, v, UP - .04), [...p(u, v).slice(0, 2), null]]), pave); s.run([37, 41.2].map((v, i) => [p(9.3, v, UP - i * .1), i ? [...p(14.3, v).slice(0, 2), null] : p(14.3, v, UP - .04), [...p(18.4 + i * .5, v).slice(0, 2), null]]), pave); });
  // the way down to the beach between here and the bathhouse: a long flight, a landing, a short flight, and flat ground up to the path
  s.steps(p(9.5, -5.4, LAND), p(9.5, -.6, LAND), p(14.3, -5.4, UP - .04), p(14.3, -.6, UP - .04), cement); s.run([-5.4, -.6].map((v) => [p(3.5, v, LAND), p(9.5, v, LAND)]), cement); s.steps(p(1.7, -5.4, 3.86), p(1.7, -.6, 3.86), p(3.5, -5.4, LAND), p(3.5, -.6, LAND), cement);
  s.run([-15.25, -11, -5.4, -.6, -.3].map((v, i) => [[...p([-1.25, -1.7, -2.25, -2.45, -2.5][i], v).slice(0, 2), null], i ? p(1.7, v, 3.86) : [...p(1.7, v).slice(0, 2), null], ...(i < 3 ? [i ? p(7.6, v, 3.9) : [...p(6.6, v).slice(0, 2), null]] : [])]).slice(0, 3), pave); s.run([-5.4, -.6, -.3].map((v, i) => [[...p([-2.25, -2.45, -2.5][i], v).slice(0, 2), null], p(1.7, v, 3.86)]), pave);
}

// low walls, the grass, rails, the tall fence that closes the stairs at night
function edges(s) {
  const wall = (line, h, w, st = cement, o) => s.coping(line, h, w, st, o), line = EDGE.map(([v, u]) => p(u - .08, v, PATIO)); wall(line, .42, .16, cement, { sink: .9 }); const back = EDGE.map(([v, u]) => p(u + .52, v, PATIO)); wall(back, .3, .1); wall([line[0], p(.45, -.3, PATIO)], .42, .16, cement, { sink: .9 }); wall([line.at(-1), back.at(-1)], .42, .16);
  for (let i = 0; i < EDGE.length - 1; i++) { const [v, u] = EDGE[i], [w, t] = EDGE[i + 1]; s.panel(p(u, v, PATIO + .32), p(u + .5, v, PATIO + .32), p(t + .5, w, PATIO + .32), p(t, w, PATIO + .32), soil); }
  // the raised bed at the corner with the two old trees
  const bed = BED.map((q) => p(...q, PATIO)); wall([bed[1], bed[0], bed[5], bed[4], bed[3]], .55, .2, cement, { sink: .6 });
  s.tree(...p(-.5, 28.4), 11.5, 4.6, 0, PATIO + .45).tree(...p(2, 32.6), 11, 4.4, 0, PATIO + .45).tree(...p(11.7, .4), 13, 4.8, 0, UP);
  // terrace: glass to the sea and the stairs, dark posts to the street with a gate between them
  const g = (a, b) => { const f = F(a, b); s.panel(f(.05, UP + .08), f(f.l - .05, UP + .08), f(f.l - .05, UP + 1.05), f(.05, UP + 1.05), green, s.glass); s.railing([f(0, UP), f(f.l, UP)], 1.1, grey, 1.56); }; g([.6, V0 - .9], [.6, .15]); g([.6, .15], [9.95, .15]); g([2.7, V0 - .9], [.6, V0 - .9]); g([9.95, .15], [9.95, 4.7]); g([9.95, 6], [9.95, V0]);
  // both sides of the stairs, and the wall that holds the bank south of them
  const side = (v) => { for (const [a, b, z, y] of [[14.3, 9.5, UP - .04, LAND], [9.5, 3.5, LAND, LAND], [3.5, 1.7, LAND, 3.86]]) s.railing([p(a, v, z), p(b, v, y)], .95, grey, 1.6); }; side(-.75); side(-5.25); const f = F([10.2, -.6], [14.3, -.6]); s.panel(f(0, LAND), f(f.l, LAND), f(f.l, UP - .05), f(0, UP - .05), cement); s.panel(p(9.9, 0, LAND), p(9.9, -.62, LAND), p(9.9, -.62, UP), p(9.9, 0, UP), cement); s.railing([p(10.1, -.5, UP), p(14.3, -.5, UP)], 1.05, grey, 1.4);
  const bank = [[14.6, -5.6], [9.5, -5.6], [7.75, -5.6], [7.75, -11], [6.75, -15.2]].map(([u, v], i) => { const [x, y] = p(u, v), low = i < 2 ? (i ? LAND : UP) : 3.9; return [x, y, Math.max(low + .12, s.height(p(u + (i > 1 ? .5 : 0), v - .5).slice(0, 2)) + .1)]; }); for (let i = 0; i < bank.length - 1; i++) wall([bank[i], bank[i + 1]], .12, .22, cement, { sink: 3.6 }); wall([p(.6, -5.6, 3.86), p(7.75, -5.6, 3.86)], .5, .2, cement, { sink: .5 });
  // upright dark bars, 3.7 m high; the gate in the middle stands open
  const gate = F([1.5, -.6], [1.5, -5.6]); for (const [a, b] of [[0, 1.5], [3.3, 5]]) { for (let t = a; t <= b + .01; t += .125) s.box(...gate(t, 3.8), .035, .035, 3.7, dark, gate.a); for (const z of [3.95, 7.4]) s.rod(gate(a, z), gate(b, z), .035, dark, 4); s.solid([gate(a, 0), gate(b, 0)], 7.5, false); }
  s.railing([p(6.5, 41.3, PATIO + .1), p(1, 41.3, PATIO + .1)], 1, grey, 1.8);
}

// A slab of streaked glass on edge that carries the name upright, beside the stairs.
function pylon(s) {
  const [x, y] = p(13.6, .6), z = UP - .05, a = Math.atan2(-.1538, .9881), H = 4.2, f = frame(p(13.1, .52), p(14.1, .52)), k = frame(p(14.1, .68), p(13.1, .68)); s.box(x, y, z, 1.3, .5, .15, cement, a); s.box(...p(13.15, .6, z + .15), .12, .22, H, dark, a); s.solid([p(13.1, .6), p(14.1, .6)], z + H, false);
  for (const [q, u] of [[f, .13], [k, 0]]) { for (let i = 0; i < 8; i++) flat(s, q, u, u + .87, z + .15 + i * H / 8, z + .15 + (i + 1) * H / 8, { ...tone(3, i), glow: .16 }, 0); const t = [0, 1].map((j) => q(u + .5 + j * 1e-3, 0)); [...'CACTUS CLIQUE'].forEach((c, i) => { if (c !== ' ') words(s, c, q(0, 0), q(1, 0), u + .5 - wordsWidth(c, .2) / 2, z + H - .35 - i * .27, .2, sign, { out: .03, bold: .16 }); }); }
}
function name(s) {
  // on the cedar wall, and standing on the edge of the green glass towards the beach
  const h = .27, l = wordsWidth('CACTUS CLIQUE', h) + h * 1.5, a = p(10.12, 25.7), b = p(10.12, 29.55), t = 29.55 - 25.7 - l - .32; cactus(s, a, b, t - .12, 9.2, h * 1.9, sign, { out: .05 }); words(s, 'CACTUS CLIQUE', a, b, t + h * 1.5, 9.33, h, sign, { out: .05, bold: .15 });
  const H = .42, c = p(-1.37, 25.9), d = p(-1.37, 15); cactus(s, c, d, .1, 7.2, H * 1.7, sign, { out: .02 }); words(s, 'CACTUS CLIQUE', c, d, .25 + H * 1.5, 7.24, H, sign, { out: .02, bold: .15 });
}

export function build(site) {
  const s = site; ground(s); roof(s); upper(s); lower(s); edges(s); pylon(s); name(s); inside(s); solids(s); s.ledges(cement, 3);
  for (let i = 0; i < 4; i++) s.box(...p(5.7, 33 + i * .75, PATIO + .05), .75, .62, 1.05, bin, Math.atan2(-.1538, .9881)); s.lamp(...p(11.4, 23.8, 10.3), 2.9, { reach: 8, power: .8, glow: false }); for (const v of [4, 11, 18, 24]) s.lamp(...p(-1.2, v, 6.9), 2.8, { reach: 7, power: .55, glow: false });
  visited(s, p(3, 14), 120, patio);
}
