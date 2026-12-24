// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Flowers in the lawns, and the ground they stand on: no crack is left between a lawn and the path beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { foot } from '../src/city/foot.js';
import { Daffodils, out } from '../src/world/blooms.js';
import { lawnFlowers } from '../src/world/turf.js';
import { around } from './world.js';

const X = -1636, Y = 484, places = JSON.parse(readFileSync(new URL('../cities/vancouver/flowers.json', import.meta.url))), { T, city } = await around({ x: X, y: Y }, [], 120), GRASS = [2, 10];

test('no crack shows between a lawn and the path beside it', () => {
  const tris = []; for (const t of city.tiles.values()) { const { pos: P, idx: I, mat: M, nor: N } = t.ground; for (let q = 0; q < I.length; q += 3) { const c = [0, 1, 2].map((e) => [t.x + P[I[q + e] * 3], t.y - P[I[q + e] * 3 + 2]]); if (Math.abs(N[I[q] * 4 + 1]) > 40 && c.some(([x, y]) => Math.hypot(x - X, y - Y) < 30)) tris.push([M[I[q] * 4], c]); } }
  const inside = (x, y) => tris.some(([, [a, b, c]]) => { const s = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), u = s(a, b), v = s(b, c), w = s(c, a); return u >= -1e-7 && v >= -1e-7 && w >= -1e-7 || u <= 1e-7 && v <= 1e-7 && w <= 1e-7; });
  let seen = 0; for (const [m, c] of tris) if (m === 3) for (let e = 0; e < 3; e++) { const [a, b] = [c[e], c[(e + 1) % 3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; for (const t of [.2, .5, .8]) for (const o of [-.003, .003]) { const x = a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) / l * o, y = a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) / l * o; if (Math.hypot(x - X, y - Y) > 22) continue; seen++; assert.ok(inside(x, y), `a crack at ${x.toFixed(3)}, ${y.toFixed(3)}`); } }
  assert.ok(seen > 300, `${seen} places looked at`);
});
test('daffodils stand on lawns only, at their height, and only in spring', () => {
  const d = new Daffodils(new THREE.Scene(), city, T, places), put = []; for (const pool of [d.full, d.bare]) pool.put = (dist, x, y, z) => put.push([x, y, z, pool === d.full]);
  d.update(X, Y, 7, 70); assert.ok(put.length > 60, `${put.length} clumps`); for (const [x, y, z] of put) { assert.ok(GRASS.includes(foot(city.tiles, city.man, x, y)), `on ${foot(city.tiles, city.man, x, y)}`); assert.ok(Math.abs(z - T.ground(x, y) - .14) < .01); }
  assert.ok(put.every((p) => p[3])); put.length = 0; d.update(X, Y, 7, 220); assert.equal(put.length, 0); d.update(X, Y, 7, 128); assert.ok(put.length && put.every((p) => !p[3]), 'only leaves are left in May');
  assert.ok(out(29).flowers > 0 && out(20).flowers === 0 && out(71).flowers === 1);
});
test('every place with daffodils says where it is known from', () => { for (const p of places.daffodils) assert.ok(p.source || p.guess, p.name); });
test('daisies are out in May, clover in July, and hardly anything in January', () => { assert.equal(lawnFlowers(128)[0], 1); assert.equal(lawnFlowers(200)[2], 1); assert.ok(lawnFlowers(15).every((v) => v === 0)); });
