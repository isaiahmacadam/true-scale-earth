// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { U } from '../src/core/shared.js';
import { build } from '../cities/vancouver/models/granville-clock.js';

const site = () => { const s = new Site({ height: () => 32.65, level: () => 32.65, ground: () => 32.65 }); build(s); return s; };
const tubes = (o) => o.geometry?.attributes.beat;
function colour(mesh, i) {
  const { beat, look } = mesh.geometry.attributes;
  assert.equal(beat.getW(i), 0, 'undyed glass'); assert.equal(mesh.material.uniforms.uNight, U.uNight);
  assert.equal(mesh.material.uniforms.uDay.value, 1, 'pale glass by day');
  assert.ok(look.getW(i) > 0 && look.getW(i) < 1);
  assert.ok(Math.abs(look.getX(i) - look.getZ(i)) > .8);
  return look.getX(i) > look.getZ(i) ? 'red' : 'blue';
}

test('each dial has four blue and eight orange-red boxes, all in one drawing', () => {
  const s = site(); whole(s);
  const fixed = s.extra.filter(tubes); assert.equal(fixed.length, 1);
  const { index } = fixed[0].geometry, box = 4 * 6;      // four edges of two triangles each
  assert.equal(index.count, 4 * 12 * box);
  for (let i = 0; i < index.count; i++) assert.equal(colour(fixed[0], index.getX(i)), Math.floor(i / box) % 3 ? 'red' : 'blue');
});

test('the two colours turn with the metal of each hand, even when the hands cross', () => {
  const s = site(), clock = s.extra.find((o) => o.children.some(tubes)); assert.ok(clock);
  const lights = clock.children.filter(tubes), plates = clock.children.filter((o) => !tubes(o)); assert.equal(lights.length, 2);
  for (const [j, light] of lights.entries()) {
    assert.equal(light.count, 4); assert.equal(light.instanceMatrix, plates[j].instanceMatrix);
    const colours = Array.from({ length: light.geometry.attributes.position.count }, (_, i) => colour(light, i));
    assert.deepEqual(new Set(colours), new Set(['red', 'blue']));
  }
  for (const hour of [3.25, 12, 18.5]) {
    for (const move of s.moving) move(.016, { x: 160, y: -291, hour });
    assert.ok(clock.visible);
    for (const [j, light] of lights.entries()) for (let i = 0; i < light.count; i++) {
      const m = new THREE.Matrix4(); light.getMatrixAt(i, m);
      const hand = new THREE.Vector3(0, 1, 0).transformDirection(m), normal = new THREE.Vector3(0, 0, 1).transformDirection(m);
      const right = new THREE.Vector3(0, 1, 0).cross(normal), angle = hour * 2 * Math.PI / (j ? 1 : 12);
      assert.ok(Math.abs(hand.y - Math.cos(angle)) < 1e-5 && Math.abs(hand.dot(right) - Math.sin(angle)) < 1e-5);
    }
  }
});

test('the red light reaches the stone moulding above the dials', () => {
  const s = site(); whole(s);
  const { position, color } = s.extra.find((o) => o.renderOrder === 2 && o.material?.isMeshBasicMaterial).geometry.attributes;
  let peak = 0;
  for (let i = 0; i < position.count; i++) if (position.getY(i) > 101.5) peak = Math.max(peak, color.getX(i) - color.getZ(i));
  assert.ok(peak > .01, String(peak));
});
