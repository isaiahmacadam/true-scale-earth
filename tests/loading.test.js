// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The way from an empty page to the first ride: what is loaded first, in which order the landmarks come, and a progress that tells the truth.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { PARTS, way } from '../src/intro/way.js'; import { NEAR, away, order, raising } from '../src/world/raising.js'; import { ahead as list } from '../tools/ahead.mjs'; import { FIRST, ahead, take } from '../src/core/ahead.js'; import { again } from '../src/core/patient.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), DIR = new URL('../public/data/vancouver', import.meta.url).pathname, man = JSON.parse(readFileSync(`${DIR}/city.json`));

test('the progress only counts upwards, names the first thing that is missing, and is full only when all is done', () => {
  const heard = []; assert.ok(Math.abs(Object.values(PARTS).reduce((s, [k]) => s + k, 0) - 1) < 1e-9); assert.equal(way.p, 0); assert.equal(way.now, 'map');
  way.set('map', .5); way.set('map', .2); heard.push(way.p); way.set('streets', .5); heard.push(way.p); assert.equal(way.now, 'map'); way.set('map', 1); heard.push(way.p); assert.equal(way.now, 'streets'); way.set('streets', 1); way.set('light', .99); heard.push(way.p); assert.equal(way.ready, false); assert.ok(way.p < 1); way.set('light', 7); heard.push(way.p); assert.ok(way.ready && Math.abs(way.p - 1) < 1e-9); assert.deepEqual(heard, [...heard].sort((a, b) => a - b));
});
test('the page that is shown first says what the first step is', () => { assert.equal(read('index.html').match(/class="doing">([^<]+)/)[1], PARTS.map[1]); });

test('what stands around the player comes first, then what looks largest from there', () => {
  const at = { kiosk: [900, 0, 5], bridge: [3000, 0, 900], tower: [300, 0, 20], shed: [5000, 0, 5] }; assert.equal(away(at.tower, 0, 0), 280); assert.equal(away(undefined, 0, 0), 0); assert.deepEqual(order(Object.keys(at), at, 0, 0), ['tower', 'bridge', 'kiosk', 'shed']);
});
// the landmarks a, c and e are near, b and d are far; `e` has no place
const AT = { a: [0, 0, 10], b: [NEAR + 200, 0, 10], c: [100, 0, 10], d: [9000, 0, 10] }, wait = (ms) => new Promise((go) => setTimeout(go, ms));
async function raised(names, code, more = {}) {
  const up = [], failed = []; globalThis.document = { hidden: false }; const r = raising(names, AT, { code, raise: (n, c) => { assert.equal(c, n + n); if (n === more.bug) throw new Error('a mistake in the model'); return () => up.push(n); }, you: () => ({ x: 0, y: 0, rides: up.length > 2 }), get: (f) => again(f, [1]), failed: (n) => failed.push(n), ...more }); return { r, up, failed };
}
test('every landmark is put up once, the near ones before `first`, however late their files come', async () => {
  const { r, up, failed } = await raised(['d', 'b', 'c', 'e', 'a'], async (n) => { await wait(n === 'a' ? 60 : 5); return n + n; }); assert.equal(r.near, 0); assert.deepEqual(await r.first, []); assert.deepEqual([...up].sort(), ['a', 'c', 'e']); assert.equal(up.at(-1), 'a', 'the others need not wait for the late one'); assert.equal(r.near, 1); await r.all; assert.deepEqual(up.slice(3), ['b', 'd']); assert.deepEqual(failed, []); assert.equal(r.share, 1);
});
test('one that fails is asked for again, and then named, but does not end the wait for the others', async () => {
  let n = 0; const { r, up, failed } = await raised(['a', 'b', 'c', 'e'], async (k) => { if (k === 'c' && ++n) throw new Error('gone'); await wait(k === 'e' ? 40 : 2); return k + k; }); assert.deepEqual(await r.first, ['c']); assert.equal(n, 2); assert.deepEqual([...up].sort(), ['a', 'e']); await r.all; assert.deepEqual(up.at(-1), 'b'); assert.deepEqual(failed, ['c']);
  const bug = await raised(['a', 'e'], async (k) => k + k, { bug: 'a' }); assert.deepEqual(await bug.r.first, [], 'nothing is missing, so the page need not start again'); assert.deepEqual(bug.up, ['e']);
});
test('while somebody rides, a landmark is put up a few ms at a time, before that all at once', async () => {
  for (const rides of [true, false]) {
    let turns = 0, last = null; const up = [], r = raising(['a'], AT, { you: () => ({ x: 0, y: 0, rides }), code: async () => 1, raise: () => function* () { for (let i = 0; i < 6; i++) { const t = performance.now(); while (performance.now() - t < 4); const now = await_.n; if (now !== last) { turns++; last = now; } yield; } up.push('a'); } });
    const await_ = { n: 0 }, tick = setInterval(() => { await_.n++; }, 1); await r.all; clearInterval(tick); assert.deepEqual(up, ['a']); assert.equal(turns > 3, rides, `${turns} turns`);
  }
});
test('it waits as long as something still comes, and gives up when nothing does', async () => {
  const slow = await raised(['a', 'c', 'e'], async (k) => { await wait({ a: 60, c: 120, e: 180 }[k]); return k + k; }, { quiet: 100, step: 5 }); assert.deepEqual(await slow.r.first, []); assert.equal(slow.up.length, 3);
  const dead = await raised(['a', 'c'], async (k) => k === 'a' ? k + k : new Promise(() => {}), { quiet: 60, step: 5 }); assert.deepEqual(await dead.r.first, ['c']); await dead.r.all; const none = await raised([], async () => {}); assert.deepEqual(await none.r.first, []); assert.equal(none.r.near, 1); assert.equal(none.r.share, 1);
});
test('nobody starts to ride by the clock alone', () => {
  const main = read('src/main.js'), at = main.split('\n').filter((l) => /placed = true/.test(l)); assert.equal(at.length, 1); assert.match(at[0], /sites\.first\.then/); assert.match(main, /if \(p >= 1 && placed\) arrive\(\)/); assert.equal(main.match(/\barrive\(\)/g).length, 2);
});

