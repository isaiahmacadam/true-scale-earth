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

test('an experimental visit recovers only after a broken foreground page or a lost graphics context', async () => {
  const { experiments, previous, visit } = await import('../src/experimental.js'), { watch } = await import('../src/core/watch.js');
  const e = experiments(false);
  const held = new Set(), locks = {
    async request(name, work) { held.add(name); try { await work(); } finally { held.delete(name); } },
    async query() { return { held: [...held].map(name => ({ name })) }; },
  };
  const page = new EventTarget(), canvas = new EventTarget(), saved = {}, store = {
    get: (k, d) => saved[k] ?? d, set: (k, v) => { saved[k] = structuredClone(v); },
  };
  let id = 0; page.crypto = { randomUUID: () => String(++id) };
  const listen = globalThis.addEventListener, doc = globalThis.document;
  globalThis.addEventListener = page.addEventListener.bind(page); globalThis.document = { hidden: false };
  const send = name => page.dispatchEvent(new Event(name));
  try {
    watch(canvas, store, () => {});
    const leave = visit(page, locks), first = saved.run.tab;
    assert.ok(first && held.has(first));
    const check = async (what, was, expected) => {
      const last = await previous(was, locks), state = { experimental: true, quality: 'xultra' };
      assert.equal(e.restore(state, cut(last)), expected, what);
      assert.equal(state.quality, expected ? 'ultra' : 'xultra', what);
      assert.equal(e.restore({}, cut(last)), false);
      assert.equal(lighter({ get: (_, d) => d, set() {} }, last) > 0, expected, what + ' on phone');
    };
    await check('second window', saved.run, false);
    document.hidden = true; send('visibilitychange');
    await check('another tab', saved.run, false);
    await check('background tab put to sleep', { away: 1, tab: 'gone' }, false);
    document.hidden = false; send('visibilitychange');
    const running = saved.run;
    send('pagehide'); await Promise.resolve();
    assert.ok(!held.has(first));
    await check('closed normally', saved.run, false);
    await check('reload', { end: 1, away: 1 }, false);
    send('pageshow');
    assert.ok(held.has(saved.run.tab) && saved.run.tab !== first);
    await check('back through history', saved.run, false);
    await check('foreground crash while a different page is open', running, true);
    await check('lost context', { ...saved.run, why: 'lost' }, true);
    leave(); await Promise.resolve();
    assert.equal(saved.run.tab, undefined); assert.equal(held.size, 0);
    send('pageshow'); assert.equal(held.size, 0);
  } finally { globalThis.addEventListener = listen; globalThis.document = doc; }
});
