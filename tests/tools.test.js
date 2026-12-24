// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';

// Two changes that each work can break a tool together, by using the same name twice. Then the check stops before it has looked at anything.
test('every tool can be read by Node', () => {
  const dir = fileURLToPath(new URL('../tools/', import.meta.url)); for (const f of readdirSync(dir).filter((f) => f.endsWith('.mjs'))) { const r = spawnSync(process.execPath, ['--check', dir + f], { encoding: 'utf8' }); assert.equal(r.status, 0, `${f}: ${r.stderr.split('\n').find((l) => /Error/.test(l))}`); }
});
