// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old hospital on Burrard Street: light enough for a phone, every corner a real place, and its stars only around Christmas.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import * as hospital from '../cities/vancouver/models/st-pauls-hospital.js'; import { hope, lightsOn } from '../cities/vancouver/models/hospital-yard.js';
const site = () => new Site({ height: () => 37, level: () => 37, ground: () => 37 }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the hospital keeps to the limit of a landmark in full detail, is far lighter from afar, and has no broken corner', () => {
  const s = site(); hospital.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 60000 && all < 160000, String(all)); assert.ok(far < all / 8, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('the wall of stars stands from the middle of November to the first days of January, and never without a date', () => {
  assert.deepEqual([1, 7, 8, 180, 315, 316, 358, 366].map(lightsOn), [true, true, false, false, false, true, true, true]);
  const s = site(), parts = hope(s), go = (day) => { for (const f of s.moving) f(.016, { x: -525, y: -500, z: 38, hour: 21, day }); return parts.map((o) => o.visible); };
  assert.ok(go(undefined).every((v) => !v)); assert.ok(go(180).every((v) => !v)); assert.equal(go(358)[2], true); assert.equal(go(358)[0], true); assert.ok(go(40).every((v) => !v));
});
