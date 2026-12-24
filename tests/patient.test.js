// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Files that get lost on the way. What the start does with them: tests/loading.test.js
import test from 'node:test'; import assert from 'node:assert/strict';
import { again } from '../src/core/patient.js';

test('a file that fails is fetched again, and marked as missing when it never comes', async () => {
  let n = 0; assert.equal(await again(async () => { if (++n < 3) throw new Error('gone'); return 7; }, [1, 1]), 7); assert.equal(n, 3);
  await assert.rejects(again(async () => { throw new Error('gone'); }, [1]), (e) => e.missing && e.message === 'gone');
  let asked = 0; await assert.rejects(again(async () => { asked++; throw Object.assign(new Error('not there'), { missing: true }); }, [1, 1])); assert.equal(asked, 1, 'what is not there at all is not asked for again');
});
