// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { crashed, made, wrongIn } from '../tools/on-main.mjs';

const POSTS = 'WRONG vancouver posts that stand in a table, a bench or a sunshade: 12, limit 4', HOUSE = 'WRONG building at 120, -45: 2.4 m higher than the scan';
test('a fault that main has too stops nobody, a new or a worse one does', () => {
  assert.deepEqual(wrongIn(`ok    fine\n${POSTS}\nnote  x\n`), [POSTS]); assert.deepEqual(made([POSTS, HOUSE], [POSTS, HOUSE]), []); assert.deepEqual(made([POSTS], []), [POSTS]);
  const worse = POSTS.replace('12', '13'), better = POSTS.replace('12', '9'); assert.deepEqual(made([worse], [POSTS]), [worse]); assert.deepEqual(made([better], [POSTS]), []);
  const at = (x, y, by, side = 'higher') => `WRONG building at ${x}, ${y}: ${by} m ${side} than the scan`; assert.deepEqual(made([at(121, -44, 2.1)], [HOUSE]), [], 'better, and its middle moved a little');
  for (const l of [at(120, -45, 2.6), at(140, -45, 2.4), at(120, -45, 2.4, 'lower'), 'WRONG tower at 120, -45: 2.4 m higher than the scan']) assert.deepEqual(made([l], [HOUSE]), [l]);
});
test('a private detail, a new library and a check that crashed are never excused', () => { for (const l of ['WRONG private: access key in a.js:1', 'WRONG new libraries need the maintainer\'s yes: x', 'WRONG roam vancouver stopped with an error']) assert.deepEqual(made([l], [l]), [l]); });
test('a check that was killed or broke off halfway never passes, even when all it had found is on main too', () => {
  assert.ok(crashed(null, '')); assert.ok(crashed(1, 'Error: EISDIR\n    at x\n\nNode.js v22.24.0\n')); assert.ok(crashed(1, 'Traceback (most recent call last):\n  File "a.py"')); assert.ok(!crashed(1, '')); assert.ok(!crashed(0, 'a warning'));
  const dir = mkdtempSync(join(tmpdir(), 'on-main-')), f = join(dir, 'half.mjs'); writeFileSync(f, `console.log(${JSON.stringify(POSTS)}); throw new Error('halfway');`);
  const r = spawnSync(process.execPath, ['tools/on-main.mjs', process.execPath, f], { encoding: 'utf8' }); rmSync(dir, { recursive: true }); assert.equal(r.status, 1); assert.match(r.stdout, /broke off/);
});
test('the daily publish compares with the version that is online, and never passes without knowing which one that is', () => {
  const go = (AGAINST) => spawnSync(process.execPath, ['tools/on-main.mjs', process.execPath, '-e', `console.log(${JSON.stringify(POSTS)})`], { encoding: 'utf8', env: { ...process.env, AGAINST } }), r = go('main'); assert.notEqual(r.status, 0); assert.match(r.stderr, /whole commit/);
  const flow = readFileSync('.github/workflows/publish.yml', 'utf8'); for (const t of ['check', 'rides']) assert.match(flow, new RegExp(`env\\.ALONE == 'true' && env\\.DAILY \\|\\| '' \\}\\} node tools/${t}\\.mjs[^\\n]*\\n\\s+env:\\n\\s+AGAINST: \\$\\{\\{ fromJSON\\(needs\\.what\\.outputs\\.state\\)\\.before`));
});
