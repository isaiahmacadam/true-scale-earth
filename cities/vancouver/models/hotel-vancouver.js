// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hotel Vancouver, 900 West Georgia Street (1939): the city's railway hotel, like a castle in pale stone. Two wings, a tall middle with
// a very steep green copper roof, two pointed turrets, stone dormers, thin spikes and an eight-sided chimney.
// Measured in the 2016 federal laser scan: outline (the City's building map agrees), every ledge, the parapets (67.2, 75.5, 86.2 and
// 106.3 m above sea level), the slope and ridge of the roof (132 m), both turrets, the chimney (138.7 m, about 109 m above the street;
// published height 110.6 m). Seen on an open photo of 2022 from the south: colours, the five round-headed windows over a row of corbels,
// the dormers, spikes, figures on the corners. Estimated: number and size of the windows, the Georgia Street front with its entrance,
// the shops and their trades, the way in from Burrard Street and the lane, night lighting. The figures are plain shapes of our own.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, walls } from '../../../src/world/front.js';
import { groundFloor, lantern, tub } from '../../../src/world/groundfloor.js';
import { canopy } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

// u runs along West Georgia Street to Burrard Street, v away from Georgia Street, from the corner at Hornby Street
const O = [49.3, -94.7], U = [-.7225, .6913], V = [-.6913, -.7225], pt = ([u, v]) => [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1]], wall = (a, b) => frame(pt(a), pt(b)), plan = (p) => p.map(pt), box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const up = (z0, k) => (x, y, z) => .006 + k * Math.exp(-Math.max(0, z - z0) / 9);
const stone = { c: '#a59c8c', r: .9, finish: FINISH.slabs, glow: .006 }, smooth = { c: '#b1a896', r: .85, glow: .006 }, upper = { c: '#a59c8c', r: .9, finish: FINISH.slabs, glow: up(85, .05) }, ashlar = { c: '#aba292', r: .85, finish: FINISH.slabs, glow: .006 }, granite = { c: '#4b4a49', r: .35 }, green = { c: '#2f4a3c', r: .9 }, ink = { c: '#4a3620', r: .5, m: .3 }, box_ = { c: '#3d5a33', r: 1 }, tar = { c: '#8b8780', r: 1 };
const copper = { c: '#83c2b2', r: .55, finish: FINISH.ribs, glow: up(103, .11) }, plain = { c: '#8fcabb', r: .55, glow: up(103, .09) }, spike = { c: '#3c4a45', r: .6 }, shade = { c: '#2b2e2f', r: .4 }, bronze = { c: '#4b3c2a', r: .45, m: .4 }, brass = { c: '#a9864a', r: .4, m: .6, glow: .15 }, rail = { c: '#4b4a45', r: .6 };
const panes = [{ c: '#8f8262', r: .12, glow: .14 }, { c: '#717c80', r: .1, m: .3 }, { c: '#4d585e', r: .08, m: .4 }, { c: '#363f44', r: .08, m: .4 }, { c: '#5e696d', r: .1, m: .35 }], bright = [{ c: '#6f6348', r: .1, m: .1, glow: .3 }, panes[2], panes[3]];

const H = 3.4, ROOF = 85.2, HIGH = 105.4, A0 = [-.2, -.5, 20.4, 57], B0 = [58.7, -.5, 79, 56.8], A1 = [3.9, 3.6, 20.4, 53.4], B1 = [58.7, 3.4, 75.1, 52.6];
const SLAB = [[20.4, 15.9], [59.4, 15.9], [59.4, 33], [66.4, 33], [66.4, 40.7], [13.2, 40.7], [13.2, 33], [20.4, 33]], LOBBY = box(20.4, -.5, 58.7, 15.9), REAR = [[8.4, 57], [20.4, 57], [20.4, 40.7], [58.7, 40.7], [58.7, 56.8], [68, 56.8], [68, 67.2], [79.1, 67.2], [79.1, 79.2], [54.3, 79.2], [54.3, 74.7], [8.6, 74.7]];
const even = (l, w = 3.25) => { const n = Math.max(0, Math.floor((l - .8) / w)); return Array.from({ length: n }, (_, i) => (i + .5) * l / n); }, rows = (z0, z1) => { const r = []; for (let k = 14; k > -7; k--) { const z = ROOF - k * H + .95; if (z > z0 + .3 && z + 1.95 < z1 - .5) r.push([z, z + 1.95]); } return r; };
export const at = { x: -8, y: -92, radius: 85 };

