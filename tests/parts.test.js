// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Site } from '../src/world/site.js';
import * as clock from '../cities/vancouver/models/steam-clock.js';

test('a moving part that hangs in a group stays there when the model is finished', () => {
  const s = new Site({ ground: () => 5 }), m = s.part((k) => k.box(1, 1, 1)), g = new THREE.Group(); g.position.set(100, 5, -200); g.add(m); s.extra.push(g);
  const all = s.finish(); all.updateMatrixWorld(true); assert.equal(m.parent, g); assert.deepEqual(m.getWorldPosition(new THREE.Vector3()).toArray(), [100, 5, -200]);
});

test('every part of the steam clock, its hands too, is at the clock', () => {
  const s = new Site({ ground: () => 5, level: () => 5 }); clock.build(s); const all = s.finish(), box = new THREE.Box3(); all.updateMatrixWorld(true);
  all.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const c = box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(new THREE.Vector3()); assert.ok(Math.hypot(c.x - clock.at.x, -c.z - clock.at.y) < 1.5, `a part lies at ${c.x.toFixed(1)}, ${(-c.z).toFixed(1)}`); });
});
