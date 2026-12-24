// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Many copies with a simpler shape: near they are drawn whole, from afar simply, and their shadow always comes from a simple one.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { Kit } from '../src/world/kit.js'; import { U } from '../src/core/shared.js';

const ball = (r, n) => new Kit().add(new THREE.IcosahedronGeometry(r, n), { c: '#456', r: 1 }).build();
test('a shrub is drawn with 80 triangles near, 20 from afar, and 20 for its shadow', () => {
  const s = new Site({ ground: () => 0 }); s.instances(ball(.85, 1), [{ x: 0, y: 0, z: 1 }, { x: 3, y: 0, z: 1 }]).simpler(ball(.93, 0), [0, 0]); const g = s.finish(), m = g.children.find((o) => o.isInstancedMesh), geo = m.geometry; g.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera(60, 1, .1, 4000); camera.position.set(0, 2, 10); camera.updateMatrixWorld(); const sun = new THREE.OrthographicCamera(-60, 60, 60, -60, 0, 200); sun.position.set(20, 40, 10); sun.lookAt(0, 0, 0); sun.updateMatrixWorld(); U.uSunFar.value = 170;
  const reach = (first, last) => { const P = geo.attributes.position, I = geo.index.array; let r = 0; for (let i = first; i < last; i++) r = Math.max(r, Math.hypot(P.getX(I[i]), P.getY(I[i]), P.getZ(I[i]))); return r; };
  const screen = { domElement: { height: 900 } }, seen = (x) => { for (const f of s.moving) f(.1, { x, y: 0 }); m.onBeforeRender(screen, null, camera, geo); return { ...geo.drawRange }; };
  const near = seen(0), far = seen(500); assert.equal(near.count, 240); assert.equal(near.start, 0); assert.equal(far.count, 60); assert.ok(Math.abs(reach(far.start, far.start + 60) - .93) < .01);
  seen(0); m.onBeforeShadow(screen, m, camera, sun, geo); const dark = { ...geo.drawRange }; assert.equal(dark.count, 60); assert.ok(reach(dark.start, dark.start + 60) < .9, 'smaller than what is seen, so that it lies in no shadow of its own');
  m.onAfterShadow(); assert.equal(seen(0).count, 240, 'whole again after the shadow'); assert.equal(geo.attributes.tone.count, 2);
  camera.position.set(0, 2, 3e5); camera.updateMatrixWorld(); assert.ok(seen(0).count <= 0, 'nothing where a shrub is far less than a dot');
});
