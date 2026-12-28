import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Pool } from '../src/world/scatter.js'; import { Views } from '../src/world/views.js';

const setup = (n, detail = 24, cast = true) => { const scene = new THREE.Scene(), p = new Pool(scene, new THREE.SphereGeometry(1, detail, 16), new THREE.MeshBasicMaterial(), 400, { cast }), camera = new THREE.PerspectiveCamera(60, 2, .1, 1000); camera.position.set(0, 2, 0); camera.lookAt(50, 2, 0); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); p.begin(); for (let i = 0; i < n; i++) p.put(Math.cos(i / n * 6.2832) * 50, Math.sin(i / n * 6.2832) * 50, 0, 0, 1, 1, 1, [i, 0, 0, 1]); p.end(); return { scene, p, camera, v: new Views(scene) }; };
test('of a list with many triangles only what lies in the picture is drawn, and all of it stays for the shadows', () => {
  const { p, camera, v } = setup(100); v.update(camera); const { m } = v.views.get(p); assert.equal(p.m.count, 0); assert.ok(m.count > 20 && m.count < 40, `${m.count} of 100`); assert.equal(p.n, 100); p.m.onAfterShadow(); assert.equal(p.m.count, 0); Pool.all.length = 0;
});
test('a boat that rocks, or a list that is put together anew, is seen on the next picture', () => {
  const { p, camera, v } = setup(100); v.update(camera); const { m } = v.views.get(p), at = m.instanceMatrix.array; assert.equal(at[13], 0); p.m.instanceMatrix.array[13] = .4; v.update(camera); assert.equal(at[13], 0); p.m.instanceMatrix.needsUpdate = true; v.update(camera); assert.ok(Math.abs(at[13] - .4) < 1e-6);
  p.begin(); p.put(50, 0, 0, 0); p.end(); v.update(camera); assert.equal(m.count, 1); p.begin(); p.end(); v.update(camera); assert.equal(m.visible, false); Pool.all.length = 0;
});
test('a short list stays as it is, and one that only throws shadows shows nothing', () => { const { p, camera, v } = setup(3, 8); v.update(camera); assert.equal(p.m.count, 3); assert.equal(v.views.size, 0); const b = setup(100); b.v.update(b.camera); b.p.shadow = () => {}; b.v.update(b.camera); assert.equal(b.v.views.get(b.p).m.visible, false); Pool.all.length = 0; });
test('a full list that nothing draws is not in the scene, so that it is not sent to the graphics card, and comes back in the end', () => {
  for (const cast of [true, false]) { const { scene, p, camera, v } = setup(100, 24, cast); v.update(camera); const { m } = v.views.get(p); assert.equal(scene.children.includes(p.m), cast); assert.ok(m.visible && m.count > 20); p.begin(); p.end(); v.update(camera); assert.equal(m.visible, false); v.end(); assert.ok(scene.children.includes(p.m) && !scene.children.includes(m)); Pool.all.length = 0; }
});
test('a list that begins to throw shadows when the graphics level changes is back in the scene for them, also on Ultra, where it does nothing else', () => {
  for (const ultra of [false, true]) { const { scene, p, camera, v } = setup(100, 24, false), there = () => scene.children.filter((m) => m === p.m).length; v.update(camera); assert.equal(there(), 0); p.m.castShadow = true; if (ultra) p.shadow = () => {}; v.update(camera); v.update(camera); assert.equal(there(), 1); p.m.castShadow = false; p.shadow = null; v.update(camera); assert.equal(there(), 0); v.end(); assert.equal(there(), 1); Pool.all.length = 0; }
});

test('a lone boat outside the picture still casts into a shadow map that sees it', async (t) => {
  const { Fleet } = await import('../src/world/fleet.js');
  const boats = [-40, 0, 0, 28, 6.5, 2, 40, 0, 0, 28, 6.5, 2];
  const scene = new THREE.Scene(), views = new Views(scene), fleet = new Fleet(scene, { seaLevel: 0, boats });
  await fleet.ready;
  t.after(() => { views.end(); Pool.all.length = 0; });
  const eye = new THREE.PerspectiveCamera(45, 2, .06, 500), light = new THREE.OrthographicCamera(-30, 30, 30, -30, .1, 200);
  eye.lookAt(40, 0, 0); light.position.set(-40, 60, 1); light.lookAt(-40, 0, 0);
  const cone = (c) => { c.updateMatrixWorld(); return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); };
  const picture = cone(eye), shade = cone(light), sees = (m, f) => m.visible && (!m.frustumCulled || m.intersectsFrustum(f));
  const shown = (p) => { const m = views.views.get(p)?.m || p.m; return m.count > 0 && sees(m, picture); };
  for (const p of fleet.near) { p.begin(); p.put(-40, 0, 0, .4); p.end(); }
  views.update(eye);
  for (const p of fleet.near) {
    const { m } = p;
    assert.ok(!shown(p), 'behind the viewer');
    assert.ok(sees(m, shade));
    m.onBeforeShadow(null, m, eye, light); assert.equal(m.count, 1); m.onAfterShadow();
    m.instanceMatrix.array[12] = 40; m.instanceMatrix.needsUpdate = true;
  }
  views.update(eye);
  for (const p of fleet.near) assert.ok(shown(p), 'the boat moved into view');

  // With two yachts Views makes a separate list for the picture. The original
  // list has a count of zero until the shadow pass asks for both boats.
  fleet.update(0, 0);
  views.update(eye);
  const pair = fleet.near[fleet.model[0]], { m } = pair;
  assert.ok(shown(pair) && sees(m, shade));
  m.onBeforeShadow(null, m, eye, light); assert.equal(m.count, 2); m.onAfterShadow();
  assert.equal(m.count, 0);
});
