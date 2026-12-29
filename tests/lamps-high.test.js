// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// From high up all street lamps are one drawing instead of one for every tile: the same points, and never both at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Lamps } from '../src/world/lamps.js';
import { U } from '../src/core/shared.js';

test('a tile takes its lamps and reflections with it, and lights the city map only once', async (t) => {
  const scene = new THREE.Scene(), draws = [], r = { getRenderTarget() {}, setRenderTarget() {}, getClearColor() {}, getClearAlpha() {}, setClearColor() {}, clear() {}, render(s) { draws.push(s.children[0].geometry.attributes.lamp.count); } };
  const l = new Lamps(r, scene, { extent: [0, 0, 800, 400], seaLevel: 0 }, { ground: () => -1 });
  const night = U.uNight.value, map = U.uLamps.value;
  t.after(() => { U.uNight.value = night; U.uLamps.value = map; l.rt?.dispose(); });
  function visit(ref, x) {
    const group = new THREE.Group(); scene.add(group);
    l.addTile({ ref, group, at: [x, 0], objs: [x, 100, 3, 0, 8] });
    return group;
  }
  const a = {}, b = {};
  U.uNight.value = 0;
  for (let i = 0; i < 12; i++) scene.remove(visit(a, 100));
  const first = visit(a, 100); await l.paths;
  assert.deepEqual([l.bulbs.length, l.halos.length, l.list.length, l.waits.length], [1, 1, 2, 1]);
  l.gather(); const x = l.all.geometry.attributes.position.getX(0);
  U.uNight.value = 1; l.pour(); scene.remove(first);
  const other = visit(b, 500); await l.paths; l.pour(); l.gather();
  assert.equal(l.all.geometry.attributes.position.getX(0), x + 400);
  scene.remove(other); const back = visit(a, 100); await l.paths; l.pour();
  assert.deepEqual(draws, [1, 1]); assert.ok(l.list.every(m => m.parent === back));
  scene.remove(back); assert.deepEqual([l.bulbs.length, l.halos.length, l.list.length], [0, 0, 0]);
});

test('above the city every lamp of the tiles in sight is there exactly once, by day none, and low down each tile has its own', () => {
  const l = Object.assign(Object.create(Lamps.prototype), { scene: new THREE.Scene(), glow: new THREE.ShaderMaterial({ uniforms: { uPx: { value: 1 } } }), list: [], halos: [] }), tiles = [0, 1, 2].map((k) => { const g = new THREE.Group(), h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute([k, 9, 0, k, 9, 5], 3)); h.setAttribute('red', new THREE.Float32BufferAttribute([0, k === 1 ? 1 : 0], 1)); U.uNight.value = 1; l.halos.push(l.show(g, new THREE.Points(h, l.glow))); l.scene.add(g); return g; });
  const shown = (night, up) => { U.uNight.value = night; U.uEye.value.y = up; l.update(500); return [l.halos.filter((m) => m.visible).length, l.all?.visible ? l.all.geometry.attributes.position.count : 0]; };
  assert.deepEqual(shown(1, 300), [3, 0]); assert.deepEqual(shown(1, 3500), [0, 6]); assert.deepEqual([...l.all.geometry.attributes.red.array], [0, 0, 0, 1, 0, 0]);
  tiles[1].visible = false; assert.deepEqual(shown(1, 3500), [0, 4]); tiles[1].visible = true; assert.deepEqual(shown(1, 3500), [0, 6]); l.scene.remove(tiles[2]); assert.deepEqual(shown(1, 3500), [0, 4], 'a group that left the city takes its lamps along'); l.scene.add(tiles[2]); assert.deepEqual(shown(1, 3500), [0, 6]); assert.deepEqual(shown(0, 3500), [0, 0]); assert.deepEqual(shown(1, 300), [3, 0]); U.uNight.value = 0; U.uEye.value.y = 0;
});
