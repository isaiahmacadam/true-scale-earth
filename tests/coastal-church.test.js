// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Coastal Church on West Georgia Street: light enough for a phone, every corner a real place, a way up to the doors, one front on each street, flowers only in May.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import * as church from '../cities/vancouver/models/coastal-church.js'; import { BASE, FRONT, REAR, alberni, georgia, pt } from '../cities/vancouver/models/parts/coastal-parts.js';
const site = () => new Site({ height: () => 30.55, level: () => 30.5, ground: () => 30.55 }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the church stays light, is far lighter from afar, and has no broken corner', () => {
  const s = site(); church.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 10000 && all < 40000, String(all)); assert.ok(far < all / 10, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('three low steps lead from the sidewalk to the doors, and walls stop whoever walks into the brick', () => {
  const s = site(); church.build(s); const up = (u, v) => s.land.at(...pt(u, v), BASE + 9) - BASE; assert.ok(Math.abs(up(21.6, 0) - .95) < .02); assert.ok(up(22.4, 0) > .55 && up(22.4, 0) < .9); assert.ok(up(24, 0) < .6);
});
test('both street fronts read from left to right and look away from each other', () => {
  for (const f of [georgia(FRONT), alberni(REAR)]) { const [a, b, out] = [f(-1, 5), f(1, 5), f(0, 5, 1)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [out[0] - m[0], out[1] - m[1]], r = [b[0] - a[0], b[1] - a[1]]; assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'right hand'); }
  const [g, a] = [georgia(FRONT)(0, 5, 1), alberni(REAR)(0, 5, 1)]; assert.ok(Math.abs(Math.hypot(g[0] - a[0], g[1] - a[1]) - (FRONT - REAR + 2)) < 1e-6);
});
test('the rhododendron blooms from late April to late May, and never without a date', () => {
  const s = site(); church.build(s); const seen = (day) => { for (const f of s.moving) f(.016, { x: -280, y: 200, z: 32, hour: 12, day }); return s.extra.filter((o) => o.visible).length; }, none = seen(undefined); assert.equal(seen(20), none); assert.ok(seen(130) > none); assert.equal(seen(300), none);
});
