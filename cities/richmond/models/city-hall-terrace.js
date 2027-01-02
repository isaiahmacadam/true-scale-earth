// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The raised terrace west of Richmond City Hall's pool: a level roof 5 m above the plaza, planted slopes down to the streets around it, the
// wide outdoor stair up from the pool, and a narrow one up from the west. 3D made with: Claude Opus 5.6
// Measured in the provincial laser scan of 2024: the level top (7.9 m), where every slope begins and ends, both stairs with their width, the
// raised beds, and the place and height of each tree. The lines of both stairs: OpenStreetMap by way of Overture Maps, release 2026-12-16.
// No photo shows this side, so all of these are guesses: colours, paving, walls and rails, the kinds of tree, and the plain wall to the
// west, which stands back between the slopes. What lies below the terrace is not known.
import { FINISH } from '../../../src/world/site.js';
import { every } from '../../../src/world/station.js';

export const at = { x: 14, y: -308, radius: 40 };

const paving = { c: '#b9b4a8', r: .9, finish: FINISH.slabs }, step = { c: '#b4b0a6', r: .92, finish: FINISH.concrete }, wall = { c: '#aeaaa0', r: .92, finish: FINISH.concrete }, lawn = { c: '#56702f', r: 1, finish: FINISH.meadow }, bed = { c: '#4b3d2c', r: 1 }, rail = { c: '#8d9496', r: .4, m: .7 };
const T = 7.92, L = 7, R = 20.6, S = -317.6, TOE = -328.6, F = -298.2, STAIR = [-314.2, -299.9], FOOT = 36.9, LOW = 3.22, W = 29, DEEP = 1;
const stair = (x) => T - (x - R) * (T - LOW) / (FOOT - R), south = (y) => T + (y - S) * .555;
// a wall below the edge a to b of something laid, down into the ground, seen from both sides
const under = (s, a, b, m = wall, foot = DEEP) => { s.panel([a[0], a[1], foot], [b[0], b[1], foot], b, a, m); s.panel([b[0], b[1], foot], [a[0], a[1], foot], a, b, m); };

export function build(s) { top(s); slopes(s); stairs(s); beds(s); trees(s); }

