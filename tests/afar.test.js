// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { Kit } from '../src/world/kit.js'; import { slim } from '../src/world/slim.js'; import { CELL, aside, simple } from '../src/world/afar.js'; import { dwindle, lighten, shadesBox } from '../src/world/small.js'; import * as THREE from 'three';

const shape = (make) => { const k = new Kit(); make(k); return slim(k.build()); };

test('from afar a tower with many ledges is a few triangles, as large as before', () => {
  const g = shape((k) => { k.box(20, 90, 20, { c: '#999' }, 0, 45, 0); for (let i = 0; i < 180; i++) k.box(20.2, .2, 20.2, { c: '#ccc' }, 0, .25 + i / 2, 0); }), s = simple(g), p = g.attributes.position;
  assert.ok(s.index.length < g.index.count * .6, `${s.index.length} of ${g.index.count}`);
  for (let a = 0; a < 3; a++) { const of = (P, n) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, P[i * 3 + a]); hi = Math.max(hi, P[i * 3 + a]); } return [lo, hi]; }, was = of(p.array, p.count), now = of(s.pos, s.pos.length / 3); assert.ok(Math.abs(was[0] - now[0]) <= CELL && Math.abs(was[1] - now[1]) <= CELL); }
});
test('from afar a truss keeps its thin bars', () => {
  const g = shape((k) => { for (let i = 0; i < 900; i++) k.box(9, .1, 9, { c: '#777' }, 80, i / 100, 0); for (let i = 0; i < 10; i++) k.rod([i * 5, 0, 0], [i * 5 + 5, 8, 0], .25, { c: '#555' }, 6); }); const p = simple(g).pos; for (let i = 0; i < 10; i++) for (const [x, y] of [[i * 5, 0], [i * 5 + 5, 8]]) assert.ok(p.some((_, q) => q % 3 === 0 && Math.hypot(p[q] - x, p[q + 1] - y) < .3), `end of bar ${i}`);
});
test('a large building keeps its simple shape behind the full one and changes over far away', () => {
  const g = shape((k) => { k.box(20, 90, 20, { c: '#999' }, 0, 45, 0); for (let i = 0; i < 180; i++) k.box(20.2, .2, 20.2, { c: '#ccc' }, 0, .25 + i / 2, 0); }), n = g.index.count, was = [...g.index.array]; aside(g); const { far } = g.userData;
  assert.equal(far.start, n); assert.equal(far.count, simple(shape((k) => { k.box(20, 90, 20, { c: '#999' }, 0, 45, 0); for (let i = 0; i < 180; i++) k.box(20.2, .2, 20.2, { c: '#ccc' }, 0, .25 + i / 2, 0); })).index.length); assert.equal(far.next.start, n + far.count); assert.ok(far.next.count < far.count * .6); assert.equal(g.index.count, n + far.count + far.next.count); assert.deepEqual([...g.index.array.subarray(0, n)], was);
  const m = lighten(new THREE.Mesh(g)), camera = new THREE.PerspectiveCamera(60, 2, .1, 1e5), r = { tall: 800 }, at = (z) => { camera.position.set(0, 45, z); camera.updateMatrixWorld(); m.onBeforeRender(r, null, camera, g); return [g.drawRange.start, g.drawRange.count]; };
  assert.deepEqual(at(20), [0, n]); assert.deepEqual(at(1000), [far.start, far.count]); assert.deepEqual(at(3000), [far.next.start, far.next.count]); m.onAfterShadow(); assert.deepEqual([g.drawRange.start, g.drawRange.count], [0, n]);
});
test('a shadow beyond the end of its map is not drawn, one in the corner of the picture is', () => {
  const camera = new THREE.PerspectiveCamera(60, 2, .1, 1000), light = new THREE.Camera(); light.rotation.x = -Math.PI / 2; light.updateMatrixWorld(); light.to = 90; camera.updateMatrixWorld();      // the sun straight above
  const at = (x, z) => new THREE.Box3(new THREE.Vector3(x - 1, -1, z - 1), new THREE.Vector3(x + 1, 1, z + 1)), corner = 90 * Math.tan(Math.PI / 6) * 2;
  assert.ok(shadesBox(at(0, -85), camera, light)); assert.ok(shadesBox(at(corner - 2, -88), camera, light)); assert.ok(!shadesBox(at(0, -185), camera, light)); delete light.to; assert.ok(shadesBox(at(0, -185), camera, light));
});
test('many small copies are left out only where even the nearest is less than half a dot', () => {
  const g = new THREE.BoxGeometry(2, 2, 2), m = new THREE.InstancedMesh(g, null, 2); m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -100)); m.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, -9000)); m.computeBoundingBox(); dwindle(m, [{}, { s: 1.5 }]);
  const camera = new THREE.PerspectiveCamera(60, 2, .1, 1e5), r = { tall: 800, domElement: { height: 800 } }, drawn = (z) => { camera.position.z = z; camera.updateMatrixWorld(); m.onBeforeRender(r, null, camera, g); return g.drawRange.count > 0; };
  assert.ok(drawn(0)); assert.ok(drawn(3500)); assert.ok(!drawn(9000));
});
