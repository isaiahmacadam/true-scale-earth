// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heritage Hall: the ground floor of rough and smooth sandstone, and above it brick between flat piers of stone, up to the gutter.
// Source: two openly licensed photos and the laser scan of 2016, see hall-parts.js.
// Estimated: the windows towards Main Street, which no open photo shows from the front (they follow the ones that can be seen), the side to the lane and the low part behind the hall.
// 3D made with: Claude Opus 5.6
import { balustrade, panel } from '../../../../src/world/classical.js';
import { BACK, CROWN, END, HEAD, LINE, MID, MIDDLE, NE, NO, REAR, SILL, SW, TOWER, YARD, around, base as ground, belts, brick, carved, copper, cross, east, from, garland, hall, head, lead, make, north, pane, pier, plain, pt, reveal, south, stone, stop, tar, trim, west, frame, iron, square, joint } from './hall-parts.js';

const Z0 = 57.72, BAND = 61.2, TOP = 61.7, pair = (m) => [[m - .51, m - .08], [m + .08, m + .51]], one = (a, b) => [[a, b]];
// One stretch of the upper storey: brick, a foot and a band of stone, flat piers, windows, and garlands that hang between the piers and a carved head over every window
function upper(F, f, a, b, { piers = [], wins = [], id = 0, heads = wins.map(([m]) => m) }) {
  const t0 = .3; let u = a; for (const [m, w] of wins) { const p = m - w - t0, q = m + w + t0; F.rect(f, u, Z0, p, BAND, 0, brick).rect(f, p, Z0, q, SILL - .2, 0, brick); u = q; } F.rect(f, u, Z0, b, BAND, 0, brick);
  F.block(f, a, Z0, b, Z0 + .17, 0, .05, trim, { back: false, ends: false, under: false }).rect(f, a - .03, BAND, b + .03, TOP, .03, trim); if (!F.far) F.quad(f(a, BAND, 0), f(b, BAND, 0), f(b + .03, BAND, .03), f(a - .03, BAND, .03), trim);
  for (const [m, w] of wins) cross(F, f, m, w, SILL, 60.9, 0, id); for (const [p, q] of piers) pier(F, f, p, q);
  for (const m of heads) { const l = Math.max(a, ...piers.map((p) => p[1]).filter((x) => x < m)), r = Math.min(b, ...piers.map((p) => p[0]).filter((x) => x > m)); garland(F, f, l + .16, m - .2, 61.58, .24, .03); garland(F, f, m + .2, r - .16, 61.58, .24, .03); head(F, f, m, 61.42, .03); }
}
const N = { mid: north(MID), ne: north(12.35), tower: north(12.435), sw: north(SW.v + SW.k) }, W = { tower: west(-13.6), back: west(BACK), sw: west(-13.7) }, S = { tower: south(6.485), ne: south(6.21) }, E = { ne: east(NE.u + NE.h), yard: east(YARD), rear: east(REAR) };

