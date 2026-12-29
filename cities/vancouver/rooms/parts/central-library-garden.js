// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The garden on level 9 of the Central Library and the planted roof above it (2018). Drawn with the outside, so that it is there from the air.
// Its tables, chairs and people come with the inside (central-library-top.js).
// Measured (2016 laser scan): the outline and height of the garden, eight maples along the passage and six on the low roof towards Homer Street,
// the skylight, the lift tower and the shaft. Known from texts by the library and about the design of its garden: chequered paving of grey granite and dark
// basalt, straight beds with lavender, honeysuckle, roses, grasses and an arbutus hedge, maples with red bark, brown wooden benches, a canopy at the
// door, 52 solar panels at the south edge, and winding strips of low plants on the main roof that stand for the river.
// Estimated: where each bed, bench and strip lies, and the size of the canopy.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../../src/world/front.js';
import { FINISH } from '../../../../src/world/site.js';
import { CORE, CROWN, FAR, GARDEN, MAPLES, NEAR, SHAFT, SKY, spot } from './central-library-plan.js';

const { sin, PI, round } = Math, granite = { c: '#9b9a96', r: .82, finish: FINISH.concrete }, basalt = { c: '#4a4b4d', r: .78, finish: FINISH.concrete }, edge = { c: '#7d7c79', r: .8, finish: FINISH.concrete }, soil = { c: '#4b3a2c', r: 1 }, ipe = { c: '#6e4327', r: .6, finish: FINISH.boards }, cover = { c: '#56682f', r: 1, finish: FINISH.meadow }, fescue = { c: '#7d9478', r: 1, finish: FINISH.meadow }, panel = { c: '#15203a', r: .16, m: .5 }, frame_ = { c: '#a8acae', r: .4, m: .6 };
const box = (s, [u0, v0, u1, v1], z0, z1, st, top = st) => s.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((q) => spot(...q)), z0, z1, st, { top });

// Beds as [u0, v0, u1, v1, what grows there]: along the glass edge with the maples, beside both wings, and round the open middle. They are .5 m high.
export const BEDS = [[.5, 1.0, 13.6, 2.7, 'maple'], [15.4, 1.0, 28.6, 2.7, 'maple'], [31.6, 1.0, 45, 2.7, 'maple'], [46.8, 1.0, 60.6, 2.7, 'maple'], [.6, 5.9, 8.6, 7.1, 'hedge'], [52, 5.9, 60.6, 7.1, 'hedge'], [11, 7.9, 18.6, 9.5, 'lavender'], [11, 11.6, 18.6, 13.4, 'rose'], [41.6, 7.9, 49, 9.5, 'lavender'], [41.6, 11.6, 49, 13.4, 'grass']];
// benches as [u, v, length, way they face]
export const BENCHES = [[5, 3.05, 2.4, 1], [11, 3.05, 2.4, 1], [22, 3.05, 2.4, 1], [38.4, 3.05, 2.4, 1], [48.8, 3.05, 2.4, 1], [56.4, 3.05, 2.4, 1], [14.8, 11.2, 2.4, -1], [45.3, 11.2, 2.4, -1]];
export const CANOPY = [21.4, 11.4, 42.6, 14.9];
const GROWS = { lavender: [[.085, .062, .17], [.075, .085, .10]], rose: [[.62, .58, .50], [.045, .10, .035]], grass: [[.30, .24, .10], [.17, .19, .07]], hedge: [[.045, .10, .035], [.055, .115, .04]], maple: [[.05, .10, .035], [.10, .13, .05]] };

export function garden(s, F, { steel, clear }) {
  const z = GARDEN, tile = (u0, v0, u1, v1, nu, nv) => { const du = (u1 - u0) / nu, dv = (v1 - v0) / nv; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = u0 + i * du, b = v0 + j * dv; F.flat([[a, b], [a + du, b], [a + du, b + dv], [a, b + dv]].map((q) => [...spot(...q), z]), (i + j) % 2 ? basalt : granite); } };
  F.stand([[0, NEAR], [FAR, NEAR], [FAR, 7.5], [50, 7.5], [50, 15], [10, 15], [10, 7.5], [0, 7.5]].map((q) => spot(...q)), z);
  tile(0, NEAR, FAR, 7.2, 50, 6); F.flat([[0, 7.2], [FAR, 7.2], [FAR, 7.5], [0, 7.5]].map((q) => [...spot(...q), z]), granite); tile(10, 7.5, 50, 15, 33, 6);
  for (const [u0, v0, u1, v1, what] of BEDS) {
    box(s, [u0, v0, u1, v1], z, z + .5, edge, edge); box(s, [u0 + .14, v0 + .14, u1 - .14, v1 - .14], z + .4, z + .55, soil);
    const tall = { hedge: 1.05, grass: .8, rose: .75, lavender: .5, maple: .42 }[what], step = what === 'maple' ? .85 : .55; for (let u = u0 + .4, i = 0; u < u1 - .3; u += step, i++) for (let v = v0 + .4, j = 0; v < v1 - .3; v += .55, j++) { const k = rnd(u * 10, v * 10), t = GROWS[what][k < (what === 'maple' ? .35 : .6) ? 0 : 1]; s.shrub(...spot(u + (k - .5) * .2, v + (rnd(i, j) - .5) * .2), z + .53, .30 + k * .1, tall * (.8 + k * .4), t); }
  }
  MAPLES.forEach((u, i) => s.tree(...spot(u, 1.8), 4.3 + rnd(i, 5) * 1.3, 1.9 + rnd(i) * .5, 29 << 8 | 16, z + .5));
  for (const [u, v, l] of BENCHES) { box(s, [u - l / 2, v - .24, u + l / 2, v + .24], z + .38, z + .46, ipe); for (const e of [-1, 1]) box(s, [u + e * (l / 2 - .3) - .06, v - .2, u + e * (l / 2 - .3) + .06, v + .2], z, z + .38, basalt); }
  // glass along the edge above the passage, and the canopy, which honeysuckle will grow over
  for (let u = .2; u < 60.9; u += 1.9) { const a = spot(u, .62), b = spot(u + 1.86, .62); s.panel([...a, z + .06], [...b, z + .06], [...b, z + 1.12], [...a, z + 1.12], clear, s.glass); s.rod([...a, z], [...a, z + 1.14], .022, steel, 5); } s.rod([...spot(.2, .62), z + 1.14], [...spot(61, .62), z + 1.14], .03, steel, 6);
  const [u0, v0, u1, v1] = CANOPY, h = z + 3.05; for (let i = 0; i <= 5; i++) { const u = u0 + .3 + (u1 - u0 - .6) * i / 5; box(s, [u - .07, v0 + .1, u + .07, v0 + .24], z, h, steel); box(s, [u - .05, v0, u + .05, v1], h, h + .22, steel); } for (let v = v0; v < v1; v += .3) box(s, [u0, v, u1, v + .09], h + .22, h + .34, ipe);
  s.shrub(...spot(u0 + .6, v0 + .3), h + .3, .6, .5, GROWS.hedge[1]); for (const u of [u0 + .3, u1 - .3]) for (let i = 0; i < 5; i++) s.shrub(...spot(u + (rnd(i, u) - .5) * .3, v0 + .25), z + .1 + i * .62, .22, .75, GROWS.hedge[i % 2]); s.lamp(...spot(27, 12.6), h, 3, { reach: 9, power: .7, glow: false }).lamp(...spot(37, 12.6), h, 3, { reach: 9, power: .7, glow: false });
}

