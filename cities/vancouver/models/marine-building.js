// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Marine Building, 355 Burrard Street at West Hastings Street (1930, McCarter and Nairne): a stepped brown brick tower in the Art Deco
// style with pale terracotta like snow on every step, a green pyramid roof and a tall arched entrance with a sunrise.
// Measured in the 2016 federal laser scan: the height of every step (84.6, 88.8, 89.9, 94.3, 99.3 m above sea level), the pyramid, its
// lantern (110.2 m, 96 m above the lower street; published height 97 m), both wings. Outline: the City's building map. Storeys: City
// report r6 of 6 May 2025. Seen on open photos of 2005 to 2015: the zigzag edges of the terracotta, the paired windows, the recessed
// middle bays, the round lantern, colours, the parts of the entrance. Estimated: window sizes, the back, the low wing, the shops
// and their trades, night lighting.
// The reliefs, the sunrise and the doors are our own designs in the spirit of the time, not copies of the real ones.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, walls } from '../../../src/world/front.js';
import { groundFloor, lantern } from '../../../src/world/groundfloor.js';

const O = [283.8, 297.2], U = [.7143, .6999], V = [-.6999, .7143], pt = ([u, v]) => [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1]], wall = (a, b) => frame(pt(a), pt(b)), plan = (p) => p.map(pt);      // u along Burrard Street to the north-east, v away from it
// Floodlights on short arms stand on the edge of every terrace, as the photos show, and shine at the step above. So the light is
// strongest near each lamp and fades up the wall and between the lamps, on brick and terracotta alike. Below the crown nothing is lit.
const FLOODS = [[1.3, 1.5, 24.9, 28.3, 84.6], [5.2, 6, 20, 24, 88.9], [7.7, 8.3, 17.2, 21.7, 94.2], [8.2, 9, 16.9, 21, 99.6]].flatMap(([a, b, c, d, z]) => {
  const edge = (p, q, n) => Array.from({ length: n }, (_, i) => p.map((v, k) => v + (q[k] - v) * (i + .5) / n)), n = Math.max(2, Math.round((c - a) / 4.5)), m = Math.max(2, Math.round((d - b) / 4.5));
  return [...edge([a, b], [c, b], n), ...edge([c, b], [c, d], m), ...edge([c, d], [a, d], n), ...edge([a, d], [a, b], m)].map((p) => [...pt(p), z]);
});
const wash = (x, y, z) => z < 83.4 ? 0 : .003 + FLOODS.reduce((sum, [a, b, c]) => { const up = z - c, d = (x - a) ** 2 + (y - b) ** 2 + (up > 0 ? up * .62 : up * 2.2) ** 2; return sum + .21 * (1 + d / 1.8) ** -1.7; }, 0);
const brick = { c: '#64503b', r: .92, finish: FINISH.brick, glow: wash }, dark = { c: '#4c3b2b', r: .92, finish: FINISH.brick }, cream = { c: '#c8bda3', r: .6, finish: FINISH.slabs, glow: wash }, trim = { c: '#d2c8b0', r: .6, glow: wash }, carved = { c: '#93866b', r: .7, glow: wash }, sea = { c: '#6f9a92', r: .4, glow: wash };
const granite = { c: '#8b8b88', r: .7, finish: FINISH.slabs }, tar = { c: '#8b8780', r: 1 }, copper = { c: '#8fb3a0', r: .55, finish: FINISH.ribs, glow: wash }, seam = { c: '#c3d0bf', r: .6, glow: wash }, black = { c: '#26292b', r: .6 }, rail = { c: '#33302c', r: .6 };
const tile = { c: '#6f9a98', r: .3, glow: .10 }, vault = { c: '#c9bea5', r: .6, finish: FINISH.slabs, glow: .10 }, gold = { c: '#c39a45', r: .35, m: .6, glow: .2 }, brass = { c: '#b08d4e', r: .35, m: .7, glow: .12 }, lattice = { c: '#e4dfd0', r: .6, glow: .06 }, wood = { c: '#4d2413', r: .4, glow: .06 }, hall = { c: '#4a4a40', r: .1, m: .2, glow: .2 };
const ink = { c: '#4a3d28', r: .5, m: .3 }, plinth = { c: '#6f6f6d', r: .5 }, cloth = { c: '#2b3350', r: .9 };
const panes = [{ c: '#9c8a60', r: .12, glow: .13 }, { c: '#8d989a', r: .1, m: .3 }, { c: '#58646a', r: .08, m: .4 }, { c: '#3e484d', r: .08, m: .4 }, { c: '#737f82', r: .1, m: .35 }];

