// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Rain stays out of every covered place: what stands above is drawn from the sky, and each roof counts, clear glass too.
// Whether that works in the city itself is measured by tools/check-rain.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Shelter } from '../src/world/shelter.js';
import { Site } from '../src/world/site.js';

const at = (x, y, z) => ({ position: new THREE.Vector3(x, y, z) });
function make() {
  const scene = new THREE.Scene(), drawn = [], renderer = { shadowMap: { enabled: true, autoUpdate: true, render(lights, what) { if (this !== renderer.shadowMap) throw new Error('called without its owner'); const l = lights[0]; if (l?.shadow.needsUpdate) { l.shadow.map = { depthTexture: 'picture' }; l.shadow.needsUpdate = false; const list = []; what.traverseVisible((o) => { if (o.isMesh && o.castShadow) list.push([o.name, o.material.shadowSide]); }); drawn.push(list); } } } };
  const part = (name, more = {}, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); m.name = name; m.castShadow = cast; Object.assign(m.userData, more); scene.add(m); return m; };
  const roof = part('roof'), pane = part('pane', { roofing: true }, false), ground = part('ground', {}, false), tree = part('tree'); tree.customDepthMaterial = new THREE.MeshDepthMaterial();
  const on = { map: { value: null }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 }, wet: true, raining: () => on.wet }; new Shelter(renderer, scene, on);
  return { scene, renderer, drawn, on, roof, pane, ground, tree, frame: (c) => renderer.shadowMap.render([], scene, c) };
}

test('roofs and glass keep rain off, from both sides, trees and the ground do not, and everything is put back', () => {
  const w = make(); w.frame(at(10, 2, 10)); assert.deepEqual(w.drawn, [[['roof', THREE.DoubleSide], ['pane', THREE.DoubleSide]]]);
  assert.equal(w.on.map.value, 'picture'); assert.equal(w.on.on.value, 1); assert.deepEqual([w.roof, w.pane, w.ground, w.tree].map((m) => m.castShadow), [true, false, false, true]); assert.equal(w.roof.material.shadowSide, null);
});
test('the picture is taken only in the rain, and not again while you stand still', () => {
  const w = make(); w.on.wet = false; w.frame(at(0, 0, 0)); assert.equal(w.drawn.length, 0); w.on.wet = true; w.frame(at(0, 0, 0)); w.frame(at(1, 0, 0)); w.frame(at(9, 0, 0)); assert.equal(w.drawn.length, 1);
});
test('every pane that a model builds counts as a roof', () => {
  const s = new Site({ ground: () => 0, surface: () => 0 }); s.glass.box(4, .1, 4, { color: '#fff' }, 0, 5, 0); const panes = []; s.finish().traverse((o) => { if (o.isMesh && o.material.transparent) panes.push(o); });
  assert.ok(panes.length); assert.ok(panes.every((o) => o.userData.roofing));
});