// everything above: the skylight, the lift tower, planted strips, solar panels, and maples on the low roof
export function crown(s, F, { roof, green, stone, trim, steel, roofing }) {
  const z = CROWN; for (const [r, top] of [[CORE, 66.2], [SHAFT, 66.2]]) { box(s, r, z, top, stone, roof); F.cornice([[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map((q) => spot(...q)), [[0, top - .3], [.12, top - .25], [.12, top + .1], [-.3, top + .1]], trim); }
  for (const [u0, v0, u1, v1] of SKY) {      // a low glass roof on a kerb, with a ridge along its middle
    const c = (v0 + v1) / 2, n = round((u1 - u0) / 1.6), k = z + .35, t = 64.1; F.cornice([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((q) => spot(...q)), [[.22, z], [.22, k], [-.02, k], [-.02, z - .6]], trim); F.quad([...spot(u0, v0), k], [...spot(u1, v0), k], [...spot(u1, c), t], [...spot(u0, c), t], roofing).quad([...spot(u0, c), t], [...spot(u1, c), t], [...spot(u1, v1), k], [...spot(u0, v1), k], roofing); for (const u of [u0, u1]) F.tri([...spot(u, v0), k], [...spot(u, v1), k], [...spot(u, c), t], roofing);
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; s.rod([...spot(u, v0), k], [...spot(u, c), t], .035, steel, 4).rod([...spot(u, c), t], [...spot(u, v1), k], .035, steel, 4); } s.rod([...spot(u0, c), t], [...spot(u1, c), t], .05, steel, 5);
  }
  // five winding strips, like the arms of a river
  [[17.3, 11, 49, .5], [18.9, 11, 49, .45], [28.1, 5, 59, .7], [30.7, 5, 59, .8], [33.5, 5, 59, .7]].forEach(([v, a, b, w], j) => { const n = round((b - a) / 2), line = (o) => Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n; return [...spot(u, v + sin(u * .21 + j * .9) * w * .9 + o * w * (.75 + .25 * sin(u * .5 + j))), z + .1]; }), p = line(-1), q = line(1); for (let i = 0; i < n; i++) F.quad(p[i], p[i + 1], q[i + 1], q[i], j % 2 ? fescue : j ? cover : green); });
  for (let i = 0; i < 52; i++) { const u = .7 + (i % 2) * 1.75, v = 8.4 + (i >> 1) * 1.04, a = [...spot(u, v), z + .25], b = [...spot(u, v + 1), z + .25], c = [...spot(u + 1.6, v + 1), z + .62], d = [...spot(u + 1.6, v), z + .62]; F.quad(d, c, b, a, panel).quad(...[a, b, c, d].map(([x, y, h]) => [x, y, h - .05]), frame_); }
  for (const [i, u] of [9, 17, 25, 34, 42.5, 50].entries()) { box(s, [u - 1.1, 40.9, u + 1.1, 43.1], GARDEN, GARDEN + .8, edge, soil); s.tree(...spot(u, 42), 5 + rnd(i, 9), 2.1, 29 << 8 | 16, GARDEN + .75); } for (const v of [37, 38.6]) F.flat([[8, v], [52, v], [52, v + 1.1], [8, v + 1.1]].map((q) => [...spot(...q), GARDEN + .1]), v < 38 ? cover : fescue);
  // the round trees on the terraces
  for (const [u, v] of [[-5, 9], [-5, 34], [65, 9], [65, 34]]) { s.prism(Array.from({ length: 12 }, (_, i) => spot(u + .75 * Math.cos(i * PI / 6), v + .75 * sin(i * PI / 6))), 55.25, 55.9, edge, { top: soil }); s.tree(...spot(u, v), 2.4, .95, 29 << 8 | 16, 55.85); }
}