const F0 = 34.5, H = 3.5, W = 1.35, BASE = 31, floors = (z0, z1, s = 1, h = 2.05) => { const r = []; for (let z = F0 - 4 * H; z < z1; z += H) if (z + s > z0 && z + s + h < z1) r.push([z + s, z + s + h]); return r; };
const TOWER = [[-.4, -.4], [27.1, -.4], [27.1, 16.4], [17.8, 16.4], [17.8, 30.5], [-.4, 30.5]];
export const at = { x: 292, y: 324, radius: 50 };

export function build(s) {
  const F = new Front(s); tower(F); top(F); north(F); low(F); south(F); street(F); F.done();
  near(s, pt([13.35, -.4]), 160, (d) => { const G = new Front(d); entrance(G); G.done(); });
  s.solid(plan([[-.4, -.4], [10.6, -.4], [10.6, 2.6], [16.1, 2.6], [16.1, -.4], [27.1, -.4], ...TOWER.slice(2)]), 83.5).solid(plan([[1.3, 1.5], [24.9, 1.5], [24.9, 16.4], [17.8, 16.4], [17.8, 28.3], [1.3, 28.3]]), 87.7).solid(plan([[5.2, 6], [17.8, 6], [17.8, 24], [5.2, 24]]), 93).solid(plan([[8.5, 9.3], [17.2, 9.3], [17.2, 20.8], [8.5, 20.8]]), 103);
  s.solid(plan(NORTH), 55.7).solid(plan(LOW), 24.4).solid(plan(SOUTH), 35.2);
  s.lamp(...pt([13.35, -2.2]), 17.5, 5, { reach: 14, power: 1.1, glow: false }); for (const u of [4, 22.5]) s.lamp(...pt([u, -1.6]), 17.2, 4, { reach: 8, power: .5, glow: false });
  s.sparks([[2, 1], [25, 1], [2, 28.5], [6, 6.6], [19, 6.6], [6, 23.4]].map((p, i) => [...pt(p), i < 3 ? 85.2 : 94.8]), { c: '#ffe2ad', size: .5, power: .7 });
}

