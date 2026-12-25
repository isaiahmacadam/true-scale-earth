// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { Newer, markOf, renew } from '../src/core/newer.js'; import { again, losing, lost } from '../src/core/patient.js'; import { mark } from '../tools/mark.mjs'; import { fileOf, load, marked, news } from '../src/city/format.js';

const page = (m) => `<head><meta name="map" content="${m}"></head>`;
const make = (online, now, more) => { const n = { asked: 0, said: [], opened: [], how: now }; n.it = new Newer({ news: { date: 0, missed: 0 }, mark: 'old', born: 1e6, look: async () => { n.asked++; return online; }, now: () => n.how, tell: (t) => n.said.push(t), go: (m) => { n.opened.push(m); }, ...more }); return n; };
const run = async (n, s) => { for (let i = 0; i < s; i++) await n.it.step(1); };

test('as long as every file comes, nothing is asked; files of the same version may lie a little apart', async () => { const n = make(page('new'), ['calm', false]); n.it.news.date = 1e6 + 30000; await run(n, 1000); assert.equal(n.asked, 0); });
test('a file that did not come: it asks a few times, and with the same map online all stays as it is', async () => {
  const n = make(page('old'), ['calm', true]); n.it.news.missed = 1; await run(n, 200); assert.equal(n.asked, 3); n.it.news.missed = 1; await run(n, 50); assert.equal(n.asked, 3); assert.deepEqual([n.said, n.opened], [[], []]);
  for (const html of ['', '<html>404</html>']) { const m = make(html, ['open', true]); m.it.news.missed = 1; await run(m, 200); assert.equal(m.opened.length, 0); }
});
test('newer files, though every one can be read: a new map opens once somebody stands still, one with only new code never does', async () => {
  const n = make(page('new'), ['busy', false]); n.it.news.date = 1e6 + 1e6; await run(n, 30); assert.equal(n.asked, 1); assert.equal(n.opened.length, 0); n.how = ['calm', false]; await run(n, 10); assert.deepEqual(n.opened, ['new']); assert.equal(n.said.length, 1); await run(n, 100); assert.equal(n.opened.length, 1);
  const c = make(page('old'), ['calm', false]); c.it.news.date = 1e6 + 1e6; await run(c, 1000); assert.equal(c.opened.length, 0); assert.equal(c.asked, 3);
});
test('in the air it waits for the landing, unless the ground is empty; a pause is never cut short; a ride goes on for a while', async () => {
  const n = make(page('new'), ['air', false]); n.it.news.missed = 1; await run(n, 1000); assert.equal(n.opened.length, 0); n.how = ['air', true]; await run(n, 3); assert.equal(n.said.length, 0); await run(n, 8); assert.equal(n.opened.length, 1);
  const p = make(page('new'), ['never', true]); p.it.news.missed = 1; await run(p, 1000); assert.deepEqual([p.said, p.opened], [[], []]); const r = make(page('new'), ['busy', false]); r.it.news.missed = 1; await run(r, 80); assert.equal(r.opened.length, 0); await run(r, 30); assert.equal(r.opened.length, 1);
  const o = make(page('new'), ['open', false]); o.it.news.missed = 1; await run(o, 3); assert.deepEqual([o.said, o.opened], [[], ['new']]);
});
test('each map is opened once: if it is not there afterwards it says so, and a browser that remembers nothing is left alone', async () => {
  const kept = {}, keep = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }; let loads = 0, notes = 0; const env = { keep, at: { href: 'https://x.test/?a#b', reload: () => loads++ }, doc: { lastModified: '12/24/2026 10:00:00', querySelector: () => ({ content: 'old' }) }, get: async (u, how) => { assert.equal(u, 'https://x.test/?a'); assert.equal(how.cache, 'no-store'); return { ok: true, text: async () => page('new') }; } };
  const a = renew(() => notes++, env); assert.equal(a.came, false); assert.equal(markOf(await a.look()), 'new'); assert.notEqual(a.go('new'), false); assert.deepEqual([loads, notes], [1, 1]); const b = renew(() => {}, env); assert.equal(b.came, true); assert.equal(b.go('new'), false); assert.equal(renew(() => {}, env).came, false); assert.equal(loads, 1);
  const n = make(page('new'), ['calm', true], { go: () => false }); n.it.news.missed = 1; await run(n, 20); assert.match(n.said[1], /did not arrive/); await run(n, 500); assert.equal(n.said.length, 2);
  assert.equal(renew(() => {}, { ...env, keep: { getItem() { throw 1; }, setItem() { throw 1; } } }).go('x'), false); assert.equal(loads, 1);
});
test('a part of the program that never came: the page opens once at a calm moment, and if it lacks one again the game goes on', async () => {
  const n = make(page('old'), ['busy', false], { lost: new Set([1]) }); await run(n, 20); assert.equal(n.opened.length, 0); n.how = ['calm', false]; await run(n, 10); assert.deepEqual(n.opened, ['old once more']); assert.doesNotMatch(n.said[0], /new version/); assert.equal(n.asked, 0);
  const m = make(page('new'), ['calm', false], { lost: new Set([1]), go: (to) => to === 'new' && m.opened.push(to) }); await run(m, 20); assert.equal(m.opened.length, 0); m.it.news.missed = 1; await run(m, 20); assert.deepEqual(m.opened, ['new'], 'a new map is still noticed');
});
test('a part that comes at the second try is not lost, one that never comes is, and a fault inside a part is something else', async () => {
  lost.clear(); let n = 0; const part = (times) => async () => { if (n++ < times) { const e = new TypeError('Importing a module script failed.'); losing(e); throw e; } return 1; };
  assert.equal(await again(part(2), [1, 1, 1]), 1); assert.equal(lost.size, 0); n = 0; await assert.rejects(again(part(9), [1, 1])); assert.equal(lost.size, 1); lost.clear(); losing(new ReferenceError('x is not defined')); assert.equal(lost.size, 0);
});
test('the mark changes with one byte of the map, and files of the city are asked for by it', async () => {
  const d = mkdtempSync(join(tmpdir(), 'mark-')); mkdirSync(join(d, 'a/tiles'), { recursive: true }); writeFileSync(join(d, 'a/tiles/0_0.bin'), 'one'); const m = mark(d); assert.match(m, /^[0-9a-f]{10}$/); assert.equal(mark(d), m); writeFileSync(join(d, 'a/tiles/0_0.bin'), 'two'); assert.notEqual(mark(d), m); assert.equal(mark(join(d, 'none')), '');
  marked('abc'); assert.equal(fileOf('./data/x/maps.bin'), './data/x/maps.bin?abc'); assert.equal(fileOf('https://a.b/data/x/tiles/1_-2.bin'), 'https://a.b/data/x/tiles/1_-2.bin?abc'); assert.equal(fileOf('./places.json'), './places.json'); assert.equal(fileOf('./data/x/a.bin?q'), './data/x/a.bin?q');
  const was = globalThis.fetch; globalThis.fetch = async (u) => { assert.equal(u, './data/x/far.bin?abc'); return new Response('bad', { headers: { 'last-modified': 'Thu, 24 Dec 2026 22:00:00 GMT' } }); }; try { news.missed = news.date = 0; await assert.rejects(load('./data/x/far.bin')); assert.equal(news.missed, 1); assert.equal(news.date, Date.UTC(2026, 11, 24, 22)); } finally { globalThis.fetch = was; marked(''); }
});
