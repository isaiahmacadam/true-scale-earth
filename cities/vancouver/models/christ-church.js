// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Christ Church Cathedral, Burrard and West Georgia Street (1889 to 1895, architect C. O. Wickenden): a low Gothic Revival church of brown
// sandstone on a lower storey of grey granite, with a steep roof, and a bell spire of coloured glass beside it (2016). One of the churches in churches.js.
// Measured in the 2016 federal laser scan: every ridge, eave and flat roof, the bell spire (52.6 m above sea level), the raised terrace; outline from OpenStreetMap.
// Source for the materials: Canadian Register of Historic Places. From openly licensed photos (Wikimedia Commons, 2009 to 2024, listed in docs/CHURCHES.md):
// the Burrard Street side with its transept, porch, dormers, windows and steps, the grey metal roof, the grid of the spire.
// Estimated: the gable to Georgia Street, hidden by trees on every photo, the sides away from the streets, and the glass of the spire,
// whose swirls are our own pattern and not the artist's.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { HOOD, buttress, cross, fill, flat, light, mould, ogive, orders, plan, rib, rod, wall } from '../../../src/world/gothic.js';

// u towards the harbour, away from Georgia Street; v towards Burrard Street
const { pt, wall: side, rect } = plan(48, -12), Q = Math.PI / 4;
const sand = { c: '#81776a', r: .95, finish: FINISH.rough }, granite = { c: '#8f8f8b', r: .95, finish: FINISH.rough }, smooth = { c: '#978b7b', r: .9 }, pale = { c: '#a7a59f', r: .9 }, metal = { c: '#8d9396', r: .5, m: .2, finish: FINISH.ribs, run: Q }, metalAcross = { ...metal, run: 3 * Q }, timber = { c: '#3a3531', r: .7 }, plaster = { c: '#7c6a54', r: .95 }, tar = { c: '#77756e', r: 1 };
const wood = { c: '#74382a', r: .6 }, dark = { c: '#17181a', r: .95 }, iron = { c: '#232425', r: .6 }, steel = { c: '#b4b8ba', r: .3, m: .5 }, white = { c: '#eceae2', r: .6, glow: .25 }, mull = { c: '#3f3831', r: .8 }, green = { c: '#35502a', r: 1, finish: FINISH.meadow }, paving = { c: '#8b8984', r: .95, finish: FINISH.slabs }, step = { c: '#96938c', r: .95 };
const glass = ['#5f6166', '#696355', '#5a6266', '#6a5f57'].map((c) => ({ c, r: .2, m: .1, glow: .12 })), rooms = { c: '#33393d', r: .1, m: .2, glow: .3 };

const TOP = 44.9, MID = -.3, S = 1.155, roofAt = (v) => TOP - Math.abs(v - MID) * S, W = -24.7, E = 24.3, TERRACE = 30.6;
const small = (F, f, m, n, sill, spring, { w = .27, gap = .95, id = 0, st = smooth } = {}) => Array.from({ length: n }, (_, i) => light(F, f, ogive(m + (i - (n - 1) / 2) * gap, w, sill, spring, w * 1.9, 4), { splay: st, pane: glass[(i + id) % 4], sill: st }, { t: .12, deep: .32 }));
const window_ = (F, f, o, lights, more) => light(F, f, o, { splay: pale, pane: rooms, bars: mull, sill: pale }, { t: .1, deep: .35, lights, ...more });
// boards along both slopes of a gable
const boards = (F, f, a, z, m, top, b, w = .42, st = timber) => rib(F, f, [[a, z], [m, top], [b, z]], w, -.1, .16, st);