const grid = (F, f, u0, u1, z0, z1, cols, rows, o = {}) => F.grid(f, u0, u1, z0, z1, cols, rows, { wall: brick, panes, sill: trim, rail, ...o });
// Terracotta over the top storey: a band, and teeth that step down between the windows
function crown(F, f, u0, u1, top, cols, sill, { d = 0, w = W, band = 1.45, motif = 1.3, edge = 1.5 } = {}) {
  const o = { top: false, back: false }, D = d + .09, lo = top - band, cut = [u0, ...cols.flatMap((m) => [m - w / 2 - .08, m + w / 2 + .08]), u1];
  F.block(f, u0, lo, u1, top, d, D, cream, { back: false }).block(f, u0, top - .22, u1, top, D, D + .12, trim, { back: false });
  for (let i = 0; i < cut.length; i += 2) {
    const a = cut[i], b = cut[i + 1], n = b - a; if (n < .15) continue;
    if (!i) F.block(f, a, sill - .4, b, lo, d, D, cream, o).block(f, a, sill - .4 - edge, a + n * .5, sill - .4, d, D, cream, o);
    else if (i === cut.length - 2) F.block(f, a, sill - .4, b, lo, d, D, cream, o).block(f, b - n * .5, sill - .4 - edge, b, sill - .4, d, D, cream, o);
    else if (n < 1.4) F.block(f, a, sill + .3, b, lo, d, D, cream, o);
    else F.block(f, a, sill + 1, a + n * .3, lo, d, D, cream, o).block(f, b - n * .3, sill + 1, b, lo, d, D, cream, o);
  }
  if (motif) relief(F, f, u0 + .5, u1 - .5, top - band * .62, D + .05, motif, .42); return F;
}
// our own band of the sea: shells, waves and fish in turn
function relief(F, f, u0, u1, z, d, every, r, st = carved) {
  const n = Math.max(1, Math.round((u1 - u0) / every));
  for (let i = 0; i < n; i++) {
    const m = u0 + (i + .5) * (u1 - u0) / n, p = (x, y) => f(m + x * r, z + y * r, d), tri = (a, b, c, q = st) => F.tri(p(...a), p(...b), p(...c), q);
    if (i % 3 === 0) for (let k = 0; k < 5; k++) { const a = Math.PI * (k + .12) / 5, b = Math.PI * (k + .88) / 5; tri([0, -.8], [Math.cos(a), Math.sin(a) * 1.1 - .2], [Math.cos(b), Math.sin(b) * 1.1 - .2]); }
    else if (i % 3 === 1) for (const y of [-.75, 0]) { tri([-1.2, y], [-.2, y], [-.5, y + .7], sea); tri([0, y], [1.1, y], [.75, y + .7], sea); }
    else { F.quad(p(-1, 0), p(-.1, -.5), p(.7, 0), p(-.1, .5), st); tri([.6, 0], [1.2, -.5], [1.2, .5]); }
  }
}

const mirror = (l, c) => [...c, ...c.map((m) => l - m).reverse()];
const A = [2.2, 4.4, 7.7], AM = [11.2, 13.75, 16.3], G = [2.1, 4.2, 7.1], GM = [10.7, 13.1, 15.45, 17.8, 20.2], B = [2.2, 4.4, 7.8, 11.3, 14.3], C = [2, 4.7, 7.4], D = [2.2, 4.6, 7.4, 10, 12.2], E = [2.2, 4.6, 7.6, 10.6, 13.6, 16];

function tower(F) {
  const [fa, fb, fc, fd, fe, fg] = TOWER.map((a, i) => wall(a, TOWER[(i + 1) % 6])), T = 84.6, rows = floors(BASE, 83.4), sill = rows.at(-1)[0];
  // the two street fronts: corner blocks, and a middle of narrow piers that steps back above a lower crown
  for (const [f, side, mid, e, back, foot, id] of [[fa, A, AM, 9.8, 1.4, BASE, 1], [fg, G, GM, 8.9, .7, 35.2, 2]]) {
    const l = f.l, r = rows.filter(([z]) => z > foot), q = side.map((m) => l - m).reverse(), lowRows = r.filter(([, z]) => z < 71.8), M = 72.8, hi = 89.9, up = floors(M - .2, 87.5);
    grid(F, f, 0, e, foot, T, side, r, { id }); grid(F, f, l - e, l, foot, T, q, r, { id }); crown(F, f, 0, e, T, side, sill); crown(F, f, l - e, l, T, q, sill);
    grid(F, f, e, l - e, foot, M, mid, lowRows, { id, sd: .3, between: dark }); crown(F, f, e, l - e, M, mid, lowRows.at(-1)[0], { motif: 1.25 }); F.quad(f(e, M, 0), f(l - e, M, 0), f(l - e, M, -back), f(e, M, -back), cream);
    grid(F, f, e, l - e, M, hi, mid, up, { id: id + 9, d: -back, sd: .3, between: dark }); crown(F, f, e, l - e, hi, mid, up.at(-1)[0], { d: -back, band: 2.2, motif: 1.2, edge: 2.4 });
    for (const [u, k] of [[e, 1], [l - e, -1]]) { const a = f(u, M, 0), b = f(u, M, -back), c = f(u, T, -back), g = f(u, T, 0); k > 0 ? F.quad(b, a, g, c, brick) : F.quad(a, b, c, g, brick); }
    F.quad(f(l - e, 83.4, -back - .6), f(e, 83.4, -back - .6), f(e, hi, -back - .6), f(l - e, hi, -back - .6), cream).quad(f(e, hi, -back + .2), f(l - e, hi, -back + .2), f(l - e, hi, -back - .6), f(e, hi, -back - .6), trim);
    for (const [u, k] of [[e, -1], [l - e, 1]]) { const a = f(u, T - 1.2, -back), b = f(u, T - 1.2, -back - .6), c = f(u, hi, -back - .6), g = f(u, hi, -back); k > 0 ? F.quad(a, b, c, g, cream) : F.quad(b, a, g, c, cream); }
  }
  for (const [f, cols, z, id] of [[fb, B, 55.6, 3], [fc, C, 24.3, 4], [fd, D, 24.3, 5], [fe, E, 24.3, 6]]) { const r = floors(z + .1, 83.4); grid(F, f, 0, f.l, z, T, cols, r, { id }); crown(F, f, 0, f.l, T, cols, sill); }
  const roof = plan([[-.4, -.4], [9.4, -.4], [9.4, 1], [17.3, 1], [17.3, -.4], ...TOWER.slice(1), [-.4, 21.6], [.3, 21.6], [.3, 8.5], [-.4, 8.5]]); F.flat(roof.map((p) => [...p, 83.5]), tar); parapet(F, roof, 83.5, T, [1, 2, 3, 10, 11, 12]);
}
const parapet = (F, poly, z0, z1, skip) => F.parapet(poly, z0, z1, trim, cream, { skip });
const cut = ([a, b, c, d], k) => [[a + k, b], [c - k, b], [c, b + k], [c, d - k], [c - k, d], [a + k, d], [a, d - k], [a, b + k]];

