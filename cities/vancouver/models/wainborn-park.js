// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// George Wainborn Park on False Creek: the fountain on its upper terrace, with a high pool that spills over a wall and a low one fed by
// broken slabs, the concrete lanterns that stand in two rows across the lawn, and the boulders between them.
// Places, sizes and heights: federal laser scan 2016. The raised plaza with its sculptural
// water feature, the lawn below it and the pyramids of concrete and iron with lights beside it: the landscape architects,
// https://www.pwlpartnership.com/projects/george-wainborn-park, read December 2026. Guessed: the broken slabs and how they are cut, the depth of the water, the
// colour of each boulder, one lantern that the trees hide from the scan, which months the jets run. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { waterMaterial } from '../../../src/world/water.js';
import { jets } from '../../../src/world/jets.js';

export const at = { x: -600, y: -1335, radius: 90 };

const concrete = { c: '#a39f95', r: .9, finish: FINISH.concrete }, worn = { c: '#8f8b81', r: .93, finish: FINISH.concrete }, granite = { c: '#8d8f90', r: .93, finish: FINISH.rough }, slabs = ['#8b877d', '#96917f', '#7f7c74'].map((c) => ({ c, r: .8, finish: FINISH.rough }));
const steel = { c: '#23262a', r: .45, m: .5 }, falling = { c: '#aebab9', r: .22, finish: FINISH.rough }, bed = { c: '#3d413b', r: .7 }, glow = { c: '#d9d2bd', r: .5, glow: 1.3 };
const { hypot } = Math, chance = (i, k = 0) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const lift = ([x, y], z) => [x, y, z], mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// heights in the scan: the walk 9.6, the water behind the weir 10.9, the channel below it 9.45
const HIGH = 10.92, RIM = 11.15, LOW = 9.66, CURB = 9.82, DITCH = 9.5;
const RING = [[-567.9, -1294.8], [-569.6, -1294.2], [-571.3, -1293.9], [-573.3, -1293.9], [-575.3, -1294.2], [-576.8, -1294.7], [-578.3, -1295.3], [-579.8, -1296.2], [-581.2, -1297.2], [-582.3, -1298.2], [-583.3, -1299.4], [-584.2, -1300.8], [-584.8, -1302.4], [-585.2, -1304.8], [-585.3, -1306.5], [-585.2, -1308.3], [-584.8, -1310.4], [-584.2, -1312.2], [-583.6, -1313.4], [-582.7, -1314.7], [-581.7, -1315.6]];
const WEIR = [[-580.9, -1314.6], [-579.9, -1313], [-579, -1311.1], [-578.1, -1309.4], [-577.1, -1307.3], [-576.2, -1305.4], [-575.4, -1303.6], [-574.4, -1301.6], [-573.4, -1300.2], [-572.2, -1299], [-570.9, -1298], [-569.3, -1297.3], [-567.8, -1297]];
const OUTER = [[-579.2, -1314.5], [-578.2, -1312.4], [-577.3, -1310.5], [-576.2, -1308.3], [-572, -1307.5], [-571.3, -1302.4], [-570.6, -1300.8], [-569.6, -1299.8], [-568.6, -1299.3]];      // of the channel
const POOL = [[-572.9, -1317.6], [-570.5, -1312.4], [-567.8, -1308], [-565.2, -1304.7], [-563.5, -1306.2], [-563.4, -1309], [-563.5, -1312], [-564.3, -1314.8], [-566.4, -1317], [-569.4, -1318.4], [-572.2, -1318.5]];
const EDGE = [[-572.9, -1317.6], [-570.5, -1312.4], [-567.8, -1308], [-565.2, -1304.7], [-563.2, -1300.6], [-561.7, -1299.9], [-560.6, -1302], [-560.4, -1306], [-560.7, -1310], [-561.3, -1313.2], [-562.8, -1316], [-565.4, -1318.3], [-569, -1319.4], [-572.6, -1319.2]];      // of the low pool and its slabs

let still;
const water = (poly, z) => { const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, z, 0); return new THREE.Mesh(g, still ||= waterMaterial('lake')); };

