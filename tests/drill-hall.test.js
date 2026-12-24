// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The drill hall on Beatty Street: light enough for a phone, every corner a real place, its tanks and guns there to walk round and not through.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { segment } from '../src/world/gothic.js'; import * as hall from '../cities/vancouver/models/beatty-drill-hall.js'; import { pt } from '../cities/vancouver/models/drill-hall-parts.js';
const site = () => new Site({ height: () => 19.3, level: () => 19.2, ground: () => 19.3 }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the drill hall keeps to the limit of a landmark in full detail, is far lighter from afar, and has no broken corner', () => {
  const s = site(); hall.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 60000 && all < 160000, String(all)); assert.ok(far < all / 15, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('both tanks and both guns stop somebody who rides into them', () => {
  const s = site(); hall.build(s); const inside = ([x, y]) => { let n = 0; for (let i = 0; i < s.walls.length; i += 5) { const [ax, ay, bx, by] = s.walls.slice(i, i + 4); if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) n++; } return n % 2 === 1; };
  for (const [u, v] of [[18.1, 18.9], [-17.15, 19.2], [25.95, 18.3], [-25.3, 18.3]]) assert.ok(inside(pt(u, v)), `${u}`); assert.ok(!inside(pt(0, 21)));
});
test('a low arch starts and ends at its springing line and is highest in the middle', () => {
  const o = segment(3, 1.5, 0, 2, .6); assert.ok(Math.abs(o.R - (1.5 ** 2 + .6 ** 2) / 1.2) < 1e-9); assert.equal(o.h, .6); assert.equal(o.low, true);
});
