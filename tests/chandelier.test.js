// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { show } from '../cities/vancouver/models/bridge-chandelier.js';

test('the chandelier comes down, turns only at the bottom, and is up again after four minutes', () => {
  assert.deepEqual(show(-1), [0, 0]); assert.deepEqual(show(241), [0, 0]);
  let last = 0; for (let t = 0; t <= 240; t += .1) { const [down, spin] = show(t); assert.ok(down >= 0 && down <= 1 && spin >= 0 && spin <= 1); assert.ok(Math.abs(down - last) < .004, 'it never jumps'); if (spin > 0) assert.equal(down, 1); last = down; }
  assert.deepEqual(show(120), [1, 1]);
});
