// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gangways: from a quay to a dock, not too steep, and clear of each other. The first `guess` ways are measured: the longest in the scan is
// 33 m. Those set by rule stay below 24 m.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const { ways, guess } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangways.json', import.meta.url)));

test('gangways are walkable: from a quay to a dock, not too steep, and clear of each other', () => { assert.ok(ways.length > 30); ways.forEach(([x, y, u, v, , w], i) => { const l = Math.hypot(u - x, v - y); assert.ok(l > 10 && l < (i < guess ? 34 : 24), `${x}, ${y}: ${l} m`); assert.ok(w > 1 && w < 6, `${x}, ${y}: ${w} m wide`); ways.slice(i + 1).forEach(([a, b, c, d], k) => { for (const t of [0, .5, 1]) assert.ok(Math.hypot(x + (u - x) * t - a - (c - a) * t, y + (v - y) * t - b - (d - b) * t) > (i + 1 + k < guess ? 2.5 : 4), `${x}, ${y}`); }); }); });

import { railScales } from '../src/city/tile.worker.js';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';
import { railHeight } from '../src/world/scatter.js';
import { edgeModels } from '../src/world/edges.js';

test('rail lengths count only panels, including those on decks, and old tiles still use two metres', () => {
  const ok = [8, 16, 9, 82, 17, 19];
  assert.equal(railScales({ ok, meta: {} }), undefined);
  assert.deepEqual([...railScales({ ok, meta: { spans: [[1, 150], [3, 125]], last: [1, 2] } })], [1, 1, 1, -.75, -1, .625]);
  const models = edgeModels();
  for (const key of ['railBlack', 'railGrey', 'railWhite', 'railCable']) {
    const { post, position } = models[key].attributes, h = [];
    for (let i = 0; i < post.count; i++) if (post.getX(i)) {
      h.push(position.getY(i)); assert.ok(Math.abs(position.getZ(i) + 1) < .1);
    }
    assert.ok(Math.min(...h) < .03 && Math.max(...h) >= .99, key);
  }
  for (const g of Object.values(models)) g.dispose();
});

test('panels meet at a crest even when their centres are lower', () => {
  const T = { level: (x, y) => 4 - y ** 2 * .2 };
  const [a, up] = railHeight(T, 0, .75, 4.15 - .75 ** 2 * .2, 0, 16, .75);
  const [b, down] = railHeight(T, 0, -1, 3.95, 0, 16, 1);
  assert.ok(Math.abs(a + up - 4.15) < 1e-6 && Math.abs(b - down - 4.15) < 1e-6);
});

test('a rider clears the cut ends at each gangway heading and still hits the rail beside the opening', () => {
  for (const [x, y, u, v, , width = 1.5] of ways) {
    const a = Math.atan2(v - y, u - x), c = Math.cos(a), s = Math.sin(a), half = .45, side = Math.min(.7, width / 2) + half;
    const tile = { cars: [], objs: [x - s * side, y + c * side, 0, a, 16], scales: railScales({ ok: [16], meta: { spans: [[0, half * 200]], last: [0] } }) };
    const rider = new Rider({ near: () => [tile], wallsNear: () => [] }, { surface: () => 0 });
    rider.x = x; rider.y = y; rider.floor = 0; rider.boxes = rider.things(4);
    for (let i = -12; i <= 15; i++) assert.deepEqual(rider.collide(x + c * i / 10, y + s * i / 10, .36), [0, 0]);
    assert.ok(Math.hypot(...rider.collide(x - s * side, y + c * side, .36)) > 0);
  }
});