// The side to Burrard Street
function burrard(F) {
  // towards the harbour: offices in the granite storey, groups of small lancets in the sandstone above
  { const f = side([17, 11], [1.8, 11]), L = f.l, z = 30.3, top = [7.6, 4.4].map((u) => small(F, f, u, 3, 31.6, 33.2, { id: 1 })).flat().concat(small(F, f, 11.4, 3, 31.6, 33.2), small(F, f, 14, 2, 31.6, 33.2), small(F, f, 1.4, 2, 31.6, 33.2)), door = ogive(2.2, .8, 26.4, 28, .95, 6), low = [[5.6, 1.3], [9, 1.3], [12.6, 1.3]].map(([m, w]) => window_(F, f, flat(m, w, 27.4, 29.5), 4));
    wall(F, f, 0, L, 25, z, [[door, .35], ...low], granite); wall(F, f, 0, L, z, 34.75, top, sand); mould(F, f, door, orders(.35, .5, 2), pale); fill(F, f, door, -.5, wood); if (!F.far) F.block(f, 0, z - .12, L, z + .12, 0, .12, pale);
    buttress(F, f, .4, 25, [[30.2, .7, .6], [33, .6, .35]], granite, pale); if (!F.far) for (const u of [3.3, 10.2]) rod(F, f(u, 26, .1), f(u, 34.5, .1), .05, timber); eave(F, f, 0, L, 34.75);
    // a gable at the edge of the roof with three little lancets
    const m = 11.5 - 0, g = [[m - 1.7, 34.7], [m, 37.5], [m + 1.7, 34.7]], q = (u, z, d) => f(u, z, d); wall(F, f, m - 1.7, m + 1.7, 34.7, g, small(F, f, m, 3, 35, 35.75, { w: .2, gap: .62 }), plaster, .02); boards(F, f, m - 1.95, 34.45, m, 37.65, m + 1.95, .3); F.quad(q(m - 1.95, 34.5, .15), q(m, 37.7, .15), q(m, 37.7, -3.4), q(m - 1.95, 34.5, -.3), metalAcross).quad(q(m, 37.7, .15), q(m + 1.95, 34.5, .15), q(m + 1.95, 34.5, -.3), q(m, 37.7, -3.4), metalAcross); }
  // the transept: one wide window under a flat pointed arch, slats in the point of the gable
  { const f = side([1.8, 12.6], [-9.8, 12.6]), L = f.l, m = L / 2, z = 30.4, win = ogive(m, 1.9, 32.5, 35, 2, 8), door = ogive(m - .1, .85, 27.2, 28.7, 1, 6), low = [window_(F, f, flat(2.9, 1, 27.9, 29.7), 3), window_(F, f, flat(L - 2.9, 1.05, 28.3, 29.8), 4)];
    wall(F, f, 0, L, 25, z, [[door, .4], ...low], granite); mould(F, f, door, orders(.4, .7, 2), pale); fill(F, f, door, -.7, iron); wall(F, f, 0, L, z, [[0, 34.9], [m - 3.2, 38.4], [m + 3.2, 38.4], [L, 34.9]], [[win, .3]], sand); light(F, f, win, { splay: smooth, pane: glass[0], bars: mull, hood: smooth, sill: pale, lead: iron }, { t: .3, deep: .45, lights: 5, bar: .12 });
    const p = (u, z, d = .02) => f(u, z, d); F.tri(p(m - 3.2, 38.4), p(m + 3.2, 38.4), p(m, 41.7), timber); F.bar(f, m - 3.1, 38.25, m + 3.1, 38.55, 0, .14, timber); if (!F.far) { F.block(f, 0, z - .12, L, z + .12, 0, .12, pale); F.fine(() => { for (let k = 0; k < 8; k++) { const y = 38.75 + k * .3, w = (41.4 - y) * .92; F.quad(f(m - w, y, .1), f(m + w, y, .1), f(m + w, y + .2, .03), f(m - w, y + .2, .03), mull); } }); F.bar(f, m - 1.2, 38.5, m - 1.05, 40.2, .02, .14, timber).bar(f, m + 1.05, 38.5, m + 1.2, 40.2, .02, .14, timber); }
    boards(F, f, -.55, 34.45, m, 41.8, L + .55, .5); for (const u of [.45, L - .45]) buttress(F, f, u, 25, [[29.9, .95, .9], [33.6, .8, .5]], sand, smooth); for (const [u, a, b] of [[1.8, 12.6, 11], [-9.8, 8, 12.6]]) wall(F, side([u, a], [u, b]).l ? (u > 0 ? side([1.8, 11], [1.8, 12.6]) : side([-9.8, 12.6], [-9.8, 8])) : f, 0, Math.abs(a - b), 25, 34.9, u < 0 ? small(F, side([-9.8, 12.6], [-9.8, 8]), 2.3, 1, 31.8, 33.4, { w: .35 }) : [], sand); }
  // the nave towards Georgia Street, above the terrace
  { const f = side([-9.8, 8], [-17.9, 8]), L = f.l; wall(F, f, 0, L, 28, 35, [...small(F, f, 2.6, 3, 31.7, 33.5, { w: .3 }), ...small(F, f, 6, 3, 31.7, 33.5, { w: .3, id: 2 })], sand); buttress(F, f, 4.3, 28, [[33.2, .6, .4]], sand, smooth); eave(F, f, 0, L, 35.1); const g = side([-23.3, 8], [W, 8]); wall(F, g, 0, g.l, 28, 35, [], sand); eave(F, g, 0, g.l, 35.1); }
  porch(F);
  // two little triangles of slats in the roof
  for (const u of [-12.3, -16.2]) { const v = 5.55, z = roofAt(v), f = side([u + 1.2, v], [u - 1.2, v]), back = (h) => -(h / S); F.tri(f(.15, z, 0), f(2.25, z, 0), f(1.2, z + 1.55, 0), dark); if (!F.far) F.fine(() => { for (let k = 0; k < 4; k++) { const y = z + .15 + k * .3, w = (1 - (y - z) / 1.55) * 1.0; F.quad(f(1.2 - w, y, .06), f(1.2 + w, y, .06), f(1.2 + w, y + .16, .01), f(1.2 - w, y + .16, .01), mull); } }); rib(F, f, [[0, z], [1.2, z + 1.7], [2.4, z]], .16, -.05, .1, timber); F.quad(f(-.05, z, .12), f(1.2, z + 1.78, .12), f(1.2, z + 1.78, back(1.78)), f(-.05, z, 0), metalAcross).quad(f(1.2, z + 1.78, .12), f(2.45, z, .12), f(2.45, z, 0), f(1.2, z + 1.78, back(1.78)), metalAcross); }
}
const eave = (F, f, a, b, z) => { F.block(f, a, z - .3, b, z, 0, F.far ? .1 : .3, timber, { ends: false }); };

