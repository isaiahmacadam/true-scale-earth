// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The restaurant building on Jack Poole Plaza: glass on three sides under a planted roof (plaza-restaurant-roof.js), a room behind the
// glass, a glass lift and stairs to the roof. The patio is in plaza-restaurant-patio.js. It is the Cactus Clique, our own joke.
// Levels and outline: federal LiDAR 2016 and OpenStreetMap. Roof edge, lift, place and size of the large name: photos of 2010 to 2025.
// The room as its architects (Acton Ostry, Assembledge) and Archello describe it: oval bar in upright wood with red leather stools
// and about sixty glass globes, slate floor, slats of Douglas fir, brown leather. Guesses: where bar, benches and tables stand.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { black, cactus, lampglow, pale, paving, smooth, steel, wall, words, wordsWidth } from './convention-centre-finishes.js';
import { R } from './convention-centre-bank.js';
import { Q, WEST } from './convention-centre-plaza.js';
import { shift } from './convention-centre-harbour.js';
import { patio } from './plaza-restaurant-patio.js';
import { dining } from './parts/dining.js';
import { LIP, roof, T, W } from './plaza-restaurant-roof.js';

const dark = { c: '#33383b', r: .5, m: .4, finish: FINISH.ribs }, bars = { c: '#2a2e30', r: .5, m: .4 }, timber = { c: '#a3683a', r: .7, glow: .16, finish: FINISH.slats }, glass = { c: '#8fa9a6', r: .05, finish: FINISH.hall, glow: .1 };
const floor = { c: '#3b3e40', r: .6, glow: .06, finish: FINISH.slabs }, boards = { c: '#8a5a33', r: .7, glow: .26, finish: FINISH.ribs }, plaster = { c: '#3c4143', r: .9, glow: .3 }, counter = { c: '#2e2a27', r: .4, glow: .12 }, top = { c: '#b8a68c', r: .35, glow: .25 }, shelf = { c: '#ffc877', r: .5, glow: .85 };
const bottle = ['#4f6b3a', '#8a4b1f', '#c9b27a', '#35505a'].map((c) => ({ c, r: .2, glow: .5 })), booth = { c: '#4a2e20', r: .6, glow: .12 }, red = { c: '#8c2a22', r: .55, glow: .16 }, table = { c: '#a9794a', r: .55, glow: .14 }, globe = { c: '#ffe3b8', r: .3, glow: .9 }, frame = { c: '#26282a', r: .6, m: .3 };

const { chair } = dining((x, y, z) => [x, y, z], 0);      // placed in city coordinates
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), at = (p, z) => [p[0], p[1], z], far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const GROUND = [15.7, 15.85, 16.05, 15.4, 15.2], BACK = 1.6;      // the plaza below the edge of the roof

export function restaurant(s) { roof(s); front(s); room(s); patio(s); way(s); name(s); }