// everything above the main roof: three more steps, the drum, the pyramid and its lantern
function top(F) {
  const even = (l, w = 2.7) => { const n = Math.floor((l - 1.2) / w), g = n > 0 ? l / n : 0; return Array.from({ length: Math.max(0, n) }, (_, i) => (i + .5) * g); };
  const step = (poly, z0, roof, z1, rows, o = {}) => { const p = plan(poly); walls(p).forEach((f, i) => { const c = rows.length ? even(f.l, o.every) : []; grid(F, f, 0, f.l, z0, z1, c, rows, { id: 20 + i, w: o.w, wall: o.wall }); crown(F, f, 0, f.l, z1, c, rows[0]?.[0] ?? z1 - 2, { band: o.band, w: o.w, motif: f.l > 3 && 1.3, edge: .7 }); }); F.flat(p.map((q) => [...q, roof]), tar); parapet(F, p, roof, z1); };
  step([[1.3, 1.6], [24.9, 1.6], [24.9, 16.2], [17.6, 16.2], [17.6, 28.3], [1.3, 28.3]], 83.5, 87.7, 88.8, [[84.9, 86.9]], { band: 1.5 });
  step([[17.4, 8.3], [24.7, 8.3], [24.7, 16], [17.4, 16]], 87.7, 91.2, 92, [[88.7, 90.2]], { band: 1.2 });
  step([[6.4, 6], [18.8, 6], [20, 7.2], [20, 15.8], [17.4, 15.8], [17.4, 22.8], [16.2, 24], [6.4, 24], [5.2, 22.8], [5.2, 7.2]], 87.7, 93, 94.3, [[89.6, 91.7]], { band: 2 });
  step(cut([7.7, 8.3, 17.2, 21.7], 2.1), 93, 98.8, 99.3, [[94.6, 95.7]], { band: 2.7, every: 2.4, w: 1.1 });
  const ring = (g, k, z) => plan(cut([8.1 + g, 8.9 + g * 1.09, 17 - g, 21.1 - g * 1.09], k)).map((p) => [...p, z]), rise = (a, b, st) => a.forEach((p, i) => { const j = (i + 1) % 8; F.quad(p, a[j], b[j], b[i], st); });
  const lid = ring(-.15, 1.9, 99.9); rise(ring(-.15, 1.9, 98.9), lid, black); rise(lid, ring(.25, 1.8, 99.9), black);
  const at = (t) => ring(.25 + t * 3.6, 1.8 - t * 1.4, 99.9 + t * 6.8); rise(at(0), at(1), copper); F.flat(at(1), copper);
  for (const t of [.2, .4, .6, .8]) { const a = at(t - .006), b = at(t + .006), o = (r) => r.map(([x, y, z]) => [x, y, z + .06]); rise(o(a), o(b), seam); }
  const m = pt([12.55, 15]), round = (r) => Array.from({ length: 14 }, (_, i) => [m[0] + r * Math.cos(i / 7 * Math.PI), m[1] + r * Math.sin(i / 7 * Math.PI)]);
  F.prism(round(1.15), 105.8, 109.5, trim, black).prism(round(1.3), 107, 107.3, trim, trim, true).prism(round(1.5), 109.5, 110.2, black, black, true);
  for (const [u, v, z, x, y] of [[1.4, 1.7, 88.8, -1, -1], [24.8, 1.7, 88.8, 1, -1], [1.4, 28.2, 88.8, -1, 1], [6, 6.4, 94.3, -1, -1], [19.4, 6.6, 94.3, 1, -1], [6, 23.6, 94.3, -1, 1]]) { const a = pt([u, v]), b = pt([u + x * 1.1, v + y * 1.1]); F.s.rod([...a, z - .1], [...b, z + 1.1], .04, black, 4); F.s.rod([...b, z + .95], [...b, z + 1.35], .16, black, 6); }
}