// The porch at the head of the steps: a wide door under a gable of dark timber with a white cross
function porch(F) {
  const f = side([-17.9, 9.6], [-23.3, 9.6]), L = f.l, m = L / 2, z = 34.2, door = ogive(m, 1.05, TERRACE, 32.7, 1.15, 6); wall(F, f, 0, L, 28, z, [[door, .35]], sand); mould(F, f, door, orders(.35, .6, 2), smooth); fill(F, f, door, -.6, wood); wall(F, f, 0, L, z, [[0, 34.9], [m, 38.1], [L, 34.9]], [], plaster, -.12);
  for (const [a, b] of [[[-17.9, 8], [-17.9, 9.6]], [[-23.3, 9.6], [-23.3, 8]]]) wall(F, side(a, b), 0, 1.6, 28, 35, [], sand); const q = (u, z, v) => pt(u, z === null ? 0 : v, z), P = (u, v, z) => pt(u, v, z), M = -20.6; void q;
  F.quad(P(M, 10.05, 38.45), P(M, 4.5, 38.45), P(-17.25, 7.2, 34.55), P(-17.25, 10.05, 34.55), metalAcross).quad(P(M, 4.5, 38.45), P(M, 10.05, 38.45), P(-23.95, 10.05, 34.55), P(-23.95, 7.2, 34.55), metalAcross); boards(F, (u, z, d) => f(u, z, d + .3), -.62, 34.4, m, 38.32, L + .62, .46);
  F.bar(f, 0, z - .12, L, z + .16, -.12, .1, timber); F.bar(f, m - .11, 34.9, m + .11, 37.5, -.12, .12, white); F.bar(f, m - .75, 36.45, m + .75, 36.67, -.12, .125, white); if (F.far) return;
  for (const u of [.75, 1.45, L - 1.45, L - .75]) F.bar(f, u - .07, z, u + .07, 34.9 + 3.2 * Math.min(u, L - u) / m, -.12, .03, timber); F.fine(() => { F.rect(f, m - .015, TERRACE, m + .015, 33.7, -.58, dark); for (const s of [-1, 1]) { for (const y of [31.2, 32.5]) F.rect(f, m + Math.min(s * .1, s * .95), y, m + Math.max(s * .1, s * .95), y + .09, -.57, iron); F.bar(f, m + s * .14 - .02, 31.6, m + s * .14 + .02, 32, -.6, -.52, iron); } F.block(f, m - .16, 33.55, m + .16, 34, 0, .3, iron); });
  for (const u of [.35, L - .35]) buttress(F, f, u, 28, [[31.4, .75, .6], [33.4, .6, .35]], sand, smooth); for (const u of [m - 1.6, m + 1.6]) F.fine(() => { F.block(f, u - .13, 32.6, u + .13, 33.1, 0, .2, { c: '#cbb990', r: .4, glow: .9 }); });
}

