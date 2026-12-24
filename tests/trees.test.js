// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { SHAPES } from '../src/world/trees.js'; import { branches } from '../src/world/branches.js';

test('every shape of tree has a picture for the distance, also the ones the map adds later', () => {
  const ids = readFileSync(new URL('../pipeline/shore.py', import.meta.url), 'utf8').match(/^TALL\s*=\s*(\d+)/m); assert.ok(SHAPES.length > (ids ? +ids[1] : 5));
  for (const s of SHAPES) assert.ok(s.pic > 1 && s.pic < 2.5 && s.tall > 1, JSON.stringify(s));
});
test('trunks and limbs show their outside, or the sun lights them from the wrong side', () => {
  for (const [kind, S] of SHAPES.entries()) {
    if (S.needles) continue; let seed = 7; const g = branches(kind, S, () => (seed = seed * 16807 % 2147483647) / 2147483647, [0, 0], [0, 0, .1]).wood, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array; let inward = 0;
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]); if ((u[1] * v[2] - u[2] * v[1]) * N[a] + (u[2] * v[0] - u[0] * v[2]) * N[a + 1] + (u[0] * v[1] - u[1] * v[0]) * N[a + 2] < 0) inward++; }
    assert.ok(I.length > 300 && inward < I.length / 3 * .02, `${inward} of ${I.length / 3} faces of shape ${kind} look inward`);
  }
});