function top(s) {
  s.ground([[L, S], [R, S], [R, STAIR[1]], [30.6, STAIR[1]], [30.6, F], [18, F], [18, -295.5], [11.6, -295.5], [11.6, -286.1], [L, -286.1]].map((q) => [...q, T]), paving);
  under(s, [18, F, T], [30.6, F, T]); under(s, [30.6, STAIR[1], T], [30.6, F, T]); under(s, [30.6, STAIR[1], T], [R, STAIR[1], T]); under(s, [L, -286.1, T], [11.6, -286.1, T]); under(s, [L, -297.4, T], [L, -307.6, T]);
  // a rail along the gallery in front of the glass, where the stair falls away beside it
  const line = [[24, STAIR[1] + .12], [30.5, STAIR[1] + .12], [30.5, F]]; for (let i = 0; i < 2; i++) { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const h of [.35, .7, 1.05]) s.rod([...a, T + h], [...b, T + h], h > 1 ? .025 : .014, rail, 5); for (const t of every(0, l, 1.3)) { const q = [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]; s.rod([...q, T], [...q, T + 1.05], .02, rail, 5); } s.rails.push(...a, ...b, T + 1.05, T); }
}
function slopes(s) {
  // west, on both sides of the wall that stands back, and south. They meet in a ridge at the corner
  const Y = [-288.3, -297.4], K = [-2, -324.65], C = [-5.1, TOE]; s.ground([[L, Y[0], T], [-2, Y[0], 4], [-2, Y[1], 4], [L, Y[1], T]], lawn); s.ground([[-2, Y[0], 4], [-5.1, Y[0]], [-5.1, Y[1]], [-2, Y[1], 4]], lawn);
  s.ground([[L, -307.6, T], [-2, -307.6, 4], [...K, 4], [L, S, T]], lawn); s.ground([[-2, -307.6, 4], [-5.1, -307.6], [...C], [...K, 4]], lawn);
  for (const y of [Y[1], -307.6]) { under(s, [L, y, T], [-2, y, 4], wall, .8); under(s, [-2, y, 4], [-5.1, y, s.height([-5.1, y])], wall, .8); }
  s.ground([[L, S, T], [...K, 4], [W, K[1], 4], [W, -323, south(-323)], [R, -323, south(-323)], [R, S, T]], lawn); s.ground([[...K, 4], [...C], [W, TOE], [W, K[1], 4]], lawn);
  // the planted bank beside the stair
  const z = 6.35, y = S + (z - T) / .555; s.ground([[R, STAIR[0], T], [R, S, T], [W, y, z], [W, STAIR[0], z]], lawn); s.ground([[R, S, T], [R, -323, south(-323)], [W, -323, south(-323)], [W, y, z]], lawn);
  under(s, [R, STAIR[0], T], [W, STAIR[0], z]); under(s, [W, STAIR[0], z], [W, y, z]); under(s, [W, y, z], [W, -323, south(-323)]); under(s, [W, -323, south(-323)], [W, K[1], 4]); under(s, [W, K[1], 4], [W, TOE, s.height([W, TOE])]);
  // a rail on the wall above the lower stair
  const G = [[STAIR[0], z], [y, z], [-323, south(-323)]]; for (let i = 0; i < 2; i++) { const [a, h] = G[i], [b, k] = G[i + 1], x = W - .12; for (const v of [.5, 1]) s.rod([x, a, h + v], [x, b, k + v], v > .8 ? .025 : .015, rail, 5); for (const q of every(b, a, 1.4)) { const m = h + (k - h) * (q - a) / (b - a); s.rod([x, q, m - .1], [x, q, m + 1], .02, rail, 5); } s.rails.push(x, a, x, b, Math.max(h, k) + 1, Math.min(h, k)); }
  // the wall that stands back, with a bed along its top
  s.box((L + 2.8) / 2, -302.5, .8, L - 2.8, 10.2, 8.25 - .8, wall, 0, { top: bed }); s.solid([[2.8, -307.6], [L, -307.6], [L, -297.4], [2.8, -297.4]], 8.25);
}
function stairs(s) {
  s.solid([[W, STAIR[0]], [W, -328.3]], 6.6, false); for (const y of [-297.4, -307.6]) s.solid([[2.8, y], [-4.4, y]], 6.4, false);
  s.steps([FOOT, STAIR[0], LOW], [FOOT, STAIR[1], LOW], [R, STAIR[0], T], [R, STAIR[1], T], step); s.steps([FOOT, -322.6, LOW], [FOOT, STAIR[0], LOW], [W, -322.6, stair(W)], [W, STAIR[0], stair(W)], step);
  s.ground([[FOOT, -322.6, LOW], [37.8, -322.6, LOW], [37.8, STAIR[1], LOW], [FOOT, STAIR[1], LOW]], paving);
  // a low wall beside the lower part, towards the avenue, and one below the gallery's end
  const e = -322.6; s.slab([[W, e - .3, stair(W) + .3], [FOOT, e - .3, LOW + .3], [37.9, e - .3, LOW + .3], [37.9, e, LOW + .3], [FOOT, e, LOW + .3], [W, e, stair(W) + .3]], 2.4, { top: wall }); under(s, [W, e - .27, stair(W)], [37.85, e - .27, LOW]); under(s, [37.85, e - .27, LOW], [37.85, e, LOW]); s.solid([[W, e - .3], [37.9, e - .3], [37.9, e], [W, e]], 5.5); under(s, [30.6, STAIR[1], stair(30.6)], [FOOT, STAIR[1], LOW]); under(s, [FOOT, STAIR[1], LOW], [37.8, STAIR[1], LOW]);
  for (const y of [STAIR[1] - .3, -304.7, -309.4, STAIR[0] + .3]) { s.rod([FOOT, y, LOW + .95], [R, y, T + .95], .022, rail, 5); for (const x of every(R, FOOT, 2)) s.rod([x, y, stair(x)], [x, y, stair(x) + .95], .018, rail, 5); }
  // up from the west
  const w = [-6.2, -288.3], n = -286.1, z = s.height([-6.2, -287.2]); s.steps([w[0], w[1], z], [w[0], n, z], [L, w[1], T], [L, n, T], step); under(s, [w[0], n, z], [L, n, T], wall, .8); { const Q = [[w[0], z + .14], [-5.1, z + .62], [-2, 4.15], [L, T + .12]], q = (d) => Q.map(([x, h]) => [x, w[1] + d, h]); s.slab([...q(-.12), ...q(.12).reverse()], 1.5, { top: wall }); } under(s, [w[0], w[1], z], [w[0], n, z], wall, .8);
  s.rod([w[0], n - .15, z + .95], [L, n - .15, T + .95], .022, rail, 5); for (const x of every(w[0], L, 2)) { const h = z + (T - z) * (x - w[0]) / (L - w[0]); s.rod([x, n - .15, h], [x, n - .15, h + .95], .018, rail, 5); }
}
function beds(s) { s.box(16.3, -311.4, T - .2, 6.6, 5.6, .75, wall, 0, { top: bed }); s.solid([[13, -314.2], [19.6, -314.2], [19.6, -308.6], [13, -308.6]], T + .55); }

// east, north, height, on what: the crowns that the scan of 2024 shows
const TREES = [[1.5, -311.5, 12.6], [-1.5, -307.9, 11.7], [1.5, -293.5, 10.6], [4.5, -291.5, 10.6], [6.2, -295.5, 10], [4.5, -315.5, 10], [10.5, -321.5, 9.5], [6.2, -308.5, 9.4], [-2.5, -319.5, 9.2], [.5, -322.5, 9.2], [8.5, -324.5, 9.2], [19.5, -322.5, 9.1], [6.2, -312.5, 8.6], [6.5, -320.5, 8.3], [13.5, -323.5, 8.2], [2.5, -319.5, 8.2], [-3.5, -315.5, 7.7], [.5, -316.5, 7.3], [13.5, -319.5, 7.3], [23.5, -324.5, 7.1], [18.5, -318.5, 7], [24.5, -320.5, 6.9], [-2.5, -311.5, 6.8], [-1.5, -326.5, 6.5], [19.5, -326.5, 6.4], [2.5, -325.5, 6.4], [14.5, -311.5, 6.3], [18.5, -309.9, 5.4], [-3.5, -323.5, 5.2]];
function trees(s) { for (const [x, y, h] of TREES) s.tree(x, y, h, Math.min(3.2, h * .3), 0, s.land.at(x, y, 20) ?? T); }
