// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { bare, wrong } from '../tools/side-walls.mjs';

const house = (x0, x1, front, back, roof, e) => ({ o: [[x0, front], [x1, front], [x1, back], [x0, back]], z: [0, .2, roof], e }), stand = (l) => l.map((b) => ({ b, o: b.o, top: b.z[2], box: [b.o[0][0] - .5, b.o[1][0] + .5, b.o[0][1] - .5, b.o[2][1] + .5] }));

test('a side wall that sticks out past its neighbour is closed down to the ground', () => {
  const a = house(0, 10, 0, 30, 20, ['f', 15, 'r', 'r']), n = house(10, 20, 1.2, 30, 15.6, ['f', 'r', 'r', 25]); assert.deepEqual(bare(a, stand([a, n])), [[1, 0, 1.2]]); assert.deepEqual(bare(n, stand([a, n])), []);
});
test('where the neighbour is lower than thought, the wall begins at its roof', () => {
  const a = house(0, 10, 0, 30, 20, ['f', 15, 'r', 'r']), n = house(10, 20, 0, 30, 11, ['f', 'r', 'r', 25]); assert.deepEqual(bare(a, stand([a, n])), [[1, 0, 30, 10.85]]);
});
test('a neighbour that covers the wall leaves nothing to close, and without one all of it is drawn', () => {
  const a = house(0, 10, 0, 30, 20, ['f', 15, 'r', 'r']), n = house(10, 20, 0, 30, 15.6, ['f', 'r', 'r', 25]); assert.deepEqual(bare(a, stand([a, n])), []); assert.deepEqual(bare(a, stand([a])), [[1, 0, 30]]);
});
test('no described building of the city is open beside its neighbour', () => assert.deepEqual(wrong('vancouver').out.map(({ name, b }) => `${name} ${b.i || ''}`), [], 'run node tools/side-walls.mjs --write'));
