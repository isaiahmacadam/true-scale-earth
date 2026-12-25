// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { LIMIT, Look, places } from '../tools/check-from-above.mjs';

const N = 80, plate = (x0, y0, x1, y1, z) => [x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z], count = (map, f) => map.reduce((n, z) => n + (f(z) ? 1 : 0), 0);

test('straight from above a plate covers its own ground, and the higher one is seen', () => {
  const l = new Look(N, 0, null, 0); l.add(plate(10, 10, 20, 30, 5), 0, 0, l.solid); l.add(plate(10, 10, 20, 20, 3), 0, 0, l.solid);
  assert.equal(count(l.solid, (z) => Math.abs(z - 5) < 1e-4), 20 * 40); assert.equal(count(l.solid, (z) => z > -50), 20 * 40);
});
test('seen at an angle, what stands high lies further along the look on the plane of the sea', () => {
  const l = new Look(N, 0, Math.PI / 4, 0); l.add(plate(10, 10, 20, 20, 8), 0, 0, l.solid); const v = 30, row = [...l.solid.subarray(v * N, v * N + N)].map((z, u) => (z > 0 ? u / 2 : null)).filter((x) => x !== null);
  assert.equal(row[0], 18); assert.equal(row.at(-1), 27.5);
});
test('a wall that shows its back is not there', () => {
  const l = new Look(N, 0, null, 0), t = plate(10, 10, 20, 20, 5), back = [...t.slice(3, 6), ...t.slice(0, 3), ...t.slice(6, 9)]; l.add(back, 0, 0, l.solid, true); assert.equal(count(l.solid, (z) => z > -50), 0); assert.ok(count(l.behind, (z) => z > -50) > 100);
});
test('one place seen from many sides is one find, two far apart are two', () => {
  const f = (x, size) => ({ kind: 'gap', x, y: 0, size }), l = places([f(0, 2), f(3, 9), f(1, 4), f(0 + LIMIT.near * 3, 5)]); assert.deepEqual(l.map((p) => [p.size, p.looks]), [[9, 3], [5, 1]]);
});
