// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The whole buildings you can walk through, in the real city: a walker comes in from the street and reaches every floor, nobody falls out or
// through, a bike stays outside, every seat works, and nothing is left behind when the building closes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { around } from './world.js'; import { Rider } from '../src/play/rider.js'; import { Seats } from '../src/play/seats.js'; import { enter, Insides } from '../src/world/inside.js'; import { listed } from '../src/city/own.js'; import { CLIPS } from '../src/life/gait.js';

const { buildings = [] } = JSON.parse(readFileSync(new URL('../cities/vancouver/rooms.json', import.meta.url))), idle = { go: 0, turn: 0 };

for (const spec of buildings) {
  const [x, y] = spec.at, { T, city } = await around({ x, y }, [spec.model || spec.file], 60), file = await import(`../cities/vancouver/rooms/${spec.file}.js`), b = await file.build(undefined, { bare: true }), floors = T.floors.length; city.near = () => [...city.tiles.values()]; const where = (r) => { const [u, v] = b.own(r.x, r.y); return `${u.toFixed(1)}, ${v.toFixed(1)}, height ${r.z.toFixed(2)}`; };
  const stand = (u, v, k) => { const r = new Rider(city, T); r.walk = true; r.place(...b.at(u, v), null, k === undefined ? undefined : b.levels[k] + .1); return r; }, open = () => enter(city, T, b, 'inside');
  // walks from one place of b.walk to the next. Returns the first one that it doesn't reach
  const follow = (r, way) => { let most = 0; for (const [i, [u, v, k]] of way.entries()) { const [px, py] = b.at(u, v); let n = 0; while (Math.hypot(px - r.x, py - r.y) > .5) { if (n++ > 3000) return `place ${i} (${u}, ${v}) is never reached, stuck at ${where(r)}`; const z = r.z; r.a = Math.atan2(py - r.y, px - r.x); r.update(1 / 60, { go: 1, turn: 0 }); most = Math.max(most, Math.abs(r.z - z)); } if (k !== undefined && Math.abs(r.z - b.levels[k]) > .1) return `place ${i} (${u}, ${v}) should be on storey ${k}, height ${r.z.toFixed(2)}`; } return most > .2 ? `a jolt of ${most.toFixed(2)} m` : null; };

  test(`${spec.file}: closed it is a wall, open you walk in from the street and up to every floor, and back out`, () => {
    const start = () => stand(...b.walk[0]); assert.ok(follow(start(), b.walk), 'through the closed front'); const shut = open(); assert.equal(follow(start(), b.walk), null); assert.equal(new Set(b.walk.map((p) => p[2]).filter((k) => k !== undefined)).size, b.k.length, 'a floor that nobody can reach'); const down = [...b.walk].reverse(), r = stand(down[0][0], down[0][1], down[0][2]); assert.equal(follow(r, down), null);
    const bike = start(); bike.walk = false; assert.ok(follow(bike, b.walk.slice(0, 6)), 'a bike rode in'); shut(); assert.ok(follow(start(), b.walk), 'still open after it closed'); assert.equal(T.floors.length, floors);
  });
  test(`${spec.file}: nobody walks through its walls, over its railings or into the open middle`, () => {
    const shut = open(), out = []; b.k.forEach((_, k) => { const from = b.walk.filter((p) => p[2] === k); for (let n = 0; n < 8; n++) { const [u, v] = from[n % from.length], r = stand(u, v, k); r.a = n * 2.4; for (let i = 0; i < 600; i++) { r.update(1 / 60, { go: 1, turn: 0 }); if (i % 70 === 0) r.a += 1.3 + n; const [u, v] = b.own(r.x, r.y), on = b.level(u, v, r.z); if (k && (on < 0 || Math.min(...b.levels.map((l) => Math.abs(l - r.z))) > .06 && ![...b.movers, ...b.stairs].some((m) => u > m.u0 - .4 && u < m.u1 + .4 && v > m.v0 - .3 && v < m.v1 + .3))) { out.push(`from storey ${k}: ${where(r)}`); break; } } } }); shut(); assert.deepEqual(out.slice(0, 8), [], `${out.length} walkers`);
  });
  test(`${spec.file}: every seat can be taken and lets you up again`, () => {
    const shut = open(), bad = []; for (const t of b.seats) { const r = stand(0, 0); r.place(...t.up, null, t.z + .1); for (let i = 0; i < 10; i++) r.update(1 / 60, idle); if (Math.hypot(r.x - t.up[0], r.y - t.up[1]) > .12 || Math.abs(r.z - t.z) > .06) { bad.push(`no room to stand beside the seat at ${where({ ...t, z: r.z })}`); continue; } const S = new Seats(r, city, T); S.extra = b.seats; if (!S.find()) bad.push(`never offered: ${where(t)}`); } shut(); assert.deepEqual(bad.slice(0, 8), [], `${bad.length} of ${b.seats.length}`);
  });
  test(`${spec.file}: who is in it has a movement that exists and a place of their own`, () => { const P = b.people; P.forEach((p, i) => { assert.ok(CLIPS[p.clip], p.clip); for (let j = i + 1; j < P.length; j++) assert.ok(P[j].k !== p.k || Math.hypot(P[j].u - p.u, P[j].v - p.v) > .5, `two people at ${p.u}, ${p.v} on storey ${p.k}`); }); });
  test(`${spec.file}: it is light enough, every shape is whole, and furniture is drawn around you`, async () => {
    const full = await file.build(), g = await full.finish(file.light), size = () => g.children.reduce((n, m) => n + m.geometry.index.count / 3 * (m.isInstancedMesh ? m.count : 1), 0), all = size(); for (const m of g.children) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(all < 300000, `${all} triangles`); assert.ok(g.children.length <= 24, `${g.children.length} draw calls`); let most = 0; for (const z of full.levels.slice(0, -1)) { full.around(z + 1.6); most = Math.max(most, size()); for (const { m, all, first } of full.copies) assert.ok(m.count <= all.length / 16 && first.every((i) => i <= all.length / 16)); } assert.ok(most <= all); full.around(full.levels[0]); if (full.k.length > 3) assert.ok(size() < all);
    const { data } = full.shape, n = data.length / 8; assert.ok(data.every(Number.isFinite)); let day = 0, lamp = 0; for (let i = 0; i < n; i++) { day = Math.max(day, data[i * 4 + 1]); lamp = Math.max(lamp, data[i * 4 + 3]); } assert.ok(day > .15 && day < 1.2, `daylight ${day}`); assert.ok(lamp > .1, `lamps ${lamp}`);
  });
}

// In version 1.58 the list of files was asked for in the old way, and no building opened any more
test('the file of every building is found the way the game asks for it', async () => {
  for (const spec of buildings) { let asked = 0; const own = listed('vancouver', { files: { [`/cities/vancouver/rooms/${spec.file}.js`]: async () => { asked++; throw new Error('far enough'); } } }), on = new Insides({ man: { id: 'vancouver', insides: [spec], own } }), say = console.error; console.error = () => {}; try { await on.build(on.list[0]); } finally { console.error = say; } assert.equal(asked, 1, spec.file); }
});