// dark ribbed edge, wood ceiling below it, glass set back. The low end is closed by a wall between the glass and the bank.
const INNER = shift(T, BACK);
function front(s) {
  T.slice(1).forEach((b, i) => { const a = T[i], A = INNER[i], B = INNER[i + 1], za = a[2] - LIP, zb = b[2] - LIP; s.panel(at(a, za), at(b, zb), b, a, dark); s.face([at(a, za), at(b, zb), at(B, zb), at(A, za)], timber, false); s.curtain(at(A, GROUND[i]), at(B, GROUND[i + 1]), at(A, za), at(B, zb), { bay: 1.9, row: 2.4, glass, frame: bars }); s.solid([A, B], 22, false); });
  // a dark plinth below the glass, up to the floor inside, and the paving between it and the plaza
  const base = INNER.map((p, i) => at(p, [16.24, 16.24, 16.24, 15.5, 15.24][i])), o = shift(T, BACK - .05); for (let i = 0; i < 4; i++) s.panel(at(o[i], 14.9), at(o[i + 1], 14.9), at(o[i + 1], base[i + 1][2]), at(o[i], base[i][2]), dark);
  const foot_ = (x, y) => { let best = [1e9]; for (let i = 1; i < 4; i++) { const a = INNER[i], b = INNER[i + 1], t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / far(a, b) ** 2)), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = far(p, [x, y]); if (d < best[0]) best = [d, p]; } return best[1]; };
  const strip = WEST.map(([v, u, z]) => { const p = Q(u, v, z); return [[...foot_(p[0], p[1]), z], p]; }); s.run(strip.slice(0, 7), paving).run(strip.slice(6), smooth);
  s.ground([...strip[0], [215.3, 531.49, 15.915]], paving);      // on to the plaza's own edge, which runs in under the corner of the glass
  const end = T.at(-1), e = INNER.at(-1), p = [end[0] - 4, end[1] + 1.05]; s.panel(at(end, 14.6), at(p, 14.6), at(p, end[2]), end, wall); s.solid([end, e], 18, false);      // the wall at the low end
  // the west end above the stairs: glass between dark posts below the ribbed edge of the roof, and a concrete wall where the bank begins
  const [c, d, a] = W, u = shift([a, d], .35), [a2, d2] = u, foot = 15.3; s.panel(at(d, d[2] - 1.1), at(a, a[2] - 1.5), a, d, dark); s.face([at(a, a[2] - 1.5), at(d, d[2] - 1.1), at(d2, d[2] - 1.1), at(a2, a[2] - 1.5)], timber, false);
  s.curtain(at(d2, foot), at(a2, foot), at(d2, d[2] - 1.1), at(a2, a[2] - 1.5), { bay: 1.9, row: 2.4, glass, frame: bars }); s.solid([a, d, c], 21, false);
  s.panel(at(c, 15), at(d, 15), d, c, wall).panel(at(d, 15), at(d2, 15), at(d2, d[2] - .2), d, wall).panel(at(a, 15), at(INNER[0], 15), at(INNER[0], a[2] - LIP), at(a, a[2] - LIP), wall);
}

// What one sees through the glass: a core with kitchen and bar, benches along it, tables, and lamps hung low over them.
function room(s) {
  const depth = [6.6, 6.6, 7.2, 3.6, 2], c = shift(T, depth), core = [...c.slice(1).map((p, i) => [p[0], p[1], T[i + 1][2] - LIP]), R(46, -15.6, 19.4), R(27, -17.4, 19.5), [206.8, 551, 19.6], [210.5, 536.5, 20.9]], n = core.length;
  // the floor steps down with the plaza outside: flat pieces of its own shape, so that the paving never shows through it
  s.face([at(W[0], 15.05), at(W[1], 15.3), at(T[0], 15.6), at(INNER[0], 15.6), at(core[7], 15.6), at(core[6], 15.5)], floor); s.panel(at(INNER[0], 15.6), at(INNER[1], 16.2), at(core[0], 16.2), at(core[7], 15.6), floor); s.panel(at(INNER[1], 16.2), at(INNER[2], 16.2), at(core[1], 16.2), at(core[0], 16.2), floor); s.panel(at(INNER[3], 15.5), at(INNER[4], 15.2), at(core[3], 15.2), at(core[2], 15.5), floor);
  for (let k = 0; k < 8; k++) { const e = (t, a, b) => at(mix(a, b, t), 16.2 - .7 * t); s.panel(e(k / 8, INNER[2], INNER[3]), e((k + 1) / 8, INNER[2], INNER[3]), e((k + 1) / 8, core[1], core[2]), e(k / 8, core[1], core[2]), floor); }
  core.forEach((p, i) => { const q = core[(i + 1) % n], front_ = i > 0 && i < 3; s.panel(at(p, 14), at(q, 14), at(q, q[2]), at(p, p[2]), front_ ? boards : plaster); });
  // ceilings between the glass and the core
  for (let i = 1; i < 4; i++) s.face([at(INNER[i], T[i][2] - LIP), at(INNER[i + 1], T[i + 1][2] - LIP), core[i], core[i - 1]], timber, false);
  s.face([at(INNER[0], T[0][2] - LIP), at(INNER[1], T[1][2] - LIP), core[0], core[7]], timber, false); s.face([at(INNER[0], T[0][2] - LIP), core[7], core[6], at(W[1], W[1][2] - 1.1)], timber, false); s.panel(at(W[1], 15.2), at(core[6], 15.2), core[6], at(W[1], W[1][2] - .6), plaster);
  // the oval bar inside the door on the plaza side, benches with tables along the core on both sides of it
  const a = core[1], b = core[2], len = far(a, b), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], v = [u[1], -u[0]], rot = Math.atan2(u[1], u[0]), P = (d, o, z) => [a[0] + u[0] * d + v[0] * o, a[1] + u[1] * d + v[1] * o, z], box = (d, o, z, l, w, h, k) => s.box(...P(d, o, z), l, w, h, k, rot), lamps = [], level = (d) => 16.2 - .7 * d / len, deep = (d) => depth[2] - BACK - (depth[2] - depth[3]) * d / len;      // height of the floor and distance from the core to the glass, d metres along
  oval(s, P, lamps, level(BAR));
  const set = (p, z) => { s.box(p[0], p[1], z + .7, .75, .75, .05, table, rot); s.rod([p[0], p[1], z], [p[0], p[1], z + .7], .04, frame, 4); for (const e of [-.65, .65]) chair(s, p[0] + u[0] * e, p[1] + u[1] * e, z, rot + (e > 0 ? Math.PI : 0), booth); };
  for (const [from, n] of [[1.2, 6], [25.4, 9]]) for (let k = 0; k < n; k++) { const d = from + (k + .5) * 2.1, g = level(d); set(P(d, 1.2), g); box(d, .35, g, 2.1, .55, .45, booth); box(d, .1, g + .4, 2.1, .12, .6, booth); const p = P(d, 1.2, 18.1); s.rod(p, [p[0], p[1], 19.6], .012, frame, 3); s.kit.ball(.17, lampglow, p[0], p[2], -p[1], 8); lamps.push(p); }
  // a second row by the glass, as far as the room is wide enough for it
  for (let d = 1.4; d < len; d += 2.3) if (deep(d) > 3.6 && Math.abs(d - BAR) > 6) set(P(d, deep(d) - .9), level(d));
  const c0 = core[2]; for (let k = 0; k < 3; k++) { const p = mix(c0, INNER[4], .22 + k * .26), q = [p[0] + 1.6 - k * .3, p[1] - 1.2]; set(q, 15.4); }
  s.sparks(lamps, { c: '#ffcf8f', size: 1.1, power: .8 }); for (let k = 0; k < 5; k++) { const p = mix(INNER[2], INNER[3], (k + .5) / 5); s.lamp(p[0] + 1.6, p[1] - .4, 18.6, 2.6, { reach: 9, power: .55, glow: false }); }
}

