// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The fine water around the viewer is only worked out where there is water in view, and nowhere is a piece of it missing.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { SLICES, Shores, disc, net, run, slices } from '../src/world/net.js'; import { FINE } from '../src/world/swell.js';

const world = (low) => ({ sea: 0, inCity: () => true, t: { ground: (x, y) => (low(x, y) ? -3 : 9) }, farGround: () => 9 });
const eye = (x, y, z, tx, ty, tz) => { const c = new THREE.PerspectiveCamera(60, 1.7, .1, 9000); c.position.set(x, z, -y); c.lookAt(tx, tz, -ty); c.updateMatrixWorld(); return c; };
const holds = ([from, n], q) => (q - from + SLICES) % SLICES < n;

test('the slices together are the whole disc, each twice in the list', () => {
  const g = disc(), i = g.index.array, p = g.attributes.position, half = i.length / 2; assert.deepEqual([...i.slice(0, half)], [...i.slice(half)]); let area = 0;
  for (let k = 0; k < half; k += 3) { const [a, b, c] = [i[k], i[k + 1], i[k + 2]].map((n) => [p.getX(n), -p.getZ(n)]), s = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; assert.ok(s > 0, 'every triangle faces up'); area += s; } assert.ok(Math.abs(area / (Math.PI * FINE * FINE) - 1) < .001);
});
test('the shortest run of slices that holds all the marked ones, also across the start', () => {
  const m = (...q) => { const on = new Uint8Array(SLICES); for (const i of q) on[i] = 1; return on; }; assert.deepEqual(run(m()), [0, 0]); assert.deepEqual(run(m(4)), [4, 1]); assert.deepEqual(run(m(3, 5)), [3, 3]); assert.deepEqual(run(m(31, 0, 1)), [31, 3]); assert.deepEqual(run(new Uint8Array(SLICES).fill(1)), [0, SLICES]);
});
test('no water around: nothing is drawn; water anywhere in the disc: its slice is', () => {
  const dry = new Shores(world(() => false)); assert.ok(dry.around(0, 0).every((v) => !v)); assert.equal(dry.mask, 0); const sea = new Shores(world(() => true)); sea.around(0, 0); assert.equal(sea.mask, 2 ** SLICES - 1);
  for (let k = 0; k < 400; k++) { const a = k * 2.4, r = 12 + k * 1.1, x = Math.cos(a) * r, y = Math.sin(a) * r, s = new Shores(world((u, v) => Math.hypot(u - x, v - y) < 4)), w = s.around(3, -5), q = Math.floor(((Math.atan2(y + 5, x - 3) / (2 * Math.PI) + 1) % 1) * SLICES); assert.ok(w[q], `${x} ${y}`); }
});
test('after a few steps the slices still hold the water', () => { const s = new Shores(world((x, y) => Math.hypot(x - 90, y) < 5)); for (let y = 0; y < 60; y += 1.5) { const w = s.around(0, y), q = Math.floor(((Math.atan2(-y, 90) / (2 * Math.PI) + 1) % 1) * SLICES); assert.ok(w[q], `${y}`); } });
test('every place on the water that the camera sees is in the run, from low, from a bridge and from the air', () => {
  const p = new THREE.Vector3(); let few = SLICES; for (const z of [1.5, 25, 300]) for (let a = 0; a < 6.3; a += .37) for (const dip of [0, -.3, -1.2]) {
    const c = eye(0, 0, z, Math.cos(a) * 10, Math.sin(a) * 10, z + dip * 10), r = slices(c, new THREE.Vector3(0, 0, 0), null); few = Math.min(few, r[1]);
    for (let q = 0; q < SLICES; q++) for (const d of [3, 40, 455]) for (const e of [.02, .5, .98]) for (const h of [-1, 1.5]) { const b = (q + e) / SLICES * 2 * Math.PI; p.set(Math.cos(b) * d, h, -Math.sin(b) * d).project(c); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1) assert.ok(holds(r, q), `${z} ${a} ${q}`); }
  } assert.ok(few <= SLICES / 2, `${few} slices at best`);
});
test('the mesh draws just that run', () => { const m = net(new THREE.MeshBasicMaterial(), () => new Shores(world((x) => x > 200))), one = m.geometry.index.count / 2 / SLICES, draw = (tx) => { m.updateMatrixWorld(); m.onBeforeRender(null, null, eye(0, 0, 2, tx, 0, 2)); return m.geometry.drawRange.count / one; }; assert.equal(draw(-10), 0); assert.ok(draw(10) > 4 && draw(10) < 20); });
