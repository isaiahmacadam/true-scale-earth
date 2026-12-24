// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The two theatres on Granville Street: light enough for a phone, every corner a real place, their neon in one drawing for each and dark by day,
// and the figure on the Vogue behind its switch.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { bent, tubes } from '../src/world/neon.js'; import * as theatres from '../cities/vancouver/models/theatres.js';
const made = (all) => { const s = new Site({ height: () => 27, level: () => 27, ground: () => 27 }); theatres.build(s); if (all) whole(s); return s; }, count = (s) => s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

test('both theatres keep to the limit of a landmark in full detail and have no broken corner', () => {
  const s = made(true); assert.ok(count(s) > 30000 && count(s) < 160000, String(count(s))); for (const g of s.kit.parts) assert.ok(g.attributes.position.array.every(Number.isFinite));
});
test('all neon of a theatre is one drawing, and only seen from the streets around', () => {
  const s = made(false), neon = s.extra.filter((o) => o.geometry?.attributes.beat); assert.equal(neon.length, 2); for (const o of neon) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  const go = (x, y) => { for (const f of s.moving) f(.016, { x, y, z: 30, hour: 21 }); return neon.map((o) => o.visible); }; assert.deepEqual(go(0, -480), [true, true]); assert.deepEqual(go(3000, 3000), [false, false]);
});
test('a tube keeps its ends when its corners are bent round, and a closed one comes back to its start', () => {
  const p = [[0, 0, 0], [1, 0, 0], [1, 1, 0]], b = bent(p); assert.deepEqual([b[0], b.at(-1)], [p[0], p[2]]); assert.ok(b.length > 5 && !b.some((q) => q[0] === 1 && q[1] === 0));
  const s = { extra: [], moving: [] }, m = tubes(s, [{ p, c: '#ff0000', closed: true }]), a = m.geometry.attributes.position.array, n = a.length; assert.equal(m.geometry.index.count, 18); assert.deepEqual([...a.slice(0, 3)], [...a.slice(n - 3)]);
});
test('the figure on the Vogue can be taken back to a plain shape with one switch', () => {
  const text = readFileSync(new URL('../cities/vancouver/models/vogue-theatre.js', import.meta.url), 'utf8'); assert.equal((text.match(/const PLAIN = (true|false)/g) || []).length, 1); assert.match(readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8'), /Diana.*PLAIN/);
});