test('the first post and the sides of the landing stop a rider all the way up to the quay', async () => {
  const { slope } = await import('../src/world/gangway.js'), site = { rails: [], run() {} };
  const { BOARDING } = await import('../src/world/marina.js');
  slope(site, [0, 0, 4], [16, 0, 1], 2.1); BOARDING.pop();
  const walls = [];
  for (let i = 0; i < site.rails.length; i += 6) {
    const [ax, ay, bx, by, top, bot] = site.rails.slice(i, i + 6);
    walls.push({ ax, ay, bx, by, top, bot });
  }
  const r = new Rider({ wallsNear: () => walls }, { surface: () => 4 });
  r.floor = r.z = 4;
  for (const x of [0, .2, .4, .6, .8]) {
    assert.deepEqual(r.collide(x, 0, .36), [0, 0]);
    for (const side of [-1, 1]) assert.ok(side * r.collide(x, side * .9, .34)[1] < 0, `side at ${x} m`);
  }
});

test('a gull stays on the short panel at the end of the quay', async () => {
  const { Lunch } = await import('../src/play/lunch.js'), lunch = new Lunch({ people: () => null });
  const tile = { objs: [0, 0, 4, 0, 19], scales: [-.3] };
  const [p] = lunch.perches({ city: { near: () => [tile] }, x: 0, y: 1 });
  assert.ok(Math.abs(p.y) < .3);
});

test('posts follow the built walk, including the end that meets ordinary paving', () => {
  const T = { level: (x, y) => 3 - .2 * y, step: () => .15, land: { at: (x, y) => y > .5 ? null : 3.1 } };
  const [z, rise] = railHeight(T, 0, 0, 3.1, 0, 19, 1);
  assert.ok(Math.abs(z - rise - 2.95) < 1e-6);
  assert.ok(Math.abs(z + rise - 3.1) < 1e-6);
  T.land.at = () => 4.27;
  assert.deepEqual(railHeight(T, 0, 0, 4.27, 0, 19, 1), [4.27, 0]);
});

test('the path across the head of the Hinge Park bridge is clear of posts and still has its floor', async () => {
  const { build } = await import('../cities/vancouver/models/hinge-park.js');
  const { BOARDING } = await import('../src/world/marina.js');
  const site = { extra: [], moving: [], rails: [], run(points, surface) { if (!surface) this.floor = points; },
    solid() {}, box() {}, rod() { return this; }, afterwards() {} };
  build(site); BOARDING.pop();
  assert.equal(site.floor[0][0][2], 3.72);
  assert.ok(site.floor[0][0][0] < 754 && site.floor[0][1][0] < 754);
  const rods = [], walls = [];
  site.extra[0].userData.makes[0]({ raw() {}, rod(a, b) { rods.push(a, b); return this; } });
  assert.ok(rods.length && Math.min(...rods.map(p => p[0])) > 754.4);
  for (let i = 0; i < site.rails.length; i += 6) {
    const [ax, ay, bx, by, top, bot] = site.rails.slice(i, i + 6);
    walls.push({ ax, ay, bx, by, top, bot });
  }
  const rider = new Rider({ wallsNear: () => walls }, { surface: () => 3.72 });
  rider.floor = rider.z = 3.72;
  for (const x of [753.7, 753.9, 754, 754.1]) for (let i = -20; i <= 20; i++)
    assert.deepEqual(rider.collide(x, -1511.55 + i / 10, .36), [0, 0]);
  assert.ok(Math.hypot(...rider.collide(755, -1510.8, .36)) > 0);
});

test('the automatic rider stands panels on built walks and leaves raised panels alone', () => {
  const city = new Solid({});
  const tile = { trees: [], cars: [1, 1, 3, 0, 0], objs: [1, 1, 3, 0, 16, 2, 1, 8, 0, 16, 3, 1, 2, 0, 16], high: [0, 64, 0] };
  city.settle(tile, { at: (x) => x < 3 ? 4.67 : null });
  assert.deepEqual([tile.objs[2], tile.objs[7], tile.objs[12], tile.cars[2]], [4.67, 8, 2, 4.67]);
});

test('the city keeps a mapped treetop, a planted tree and a tree in a pot distinct when settling a tile', () => {
  const city = new Solid({}), tile = { id: 'a', trees: [1, 0, 2, 8, 0, 0, 2, 0, 2, 8, 0, 0, 3, 0, 2, 8, 0, 0], objs: [], cars: [] };
  assert.equal(city.settle(tile), false);
  city.terrain = { land: { at: () => 5 } }; city.planted = { a: [2] }; city.potted = new Set([3]);
  assert.equal(city.settle(tile), true);
  assert.deepEqual(tile.trees, [1, 0, 5, 5, 0, 0, 2, 0, 5, 8, 0, 0, 3, 0, 2, 8, 0, 0]);
});