const NORTH = [[27.1, .3], [48.9, .3], [48.9, 10.4], [45.6, 16.4], [27.1, 16.4]], LOW = [[48.9, .1], [54.1, .1], [30.7, 44.7], [-1, 31.9], [-.4, 30.5], [17.8, 30.5], [17.8, 16.4], [45.6, 16.4], [48.9, 10.4]], SOUTH = [[-2.2, -.3], [-.4, -.3], [-.4, 30.5], [-1, 31.8], [-11.9, 27.5]];
const NA = [2, 5, 7.6, 10.2, 12.8, 15.4, 18, 20.1], NB = [2, 5, 8], NC = [1.9, 4.9], ND = [2.3, 5, 7.7, 10.4, 13.1, 16];

// the ten-storey wing along Burrard Street: a middle of upright piers under a higher crown
function north(F) {
  const T = 56.7, f = wall(NORTH[0], NORTH[1]), r = floors(BASE, 55.4), sill = r.at(-1)[0], mid = NA.slice(1, 6);
  grid(F, f, 0, 3.6, BASE, T, [2], r, { id: 30 }); grid(F, f, 3.6, 16.8, BASE, 58.3, mid, r, { id: 31, sd: .3, between: dark }); grid(F, f, 16.8, f.l, BASE, T, NA.slice(6), r, { id: 32 });
  crown(F, f, 0, 3.6, T, [2], sill); crown(F, f, 3.6, 16.8, 58.3, mid, sill, { band: 3, motif: 1.3, edge: 2.4 }); crown(F, f, 16.8, f.l, T, NA.slice(6), sill);
  F.block(f, 3.6, T - .3, 16.8, 58.3, -.4, -.01, cream, { back: true, under: false });
  [[1, NB], [2, NC], [3, ND]].forEach(([i, c]) => { const g = wall(NORTH[i], NORTH[i + 1]), foot = i < 3 ? BASE : 24.3, q = floors(foot, 55.4); grid(F, g, 0, g.l, foot, T, c, q, { id: 32 + i }); crown(F, g, 0, g.l, T, c, sill); if (i < 3) base(F, g, 0, g.l, 24.3, c, [[25, 27.05], [28.5, 30.55]], 40 + i); });
  F.rect(wall(TOWER[1], TOWER[2]), 0, 12.5, .72, 55.7, 0, brick).rect(wall([-.4, .5], [-.4, -.4]), 0, 12.5, .9, 35.3, 0, cream);      // where the tower stands a little in front of the wings
  F.flat(plan(NORTH).map((p) => [...p, 55.7]), tar); parapet(F, plan(NORTH), 55.7, T, [4]);
}

