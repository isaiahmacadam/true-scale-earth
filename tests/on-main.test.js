// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { crashed, made, samePlaces, wrongIn } from '../tools/on-main.mjs';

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
test('the parts of a ride are compared each with itself', () => {
  const part = (k, n) => `WRONG vancouver places that hold the bike, part ${k} of 4, in 900 jumps around the landmarks: ${n}, limit 0`;
  assert.deepEqual(made([part(1, 1), part(2, 3)], [part(1, 1), part(2, 3)]), []); assert.deepEqual(made([part(1, 3), part(2, 3)], [part(1, 1), part(2, 3)]), [part(1, 3)]);
});
test('a check that ends with anything but 0 or 1 has not finished', () => { assert.ok(crashed(2, '')); assert.ok(crashed(137, '')); });
test('the daily publish never passes without knowing which version is online, and no list excuses a fault there', () => {
  const go = (code, AGAINST) => spawnSync(process.execPath, ['tools/on-main.mjs', '--online', process.execPath, '-e', code], { encoding: 'utf8', env: { ...process.env, AGAINST, GIT_ALLOW_PROTOCOL: 'none' } });     // and no internet
  for (const v of ['', 'main', 'null', '2026ae6']) { const r = go('', v); assert.notEqual(r.status, 0, `"${v}" passed`); assert.match(r.stderr, /whole commit/); }
  const [name, n] = Object.entries(JSON.parse(readFileSync('tools/known-faults.json', 'utf8')))[0], r = go(`console.log(${JSON.stringify(`WRONG ${name}: ${n}, limit 1`)})`, '0'.repeat(40)); assert.notEqual(r.status, 0, 'an old list let it pass');
  const flow = readFileSync('.github/workflows/publish.yml', 'utf8'); assert.match(flow, /^  DAILY: (node tools\/on-main\.mjs --online|'')(\s+#.*)?$/m, 'there, or switched off on purpose with two quotes');
  for (const t of ['check', 'rides']) assert.match(flow, new RegExp(`env\\.ALONE == 'true' && env\\.DAILY \\|\\| '' \\}\\} node tools/${t}\\.mjs[^\\n]*\\n\\s+env:\\n\\s+AGAINST: \\$\\{\\{ fromJSON\\(needs\\.what\\.outputs\\.state\\)\\.before`));
});
test('only what is shown of a place goes over to the version it is compared with', () => {
  const there = { a: { show: 'latest', areas: [1] }, b: { show: 'latest' } }; assert.deepEqual(samePlaces({ a: { show: 'hidden', areas: [2] }, c: { show: 'latest' } }, there), { a: { show: 'hidden', areas: [1] }, b: { show: 'latest' } });
  for (const show of [undefined, null, 'hiden', '2026ae6']) assert.deepEqual(samePlaces({ a: { show } }, { a: { show: 'hidden' } }), { a: { show: 'hidden' } }, `"${show}" went over`);
});
test('a check inside the check that breaks off says so by its name, so nothing excuses it', () => {
  const t = readFileSync('tools/check.mjs', 'utf8'); assert.equal(t.match(/spawnSync\(/g).length, 1, 'every one of them goes through the same line'); assert.match(t, /`\$\{f\} stopped with an error`/); const l = 'WRONG tools/check-images.mjs stopped with an error'; assert.deepEqual(made([l], [l]), [l]);
});

test('a small move or a tie in a different order is harmless, one extra fault still counts', () => {
  const at = (x) => `WRONG building at ${x}, -45: 2.4 m higher than the scan`;
  const old = [at(120), at(124)], moved = [at(122), at(119)];
  for (const order of [old, old.toReversed()]) {
    for (const next of [moved, moved.toReversed()]) assert.deepEqual(made(next, order), []);
    assert.deepEqual(made([...old, at(121)], order), [at(121)]);
  }
});
