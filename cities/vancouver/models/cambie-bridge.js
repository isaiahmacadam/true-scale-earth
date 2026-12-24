// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Cambie Bridge (1985) from below, the way one sees it from the walk along False Creek: two concrete girders that grow deeper towards the
// piers in the water, pairs of square piers under them, an island of boulders round each pair in the water. The road on top belongs to
// the city data. On the piers at the shore are the blue bands of A False Creek, painted up to five metres above the sea.
// Places: outline and height of the deck and the ends of the islands from the federal laser scan 2016. Twin structures of
// post-tensioned concrete without a break: https://en.wikipedia.org/wiki/Cambie_Bridge, read December 2026. The bands: the City's register of
// public art. Guessed: how the girders grow deeper and by how much, the square pairs of piers, the piers on land (where no road or path is mapped), each boulder. 3D made with: Claude Opus 5.6
// The artwork belongs to its artists and stays outside the open licence, see CREDITS.md. PLAIN leaves the piers bare.
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const PLAIN = { bands: false };
const NORTH = 1262, SOUTH = 1664, WATER = [1372, 1453], SHORE = [1319, 1492], LAND = [1296, 1527, 1574, 1616, 1656], PAINTED = 1527;      // metres south of the origin
const AXIS = (y) => 448.8 + (1340 - y) * .0285, OFF = 6.2, HALF = 1.5, WING = 15.15;       // the middle of the deck; the girders lie `OFF` beside it and are as wide as the piers
export const at = { x: AXIS(1412), y: -1412, radius: 215 };

const concrete = { c: '#a59d8d', r: .92, finish: FINISH.concrete }, soffit = { c: '#8f897c', r: .95, finish: FINISH.concrete }, pier = { c: '#a89e8b', r: .92, finish: FINISH.concrete }, core = { c: '#77746a', r: .97, finish: FINISH.crag };
const BANDS = [[5, '#c4d4de'], [4.35, '#8fbfdd'], [3.7, '#4fa3d3'], [3.05, '#2a8bc8'], [2.4, '#1b79b8']];      // from the top down, metres above the sea
const ROCKS = ['#a5a198', '#b3ada0', '#95938c', '#b8ad97', '#9d9582'], PIERS = [...LAND, ...SHORE, ...WATER].sort((a, b) => a - b), MID = 2.7;
const chance = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, P = (y, o, z) => [AXIS(y) + o, -y, z];
const deep = (y) => (WATER.includes(y) ? 5.3 : SHORE.includes(y) ? 3.9 : MID);      // of a girder at a pier, from the road down

// a flat piece that looks towards `out`, whichever way its corners were given
function face(s, a, b, c, d, out, style) {
  const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) s.panel(d, c, b, a, style); else s.panel(a, b, c, d, style);
}

