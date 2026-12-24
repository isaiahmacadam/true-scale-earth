// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { ending } from '../src/core/watch.js';
test('says why the page started again, and nothing after a normal end', () => {
  assert.equal(ending(null), null); assert.equal(ending({ end: 1 }), null); assert.equal(ending({ away: 1 }), null);
  assert.match(ending({}), /browser closed/); assert.match(ending({ why: 'the graphics card ran out of memory', end: 1 }), /^the graphics card/); assert.equal(ending({ end: 1, error: 'x is not a function' }), 'error: x is not a function');
});
