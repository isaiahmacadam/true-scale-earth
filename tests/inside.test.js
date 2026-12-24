// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// No tree and no lamp stands inside a building (tools/check-inside.mjs, pipeline/23_inside.py).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Faces, checkInside, inside, room, sayInside } from '../tools/check-inside.mjs';

// a wall along the y axis at x = 0, 20 m long and `high` metres, and a roof behind it
const wall = (high, roof) => { const f = new Faces(); for (const p of [[0, -10, 0, 0, 10, 0, 0, 10, high], [0, -10, 0, 0, 10, high, 0, -10, high]]) f.add(p, 'a wall'); if (roof) for (const p of [[0, -10, roof, -20, -10, roof, -20, 10, roof], [0, -10, roof, -20, 10, roof, 0, 10, roof]]) f.add(p, 'a roof', 0); return f; };
const tree = (x, r = 2) => [x, 0, 0, 8, r, 0];

test('a trunk in a wall or under a roof is a fault, a tree beside the wall is none', () => {
  assert.equal(inside(tree(.1), wall(12)).what, 'trunk in a wall'); assert.equal(inside(tree(-3), wall(12, 5)).what, 'trunk under a roof'); assert.equal(inside(tree(2.5), wall(12)), null); assert.equal(inside(tree(30), wall(12)), null);
});

test('boughs may touch a wall but not come out behind it, and a low wall is no matter', () => {
  const w = inside(tree(.5), wall(12)); assert.equal(w.what, 'boughs through a wall'); assert.ok(Math.abs(w.deep - 1.5) < .01, `${w.deep} m`); assert.equal(inside(tree(1.3), wall(12)), null); assert.equal(inside(tree(.5), wall(2)), null);
  const [wide, whose] = room(tree(1, 3), wall(12).near(1, 0, 3), .4); assert.equal(whose, 'a wall'); assert.ok(Math.abs(wide - 1.4) < .01, `the crown may be ${wide} m wide`); assert.equal(inside(tree(1, wide), wall(12)), null);
});

const cities = readdirSync(new URL('../cities', import.meta.url)).filter((c) => { try { return JSON.parse(readFileSync(new URL(`../public/data/${c}/city.json`, import.meta.url))).models.includes('central-library'); } catch { return false; } });
test('beside the library no tree and no lamp stands in its walls', { skip: !cities.length && 'no map files here' }, async () => {
  for (const city of cities) { const { trees, out } = await checkInside(city, [356, -560, 90]); assert.ok(trees > 20, `${trees} trees`); assert.deepEqual(out.map(sayInside), [], 'run pipeline/23_inside.py, the last step of the map build'); }
});

test('a crown keeps out of the barrier of a raised road, and a tree below one stays lower', async () => {
  const { raised } = await import('../tools/check-inside.mjs'), T = { rideable: (x) => x > 2, deck: (x) => x > 2 ? 8 : null };      // a road 8 m up that begins 2 m east of the trunk
  assert.ok(raised([0, 0, 0, 16, 6, 0], T, 0).wide < 3.5); assert.equal(raised([0, 0, 0, 5, 3, 0], T, 0).wide, Infinity); assert.equal(raised([-9, 0, 0, 16, 6, 0], T, 0).wide, Infinity);
  assert.ok(raised([5, 0, 0, 9, 3, 0], T, 0).trunk); assert.ok(!raised([5, 0, 0, 5, 3, 0], T, 0).trunk); assert.ok(!raised([5, 0, 8, 9, 3, 0], T, 0).trunk, 'it stands on the road itself, in a planter');
});