export function build(s) {
  const F = new Front(s); wings(F); middle(F); lobby(F); roof(F); for (const [m, a, side] of [[[17.2, 27.3], 114.5, -1], [[61.9, 26.8], 112.5, 1]]) turret(F, m, a, side); F.done();
  s.solid(plan(box(...A0)), 67.2).solid(plan(box(...B0)), 67.2).solid(plan(box(...A1)), ROOF).solid(plan(box(...B1)), ROOF).solid(plan(SLAB), HIGH).solid(plan(LOBBY), 47).solid(plan(REAR), 47.6).solid(plan(box(27, 22, 53, 32.4)), 119);
  for (const u of [35, 44]) s.lamp(...pt([u, -2.2]), 29.4, 4.6, { reach: 12, power: .9, glow: false });
  s.sparks([[32.3, 27.2, 137.8], [47.5, 27.2, 137.8]].map(([u, v, z]) => [...pt([u, v]), z]), { c: '#ff5a3c', size: .5, power: .6 });
}

const cornice = (F, f, u0, u1, z, d = .3, st = smooth) => F.block(f, u0, z - .3, u1, z, 0, d, st, { back: false }).block(f, u0, z - .75, u1, z - .3, 0, d * .5, st, { back: false });
// a hotel wall: even windows from z0 to the parapet at z1, a moulding below the top
function rooms(F, f, z0, z1, id, { st = stone, w = 1.1, every, top = true } = {}) { F.grid(f, 0, f.l, z0, z1, even(f.l, every), rows(z0, z1), { wall: st, panes, w, id, rail, sill: smooth }); if (top) cornice(F, f, 0, f.l, z1 - .55); return F; }
// the lowest storeys: tall windows to the street, two rows above, a rough stone foot and a moulding
function foot(F, f, id, z1 = 47) { F.grid(f, 0, f.l, 36.2, z1, even(f.l, 4.2), [[37.6, 40.3], [42.5, 45.1]], { wall: stone, panes: bright, w: 1.9, id, deep: .4, lit: .4, sill: smooth, rail: bronze }); street(F, f, id); return F.block(f, 0, 35.9, f.l, 36.3, 0, .32, smooth, { back: false }).block(f, 0, 36.3, f.l, 36.7, 0, .16, smooth, { back: false }); }
// what happens at the sidewalk along each wall: shops with doors on the three streets, a second way in on Burrard Street, gates on the lane
function street(F, f, id) {
  const go = (units, o = {}) => groundFloor(F, F.s, f, 0, f.l, 36.2, units, { wall: ashlar, side: smooth, sign: ink, bar: bronze, deep: 2.4, id, ...o }), shop = (a, b, sign, door = 1, n = 3) => ({ u: [a, b], n, door, sign, awning: green }), L = f.l;
  if (id === 0) go([shop(2.9, 11, 'WATCHES', 0), shop(12.4, L - 2.9, 'SILK', 1, 2)]); else if (id === 10) go([shop(2.9, 8.6, 'FLOWERS', 0, 2), shop(10, L - 2.9, 'PEARLS', 1, 2)]);
  else if (id === 3) go([shop(2.9, 11.8, 'TAILOR', 0), shop(13.2, 23.2, 'TEA ROOM'), shop(24.8, 34.8, 'BOOKS', 2), shop(36.4, 46.4, 'GLOVES', 1), shop(48, L - 2.9, 'HATS', 0, 2)]);
  else if (id === 11) { go([shop(2.9, 11.6, 'LEATHER', 0), shop(13.2, 20.2, 'GALLERY', 1, 2), { u: [22.6, 34.6], n: 3, kind: 'lobby', door: [0, 1, 2], head: 34 }, shop(37, 44, 'PORCELAIN', 0, 2), shop(45.6, L - 2.9, 'GRILL ROOM', 1)]); marquee(F, f, 22, 35.2, 34.25, 2.6); }
  else if (id === 102) go([shop(2.9, L - 2.9, 'BARBER', 0, 2)]); else if (id === 106) { go([{ u: [3.4, L - 3.4], n: 2, kind: 'lobby', door: [0, 1], head: 34 }]); marquee(F, f, 2.4, L - 2.4, 34.25, 4.4); }
  else if (id === 103 || id === 105) go(L > 30 ? [{ u: [3, 7.4], kind: 'gate' }, { u: [9.6, 10.8], kind: 'service', head: 33 }, { u: [14, 18.4], kind: 'gate' }, { u: [23, 29], n: 2 , kind: 'lobby' }, { u: [33, 34.2], kind: 'service', head: 33 }] : [{ u: [3, 7.4], kind: 'gate' }, { u: [9.6, 10.8], kind: 'service', head: 33 }, { u: [14, 20], n: 2, kind: 'lobby' }]);
  else go(L > 9 ? [{ u: [2.9, L - 2.9], n: Math.max(2, Math.round((L - 5.8) / 3.4)), kind: 'lobby' }] : []);
}
// a bronze roof over a way in, with lamps below, the plain word on its edge, lanterns and clipped box beside the doors
function marquee(F, f, a, b, z, out) {
  canopy(F, F.s, f, a, b, z, out, bronze, { thick: .6 }); F.block(f, a - .06, z + .6, b + .06, z + .74, 0, out + .06, brass, { back: false }); const t = 'HOTEL', h = .4; letters(F, f, t, (a + b - textWidth(t, h)) / 2, z + .1, h, out + .03, { c: '#f3e2b4', r: .4, glow: .7 }, 1.3);
  for (const u of [a - .7, b + .7]) { lantern(F, F.s, f, u, 32.4, bronze); const [x, y] = f(u, 0, 1.1); tub(F.s, x, y, f.a, granite, box_); }
}
function figure(F, p, z) { const [x, y] = pt(p), q = (r, n = 6) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.283), y + r * Math.sin(i / n * 6.283)]); F.prism(q(.55), z, z + .5, smooth).prism(q(.42), z + .5, z + 1.5, smooth).prism(q(.26), z + 1.5, z + 2, smooth); }

