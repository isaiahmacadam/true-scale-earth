// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The underpass below the Stanley Park Causeway: three strips that stay open from end to end, with room above.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js'; import { WEST, EAST, build } from '../cities/vancouver/models/causeway-underpass.js';

const DECK = 5, T = { ground: () => 1.3, level: () => 1.3, surface: () => 1.3, deck: () => DECK }, s = new Site(T); build(s); s.finish();
const LINES = { walk: [[-1165, 1117.1], [-1157.3, 1128], [-1131.8, 1152.8], [-1123.1, 1158.8]], bikes: [[-1164.2, 1125.6], [-1159.7, 1131.2], [-1131.7, 1158.2], [-1122.2, 1164.8]], raised: [[-1170, 1125.4], [-1161.7, 1135.8], [-1145.6, 1151], [-1131.8, 1163.7], [-1124.1, 1167.8]] };
const steps = (l) => l.slice(1).flatMap((b, i) => Array.from({ length: 40 }, (_, k) => l[i].map((v, d) => v + (b[d] - v) * k / 40)));
const far = (p, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - ax - dx * t, p[1] - ay - dy * t); };

test('nothing stops who walks or rides through, the parapets of the bridge above neither', () => {
  const walls = []; for (let i = 0; i < s.walls.length; i += 5) walls.push([...s.walls.slice(i, i + 4), -1e9]); for (let i = 0; i < s.rails.length; i += 6) walls.push([...s.rails.slice(i, i + 4), s.rails[i + 5]]);
  for (const [name, l] of Object.entries(LINES)) for (const p of steps(l)) for (const w of walls) assert.ok(w[4] > 3.2 || far(p, w) > .6, `${name}: a wall ${far(p, w).toFixed(2)} m from the middle at ${p.map((v) => v.toFixed(1))}`);
});
test('there are parapets on both sides of the bridge', () => { for (const edge of [WEST, EAST]) { const [a, b] = edge.slice(2, 4), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let top = 0; for (let i = 0; i < s.rails.length; i += 6) if (far(m, s.rails.slice(i, i + 4)) < .5) top = Math.max(top, s.rails[i + 4]); assert.ok(top > DECK + .9); } });
test('it is made of real numbers', () => { for (const k of ['walls', 'rails', 'lamps']) assert.ok((s[k] || []).flat().every((v) => typeof v !== 'number' || Number.isFinite(v)), k); });
