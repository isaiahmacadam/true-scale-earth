// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Signs are drawn from strokes, which exist for capitals only: a name in small letters must look the same, not lose its letters.
import test from 'node:test'; import assert from 'node:assert/strict';
import { letters, textWidth } from '../src/world/oldfront.js';

test('a sign shows small letters as capitals', () => {
  const drawn = (name) => { const out = []; letters({ quad: (...q) => out.push(q.slice(0, 4)) }, (u, z, d) => [u, z, d], name, 0, 0, 1, 0, null); return out; };
  assert.deepEqual(drawn('Soup Below'), drawn('SOUP BELOW')); assert.ok(drawn('soup').length > 8); assert.equal(textWidth('Little Inn', 1), textWidth('LITTLE INN', 1));
});