// The gable to Georgia Street, and everything that faces away from the streets
function others(F) {
  { const f = side([W, 8], [W, -9]), L = f.l, m = 8 - MID, top = [[0, 35.4], [m, TOP + .5], [L, 35.4]], list = [[-1.9, 38.6], [0, 40], [1.9, 38.6]].map(([d, h]) => light(F, f, ogive(m + d, .62, 33.2, h - 1.3, 1.3, 6), { splay: smooth, pane: glass[1], hood: smooth, sill: smooth, lead: iron }, { t: .22, deep: .45 })); wall(F, f, 0, L, 28, top, [...list, ...small(F, f, 2.6, 1, 32.4, 34.4, { w: .35 }), ...small(F, f, L - 2.6, 1, 32.4, 34.4, { w: .35 })], sand); boards(F, f, -.6, 35.1, m, TOP + .1, L + .6, .4); for (const u of [.45, m - 3.6, m + 3.6, L - .45]) buttress(F, f, u, 28, [[32.6, .8, .8], [35.2, .7, .45]], sand, smooth); }
  { const f = side([W, -9], [-9.8, -9]), L = f.l; wall(F, f, 0, L, 28, 35.2, [2.2, 5.6, 9, 12.4].flatMap((u, i) => small(F, f, u, 3, 31.8, 33.6, { w: .3, id: i })), sand); for (const u of [.5, 3.9, 7.3, 10.7]) buttress(F, f, u, 28, [[33.2, .6, .5]], sand, smooth); eave(F, f, 0, L, 35.2); }
  { const f = side([-9.8, -13], [1.8, -13]), L = f.l, m = L / 2, win = ogive(m, 1.9, 32.5, 35, 2, 8); wall(F, f, 0, L, 25, [[0, 34.9], [m, 41.6], [L, 34.9]], [[win, .3]], sand); light(F, f, win, { splay: smooth, pane: glass[2], bars: mull, sill: pale }, { t: .3, deep: .45, lights: 5 }); boards(F, f, -.55, 34.45, m, 41.8, L + .55, .5); wall(F, side([-9.8, -9], [-9.8, -13]), 0, 4, 25, 34.9, [], sand); wall(F, side([1.8, -13], [1.8, -9]), 0, 4, 25, 36, [], sand); }
  { const f = side([1.8, -12.6], [17, -12.6]), L = f.l; wall(F, f, 0, L, 24.5, 37.4, [2, 5.7, 9.4, 13.1].map((u) => window_(F, f, flat(u, 1.1, 27.2, 29.6), 3)).concat([2, 5.7, 9.4, 13.1].map((u) => window_(F, f, flat(u, 1.1, 31.6, 34), 3))), granite); wall(F, side([17, -12.6], [17, -5.6]), 0, 7, 33, 37.6, [], granite); F.block(f, 0, 37.2, L, 37.5, 0, .2, timber); }
  // the end towards the harbour: tall granite gable, flat-roofed parts beside and before it
  { const f = side([E, -5.6], [E, 5]), L = f.l, m = MID + 5.6; wall(F, f, 0, L, 24.5, [[0, 38.7], [m, TOP + .4], [L, 38.7]], [-1, 0, 1].map((k) => light(F, f, ogive(m + k * 1.7, .5, 34, 37 + (k ? 0 : .9), 1.05, 5), { splay: pale, pane: glass[3], sill: pale }, { t: .2, deep: .4 })), granite); boards(F, f, -.4, 38.3, m, TOP + .1, L + .4, .36);
    const n = side([E, 5], [17, 5]); wall(F, n, 0, n.l, 24.5, 38.7, small(F, n, 3.6, 2, 35.6, 37, { w: .3, gap: 2.4, st: pale }), granite); eave(F, n, 0, n.l, 38.7); wall(F, side([17, -5.6], [E, -5.6]), 0, E - 17, 24.5, 38.7, [], granite); wall(F, side([17, 5], [17, 11]), 0, 6, 24.5, [[0, 38.5], [3.1, 37.8], [6, 34.7]], [], granite);
    for (const [r, h] of [[[17, 5, 23.6, 8.8], 34.5], [[17, -12.6, 22.4, -5.6], 34.5]]) { const p = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; for (let i = 0; i < 4; i++) { const w = side(p[i], p[(i + 1) % 4]), n = Math.max(1, Math.round(w.l / 2.6)); if (i === 3 || (i === 0 && r[1] > 0) || (i === 2 && r[1] < 0)) continue; wall(F, w, 0, w.l, 24.5, h, Array.from({ length: n }, (_, k) => (k + .5) * w.l / n).flatMap((u, k) => [...small(F, w, u, 1, 31, 32.4, { w: .36, st: pale, id: k }), window_(F, w, flat(u, .55, 27.2, 29), 2)]), granite); F.block(w, -.1, h - .3, w.l + .1, h, -.3, .1, pale, { ends: false }); } F.flat(p.map((q) => pt(...q, h - .12)), tar); }
    const b = [[E, -5.4], [28, -5.4], [28, 4.8], [E, 4.8]]; for (let i = 0; i < 3; i++) { const w = side(b[i], b[i + 1]), n = Math.max(1, Math.round(w.l / 2.5)); wall(F, w, 0, w.l, 24.3, 31.6, Array.from({ length: n }, (_, k) => window_(F, w, flat((k + .5) * w.l / n, .6, 26.8, 29), 2)), granite); F.block(w, -.1, 31.3, w.l + .1, 31.6, -.3, .1, pale, { ends: false }); } F.flat(b.map((q) => pt(...q, 31.45)), tar); }
}

