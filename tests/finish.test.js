// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { DEPTH, Finish } from '../src/world/finish.js';

test('how far away a dot is comes out right on every graphics card, also where distances can not be turned round', () => {
  const [, d, body] = DEPTH.match(/float far_\(float (\w+)\)\{ return (.+?); \}/), far = new Function(d, 'uZ', 'uLens', 'abs', 'max', `return ${body}`);
  for (const reversed of [true, false]) {
    const c = new THREE.PerspectiveCamera(66, 1.7, .06, 90000); c._reversedDepth = reversed; c.updateProjectionMatrix(); const P = c.projectionMatrix.elements, { uZ } = new Finish({ capabilities: { reversedDepthBuffer: reversed } }).u, lens = { z: P[10], w: P[14] };
    const at = (m) => { const q = new THREE.Vector4(0, 0, -m, 1).applyMatrix4(c.projectionMatrix), z = q.z / q.w; return far(reversed ? z : z * .5 + .5, { x: uZ.value.x, y: uZ.value.y }, lens, Math.abs, Math.max); };
    for (const m of [.1, 3, 30, 900, 20000]) assert.ok(Math.abs(at(m) - m) < m * 1e-3, `${m} m came out as ${at(m)}, turned round: ${reversed}`);
    assert.ok(far(reversed ? 0 : 1, { x: uZ.value.x, y: uZ.value.y }, lens, Math.abs, Math.max) > 6e4, 'the empty sky is behind everything');
  }
});
