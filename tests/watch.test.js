// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { startLight, cut, ending, lighter } from '../src/core/watch.js';
test('says why the page started again, and nothing after a normal end', () => {
  assert.equal(ending(null), null); assert.equal(ending({ end: 1 }), null); assert.equal(ending({ away: 1 }), null);
  assert.match(ending({}), /browser closed/); assert.match(ending({ why: 'the graphics card ran out of memory', end: 1 }), /^the graphics card/); assert.equal(ending({ end: 1, error: 'x is not a function' }), 'error: x is not a function');
});
test('a phone starts lighter after a crash, until one visit ended well, and for a month after the second', () => {
  const kept = {}, store = { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = structuredClone(v); } }, day = 864e5, visit = (was, at) => lighter(store, was, at * day), ok = { end: 1 };
  assert.equal(cut(null), false); assert.equal(cut({ error: 'x', end: 1 }), false); assert.equal(cut({ away: 1 }), false); assert.equal(cut({}), true); assert.equal(cut({ why: 'the graphics card ran out of memory', end: 1 }), true);
  assert.equal(visit(null, 100), 0); assert.equal(visit(ok, 100), 0); assert.equal(visit({}, 100), 1, 'after a crash'); assert.equal(visit(ok, 101), 0, 'the light one ended well');
  assert.equal(visit({}, 102), 2); assert.equal(visit(ok, 103), 2, 'twice: it stays light'); assert.equal(visit(ok, 133), 0, 'a month later it tries again');
});
test('a phone starts light every time, and what broke the game never comes back by itself', () => {
  const kept = {}, store = { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = structuredClone(v); } };
  // as main.js does it: what is saved goes in, what comes out is saved
  const start = (was, phone = true) => { const spare = phone ? lighter(store, was, 864e7) : 0, now = startLight(store.get('state', { quality: 'auto', sharp: 0 }), phone, spare > 0 && cut(was)); store.set('state', now); return now; }, pick = (quality, sharp = 0) => store.set('state', { quality, sharp });
  pick('ultra', 1); assert.deepEqual(start({ end: 1 }), { quality: 'auto', sharp: 1 }, 'the level lasted for one visit, the resolution stays');
  pick('ultra', 1); assert.deepEqual(start({}), { quality: 'auto', sharp: 0 }, 'a crash takes back both'); for (let k = 0; k < 4; k++) assert.deepEqual(start({ end: 1 }), { quality: 'auto', sharp: 0 }, 'also after good visits');
  pick('low'); assert.equal(start({ end: 1 }).quality, 'low'); pick('ultra', 1); assert.deepEqual(start({ end: 1 }, false), { quality: 'ultra', sharp: 1 }, 'a computer keeps its choice');
});
