// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Siwash Rock, Lumberman's Arch and plain stand-ins for the artworks along the Stanley Park seawall. Shape and height of the
// rock and the arch: federal laser scan 2018. Positions of the artworks: OpenStreetMap. Looks: photos on
// Wikimedia Commons. The artworks, above all the poles, belong to their carvers, families and nations: they stay plain
// shapes of the right height until those people agree to more, see DECISIONS.md.
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

const plain = { c: '#a9acab', r: .8 }, cedar = { c: '#8a6a4c', r: .9 }, stone = { c: '#8b8c88', r: .9 }, log = { c: '#75614c', r: .95 }, cut = { c: '#a58a66', r: .9 };

export const at = { x: -1300, y: 2100, radius: 1700 };

const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const ring = (x, y, r, n = 8) => Array.from({ length: n }, (_, k) => [x + Math.cos((k + .5) / n * 2 * Math.PI) * r, y + Math.sin((k + .5) / n * 2 * Math.PI) * r]);
const flat = (p) => p.flatMap(([x, y, z]) => [x, z, -y]);

// a stack of uneven outlines joined by broken faces: [height, middle x, y, radius east-west, north-south]
function crag(s, rows, seed, colours, { n = 15, rough = .16, solid = true } = {}) {
  const P = rows.map(([z, x, y, a, b], j) => Array.from({ length: n }, (_, k) => { const t = k / n * 2 * Math.PI, e = 1 + (rnd(k * 1.7 + seed) - .5) * rough * 1.6 + (rnd(k + j * 31 + seed) - .5) * rough; return [x + Math.cos(t) * a * e, y + Math.sin(t) * b * e, z + (rnd(k * 3 + j * 17 + seed) - .5) * rough * 4 * (j > 0 && j < rows.length - 1)]; }));
  for (let j = 0; j < P.length - 1; j++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, c = colours[Math.floor(rnd(k * 5 + j * 13 + seed) * colours.length)]; s.raw(flat([P[j][k], P[j][q], P[j + 1][q]]), c); s.raw(flat([P[j][k], P[j + 1][q], P[j + 1][k]]), c); }
  const top = P.at(-1), [z, x, y] = rows.at(-1); for (let k = 0; k < n; k++) s.raw(flat([top[k], top[(k + 1) % n], [x, y, z + .3]]), colours[0]); if (solid) s.solid(P[1].map((p) => p.slice(0, 2)), z);
}
// Rough rock for those who come near: one skin over the same outlines, cracked from top to bottom, with ledges between.
// Its colours, moss and weed come from the finish `crag`.
const lattice = (i, j, k) => rnd(i * 3.17 + j * 57.31 + k * 131.7), soft = (t) => t * t * (3 - 2 * t), mid = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = soft(x - i), v = soft(y - j), w = soft(z - k), row = (b, c) => mid(lattice(i, j + b, k + c), lattice(i + 1, j + b, k + c), u);
  return mid(mid(row(0, 0), row(1, 0), v), mid(row(0, 1), row(1, 1), v), w) * 2 - 1;
}
const crack = (v) => 1 - Math.min(1, Math.abs(v) * 5);
const ROCK = { c: '#7b7467', r: .97, finish: FINISH.crag };
function skin(s, rows, { around = 84, step = .34, rough = 1 } = {}) {
  const low = rows[0][0], high = rows.at(-1)[0], up = Math.round((high - low) / step), rings = [];
  for (let j = 0; j <= up; j++) {
    const z = low + (high - low) * j / up; let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < z) i++; const A = rows[i], B = rows[i + 1], t = (z - A[0]) / (B[0] - A[0]), [x, y, a, b] = [1, 2, 3, 4].map((k) => mid(A[k], B[k], t)), end = Math.min(1, (high - z) / 1.3), round = Math.sqrt(Math.max(0, 1 - (1 - end) ** 2));
    rings.push(Array.from({ length: around }, (_, k) => {
      const u = k / around * 2 * Math.PI, c = Math.cos(u), d = Math.sin(u), px = x + c * a, py = y + d * b, split = noise(px * .55 + noise(px, py, z * .5) * .3, py * .55, z * .10);
      const out = noise(px * .33, py * .33, z * .24) * .75 - crack(split) * .55 + noise(px * .5, py * .5, z * 1.25) * .28 + noise(px * 1.9, py * 1.9, z * 1.5) * .17; return [x + c * (a * round + out * rough * (.35 + .65 * round)), y + d * (b * round + out * rough * (.35 + .65 * round)), z + noise(px * .8, py * .8, z * .8 + 9) * .16 * round, split];
    }));
  }
  const n = around, at = [...rings.flat(), [rows.at(-1)[1], rows.at(-1)[2], high + .1, 1]], tris = [], normals = at.map(() => [0, 0, 0]);
  for (let j = 0; j < up; j++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, a = j * n + k, b = j * n + q; tris.push([a, b, b + n], [a, b + n, a + n]); } for (let k = 0; k < n; k++) tris.push([up * n + k, up * n + (k + 1) % n, at.length - 1]);
  for (const [a, b, c] of tris) { const [p, q, r] = [at[a], at[b], at[c]], u = [0, 1, 2].map((i) => q[i] - p[i]), v = [0, 1, 2].map((i) => r[i] - p[i]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, b, c]) for (let d = 0; d < 3; d++) normals[i][d] += f[d]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at.flatMap(([x, y, z]) => [x, z, -y]), 3)); g.setIndex(tris.flat());
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals.flatMap(([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, z / l, -y / l]; }), 3)); s.kit.add(g, ROCK);
}

