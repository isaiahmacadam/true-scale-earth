// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The concrete plant on Granville Island: six painted silos in a row, the long conveyor that climbs from the quay, the batching tower
// and the yard with its trucks. Source of places and heights: the federal laser scan of 2016 and outlines from OpenStreetMap; the
// silos' 21.3 m from vancouverbiennale.com. The real silos carry a mural by two artists. This one is our own design in a similar
// spirit, tide, forest and sun wrapped around all six, and not a copy. Frames, bins and trucks are a guess after photos on Wikimedia
// Commons. 3D made with: Claude Opus 5.6
import { Front, frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { st, STEEL, DARK } from '../../../src/world/sheds.js';
import { FINISH } from '../../../src/world/site.js';

const SILOS = [[-884.2, -1443.4], [-879.4, -1449.3], [-874.9, -1455], [-870, -1460.9], [-865.2, -1466.8], [-860.1, -1472.7]], R = 3.43, FOOT = 3.4, TOP = 25.3, N = 40;
const CON = st('#a3a19a', { r: .9, finish: FINISH.formwork }), PLAIN = st('#aaa79f', { r: .9, finish: FINISH.concrete }), CLAD = st('#a9aeae', { r: .55, m: .2, finish: FINISH.ribs }), FRAME = st('#6f7678', { r: .55, m: .4 }), RUST = st('#7d5a45', { r: .8 }), RED = st('#d1552f', { r: .7 }), WHITE = st('#e9e9e4', { r: .5 }), BLUE = st('#2d5f95', { r: .5 }), TYRE = st('#17181a', { r: .9 });
export const at = { x: -866, y: -1475, radius: 70 };

// The painting: colours from the ground up between curves that run on from one silo to the next. t: metres along the row's skin.
const paint = (c) => st(c, { r: .75, finish: FINISH.concrete });
const SETS = [['#12485c', '#1f8a8c', '#f2c14e', '#e8743b', '#7a2e55', '#22335a'], ['#22335a', '#2f9c95', '#f4e3c1', '#e8743b', '#c23b4e', '#12485c'], ['#7a2e55', '#e8743b', '#f2c14e', '#6bb36a', '#1f8a8c', '#22335a']].map((s) => s.map(paint));
const curve = (k, t) => 3.1 + k * 3.9 + Math.sin(t * (.42 + k * .07) + k * 1.9) * 1.15 + Math.sin(t * .19 + k * 2.7) * .9;

function silo(F, [cx, cy], i) {
  const P = (a, z, r = R) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z], set = SETS[i % 3], height = (k, a) => k < 0 ? FOOT : k > 4 ? TOP : FOOT + 1 + curve(k, a * R + i * 9.1);
  for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2, b = (j + 1) / N * Math.PI * 2; for (let k = 0; k < 6; k++) { const e = (q) => j === N - 1 && q === b ? 0 : q; F.quad(P(a, height(k - 1, a)), P(b, height(k - 1, e(b))), P(b, height(k, e(b))), P(a, height(k, a)), set[k]); } }
  // sun, moon and leaves, a hand's breadth in front of the wall
  const spot = (a, z, w, h, turn, st_, n = 14) => { for (let j = 0; j < n; j++) { const q = (t) => { const x = Math.cos(t) * w, y = Math.sin(t) * h, u = x * Math.cos(turn) - y * Math.sin(turn), v = x * Math.sin(turn) + y * Math.cos(turn); return P(a + u / R, z + v, R + .06); }, s = j / n * Math.PI * 2, e = (j + 1) / n * Math.PI * 2; F.tri(P(a, z, R + .06), q(s), q(e), st_); } };
  for (const side of [0, Math.PI]) {
    const a0 = Math.atan2(-29, 24) + Math.PI / 2 + side + (i % 2 ? .15 : -.15);
    if (i % 3 === 1) { spot(a0, 19.5, 2.1, 2.1, 0, SETS[0][2], 22); }
    if (i % 3 === 0) for (let k = 0; k < 5; k++) spot(a0 - .55 + k * .28, 8.2 + (k % 2) * 1.4 + k * .5, 1.25, .42, .9 - k * .18, SETS[2][3], 12);
    if (i % 3 === 2) for (let k = 0; k < 4; k++) spot(a0 + (k % 2 ? .4 : -.4), 7 + k * 3.6, 1.1, .5, k % 2 ? .5 : -.5, SETS[1][2], 12);
  }
  F.flat(Array.from({ length: 20 }, (_, j) => P(j / 20 * Math.PI * 2, TOP, R)), PLAIN);
}

