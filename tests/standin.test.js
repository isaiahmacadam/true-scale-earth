// While a tile is missing a coarse piece of land stands in for it, and only then.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { standIn } from '../src/world/standin.js';

const man = { tile: 400, seaLevel: .35, parks: [[0, 0, 400, 0, 400, 400, 0, 400]] }, index = [[200, 200], [600, 200]].map(([cx, cy], i) => ({ id: `${i}_0`, cx, cy }));
const terrain = { ground: (x) => (x < 700 ? 20 : -7) }, make = (tiles = new Map()) => standIn(man, { index, tiles }, terrain, new THREE.MeshBasicMaterial());
const used = (m) => new Set(m.geometry.index.array).size;

test('land stands in for a missing tile, below the real ground, and water stays water', () => {
  const m = make(), p = m.geometry.attributes.position; let low = 0, wet = 0; for (let i = 0; i < p.count; i++) if (p.getX(i) < 700) { assert.ok(p.getY(i) < 20 && p.getY(i) > 15); low++; } else { assert.ok(p.getY(i) < man.seaLevel); wet++; } assert.ok(low && wet);
  const up = m.geometry.attributes.normal.getY(5); assert.ok(up > .9);
});
test('it goes when the tile arrives and comes back when the tile is dropped', () => {
  const m = make(), all = used(m), { show } = m.userData; show('0_0', false); assert.ok(used(m) < all); show('1_0', false); assert.equal(m.visible, false); show('1_0', false); show('0_0', true); assert.equal(m.visible, true); show('1_0', true); assert.equal(used(m), all); show('9_9', false); assert.equal(used(m), all);
});
test('tiles that are already there need nothing', () => { assert.equal(make(new Map([['0_0', 1], ['1_0', 1]])).visible, false); });