function roofs(F) {
  const strip = (u0, u1, line, st = metal) => { for (let i = 0; i < line.length - 1; i++) { const [[v0, z0], [v1, z1]] = [line[i], line[i + 1]], p = [pt(u0, v0, z0), pt(u1, v0, z0), pt(u1, v1, z1), pt(u0, v1, z1)]; F.quad(...(v1 > v0 ? p : p.reverse()), st); } };
  strip(W - .55, -4, [[MID, TOP], [8.55, roofAt(8.55)]]); strip(W - .55, -4, [[MID, TOP], [-9.6, 35.15]]); strip(-4, 17.4, [[MID, TOP], [5.3, 38.45], [8.1, 37.85], [11.55, 34.6]]); strip(-4, 17.4, [[MID, TOP], [-5.9, 38.5], [-13, 37.35]]); strip(17.4, E + .4, [[MID, TOP], [5.35, 38.4]]); strip(17.4, E + .4, [[MID, TOP], [-5.95, 38.35]]);
  for (const [a, b] of [[-4, -10.45], [-4, 2.45]]) { const p = [pt(a, -13.45, 41.75), pt(a, 13.05, 41.75), pt(b, 13.05, 34.4), pt(b, -13.45, 34.4)]; F.quad(...(b < a ? p : p.reverse()), metalAcross); }
  rod(F, pt(W - .5, MID, TOP + .03), pt(E + .4, MID, TOP + .03), .09, metal); rod(F, pt(-4, -13.4, 41.78), pt(-4, 13, 41.78), .09, metal); cross(F, side([-4, 0], [-4, 1]), MID, TOP, 1.3, timber, { t: .04 });
}