// a gallery between two points: a box with a sloping floor, `z` is its underside at either end
function gallery(F, a, b, za, zb, w, h, st_, roof) {
  const f = frame(a, b), q = (u, d, up) => f(u, za + (zb - za) * u / f.l + up, d), l = f.l; F.quad(q(0, w / 2, 0), q(l, w / 2, 0), q(l, w / 2, h), q(0, w / 2, h), st_).quad(q(l, -w / 2, 0), q(0, -w / 2, 0), q(0, -w / 2, h), q(l, -w / 2, h), st_).quad(q(0, w / 2, h), q(l, w / 2, h), q(l, -w / 2, h), q(0, -w / 2, h), roof).quad(q(0, -w / 2, 0), q(l, -w / 2, 0), q(l, w / 2, 0), q(0, w / 2, 0), roof).quad(q(0, -w / 2, 0), q(0, w / 2, 0), q(0, w / 2, h), q(0, -w / 2, h), st_).quad(q(l, w / 2, 0), q(l, -w / 2, 0), q(l, -w / 2, h), q(l, w / 2, h), st_); return q;
}
const lattice = (s, p, q, z0, z1, step, st_) => { const [a, b] = [p, q]; s.rod([...a, z0], [...a, z1], .13, st_, 4).rod([...b, z0], [...b, z1], .13, st_, 4); for (let z = z0, k = 0; z < z1 - .5; z += step, k++) { const e = Math.min(z1, z + step); s.rod([...(k % 2 ? a : b), z], [...(k % 2 ? b : a), e], .07, st_, 4).rod([...a, e], [...b, e], .07, st_, 4); } };
const round = (s, x, y, r) => s.solid(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i / 10 * Math.PI * 2) * r, y + Math.sin(i / 10 * Math.PI * 2) * r]), 25);

// A mixer truck: cab, frame, drum on its slant, chute. x forward.
function truck(s, x, y, a, z, tone) {
  const c = Math.cos(a), n = Math.sin(a), p = (u, v, h) => [x + u * c - v * n, y + u * n + v * c, z + h], box = (u, v, h, l, w, t, st_) => s.box(...p(u, v, h), l, w, t, st_, a);
  box(-.6, 0, .85, 7.6, .9, .25, DARK); box(3.1, 0, .7, 1.9, 2.4, 1.3, tone); box(2.9, 0, 2, 1.5, 2.3, .85, st('#20292f', { r: .1, m: .4 })); box(2.9, 0, 2.85, 1.6, 2.4, .12, tone); for (const u of [3, -.9, -2.3, -3.6]) for (const v of [-1.05, 1.05]) s.rod(p(u, v - .16, .52), p(u, v + .16, .52), .52, TYRE, 12);
  const D = [[1.7, 1.95, .55], [.9, 2.1, 1.05], [-1.2, 2.45, 1.22], [-3.2, 2.95, .75], [-4, 3.15, .5]]; for (let i = 0; i < 4; i++) { const [u, h, r] = D[i], [v, k, q] = D[i + 1], A = p(u, 0, h), B = p(v, 0, k); for (let j = 0; j < 12; j++) { const e = (t, o, rr, P) => { const g = (t % 12) / 12 * Math.PI * 2; return [P[0] - n * Math.cos(g) * rr, P[1] + c * Math.cos(g) * rr, P[2] + Math.sin(g) * rr]; }; s.panel(e(j, 0, r, A), e(j + 1, 0, r, A), e(j + 1, 0, q, B), e(j, 0, q, B), (i + (j >> 1)) % 3 ? WHITE : tone); } }
  box(-4.3, 0, 1.2, .35, .7, 1.7, DARK); s.solid([p(4.1, 1.25, 0), p(4.1, -1.25, 0), p(-4.6, -1.25, 0), p(-4.6, 1.25, 0)].map((q) => q.slice(0, 2)), z + 3);
}