// The pale lower storeys, 15 cm in front of the brick, with teeth that climb into it
function base(F, f, u0, u1, z0, cols, rows, id, w = W) {
  const d = .15; grid(F, f, u0, u1, z0, BASE, cols, rows, { d, w, wall: cream, id }); F.quad(f(u0, BASE, d), f(u1, BASE, d), f(u1, BASE, 0), f(u0, BASE, 0), trim);
  for (const u of [u0, u1]) { const c = [f(u, z0, 0), f(u, z0, d), f(u, BASE, d), f(u, BASE, 0)]; F.quad(...(u === u0 ? c : c.reverse()), cream); }
  const e = [u0, ...cols.flatMap((m) => [m - W / 2 - .1, m + W / 2 + .1]), u1]; for (let i = 0; i < e.length; i += 2) if (e[i + 1] - e[i] > .3) { const n = e[i + 1] - e[i], a = i ? n * .22 : 0, b = i < e.length - 2 ? n * .22 : 0; F.block(f, e[i], BASE, e[i + 1], 32, 0, .1, cream, { under: false }).block(f, e[i] + a, 32, e[i + 1] - b, 33.1, 0, .1, cream, { under: false }); }
}
const SHOP = [[18.8, 22.6], [25, 27.05], [28.5, 30.55]], M = 13.75, R = 2.75, SPRING = 24.4;

function street(F) {
  const f = wall(TOWER[0], TOWER[1]), n = wall(NORTH[0], NORTH[1]), h = wall(SOUTH[4], SOUTH[0]), hc = Array.from({ length: 10 }, (_, i) => 2.2 + i * 2.8), band = (g, a, b) => { relief(F, g, a, b, 23.8, .2, 1.35, .5); for (const z of [23.08, 24.36]) F.block(g, a - .4, z, b + .4, z + .14, .15, .26, trim, { back: false }); };
  const up = SHOP.slice(1), go = (g, a, b, units, id) => { const w = Object.assign((u, z, d) => g(u, z, d + .15), { l: g.l, a: g.a }); groundFloor(F, F.s, w, a, b, 23.06, units, { wall: cream, side: trim, sign: ink, foot: plinth, high: .7, bar: brass, id, deep: 2.6, pier: .9, letter: .3 }); };
  base(F, f, 0, 10.2, 23, A, up, 50, 1.6); base(F, f, 17.3, f.l, 23, A.map((m) => f.l - m).reverse(), up, 51, 1.6);
  go(f, 0, M - R, [{ u: [3, 8.6], n: 2, door: 0, head: 21.6, sign: 'MAPS' }], 50); go(f, M + R, f.l, [{ u: [18.6, 24.2], n: 2, door: 1, head: 21.6, sign: 'STAMPS' }], 51);
  go(n, 0, n.l, [{ u: [1.2, 9.4], n: 3, door: 1, sign: 'COFFEE', awning: cloth, head: 20.6 }, { u: [11.4, 18.8], n: 2, door: 0, sign: 'SAILS AND ROPE', awning: cloth, head: 20 }], 52);
  go(h, 0, h.l, [{ u: [2.9, 5.6], kind: 'lobby', door: 0, head: 20.6 }, { u: [8, 15.6], n: 2, door: 1, sign: 'BOOKS', head: 21 }, { u: [18, h.l - 2.9], n: 2, door: 0, sign: 'BRASS BAR', head: 21 }], 53); F.arch(f, 10.2, 12.5, 17.3, BASE, [M - R, 12.5, M + R, SPRING], 3, { wall: cream, side: vault, d: .15, n: 14 }).quad(f(10.2, BASE, .15), f(17.3, BASE, .15), f(17.3, BASE, 0), f(10.2, BASE, 0), trim);
  relief(F, f, 10.6, 16.9, 29.4, .2, 1.05, .5);
  band(f, .4, 10.2); band(f, 17.3, f.l - .4); base(F, n, 0, n.l, 23, NA, up, 52, 1.5); band(n, .4, n.l - .4); base(F, h, 0, h.l, 23, hc, up, 53, 1.8); band(h, .4, h.l - .4);
  for (const u of [M - R - .75, M + R + .75]) lantern(F, F.s, Object.assign((a, z, d) => f(a, z, d + .15), { l: f.l, a: f.a }), u, 20.4, brass);
}

