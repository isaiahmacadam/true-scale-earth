// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Faults that came up again and again: the page about them, the check for doors, and what a new city may have.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { judge, sayDoor, surface } from '../tools/check-doors.mjs'; import { FIRST, limitsOf, shareOf } from '../tools/limits.mjs';

const page = readFileSync('docs/COMMON_FAULTS.md', 'utf8');
test('every program and page that the list of faults names is there, and every fault says why, what to do and what finds it', () => {
  for (const [, f] of page.matchAll(/((?:tools|pipeline|tests)\/[\w-]+\.(?:mjs|py|json|js)\b)/g)) assert.ok(existsSync(f), f);
  for (const [, f] of page.matchAll(/\]\(([\w./]+\.md)/g)) assert.ok(existsSync(`docs/${f}`), f);
  const [, land, houses, things, moving, light] = page.split(/^## /m).slice(1); for (const part of [land, houses, things, moving, light]) { const rows = part.split('\n').filter((l) => /^\| (?!What it|--)/.test(l) && !l.startsWith('|--')); assert.ok(rows.length > 4); for (const r of rows) { const cells = r.split('|').slice(1, -1).map((c) => c.trim()); assert.equal(cells.length, 4, r); assert.ok(cells.every((c) => c.length > 10), r); } }
});
test('a check that looks at a city on the map is named on the page', () => {
  const jobs = readFileSync('tools/world-checks.mjs', 'utf8'); for (const [, f] of jobs.matchAll(/from '\.\/(check-[\w-]+)\.mjs'/g)) if (!['check-flight', 'check-autopilot'].includes(f)) assert.ok(page.includes(`${f}.mjs`), `${f} is missing in docs/COMMON_FAULTS.md`);
});
test('a door opens on to the ground before it', () => {
  // one square of ground, 10 m wide, that rises from 0 to 1 m towards the east
  const at = [[0, 0, 0], [10, 0, 1], [10, 10, 1], [0, 10, 0]], ground = surface({ pos: at.flatMap(([x, y, z]) => [x, z, -y]), nor: at.flatMap(() => [0, 127, 0, 0]), idx: [0, 1, 2, 0, 2, 3] });
  assert.ok(Math.abs(ground(5, 5, .5) - .5) < 1e-6); assert.equal(ground(11, 5, .5), null); assert.equal(ground(5, 5, -3), null);       // a deck more than 2.2 m above the floor is another storey
  assert.equal(judge(.5, .5), null); assert.equal(judge(.66, .5), null); assert.equal(judge(1, .5), 'above'); assert.equal(judge(0, .5), 'below'); assert.equal(judge(0, null), 'nothing'); assert.equal(judge(.75, .5, true), null);
  assert.match(sayDoor({ kind: 'below', type: 'bakery', x: 1, y: 2, by: .5 }), /50 cm below the ground/);
});
test('a new city may have at most as many faults as Vancouver for its size, none of the worst kinds, and the same budgets', () => {
  const all = limitsOf(FIRST), half = shareOf(all, .5), big = shareOf(all, 3);
  assert.equal(half.roughRides, Math.floor(all.roughRides / 2)); assert.equal(half.ground.gap, Math.floor(all.ground.gap / 2)); assert.equal(half.doors.above, Math.floor(all.doors.above / 2));
  for (const l of [half, big]) { assert.equal(l.roam.through, 0); assert.equal(l.ground.roadway, 0); assert.equal(l.openEdges.high, 0); assert.equal(l.tileKB, all.tileKB); assert.deepEqual(l.landmark, all.landmark); }
  assert.equal(big.ground.gap, +all.ground.gap); assert.equal(JSON.stringify(half), JSON.stringify(shareOf(all, .5)));
});