// A pier of concrete with a slanting back: `line` is its long axis on the ground, and it gets narrower towards the top on the side of the second point
function wedge(s, a, b, wide, top, foot = 9.3, lean = .3) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1] * wide / 2, u[0] * wide / 2], c = mid(a, b, 1 - lean), q = (p, k, z) => [p[0] + n[0] * k, p[1] + n[1] * k, z], fall = top - Math.min(.35, (top - foot) * .16);
  const [A, B, C, D] = [q(a, -1, foot), q(b, -1, foot), q(b, 1, foot), q(a, 1, foot)], [E, F, G, H] = [q(a, -1, top), q(c, -1, fall), q(c, 1, fall), q(a, 1, top)];
  s.panel(A, B, F, E, concrete).panel(B, C, G, F, concrete).panel(C, D, H, G, concrete).panel(D, A, E, H, concrete).panel(E, F, G, H, concrete); s.solid([A, B, C, D].map((p) => p.slice(0, 2)), top);
}
const wall = (s, line, w, z0, z1, style) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], e = [(b[0] - a[0]) / l * w * .22, (b[1] - a[1]) / l * w * .22]; s.prism([[a[0] - e[0] + n[0], a[1] - e[1] + n[1]], [a[0] - e[0] - n[0], a[1] - e[1] - n[1]], [b[0] + e[0] - n[0], b[1] + e[1] - n[1]], [b[0] + e[0] + n[0], b[1] + e[1] + n[1]]], z0, z1, style); } };

function fountain(s) {
  wall(s, RING, .5, 9.3, RIM, concrete); s.solid([...RING, ...WEIR], RIM); wall(s, WEIR, .45, 9.2, HIGH - .02, worn); s.extra.push(water([...RING, ...WEIR], HIGH));
  // the water falls from the weir into the channel
  const lip = WEIR.map((p, i) => { const a = WEIR[Math.max(0, i - 1)], b = WEIR[Math.min(WEIR.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * .24, p[1] - (b[0] - a[0]) / l * .24]; });
  for (let i = 0; i + 1 < lip.length; i++) s.panel(lift(lip[i], DITCH), lift(lip[i + 1], DITCH), lift(lip[i + 1], HIGH + .01), lift(lip[i], HIGH + .01), falling);
  s.extra.push(water([...WEIR, ...[...OUTER].reverse()], DITCH + .06)); wall(s, [OUTER[0], ...OUTER.slice(1, 4)], .3, 9.3, 9.72, concrete); wall(s, OUTER.slice(5), .3, 9.3, 9.74, concrete);
  // rough granite along two sides of the corner where the jets rise
  for (const [a, b, h] of [[[-571.35, -1302.5], [-571.95, -1307.5], [1.05, 1.32]], [[-571.95, -1307.6], [-575.9, -1308.3], [1.3, .95]]]) { const n = 5; for (let i = 0; i < n; i++) { const p = mid(a, b, i / n), q = mid(a, b, (i + 1) / n), t = .42 + chance(i, h[0]) * .12, l = hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l * t, (b[0] - a[0]) / l * t], z = (k) => 9.6 + h[0] + (h[1] - h[0]) * k / n + chance(k, 7) * .05;
    const P = [[p[0] - o[0], p[1] - o[1]], [q[0] - o[0], q[1] - o[1]], [q[0] + o[0], q[1] + o[1]], [p[0] + o[0], p[1] + o[1]]], zz = [z(i), z(i + 1), z(i + 1), z(i)]; for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; s.panel(lift(P[k], 9.3), lift(P[m], 9.3), lift(P[m], zz[m]), lift(P[k], zz[k]), granite); } s.panel(...P.map((v, k) => lift(v, zz[k])), granite); s.solid(P, zz[0]); } }
  for (const line of [OUTER.slice(0, 4), OUTER.slice(5)]) s.seaRail([...line].reverse().map((p) => lift(p, 9.72)), { top: steel, post: steel, bar: steel }, { h: 1.0, bars: 5, lean: .14, every: 1.1 });
  jets(s, [0, 1, 2, 3, 4, 5].map((i) => [-573.2 - (i % 3) * .75, -1304.9 - (i >> 1) * .8, DITCH + .1, 1.35 + chance(i, 3) * .35, .22]), { drops: 130, reach: 120 });
  // the piers
  wedge(s, [-566.2, -1297.4], [-566.4, -1294.1], 1.25, 12.9); wedge(s, [-568.5, -1297.2], [-568.45, -1300.2], .95, 11.85); wedge(s, [-574.5, -1303.4], [-573.9, -1299.7], 1.15, 12.4, 9.3, .1); wedge(s, [-578.1, -1307.6], [-576, -1307.4], 1, 12.15); wedge(s, [-579.6, -1314.9], [-580.3, -1312.9], 1.35, 12.1, 9.3, .15); wedge(s, [-581.2, -1314.9], [-581.2, -1317], .95, 11.65); wedge(s, [-579.9, -1315.6], [-578, -1316.2], 1.2, 11.35); wedge(s, [-577.6, -1318.9], [-577.4, -1318], .8, 10.62); wedge(s, [-562.8, -1299], [-561.4, -1299.4], 1.1, 11.5, 9.6, .35);
  // four steps up to the street, a rail beside them
  s.steps([-567.6, -1299.6, 9.72], [-563.5, -1299.6, 9.72], [-567.6, -1297.7, 10.38], [-563.5, -1297.7, 10.38], concrete);
}