// The bell spire: a square shaft of concrete, above it a steel grid with coloured glass around the bells, and thin rods that reach higher
const SPIRE = [17, -16.6, 20.2, -13.4], hues = ['#16305e', '#1d4f8c', '#2b7f9a', '#2f6f4c', '#8f2f2a', '#c79a2e', '#d8b752', '#b98a2a'].map((c) => ({ c, r: .18, m: .05, glow: .42 }));
function spire(F) {
  const [a, b, c, d] = SPIRE, p = [[a, b], [c, b], [c, d], [a, d]], BASE = 38.9, TIP = 52.6, concrete = { c: '#a9a59b', r: .9, finish: FINISH.panels };
  for (let i = 0; i < 4; i++) {
    const f = side(p[i], p[(i + 1) % 4]), L = f.l, n = F.far ? 2 : 6, m = F.far ? 5 : 16, w = L / n, h = (TIP - BASE) / m; F.rect(f, 0, 24.5, L, BASE, 0, concrete);
    for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const u = (k + .5) / n, y = (j + .5) / m, r = Math.sin(u * 4.4 + y * 11 + i * 1.9) + .8 * Math.sin(y * 17 - u * 5 + i) + (u - .45) * 1.6 * (i % 2 ? -1 : 1) + rnd(i, k, j) * .22 + (i % 2 ? .35 : -.45), q = r < -.9 ? 0 : r < -.3 ? 1 : r < .0 ? 2 : r < .12 ? 3 : r < .16 ? 4 : r < .8 ? 5 : r < 1.4 ? 6 : 7; F.rect(f, k * w, BASE + j * h, k * w + w, BASE + j * h + h, 0, hues[q]); }
    if (F.far) continue; for (let k = 0; k <= 6; k += 2) F.bar(f, k * L / 6 - .05, BASE - .4, k * L / 6 + .05, TIP + (k % 6 ? .9 : 1.5), 0, .1, iron); F.fine(() => { for (const k of [1, 3, 5]) F.bar(f, k * L / 6 - .02, BASE, k * L / 6 + .02, TIP + .5, 0, .06, iron); for (const k of [1, 2]) F.rect(f, k * L / 3 - .02, 26, k * L / 3 + .02, BASE - .4, .004, pale); }); for (let j = 0; j <= m; j += 2) F.bar(f, 0, BASE + j * h - .04, L, BASE + j * h + .04, 0, .08, iron);
  }
  F.flat(p.map((q) => pt(...q, TIP - .3)), dark);
}