test('each side rail joins two posts in one span, stops a rider and leaves the approach clear', async () => {
  const { build } = await import('../cities/vancouver/models/gangways.js'), { Site } = await import('../src/world/site.js');
  const { joins } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangway-returns.json', import.meta.url)));
  const { BOARDING } = await import('../src/world/marina.js'), count = BOARDING.length;
  const terrain = { level: () => 3 }, s = new Site(terrain), d = new Site(terrain), bars = [], walls = [];
  d.rod = (a, b) => bars.push([a, b]);
  try { build(s); } finally { BOARDING.length = count; }
  for (const group of s.extra) for (const make of group.userData.makes) make(d);
  for (let i = 0; i < s.rails.length; i += 6) {
    const [ax, ay, bx, by, top, bot] = s.rails.slice(i, i + 6);
    walls.push({ ax, ay, bx, by, top, bot });
  }
  const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const rider = new Rider({ wallsNear: () => walls }, { surface: () => 3.15 });
  rider.floor = rider.z = 3.15;
  assert.ok(joins.length);
  for (const [x, y, tx, ty, angle] of joins) {
    const [, , u, v, , w] = ways.find(([p, q]) => x === p && y === q), a = Math.atan2(v - y, u - x), c = Math.cos(a), t = Math.sin(a);
    const side = Math.sign((ty - y) * c - (tx - x) * t), offset = side * (w / 2 + .03), post = [x - t * offset, y + c * offset];
    assert.ok(distance(post, [tx, ty]) <= 2);
    let p = post;
    for (let i = 0; i < 2; i++) {
      const wall = walls.find(({ ax, ay }) => distance(p, [ax, ay]) < .001);
      assert.ok(wall, `missing guard at ${p}`);
      const q = [wall.bx, wall.by];
      assert.equal(bars.filter(([a, b]) => distance(a, p) < .001 && distance(b, q) < .001).length, 6);
      const push = rider.collide((p[0] + q[0]) / 2 - t * .1, (p[1] + q[1]) / 2 + c * .1, .34);
      assert.ok(Math.hypot(...push) > .1);
      p = q;
    }
    assert.ok(distance(p, [tx, ty]) <= .091);
    for (const offset of [0, -.01, .01, .035, .06, .055]) {
      const end = [tx + offset * Math.cos(angle), ty + offset * Math.sin(angle)];
      assert.equal(bars.filter(([a, b]) => distance(a, p) < .001 && distance(b, end) < .001).length, 1);
    }
    for (let i = -12; i <= 15; i++) assert.deepEqual(rider.collide(x + c * i / 10, y + t * i / 10, .36), [0, 0]);
  }
});

import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from '../tools/rock.mjs';