// the four-storey wing on Hastings Street
function south(F) {
  const T = 36.4, p = plan(SOUTH), f = wall(SOUTH[4], SOUTH[0]), hc = Array.from({ length: 10 }, (_, i) => 2.2 + i * 2.8), r = [[32, 34.05]]; grid(F, f, 0, f.l, BASE, T, hc, r, { id: 54 }); crown(F, f, 0, f.l, T, hc, 32, { edge: 0 });
  const e = wall(SOUTH[0], SOUTH[1]); F.rect(e, 0, 12.5, e.l, T, 0, cream); const b = wall(SOUTH[3], SOUTH[4]); F.rect(b, 0, 12.5, b.l, T, 0, brick); const c = wall(SOUTH[2], SOUTH[3]); F.rect(c, 0, 12.5, c.l, T, 0, brick);
  F.flat(p.map((q) => [...q, 35.2]), tar); parapet(F, p, 35.2, T, [1]);
}

// the low wing behind, with a round-headed window to the corner and tall narrow ones down the slope
function low(F) {
  const T = 25.4, z = 12, p = plan(LOW), f = wall(LOW[0], LOW[1]), g = wall(LOW[1], LOW[2]), b = wall(LOW[2], LOW[3]), glass = panes[2];
  F.arch(f, 0, z, f.l, T, [1.3, 17, 3.9, 20.4], .4, { wall: cream, pane: glass, n: 10 }); F.bars(f, [1.3, 17, 3.9, 21.6], 3, 3, -.38, .08, rail);
  F.arch(g, 0, z, 8, T, [2.4, 16.6, 5.6, 20.2], .4, { wall: cream, pane: glass, n: 10 }); F.bars(g, [2.4, 16.6, 5.6, 21.6], 3, 3, -.38, .08, rail);
  grid(F, g, 8, g.l, z, T, Array.from({ length: 13 }, (_, i) => 13.4 + i * 2.8), [[17, 22]], { wall: cream, w: 1.25, id: 60, deep: .35 }); F.rect(b, 0, z, b.l, T, 0, cream);
  const u = 10.4, z0 = F.s.height(g(u, 0, 1).slice(0, 2)), way = [u - 1.1, z0, u + 1.1, z0 + 2.7]; F.block(g, u - 1.5, z0 - .5, u - 1.1, z0 + 4, 0, .3, trim).block(g, u + 1.1, z0 - .5, u + 1.5, z0 + 4, 0, .3, trim).block(g, u - 1.7, z0 + 4, u + 1.7, z0 + 4.4, 0, .45, trim).rect(g, ...way, .12, hall).rect(g, u - 1.1, z0 + 2.7, u + 1.1, z0 + 4, .12, panes[0]); F.bars(g, way, 2, 1, .12, .1, brass); F.block(g, u - 1.1, z0 + 2.62, u + 1.1, z0 + 2.78, .12, .22, brass); for (const e of [-.16, .16]) F.bar(g, u + e - .02, z0 + .9, u + e + .02, z0 + 1.6, .16, .24, brass); for (const e of [-2.1, 2.1]) lantern(F, F.s, g, u + e, z0 + 2.6, brass);
  for (const h of [f, g]) { F.block(h, 0, z, h.l, 15.4, 0, .1, plinth, { under: false }); F.block(h, 0, T - .5, h.l, T, 0, .14, trim); relief(F, h, .5, h.l - .5, T - 1.3, .05, 1.4, .45); }
  F.flat(p.map((q) => [...q, 24.4]), tar); parapet(F, p, 24.4, T, [3, 4, 5, 6, 7, 8]);
}

