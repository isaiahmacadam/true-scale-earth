// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/kit.js';
import { rank } from '../src/world/rank.js';

const RED = { c: '#a22' }, BLUE = { c: '#22a' }, GREEN = { c: '#2a2' };
// a level square, seen from above unless `down`; what it is ranked stands in twos on top of the roughness
const square = (kit, x, y, z, size, look, down = false) => { const a = [x, z, -y], b = [x + size, z, -y], c = [x + size, z, -y - size], d = [x, z, -y - size]; kit.loft(down ? [[a, b], [d, c]] : [[a, d], [b, c]], look, { keep: true, flat: true }); return kit.parts.at(-1); };
const ranks = (g) => [...new Set(Array.from({ length: g.attributes.kit.count }, (_, i) => g.attributes.kit.array[i * 4] >> 1))];

test('of two faces in one place the later one lies in front, up to three on top of each other', () => {
  const k = new Kit(), all = [RED, BLUE, GREEN, RED, BLUE].map((l, i) => square(k, i, i, 5, 9, l)); rank(k.parts); assert.deepEqual(all.map(ranks), [[0], [1], [2], [3], [3]]);
});
test('what looks the same, faces the other way, lies beside it or a hand above stays as it is', () => {
  const k = new Kit(); square(k, 0, 0, 5, 9, RED); const rest = [square(k, 1, 1, 5, 3, RED), square(k, 5, 5, 5, 3, BLUE, true), square(k, 9, 0, 5, 9, BLUE), square(k, 1, 5, 5.1, 3, BLUE)]; rank(k.parts); assert.deepEqual(rest.map(ranks), [[0], [0], [0], [0]]);
  const up = square(k, 1, 1, 5.02, 3, GREEN); rank(k.parts); assert.deepEqual(ranks(up), [1], 'two centimetres are one place');
});
test('it finds them in a model with thousands of faces too, across the squares that it is cut into', () => {
  const k = new Kit(), low = [], high = []; for (let i = 0; i < 3000; i++) low.push(square(k, i % 60 * 8.3 - 200, Math.floor(i / 60) * 8.3 - 200, i % 7, 7, RED)); for (let i = 0; i < 3000; i++) high.push(square(k, i % 60 * 8.3 - 199, Math.floor(i / 60) * 8.3 - 199, i % 7, 5, i % 2 ? BLUE : RED));
  assert.equal(rank(k.parts), 3000); assert.ok(low.every((g) => ranks(g).join() === '0')); assert.ok(high.every((g, i) => ranks(g).join() === String(i % 2)));
});