function wings(F) {
  [[A0, A1, 0, 75.5, [14, 46]], [B0, B1, 1, 74.2, [13, 42]]].forEach(([p, q, side, mid, [v0, v1]], n) => {
    const w = walls(plan(box(...p))), x = walls(plan(box(...q))), out = side ? 1 : 3, inner = side ? 3 : 1, L = 67.2, back = [p[1], q[1], q[3], p[3]];
    for (const i of [0, out, 2]) { foot(F, w[i], 10 * n + i); F.block(w[i], 0, 46.6, w[i].l, 47.1, 0, .22, smooth, { back: false }); if (i !== out) rooms(F, w[i], 47, L + .9, 10 * n + i); }
    // the outer side: its middle part stands higher and has round-headed windows and a balcony
    const f = w[out], at = (v) => side ? v - p[1] : p[3] - v, a = Math.min(at(v0), at(v1)), b = Math.max(at(v0), at(v1)); for (const [u0, u1] of [[0, a], [b, f.l]]) { F.grid(f, u0, u1, 47, L + .9, even(u1 - u0).map((u) => u + u0), rows(47, L + .9), { wall: stone, panes, w: 1.1, id: 5 + n, rail, sill: smooth }); cornice(F, f, u0, u1, L + .35); }
    F.grid(f, a, b, 47, 69.2, even(b - a).map((u) => u + a), rows(47, 69), { wall: stone, panes, w: 1.1, id: 7 + n, rail, sill: smooth }); const k = 7, e = (b - a) / k; for (let i = 0; i < k; i++) F.arch(f, a + i * e, 69.2, a + (i + 1) * e, mid, [a + (i + .5) * e - 1, 69.9, a + (i + .5) * e + 1, 72], .35, { wall: stone, side: smooth, pane: panes[1 + i % 4], n: 6 });
    cornice(F, f, a, b, mid - .4); F.block(f, a + e, 69.2, b - e, 69.5, 0, .9, smooth); for (let u = a + e + .3; u < b - e - .1; u += .62) F.block(f, u, 69.5, u + .2, 70.3, .7, .88, smooth, { under: false, top: false }); F.block(f, a + e, 70.3, b - e, 70.48, .62, .92, smooth);
    for (const [u, z] of [[a, 1], [b, -1]]) { const c = [f(u, L, 0), f(u, L, -4), f(u, mid, -4), f(u, mid, 0)]; F.quad(...(z > 0 ? c.reverse() : c), stone); }
    // the wing above the ledges
    for (const i of [0, out, 2]) rooms(F, x[i], 66.9, 86.2, 10 * n + 4 + i); const g = x[inner], cut = side ? [q[3] - 40.7, q[3] - 15.9] : [15.9 - q[1], 40.7 - q[1]];
    for (const [u0, u1] of [[0, cut[0]], [cut[1], g.l]]) { F.grid(g, u0, u1, 46.9, 86.2, even(u1 - u0).map((u) => u + u0), rows(47.6, 86.2), { wall: stone, panes, w: 1.1, id: 8 + n, rail, sill: smooth }); cornice(F, g, u0, u1, 85.65); }
    const y = w[inner]; for (const [u0, u1] of side ? [[0, p[3] - q[3]], [p[3] - q[1], y.l]] : [[0, q[1] - p[1]], [q[3] - p[1], y.l]]) F.rect(y, u0, 46.9, u1, L + .9, 0, stone);
    const o = side ? [q[2], p[2]] : [p[0], q[0]], flat = (r, z) => F.flat(plan(box(...r)).map((c) => [...c, z]), tar); flat(q, ROOF); flat([p[0], back[0], p[2], back[1]], L); flat([p[0], back[2], p[2], back[3]], L); flat([o[0], v0, o[1], v1], mid - .9); flat([o[0], back[1], o[1], v0], L); flat([o[0], v1, o[1], back[2]], L);
    F.parapet(plan(box(...q)), ROOF, 86.2, smooth, stone); F.parapet(plan(box(...p)), L, L + .9, smooth, stone, { skip: [inner] }); F.parapet(plan(box(o[0], v0, o[1], v1)), mid - .9, mid, smooth, stone, { skip: [side ? 3 : 1] });
    for (const u of [p[0] + .8, p[2] - .8]) for (const v of [p[1] + .8, p[3] - .8]) figure(F, [u, v], L + .9);
  });
}

