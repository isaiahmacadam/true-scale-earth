// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hall of the public market on Granville Island, in the real city: every open door lets you in, and nobody walks through its walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around, man } from './world.js';
import { Rider } from '../src/play/rider.js';
import { Site } from '../src/world/site.js';
import { CLIPS } from '../src/life/gait.js';
import { doorway, ground } from '../src/world/sheds.js';
import { frame } from '../src/world/front.js';
import { HALL, at, inside } from '../cities/vancouver/models/granville-island-market-inside.js';

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url))), b = read('../cities/vancouver/models/granville-island-market.json').buildings[0], [x, y] = at(30, 13), { T, city } = await around({ x, y }, ['granville-island-market'], 90);
const skip = !man.models.includes('granville-island-market') && 'the published data is older than the market';      // until the next build of the data
const c = Math.cos(HALL.a), s = Math.sin(HALL.a), own = (r) => [(r.x - HALL.x) * c + (r.y - HALL.y) * s, (r.y - HALL.y) * c - (r.x - HALL.x) * s], within = (r, e = 0) => { const [u, v] = own(r); return u > e && u < HALL.W - e && v > e && v < HALL.D - e; };
const doors = Object.entries(b.l.open).flatMap(([i, list]) => { const w = b.w[i], q = ground(w, b.l, 3.87, [0, +i]), f = frame([w[0], w[1]], [w[2], w[3]]); return list.map((j) => { const [a, , e] = doorway(j * q.c, j * q.c + q.c, q.z, q.top); return { f, u: (a + e) / 2, name: `wall ${i}, bay ${j}` }; }); });
const from = ({ f, u }, out, walk = true) => { const [px, py] = f(u, 0, out), [qx, qy] = f(u, 0, -out), r = new Rider(city, T); r.walk = walk; r.place(px, py, null, out < 0 ? HALL.z + .1 : undefined); r.a = Math.atan2(qy - py, qx - px); return r; };

test('every open door of the market lets a walker in and out, on foot and by bike, without a jolt', { skip }, () => {
  assert.ok(doors.length >= 5); for (const d of doors) for (const walk of [true, false]) { const r = from(d, 2.2, walk); let most = 0; for (let i = 0; i < 400 && !within(r, .8); i++) { const z = r.z; r.update(1 / 60, { go: 1, turn: 0 }); most = Math.max(most, Math.abs(r.z - z)); }
    assert.ok(within(r, .8), `${d.name}: ${walk ? 'on foot' : 'by bike'} only as far as ${own(r).map((v) => v.toFixed(1))}`); assert.ok(Math.abs(r.z - HALL.z) < .05, `${d.name}: not on the floor, ${r.z.toFixed(2)}`); assert.ok(most < .12, `${d.name}: a jolt of ${most.toFixed(2)} m`);
    const o = from(d, -1.2, walk); for (let i = 0; i < 300 && within(o, -1); i++) o.update(1 / 60, { go: 1, turn: 0 }); assert.ok(!within(o, -1), `${d.name}: no way out`); }
});
test('nobody leaves the market through a wall or gets stuck between its stalls', { skip }, () => {
  const near = (r) => doors.some(({ f, u }) => { const [px, py] = f(u, 0, 0); return Math.hypot(r.x - px, r.y - py) < 3; });
  for (let k = 0; k < 24; k++) { const r = new Rider(city, T); r.walk = true; r.place(...at(k % 2 ? 2.5 : 28.5, k % 2 ? 13 : 12.9), null, HALL.z + .1); r.a = k / 24 * Math.PI * 2; for (let i = 0; i < 1500; i++) { r.update(1 / 60, { go: 1, turn: 0 }); if (i % 90 === 0) r.a += 1.1 + k; if (near(r)) break; assert.ok(within(r, .1), `at ${own(r).map((v) => v.toFixed(1))}`); assert.ok(Math.abs(r.z - HALL.z) < .3, `height ${r.z.toFixed(2)} at ${own(r).map((v) => v.toFixed(1))}`); } }
});
test('the people of the market stand on free floor, and what they do exists', { skip }, () => {
  const crew = read('../cities/vancouver/people.json').scenes.find((q) => q.what === 'crew'); assert.ok(crew.who.length > 9);
  for (const [px, py, , clip] of crew.who) { assert.ok(CLIPS[clip], clip); assert.ok(within({ x: px, y: py }, .5)); assert.ok(Math.abs(T.surface(px, py, T.ground(px, py) + 1) - HALL.z) < .02, 'not on the floor'); }
});
test('the hall is light enough for a phone', () => {
  const d = new Site(T); for (const make of inside(b, 0, 3.87)) make(d); let tri = 0, bytes = 0; for (const { geometry: g, count = 1, instanceMatrix: m } of d.extra) { tri += g.index.count / 3 * count; bytes += g.index.array.byteLength + (m?.array.byteLength || 0) + Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, 0); assert.ok(g.attributes.position.array.every(Number.isFinite)); }
  assert.ok(tri < 140000, `${tri} triangles`); assert.ok(bytes < 3.2e6, `${bytes} bytes`); assert.ok(d.extra.length <= 9, `${d.extra.length} draw calls`);
});
