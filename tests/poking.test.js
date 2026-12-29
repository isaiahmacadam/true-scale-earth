// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { poking } from '../tools/check-poking.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { Front, frame } from '../src/world/front.js';

const wall = { c: '#888' }, wood = { c: '#864' }, flat = { ground: () => 0, level: () => 0, surface: () => 0 }, HOUSE = [[0, 0], [10, 0], [10, 8], [0, 8]];
// a house of 10 x 8 x 9 m, and what else is in it
const places = (more) => { const s = new Site(flat), F = new Front(s); F.prism(HOUSE, 0, 9, wall); more(F); F.done(); return poking(s, () => 0).length; };
const sheet = (F, ...p) => F.flat(p.map(([x, y]) => [x, y, 5]), wood, false);
test('a ceiling or a fin that comes out of a room at a slant is found', () => {
  assert.equal(places((F) => sheet(F, [6, 1], [11, 3], [6, 5])), 1);
  assert.ok(places((F) => F.block(frame([7, 2], [8, 3]), 0, 4, .1, 7, -.1, 4, wood)) > 0);
});
test('what stays inside, stands out squarely or goes on outside is not', () => {
  assert.equal(places((F) => sheet(F, [6, 1], [9.9, 3], [6, 5])), 0);
  assert.equal(places((F) => F.block(frame([10, 0], [10, 8]), 2, 5, 6, 5.3, -2, 1.5, wood)), 0);
  assert.equal(places((F) => sheet(F, [6, 1], [18, 5], [6, 7])), 0);
});
test('nothing comes through the panels of the scooped tower', async () => { const s = new Site(flat); (await import('../cities/vancouver/models/scooped-tower.js')).build(s); assert.deepEqual(poking(whole(s), () => 14), []); });
test('what is left in other models only gets less, and says why it is there', () => { for (const city of readdirSync(new URL('../cities/', import.meta.url))) { const f = new URL(`../cities/${city}/poking.json`, import.meta.url); if (existsSync(f)) for (const [name, m] of Object.entries(JSON.parse(readFileSync(f)).models)) assert.ok(m.places > 0 && (m.todo || m.why)?.length > 10, name); } });
