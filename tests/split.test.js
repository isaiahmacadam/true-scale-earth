// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { Kit } from '../src/world/kit.js'; import { split } from '../src/world/split.js'; import { pack, REACH } from '../src/world/slim.js';

const row = (n, step, fine = 40) => { const k = new Kit(); for (let i = 0; i < n; i++) k.ball(1 + i % 3, { c: '#888' }, i * step, 5, i % 2 * 30, fine).box(.2, .2, .2, { c: '#444' }, i * step, 9, 0); return k.build(); };
const triangles = (g, mesh = new THREE.Mesh(g)) => { mesh.updateMatrixWorld(); const v = new THREE.Vector3(), out = []; for (let i = 0; i < g.index.count; i += 3) out.push([0, 1, 2].map((k) => v.fromBufferAttribute(g.attributes.position, g.index.array[i + k]).applyMatrix4(mesh.matrixWorld).toArray())); return out; };

test('a shape of ordinary size stays in one piece', () => { const g = row(20, 10); assert.equal(split(g)[0], g); assert.equal(split(g).length, 1); });

test('a shape with too many corners is cut into few pieces, and every triangle is in one of them', () => {
  const g = row(100, 4), all = split(g); assert.ok(g.attributes.position.count > 65535); assert.equal(all.length, Math.ceil(g.attributes.position.count / 65532));
  const key = (t) => t.flat().join(); assert.deepEqual(all.flatMap((p) => triangles(p).map(key)).sort(), triangles(g).map(key).sort());
  for (const p of all) { assert.ok(p.index.array instanceof Uint16Array && p.attributes.position.count <= 65535); const s = p.userData.steps; assert.equal(s.at(-1)[1], p.index.count); for (let i = 1; i < s.length; i++) assert.ok(s[i][0] < s[i - 1][0] && s[i][1] > s[i - 1][1], 'the largest parts first'); }
});

test('the pieces of a long shape are short, and corners they share land on the same spot', () => {
  const g = new Kit().loft(Array.from({ length: 1501 }, (_, i) => Array.from({ length: 60 }, (_, j) => [i + .013 * j, j * .37, 7.3 + Math.sin(i / 90 + j)])), { c: '#777' }).build(), all = split(g); assert.ok(all.length >= 4 && all.length <= 5);
  const seen = new Map(); let shared = 0;
  for (const p of all) {
    const was = p.attributes.position.array.slice(), m = pack(new THREE.Mesh(p)); m.updateMatrixWorld(); assert.ok(m.geometry.attributes.position.array instanceof Int16Array, 'places in 8 bytes'); const v = new THREE.Vector3();
    for (let i = 0; i < m.geometry.attributes.position.count; i++) { const k = `${was[i * 3]},${was[i * 3 + 1]},${was[i * 3 + 2]}`; v.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld); assert.ok(v.distanceTo(new THREE.Vector3(...was.slice(i * 3, i * 3 + 3))) < .012); if (seen.has(k)) { shared++; assert.ok(seen.get(k).distanceTo(v) < 1e-6, 'no gap'); } else seen.set(k, v.clone()); }
  }
  assert.ok(shared >= 120); assert.ok(REACH <= 500);
});

test('a single triangle longer than a piece leaves the shape whole', () => { const g = row(100, 4); const p = g.attributes.position; p.setX(0, REACH * 3); assert.equal(split(g)[0], g); });
