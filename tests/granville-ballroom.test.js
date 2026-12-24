// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ballroom at 868 Granville Street: light enough for a phone, every corner a real place, both ends alike, and nobody rides through its walls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import * as ballroom from '../cities/vancouver/models/granville-ballroom.js'; import { BASE, EAST, REAR, WEST, main, pt, shoulders } from '../cities/vancouver/models/parts/ballroom-parts.js'; import { BAND } from '../cities/vancouver/models/parts/ballroom-front.js';
const site = () => new Site({ height: () => 28.6, level: () => 28.5, ground: () => 28.6 }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the ballroom stays light, is far lighter from afar, and has no broken corner', () => {
  const s = site(); ballroom.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 15000 && all < 60000, String(all)); assert.ok(far < all / 6, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('the front reads from left to right along the street and is as long as on the laser scan', () => {
  const [a, b, out] = [main(-1, 5), main(1, 5), main(0, 5, 1)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [out[0] - m[0], out[1] - m[1]], r = [b[0] - a[0], b[1] - a[1]]; assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'right hand');
  const [p, q, z] = [pt(WEST, 0), pt(EAST, 0), pt(WEST, REAR)]; assert.ok(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - 45.7) < .1); assert.ok(Math.abs(Math.hypot(p[0] - z[0], p[1] - z[1]) - 36.3) < .1);
});
test('the white band goes down with the street, and every opening is one line from foot to foot', () => {
  for (let i = 1; i < BAND.length; i++) { assert.equal(BAND[i][0], BAND[i - 1][1]); assert.ok(BAND[i][3] < BAND[i - 1][3]); } const l = shoulders(0, 4, 5, 1); assert.deepEqual([l[0], l.at(-1)], [[0, 1], [4, 1]]); for (let i = 1; i < l.length; i++) assert.ok(l[i][0] >= l[i - 1][0]); assert.equal(Math.max(...l.map((p) => p[1])), 5);
});
test('walls stand all round, and no lamp hangs under the ground', () => {
  const s = site(); ballroom.build(s); assert.ok(s.walls.length >= 20); assert.ok(Math.abs(s.roofs[0] - BASE - 13.6) < 1e-6); for (const l of s.lamps) assert.ok(l.z > 28.6 && l.h > 1, JSON.stringify(l));
});
