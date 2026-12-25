// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// tools/check-meetings.mjs adds up how ugly the places are where two surfaces meet. It has to see scraps, strips, bare banks and ruled ponds, and leave alone what somebody built.
import test from 'node:test'; import assert from 'node:assert/strict';
import { around, ashore, corners, flood, places, sloped } from '../tools/check-meetings.mjs';

const N = 80, STONE = 2, GREEN = 4, field = (f) => Uint8Array.from({ length: N * N }, (_, s) => f(s % N, s / N | 0)), odd = (look) => { const p = around(look, N); let c = 0; for (let v = 3; v < N - 3; v++) for (let u = 3; u < N - 3; u++) if (p[v * N + u] !== look[v * N + u]) c++; return c; };
test('a strip of lawn two hands wide between two walks is a fault, a flower bed of 1.5 m is none', () => {
  assert.ok(odd(field((u) => u >= 40 && u < 42 ? GREEN : STONE)) > 100, 'half a metre of lawn is not seen'); assert.equal(odd(field((u) => u >= 40 && u < 46 ? GREEN : STONE)), 0);
});
test('a straight edge is no fault, however it runs, and a scrap in a lawn is one', () => {
  assert.equal(odd(field((u) => u < 40 ? GREEN : STONE)), 0); assert.ok(odd(field((u, v) => u + v < 80 ? GREEN : STONE)) < 8); assert.equal(odd(field((u, v) => u > 38 && u < 42 && v > 38 && v < 42 ? STONE : GREEN)), 9);
});
test('water lies where nothing or something lower is, and what stands above it stays land', () => {
  const what = new Uint8Array(N * N).fill(2), top = Float32Array.from({ length: N * N }, (_, s) => s % N < 40 ? 1 : 3), { seen, level } = flood({ n: N, top, what }, [{ z: 2, p: [0, 0, 20, 0, 20, 20, 0, 20] }], 0, []);
  assert.equal(seen[40 * N + 20], 200); assert.equal(level[40 * N + 20], 2); assert.equal(seen[40 * N + 60], 2);
});
test('a pond drawn with a ruler has sharp corners, a round one and a built basin have none', () => {
  const ring = (n, r) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]).flat();
  assert.equal(corners(ring(7, 20)).length, 7); assert.equal(corners(ring(40, 20)).length, 0); assert.equal(corners([0, 0, 20, 0, 20, 10, 0, 10]).length, 0);
});
test('a corner counts where land bends, not where the map cuts one water into two', () => {
  const pond = [0, 0, 20, 0, 20, 20, 0, 20], back = [0, 0, 0, 20, 20, 20, 20, 0], land = (x, y) => y < 0 || x < 0 || y > 20;       // open water to the east
  assert.deepEqual([0, 1, 2, 3].map((i) => ashore(pond, i, land)), [true, false, false, true]); assert.deepEqual([0, 1, 2, 3].map((i) => ashore(back, i, land)), [true, true, false, false]);
  assert.ok(ashore(pond, 0, (x, y) => y < -1.5 || x < -1.5), 'land behind a bank of earth is land'); assert.ok(!ashore(pond, 0, () => false));
});
test('finds that lie close together are one place, and the worst place comes first', () => {
  const l = places([{ x: 0, y: 0, sight: 1 }, { x: 5, y: 0, sight: 3 }, { x: 200, y: 0, sight: 3.5 }]); assert.equal(l.length, 2); assert.equal(l[0].sight, 4); assert.equal(l[0].x, 5);
});

test('a lawn that ends at a bank of earth does not end in the air', () => {
  const pond = { z: 1, p: [0, 0, 40, 0, 40, 30, 0, 30], bank: [2, 0, 1] }, at = sloped([pond]);      // a bank along the south side only
  assert.ok(at(20, -.3) && at(8, .2)); assert.ok(!at(20, -3), 'too far from the water'); assert.ok(!at(20, 30.3) && !at(40.2, 15), 'no bank there'); assert.ok(!sloped([{ ...pond, bank: undefined }])(20, -.3));
});
