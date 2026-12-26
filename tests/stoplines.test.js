// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { stopLine } from '../tools/check-stoplines.mjs';

test('white stop lines count on streets and bridges, green cycleway blocks do not', () => {
  for (const deck of [0, 16]) {
    assert.equal(stopLine(6 + deck), true);
    assert.equal(stopLine(38 + deck), false);
  }
});
