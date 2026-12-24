// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lines get lost when two changes to one function are joined, and Python only notices when it reaches the place, half an hour into a map build. This looks in a second.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../pipeline/check_names.py', import.meta.url)), have = spawnSync('python3', ['--version']).status === 0;

test('every name that a step of the map build uses is defined', { skip: !have && 'no Python here' }, () => { const r = spawnSync('python3', [file], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr); });
