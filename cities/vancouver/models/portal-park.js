// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The pavilion of Portal Park at West Hastings and Thurlow Streets, open on all sides since 1986: two flat glass vaults that cross
// over a tiled floor with a map of the world.
// Heights and outline: federal laser scan, 2016 (vaults 6.9 m, corners 4.8 m, planters beside it 1.2 m above the lawn). Arches, glass
// roof, benches and the worn map on the floor: descriptions by visitors. Guesses: every colour, how the columns and ribs are divided,
// what the map looks like in detail, the lamps.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: 127, y: 376, radius: 700 };

const C = [127.6, 376.0], A = -24.2 * Math.PI / 180, cos = Math.cos(A), sin = Math.sin(A);
const HALF = 4.4, W = 2.25, R = 3.5, TOP = 21.5, SPRING = TOP - R + Math.sqrt(R * R - W * W), FLAT = 19.4, BEAM = 18.95;      // m: half the pavilion, half a vault, its radius, and heights above the sea
const stone = { c: '#cfc8ba', r: .9, finish: FINISH.concrete }, edge = { c: '#bdb6a8', r: .9 }, frame = { c: '#5f7f78', r: .5, m: .3 }, glass = { c: '#a9c2bf', r: .05 }, under = { c: '#dcd8ce', r: .85 }, tile = { c: '#b7a489', r: .7, finish: FINISH.tiles }, lampGlass = { c: '#fff1d8', r: .5, glow: 1.2 };
const sea = { c: '#94a09b', r: .75, finish: FINISH.tiles }, ring = { c: '#957f6b', r: .75 }, landColour = { c: '#b39a7c', r: .75 }, wood = { c: '#8a6b4c', r: .85, finish: FINISH.boards }, soil = { c: '#5a4a38', r: 1 };

const p = (u, v, z) => [C[0] + u * cos - v * sin, C[1] + u * sin + v * cos, z], floor = (v) => 14.86 - v * .046, arch = (t) => TOP - R + Math.sqrt(R * R - t * t);      // the floor follows the lawn, which falls to the north
const N = 8, cut = Array.from({ length: N + 1 }, (_, i) => -W + 2 * W * i / N);
// the same thing on all four sides: k quarter turns. The floor knows the real place
const side = (k) => (u, v, z) => { for (let i = 0; i < k; i++) [u, v] = [-v, u]; return p(u, v, z); };

