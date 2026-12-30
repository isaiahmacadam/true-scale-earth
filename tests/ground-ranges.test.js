// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { squares } from '../src/city/coarse.js';
import { buried } from '../src/city/seams.js';

test('where four squares meet, each mix of detail draws the same faces with fewer copies', () => {
  const pos = new Float32Array([99, 0, -99, 101, 0, -99, 99, 0, -101, 100, 1, -100, 100, 0, -97, 98, 0, -98]);
  // One triangle stays unchanged across all four squares. Two others meet along a fold in the exact view.
  const exact = new Uint32Array([0, 1, 2, 0, 1, 3, 0, 3, 2, 0, 4, 1, 0, 5, 4]), mid = new Uint32Array([0, 1, 2, 0, 4, 1, 0, 5, 4]);
  const g = squares(pos, exact, mid), all = new Uint32Array(g.idx.buffer);
  assert.equal(g.idx.length, 6 * 3);  // only the north-south fold needs a second copy
  for (let mask = 0; mask < 16; mask++) {
    const seen = new Set();
    for (const [i, k] of [0, 1, 4, 5].entries()) {
      const j = 4 * k + (mask & 1 << i ? 0 : 2);
      for (let t = g.part[j]; t < g.part[j + 1]; t += 3) seen.add(all.slice(t, t + 3).join());
    }
    const want = new Set(['0,1,2', '0,4,1', '0,5,4']);
    if (mask & 3) want.add('0,1,3');
    if (mask & 5) want.add('0,3,2');
    assert.deepEqual(seen, want, 'exact squares ' + mask);
  }
});

test('a shore face goes only when wholly below a single land face before and after packing', () => {
  const pos = new Float32Array([0, 2, 0, 8, 2, 0, 0, 2, -8, 1, 1, -1, 1, 1, -2, 2, 1, -1,
    2, 3, -1, 7, 1, -3, 2, 1.9999, -1, 2, 1, -.0001]);
  // Covered, pokes through, extends outside, rounds up to the surface, rounds to the edge. A wall follows the shore.
  const a = new Uint32Array([0, 1, 2, 3, 5, 4, 3, 6, 4, 3, 7, 4, 3, 8, 4, 3, 9, 4, 0, 1, 6]), I = { a, n: a.length };
  const want = [...a.slice(0, 3), ...a.slice(6)];
  buried(pos, I, 3, 3, 18);
  assert.deepEqual([...a.slice(0, I.n)], want);
});
