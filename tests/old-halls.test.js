// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Labour Temple and the Odd Fellows Hall: light enough for a phone, no broken corner, every side turned to its own street, and nobody rides through the walls.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { quarry } from '../src/world/classical.js';
import * as labour from '../cities/vancouver/models/labour-temple.js'; import * as odd from '../cities/vancouver/models/odd-fellows-hall.js';
import * as L from '../cities/vancouver/models/parts/labour-parts.js'; import * as O from '../cities/vancouver/models/parts/oddfellows-parts.js';
const GROUND = 23, site = () => new Site({ height: () => GROUND, level: () => GROUND - .1, ground: () => GROUND }), count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

for (const [name, hall] of Object.entries({ 'Labour Temple': labour, 'Odd Fellows Hall': odd })) test(`${name}: light, far lighter from afar, no broken corner, walls all round, lamps above the ground`, () => {
  const s = site(); hall.build(s); const far = count(s); whole(s); const all = count(s); assert.ok(all > 20000 && all < 60000, String(all)); assert.ok(far < all / 6, String(far)); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
  assert.ok(s.walls.length >= 4, String(s.walls.length)); for (const l of s.lamps) assert.ok(l.z > GROUND && l.h > .5, JSON.stringify(l));
});
test('each street front reads from left to right for someone who stands before it', () => {
  for (const f of [L.dunsmuir, L.homer, O.pender, O.hamilton]) { const a = f(2, 30), b = f(6, 30), o = f(2, 30, 1), r = [b[0] - a[0], b[1] - a[1]], n = [o[0] - a[0], o[1] - a[1]]; assert.ok(Math.abs(Math.hypot(...r) - 4) < 1e-3); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-3); assert.ok(r[0] * n[1] - r[1] * n[0] < 0, 'the street is on the wrong side'); }
});
test('rough blocks can each have their own stone, and stay out of the openings', () => {
  const seen = new Set(), pts = [], F = { fine: (f) => f(), quad: (a, b, c, d, st) => { seen.add(st); pts.push(a, b, c, d); } }; quarry(F, (u, z, d) => [u, z, d], 0, 6, 0, 3, 0, [[3, 1, -1, 4, 0]], (u, z, q) => { assert.ok(q >= 0 && q < 1); return q < .5 ? 'pale' : 'dark'; });
  assert.deepEqual([...seen].sort(), ['dark', 'pale']); for (const [u] of pts) assert.ok(u <= 2.001 || u >= 3.999, String(u));
});