// The upper storey of the tower: two pairs of piers at the corners, and between them a niche with the window, its balcony and a framed panel
export const NICHE = 1.6, DEEP = .3; const OUT = 2.975, side = (F, f, e) => { const [a, b] = e < 0 ? [-OUT, -NICHE] : [NICHE, OUT]; F.rect(f, a, Z0, b, BAND + .48, 0, brick).block(f, a, Z0, b, Z0 + .17, 0, .05, trim, { back: false, under: false }); for (const [p, q] of [[1.7, 2.12], [2.32, 2.75]]) pier(F, f, e < 0 ? -q : p, e < 0 ? -p : q); };
function niche(F, f, a = -NICHE, b = NICHE) {
  F.rect(f, a, Z0, b, 63.0, -DEEP, brick); if (a === -NICHE) F.quad(f(a, Z0, 0), f(a, Z0, -DEEP), f(a, 64, -DEEP), f(a, 64, 0), brick); if (b === NICHE) F.quad(f(b, Z0, -DEEP), f(b, Z0, 0), f(b, 64, 0), f(b, 64, -DEEP), brick);
}
function towerFront(F, f, id) {
  for (const e of [-1, 1]) side(F, f, e); const d = -DEEP; F.rect(f, -NICHE, Z0, NICHE, 58.7, d, brick).rect(f, -NICHE, 58.7, -1.17, 61.4, d, brick).rect(f, 1.17, 58.7, NICHE, 61.4, d, brick).rect(f, -NICHE, 61.4, NICHE, 63.0, d, brick); for (const x of [-1, 1]) { const q = [f(x * NICHE, Z0, 0), f(x * NICHE, Z0, d), f(x * NICHE, 64, d), f(x * NICHE, 64, 0)]; F.quad(...(x < 0 ? q : q.reverse()), brick); }
  cross(F, f, 0, .87, 58.9, 61.1, d, id, { sill: false });
  // the framed panel over the window: its lower edge steps up round the key stone
  F.block(f, -1.3, 61.42, 1.3, 63.02, d, d + .07, stone, NO); F.shape(f, [[-.2, 61.38], [.2, 61.38], [.26, 61.9], [-.26, 61.9]], d + .07, d + .26, carved); F.block(f, -.32, 61.88, .32, 61.98, d + .07, d + .32, trim, NO);
  F.fine(() => { const e = d + .07, w = .07, l = [[-1.1, 61.62], [-.5, 61.62], [-.5, 62.12], [.5, 62.12], [.5, 61.62], [1.1, 61.62], [1.1, 62.8], [-1.1, 62.8]]; l.forEach(([x, z], i) => { const [p, q] = l[(i + 1) % l.length]; F.block(f, Math.min(x, p) - w / 2, Math.min(z, q) - w / 2, Math.max(x, p) + w / 2, Math.max(z, q) + w / 2, e, e + .045, trim, NO); }); });
  F.block(f, -NICHE, 63.0, NICHE, 63.2, d, d + .2, trim, { back: false, ends: false });
  // the balcony
  const o = .5, z = Z0 + .06; F.block(f, -1.52, z, 1.52, z + .14, d, o, trim, { back: false }); for (const x of [-1, 1]) { const [p, q] = x < 0 ? [-1.52, -1.14] : [1.14, 1.52]; F.block(f, p, z + .14, q, 58.55, .0, o - .05, stone, NO).block(f, p - .05, 58.55, q + .05, 58.68, 0, o, trim, NO); }
  balustrade(F, f, -1.14, 1.14, z + .14, 58.68, o - .19, trim, { t: .26, every: .25 });
}
// walls: the ground floor under the upper storey, one part for each side of the house
function northSide(F) {
  step(F, west(2.6), -12.35, -MID, -1); step(F, east(-7.65), MID, 12.435, 1);
  ground(F, N.ne, -8.4, -2.6, { ends: [1, 1], tall: [[-5.5]] }); ground(F, N.mid, -2.6, 7.65, { tall: [[-.1], [5.2]], low: [[-.1, .68], [5.2, .68]] }); hall(F, N.ne, -5.5, 11, { room: 1.7 }); hall(F, N.mid, -.1, 12); hall(F, N.mid, 5.2, 13);
  upper(F, N.ne, -8.4, -2.6, { piers: [[-8.05, -7.6], [-3.4, -2.95]], wins: [[-5.5, .87]], id: 21 }); upper(F, N.mid, -2.6, 7.65, { piers: [[-2.55, -2.2], [2.06, 2.5], [2.64, 3.08], [7.18, 7.6]], wins: [[-.1, .975], [5.2, .975]], id: 22 });
}
function towerNorth(F) { ground(F, N.tower, 7.65, 13.6, { ends: [1, 1], tall: [[10.625]] }); hall(F, N.tower, 10.625, 14, { room: 1.5 }); towerFront(F, from(N.tower, 10.625), 23); }
function towerWest(F) {
  ground(F, W.tower, -12.435, -6.485, { ends: [1, 1], tall: [[-9.46]] }); hall(F, W.tower, -9.46, 15, { room: 1.5 }); towerFront(F, from(W.tower, -9.46), 24);
  ground(F, S.tower, -13.6, BACK, { ends: [1, 0] }); const f = from(S.tower, TOWER.u); side(F, f, -1); F.rect(f, -NICHE, Z0, 0, 63.0, -DEEP, brick).quad(f(-NICHE, Z0, 0), f(-NICHE, Z0, -DEEP), f(-NICHE, 64, -DEEP), f(-NICHE, 64, 0), brick);
}
// the narrow sides where one wall stands a hand's breadth before the next
function step(F, f, a, b, e) { const [p, q] = e < 0 ? [a - .07, b] : [a, b + .07]; F.rect(f, p, FOOT0, q, 51.4, .06, stone); let z = HEAD; for (let i = 0; z > 51.5; i++) { const h = i % 2 ? .26 : .36; F.rect(f, a, Math.max(51.35, z - h), b, z, 0, i % 2 ? stone : trim); z -= h; } F.rect(f, a, HEAD, b, Z0, 0, trim).rect(f, a, Z0, b, 62.96, 0, brick); }
export const DOOR = .77;
function westSide(F) {
  ground(F, W.back, -6.485, 7.95, { gap: [DOOR, 1.72], tall: [[-3.7], [5.2]], low: [[-3.7, .68], [5.2, .68]] }); hall(F, W.back, -3.7, 16); hall(F, W.back, 5.2, 17);
  upper(F, W.back, -6.485, 7.95, { piers: [[-6.05, -5.65], ...pair(-1.465), ...pair(2.985), [7.15, 7.55]], wins: [[-3.7, .975], [DOOR, .975], [5.2, .975]], id: 25 });
}
function southWest(F) {
  ground(F, N.sw, -BACK, 13.7, { ends: [0, 1] }); upper(F, N.sw, -BACK, 13.7, { piers: pair(13.0), heads: [] }); garland(F, N.sw, 11.6, 12.35, 61.58, .24, .03);
  ground(F, W.sw, 7.95, 14.45, { ends: [1, 0], tall: [[11.2]] }); hall(F, W.sw, 11.2, 18); upper(F, W.sw, 7.95, 14.45, { piers: [[8.32, 8.76], [13.64, 14.08]], wins: [[11.2, .87]], id: 26 });
}
// the side to the lane: the pavilion in stone, then the low part with a flat roof, plain brick, and the wall of the hall above it
const YARD0 = 49.2, FLAT = 59.5;
function plainWall(F, f, a, b, z0, z1, rows, cols, id, d = .16) {
  const holes = cols.flatMap((m) => rows.map(([p, q, w = .55]) => [m, w, p, q])); let u = a; for (const m of cols) { const w = rows[0][2] || .55; F.rect(f, u, z0, m - w, z1, 0, plain); let z = z0; for (const [p, q] of rows) { F.rect(f, m - w, z, m + w, p, 0, plain); z = q; } F.rect(f, m - w, z, m + w, z1, 0, plain); u = m + w; } F.rect(f, u, z0, b, z1, 0, plain);
  for (const [m, w, p, q] of holes) { F.rect(f, m - w, p, m + w, q, -d, pane(.25, id, m * 9, p)); reveal(F, f, [m - w, p, m + w, q], -d, plain, trim); if (F.far) continue; F.bar(f, m - w, (p + q) / 2 - .04, m + w, (p + q) / 2 + .04, -d, -d + .07, frame); for (const x of [m - w, m + w - .06]) F.bar(f, x, p, x + .06, q, -d, -d + .05, frame); F.block(f, m - w - .08, p - .14, m + w + .08, p, 0, .08, trim, NO); }
}
function laneSide(F) {
  ground(F, E.ne, 6.21, 12.35, { ends: [0, 1], tall: [[9.28]] }); hall(F, E.ne, 9.28, 19, { room: 1.6 }); upper(F, E.ne, 6.21, 12.35, { piers: [[6.55, 7.0], [11.6, 12.05]], wins: [[9.28, .87]], id: 27 }); ground(F, S.ne, YARD, 8.4, { ends: [0, 1] }); F.rect(S.ne, REAR, FLAT, 8.4, 62.96, 0, plain);
  const f = E.yard; plainWall(F, f, -9, 6.21, YARD0, 60.5, [[53.2, 55.2], [56.9, 58.7]], [-7.2, -4.2, -1.2, 1.8, 4.6], 31); plainWall(F, f, END, -9, YARD0, 61.5, [[53.2, 55.2], [56.9, 58.7]], [-13, -10.6], 32); F.rect(north(-9), -YARD, FLAT, -REAR, 61.5, 0, plain);
  const q = (l) => l.map((p) => pt(...p)); F.flat(q([[REAR, -9], [YARD, -9], [YARD, 6.21], [REAR, 6.21]]).map((p) => [...p, FLAT]), tar).flat(q([[REAR, END], [YARD, END], [YARD, -9], [REAR, -9]]).map((p) => [...p, 60.9]), tar);
  F.block(f, -9, 60.5, 6.21, 60.6, -.35, .06, trim, NO).block(f, END, 61.5, -9, 61.6, -.35, .06, trim, NO).rect(west(YARD - .35), -6.21, FLAT, 9, 60.5, 0, plain).rect(west(YARD - .35), 9, 60.9, -END, 61.5, 0, plain);
  F.rect(E.rear, END, FLAT, 6.21, 64.2, 0, plain); F.rect(south(END), SW.u + SW.h, FOOT0, YARD, 61.5, 0, plain).rect(south(END), SW.u + SW.h, 61.5, REAR, 63.2, 0, plain).rect(south(END), -13.7, FOOT0, SW.u + SW.h, 62.96, 0, plain);
  const c = square(3.45, -10.9, .55, .65); F.prism(c, 60.9, 68.7, plain, tar); F.cornice(c, [[0, 68.4], [.1, 68.45], [.1, 68.75], [0, 68.8]], trim); if (F.far) return;
  F.fine(() => { for (const v of [-.35, .3]) F.s.rod([...pt(3.45, -10.9 + v), 68.75], [...pt(3.45, -10.9 + v), 69.35], .14, { c: '#8a5a41', r: .9 }, 8); F.block(f, 2.8, YARD0, 3.9, 51.9, .01, .07, iron, NO); for (const x of [-8.8, 5.9]) F.s.rod([...f(x, YARD0, .08)], [...f(x, 60.3, .08)], .05, joint, 6); });
}
const FOOT0 = 49.2;
// the two pieces of the upper cornice on both sides of the tower, and its small blocks
const A = LINE.slice(0, 5), B = LINE.slice(8), gutter = [[.58, 62.95, 1], [.57, 63.0], [.5, 63.0], [.48, 62.94, 1]], lid = [[.48, 62.94, 1], [-.9, 62.96, 1]];
function ledges(F) {
  belts(F); for (const l of [A, B]) { around(F, CROWN, trim, l, false, 2); around(F, gutter, lead, l); around(F, lid, copper, l); } stop(F, E.ne, 6.21, CROWN, trim, false); stop(F, W.sw, -END, CROWN, trim, true);
  const low = [[.06, 51.35, 1], [.13, 51.37], [.16, 51.42, 1], [.16, 51.5, 1], [.05, 51.57, 1]]; stop(F, E.ne, 6.21, low, trim, false); stop(F, E.ne, 6.21, MIDDLE, trim, false); stop(F, W.sw, -END, MIDDLE, trim, true);
  F.fine(() => { for (const [f, a, b] of [[N.ne, -8.8, -2.55], [N.mid, -2.2, 7.1], [W.back, -6, 7.4], [N.sw, 11.9, 14.1], [W.sw, 7.5, 14.45], [E.ne, 6.21, 12.75]]) { const n = Math.round((b - a) / .17); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n; F.block(f, x - .045, 62.47, x + .045, 62.59, .13, .25, trim, { back: false, top: false }); } } });
}
const R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => pt(...p));
// what throws the shadow on a phone
export const blocks = [[R(-13.1, 7, -8.1, 11.9), 49, 76], [R(-11, -14, 2.5, 11.8), 49, 66.5], [R(3.1, 6.7, 7.9, 11.9), 49, 69], [R(-13.2, -14, -8.7, -8.4), 49, 69], [R(2.5, -14, 7.8, 6.7), 49, 60]];
export function base(s) { s.solid(R(-13.6, 6.485, -7.65, 12.43), 71); s.solid(R(BACK, END, REAR, MID), 62.9); s.solid(R(REAR, END, YARD, 6.21), 60.5); s.solid(R(2.6, 6.21, 8.4, 12.35), 64); s.solid(R(-13.7, END, BACK, -7.95), 64); }
export const parts = [
  make([...pt(2, MID), 57], 9, northSide), make([...pt(TOWER.u, 12.4), 57], 6, towerNorth), make([...pt(-13.6, TOWER.v), 57], 6, towerWest), make([...pt(BACK, -.7), 57], 9, westSide), make([...pt(-13, SW.v), 57], 6, southWest), make([...pt(YARD, -1), 56], 14, laneSide), make([...pt(-3, 0), 58], 18, ledges),
];