const BAR = 19.6;      // metres along the core
function oval(s, P, lamps, FLOOR) {
  const A = 3.6, B = 1, C = 1.95, n = 28, ring = (k, z) => Array.from({ length: n }, (_, i) => { const t = i * 2 * Math.PI / n; return P(BAR + Math.cos(t) * (A + k), C + Math.sin(t) * (B + k), z); }), side = (k, z0, z1, st) => { const a = ring(k, z0), b = ring(k, z1); a.forEach((p, i) => { const j = (i + 1) % n; s.panel(p, a[j], b[j], b[i], st); }); };
  side(0, FLOOR - .1, FLOOR + 1.05, boards); side(.14, FLOOR + 1.05, FLOOR + 1.11, counter); const a = ring(.14, FLOOR + 1.11), b = ring(-.5, FLOOR + 1.11); a.forEach((p, i) => { const j = (i + 1) % n; s.panel(p, a[j], b[j], b[i], top); }); s.face(ring(-.5, FLOOR + .06), floor);
  // the shelves in the middle, bottles towards both sides
  const [p, q] = [P(BAR - 2, C), P(BAR + 2, C)], rot = Math.atan2(q[1] - p[1], q[0] - p[0]), box = (d, o, z, l, w, h, k) => s.box(...P(BAR + d, C + o, z), l, w, h, k, rot); box(0, 0, FLOOR, 4.2, .5, .95, counter); box(0, 0, FLOOR + .95, 4.2, .06, 1.35, shelf);
  for (const z of [.95, 1.4, 1.85]) { box(0, 0, FLOOR + z, 4.2, .5, .035, counter); for (let k = 0; k < 17; k++) for (const e of [-1, 1]) box(-1.92 + k * .24, e * .15, FLOOR + z + .035, .07, .07, .2 + (k * 7 % 5) * .03, bottle[(k * 5 + z * 20 + e | 0) % 4]); }
  for (let i = 0; i < 22; i++) { const t = (i + .5) * 2 * Math.PI / 22, [x, y, z] = P(BAR + Math.cos(t) * (A + .6), C + Math.sin(t) * (B + .52), FLOOR); s.rod([x, y, z - .08], [x, y, z + .72], .03, frame, 4); s.rod([x, y, z + .7], [x, y, z + .77], .19, red, 8); }
  // about sixty globes of glass at uneven heights
  for (let i = 0; i < 60; i++) { const t = i * 2.39996, r = Math.sqrt((i + .5) / 60), [x, y, z] = P(BAR + Math.cos(t) * r * A * .95, C + Math.sin(t) * r * B * .95, 18.75 + (i * 37 % 11) * .11); s.kit.ball(.09 + (i * 7 % 4) * .018, i % 3 ? globe : lampglow, x, z, -y, 6); s.rod([x, y, z], [x, y, 20.3], .006, frame, 3); if (i % 5 === 0) lamps.push([x, y, z]); }
}

