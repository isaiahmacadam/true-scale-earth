// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hand-made ground that joins the land must follow it. A straight edge over a rise leaves a slit through which one sees the water below the
// city, as at both ends of the Kitsilano pool on 25 December 2026.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { KERB, Site } from '../src/world/site.js';

const hill = (x, y) => 2 + .6 * Math.sin(y / 27 * Math.PI) + .01 * x, land = () => ({ level: hill, ground: hill, surface: hill }), stone = { c: '#a9a69e' };
// the largest distance between the outer edge x = `at` and the land there, looked at every 10 cm
const off = (s, at) => { let worst = 0; for (const t of s.tiles) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (Math.abs(a[0] - at) > 1e-6 || Math.abs(b[0] - at) > 1e-6) continue; for (let k = 0; k <= 30; k++) { const y = a[1] + (b[1] - a[1]) * k / 30, z = a[2] + (b[2] - a[2]) * k / 30; worst = Math.max(worst, Math.abs(z - hill(at, y) - KERB)); } } return worst; };
const size = (s) => s.tiles.reduce((n, [a, b, c]) => n + ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2, 0);

test('the open end of a wide run follows the land, and the floor stays whole', () => {
  const s = new Site(land()); s.run([[[0, 0], [0, 27]], [[5, 0, 2.7], [5, 27, 2.7]]], stone); assert.ok(off(s, 0) < .02, `${off(s, 0)} m off`); assert.ok(Math.abs(size(s) - 135) < 1e-6); assert.ok(s.tiles.length < 40);
});
test('an open side along a run follows the land between two cross-sections', () => {
  const s = new Site(land()); s.run([[[0, 0], [5, 0, 2.7]], [[0, 27], [5, 27, 2.7]]], stone); assert.ok(off(s, 0) < .02, `${off(s, 0)} m off`); assert.ok(Math.abs(size(s) - 135) < 1e-6);
});
test('corners with a height of their own stay as they are given', () => {
  const s = new Site(land()), z = new Set(); s.run([[[0, 0, 3], [0, 27, 3]], [[5, 0, 3], [5, 27, 3]]], stone); for (const t of s.tiles) for (const k of [0, 1, 2]) z.add(t[k][2]); assert.deepEqual([...z], [3]); assert.equal(s.tiles.length, 4);
});
