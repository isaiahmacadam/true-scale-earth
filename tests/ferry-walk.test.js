// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// On foot from the hall over the tracks to the ferries and back: along the covered walkway, over the landing and down the stairs. Whoever
// stays below, on the street or on the tracks, keeps a free way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { around } from './world.js'; import { Rider } from '../src/play/rider.js'; import { frame } from '../src/world/station.js'; import { WALK } from '../cities/vancouver/rooms/parts/waterfront-station-plan.js';

const { T, city } = await around({ x: 745, y: 200 }, ['waterfront'], 60); city.near = () => [...city.tiles.values()];
const along = frame(WALK.from, [...WALK.from, ...WALK.to]), pier = frame([830, 242], [0, 0, 41.1, 21.2]), at = (f, S, t) => f(S, t, 0).slice(0, 2);
const walk = (way, z) => {
  const r = new Rider(city, T); r.walk = true; r.place(...way[0], null, z); let most = 0; for (const [i, [x, y]] of way.entries()) { let n = 0; while (Math.hypot(x - r.x, y - r.y) > .5) { if (n++ > 6000) assert.fail(`place ${i} is never reached, stuck at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, height ${r.z.toFixed(2)}`); const was = r.z; r.a = Math.atan2(y - r.y, x - r.x); r.update(1 / 60, { go: 1, turn: 0 }); most = Math.max(most, Math.abs(r.z - was)); } } assert.ok(most < .25, `a jolt of ${most.toFixed(2)} m`); return r.z;
};

const way = [at(along, 6, 0), at(along, 60, 1.5), at(along, 104, -1), at(pier, -51, 5.6), at(pier, -46, 5.6), at(pier, -32, 5.6), at(pier, -27, 3), at(pier, -10, 3)];
test('the walkway leads down to the ferries, and back up', () => { assert.ok(walk(way, 13.5) < 1.7); assert.ok(walk([...way].reverse(), 1.5) > 13); });
test('from the street into the terminal beside the stairs', () => assert.ok(walk([at(pier, -36, -6), at(pier, -35, 1), at(pier, -27, 1), at(pier, -10, 3)], 3) < 1.7));
test('below the walkway the way is free', () => assert.ok(walk([at(along, 60, -12), at(along, 60, 12)], 3.5) < 4.5));
test('nobody leaves the walkway through its windows', () => { for (const [S, side] of [[20, 6], [50, -6], [90, 6]]) { const r = new Rider(city, T); r.walk = true; r.place(...at(along, S, 0), null, 13.4); const [x, y] = at(along, S, side); r.a = Math.atan2(y - r.y, x - r.x); for (let i = 0; i < 300; i++) r.update(1 / 60, { go: 1, turn: 0 }); assert.ok(r.z > 11, `down at ${r.z.toFixed(1)}`); } });
