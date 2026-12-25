// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// tools/check-spikes.mjs finds a single corner that shoots up or drops, a wall that jumps, and a loose splinter, and leaves hills, walls and beams alone.
import test from 'node:test'; import assert from 'node:assert/strict';
import { jumps, spikes, splinters } from '../tools/check-spikes.mjs';

// ground of 20 x 20 m with a height for every metre
const field = (h, kind = 31) => { const N = 21, pos = [], idx = [], mat = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { pos.push(i, h(i, j), -j); mat.push(kind, 0, 0, 0); } for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); } return { pos, idx, mat }; };

test('a spike and a pit are found where they are', () => {
  const g = field((i, j) => i === 8 && j === 12 ? 5 : i === 15 && j === 4 ? -2 : 1 + i * .02), up = spikes(g), down = spikes(g, -1);
  assert.deepEqual(up.map((s) => [s.x, s.y]), [[8, 12]]); assert.ok(Math.abs(up[0].high - 3.8) < .1); assert.deepEqual(down.map((s) => [s.x, s.y]), [[15, 4]]);
});
test('hills, steps, small stones and curbs are none', () => {
  assert.equal(spikes(field((i, j) => 6 - Math.hypot(i - 10, j - 10) * .7)).length, 0, 'a hill'); assert.equal(spikes(field((i) => i > 10 ? 4 : 0)).length, 0, 'a wall');
  assert.equal(spikes(field((i, j) => i === 8 && j === 12 ? .7 : 0)).length, 0, 'a stone'); assert.equal(spikes(field((i, j) => i === 8 && j === 12 ? 5 : 0, 12)).length, 0, 'the end of a curb');
});
test('a triangle with a wrong corner is a splinter, a beam is none', () => {
  const box = [], quad = (a, b, c, d) => box.push(...a, ...b, ...c, ...a, ...c, ...d), c = [[0, 0, 3], [30, 0, 3], [30, .2, 3], [0, .2, 3], [0, 0, 3.2], [30, 0, 3.2], [30, .2, 3.2], [0, .2, 3.2]]; for (const q of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) quad(...q.map((k) => c[k]));
  assert.equal(splinters(box).length, 0); const l = splinters([...box, 0, 5, 3, 0, 5.2, 3, 40, 25, 4]); assert.equal(l.length, 1); assert.ok(l[0].long > 40);
});
test('a railing that jumps to the height of the bridge beside it is found, a ramp and a wall between two decks are none', () => {
  const edge = (kind) => ({ dedge: [0, 0, 1000, 0], dedgen: [2], dedgek: [kind], meta: { x: 100, y: 200 } }), up = (x) => x > 110 && x < 112 ? 37 : 6;
  const l = jumps(edge(2), up); assert.equal(l.length, 1); assert.ok(Math.abs(l[0].x - 110) < 1 && l[0].y === 200 && l[0].high === 31);
  assert.equal(jumps(edge(0), (x) => x * .3).length, 0, 'a ramp'); assert.equal(jumps(edge(10), up).length, 0, 'a wall between two decks'); assert.equal(jumps(edge(0), (x) => x > 110 ? null : 6).length, 0, 'where the deck ends');
});
