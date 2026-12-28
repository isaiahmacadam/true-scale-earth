// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sun has two shadow maps, for what is near and what is farther. Small things go only into the one that shows their shadow.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pool } from '../src/world/scatter.js';
import { dwindle, first, shadeNear, shadeSmall } from '../src/world/small.js';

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

test('a pool takes little room until it fills, loses nothing as it grows, and gives its old lists back', () => {
  const pool = new Pool(new THREE.Scene(), new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 5000), gone = []; assert.ok(pool.m.instanceMatrix.count < 50); pool.m.addEventListener('dispose', ({ target: m }) => gone.push(m.instanceMatrix, m.instanceColor));
  pool.begin(); for (let i = 0; i < 700; i++) assert.ok(pool.put(i, -i, 2, 0, 1, 1, 1, [i, 0, 0, 1], 0, i % 7 === 0)); pool.end(); assert.equal(pool.m.count, 700); assert.equal(pool.close, 100); const { instanceMatrix: { array: at, count }, instanceColor } = pool.m, xs = new Set(); assert.ok(count < 1100, `room for ${count}`);
  for (let i = 0; i < 700; i++) { const x = at[i * 16 + 12]; xs.add(x); assert.equal(at[i * 16 + 14], x); assert.equal(pool.g.attributes.tone.array[i * 4], x); assert.equal(x % 7 === 0, i < 100); } assert.equal(xs.size, 700);
  assert.equal(instanceColor, null); assert.ok(gone.length > 4 && !gone.includes(null) && !gone.includes(pool.m.instanceMatrix) && !gone.includes(pool.tone) && new Set(gone).size === gone.length, 'every old list once');
  const few = new Pool(new THREE.Scene(), new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 40); few.begin(); for (let i = 0; i < 60; i++) assert.equal(few.put(i, 0, 0, 0), i < 40); assert.equal(few.m.instanceMatrix.count, 40);
});

test('a part of the bike goes into the near map only', () => {
  const m = shadeSmall(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), 1.3), g = m.geometry; m.position.set(4, 0, 0); m.updateMatrixWorld();
  const range = (light) => { m.onBeforeShadow(null, m, eye, light, g); const { start, count } = g.drawRange; m.onAfterShadow(); assert.deepEqual({ ...g.drawRange }, { start: 0, count: 36 }); return [start, count]; }; assert.deepEqual(range(near), [0, 36]); assert.deepEqual(range(far), [1, -1]);
});

test('a shape of which nothing is drawn costs no call: three.js leaves out a range that ends before it starts', () => {
  const g = new THREE.BoxGeometry(); first(g, 0); assert.ok(g.drawRange.count < 0); first(g, 12); assert.deepEqual({ ...g.drawRange }, { start: 0, count: 12 });
});

test('quay rails keep their shadows until a nearby panel or closing post changes', async () => {
  const { Scatter } = await import('../src/world/scatter.js'), { Kept } = await import('../src/core/kept.js');
  const scatter = new Scatter(new THREE.Scene(), {}, {});
  for (const key of ['railBlack', 'railGrey', 'railWhite', 'railCable']) {
    const pool = scatter.pools[key].pools[0], m = pool.m;
    const kept = Object.assign(Object.create(Kept.prototype), { known: new WeakMap(), now: 0, still: [[m], []] });
    const fill = (x, end, close = true) => {
      pool.begin(); pool.put(x, 0, 1, 0, 1, 1, .8, [1, 1, 1, end], 0, close); pool.end();
    };
    fill(5, 1); assert.ok(m.customDepthMaterial && kept.calm(m), key);
    fill(5, 1); assert.equal(kept.moved().size, 0);
    fill(6, 1); assert.ok(kept.moved().has(m));
    fill(6, -1); assert.ok(kept.moved().has(m));
    fill(6, -1, false); assert.ok(kept.moved().has(m));
    fill(8, -1, false); assert.equal(kept.moved().size, 0);
  }
});

test('a smaller limit is honoured after a crowd has grown the buffers', () => {
  const p = new Pool(new THREE.Scene(), new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 24);
  for (const cap of [24, 216, 24, 60, 216]) {
    p.cap = cap; p.begin();
    for (let i = 0; i <= cap; i++) assert.equal(p.put(i, 0, 0, 0), i < cap);
    p.end(); assert.equal(p.m.count, cap);
  }
});

test('a gap between copies can contain an entire shadow map, but a corner inside it still casts', () => {
  const g = new THREE.BoxGeometry(2, 2, 2), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 2);
  m.position.x = 20; m.updateMatrixWorld();
  m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -70)); m.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, 70));
  m.computeBoundingBox(); shadeNear(dwindle(m, [{}, {}]));
  const shows = (light) => { m.onBeforeShadow(null, m, eye, light, g); const yes = g.drawRange.count > 0; m.onAfterShadow(); assert.equal(g.drawRange.count, 36); return yes; };
  assert.equal(shows(near), false); assert.equal(shows(far), true);
  m.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, 40.5)); m.computeBoundingBox(); assert.equal(shows(near), true);
});