// Its name, our own joke, on the edge of the roof: large along the plaza from the corner on, smaller towards the street. A line on the
// glass at the corner, and cacti in pots, because the line asks for them. The door is on the plaza side, see the patio.
function name(s) {
  const ink = { c: '#f4f4f2', r: .5, glow: .55 }, leaf = { c: '#4d7044', r: .85 }, bloom = { c: '#d9577f', r: .8, glow: .06 }, pot = { c: '#c9c4b8', r: .8, finish: FINISH.concrete }, soil = { c: '#3b322a', r: 1 };
  const edge_ = (i, text, u0, h, emblem) => { const a = T[i], b = T[i + 1], rise = (b[2] - a[2]) / far(a, b), z = a[2] - LIP / 2 - h / 2 - .03, u = u0 + (emblem ? h * 1.4 : 0); if (emblem) cactus(s, a, b, u0, z - h * .1, h * 1.2, ink, { rise, out: .045 }); words(s, text, a, b, u, z, h, ink, { rise, out: .045, bold: .125 }); return u + wordsWidth(text, h); };
  edge_(0, 'CACTUS CLIQUE', .7, .62, true); edge_(1, 'CACTUS', far(T[1], T[2]) - wordsWidth('CACTUS', .82) - 1.3, .82, true); edge_(2, 'CLIQUE', .22, .82, false);
  const [A, B] = INNER, L = far(A, B), on = (u, o, z) => [A[0] + (B[0] - A[0]) * u / L + (B[1] - A[1]) / L * o, A[1] + (B[1] - A[1]) * u / L - (B[0] - A[0]) / L * o, z], g = (u) => 15.6 + .6 * u / L, D = L * .5;
  // the line runs across the whole window at the corner, above the plants, and once more along the plaza, left of the door
  const line = 'BRING A CACTUS TO THE CLUB', high = (L - .8) / wordsWidth(line, 1); words(s, line, A, B, .4, g(D) + 2.62, high, ink, { out: .07, bold: .13 }); words(s, line, INNER[2], INNER[3], 5.4, 17.5, .32, ink, { out: .07, bold: .13 });
  const plant = ([x, y, z], k, two) => { const c = (r0, r1, h, at, n, st, dx = 0, dy = 0) => s.kit.cyl(r0 * k, r1 * k, h * k, n, st, x + dx * k, z + at * k + h * k / 2, -(y + dy * k)), b = (r, at, dx = 0, dy = 0, st = leaf) => s.kit.ball(r * k, st, x + dx * k, z + at * k, -(y + dy * k), 8);
    c(.2, .27, .42, 0, 12, pot); c(.24, .24, .02, .41, 12, soil); c(.12, .13, .85, .42, 9, leaf); b(.13, 1.27); if (two) for (const [d, e, t] of [[.3, .72, .34], [-.29, .9, .26]]) { s.rod([x, y, z + e * k], [x + d * k, y, z + e * k], .065 * k, leaf, 8); c(.07, .07, t, e, 8, leaf, d); b(.07, e, d); b(.07, e + t, d); } b(.04, 1.42, .03, .02, bloom); s.solid([[x - .15, y], [x + .15, y]], z + .9, false); };
  for (const [u, o, k, two] of [[D - 1.5, .5, 1, true], [D - 2.1, .55, .7, false], [D + 1.5, .5, 1.15, true], [D + 2.15, .6, .8, true], [D + 2.6, .5, .55, false]]) plant(on(u, o, g(u)), k, two);
}

