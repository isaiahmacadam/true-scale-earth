// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { corners } from './glsl.js';
import { facadeMaterial } from '../src/core/materials.js';
import { Boxes } from '../src/world/blocks.js';

test('a raised box shows its underside from below and its roof from above, with ten triangles', () => {
  const boxes = { at: [3, 20, 7, .42], dim: [9, 11, 4, -12], sty: [1, 0, 1, 2], tint: [121, 120, 119, 0], lid: [108, 109, 110, 255] };
  const g = new Boxes(new THREE.Scene()).mesh([{ boxes, at: [0, 0] }]).geometry;
  assert.equal(g.index.count, 30);
  // corners() normally gets the shape from a Pool. Here all vertices use the same instance.
  for (const key in boxes) g.setAttribute(key, new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => boxes[key]).flat(), 4));
  const m = new THREE.InstancedMesh(g, facadeMaterial(true), 1), run = corners({ m, g });
  for (const y of [1.7, 60]) {
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, y, 0));
    const v = (i) => run(0, g.index.getX(i)).sub(new THREE.Vector3(0, y, 0));
    let area = 0;
    for (let i = 0; i < g.index.count; i += 3) {
      const a = v(i), b = v(i + 1), c = v(i + 2);
      if (a.y !== b.y || a.y !== c.y) continue;
      assert.ok(Math.abs(a.y - (y < 20 ? 20 : 31)) < .001);
      area += b.sub(a).cross(c.sub(a)).y / 2;
    }
    assert.ok(Math.abs(area - (y < 20 ? -36 : 36)) < .001, 'the visible side covers the entire horizontal face');
  }
});

test('a row of distant houses can miss the picture even when its sphere reaches it, and comes back on turning', () => {
  const boxes = { at: [0, 0, 0, 0], dim: [2, 3, 2, 0], sty: [0, 0, 0, 0], tint: [0, 0, 0, 0], lid: [0, 0, 0, 0] };
  const m = new Boxes(new THREE.Scene()).mesh([10, 110].map((y) => ({ boxes, at: [30, y] })));
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 150);
  const count = () => { camera.updateMatrixWorld(); m.onBeforeRender(null, null, camera, m.geometry); return m.geometry.instanceCount; };
  assert.equal(count(), 0); camera.position.x = 30; assert.equal(count(), 2);
});
