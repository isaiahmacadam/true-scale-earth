// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// While a tile is missing a coarse piece of land stands in for it, and only then.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { standIn } from '../src/world/standin.js';

const man = { tile: 400, extent: [0, 0, 800, 400], seaLevel: .35, parks: [[0, 0, 400, 0, 400, 400, 0, 400]] }, index = [[200, 200], [600, 200]].map(([cx, cy], i) => ({ id: `${i}_0`, cx, cy }));
const terrain = { ground: (x) => (x < 700 ? 20 : -7) }, make = (tiles = new Map()) => standIn(man, { index, tiles }, terrain, new THREE.MeshBasicMaterial());
const used = (m) => new Set(m.geometry.index.array).size;
const place = (m, i) => new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld);

test('land stands in for a missing tile, below the real ground, and water stays water', () => {
  const [m] = make().children, n = m.geometry.attributes.position.count; m.updateMatrixWorld(); let low = 0, wet = 0;
  for (let i = 0; i < n; i++) { const p = place(m, i); if (p.x < 700) { assert.ok(p.y < 20 && p.y > 15); low++; } else { assert.ok(p.y < man.seaLevel); wet++; } } assert.ok(low && wet);
  const up = new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.normal, 5), long = up.length(); assert.ok(up.normalize().y > .9); assert.ok(Math.abs(long - .5) < .01, `a park says ${long}`);      // half as long: nothing is built there
});
test('it goes when the tile arrives and comes back when the tile is dropped', () => {
  const g = make(), [m] = g.children, all = used(m), { show } = g.userData; show('0_0', false); assert.ok(used(m) < all); show('1_0', false); assert.equal(m.visible, false); show('1_0', false); show('0_0', true); assert.equal(m.visible, true); show('1_0', true); assert.equal(used(m), all); show('9_9', false); assert.equal(used(m), all);
});
test('tiles that are already there need nothing', () => { assert.equal(make(new Map([['0_0', 1], ['1_0', 1]])).children[0].visible, false); });
test('a large city goes into a few shapes, and each tile is where it belongs and goes by itself', () => {
  const tiles = Array.from({ length: 300 }, (_, i) => ({ id: `${i}`, cx: i % 20 * 400 + 200, cy: Math.floor(i / 20) * 400 + 200 })), g = standIn({ ...man, extent: [0, 0, 8000, 6000] }, { index: tiles, tiles: new Map() }, { ground: (x, y) => 5 + x / 100 + y / 50 }, new THREE.MeshBasicMaterial());
  g.updateMatrixWorld(); assert.equal(g.children.length, 2); for (const m of g.children) { const { count } = m.geometry.attributes.position; assert.ok(count <= 65536); for (let i = 0; i < count; i += 97) { const p = place(m, i), z = 5 + p.x / 100 - p.z / 50; assert.ok(p.y < z - 1 && p.y > z - 1.4, `${p.x}, ${p.z}`); } }
  const [a, b] = g.children.map(used); g.userData.show('299', false); assert.equal(used(g.children[0]), a); assert.ok(used(g.children[1]) < b);
});
