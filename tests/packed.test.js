// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Large buildings far away wait packed: what comes back is the same number for number, and it is back before anybody could miss it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { farther, pack, steps, sums, unpack } from '../src/world/parcel.js';
import { OFF } from '../src/world/small.js';

registerHooks({ resolve: (s, c, next) => s.endsWith('?worker') ? { url: 'fake:worker', shortCircuit: true } : next(s, c), load: (url, c, next) => url === 'fake:worker' ? { format: 'module', source: 'export default class {}', shortCircuit: true } : next(url, c) });
const { AWAY, BACK, Packed, level } = await import('../src/world/packed.js');

const chance = (() => { let s = 5; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
test('every list comes back as it was, with the largest steps there are too', async () => {
  for (const Kind of [Int16Array, Uint16Array, Uint32Array]) for (const w of [1, 2, 4]) {
    const wild = Kind.from({ length: 4000 }, () => chance() * 4294967296), edge = Kind.from({ length: 400 }, (_, i) => [0, 65535, 32767, 32768, 4294967295, 2147483648][(i * i + i * w) % 6]);
    for (const a of [wild, edge]) { assert.deepEqual(sums(steps(a, w), Kind, w), a); assert.deepEqual((await unpack(await pack([[a, w]])))[0], a); }
  }
});
test('the simple shapes alone draw the same corners as among all others', () => {
  const place = Int16Array.from({ length: 400 }, () => chance() * 60000 - 30000), look = Uint16Array.from({ length: 200 }, () => chance() * 60000), index = Uint16Array.from({ length: 330 }, () => chance() * 100), far = { start: 210, count: 90, off: .8, next: { start: 300, count: 30, off: 2 } }, all = [[place, 4], [look, 2], [index, 1]];
  for (const f of [far, far.next]) {
    const { lists: [[p, a], [l, b], [i]], far: mine } = farther(all, f); assert.equal(p.length / a, l.length / b); assert.ok(p.length / a <= 100);
    for (let was = f, now = mine; was; was = was.next, now = now.next) { assert.equal(now.count, was.count); assert.equal(now.off, was.off); for (let k = 0; k < was.count; k++) { const u = index[was.start + k], v = i[now.start + k]; assert.deepEqual([...p.subarray(v * 4, v * 4 + 4), ...l.subarray(v * 2, v * 2 + 2)], [...place.subarray(u * 4, u * 4 + 4), ...look.subarray(u * 2, u * 2 + 2)]); } }
    assert.equal(!!mine.next, !!f.next);
  }
});
test('the full shape is back before the simple one would no longer do, and nothing goes to and fro at one place', () => {
  const none = () => false; for (let now = 0; now < 3; now++) for (let dot = .1; dot < 4; dot += .01) { const to = level(now, dot, 2, none); if (dot < OFF * BACK) assert.equal(to, 0); if (dot < 2 * BACK) assert.ok(to < 2); assert.equal(level(to, dot, 2, none), to); }
  assert.ok(AWAY > BACK && BACK > 1); assert.equal(level(1, 5, undefined, none), 1, 'no simplest shape'); assert.equal(level(1, 5, 2, () => true), 0, 'its shadow can be seen');
  for (let now = 0; now < 2; now++) for (let dot = .1; dot < 2 * BACK; dot += .01) assert.equal(level(now, dot, undefined, none, 2), 0, 'a tower that has only the simplest shape keeps the full one until that is drawn');
});
test('a building gives its full shape back to the card, and gets it again as it was', async () => {
  const bench = () => { const w = { async postMessage({ id, lists, parcel, far }) { let d = { id }; if (lists) d.parcel = await pack(lists); else { const all = await unpack(parcel), less = far && farther(all.map((a, i) => [a, parcel[i].w]), far); d = { id, lists: less ? less.lists.map(([a]) => a) : all, far: less?.far }; } w.onmessage({ data: d }); }, terminate() {} }; return w; };
  const g = new THREE.BufferGeometry(), place = Int16Array.from({ length: 1200 }, () => chance() * 60000 - 30000), look = Uint16Array.from({ length: 600 }, () => chance() * 60000), index = Uint16Array.from({ length: 900 }, () => chance() * 300);
  g.setAttribute('position', new THREE.BufferAttribute(place, 4, true)); g.setAttribute('look', new THREE.BufferAttribute(look, 2)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData = { steps: [[1, 600]], far: { start: 600, count: 300, off: OFF } };
  let away = 0, busy = 0; g.addEventListener('dispose', () => away++); const m = new THREE.Mesh(g), p = new Packed({ hire: bench, busy: (n) => { busy += n; } }), wait = async () => { do await new Promise((r) => setTimeout(r, 5)); while (busy || p.packing); }; m.scale.setScalar(20); p.add(m); const before = [place.slice(), look.slice(), index.slice()]; await wait();
  const far = [new THREE.Vector3(9e3, 0, 0)], near = [new THREE.Vector3(30, 0, 0)], read = () => [m.geometry.attributes.position.array, m.geometry.attributes.look.array, m.geometry.index.array];
  p.update(far, .001); await wait(); assert.notEqual(m.geometry, g); assert.equal(away, 1); assert.equal(m.geometry.index.count, 300); assert.equal(m.geometry.boundingSphere, g.boundingSphere); assert.equal(m.userData.whole, g); assert.equal(g.index.array.length, 0, 'nothing is kept twice');
  p.update([...far, ...near], .001); await wait(); assert.equal(m.geometry, g); assert.deepEqual(read(), before); p.update(near, .001); await wait(); assert.equal(m.geometry, g);
});
test('without a worker every building stays as it is', async () => { const p = new Packed({ hire() { throw new Error('no workers here'); } }), m = new THREE.Mesh(new THREE.BufferGeometry()), warn = console.warn; console.warn = () => {}; m.geometry.setAttribute('position', new THREE.BufferAttribute(new Int16Array(4), 4)); m.geometry.setAttribute('look', new THREE.BufferAttribute(new Uint16Array(2), 2)); m.geometry.setIndex([0, 0, 0]); m.geometry.userData.far = { start: 0, count: 3, off: OFF }; const g = m.geometry; p.add(m); await new Promise((r) => setTimeout(r, 5)); console.warn = warn; assert.ok(p.off); p.update([new THREE.Vector3(1e5, 0, 0)], 1); assert.equal(m.geometry, g); });
