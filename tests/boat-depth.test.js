// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { stand } from '../src/world/fleet.js';
import { Kit } from '../src/world/kit.js';
import { boats } from '../tools/boat-depth.mjs';
import { vehicleDepth } from '../tools/vehicle-depth.mjs';

function steady(name, model, options) {
  const { exact, reverse } = vehicleDepth(model, options);
  const faults = [...exact, ...reverse];
  assert.equal(faults.length, 0, name + ' ' + JSON.stringify(faults.slice(0, 2)));
}

test('a solid window frame can overtake its glass even though no two faces coincide', () => {
  const k = new Kit();
  k.box(.07, 1.5, 2.4, { c: '#141c21' }).box(.03, 1.57, 2.47, { c: '#c3c8cb' });
  const g = k.build();
  const { exact, reverse } = vehicleDepth(g.clone());
  assert.equal(exact.length, 0);
  assert.ok(reverse.some(q => Math.abs(q.at - 125) < .01));
  // Put the same pair through the real instance transform. Pitch and roll
  // rotate both faces, while the length of this hull changes the crossing.
  for (const pitch of [-.04, .04]) {
    const m = new THREE.Matrix4();
    stand(m.elements, 0, 0, 0, 0, .4, pitch, -.07, .8, .95, 1.1);
    const rocked = vehicleDepth(g.clone().applyMatrix4(m));
    assert.ok(rocked.reverse.some(q => Math.abs(q.at - 100) < .01));
  }
  steady('near', g.clone(), { to: 70 });
  const cover = new Kit().box(1, 3, 4, { c: '#fff' }).build();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g), new THREE.Mesh(cover));
  steady('inside a closed cabin', group);
});

test('all marina hulls, their distant substitutes, ferries, beach boats and ships', () => {
  for (const [name, g, options] of boats()) steady(name, g, options);
});

test('both views of the motorboat, including the two-sided lining', async () => {
  const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any(), set: () => true });
  globalThis.document ??= { createElement: () => ({ getContext: any, width: 0, height: 0 }) };
  const { Motorboat } = await import('../src/play/motorboat.js');
  const boat = new Motorboat(new THREE.Scene());
  boat.detail(true, true);
  const camera = new THREE.PerspectiveCamera(64, 1, .06, 90000);
  for (const d of [120.001, 119.999, 120.002, 119.998]) {
    camera.position.copy(boat.g.position).x += d;
    boat.look(camera);
    assert.ok(boat.far.visible);
  }
  camera.position.copy(boat.g.position).x += 119.9;
  boat.look(camera);
  assert.ok(boat.near.visible);
  for (const seat of [false, true]) {
    boat.view(seat);
    steady(seat ? 'helm' : 'outside', boat.g, { to: 120 });
  }
});