test('the list made with the game knows the first files and where the landmarks of the city stand', async () => {
  const { at, size } = await list(DIR); assert.deepEqual(Object.keys(size), FIRST); for (const n of Object.keys(at)) assert.ok(man.models.includes(n) && at[n].every(Number.isFinite), n); assert.ok(Object.keys(at).length > man.models.length * .9);
  const near = man.models.filter((n) => away(at[n], ...man.spawn.xy) < NEAR); assert.ok(near.length > 5 && near.length < man.models.length / 2, `${near.length} landmarks have to stand before the ride`);
});
test('the large files follow the program and the list of what the city has, each is handed out once', async () => {
  const asked = [], was = globalThis.fetch; let go; globalThis.fetch = async (u) => { asked.push(u.split('/').at(-1)); return new Response(u.endsWith('.json') ? '{"size":{},"at":{}}' : 'abc'); };
  try { ahead(new Promise((f) => { go = f; })); await new Promise((f) => setTimeout(f, 20)); assert.deepEqual(asked, ['places.json', 'ahead.json', 'city.json']); go(); assert.equal(new TextDecoder().decode(await take('terrain')), 'abc'); assert.equal(asked.length, 2 + FIRST.length); await assert.rejects(take('terrain')); } finally { globalThis.fetch = was; }
});
test('a device that is short of memory gets the landmarks far away only when somebody comes closer', async () => {
  let x = 0; const { r, up } = await raised(['a', 'b', 'c', 'd', 'e'], async (k) => k + k, { reach: () => 1500, step: 5, you: () => ({ x, y: 0, rides: false }) }); await r.all; assert.deepEqual([...up].sort(), ['a', 'b', 'c', 'e'], '`all` does not wait for the one far away'); assert.equal(r.share, 1);
  await wait(60); assert.equal(up.length, 4); x = 8000; await wait(80); assert.equal(up.at(-1), 'd');
});
