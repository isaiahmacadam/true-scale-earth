// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { KEY, Quiet } from '../src/play/quiet.js';
const make = () => { const seen = [], q = new Quiet((on) => seen.push(on)); return [q, seen]; }, still = { go: 0, turn: 0, stick: null };

test('taking in the view lasts until somebody moves', () => {
  const [q, seen] = make(), rider = { walk: true, v: 0 }; q.start(); for (let i = 0; i < 60 * 600; i++) q.step(1 / 60, still, rider);
  assert.equal(q.on, true); q.step(1 / 60, { ...still, go: 1 }, rider); assert.equal(q.on, false); assert.deepEqual(seen, [true, false]);
});
test('looking around does not end it, the same key does, and a step is not swallowed', () => {
  const [q] = make(); q.start(); assert.equal(q.key('ArrowLeft'), false); assert.equal(q.on, true); assert.equal(q.key(KEY), true); assert.equal(q.on, false);
  q.start(); assert.equal(q.key('KeyW'), false); assert.equal(q.on, false);
});
test('a bike that still rolls comes to rest softly', () => {
  const [q] = make(), r = { walk: false, v: 8 }; q.start(); q.step(1 / 60, still, r); assert.ok(r.v > 7.5); for (let i = 0; i < 300; i++) q.step(1 / 60, still, r); assert.ok(r.v < .01);
});