const STACK = [[-2, -2541.6, 2691.4, 8.2, 8.4], [.9, -2541.6, 2691.6, 6.2, 6.6], [2, -2541.7, 2691.8, 5.6, 6.1], [4.5, -2541.8, 2692, 5, 5.6], [7.5, -2541.8, 2692.2, 4.8, 5.2], [10.5, -2541.6, 2692.4, 4.6, 4.9], [12, -2541, 2692.8, 3.9, 4.1], [14.2, -2540.8, 2693, 3.3, 3.3], [15.6, -2540.6, 2693.1, 2.5, 2.6]], SHELF = [[-1.2, -2535.5, 2693.2, 6.5, 5.5], [1.2, -2535.8, 2693, 4.6, 4], [2.6, -2536.2, 2693, 2.6, 2.4]];
function siwash(s) {                                   // a lone stack 15 m high, sheer to the north, stepping down to the south-west
  // from afar and to run into: a plain shape, small enough to stay inside the rough one
  const less = (rows) => rows.map(([z, x, y, a, b]) => [z - .25, x, y, a * .84, b * .84]);
  crag(s, less(STACK), 11, [ROCK], { n: 17, rough: .08 }); crag(s, less(SHELF), 29, [ROCK], { n: 13, rough: .08, solid: false });
  visited(s, [-2541, 2692], 520, [(d) => skin(d, STACK), (d) => skin(d, SHELF, { around: 60, rough: .8 })]);
  // the small firs that hold on at the top, and what grows in the cracks
  for (const [x, y, z, h] of [[-2540.9, 2693.5, 15.1, 4.2], [-2542.2, 2692.3, 14.4, 2.7], [-2539.3, 2692.2, 14.5, 3.1]]) s.tree(x, y, h, h * .42, 1, z);
  for (const [x, y, z, r] of [[-2543.6, 2691.6, 13.2, .9], [-2538.4, 2694.2, 13.4, .8], [-2541.4, 2690.1, 13.6, .9], [-2545.4, 2690.6, 10.6, .7], [-2540.2, 2695.4, 13.6, .7]]) s.shrub(x, y, z, r, r * .9);
}

function arch(s) {                                     // one huge log resting on two leaning ones
  const a = [-690.8, 1998.6], b = [-680.6, 1994.4], g = (p) => s.height(p), z = Math.min(g(a), g(b)), d = [(b[0] - a[0]) / 11, (b[1] - a[1]) / 11], n = [-d[1], d[0]];
  const over = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + 5.5]; s.rod(over(-.14), over(1.14), .78, log, 14); for (const t of [-.141, 1.141]) s.rod(over(t), over(t + .001), .7, cut, 14);
  for (const [t, k] of [[.17, -1], [.83, 1]]) { const top = over(t), f = [top[0] - d[0] * k * -1.1 + n[0] * .2, top[1] - d[1] * k * -1.1 + n[1] * .2], z0 = g(f); s.rod([f[0], f[1], z0 - .4], [top[0], top[1], top[2] - .5], .62, log, 12); s.solid(ring(f[0], f[1], .75), z0 + 4); }
}

const stand = (s, x, y, h, r, style = plain, base = r * 1.6) => { const z = s.height([x, y]); s.prism(ring(x, y, base), z - .3, z + .25, stone); s.prism(ring(x, y, r), z + .25, z + h, style, { solid: true }); };

export function build(s) {
  siwash(s); arch(s);
  // the poles at Brockton Point, by height only
  for (const [x, y, h] of [[20, 1643, 12], [21, 1637, 9.5], [22, 1631, 12.5], [22, 1622, 5], [22, 1616, 9], [15, 1625, 4.5], [12, 1637, 9], [-14, 1611, 9]]) stand(s, x, y, h, .42, cedar);
  stand(s, 37, 1594, 4.3, .9); stand(s, 230.5, 1708.8, 3.4, .7);        // Shore to Shore 2015, the figurehead 1960
}
