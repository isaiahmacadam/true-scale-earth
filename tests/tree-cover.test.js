// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trees that hide trees: the first look at them, without light, goes along with them in everything and comes before all else that has holes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CLOSED, counted, cover, covered } from '../src/core/cover.js';
import { solidFirst } from '../src/core/order.js';
import { patch } from '../src/core/shared.js';
import { Pool } from '../src/world/scatter.js';

const leaf = () => patch(new THREE.MeshStandardMaterial({ alphaTest: .4 }), { key: 'leaf', fColor: 'if (diffuseColor.a < .1) discard;' });

test('it only asks whether a dot is closed: no light, no colour, and a little further back than the tree itself', () => {
  const m = leaf(), c = cover(m), std = THREE.ShaderLib.standard, s = { uniforms: {}, vertexShader: std.vertexShader, fragmentShader: std.fragmentShader }; c.onBeforeCompile(s);
  assert.equal(cover(m), c); assert.ok(!c.colorWrite && c.depthWrite); assert.match(s.fragmentShader, new RegExp(`diffuseColor\\.a <= ${CLOSED}\\) discard`)); assert.match(s.fragmentShader, /alphatest_fragment/); assert.doesNotMatch(s.fragmentShader, /lights_fragment_begin|fogDensity \*|opaque_fragment/);
  for (const t of [s.vertexShader, s.fragmentShader]) assert.equal(t.split('{').length, t.split('}').length); assert.match(s.vertexShader, /gl_Position\.z -= projectionMatrix\[3\]\[2\] \* 1e-3; \}$/); assert.notEqual(c.customProgramCacheKey(), m.customProgramCacheKey());
});
test('the soft edge of a blended tree never keeps out a tree behind it that is drawn later: how far away it is, its cover alone writes down', () => {
  const card = patch(new THREE.MeshStandardMaterial({ transparent: true }), { key: 'treecard' }), c = cover(card), copy = card.clone(); copy.depthWrite = true; cover(copy);
  assert.ok(!card.depthWrite && !copy.depthWrite && c.depthWrite); const solid = leaf(); cover(solid); assert.ok(solid.depthWrite);
});
test('where samples are counted, the first look shares them out and only what got one is coloured', () => {
  const std = THREE.ShaderLib.standard, text = (m) => { const s = { uniforms: {}, vertexShader: std.vertexShader, fragmentShader: std.fragmentShader }; m.onBeforeCompile(s); return s; };
  const card = counted(patch(new THREE.MeshStandardMaterial({ transparent: true }), { key: 'treecard' })), c = cover(card), own = text(card), first = text(c);
  assert.ok(c.alphaToCoverage && c.depthWrite && !c.colorWrite && c.depthFunc === THREE.LessEqualDepth, 'the first look: how much of a dot it covers says how many samples it takes');
  assert.ok(!card.transparent && !card.depthWrite && !card.alphaToCoverage && card.depthFunc === THREE.EqualDepth, 'the second: only where exactly this tree was written down');
  assert.match(first.fragmentShader, /gl_FragColor = vec4\(1\., 1\., 1\., diffuseColor\.a\); \}$/); assert.doesNotMatch(first.fragmentShader, /lights_fragment_begin|opaque_fragment/);
  assert.equal(first.vertexShader, own.vertexShader, 'a corner stands at the very same place in both, so nothing may be moved back here'); assert.match(own.vertexShader, /^invariant gl_Position;\n/);
  const plain = patch(new THREE.MeshStandardMaterial({ transparent: true }), { key: 'treecard' }); assert.notEqual(card.customProgramCacheKey(), plain.customProgramCacheKey()); assert.ok(!cover(plain).alphaToCoverage);
  const other = card.clone(); other.onBeforeCompile = card.onBeforeCompile; assert.ok(cover(other).alphaToCoverage && other.depthFunc === THREE.EqualDepth, 'also the woods on the other shores, across.js');
  const at = (o) => ({ groupOrder: 0, renderOrder: o.renderOrder, material: o.material, materialVariant: 0, z: 0, id: o.id }), ground = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()), tree = new THREE.Mesh(new THREE.BufferGeometry(), card); ground.renderOrder = 9; assert.equal([tree, ground].map(at).sort(solidFirst)[0].id, ground.id, 'after all that is solid');
});
test('it is there when the tree is, in the same number and at the same places, also after the list has grown', () => {
  const scene = new THREE.Scene(), p = new Pool(scene, new THREE.BoxGeometry(), leaf(), 200, { covers: true }), c = p.m.children[0]; for (let i = 0; i < 90; i++) p.put(i, 0, 0, 0); p.end();
  assert.equal(c.count, 90); assert.equal(c.instanceMatrix, p.m.instanceMatrix); assert.equal(c.geometry, p.m.geometry); assert.ok(c.visible && !c.castShadow); p.m.layers.mask = 0; assert.ok(!c.visible); p.m.layers.mask = 1; p.m.count = 0; assert.equal(c.count, 0);
  const other = leaf(); p.m.material = other; assert.equal(c.material, cover(other));
});
test('after the big walls, before all that has a colour, and the nearest group first', () => {
  const at = (o) => ({ groupOrder: 0, renderOrder: o.renderOrder, material: o.material, materialVariant: 0, z: 0, id: o.id }), mesh = (mat, order) => Object.assign(new THREE.Mesh(new THREE.BufferGeometry(), mat), { renderOrder: order });
  const wall = mesh(new THREE.MeshBasicMaterial(), 5), front = mesh(new THREE.MeshBasicMaterial(), -1000), sky = mesh(new THREE.MeshBasicMaterial(), 1000), far = covered(mesh(leaf(), 3.1)), near = covered(mesh(leaf(), 3.7)), list = [sky, far, near, near.children[0], far.children[0], wall, front].map(at).sort(solidFirst);
  assert.deepEqual(list.map((i) => i.id), [front, near.children[0], far.children[0], wall, far, near, sky].map((o) => o.id));
});
