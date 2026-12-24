// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The floating homes at the east end of Granville Island. Where each one lies, its length, width and direction are from OpenStreetMap,
// its height from the federal laser scan of 2016. The mix of clapboard and shingle in many colours, the porches, balconies, round
// window and tubs of flowers follow photos on Wikimedia Commons (2012 to 2019); which home has which colour and roof is a guess.
// 3D made with: Claude Opus 5.6
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { st, PANES, STEEL, DARK, WOOD } from '../../../src/world/sheds.js';
import { FINISH, Site } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: -738, y: -1597, radius: 62 };
// x, y, length, width, direction, top of the roof, roof (0 gable, 1 hipped, 2 round, 3 flat with a terrace), walls, trim, roof colour, door
export const HOMES = [
  [-728.5, -1588.8, 9.4, 7.4, -.87, 6.7, 0, '#a9c2a6', '#f0eee6', '#5d5f5e', '#b9402e'], [-723.8, -1598.2, 11.2, 7, .73, 7.4, 0, '#b4525c', '#f0eee6', '#4c5054', '#2f5d86'], [-708.5, -1617, 11, 5.2, .69, 8.3, 2, '#55616b', '#e9e2cf', '#a63f33', '#d9a62e'], [-715.2, -1608, 11.5, 6.9, .67, 7.6, 0, '#7d5c41', '#e9e2cf', '#54504a', '#3b6b52'],
  [-729.1, -1614.5, 13.8, 6.7, -.88, 6.8, 1, '#dcb94f', '#f0eee6', '#5b5f62', '#2f5d86'], [-699.4, -1646.4, 9.8, 8.5, -.87, 4.6, 3, '#8fa7b5', '#f0eee6', '#6f716e', '#b9402e'], [-736.7, -1606.6, 9.2, 5.6, .66, 5, 0, '#d8d4c6', '#2f3f4a', '#6b4a3c', '#b9402e'], [-767.8, -1565.3, 8.2, 6.9, .69, 6.2, 0, '#5f7f93', '#f0eee6', '#585c5c', '#d9a62e'],
  [-759.3, -1577, 13.1, 8.4, -.87, 6.2, 3, '#93503d', '#e9e2cf', '#6f716e', '#3b6b52'], [-750.3, -1587.4, 9.3, 7.6, -.86, 6.5, 1, '#c9ccc2', '#3b5a68', '#3f5a52', '#b9402e'], [-741.9, -1598.5, 10.6, 6.7, 2.28, 7, 0, '#6d8a78', '#f0eee6', '#55585a', '#d9a62e'], [-740.9, -1577.3, 10.2, 7, .66, 7.2, 0, '#d88f8b', '#f0eee6', '#5a5550', '#2f5d86'],
  [-745.4, -1569.3, 7.6, 6.6, .66, 6.1, 1, '#806d57', '#e9e2cf', '#4d5052', '#3b6b52'], [-755.1, -1556, 8.5, 5.9, -.89, 5, 2, '#e2ddcc', '#2f3f4a', '#7a3d33', '#2f5d86'], [-763.2, -1548, 10, 8.1, 2.22, 7.4, 3, '#55748c', '#f0eee6', '#6f716e', '#d9a62e'], [-773.8, -1557.8, 9.7, 6.6, .66, 6.4, 0, '#8a634c', '#f0eee6', '#5e6260', '#b9402e'],
];
const HULL = st('#8d8b84', { r: .95, finish: FINISH.concrete }), PLANK = st('#a2937c', { r: .9, finish: FINISH.slats }), POT = st('#9c5a3c', { r: .9 }), LEAF = st('#4f7a3e', { r: 1 }), BLOOM = [st('#d9486a', { r: .9 }), st('#e8b83a', { r: .9 }), st('#c9c3e6', { r: .9 })];
const DECK = 1.08;