// The terrace at the corner: broad steps in two flights, planters with granite walls, railings, three flagpoles
const T0 = -25.6, T1 = -18.6, T2 = -10.2, EDGE = 13.2, LAND = 15.6, FOOT = 17.6, HALF = 29.85;
function corner(s, draw) {
  const q = (l, z) => l.map((p) => pt(...p, z)), lay = draw ? paving : null; s.ground(q([[T0, 7.8], [T2, 7.8], [T2, EDGE], [T0, EDGE]], TERRACE), lay).ground(q([[T0, 14.4], [T1, 14.4], [T1, LAND], [T0, LAND]], HALF), lay);
  if (draw) { s.steps(pt(T0, LAND + 2, null), pt(T1, LAND + 2, null), pt(T0, LAND, HALF), pt(T1, LAND, HALF), step).steps(pt(T0, 14.4, HALF), pt(T1, 14.4, HALF), pt(T0, EDGE, TERRACE), pt(T1, EDGE, TERRACE), step).steps(pt(T0 - 2.6, 7.8, null), pt(T0 - 2.6, LAND, null), pt(T0, 7.8, TERRACE), pt(T0, LAND, TERRACE), step); return; }
  s.ground([pt(T0, LAND + 2, null), pt(T1, LAND + 2, null), pt(T1, LAND, HALF), pt(T0, LAND, HALF)], null).ground([pt(T0, 14.4, HALF), pt(T1, 14.4, HALF), pt(T1, EDGE, TERRACE), pt(T0, EDGE, TERRACE)], null).ground([pt(T0 - 2.6, 7.8, null), pt(T0 - 2.6, LAND, null), pt(T0, LAND, TERRACE), pt(T0, 7.8, TERRACE)], null);
}
function garden(F) {
  const box = ([a, b, c, d], z, st, top) => { const p = [[a, b], [c, b], [c, d], [a, d]]; p.forEach((q, i) => F.rect(side(q, p[(i + 1) % 4]), 0, 27, side(q, p[(i + 1) % 4]).l, z, 0, st)); F.flat(p.map((q) => pt(...q, z)), top); };
  box([T1 + .02, EDGE, T2, FOOT], 30.75, granite, pale); box([T1 + .5, EDGE + .4, T2 - .4, FOOT - .4], 31.35, green, green); if (F.far) return;
  const rail = (l) => { for (let i = 0; i < l.length - 1; i++) rod(F, l[i], l[i + 1], .035, steel, 6); }; for (const u of [T0 + .5, -22.3, T1 - .4]) { rail([pt(u, LAND + 2, 29.1), pt(u, LAND + 2, 29.95), pt(u, LAND, HALF + .95), pt(u, 14.4, HALF + .95), pt(u, EDGE, TERRACE + .95), pt(u, EDGE - .5, TERRACE + .95), pt(u, EDGE - .5, TERRACE)]); rail([pt(u, LAND, HALF), pt(u, LAND, HALF + .95)]); }
  for (const [i, u] of [-12.4, -14.4, -16.4].entries()) { rod(F, pt(u, 14.6, 30.7), pt(u, 14.6, 37.4), .06, iron, 6); const f = side([u - .05, 14.6], [u - .9, 14.6]); F.fine(() => F.block(f, 0, 34, .8, 36.9, -.01, .01, i === 1 ? { c: '#3f7a55', r: .8 } : { c: '#dcdad0', r: .8 }, { back: true })); }
  // the glass case for notices under a little metal roof
  { const p = rect(-26.9, 16.3, -25.9, 17.3), z = 29; F.prism(p, z, z + 2.1, timber); const t = pt(-26.4, 16.8, z + 3.5), e = rect(-27.15, 16.05, -25.65, 17.55); for (let i = 0; i < 4; i++) F.tri([...e[i], z + 2.05], [...e[(i + 1) % 4], z + 2.05], t, timber); const f = side([-25.9, 17.3], [-26.9, 17.3]); F.fine(() => F.rect(f, .14, z + .7, .86, z + 1.95, .02, { c: '#d9d7cf', r: .5, glow: .09 })); }
}

const all = (F) => { burrard(F); others(F); roofs(F); spire(F); garden(F); F.done(); };
export const part = {
  at: pt(0, 0, 36), r: 32,
  far(s) { const F = new Front(s); F.far = true; all(F); }, near(s) { all(new Front(s, 'main')); corner(s, true); }, fine(s) { all(new Front(s, 'fine')); },
};
export function base(s) {
  corner(s, false); s.solid(rect(W, -9, 17, 8), 38).solid(rect(-9.8, -13, 1.8, 12.6), 38).solid(rect(1.8, -12.6, 17, 11), 36).solid(rect(17, -12.6, 23.6, 8.8), 34.5).solid(rect(23.6, -5.4, 28, 4.8), 31.5).solid(rect(-23.3, 8, -17.9, 9.6), 36).solid(rect(...SPIRE), 52).solid(rect(T1, EDGE, T2, FOOT), 31);
  s.lamp(...pt(-20.6, 10.6), 33.6, 3, { reach: 8, power: .7 }).lamp(...pt(-4, 14), 30, 3, { reach: 7, power: .45, glow: false }).lamp(...pt(14.8, 12.3), 29.4, 3, { reach: 7, power: .4, glow: false });
}
