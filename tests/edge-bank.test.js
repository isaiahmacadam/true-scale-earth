// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { edgeBank } from '../src/world/edge-bank.js';

const city = { extent: [-100, -50, 100, 50], seaLevel: .35 };
const ground = (x, y) => x > 99 && y > -10 && y < 15 ? -10 : 25 + 6 * Math.max(0, 1 - Math.abs(x - 17) / 8);
function rim(height, scale = 1) {
  const p = [];
  for (let x = -100; x <= 100; x += 25) for (let y = -50; y <= 50; y += 25) {
    if (Math.abs(x) === 100 || Math.abs(y) === 50) p.push(x / scale, height(x, y) / scale, -y / scale);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const mesh = new THREE.Mesh(g); mesh.scale.setScalar(scale); return mesh;
}
const sample = () => edgeBank(city, { ground }, rim((x) => x === -50 ? 27 : 23, .25), rim((x) => 4 + x / 50), [-200, 20, 200, 100]);
const sees = (m, x, y, z, dx, dy) => new THREE.Raycaster(new THREE.Vector3(x, z, -y), new THREE.Vector3(dx, 0, -dy), 0, 2).intersectObject(m).length > 0;

test('the start adds the bank after the streets, including the entire dry edge on phones without the harbour', async () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const call = main.match(/^  room\.then\(.*?import\('\.\/world\/edge-bank\.js'\)[^]*?^  \}\)\.catch\(.*$/m)?.[0];
  assert.ok(call, 'the start must load the edge bank');
  const load = new Function('room, spare, man, terrain, early, fs, own, renderer, camera, scene, edgeBank',
    'return ' + call.replace("import('./world/edge-bank.js')", 'Promise.resolve({ edgeBank })'));
  for (const spare of [0, 1, 2]) {
    const scene = new THREE.Scene(), compiled = [], requests = [];
    const own = (file) => async () => { requests.push(file); return { default: { area: [-200, 20, 200, 100] } }; };
    const renderer = { compileAsync: async (m) => { compiled.push(m); } };
    const { promise, resolve } = Promise.withResolvers();
    const ready = load(promise, spare, city, { ground }, rim(() => 23), { land: rim(() => city.seaLevel) }, own, renderer, {}, scene, edgeBank);
    await Promise.resolve(); assert.equal(scene.children.length, 0); assert.equal(requests.length, 0);
    resolve(); await ready;
    assert.equal(scene.children.length, 1); const [bank] = scene.children;
    assert.deepEqual(compiled, [bank]);
    assert.ok(sees(bank, 0, -51, 12, 0, 1));
    assert.equal(sees(bank, 0, 51, 12, 0, -1), !!spare);
    assert.deepEqual(requests, spare ? [] : ['across.json']);
  }
});

test('a view under the city is closed on every dry stretch, up to the higher of the ground and its stand-in', () => {
  const m = sample();
  for (let x = -99; x < 100; x++) {
    const top = Math.max(ground(x, -50) + .15, 27 - Math.abs(x + 50) * 4 / 25), bottom = 4 + x / 50;
    for (const z of [top - .01, bottom + .01, bottom - .39]) assert.ok(sees(m, x, -51, z, 0, 1), `open at ${x}, ${z}`);
    for (const z of [top + .1, bottom - .65]) assert.ok(!sees(m, x, -51, z, 0, 1), `beyond the bank at ${x}, ${z}`);
    assert.ok(!sees(m, x, -49, 17, 0, -1));      // the back cannot stand above a road
  }
  assert.ok(sees(m, -101, -49.99, 15, 1, 0));
  assert.ok(sees(m, 101, -49.99, 15, -1, 0));
});

test('water, the shore with its own wall and a higher outside slope are left free', () => {
  const m = sample();
  for (const y of [-17, -10.01, 15.01, 19.99]) assert.ok(sees(m, 101, y, 12, -1, 0), `dry at ${y}`);
  for (const y of [-9.99, 0, 14.99, 20.01, 29]) assert.ok(!sees(m, 101, y, 12, -1, 0), `clear at ${y}`);
  assert.ok(!sees(m, 0, 51, 12, 0, -1));
  const high = edgeBank(city, { ground }, rim(() => 23), rim(() => 40));
  assert.equal(high.geometry.index.count, 0);
});

test('the sea and the excluded harbour stay clear even when the stored sea level rounds down', () => {
  const land = rim(() => -1), inside = rim(() => 4);
  assert.ok(Math.fround(city.seaLevel) < city.seaLevel);
  const wet = edgeBank(city, { ground: () => city.seaLevel }, inside, land);
  assert.equal(wet.geometry.index.count, 0);
  const shore = edgeBank(city, { ground }, inside, land, city.extent);
  assert.equal(shore.geometry.index.count, 0);
  const dry = edgeBank(city, { ground: () => 4 }, inside, land);
  assert.ok(sees(dry, 0, 51, 2, 0, -1));
});

test('even a house right beside the map keeps its outer wall in front of the bank', () => {
  const bank = sample(), house = new THREE.Mesh(new THREE.BoxGeometry(6, 8, 4));
  house.position.set(4, 9, 52); house.updateMatrixWorld();
  const eye = new THREE.Vector3(4, 9, 61);
  const hits = new THREE.Raycaster(eye, new THREE.Vector3(0, 0, -1)).intersectObjects([bank, house]);
  assert.equal(hits[0].object, house);
  assert.equal(hits.at(-1).object, bank);
  // The outside wall of a house centred in the city can end exactly on the cut.
  house.position.z = 48; house.updateMatrixWorld();
  const flush = new THREE.Raycaster(eye, new THREE.Vector3(0, 0, -1)).intersectObjects([bank, house]);
  assert.ok(flush.some((p) => p.object === bank) && flush.some((p) => p.object === house));
  assert.equal(flush[0].distance, flush.at(-1).distance);
  assert.ok(bank.material.polygonOffset && bank.material.polygonOffsetUnits > 0);
});

test('the bank is one vertical mesh without shadows, with no change to either map or to flight heights', () => {
  const inside = rim(() => 22), outside = rim(() => 8), before = outside.geometry.attributes.position.array.slice();
  const m = edgeBank(city, { ground, deck: () => assert.fail('bridge height'), surface: () => assert.fail('collision surface') }, inside, outside);
  assert.deepEqual(outside.geometry.attributes.position.array, before);
  assert.ok(m.isMesh && !m.castShadow && !m.receiveShadow && !m.children.length);
  assert.equal(m.geometry.groups.length, 0); assert.ok(!Array.isArray(m.material));
  assert.ok(!m.matrixAutoUpdate && !m.matrixWorldNeedsUpdate);
  const bounds = m.geometry.boundingSphere;
  assert.ok(bounds && Number.isFinite(bounds.radius));
  const p = m.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    assert.ok(Math.abs(p.getX(i)) === 100 || Math.abs(p.getZ(i)) === 50);
    assert.ok(bounds.distanceToPoint(new THREE.Vector3().fromBufferAttribute(p, i)) < 1e-6);
  }
});