function home(d, F, D, s, [x, y, L, W, a, top, kind, wall, trim, roof, door], id) {
  const c = Math.cos(a), n = Math.sin(a), p = (u, v) => [x + u * c - v * n, y + u * n + v * c], box = (l, w, e = 0) => [p(-l / 2 + e, -w / 2), p(l / 2 + e, -w / 2), p(l / 2 + e, w / 2), p(-l / 2 + e, w / 2)];
  const w = st(wall, { finish: id % 4 === 3 ? FINISH.shingles : FINISH.boards, r: .85 }), t = st(trim, { r: .6 }), r = st(roof, { finish: kind === 2 ? FINISH.ribs : FINISH.shingles, r: .9, run: ((a % Math.PI) + Math.PI) % Math.PI }), O = st(door, { r: .6 });
  F.prism(box(L, W), -.35, DECK, HULL, PLANK); s.solid(box(L - 1.5, W - .7, -.75), top); s.floor(box(L, W), DECK);
  // the house leaves a porch at one end
  const l = L - 1.6, b = W - .7, E = -.8, H = box(l, b, E), rise = kind === 3 ? 0 : kind === 2 ? b * .2 : Math.min(b * .42, (top - DECK) * .4), eaves = top - rise, two = eaves - DECK > 4.2, floors = two ? 2 : 1, fh = (eaves - DECK) / floors;
  const S = [0, 1, 2, 3].map((i) => frame(H[i], H[(i + 1) % 4]));
  S.forEach((f, i) => { const m = Math.max(2, Math.round(f.l / 2.5)), u = f.l / m; for (let k = 0; k < floors; k++) for (let j = 0; j < m; j++) { const z = DECK + k * fh, way = i === 1 && !k && j === (id % m), big = i === 1 || rnd(id, i, j, k) < .4, h = way ? .48 : big ? .82 : .5, q = [(j + .5) * u - h, z + (way ? .04 : big ? .75 : 1.05), (j + .5) * u + h, z + Math.min(fh - .3, 2.15)];
    if (!way && rnd(id, i, j, k, 9) < .22) { F.rect(f, j * u, z, j * u + u, z + fh, 0, w); continue; } F.hole(f, j * u, z, j * u + u, z + fh, q, .09, { wall: w, side: t, pane: way ? O : pick(PANES, .5, id, i, j, k) });
    for (const [a0, b0, a1, b1] of [[q[0] - .1, q[1] - .1, q[2] + .1, q[1]], [q[0] - .1, q[3], q[2] + .1, q[3] + .12], [q[0] - .1, q[1], q[0], q[3]], [q[2], q[1], q[2] + .1, q[3]]]) D.block(f, a0, b0, a1, b1, 0, .045, t); if (!way) { D.bar(f, (q[0] + q[2]) / 2 - .025, q[1], (q[0] + q[2]) / 2 + .025, q[3], -.08, -.03, t); D.bar(f, q[0], (q[1] + q[3]) / 2 - .025, q[2], (q[1] + q[3]) / 2 + .025, -.08, -.03, t); }
    if (!way && !k && i !== 1 && rnd(id, i, j, 4) < .4) { D.block(f, q[0], q[1] - .32, q[2], q[1] - .1, .05, .27, POT); for (let e = q[0] + .12; e < q[2]; e += .22) { const g = f(e, q[1] - .02, .16); d.box(...g.slice(0, 2), g[2] - .1, .16, .16, .18, rnd(id, e * 50) < .5 ? LEAF : BLOOM[id % 3], a); } } }
    for (const e of [0, f.l]) D.block(f, e - (e ? .12 : 0), DECK, e + (e ? 0 : .12), eaves, 0, .04, t); if (two) D.block(f, 0, DECK + fh - .08, f.l, DECK + fh + .08, 0, .05, t); });
  // roof
  const o = .35, R = (u, v, z) => [...p(u + E, v), z], x0 = -l / 2 - o, x1 = l / 2 + o + (kind === 3 ? 0 : 1), y1 = b / 2 + o, drop = rise * o / (b / 2), under = (q, k) => { F.quad(...q, k); D.quad(...[q[1], q[0], q[3], q[2]].map(([e, f, z]) => [e, f, z - .12]), t); };
  if (kind === 0) { for (const e of [-1, 1]) under(e < 0 ? [R(x0, -y1, eaves - drop), R(x1, -y1, eaves - drop), R(x1, 0, top), R(x0, 0, top)] : [R(x1, y1, eaves - drop), R(x0, y1, eaves - drop), R(x0, 0, top), R(x1, 0, top)], r); const g1 = frame(H[1], H[2]), g3 = frame(H[3], H[0]); for (const g of [g1, g3]) { F.tri(g(0, eaves), g(g.l, eaves), g(g.l / 2, top - .02), w); if (rise > 1.5) for (let k = 0; k < 14; k++) { const q = (e, h) => g(g.l / 2 + Math.cos(e / 7 * Math.PI) * h, eaves + rise * .36 + Math.sin(e / 7 * Math.PI) * h, h > .42 ? .03 : .05); F.tri(q(k, 0), q(k, .42), q(k + 1, .42), PANES[id % 2]); D.quad(q(k, .42), q(k, .53), q(k + 1, .53), q(k + 1, .42), t); } } }
  if (kind === 1) { const q = Math.min(l / 2 - .3, b * .45); for (const e of [-1, 1]) { under(e < 0 ? [R(x0, -y1, eaves - drop), R(x1, -y1, eaves - drop), R(x1 - q - o, 0, top), R(x0 + q + o, 0, top)] : [R(x1, y1, eaves - drop), R(x0, y1, eaves - drop), R(x0 + q + o, 0, top), R(x1 - q - o, 0, top)], r); const X = e < 0 ? x0 : x1, I = e < 0 ? x0 + q + o : x1 - q - o; F.tri(R(X, y1 * -e, eaves - drop), R(X, y1 * e, eaves - drop), R(I, 0, top), r); D.tri(R(X, y1 * e, eaves - drop - .1), R(X, y1 * -e, eaves - drop - .1), R(I, 0, top - .1), t); } }
  if (kind === 2) for (let k = 0; k < 10; k++) { const q = (e) => { const g = -Math.PI / 2 + e / 10 * Math.PI, v = Math.sin(g) * y1; return [v, eaves - .05 + (rise + .05) * (1 - (v / y1) ** 2)]; }, [v0, z0] = q(k), [v1, z1] = q(k + 1); under([R(x0, v0, z0), R(x1, v0, z0), R(x1, v1, z1), R(x0, v1, z1)], r); for (const g of [[l / 2, 1], [-l / 2, -1]]) { const A = R(g[0], v0, eaves), B = R(g[0], v1, eaves), C = R(g[0], v1, z1), Z = R(g[0], v0, z0); g[1] > 0 ? F.quad(A, B, C, Z, w) : F.quad(B, A, Z, C, w); } }
  if (kind === 3) { F.flat(box(l, b, E).map(([e, f]) => [e, f, eaves]), PLANK); S.forEach((f) => { D.block(f, -.06, eaves - .1, f.l + .06, eaves + .12, -.1, .08, t); for (const z of [.5, .75, 1]) d.rod(f(0, eaves + z, -.05), f(f.l, eaves + z, -.05), .02, STEEL, 5); for (let u = 0; u <= f.l + .01; u += f.l / Math.round(f.l / 1.8)) d.rod(f(u, eaves, -.05), f(u, eaves + 1, -.05), .025, STEEL, 5); }); for (const e of [-1, 1]) d.box(...p(E + e * l * .28, b * .2), eaves + .1, 1.1, .5, .45, POT, a).box(...p(E + e * l * .28, b * .2), eaves + .55, 1, .42, .4, LEAF, a); d.box(...p(E, -b * .15), eaves + .7, 1.4, .8, .05, WOOD, a); for (const e of [-.5, .5]) d.box(...p(E + e, -b * .15), eaves, .08, .6, .7, WOOD, a); }
  else { const q = p(E - l * .25, b * .2), z = top - rise * .4 - .1; d.rod([...q, z - .5], [...q, top + .7], .1, STEEL, 8).rod([...q, top + .7], [...q, top + .85], .17, DARK, 8); }
  // porch: posts, rail with a gap at the steps, a balcony above when there are two floors, a lamp by the door
  const X = L / 2 - .12, Y = W / 2 - .15, rail = (A, B, z) => { for (const h of [.45, .95]) d.rod([...A, z + h], [...B, z + h], .025, t, 5); const k = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / .35)); for (let j = 0; j <= k; j++) { const g = [0, 1].map((e) => A[e] + (B[e] - A[e]) * j / k); d.rod([...g, z], [...g, z + .95], .015, t, 4); } };
  const up = kind === 3 ? eaves - .15 : eaves - .1; for (const e of [-1, 1]) d.rod([...p(X, Y * e), DECK], [...p(X, Y * e), up], .06, t, 6); rail(p(X, -Y), p(X, -.55), DECK); rail(p(X, .55), p(X, Y), DECK); for (const e of [-1, 1]) rail(p(L / 2 - 1.55, Y * e), p(X, Y * e), DECK);
  if (two) { const z = DECK + fh; F.prism([p(L / 2 - 1.6, -Y - .05), p(X + .06, -Y - .05), p(X + .06, Y + .05), p(L / 2 - 1.6, Y + .05)], z - .14, z, t, PLANK, true); rail(p(X, -Y), p(X, Y), z); for (const e of [-1, 1]) rail(p(L / 2 - 1.55, Y * e), p(X, Y * e), z); } else if (kind === 3) F.prism([p(L / 2 - 1.6, -Y - .05), p(X + .06, -Y - .05), p(X + .06, Y + .05), p(L / 2 - 1.6, Y + .05)], eaves - .15, eaves, t, r, true);
  const g = p(L / 2 - 1.45, -W / 2 + 1); d.lamp(...g, DECK + 2.2, 1.1, { reach: 5, power: .5 }); for (const e of [-1, 1]) { const q = p(L / 2 - .45, (W / 2 - .55) * e); d.rod([...q, DECK], [...q, DECK + .4], .2, POT, 8); d.box(...q, DECK + .4, .36, .36, .4, e > 0 ? LEAF : BLOOM[id % 3], a + .4); }
}

export function build(s) {
  const F = new Front(s), none = () => { const n = new Site(s.terrain); return [new Front(n), n]; }; HOMES.forEach((h, i) => { const [D, d] = none(); home(d, F, D, s, h, i); s.lamps.push(...d.lamps); }); F.done();
  visited(s, [at.x, at.y], 230, HOMES.map((h, i) => (d) => { const D = new Front(d), [G, n] = none(); home(d, G, D, n, h, i); D.done(); }));
}