export function build(s) {
  const F = new Front(s), G = (x, y) => s.terrain.ground(x, y);
  SILOS.forEach((c, i) => { silo(F, c, i); round(s, ...c, R); });
  gallery(F, [-885.5, -1436.5], [-852.8, -1477], 25.35, 25.6, 2.6, 2.3, CLAD, FRAME);
  // the conveyor from the quay up to the head house, on lattice legs, and the gallery back to the silos
  const Q = gallery(F, [-884.6, -1433.2], [-831.5, -1497.4], 4.7, 27.2, 2.5, 2.4, CLAD, FRAME); F.prism([[-835, -1494], [-829.6, -1498.3], [-833.6, -1503.3], [-839, -1499]], 22, 30.6, CLAD, FRAME, true); gallery(F, [-853.2, -1477.3], [-836.5, -1499.2], 24.6, 24.6, 3, 2.8, CLAD, FRAME);
  // bins under the tower, each with a funnel, on a steel frame
  for (const t of [0, .26, .52, .78]) { const x = -850.3 + 12.8 * t, y = -1479.8 - 16.2 * t, c = Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI), Math.sin(i / 6 * Math.PI)]); c.forEach(([a, b], i) => { const [e, f] = c[(i + 1) % 12]; F.quad([x + a * 2.2, y + b * 2.2, 13], [x + e * 2.2, y + f * 2.2, 13], [x + e * 2.2, y + f * 2.2, 24.6], [x + a * 2.2, y + b * 2.2, 24.6], CLAD).quad([x + a * .5, y + b * .5, 9.6], [x + e * .5, y + f * .5, 9.6], [x + e * 2.2, y + f * 2.2, 13], [x + a * 2.2, y + b * 2.2, 13], FRAME); }); }
  F.prism([[-854.6, -1478.2], [-852, -1476.2], [-837.8, -1494.4], [-840.4, -1496.4]], 3.4, 9.2, PLAIN, FRAME); s.solid([[-854.6, -1478.2], [-852, -1476.2], [-837.8, -1494.4], [-840.4, -1496.4]], 9.2);
  // batching house below it, stepped, and the round store with its elevator
  for (const [o, z0, z1, k] of [[[[-842.5, -1501], [-835.5, -1506.6], [-838.6, -1510.4], [-845.6, -1504.8]], 3.3, 17.2, CLAD], [[[-839.6, -1500.4], [-833.4, -1505.3], [-835.7, -1508.2], [-841.9, -1503.3]], 17.2, 24.3, CLAD], [[[-833.4, -1500.6], [-828.8, -1504.3], [-832, -1508.2], [-835.4, -1505.4]], 3.3, 17, PLAIN]]) { F.prism(o, z0, z1, k, FRAME, z0 > 10); s.solid(o, z1); }
  const ring = (x, y, r, z0, z1, k, top, n = 24) => { const p = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]); p.forEach((a, i) => { const b = p[(i + 1) % n]; F.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], k).tri([...a, z1], [...b, z1], [x, y, top], FRAME); }); round(s, x, y, r); };
  ring(-883, -1487, 4.85, 3.4, 27, CON, 30.6); ring(-861.6, -1517, 4.2, 3.4, 21.6, CON, 22.8); F.prism([[-888.6, -1476.6], [-884.6, -1476.6], [-884.6, -1480.6], [-888.6, -1480.6]], 3.4, 32.4, CLAD, FRAME); F.prism([[-892.8, -1480.4], [-888, -1480.4], [-888, -1485.4], [-892.8, -1485.4]], 3.4, 28.4, CLAD, FRAME); s.solid([[-892.8, -1476.6], [-884.6, -1476.6], [-884.6, -1485.4], [-892.8, -1485.4]], 28);
  gallery(F, [-878.4, -1484.2], [-854, -1481.6], 25.2, 22.2, 1.9, 1.9, CLAD, FRAME);
  F.prism([[-894, -1491], [-876, -1491.6], [-876.4, -1497], [-893, -1497]], 3.4, 8, st('#b9b6aa', { r: .8, finish: FINISH.ribs }), FRAME); s.solid([[-894, -1491], [-876, -1491.6], [-876.4, -1497], [-893, -1497]], 8);
  F.done();
  visited(s, [-866, -1475], 420, [(d) => {
    for (const u of [14, 28, 42, 56]) { const [x, y, z] = Q(u, 0, 0), t = Math.atan2(-64.2, 53.1), a = [x - Math.sin(t) * 1.1, y + Math.cos(t) * 1.1], b = [x + Math.sin(t) * 1.1, y - Math.cos(t) * 1.1]; lattice(d, a, b, 1, z, 2.6, FRAME); }
    for (const [x, y] of [[-853, -1479.4], [-846.2, -1488], [-838.8, -1497.4], [-847, -1474.6], [-840, -1483.4], [-833.4, -1491.8]]) d.rod([x, y, 1], [x, y, 24.6], .16, FRAME, 6);
    // a cage ladder and a walkway with a railing on top of the silos
    for (const [x, y] of SILOS) d.railing([[x - 3.1, y - 1.4, TOP], [x - 1.4, y - 3.1, TOP], [x + 1, y - 3.2, TOP]], 1.05, STEEL, 1.6);
    const yard = [[-905, -1452, .9], [-908.6, -1455, .9], [-912.2, -1458, .9], [-901, -1470.5, -2.3], [-897.5, -1505, .2], [-873, -1501.5, 2.5]]; yard.forEach(([x, y, a], i) => truck(d, x, y, a, G(x, y) + .02, i % 3 ? BLUE : RED));
    // heaps of gravel and sand between walls of stacked blocks
    [[-898.5, -1437.5, 0], [-893.5, -1431.5, 1]].forEach(([x, y, k]) => { const z = G(x, y), e = Math.atan2(-29, 24), r = 3.1, tone = st(k ? '#b5a888' : '#8b8a85', { r: 1, finish: FINISH.concrete }); for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI, b = (i + 1) / 7 * Math.PI, p = (t) => { const q = [x + Math.cos(t) * r * (1 + .08 * Math.sin(t * 3)), y + Math.sin(t) * r]; return [...q, G(...q) - .1]; }; d.raw([p(a), p(b), [x, y, z + 2.2]].flatMap(([q, w, h]) => [q, h, -w]), tone); } });
    d.lamp(-872, -1477, 12, 8, { reach: 20, power: 1 }); d.lamp(-850, -1498, 12, 8, { reach: 18, power: 1 }); d.lamp(-896, -1488, 9, 5, { reach: 14, power: .8 });
  }], { solid: true });
  s.sparks([[-886, -1478.6, 33], [-833, -1499, 31.2], [-885, -1437, 28.4]], { c: '#ff5a3c', size: .7 });
}
