// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { SOLID, holes, solidFirst } from '../src/core/order.js'; import { patch } from '../src/core/shared.js'; import { facadeMaterial, paintMaterial, groundMaterial } from '../src/core/materials.js'; import { waterMaterial } from '../src/world/water.js'; import { Front } from '../src/core/front.js'; import { shopMaterial } from '../src/world/shops.js';

test('what has holes is drawn after what has none, and the sky last, so that nothing behind a wall is coloured', () => {
  const solid = patch(new THREE.MeshStandardMaterial(), { fColor: 'gloss = .5;' }), cut = patch(new THREE.MeshStandardMaterial(), { fColor: 'if (vW.y < 0.) discard;' }), sky = new THREE.ShaderMaterial(); let id = 0;
  const it = (name, material, renderOrder = 0, z = 0) => ({ name, material, renderOrder, z, groupOrder: 0, materialVariant: 0, id: id++ }), names = (l) => l.sort(solidFirst).map((i) => i.name).join(' ');
  assert.equal(names([it('sky', sky, 1000), it('fence', cut), it('ground', solid, 1), it('water', waterMaterial('sea')), it('wall far', solid, 0, 9), it('wall near', solid, 0, 2)]), 'wall near wall far ground fence water sky');
});
test('materials know by themselves whether they have holes', () => {
  for (const kind of ['sea', 'fine', 'lake']) assert.equal(holes(waterMaterial(kind)), true); assert.equal(holes(paintMaterial()), true); assert.equal(holes(groundMaterial()), false);
});
test('walls and ground are compared in another way than what comes before and after them, or Macs and iPhones colour what is hidden', () => {
  for (const m of [groundMaterial(), facadeMaterial(), facadeMaterial(true)]) { assert.equal(m.depthFunc, SOLID.depthFunc); assert.equal(holes(m), false); }
  assert.equal(waterMaterial('fine').depthFunc, SOLID.depthFunc); const front = new Front([]); for (const m of [front.material, front.both, paintMaterial(), waterMaterial('sea'), waterMaterial('lake'), shopMaterial(), new THREE.MeshStandardMaterial()]) assert.notEqual(m.depthFunc, SOLID.depthFunc);
});
