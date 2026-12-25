// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a hand-made floor meets the mapped ground, hem() lets the floor run on below its neighbour: no slit may show the sea.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js';

const KERB = .15, STONE = { c: '#999', r: .9 }, land = (level, ground = level) => ({ level, ground, path: null });
// the drawn triangles as [x, y, z] in the city's own places; `lay` draws a floor of 10 by 10 metres first
const triangles = (site) => { const g = site.kit.build(), p = g.attributes.position.array, n = g.index ? g.index.count : p.length / 3; return Array.from({ length: n / 3 }, (_, t) => [0, 1, 2].map((k) => { const v = (g.index ? g.index.array[t * 3 + k] : t * 3 + k) * 3; return [p[v], -p[v + 2], p[v + 1]]; })); };
function drawn(terrain, lay) { const [bare, whole] = [false, true].map((hem) => { const s = new Site(terrain); lay(s); if (hem) s.hem(); return triangles(s); }); return { all: whole, more: whole.length - bare.length }; }
const floor = (z) => (s) => s.ground([[0, 0, z], [10, 0, z], [10, 10, z], [0, 10, z]], STONE);
// the highest surface over a point
const top = (tris, x, y) => { let best = null; for (const [a, b, c] of tris) { const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-6) continue; const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / w, v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / w; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const z = a[2] * u + b[2] * v + c[2] * (1 - u - v); if (best === null || z > best) best = z; } return best; };

test('a floor runs on below the mapped ground on every side', () => {
  const { all } = drawn(land(() => 20), floor(20 + KERB));
  for (const [x, y] of [[5, -.1], [5, -.45], [10.1, 5], [5, 10.4], [-.3, 5]]) { const z = top(all, x, y); assert.ok(z !== null, `open at ${x}, ${y}`); assert.ok(z < 20 + KERB - .04, `${z} stands out of the ground at ${x}, ${y}`); }
  assert.ok(top(all, 5, -.3) < 20, 'where a street lies one kerb lower the strip stays below it too');
});
test('a small step up or down to the mapped ground gets a face', () => {
  for (const d of [-.4, .4]) {
    const { all } = drawn(land(() => 20), floor(20 + KERB + d)), faces = all.filter((t) => t.every((p) => Math.abs(p[1]) < 1e-4) && Math.max(...t.map((p) => p[2])) - Math.min(...t.map((p) => p[2])) > .3); assert.ok(faces.length >= 2, `no face for a step of ${d} m`);
    const [a, b, c] = faces[0], out = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); assert.ok(d > 0 ? out > 0 : out < 0, 'it is seen from the lower side');
  }
});
test('edges over water and high edges stay as they are', () => {
  assert.equal(drawn(land(() => 2, () => -1), floor(2 + KERB)).more, 0); assert.equal(drawn(land(() => 20), floor(23)).more, 0);
});