function lowPool(s) {
  s.extra.push(water(POOL, LOW)); wall(s, EDGE.slice(0, 5), .42, 9.2, CURB, concrete); wall(s, [...EDGE.slice(5), EDGE[0]], .5, 9.3, 9.98, concrete);
  // slabs like cracked ice, lower and lower towards the pool, with a thread of water between them
  const row = (t) => [mid([-563.3, -1300.9], [-564.9, -1304.9], Math.min(1, t * 1.6)), mid([-561.2, -1300.6], [-560.8, -1312.4], t)], far = (t) => t < .625 ? row(t)[0] : mid([-564.9, -1304.9], [-563.7, -1312.4], (t - .625) / .375);
  s.extra.push(water([[-563.2, -1300.7], [-561.6, -1300.1], [-560.7, -1302.2], [-560.6, -1306], [-560.9, -1310], [-561.3, -1312.8], [-563.5, -1312.8], [-563.4, -1309], [-563.6, -1306.2], [-565.1, -1304.8]], LOW + .02));
  const n = 9; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, cuts = [.02, .30 + chance(i) * .12, .66 + chance(i, 2) * .1, .98], p = (t, k) => { const w = mid(far(t), row(t)[1], k); return [w[0] + (chance(Math.round(t * n), Math.round(k * 9)) - .5) * .3, w[1] + (chance(Math.round(t * n), Math.round(k * 9) + 5) - .5) * .35]; };
    for (let k = 0; k < 3; k++) { const c = [p(a, cuts[k]), p(b, cuts[k]), p(b, cuts[k + 1]), p(a, cuts[k + 1])], m = [0, 1].map((e) => c.reduce((v, q) => v + q[e] / 4, 0)), small = c.map((q) => mid(q, m, .07)), top = 10.16 - .4 * a - .05 * chance(i, k) - (1 - cuts[k]) * .06; s.prism(small, top - .34, top, slabs[(i + k) % 3]); } }
  // blocks to sit on, across the edge
  const rim = [...EDGE.slice(6), EDGE[0]]; for (let i = 0; i + 1 < rim.length; i++) { const [a, b] = [rim[i], rim[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = mid(a, b, .5), r = i % 2 ? .5 : .12, d = [u[0] * Math.cos(r) - u[1] * Math.sin(r), u[1] * Math.cos(r) + u[0] * Math.sin(r)], q = (p, o) => [c[0] + d[0] * p - d[1] * o, c[1] + d[1] * p + d[0] * o]; s.prism([q(-.85, -.27), q(.85, -.27), q(.85, .27), q(-.85, .27)], 9.6, 10.38, concrete, { solid: true }); }
}

// A lantern: a slim pyramid of cast bands on a wider foot, with an iron crown and a light in it
const LANTERNS = [[-671.8, -1355.7], [-656.4, -1344.5], [-641.1, -1333.2], [-625.8, -1321.9], [-621.2, -1406], [-609.9, -1390.7], [-598.7, -1375.1], [-587.6, -1359.8], [-547.2, -1274.4], [-540.8, -1281]], TURN = Math.PI / 4 + .13;
function lantern(s, [x, y]) {
  const z = s.height([x, y]), c = Math.cos(TURN), t = Math.sin(TURN), sq = (h, up) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [x + u * c - v * t, y + u * t + v * c, z + up]), ring = (a, b, style) => { for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; s.panel(a[k], a[m], b[m], b[k], style); } };
  ring(sq(.95, -.3), sq(.95, .3), concrete); ring(sq(.95, .3), sq(.82, .36), concrete); const n = 5, half = (h) => .76 - .37 * (h - .36) / 2.84;
  for (let i = 0; i < n; i++) { const a = .36 + 2.84 * i / n, b = .36 + 2.84 * (i + 1) / n; ring(sq(half(a), a), sq(half(b), b - .05), concrete); ring(sq(half(b), b - .05), sq(half(b) - .035, b - .035), worn); ring(sq(half(b) - .035, b - .035), sq(half(b) - .035, b), worn); } s.panel(...sq(half(3.2), 3.2), concrete); s.solid(sq(.95, 0).map((p) => p.slice(0, 2)), z + 3.2);
  for (const [h, r] of [[3.28, .4], [3.52, .37], [3.76, .33], [3.98, .28]]) { const q = sq(r, h); for (let k = 0; k < 4; k++) s.rod(q[k], q[(k + 1) % 4], .024, steel, 4); } const [a, b] = [sq(.4, 3.2), sq(.27, 4.1)]; for (let k = 0; k < 4; k++) { s.rod(a[k], b[k], .03, steel, 4); const m = (k + 1) % 4; s.rod(mid3(a[k], a[m]), mid3(b[k], b[m]), .02, steel, 4); }
  ring(sq(.17, 3.2), sq(.14, 3.85), glow); s.lamp(x, y, z + 3.5, 3.5, { reach: 9, power: .45 }); s.panel(...sq(.14, 3.85), glow);
}
const mid3 = (a, b) => a.map((v, i) => (v + b[i]) / 2);