// the tall middle, plain between the wings, with five round-headed windows and a row of corbels under the great roof
function middle(F) {
  const T = 106.3, w = SLAB.map((a, i) => wall(a, SLAB[(i + 1) % 8]));
  for (const [f, c, id] of [[w[0], 19.5, 60], [w[4], 26.6, 61]]) {
    const a = c - 11.5, b = c + 11.5, lo = id === 60 ? 46.9 : 47.2, l0 = id === 60 ? 0 : 7.4, l1 = id === 60 ? 38.3 : 46; F.grid(f, l0, l1, lo, ROOF, even(l1 - l0).map((u) => u + l0), rows(47.6, ROOF), { wall: stone, panes, w: 1.1, id, rail, sill: smooth });
    for (const [u0, u1] of [[0, a], [b, f.l]]) F.grid(f, u0, u1, ROOF, T, even(u1 - u0, 3.8).map((u) => u + u0), rows(ROOF, 104.8), { wall: upper, panes, w: 1.1, id: id + 2, rail, sill: smooth });
    F.grid(f, a, b, ROOF, 91.6, even(23), rows(ROOF, 91.6).slice(0, 1), { wall: upper, panes, w: 1.1, id: id + 4, rail }); const D = .5, e = 4.6; F.quad(f(a, 92.6, 0), f(b, 92.6, 0), f(b, 92.6, D), f(a, 92.6, D), smooth).rect(f, a, 91.6, b, 92.6, 0, shade); for (let u = a + .2; u < b - .3; u += .92) F.block(f, u, 91.3, u + .5, 92.6, 0, D - .03, smooth, { top: false, back: false });
    for (let i = 0; i < 5; i++) { const m = a + (i + .5) * e; F.arch(f, a + i * e, 92.6, a + (i + 1) * e, 98.3, [m - 1.15, 93.6, m + 1.15, 95.8], .5, { wall: upper, side: smooth, pane: bright[i % 2 ? 0 : 1], d: D, n: 8 }).bars(f, [m - 1.15, 93.6, m + 1.15, 95.8], 3, 2, D - .48, .07, rail); }
    F.grid(f, a, b, 98.3, T, even(23, 2.2).map((u) => u + a), [[99.4, 101]], { wall: upper, panes, w: .85, d: D, id: id + 6 }); for (const [u, k] of [[a, -1], [b, 1]]) { const q = [f(u, 92.6, D), f(u, 92.6, 0), f(u, T, 0), f(u, T, D)]; F.quad(...(k > 0 ? q : q.reverse()), upper); } F.quad(f(a, T, D), f(b, T, D), f(b, T, 0), f(a, T, 0), smooth);
    F.block(f, 0, 103.2, a, 103.6, 0, .25, smooth, { back: false }).block(f, a, 103.2, b, 103.6, D, D + .25, smooth, { back: false }).block(f, b, 103.2, f.l, 103.6, 0, .25, smooth, { back: false });
  }
  for (const i of [1, 2, 3, 5, 6, 7]) rooms(F, w[i], ROOF, T, 70 + i, { st: upper, every: 3.6, top: false }); 
  w.forEach((f, i) => { for (let u = 1.2; u < f.l - 2; u += 4.7) F.block(f, u, T, u + 2.3, T + .7, -.4, 0, smooth, { under: false }); });
  F.flat(plan(SLAB).map((p) => [...p, HIGH]), tar).parapet(plan(SLAB), HIGH, T, smooth, upper);
}

