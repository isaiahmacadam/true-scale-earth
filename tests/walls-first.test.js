// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { Front } from '../src/core/front.js'; import { holes, solidFirst } from '../src/core/order.js'; import { facadeMaterial, groundMaterial } from '../src/core/materials.js'; import { Site } from '../src/world/site.js'; import { Kit } from '../src/world/kit.js';

const camera = new THREE.PerspectiveCamera(60, 2, .1, 5000); camera.position.y = 2; camera.updateMatrixWorld();
const house = (x, y, more) => { const s = new Site({ ground: () => 0, map: () => 0, z: () => 0 }); s.kit.box(20, 30, 20, { c: '#999' }, x, 15, -y); for (let i = 0; i < 9; i++) s.kit.box(1, .2, .2, { c: '#fff' }, x, i * 3, 10.1 - y); more?.(s); const g = s.finish(); scene.add(g); g.updateMatrixWorld(true); return g; }, scene = new THREE.Scene();
const drawn = (front) => { const out = []; front.onBeforeRender({ tall: 800, renderBufferDirect: (c, s, g, mat, m) => { assert.equal(mat.colorWrite, false); out.push([m, m._multiDrawCount ?? g.drawRange.count]); } }, scene, camera); return out; };

test('only big parts of near buildings in view are drawn ahead, without colour, and before anything else', () => {
  const front = new Front([]), near = house(0, 100), side = house(0, -100), far = house(0, 2000); for (const g of [near, side, far]) front.add(g); assert.equal(front.models.length, 3);
  const d = drawn(front); assert.deepEqual(d.map(([m]) => m.parent), [near]); assert.equal(d[0][1], 36, 'the box, without its nine sills');
  far.position.z += 1900; far.updateMatrixWorld(true); front.near = 5000; const edge = drawn(front).length; far.position.z -= 1300; far.updateMatrixWorld(true); assert.equal(drawn(front).length, edge - 1, 'a dot covers most of a metre there: it may stand in its simpler shape'); front.near = 800; near.visible = false; assert.equal(drawn(front).length, 0); near.visible = true; scene.remove(near); assert.equal(drawn(front).length, 0);
  const it = (m, order = 0) => ({ material: m, renderOrder: order, groupOrder: 0, materialVariant: 0, z: 0, id: 1 }); assert.ok(solidFirst(it(front.material, front.renderOrder), it(new THREE.MeshStandardMaterial())) < 0);
});
test('what has holes or lets light through never hides anything', () => {
  const front = new Front([]), g = house(0, 100, (s) => { s.lace.box(20, 1, 20, { c: '#333' }, 0, 31, -100); s.glass.box(20, 3, 20, { c: '#333' }, 0, 34, -100); }); front.add(g); assert.ok(g.children.length > 2); assert.equal(front.models.length, 1); assert.equal(holes(facadeMaterial()) || holes(groundMaterial()), false);
});
test('of the city\'s walls only the blocks close by are drawn ahead', () => {
  const shelf = { visible: true, layers: new THREE.Layers(), _multiDrawCount: 0, matrixWorld: new THREE.Matrix4(), modelViewMatrix: new THREE.Matrix4(), geometry: { drawRange: {} }, pieces: [50, 300, 1900], pick(c, wanted) { this._multiDrawCount = this.pieces.filter((z) => wanted({ box: new THREE.Box3(new THREE.Vector3(-9, 0, -z - 9), new THREE.Vector3(9, 9, -z)) })).length; } };
  const front = new Front([{ shelves: [shelf] }]); assert.deepEqual(drawn(front).map(([, n]) => n), [2]); front.near = 20; assert.equal(drawn(front).length, 0);
});
test('walls that this camera does not show are not drawn ahead either', () => {
  const shelf = { visible: true, layers: new THREE.Layers(), _multiDrawCount: 1, matrixWorld: new THREE.Matrix4(), modelViewMatrix: new THREE.Matrix4(), geometry: { drawRange: {} }, pick() {} }, front = new Front([{ shelves: [shelf] }]); assert.equal(drawn(front).length, 1);
  camera.layers.set(9); assert.equal(drawn(front).length, 0, 'the start draws a few things alone like this, see only() in core/warm.js. Their corners would never be connected'); camera.layers.set(0); shelf.layers.mask = 0; assert.equal(drawn(front).length, 0); shelf.layers.set(0); shelf.visible = false; assert.equal(drawn(front).length, 0);
});
test('a building that waits for its material hides nothing behind it', () => { const front = new Front([]), g = house(0, 100); front.add(g); assert.equal(drawn(front).length, 1); const m = front.models[0], was = m.layers.mask; m.layers.mask = 0; assert.equal(drawn(front).length, 0, 'the start keeps things back like this, see core/warm.js'); m.layers.mask = was; assert.equal(drawn(front).length, 1); });
test('a building that still waits for its full shape after a jump is left out here, and the picture goes on', () => {
  const front = new Front([]), g = house(0, 100); front.add(g); const [m] = front.models, whole = m.geometry, simple = new THREE.BufferGeometry(); simple.boundingSphere = whole.boundingSphere; simple.boundingBox = whole.boundingBox; simple.setIndex([0, 1, 2]);
  m.geometry = simple; assert.equal(drawn(front).length, 0, 'see world/packed.js'); m.geometry = whole; assert.equal(drawn(front).length, 1);
});