const BOULDERS = [[-652.5, -1407.8, 2.1, .95, '#a59f92'], [-657.7, -1398.6, 1.9, .9, '#96897a'], [-662.3, -1393.8, 1.4, .6, '#8b8c8a'], [-651.6, -1391.2, 1.7, .9, '#7e8180'], [-656, -1386.8, 1.9, .9, '#a08d76'], [-645.2, -1382.9, 1.5, .8, '#8f8d86'], [-648.6, -1378.5, 1.4, .8, '#777a7b'], [-602.5, -1400.1, 1.7, .9, '#9b958a']];
function boulder(s, [x, y, wide, high, c], n) {
  const g = new THREE.IcosahedronGeometry(1, 2).attributes.position, z = s.height([x, y]), a = chance(n) * 6.28, P = [];
  for (let i = 0; i < g.count; i++) { const v = [g.getX(i), g.getZ(i), g.getY(i)], bump = .88 + .2 * Math.sin(v[0] * 2.3 + n) * Math.cos(v[1] * 2.7 + n * 2) + .06 * Math.sin(v[2] * 7 + v[0] * 5 + n), f = v.map((q) => Math.sign(q) * Math.abs(q) ** .8 * bump), u = f[0] * wide * .55, w = f[1] * wide * .4; P.push(x + u * Math.cos(a) - w * Math.sin(a), z - .12 + (f[2] + .55) * high * .68, -(y + u * Math.sin(a) + w * Math.cos(a))); }
  s.raw(P, { c, r: .97, finish: FINISH.crag }); s.solid(Array.from({ length: 6 }, (_, k) => { const t = k / 6 * 2 * Math.PI, u = Math.cos(t) * wide * .5, w = Math.sin(t) * wide * .38; return [x + u * Math.cos(a) - w * Math.sin(a), y + u * Math.sin(a) + w * Math.cos(a)]; }), z + high * .8);
}

export function build(s) {
  s.clear(POOL, LOW - .35); s.solid(POOL, CURB); visited(s, [-573, -1307], 260, [fountain, lowPool], { solid: true });
  visited(s, [-615, -1345], 330, [(d) => LANTERNS.forEach((p) => lantern(d, p)), (d) => BOULDERS.forEach((p, i) => boulder(d, p, i + 1))], { solid: true });
}
