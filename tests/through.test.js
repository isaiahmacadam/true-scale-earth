// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nothing comes up through what people walk on, and boulders on the shore look like broken stone, not like balls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { through } from '../tools/check-through.mjs'; import { propModels } from '../src/world/props.js'; import { Patches, levels } from '../src/city/patches.js';

test('a rock may not touch a deck, a post may stand on one and a tree may end below it', () => {
  assert.ok(through(0, 1.2, .9, true), 'a rock through the deck'); assert.ok(through(0, .85, .9, true), 'a rock that touches from below'); assert.ok(!through(0, .7, .9, true), 'a rock well below');
  assert.ok(!through(4, 12, 4.2, false), 'a lamp on the deck'); assert.ok(through(4, 12, 9, false), 'a lamp that ends above the bridge'); assert.ok(!through(4, 8, 9, false), 'a tree below the bridge');
});

test('two decks over one place are both found, in metres', () => {
  const p = new Patches(); for (const z of [3, 7.5]) p.add([-9, -9, z], [9, -9, z], [-9, 9, z + 1], true);
  assert.deepEqual(levels(p, -9, 0).map((h) => +h.toFixed(3)).sort(), [3.5, 8]); assert.deepEqual(levels(p, 8, 8), [], 'beside the triangle, in a square that it touches'); assert.deepEqual(levels(p, 99, 99), []);
});

test('boulders have flat faces of several greys, a dark foot, no hole above the ground and few triangles', () => {
  const all = propModels(); for (const name of ['rockSmall', 'rock', 'rockBig', 'riprap']) {
    const g = all[name], n = g.index.count / 3, C = g.attributes.color.array, P = g.attributes.position, N = g.attributes.normal, greys = new Set(); assert.ok(n <= 80, `${name} has ${n} triangles`);
    const edges = new Map(), key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(3)).join();
    for (let k = 0; k < g.index.count; k += 3) { const [a, b, c] = [0, 1, 2].map((q) => g.index.getX(k + q)); greys.add(C[a * 3].toFixed(3)); assert.ok(Math.abs(N.getX(a) - N.getX(b)) < 1e-4 && Math.abs(N.getY(a) - N.getY(c)) < 1e-4, 'a face that is not flat'); for (const [p, q] of [[a, b], [b, c], [c, a]]) { const e = [key(p), key(q)].sort().join('|'); if (key(p) !== key(q)) edges.set(e, [(edges.get(e)?.[0] || 0) + 1, Math.max(P.getY(p), P.getY(q))]); } }
    assert.ok(greys.size >= 4, `${name} has ${greys.size} colours`); for (const [e, [times, y]] of edges) assert.ok(times === 2 || y < 0, `${name} is open at ${e}`);
  }
});
