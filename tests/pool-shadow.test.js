// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sun has two shadow maps, for what is near and what is farther. Small things go only into the one that shows their shadow.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pool } from '../src/world/scatter.js';
import { first, shadeSmall } from '../src/world/small.js';

const eye = new THREE.PerspectiveCamera(60, 1, .3, 900); eye.position.set(0, 2, 0); eye.lookAt(100, 2, 0); eye.updateMatrixWorld();      // looks east
const map = (x, half, from, to) => { const c = new THREE.OrthographicCamera(-half, half, half, -half, .5, 900); c.position.set(x + 200, 400, 0); c.lookAt(x, 0, 0); c.updateMatrixWorld(); return Object.assign(c, { from, to }); };
const near = map(20, 40, -Infinity, 46), far = map(100, 120, 42, 170);
const drawn = (pool, light) => { pool.m.onBeforeShadow(null, pool.m, eye, light); const n = pool.m.count; pool.m.onAfterShadow(); assert.equal(pool.m.count, pool.n); return n; };

test('a pool goes into the shadow map that shows one of its close items, and into no other', () => {
  const pool = new Pool(new THREE.Scene(), new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial(), 9), put = (...at) => { pool.begin(); for (const [x, ...o] of at) pool.put(x, 0, 0, 0, ...o); pool.end(); return [drawn(pool, near), drawn(pool, far)]; };
  assert.deepEqual(put([5], [300, 1, 1, 1, undefined, 0, false]), [1, 0], 'near the viewer, and one out of the shadow range');
  assert.deepEqual(put([90]), [0, 1], 'farther away'); assert.deepEqual(put([5], [100]), [2, 2], 'one of each'); assert.deepEqual(put([44]), [1, 1], 'where one map fades into the other');
  assert.deepEqual(put([36, 6, 6, 6]), [1, 1], 'something large near the border');
});

test('a part of the bike goes into the near map only', () => {
  const m = shadeSmall(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), 1.3), g = m.geometry; m.position.set(4, 0, 0); m.updateMatrixWorld();
  const range = (light) => { m.onBeforeShadow(null, m, eye, light, g); const { start, count } = g.drawRange; m.onAfterShadow(); assert.deepEqual({ ...g.drawRange }, { start: 0, count: 36 }); return [start, count]; }; assert.deepEqual(range(near), [0, 36]); assert.deepEqual(range(far), [1, -1]);
});

test('a shape of which nothing is drawn costs no call: three.js leaves out a range that ends before it starts', () => {
  const g = new THREE.BoxGeometry(); first(g, 0); assert.ok(g.drawRange.count < 0); first(g, 12); assert.deepEqual({ ...g.drawRange }, { start: 0, count: 12 });
});