// Behind the arch: two doors in brass, a blue-green frame, and our own sunrise over the sea behind a white lattice
function entrance(F) {
  const f = wall(TOWER[0], TOWER[1]), d = -2.85, q = f(M, 0, -1), g = F.s.terrain.ground(q[0], q[1]) + .12, z = g + 3.5, r = 2.2, sp = SPRING - .1, y0 = z + 1, sun = y0 + .35, h = sp - sun, reach = (x, m = r) => sp + Math.sqrt(Math.max(0, m * m - x * x));
  F.flat([[M - R, .15], [M + R, .15], [M + R, d], [M - R, d]].map(([u, e]) => f(u, g + .02, e)), granite).arch(f, M - R, g, M + R, SPRING + R, [M - r, y0, M + r, sp], .4, { wall: tile, pane: hall, d, n: 14 });
  for (let i = 0; i < 15; i++) {      // rays, wider towards the edge
    const a = Math.PI * (i + .5) / 15, c = Math.cos(a), s = Math.sin(a), side = r / Math.abs(c), t = sun + side * s <= sp ? side : h * s + Math.sqrt(r * r - h * h * c * c), w0 = .03, w1 = i % 2 ? .07 : .13, p = (k, w) => [M + c * k - s * w, sun + s * k + c * w]; F.shape(f, [p(.7, -w0), p(t, -w1), p(t, w1), p(.7, w0)], d - .3, d - .2, gold);
  }
  F.shape(f, Array.from({ length: 13 }, (_, i) => [M + .75 * Math.cos(i / 12 * Math.PI), sun + .75 * Math.sin(i / 12 * Math.PI)]), d - .25, d - .02, gold);
  for (let x = -1.65; x <= 1.66; x += .55) F.bar(f, M + x - .055, sun, M + x + .055, reach(x), d - .16, d - .06, lattice);
  for (let k = 0; k < 6; k++) { const y = sun + .75 + k * .65, x = y < sp ? r : Math.sqrt(Math.max(0, r * r - (y - sp) ** 2)); if (x > .3) F.bar(f, M - x, y - .055, M + x, y + .055, d - .14, d - .04, lattice); }
  for (let k = 0; k < 9; k++) for (const [y, o, st] of [[y0, 0, tile], [y0 - .3, .25, sea]]) { const x = M - r + (k + o) * .49; if (x + .5 < M + r + .05) F.shape(f, [[x, y], [x + .47, y], [x + .36, y + .4], [x + .1, y + .16]], d - .02, d + .06 + o * .2, st); }
  for (const [u0, u1] of [[M - 2.35, M - 2], [M - .22, M + .22], [M + 2, M + 2.35]]) F.block(f, u0, g, u1, z, d, d + .4, brass, { back: false });
  F.block(f, M - 2, g + 2.75, M + 2, z, d, d + .32, brass, { back: false }); for (let k = 0; k < 13; k++) { const u = M - 2.35 + k * 4.7 / 13; F.block(f, u + .02, z, u + 4.7 / 13 - .02, z + .16 + .14 * (3 - Math.abs(k % 6 - 3)), d, d + .28, brass, { back: false, under: false }); }
  for (const m of [M - 1.11, M + 1.11]) { F.rect(f, m - .89, g, m + .89, g + 2.75, d + .03, hall); for (const [a, b, c, e] of [[-.89, 0, -.74, 2.75], [.74, 0, .89, 2.75], [-.07, 0, .07, 2.6], [-.74, 2.45, .74, 2.75], [-.74, 0, .74, .5]]) F.block(f, m + a, g + b, m + c, g + e, d + .03, d + (a === -.07 ? .3 : .12), wood, { back: false }); }
  for (const e of [-.7, -1.9]) for (const x of [-1, 1]) for (const y of [g + 2, g + 4.2, g + 6.2]) { const n = (o, w, k = .05) => f(M + x * (R - k), y + w, e + o); const c = [n(-.35, 0), n(0, -.5), n(.35, 0), n(0, .5)]; x < 0 ? F.quad(c[2], c[1], c[0], c[3], tile) : F.quad(...c, tile); }
}
