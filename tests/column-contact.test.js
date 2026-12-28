// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { supports } from '../src/city/columns.js';
import { Line } from '../src/life/network.js';
import { Autopilot } from '../src/play/autopilot.js';
import { Rider } from '../src/play/rider.js';
import { solid } from '../src/play/contact.js';
import { Quad } from '../src/play/quad.js';
import { photoSpace } from '../src/play/float.js';
import { Solid } from '../src/world/solid.js';
import { rideColumns } from '../tools/check-columns.mjs';

const man = { grid: [0, 0], tile: 400, extent: [0, 0, 800, 800] };
const T = { deck: () => 10, ground: () => 0, surface: () => 0 };
const sky = { inCity: () => true, top: () => 0, water: () => null, deck: () => null, hard: () => false, broad: () => 0 };
const meta = { x: 0, y: 0, posts: [[399, 20, 1, 0, -9, 9, -4, 4], [30, 40, 1, 0, -1, 1, 0]] };
function place() {
  const city = new Solid(man), tile = { id: '0_0' }, r = new Rider(city, T);
  city.decks = null; city.near = () => [tile]; city.there = () => true;
  city.tiles.set(tile.id, tile);
  city.wait(tile, { columns: supports(meta, T), walls: [], rails: [], roofs: [] });
  Object.assign(r, { sky, fl: {}, x: 400, y: 20, z: 0, floor: 0, base: 0, on: true });
  return { city, r, tile };
}

test('thick and narrow shafts stop bikes at 6 and 100 km/h, also across a tile edge', () => {
  assert.deepEqual(rideColumns(man, T, meta), { drawn: 3, bad: [] });
  const rings = [], near = supports(meta, T, null, (ring, bottom, top) => rings.push([ring, bottom, top]));
  assert.deepEqual(near, supports(meta, T), 'the prebuilt ground has the same faces');
  assert.equal(rings.length, 3);
  for (const [i, [ring, bottom, top]] of rings.entries()) for (let k = 0; k < 10; k++) {
    const j = i * 60 + k * 6;
    assert.deepEqual(near.slice(j, j + 6), Float32Array.of(...ring[k], ...ring[k + 1], top, bottom));
  }
  assert.equal(supports(meta, { ...T, deck: () => 2 }), null);
});

test('the gap and the road above stay open, and the automatic rider sees the posts only below', () => {
  const { city, r, tile } = place();
  assert.equal(r.things(15).length, 2);
  assert.ok(city.atWall(403, 20, 0));
  assert.ok(!city.atWall(403, 20, 10));
  for (let y = 16; y < 24; y += .1) assert.deepEqual(r.collide(399, y, .36), [0, 0]);
  assert.ok(r.collide(401.8, 20, .34)[0] < 0);
  r.floor = r.base = r.z = 10;
  assert.deepEqual(r.collide(401.8, 20, .34), [0, 0]);
  assert.equal(r.things(15).length, 0);
  city.high = true;
  assert.equal([...city.wallsNear(403, 20)].length, 0, 'no change to people or traffic');
  city.tiles.delete(tile.id); city.dropWalls(tile.segs, tile.id);
  assert.equal(city.playerWalls(403, 20).length, 0);
});

test('a walker can leave a shaft that loads around them, then cannot walk back through it', () => {
  const { r } = place();
  Object.assign(r, { walk: true, x: 403, pace: 6, a: 0 });
  for (let i = 0; i < 240; i++) r.stepWalk(1 / 120, { go: 1, turn: 0 });
  assert.ok(r.x > 405 && r.z === 0);
  r.a = Math.PI;
  for (let i = 0; i < 300; i++) r.stepWalk(1 / 120, { go: 1, turn: 0 });
  assert.ok(Math.abs(r.x - 404.44) < .002 && r.z === 0);
});

test('the drone and aircraft hit a shaft below the deck', () => {
  const { city, r } = place(); city.high = true;
  const q = new Quad({ x: 399, y: 20, z: 3, a: 0, tip: 0, fov: 60 }, [399, 20, 3], photoSpace({ city, terrain: T, skyline: sky }));
  for (let i = 0; i < 40; i++) q.step(.016, { ahead: 1, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, swift: true });
  assert.ok(q.x < 401.9);
  for (const speed of [56, 90, 146]) {
    assert.ok(solid(r, 402, 20.05, 3, [speed, 0, 0])?.wall);
    assert.equal(solid(r, 402, 20.05, 10, [speed, 0, 0]), null);
  }
});

test('the automatic rider and walker pass a bridge column without changing the route', () => {
  for (const walk of [false, true]) {
    const { r } = place();
    Object.assign(r, { x: 403, y: 8, a: Math.PI / 2, walk });
    const path = [403, 8, 403, 29], line = new Line(new Float32Array(path));
    const p = new Autopilot(r, { quays: [] }, {}, { clock: 0 }), keys = { glance: [0, 0] };
    p.start(); p.way = p.road = line; p.s = 0; p.last = { quay: true };
    for (let i = 0; i < 600 && r.y < 23; i++) {
      p.drive(1 / 30, keys); r.update(1 / 30, keys);
      assert.ok(Math.hypot(r.x - 403, r.y - 20) > 1.1);
    }
    assert.ok(r.y >= 23 && !p.tries); assert.deepEqual([...line.p], path);
  }
});
