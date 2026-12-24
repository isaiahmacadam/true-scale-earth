// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// St. Paul's Anglican Church in the West End: light enough for a phone, every corner a real place, a way up to both doors, flowers only when they bloom.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import * as church from '../cities/vancouver/models/st-pauls-anglican.js'; import { BASE, pt } from '../cities/vancouver/models/jervis-parts.js'; import { open } from '../cities/vancouver/models/jervis-yard.js';
const site = () => new Site({ height: () => 41.7, level: () => 41.6, ground: () => 41.7 }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('church, hall and garden stay light, are far lighter from afar, and have no broken corner', () => {
  const s = site(); church.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 15000 && all < 60000, String(all)); assert.ok(far < all / 10, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('steps lead up to the porch and a ramp to the side door', () => {
  const s = site(); church.build(s); const up = (u, v) => s.land.at(...pt(u, v), BASE + 9) - BASE; assert.ok(Math.abs(up(14, -9) - 2.32) < .02); assert.ok(up(14, -11.8) < 1); assert.ok(Math.abs(up(.5, 10.5) - 2.3) < .02); assert.ok(up(10, 12) > 1.2 && up(10, 12) < 1.8);
});
test('the garden blooms in its own weeks, and never without a date', () => {
  assert.deepEqual([117, 118, 148, 149].map((d) => open(d, 118, 148)), [false, true, true, false]);
  const s = site(); church.build(s); const seen = (day) => { for (const f of s.moving) f(.016, { x: -940, y: -140, z: 43, hour: 12, day }); return s.extra.filter((o) => o.visible).length; }, none = seen(undefined); assert.equal(seen(20), none); assert.ok(seen(130) > none); assert.equal(seen(300), none);
});
