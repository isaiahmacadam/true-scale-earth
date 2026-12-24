// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { U } from '../src/core/shared.js';

const any = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any()), apply: () => any(), set: () => true }); globalThis.document ??= { createElement: () => ({ getContext: any, width: 0, height: 0 }) };
const { Seaplane } = await import('../src/play/seaplane.js');
const at = (o = {}) => ({ x: 0, y: 0, z: 20, a: 0, v: 46, lean: 0, pitch: 0, fl: { up: true, power: .5, vz: 0, wet: 0, bankV: 0, tilt: 0, sprays: [] }, sky: { sea: 0, top: () => 0, water: () => 0 }, ...o });
test('the plane is lit after dark while somebody flies it, green on the right, red on the left, and dark by day and at its mooring', () => {
  const s = new Seaplane(new THREE.Scene()), on = s.lamps.geometry.attributes.on.array, c = s.lamps.geometry.attributes.color.array, p = s.lamps.geometry.attributes.position.array; s.wake.update = () => {};
  U.uNight.value = 0; s.pose(at(), .1); assert.ok(!s.lamps.visible && !s.panes.visible); U.uNight.value = 1; s.pose(at(), .1); assert.ok(s.lamps.visible && on[0] > .9 && on[1] > .9 && on[4] > .9); assert.ok(p[2] > 0 && c[1] > c[0] && p[5] < 0 && c[3] > c[4]);
  s.pose(at({ z: 300 }), .1); assert.equal(on[4], 0, 'the landing light is for landing'); let least = 9, most = 0; for (let i = 0; i < 40; i++) { s.pose(at(), .1); least = Math.min(least, on[3]); most = Math.max(most, on[3]); } assert.ok(least === 0 && most > .8, 'the beacon does not blink'); s.rest(.1); assert.ok(!s.lamps.visible); U.uNight.value = 0;
});
