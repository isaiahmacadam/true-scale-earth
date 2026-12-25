// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { onPage } from '../src/intro/where.js';

test('only Safari on a Mac draws the loading picture on the page', () => {
  assert.equal(onPage({ vendor: 'Apple Computer, Inc.', maxTouchPoints: 0 }), true);
  for (const n of [{ vendor: 'Apple Computer, Inc.', maxTouchPoints: 5 }, { vendor: 'Google Inc.', maxTouchPoints: 0 }, { vendor: '', maxTouchPoints: 0 }, {}]) assert.equal(onPage(n), false);
});