// a roof face through two outlines, one above the other
const rise = (F, a, b, st) => a.forEach((p, i) => { const j = (i + 1) % a.length; F.quad(p, a[j], b[j], b[i], st); });
const RIDGE = 132, CV = 27.2, CU = 39.9, half = (z) => .6 + (RIDGE - z) * .389;
function roof(F) {
  const ring = (z) => { const k = half(z), q = k + 7.5; return plan(box(CU - q, CV - k, CU + q, CV + k)).map((p) => [...p, z]); }; rise(F, ring(HIGH), ring(RIDGE), copper); F.flat(ring(RIDGE), plain);
  for (const z of [RIDGE - .3]) rise(F, ring(z - .3).map((p) => [p[0], p[1], p[2] + .5]), ring(z).map((p) => [p[0], p[1], p[2] + .5]), plain);
  // dormers on the four faces: u along the face from its middle, out = how far the face stands from the middle line at height z
  const sides = [[wall([0, CV], [80, CV]), CU, 0], [wall([80, CV], [0, CV]), 80 - CU, 0], [wall([CU, 0], [CU, 60]), CV, 7.5], [wall([CU, 60], [CU, 0]), 60 - CV, 7.5]];
  const dormer = (f, m, more, z, w, h, n) => {      // n windows under one small gable or, when wide, a flat top
    const o = (y) => half(y) + more, d = o(z) + .1, g = n > 1 ? .35 : w * .55, q = (u, y, e) => f(u, y, e); F.grid(f, m - w / 2, m + w / 2, z, z + h, Array.from({ length: n }, (_, i) => m + (i - (n - 1) / 2) * w / n), [[z + .35, z + h - .25]], { wall: plain, panes: [shade, shade], w: Math.min(1, w / n - .35), d, deep: .15 });
    for (const k of [-1, 1]) { const u = m + k * w / 2, t = [q(u, z, d), q(u, z + h, o(z + h)), q(u, z + h, d)]; k > 0 ? F.tri(...t, plain) : F.tri(t[0], t[2], t[1], plain); const r = z + h + g, e = m + k * (w / 2 + .15), c = [q(e, z + h, d + .2), q(m, r, d + .2), q(m, r, o(r)), q(e, z + h, o(z + h))]; k < 0 ? F.quad(c[0], c[3], c[2], c[1], plain) : F.quad(...c, plain); } F.tri(q(m - w / 2, z + h, d), q(m + w / 2, z + h, d), q(m, z + h + g, d), plain);
  };
  const gable = (f, m, d) => {      // a tall stone dormer that grows out of the wall, with a steep gable and a spike
    F.grid(f, m - 1.7, m + 1.7, HIGH, 111, [m - .75, m + .75], [[106.6, 108.2], [108.7, 110.2]], { wall: upper, panes: [shade, shade], w: .9, d }); F.tri(f(m - 1.7, 111, d), f(m + 1.7, 111, d), f(m, 115.4, d), upper).block(f, m - 2, 110.8, m + 2, 111.1, d - .3, d + .2, smooth);
    for (const k of [-1, 1]) { const u = m + k * 1.7, c = [f(u, HIGH, d), f(u, HIGH, half(HIGH)), f(u, 111, half(111)), f(u, 111, d)], r = [f(u, 111, d), f(u, 111, half(111)), f(m, 115.4, half(115.4)), f(m, 115.4, d)]; k > 0 ? F.quad(...c, upper).quad(...r, plain) : F.quad(...c.reverse(), upper).quad(...r.reverse(), plain); } const [x, y] = f(m, 0, d - .1); F.s.rod([x, y, 115.2], [x, y, 117], .09, smooth, 5);
  };
  for (const [f, m, e] of sides.slice(0, 2)) { for (const k of [-1, 1]) { gable(f, m + k * 9.2, half(HIGH) + .2); dormer(f, m + k * 13.4, e, 107, 1.5, 1.6, 1); dormer(f, m + k * 5.4, e, 107, 1.5, 1.6, 1); dormer(f, m + k * 13.6, e, 111.2, 3.4, 1.5, 3); } dormer(f, m, e, 111.2, 6.4, 1.6, 5); dormer(f, m, e, 107, 1.5, 1.6, 1); for (const k of [-5, 0, 5]) dormer(f, m + k, e, 117.4, 1.5, 1.6, 1); }
  for (const [f, m, e] of sides.slice(2)) { dormer(f, m, e, 110.8, 6.2, 1.6, 5); for (const k of [-2, 2]) dormer(f, m + k, e, 117.2, 1.4, 1.5, 1); }
  for (const u of [32.6, 47.2]) { const [x, y] = pt([u, CV]); F.s.rod([x, y, RIDGE], [x, y, 134.3], .3, spike, 8); F.s.rod([x, y, 134.3], [x, y, 137.8], .1, spike, 6); F.s.rod([x, y, 134.2], [x, y, 134.5], .5, spike, 8); }
  const c = pt([39.9, 27.6]), oct = (r) => Array.from({ length: 8 }, (_, i) => [c[0] + r * Math.cos((i + .3) / 4 * Math.PI), c[1] + r * Math.sin((i + .3) / 4 * Math.PI)]);
  F.prism(oct(2.1), 124, 134.6, upper, smooth).prism(oct(2.35), 133.9, 134.3, smooth, smooth, true); walls(oct(2.05)).forEach((f) => F.arch(f, 0, 134.6, f.l, 138, [f.l / 2 - .42, 135.1, f.l / 2 + .42, 136.6], .3, { wall: upper, side: smooth, pane: shade, n: 5 })); F.prism(oct(2.3), 138, 138.7, smooth, shade, true);
}

