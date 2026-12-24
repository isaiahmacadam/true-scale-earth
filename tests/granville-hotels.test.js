// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The four hotels in the 1000 block of Granville Street: light enough for a phone, every corner a real place, signs that can be written, and nobody rides through the walls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { GLYPHS } from '../src/world/neon.js'; import * as hotels from '../cities/vancouver/models/granville-hotels.js'; import { caps, capsWidth, front, LANE, pt } from '../cities/vancouver/models/parts/hotels-parts.js';
const site = () => new Site({ height: () => 25.6, level: () => 25.5, ground: () => 25.6 }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('the block stays light, is far lighter from afar, and has no broken corner', () => {
  const s = site(); hotels.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 30000 && all < 160000, String(all)); assert.ok(far < all / 6, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('the front reads from left to right for someone in the street, and the block goes back to the lane', () => {
  const f = front(), a = f(0, 30), b = f(10, 30), o = f(0, 30, 1), r = [b[0] - a[0], b[1] - a[1]], n = [o[0] - a[0], o[1] - a[1]]; assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'right hand'); assert.ok(Math.abs(Math.hypot(...r) - 10) < 1e-3); const p = pt(0, 0), q = pt(0, -LANE); assert.ok(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - LANE) < 1e-3);
});
test('bold letters know every letter they are asked for, and fill the width they say', () => {
  for (const c of 'KYABCDEFGHILMNOPRSTUVWX') assert.ok(GLYPHS.plain[c], c); let lo = 1e9, hi = -1e9; const F = { tri: (...p) => { for (const q of p.slice(0, 3)) { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); } }, quad() {} }; caps(F, (u, z, d) => [u, z, d], 'HOTEL', 4, 0, 1, 0, {}); assert.ok(Math.abs(hi - lo - capsWidth('HOTEL', 1)) < .02); assert.ok(Math.abs((hi + lo) / 2 - 4) < .02);
});
test('walls stand all round, and no lamp hangs under the ground', () => {
  const s = site(); hotels.build(s); assert.ok(s.walls.length >= 24, String(s.walls.length)); for (const l of s.lamps) assert.ok(l.z > 25.6 && l.h > 1, JSON.stringify(l));
});
