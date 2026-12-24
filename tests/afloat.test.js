// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Floating offices stand above the water, and the check that finds ordinary buildings in the sea.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Site } from '../src/world/site.js'; import { around } from '../tools/check-afloat.mjs';

const dir = new URL('../cities/vancouver/models/', import.meta.url), { buildings } = JSON.parse(readFileSync(new URL('marina-buildings.json', dir))), terrain = { ground: () => -2, level: () => -2 };

test('a floating building stands on a raft above the water', () => { for (const b of buildings) assert.ok(b.l.raft > 0 && b.g + b.lift > .35 + .4, `${b.i}: its floor lies in the water`); });
test('models are made of real numbers', async () => { const s = new Site(terrain); (await import(new URL('marina-buildings.js', dir))).build(s); s.finish().traverse((o) => { if (o.isMesh) for (const [k, a] of Object.entries(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite), k); }); });
test('the check tells open water from a dock', () => {
  const house = [[0, 0], [10, 0], [10, 6], [0, 6]], sea = () => true; assert.deepEqual(around(house, sea, () => false), [1, 0]); assert.equal(around(house, (x) => x > 5, () => false)[0], .25); assert.equal(around(house, sea, (x, y) => y < 0)[1], 1 / 8);
});