// an eight-sided turret on a wing, half of it standing free, with a low bay under a flat green cap
function turret(F, [u, v], tip, side) {
  const oct = (r) => plan(Array.from({ length: 8 }, (_, i) => [u + r * Math.cos((i + .5) / 4 * Math.PI), v + r * Math.sin((i + .5) / 4 * Math.PI)])), E = 98.6, R = 7.3, lift = (p, z) => p.map((q) => [...q, z]), c = pt([u, v]);
  walls(oct(R)).forEach((f, i) => { F.grid(f, 0, f.l, ROOF, E, [f.l / 2 - 1.2, f.l / 2 + 1.2], [[92.2, 93.9], [95.2, 96.7]], { wall: upper, panes, w: .95, id: 80 + i, rail, sill: smooth }); for (let x = .3; x < f.l - .3; x += .8) F.block(f, x, E - .9, x + .4, E - .3, 0, .4, smooth, { top: false, back: false }); });
  F.prism(oct(R + .55), E - .3, E, smooth, smooth, true); rise(F, lift(oct(R + .6), E), lift(oct(.25), tip), copper); F.s.rod([...c, tip - .4], [...c, tip + 1.6], .22, plain, 8); F.s.rod([...c, tip + 1.6], [...c, tip + 5], .07, plain, 6);
  const f = side < 0 ? wall([u - R * .92, 60], [u - R * .92, 0]) : wall([u + R * .92, 0], [u + R * .92, 60]), m = side < 0 ? 60 - v : v; F.grid(f, m - 2, m + 2, E, 102.4, [m - .7, m + .7], [[99.4, 101.4]], { wall: upper, panes: [shade, shade], w: .9, d: .1 }); F.tri(f(m - 2, 102.4, .1), f(m + 2, 102.4, .1), f(m, 106, .1), upper); const [x, y] = f(m, 0, 0); F.s.rod([x, y, 105.6], [x, y, 107.6], .08, smooth, 5);
  for (const k of [-1, 1]) { const e = m + k * 2, q = [f(e, E, .1), f(e, E, -4), f(e, 102.4, -4), f(e, 102.4, .1)], r = [f(e, 102.4, .1), f(e, 102.4, -4), f(m, 106, -4), f(m, 106, .1)]; k > 0 ? F.quad(...q, upper).quad(...r, plain) : F.quad(...q.reverse(), upper).quad(...r.reverse(), plain); }
  const s = side, p = [[u + s * 5.8, v - 5.2], [u + s * 9.6, v - 4], [u + s * 9.6, v + 4], [u + s * 5.8, v + 5.2]], bay = plan(s > 0 ? p : [...p].reverse()); for (const g of walls(bay)) F.grid(g, 0, g.l, ROOF, 90.8, even(g.l, 1.7), [[87.5, 89.8]], { wall: upper, panes, w: 1.1, id: 90, sill: smooth }); F.prism(bay, 90.8, 91.1, plain, plain); F.cornice(bay, [[0, 90.7], [.35, 90.8], [.35, 91.2], [0, 91.5]], plain); F.flat(bay.map((q) => [...q, 91.5]), plain);
}

