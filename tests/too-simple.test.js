// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { tooSimple } from '../tools/too-simple.mjs';

test('a picture waits while a building near it stands there in its shape for far away', () => {
  const whole = new THREE.BoxGeometry(2, 2, 2), scene = new THREE.Scene(), m = new THREE.Mesh(whole); whole.computeBoundingBox(); m.scale.setScalar(20); m.userData.whole = whole; scene.add(m, new THREE.Mesh(whole)); scene.updateMatrixWorld(); const inPage = (0, eval)(`(${tooSimple})`), at = (x) => inPage(scene, new THREE.Vector3(x, 0, 0), .001), far = (off) => { m.geometry = new THREE.BufferGeometry(); m.geometry.userData = { far: { off } }; };
  assert.equal(at(30), 0, 'the full shape'); far(2); assert.equal(at(0), 1, 'inside it'); assert.equal(at(30), 1); assert.equal(at(1900), 1, 'the simplest one, where only the first may stand'); assert.equal(at(2100), 0); far(.8); assert.equal(at(700), 1); assert.equal(at(900), 0);
});