function vaults(s) {
  for (let k = 0; k < 4; k++) {
    const q = side(k);      // this arm runs along u, from the groin at |v| to the end
    for (let i = 0; i < N; i++) { const [a, b] = [cut[i], cut[i + 1]], za = arch(a), zb = arch(b); s.panel(q(Math.abs(a), a, za), q(HALF, a, za), q(HALF, b, zb), q(Math.abs(b), b, zb), glass, s.glass); s.rod(q(HALF, a, za), q(HALF, b, zb), .06, frame, 5); s.rod(q((W + HALF) / 2, a, za), q((W + HALF) / 2, b, zb), .035, frame, 4); }
    for (let i = 0; i <= N; i += 2) s.rod(q(Math.abs(cut[i]), cut[i], arch(cut[i]) - .02), q(HALF, cut[i], arch(cut[i]) - .02), .035, frame, 4);
    for (let i = 0; i < N / 2; i++) s.rod(q(-cut[i], cut[i], arch(cut[i])), q(-cut[i + 1], cut[i + 1], arch(cut[i + 1])), .05, frame, 5);      // the groin
    // glass between the flat corner and the vault, and the gable over the arch at the end
    for (const e of [-1, 1]) { s.panel(q(W, e * W, FLAT), q(HALF, e * W, FLAT), q(HALF, e * W, SPRING), q(W, e * W, SPRING), glass, s.glass); s.rod(q(W, e * W, SPRING), q(HALF, e * W, SPRING), .05, frame, 5); }
    // a round arch of stone between two columns, open below
    const r0 = 1.72, r1 = W, z0 = FLAT - .75, M = 14, ringAt = (r, i) => { const t = Math.PI * i / M; return [Math.cos(t) * r, z0 + Math.sin(t) * r * .92]; };
    for (let i = 0; i < M; i++) { const [a, za] = ringAt(r0, i), [b, zb] = ringAt(r0, i + 1), [c, zc] = ringAt(r1, i), [d, zd] = ringAt(r1, i + 1), out = HALF + .06, back = HALF - .42; s.panel(q(out, a, za), q(out, c, zc), q(out, d, zd), q(out, b, zb), stone).panel(q(back, c, zc), q(back, a, za), q(back, b, zb), q(back, d, zd), stone).panel(q(back, a, za), q(out, a, za), q(out, b, zb), q(back, b, zb), edge).panel(q(out, c, zc), q(back, c, zc), q(back, d, zd), q(out, d, zd), edge); }
    for (const e of [-1, 1]) column(s, k, HALF - .18, e * (r0 + W) / 2, .5, z0);
  }
}
function column(s, k, u, v, w, top) {
  const h = w / 2, q = side(k), z = floor(0) - .3, sq = (g) => [[-g, -g], [g, -g], [g, g], [-g, g]].map(([i, j]) => q(u + i, v + j, 0)); s.prism(sq(h), z, top, stone, { solid: true }); s.prism(sq(h + .06), z, floor(0) + .42, edge); s.prism(sq(h + .05), top - .16, top, edge);
}
function corners(s) {
  for (let k = 0; k < 4; k++) {
    const q = side(k), a = W, b = HALF + .1, sq = [[a, a], [b, a], [b, b], [a, b]]; s.slab(sq.map(([u, v]) => q(u, v, FLAT)), .22, { top: edge, edge: stone, under });
    for (const [c, d] of [[[b - .4, a], [b, b]], [[a, b - .4], [b - .4, b]]]) s.prism([[c[0], c[1]], [d[0], c[1]], [d[0], d[1]], [c[0], d[1]]].map(([u, v]) => q(u, v, 0)), BEAM - .2, FLAT - .22, stone);
    column(s, k, HALF - .16, HALF - .16, .52, BEAM - .2); const l = q(3.1, 3.1, FLAT - .24); s.rod([l[0], l[1], l[2] - .1], l, .17, lampGlass, 10); s.lamp(l[0], l[1], FLAT - .3, FLAT - .3 - floor(0), { reach: 7, power: .35 });
  }
}
function base(s) {
  const e = HALF + .5, rows = [-e, 0, e].map((v) => [-e, 0, e].map((u) => p(u, v, floor(v)))); s.run(rows, tile, { step: 9 }).ledges(edge);
  // the planters on both sides, with low shrubs, and a bench in front of each
  for (const d of [-1, 1]) {
    const box = [[d * 5.3, -4.3], [d * 7, -4.3], [d * 7, -1], [d * 5.3, -1]].map(([u, v]) => p(u, v, 0)); s.prism(box, 14.4, 15.75, stone, { solid: true, top: soil });
    for (let i = 0; i < 9; i++) { const [x, y] = p(d * (5.75 + .8 * (i % 2)), -3.95 + i * .33); s.shrub(x, y, 15.75, .38, .5 + .12 * (i % 3)); }
  }
  for (const [u, v, t] of [[-3.45, 0, 1], [3.45, 0, 1]]) { const z = floor(v), sq = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => p(u + i, v + j, 0)); s.prism(sq(.24, 1.15), z + .38, z + .46, wood, { solid: true }); for (const j of [-.8, .8]) s.prism([[-.18, -.12], [.18, -.12], [.18, .12], [-.18, .12]].map(([i, k]) => p(u + i, v + j * t + k, 0)), z - .1, z + .38, stone); }
}
// The coasts of the continents in very few corners, degrees east and north, drawn by hand for this floor
const LAND = [
  [[-166, 66], [-155, 71], [-125, 70], [-95, 72], [-80, 68], [-94, 60], [-82, 53], [-78, 62], [-65, 59], [-56, 52], [-66, 45], [-76, 36], [-81, 26], [-90, 30], [-97, 26], [-95, 18], [-87, 21], [-83, 9], [-92, 14], [-106, 21], [-117, 33], [-124, 42], [-125, 50], [-136, 59], [-152, 60], [-164, 55]],
  [[-79, 8], [-62, 10], [-50, 0], [-35, -7], [-40, -21], [-54, -35], [-65, -42], [-68, -54], [-75, -48], [-71, -20], [-81, -5]], [[-55, 60], [-42, 60], [-22, 70], [-20, 81], [-55, 82], [-68, 77]],
  [[-17, 15], [-9, 32], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [35, -24], [20, -35], [12, -17], [9, 4], [-8, 5]],
  [[-9, 37], [-1, 44], [8, 54], [6, 60], [14, 68], [28, 71], [60, 69], [80, 73], [105, 77], [140, 73], [178, 68], [162, 60], [156, 52], [141, 59], [140, 47], [127, 39], [121, 30], [108, 20], [109, 11], [100, 13], [103, 2], [96, 17], [88, 22], [78, 8], [72, 20], [58, 25], [56, 18], [44, 13], [35, 29], [36, 36], [27, 38], [22, 37], [13, 45], [16, 39], [4, 43]],
  [[114, -22], [131, -12], [136, -13], [142, -11], [153, -27], [148, -38], [136, -34], [116, -35]], [[95, 5], [106, -6], [115, -9], [118, 5], [109, 2]], [[131, 32], [141, 36], [144, 44], [139, 38]], [[-5, 50], [1, 52], [-3, 58], [-6, 56]], [[44, -25], [50, -16], [47, -25]], [[131, -1], [145, -5], [150, -10], [138, -7]], [[167, -46], [175, -41], [178, -38], [173, -35], [172, -42]],
];
// The map lies in an oval of 5.6 by 2.9 m. Only drawn close by, a thumb's breadth above the tiles
function worldMap(s) {
  const spot = (u, v, h) => p(u, v, floor(v) + h), oval = (a, b, h) => Array.from({ length: 32 }, (_, i) => spot(Math.cos(i * Math.PI / 16) * a, Math.sin(i * Math.PI / 16) * b, h)); s.face(oval(2.86, 1.56, .012), ring).face(oval(2.74, 1.44, .02), sea);
  const place = ([e, n]) => spot(2.66 * e / 180 * Math.sqrt(1 - .75 * (n / 96) ** 2), 1.4 * n / 90, .028); for (const c of LAND) s.face(c.map(place), landColour);
}

export function build(s) { base(s); corners(s); vaults(s); visited(s, p(0, 0, 15), 120, [worldMap]); }
