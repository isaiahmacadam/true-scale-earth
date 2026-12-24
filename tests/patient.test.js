// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The city opens only once its landmarks stand, also on a slow or broken connection.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { again, gather } from '../src/core/patient.js';
const wait = (ms) => new Promise((go) => setTimeout(go, ms)), quietly = { failed: () => {} };

test('a file that fails is fetched again, and marked as missing when it never comes', async () => {
  let n = 0; assert.equal(await again(async () => { if (++n < 3) throw new Error('gone'); return 7; }, [1, 1]), 7); assert.equal(n, 3);
  await assert.rejects(again(async () => { throw new Error('gone'); }, [1]), (e) => e.missing && e.message === 'gone');
});

test('one landmark that fails does not end the wait for the others', async () => {
  const built = [], g = gather(['a', 'b', 'c'], async (k) => { if (k === 'a') throw Object.assign(new Error('gone'), { missing: true }); await wait(k === 'c' ? 60 : 20); return k + k; }, (what, k) => { assert.equal(what, k + k); built.push(k); }, quietly);
  assert.equal(g.share(), 0); await wait(40); assert.equal(Math.round(g.share() * 3), 2); assert.deepEqual(await g.enough, ['a']); assert.deepEqual(built, ['b', 'c']); assert.equal(g.share(), 1);
});

test('it waits as long as something still comes, and gives up when nothing does', async () => {
  const slow = gather(['a', 'b', 'c', 'd'], (k) => wait({ a: 60, b: 120, c: 180, d: 240 }[k]), () => {}, { quiet: 100, step: 5 }); assert.deepEqual(await slow.enough, []); assert.equal(slow.share(), 1);
  const dead = gather(['a', 'b'], (k) => k === 'a' ? wait(5) : new Promise(() => {}), () => {}, { quiet: 60, step: 5 }); assert.deepEqual(await dead.enough, ['b']);
  const bug = gather(['a'], async () => 1, () => { throw new Error('a mistake in the model'); }, quietly); assert.deepEqual(await bug.enough, [], 'nothing is missing, so the page need not start again');
  assert.deepEqual(await gather([], () => {}, () => {}).enough, []);
});

test('nobody starts to ride by the clock alone', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), at = main.split('\n').filter((l) => /placed = true/.test(l)); assert.equal(at.length, 1); assert.match(at[0], /marks\.enough\.then/); assert.match(main, /if \(p >= 1\) arrive\(\)/); assert.match(main, /placed \? 1 : [^)]*marks\.share\(\)/);
});
