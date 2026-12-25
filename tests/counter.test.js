// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { drew } from '../src/ui/counter.js';

test('the counter tells the time the card needed for one picture, also when it is still busy with the one before', () => {
  assert.equal(drew(10, 17, 25), 8); assert.equal(drew(30, 17, 45), 15); assert.equal(drew(30, 17, 29), 0);
});
