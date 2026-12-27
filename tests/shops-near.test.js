// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The fronts of a tile change between plain wall, shell and full detail as you come and go: never two at once, never none in between.
import test from 'node:test'; import assert from 'node:assert/strict'; import { coverShops, Shops, lettering } from '../src/world/shops.js'; import { buildDetails, buildShells } from '../src/city/shopfronts.js';

const front = { a: [3, 4], t: [1, 0], o: [0, -1], W: 7, z: 10, low: 9.9, high: 9.98, top: 14.2, H: 4.2, type: 30, name: '', line: '', walk: 4.5, no: 12, ground: () => 9.95 };
globalThis.document ??= { createElement: () => ({ getContext: () => ({ measureText: () => ({ width: 40 }), fillText() {} }) }) };
test('a street of shops comes and goes without a gap', async () => {
  await lettering();
  const asked = [], on = new Set(), tile = { id: 'a', stone: [{ from: 21, count: 30, all: 30, plain: 6, backs: 9 }], at: [0, 0], shops: [{ x: 0, y: 0, z: 0, type: 30 }], worker: { postMessage: (m) => asked.push(m.what) }, group: { add: (m) => on.add(m), remove: (m) => on.delete(m) } }, city = { tiles: new Map([['a', tile]]), mats: { shops: {} }, version: 0 }, S = new Shops(city);
  const answer = () => { while (asked.length) { const what = asked.shift(); S.arrive('a', what === 'shell' ? buildShells([front]) : buildDetails([front]), what); } }, go = (x) => S.update(x, 0, 0, 12);
  coverShops(tile); go(2000); assert.equal(asked.length, 0); go(650); assert.equal(tile.stone[0].from, 30); assert.equal(tile.stone[0].count, 21, 'the wall stays while loading'); answer(); assert.equal(tile.stone[0].from, 21); assert.equal(tile.stone[0].count, 24, 'the shell replaces the wall'); assert.equal(on.size, 1, 'a shell'); go(100); assert.equal(on.size, 1, 'the shell stays until the rest is there'); answer(); assert.equal(on.size, 2, 'shop and signs, without the shell');
  go(160); assert.equal(asked.length, 0, 'some slack'); go(300); assert.equal(on.size, 2, 'nothing goes before the shell is back'); answer(); assert.equal(on.size, 1);
  go(100); go(300); answer(); assert.equal(on.size, 1, 'an answer that comes too late is not used'); go(100); answer(); assert.equal(on.size, 2); go(3000); assert.equal(on.size, 0); assert.equal(tile.stone[0].from, 30); assert.equal(tile.stone[0].count, 21, 'the plain front is back'); go(100); go(3000); answer(); assert.equal(on.size, 0); go(650); answer(); assert.equal(on.size, 1);
});