// Stairs along the west end: a flight up to a long landing, a second one to the roof, all on solid concrete, and the lift with its
// bridge. Width, landing (18.2 m) and upper flight: LiDAR. Where the lower flight starts is a guess, the scan sees only its top.
function way(s) {
  const O = [195, 543.6], u = [.685, -.729], q = (t, o, z) => [O[0] + u[0] * t + u[1] * o, O[1] + u[1] * t - u[0] * o, z], F = 15.35, Z = 18.2, H = 22.6, out = 3.7, mid = 1.45, inn = .1;
  s.steps(q(-2, out, F), q(-2, inn, F), q(3.4, out, Z), q(3.4, inn, Z), pale, { rise: .17, under: .4 }); s.steps(q(9.6, out, Z), q(9.6, mid, Z), q(18.2, out, H), q(18.2, mid, H), pale, { rise: .17, under: .4 });
  s.ground([q(3.4, out, Z), q(3.4, inn, Z), q(16.6, inn, Z), q(16.6, mid, Z), q(9.6, mid, Z), q(9.6, out, Z)], smooth, { under: .35 }); s.ground([q(18.2, out, H), q(18.2, inn - .4, H), T[0], q(21.4, -.4, H), q(21.4, 2.08, H), q(18.45, 3.16, H)], smooth, { under: .35 });
  const side = (o, l) => { for (let i = 0; i < l.length - 1; i++) { const [a, z] = l[i], [b, y] = l[i + 1]; s.panel(q(a, o, 14.9), q(b, o, 14.9), q(b, o, y), q(a, o, z), wall); } s.solid([q(l[0][0], o), q(l.at(-1)[0], o)], l.at(-1)[1] > 20 ? 19 : l.at(-1)[1], false); };
  side(out, [[-2, F], [3.4, Z], [9.6, Z], [18.2, H]]); side(inn, [[-2, F], [3.4, Z], [16.6, Z]]); s.panel(q(9.6, mid, Z), q(18.2, mid, Z), q(18.2, mid, H), q(9.6, mid, Z), wall); s.panel(q(16.6, mid, 14.9), q(16.6, inn - .4, 14.9), q(16.6, inn - .4, Z), q(16.6, mid, Z), wall);
  s.panel(q(18.2, mid, 14.9), q(18.2, inn - .4, 14.9), q(18.2, inn - .4, H), q(18.2, mid, H), wall).panel(q(21.4, 2.08, 14.9), q(21.4, -.4, 14.9), q(21.4, -.4, H), q(21.4, 2.08, H), wall).panel(q(21.4, -.4, 14.9), at(T[0], 14.9), T[0], q(21.4, -.4, H), wall).panel(q(18.2, out, 14.9), q(18.45, 3.16, 14.9), q(18.45, 3.16, H), q(18.2, out, H), wall);
  const guard = [q(-2, out - .12, F), q(3.4, out - .12, Z), q(9.6, out - .12, Z), q(18.2, out - .12, H), q(18.4, 3.2, H)]; s.railing(guard, 1.05, steel, 2); s.railing([q(21.3, 2.1, H), q(21.3, -.9, H)], 1.05, steel, 2); s.railing([q(-2, inn + .1, F), q(3.4, inn + .1, Z), q(16.5, inn + .1, Z), q(16.5, mid, Z)], 1.05, steel, 2); s.railing([q(9.6, mid, Z), q(18.2, mid, H), q(18.2, inn, H)], 1.05, steel, 2);
  const lift = [[203.6, 524.6], [207.2, 522.6], [208.9, 526.2], [205.3, 528]]; lift.forEach((p, i) => { const q = lift[(i + 1) % 4]; s.rod([...p, 15.4], [...p, 26.4], .09, bars, 6); s.curtain([...p, 15.4], [...q, 15.4], [...p, 26.3], [...q, 26.3], { bay: 2, row: 2.7, glass, frame: bars }); }); s.slab(lift.map((p) => [...p, 26.6]), .3, { top: dark }); s.solid(lift, 26); s.box(206.2, 525.3, 18.5, 2, 2, 2.4, steel, .5);
}
