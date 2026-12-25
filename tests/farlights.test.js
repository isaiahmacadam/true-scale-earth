// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street lights of the far shore: on dry land, outside the detailed city, in the same places on every visit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { farScene, lampsFar, wild } from '../src/world/far.js';

const N = 400, d = { h: new Uint8Array(N), xy: Float32Array.from({ length: N * 2 }, (_, i) => ((i * 7919) % 12000) - 6000) }, sea = (x, y) => (y > 3000 ? -5 : 20), city = (x, y, m) => Math.abs(x) < 1500 - m && Math.abs(y) < 1500 - m;
test('far lamps stand on land outside the detailed city, 8 m up', () => {
  const { at, n } = lampsFar(d, sea, city, 500); assert.equal(n, 500);
  for (let i = 0; i < n; i++) { const [x, up, z] = at.subarray(i * 3, i * 3 + 3); assert.equal(up, 28); assert.ok(-z <= 3000 && !city(x, -z, 0), `${x}, ${-z}`); }
});
test('far lamps are the same every time, and nothing hangs where there is no land', () => {
  assert.deepEqual(lampsFar(d, sea, city, 200).at, lampsFar(d, sea, city, 200).at); assert.equal(lampsFar(d, () => -1, city, 50).n, 0);
});
test('the far land reaches the edge of the city without sinking, and no part of it lies inside', () => {
  const n = 41, step = 200, half = 4000, row = Int16Array.from({ length: n * n }, (_, k) => k % n ? 0 : 3120), extent = [-1000, -700, 1400, 1300];      // flat land, 12 m up; two edges on a line of the grid, two between
  const { land } = farScene({ z: row, meta: { n, step, half }, h: new Uint8Array(1), xy: new Int16Array([-3000, 0]), size: new Uint16Array([10, 10]), a: new Uint8Array(1), g: new Uint16Array(1) }, { extent });
  const { position: p } = land.geometry.attributes, idx = land.geometry.index, v = (k) => [p.getX(k), -p.getZ(k), p.getY(k)];
  const up = (x, y) => { for (let i = 0; i < idx.count; i += 3) { const [a, b, c] = [0, 1, 2].map((e) => v(idx.getX(i + e))), w = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(w) < 1) continue; const s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / w, t = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / w; if (s >= 0 && t >= 0 && s + t <= 1) return a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]); } return null; };
  const [x0, y0, x1, y1] = extent; for (let f = .013; f < 1; f += .037) for (const [x, y, dx, dy] of [[x0, y0 + (y1 - y0) * f, -1, 0], [x1, y0 + (y1 - y0) * f, 1, 0], [x0 + (x1 - x0) * f, y0, 0, -1], [x0 + (x1 - x0) * f, y1, 0, 1]]) {
    for (const d of [1, 60, 150, 260]) { const z = up(x + dx * d, y + dy * d); assert.ok(z !== null && z > 8 && z < 12, `${d} m outside ${x.toFixed()}, ${y.toFixed()}: ${z}`); }
    const z = up(x - dx * 5, y - dy * 5); assert.ok(z === null, `inside at ${x.toFixed()}, ${y.toFixed()}: ${z}`);
  }
});
test('an island without a single mapped building is forest, one with a house on it and the mainland are not', () => {
  const n = 12, z = new Float32Array(n * n).fill(-5), near = new Float32Array(n * n), at = (i, j) => j * n + i; for (let j = 0; j < n; j++) for (const i of [0, 1, 2]) z[at(i, j)] = 20; near[at(1, 4)] = 90;
  for (const [i, j] of [[5, 5], [6, 5], [6, 6], [11, 0], [0, 0]]) z[at(i, j)] = 30; z[at(9, 9)] = z[at(9, 10)] = 12; near[at(9, 10)] = 60;
  assert.deepEqual([...wild(z, near, n)].sort((a, b) => a - b), [at(11, 0), at(5, 5), at(6, 5), at(6, 6)].sort((a, b) => a - b));
});
