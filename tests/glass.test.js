// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';

// Behind frosted glass the browser takes the whole picture of the city back, blurs it and puts it together again, for each piece of glass and every
// frame. A sheet over a picture that stands still may have it, what lies on the ride may not.
test('nothing that lies on the ride is frosted glass', () => {
  for (const f of ['style.css', 'touch.css']) assert.ok(!/backdrop-filter/.test(readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8')), f);
});