export function build(s) {
  const top = (y) => s.terrain.deck(AXIS(y), -y) ?? 17.4, below = (y) => {
    const n = PIERS.findIndex((p) => p > y), a = PIERS[n - 1], b = PIERS[n]; if (a === undefined || b === undefined) return MID;
    const u = (2 * y - a - b) / (b - a), end = deep(u < 0 ? a : b); return MID + (end - MID) * Math.abs(u) ** 2.2;
  };
  const cuts = []; for (let y = NORTH; y < SOUTH; y += 4) cuts.push(y); cuts.push(SOUTH); for (const p of PIERS) cuts.push(p - HALF, p + HALF); cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i]; if (b - a < .05) continue; const za = top(a), zb = top(b), at = (p) => PIERS.some((q) => Math.abs(q - p) < HALF + .01), da = at(a) ? deep(PIERS.find((q) => Math.abs(q - a) < HALF + .01)) : below(a), db = at(b) ? deep(PIERS.find((q) => Math.abs(q - b) < HALF + .01)) : below(b);
    for (const e of [-1, 1]) {
      const i0 = (OFF - HALF) * e, o0 = (OFF + HALF) * e, w = WING * e;
      face(s, P(a, o0, za - 2.3), P(b, o0, zb - 2.3), P(b, o0, zb - db), P(a, o0, za - da), [e, 0, 0], concrete); face(s, P(a, i0, za - 2.3), P(b, i0, zb - 2.3), P(b, i0, zb - db), P(a, i0, za - da), [-e, 0, 0], concrete);
      face(s, P(a, i0, za - da), P(b, i0, zb - db), P(b, o0, zb - db), P(a, o0, za - da), [0, 0, -1], soffit);
      face(s, P(a, o0, za - 2.3), P(b, o0, zb - 2.3), P(b, w, zb - 1.55), P(a, w, za - 1.55), [0, 0, -1], soffit);                       // the wing, thinner towards its edge
      if (e > 0) face(s, P(a, w, za - 1.54), P(b, w, zb - 1.54), P(b, -w, zb - 1.54), P(a, -w, za - 1.54), [0, 0, 1], soffit);                 // closed on top, inside the deck
      face(s, P(a, i0, za - 2.3), P(b, i0, zb - 2.3), P(b, i0 * .45, zb - 1.75), P(a, i0 * .45, za - 1.75), [0, 0, -1], soffit); if (e > 0) face(s, P(a, i0 * .45, za - 1.75), P(b, i0 * .45, zb - 1.75), P(b, -i0 * .45, zb - 1.75), P(a, -i0 * .45, za - 1.75), [0, 0, -1], soffit);
    }
  }
  for (const y of [NORTH, SOUTH]) for (const e of [-1, 1]) { const z = top(y), i = (OFF - HALF) * e, o = (OFF + HALF) * e; face(s, P(y, i, z - 1.5), P(y, o, z - 1.5), P(y, o, z - MID), P(y, i, z - MID), [0, y === NORTH ? 1 : -1, 0], concrete); }

  for (const y of PIERS) for (const e of [-1, 1]) {
    const wet = WATER.includes(y), o = OFF * e, ground = wet ? -5 : s.terrain.ground(AXIS(y) + o, -y) - .6, high = top(y) - deep(y) + .02, c = .22, h = HALF - .02;
    const ring = [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]], shaft = (z0, z1, style) => ring.forEach(([u, v], k) => { const [m, n] = ring[(k + 1) % 8]; face(s, P(y + v, o + u, z0), P(y + n, o + m, z0), P(y + n, o + m, z1), P(y + v, o + u, z1), [u + m, -v - n, 0], style); });
    const painted = !PLAIN.bands && y >= SHORE[0] && y <= PAINTED, cut = painted ? BANDS[0][0] : ground; shaft(cut, high, pier);
    if (painted) for (let k = 0; k < BANDS.length; k++) { const z1 = BANDS[k][0], z0 = Math.max(ground, BANDS[k + 1]?.[0] ?? ground); if (z1 - z0 > .02) shaft(z0, z1, { c: BANDS[k][1], r: .85, finish: FINISH.concrete }); }
    s.solid(ring.map(([u, v]) => P(y + v, o + u, 0).slice(0, 2)), high);
  }

  for (const y of WATER) {
    // the island: a mound that lies under the boulders, and the boulders themselves once somebody comes near
    const R = [[-5, 17, 11], [-.4, 13.2, 7.2], [1.3, 10.6, 4.8], [1.9, 8.6, 3]], N = 28, spot = ([z, u, v], k, w = 1) => { const a = k / N * 2 * Math.PI, f = w * (1 + .07 * Math.sin(a * 5 + y) + .05 * Math.cos(a * 9)); return P(y + Math.sin(a) * v * f, Math.cos(a) * u * f, z); };
    for (let k = 0; k < N; k++) for (let j = 1; j < R.length; j++) { const a = (k + .5) / N * 2 * Math.PI; face(s, spot(R[j - 1], k), spot(R[j - 1], k + 1), spot(R[j], k + 1), spot(R[j], k), [Math.cos(a), -Math.sin(a), .8], core); }
    s.raw(Array.from({ length: N }, (_, k) => [P(y, 0, 2.1), spot(R[3], k + 1), spot(R[3], k)]).flat().flatMap(([a, b, c]) => [a, c, -b]), core);
    s.solid(Array.from({ length: N }, (_, k) => spot(R[1], k).slice(0, 2)), 1.6);
    const row = (d, j) => { for (let k = 0; k < [34, 30, 24, 17, 9][j]; k++) {
      const n = y * 7 + j * 100 + k, z = [-.55, .15, .85, 1.5, 1.85][j], u = [13.6, 12.2, 10.7, 8.6, 5][j], v = [7.6, 6.4, 4.9, 3.1, 1.3][j], a = (k + chance(n) * .7) / [34, 30, 24, 17, 9][j] * 2 * Math.PI; rock(d, P(y + Math.sin(a) * v, Math.cos(a) * u, z + chance(n + .3) * .25), 1.05 + chance(n + .5) * .95, n);
    } };
    visited(s, [AXIS(y), -y], 330, [0, 1, 2, 3, 4].map((j) => (d) => row(d, j)));
  }
}

// a split stone with flat sides and sharp edges
function rock(s, [x, y, z], size, n) {
  const g = new THREE.IcosahedronGeometry(1, 0).attributes.position, a = chance(n + .1) * 6.28, tip = (chance(n + .2) - .5) * .9, long = 1 + chance(n + .4) * .6, Q = [], moved = new Map();
  for (let i = 0; i < g.count; i++) {
    const v = [g.getX(i), g.getY(i), g.getZ(i)], key = v.map((q) => q.toFixed(2)).join(); if (!moved.has(key)) moved.set(key, .72 + .5 * chance(n + moved.size * 1.7));
    const f = moved.get(key) * size * .62, u = v[0] * f * long, w = v[1] * f, h = v[2] * f * .75, t = u * Math.cos(tip) - h * Math.sin(tip), up = u * Math.sin(tip) + h * Math.cos(tip); Q.push(x + t * Math.cos(a) - w * Math.sin(a), z + up, -(y + t * Math.sin(a) + w * Math.cos(a)));
  }
  s.raw(Q, { c: ROCKS[Math.floor(chance(n + .6) * ROCKS.length)], r: .96, finish: FINISH.crag });
}
