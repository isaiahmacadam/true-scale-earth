// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A bad version must be gone within minutes, so the website always has to know which one was there before.
import test from 'node:test'; import assert from 'node:assert/strict'; import { online, plan } from '../tools/version.mjs';

const A = 'a'.repeat(40), B = 'b'.repeat(40), C = 'c'.repeat(40);
test('each version remembers the one before it, and "back" swaps the two', () => {
  const first = plan(null, { event: 'workflow_dispatch', head: A }); assert.deepEqual(first, { go: true, new: true, sha: A, state: { live: A, before: null, paused: false } });
  const second = plan(first.state, { event: 'workflow_dispatch', head: B }); assert.deepEqual(second.state, { live: B, before: A, paused: false });
  assert.deepEqual(plan(second.state, { event: 'workflow_dispatch', head: B }).state, second.state, 'the same version again keeps the way back');
  const back = plan(second.state, { event: 'workflow_dispatch', back: true, head: C }); assert.deepEqual(back, { go: true, new: false, sha: A, state: { live: A, before: B, paused: true } });
  assert.equal(plan(back.state, { event: 'workflow_dispatch', back: true, head: C }).sha, B); assert.equal(plan(first.state, { event: 'workflow_dispatch', back: true, head: B }).wrong, true);
  assert.deepEqual(plan(back.state, { event: 'workflow_dispatch', head: C }).state, { live: C, before: A, paused: false });
});
test('a change to places.json keeps the version, and the daily run knows when to stay still', () => {
  const now = { live: A, before: B, paused: false }; assert.deepEqual(plan(now, { event: 'push', head: C }), { go: true, new: false, sha: A, state: now });
  const day = { event: 'schedule', alone: true, head: C }; assert.equal(plan(now, day).sha, C); for (const [s, o] of [[null, day], [{ ...now, paused: true }, day], [now, { ...day, changed: false }]]) assert.ok(plan(s, o).stop);
  assert.ok(plan({ live: 'x; rm', before: '$(y)' }, day).stop); assert.equal(plan(now, { ...day, known: false }).wrong, true, 'a version that nobody has'); assert.equal(plan(now, { event: 'workflow_dispatch', head: C, known: false }).sha, C);
});
test('only a missing page counts as a first publish', async () => {
  assert.equal(await online(async () => ({ status: 404 })), null); assert.deepEqual(await online(async () => ({ ok: true, json: () => ({ live: A }) })), { live: A }); await assert.rejects(online(async () => ({ status: 503 }), 0));
});