const base = new URL('../public/data/vancouver/', import.meta.url);
const city = JSON.parse(readFileSync(new URL('city.json', base)));
function packed(name) {
  const b = gunzipSync(readFileSync(new URL(name, base)));
  return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

test('gangway 50 left meets the closing post when the quay is fitted before rounding', () => {
  // Full Vancouver pack, tile 4_7, black panel 69. The older two-metre tiles
  // cannot tell where this cut ends. Fitting those rounded centres misses by 57 mm.
  const { joins } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangway-returns.json', import.meta.url)));
  const [x, y, u, v] = ways[50], a = 21456 * 2 * Math.PI / 65535, half = 1.73 / 2;
  const post = [-704.82 + .015 * Math.cos(a) + half * Math.sin(a), 922.40 + .015 * Math.sin(a) - half * Math.cos(a)];
  const left = joins.filter(([p, q, tx, ty]) => p === x && q === y && (ty - y) * (u - x) > (tx - x) * (v - y));
  assert.equal(left.length, 1, 'expected one return on gangway 50 left');
  const [, , tx, ty, angle] = left[0], mm = Math.hypot(tx - post[0], ty - post[1]) * 1000;
  assert.ok(mm < 1 && Math.abs(angle - a) < .00001, `gangway 50 left off by ${mm.toFixed(1)} mm and ${Math.abs(angle - a).toFixed(5)} rad`);
});

test('the end of each return is on the mapped marina rail, at its post on fitted tiles', () => {
  const { joins } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangway-returns.json', import.meta.url)));
  for (const [, , x, y, angle] of joins) {
    const [x0, y0] = city.grid || city.extent;
    const tile = packed(`tiles/${Math.floor((x - x0) / city.tile)}_${Math.floor((y - y0) / city.tile)}.bin`);
    const { meta, ok, oa, oxy } = tile, scales = railScales(tile);
    assert.ok(ok.some((kind, i) => {
      if (kind !== 16) return false;
      const a = oa[i] * 2 * Math.PI / 65535, c = Math.cos(a), s = Math.sin(a);
      const dx = x - meta.x - oxy[i * 2] / 50, dy = y - meta.y - oxy[i * 2 + 1] / 50;
      const along = dx * s - dy * c, across = dx * c + dy * s - .015;
      // Before fitting, the cut lies on the original two-metre panel. After
      // fitting it must coincide with one of the posts actually drawn.
      if (!scales) return Math.abs(along) <= 1.02 && Math.abs(across) < .02 && Math.abs(a - angle) < .01;
      const half = Math.abs(scales[i]);
      return Math.abs(across) < .001 && Math.abs(a - angle) < .00001 &&
        (Math.abs(along + half) < .001 || (scales[i] < 0 && Math.abs(along - half) < .001));
    }), `no marina rail at ${x}, ${y}`);
  }
});

test('the floor continues from the real quay to the plate at gangway 49 and inside each return', async () => {
  const { build } = await import('../cities/vancouver/models/gangways.js'), { Site } = await import('../src/world/site.js');
  const { BOARDING } = await import('../src/world/marina.js'), count = BOARDING.length;
  const terrain = landOf(packed('terrain.bin'), city, base), site = new Site(terrain);
  const [x, y, u, v] = ways[49], a = Math.atan2(v - y, u - x), c = Math.cos(a), s = Math.sin(a);
  const at = (l, d) => [x + c * l - s * d, y + s * l + c * d];
  try { build(site); } finally { BOARDING.length = count; }
  terrain.addLand(site.tiles);
  const height = terrain.surface(...at(.1, 0), 4);
  assert.ok(height > 3 && height < 3.6);
  for (let i = -30; i <= 0; i++) for (let j = -35; j <= 0; j++) {
    const p = at(i / 50, j / 50);
    assert.ok(Math.abs(terrain.surface(...p, 4) - height) < .2, `missing floor at ${p}`);
  }
  const { joins } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/gangway-returns.json', import.meta.url)));
  for (const [hx, hy, tx, ty] of joins) {
    const [, , bx, by, , width] = ways.find(([px, py]) => hx === px && hy === py);
    const a = Math.atan2(by - hy, bx - hx), c = Math.cos(a), s = Math.sin(a);
    const side = Math.sign((ty - hy) * c - (tx - hx) * s), d = side * (width / 2 + .03);
    let x = hx - s * d, y = hy + c * d;
    for (let k = 0; k < 2; k++) {
      const j = site.rails.findIndex((p, i) => i % 6 === 0 && Math.hypot(p - x, site.rails[i + 1] - y) < .001);
      assert.ok(j >= 0);
      const [, , ex, ey, top] = site.rails.slice(j, j + 5);
      for (let n = 0; n <= 50; n++) {
        const px = x + (ex - x) * n / 50 + s * side * .02, py = y + (ey - y) * n / 50 - c * side * .02;
        assert.ok(terrain.surface(px, py, top) > top - 1.35, `drop inside rail at ${px}, ${py}`);
      }
      x = ex; y = ey;
    }
  }
});
