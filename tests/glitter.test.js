// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { Paths, over } from '../src/world/lamp-paths.js'; import { GLITTER } from '../src/world/glitter.js'; import { waterMaterial } from '../src/world/water.js';

test('water close below a wall does not see the lamps behind it, water further out does', () => {
  // a quay 3 m above the sea, its edge at x = 0, land to the left. The lamp stands 6 m behind the edge and hangs 7 m above the sea
  const d = over((x) => x < 0 ? 3.5 : -4, .5, -6, 0, 7.5); assert.equal(d.length, 12);
  const right = 5 * 7 / (7 - 3); assert.ok(Math.abs(d[0] - right) < 2, `straight out: ${d[0]} m, the line over the edge says ${right.toFixed(1)}`);
  assert.ok(d[1] > d[0] && d[2] > d[1], 'the more sideways one looks past the edge, the further off the water that sees the lamp'); assert.ok(d[6] > 100, 'land, no water, behind the lamp');
});
test('a building or a hill higher than the lamp hides it for good, and a lamp over open water is seen from everywhere', () => {
  assert.equal(over((x) => x > 5 && x < 20 ? 30 : 1, 0, 0, 0, 6)[0], 1e4); assert.deepEqual(over(() => -5, 0, 0, 0, 6), Array(12).fill(0));
});
test('sun, moon, fireworks and lamps glitter in the same way', () => { assert.ok(waterMaterial('sea').fragmentShader.includes(GLITTER)); });
test('every lamp gets its own piece of water, whether or not something hides it', () => {
  const quad = new THREE.PlaneGeometry(1, 1, 1, 8), at = new THREE.InstancedBufferAttribute(new Float32Array(6), 3), g = Paths.prototype.shape.call({ quad }, at, [over(() => -5, 0, 0, 0, 6), over(() => 30, 0, 0, 0, 6)]);
  assert.equal(g.instanceCount, 2); assert.equal(g.index, quad.index); assert.equal(g.attributes.at, at); assert.equal(g.attributes.near0.getX(0), 0); assert.equal(g.attributes.near2.getW(1), 255); assert.equal(Paths.prototype.shape.call({ quad }, at).attributes.near1.getX(1), 0, 'ships stand in free water');
});
test('lamps on a high bridge do not light up the water below', () => { assert.match(waterMaterial('sea').fragmentShader, /smoothstep\(14\., 40\., l_\.g \/ max\(l_\.r, 1e-4\) - vW\.y\)/); });