// between the wings to Georgia Street: seven tall round-headed windows, the entrance under a bronze roof in the middle; and the back
function lobby(F) {
  const f = wall([20.4, -.5], [58.7, -.5]), n = 7, e = f.l / n, T = 47.9, D = 34.9, a = 2 * e, b = 5 * e;
  for (let i = 0; i < n; i++) { const m = (i + .5) * e, door = i > 1 && i < 5, lo = door ? D + .6 : 31.4; F.arch(f, i * e, door ? D : 27.5, (i + 1) * e, T, [m - 1.6, lo, m + 1.6, 40.6], .6, { wall: ashlar, side: smooth, pane: bright[0], n: 10 }).bars(f, [m - 1.6, lo, m + 1.6, 42.1], 4, door ? 3 : 4, -.58, .1, bronze); F.block(f, m - .35, 42.2, m + .35, 43.2, 0, .25, smooth, { back: false }); if (!door) F.block(f, i * e, 27.5, (i + 1) * e, 30.4, 0, .1, granite, { back: false }).block(f, m - 1.9, 31.1, m + 1.9, 31.4, 0, .22, smooth, { back: false }); }
  F.block(f, 0, 44.6, f.l, 45, 0, .25, smooth, { back: false }); cornice(F, f, 0, f.l, T - .2, .4);
  groundFloor(F, F.s, f, a, b, D, [{ u: [a + 1.1, b - 1.1], n: 3, kind: 'lobby', door: [0, 1, 2], head: 33.6, deep: 5 }], { wall: ashlar, side: smooth, bar: bronze, id: 7, pier: 2 }); marquee(F, f, a + .3, b - .3, 34, 3.4);
  F.flat(plan(LOBBY).map((p) => [...p, 47]), tar).parapet(plan(LOBBY), 47, T, smooth, stone, { skip: [1, 2, 3] });
  const r = plan(REAR); REAR.forEach((p, i) => { if (i < 5 && i !== 0) return; const g = frame(r[i], r[(i + 1) % r.length]); foot(F, g, 95 + i, 48.4); cornice(F, g, 0, g.l, 48.1); }); F.flat(r.map((p) => [...p, 47.6]), tar).parapet(r, 47.6, 48.4, smooth, stone, { skip: [0, 1, 2, 3, 4] });
}
