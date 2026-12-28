// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Killarney Manor: light enough, no broken corner, the same on both sides, a free way from the street to the door, and a simple shape for phones across the street.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { U } from '../src/core/shared.js'; import { device } from '../src/world/small.js'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';
import * as manor from '../cities/vancouver/models/killarney-manor.js'; import { DOOR, LANDING, WALL, pt, side } from '../cities/vancouver/models/parts/killarney-parts.js';
const level = (x, y) => 10.2 - Math.max(0, y + 1509) * .15, site = () => new Site({ height: level, level: (x, y) => level(x, y) - .1, ground: level }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);
const json = (f) => JSON.parse(readFileSync(new URL(`../cities/vancouver/${f}.json`, import.meta.url)));

test('the house is light, far lighter from afar, and has no broken corner', () => {
  const s = site(); manor.build(s); const simple = s.extra.filter((o) => o.isGroup && o.userData.settle).flatMap((o) => o.children).reduce((n, m) => n + m.geometry.index.count / 3, 0); whole(s); const all = count(s);
  assert.ok(all > 25000 && all < 80000, String(all)); assert.ok(simple > 1000 && simple < all / 8, String(simple)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('its walls go once around, turned outward, each with its mirror image', () => {
  const n = WALL.length, area = WALL.reduce((a, [u, v], i) => { const [p, q] = WALL[(i + 1) % n]; return a + (u * q - p * v) / 2; }, 0); assert.ok(area > 1900 && area < 2350, `${area} m² on the ground`);
  for (let i = 0; i < 31; i++) assert.ok(Math.abs(side(i).l - side(30 - i).l) < 1e-6, `wall ${i}`);
});
test('one walks from the sidewalk to the door, and the wall along the street holds', () => {
  const s = site(); manor.build(s); const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), hits = (a, b) => { let k = 0; const cross = (c, d) => turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b); for (const [l, n] of [[s.walls, 5], [s.rails, 6]]) for (let i = 0; i < l.length; i += n) if (cross([l[i], l[i + 1]], [l[i + 2], l[i + 3]])) k++; return k; };
  for (const u of [-.8, 0, .8]) assert.equal(hits(pt(u, 50), pt(u, DOOR + .3)), 0, `${u} m beside the middle`); assert.ok(hits(pt(8, 50), pt(8, 45))); assert.ok(hits(pt(0, DOOR + .3), pt(0, DOOR - 1))); assert.ok(Math.abs(s.land.at(...pt(0, 21)) - LANDING) < .01, 'the landing carries');
});
test('the mapped house is not drawn a second time, and its garden is listed', () => {
  const marks = json('landmarks'); assert.equal(Object.values(marks).filter((m) => m.model === 'killarney-manor').length, 1); assert.ok(marks._models.files.includes('killarney-manor')); assert.ok(json('greenery').places.some((p) => /Killarney/.test(p.name)));
});
test('a phone across the street keeps the simple shape', () => {
  const s = site(), was = U.uLevel.value, eye = U.uEye.value.clone(); device.small = true; U.uLevel.value = 0;
  try { manor.build(s); const [x, y] = pt(0, 62); U.uEye.value.set(x, 11, -y); for (const move of s.moving) move(.1, { x, y, z: 11, hour: 12 }); assert.equal(s.extra.filter((o) => o.isGroup && o.userData.settle).flatMap((o) => o.children).filter((o) => o.isGroup).length, 0); } finally { U.uLevel.value = was; U.uEye.value.copy(eye); device.small = false; }
});
