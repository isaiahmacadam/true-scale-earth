// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { gather, lonLat, photoSpots, wrongWanted } from '../tools/photo-spots.mjs';
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const street = { name: 'High Street', cls: 'secondary' }, streets = { near: (x) => [{ s: street, x, y: 0, d: 5 }] }, front = (x, o) => ({ x, y: 10, wide: 20, busy: false, wall: true, shop: false, ...o });

test('a place leaves the map when its colours and shops are known', () => {
  assert.equal(gather([front(10), front(20)], streets, [])[0].walls, 2); assert.equal(gather([front(10, { wall: false }), front(20)], streets, [])[0].walls, 1);
  assert.deepEqual(gather([front(10, { wall: false })], streets, []), []);
});
test('it is warmer beside a sight and where shops are missing', () => {
  const heat = (b, finds = []) => gather([b], streets, finds)[0].heat; assert.ok(heat(front(10), [['Sight', 10, 10]]) > heat(front(10))); assert.ok(heat(front(10, { shop: true })) > heat(front(10)));
});
test('positions on Earth agree with pyproj (EPSG:3157 to EPSG:4617)', () => {
  const [lon, lat] = lonLat({ crs: 'EPSG:3157', origin: [491200, 5459100] }, 313, 429); assert.ok(Math.abs(lon + 123.1167092) < 1e-7 && Math.abs(lat - 49.2884522) < 1e-7);
  assert.throws(() => lonLat({ crs: 'EPSG:3857', origin: [0, 0] }, 0, 0));
});
test('the real list is complete, inside the map and leaves out the streets where people live outside', () => {
  assert.deepEqual(wrongWanted(root), []); const { spots } = photoSpots('vancouver', root); assert.ok(spots.length > 5 && spots.every((s) => s.what && s.from && s.pin.length === 2 && s.heat > 0 && s.heat <= 1));
  assert.ok(!spots.some((s) => !s.rough && s.at[0] > 1100 && s.at[0] < 1900 && s.at[1] > -400 && s.at[1] < -150)); assert.equal(new Set(spots.map((s) => s.id)).size, spots.length);
});
