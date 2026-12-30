// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { opened } from '../tools/check-trunks.mjs';
import { Line } from '../src/life/network.js';
import { Terrain } from '../src/city/terrain.js';
import { Autopilot } from '../src/play/autopilot.js';
import { Meets } from '../src/play/meets.js';
import { Rider } from '../src/play/rider.js';
import { Swim } from '../src/play/swim.js';
import { resume, stands } from '../src/play/resume.js';
import { VEHICLES } from '../src/play/vehicles.js';
import { Skyline } from '../src/world/skyline.js';
import { KEEL, slide, strikes } from '../src/play/contact.js';
import { lift } from '../src/play/hover.js';
import { plane, KEYS } from './bay.js';

function rider(trees = [], half = 10) {
  const man = { extent: [-100, -100, 100, 100], seaLevel: 0, lakes: [{ p: [10, -half, 40, -half, 40, half, 10, half], z: 5 }] };
  const t = { ground: () => 5.3, surface: (x, y, z, built) => built ? -Infinity : 5.45 }, tile = { trees, cars: [] };
  const r = new Rider({ man, near: () => [tile], wallsNear: () => [], version: 1, trees: { every: false } }, t);
  r.sky = new Skyline(t, { meta: { w: 100, h: 100 }, roof: new Uint8Array(10000), tree: new Uint8Array(10000) }, man);
  r.place(-4, 0); return r;
}
const move = (r, go, n) => { for (let i = 0; i < n && !r.lost; i++) r.update(1 / 30, { ...KEYS, go }); };
for (const kind of ['bike', 'scooter', 'walk']) {
  test(`${kind}: a trunk stops a head-on approach, leaves room under the branches and lets you back out`, () => {
    const r = rider([0, 0, 5, 25, 4, 6]); r.walk = kind === 'walk'; if (!r.walk) { r.spec = VEHICLES[kind]; r.v = 28; }
    move(r, 1, 120); assert.ok(r.x < -.7 && r.x > -1.6, String(r.x));
    move(r, -1, 45); assert.ok(r.x < -2);
    r.place(-4, 1.1); move(r, 1, 150); assert.ok(r.x > 2);
  });
  test(`${kind}: no travelling on a pond even where the height grid is above the water, or before swimming loads`, () => {
    for (const swim of [true, false]) {
      const r = rider(); r.walk = kind === 'walk'; if (!r.walk) r.spec = VEHICLES[kind]; if (swim) r.swim = new Swim(r);
      r.place(8, 0); r.good = [7, 0, 0, 5.45]; move(r, 1, 180); assert.ok(r.lost?.wet); assert.equal(r.lost.from[2], 5.22);
      assert.ok(!stands(r, 11, 0, 5.45));
      r.t.surface = () => 6.2; r.t.deck = () => 6.2; r.t.rideable = () => true;
      r.place(11, 0); r.lost = null; move(r, 1, 10); assert.ok(!r.lost && !r.swim?.on && stands(r, 11, 0, 6.2));
    }
  });
}
test('trees follow the tile and the setting, including a tree that comes while standing still', () => {
  const r = rider(), tile = r.city.near()[0]; r.walk = true; r.place(0, 0); move(r, 0, 1);
  tile.trees = [0, 0, 5, 15, 4, 64]; r.city.version++; move(r, 0, 1); assert.equal(r.x, 0);
  r.city.trees.every = true; r.city.version++; move(r, 0, 1); assert.ok(Math.hypot(r.x, r.y) > .45);
  assert.ok(!stands(r, 0, 0, 5.45)); r.place(0, 0); assert.ok(Math.hypot(r.x, r.y) > .45);
  r.z = r.floor = 23; assert.deepEqual(r.collide(0, 0, .34), [0, 0]);
  tile.trees = []; r.city.version++; r.place(0, 0); move(r, 0, 1); assert.equal(r.x, 0);
});
test('a trunk between the points of a wing and in the path of a helicopter', () => {
  const r = plane(-900, -800, 0, 10), tile = { trees: [-899.6, -805, 5, 25, 4, 1], cars: [] }; r.city.near = () => [tile];
  assert.equal(strikes(r), 'part'); r.z = 40; assert.equal(strikes(r), null);
  r.spec = VEHICLES.helicopter; r.z = 10; Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: 10, vx: 30 });
  tile.trees = [-892, -800, 5, 25, 4, 1]; r.city.version = 1; move(r, 0, 20); assert.ok(r.x < -892);
});

test('a start clears both wheels, including after a tile arrives, and a rider can back out of a tight pair', () => {
  for (const walk of [false, true]) {
    const r = rider(); r.walk = walk; r.place(0, 0);
    r.city.near()[0].trees = [.62, 0, 5, 14, 4, 6, -.3, 0, 5, 14, 4, 6]; r.city.version++;
    for (const place of [false, true]) {
      if (place) r.place(0, 0); else move(r, 0, 1);
      for (const offset of walk ? [0] : [-.3, 0, .62]) for (const x of [-.3, .62]) assert.ok(Math.hypot(r.x + offset - x, r.y) >= .86 - 1e-5);
    }
    r.city.near()[0].trees = [0, .64, 5, 14, 4, 6, 0, -.64, 5, 14, 4, 6]; r.city.version++;
    r.place(-4, 0); move(r, 1, 150); assert.ok(r.x < 0); move(r, -1, 60); assert.ok(r.x < -2);
  }
});

test('a narrow path between trunks stays open even with the crowns meeting overhead', () => {
  for (const walk of [false, true]) {
    const r = rider([0, .92, 5, 22, 4, 6, 0, -.92, 5, 22, 4, 6]); r.walk = walk; r.place(-4, 0); move(r, 1, 150); assert.ok(r.x > 2);
  }
});
test('a mapped gap between waters stays open and a swimmer still floats over a deep bed', () => {
  const r = rider(); r.walk = true; r.swim = new Swim(r);
  r.sky.ponds = [-1, 1].map((i) => ({ p: [10, i, 40, i, 40, i * 10, 10, i * 10], z: 5, b: [10, -10, 40, 10] }));
  r.place(9, 0); r.good = [8, 0, 0]; move(r, 1, 600); assert.ok(!r.lost && r.x > 40);
  r.t.surface = (x, y, z, built) => built ? -Infinity : 1; r.place(12, 2); move(r, 1, 3); assert.ok(r.swim.afloat);
});

test('a narrow creek stops a fast bike within a single long frame', () => {
  const r = rider(); r.sky.ponds = [{ p: [0, -8, .6, -8, .6, 8, 0, 8], b: [0, -8, .6, 8], z: 5 }];
  r.place(-.6, 0); r.v = 22; r.good = [-2, 0, 0]; r.update(.1, KEYS);
  assert.ok(r.lost?.wet && r.x < .6);
});

test('the automatic rider and walker see the trunk early enough to pass, leaving their line untouched', () => {
  for (const walk of [false, true]) {
    const r = rider([0, 0, 5, 18, 4, 1]); r.walk = walk; r.place(-12, 0);
    const path = [-12, 0, 9, 0], line = new Line(new Float32Array(path));
    const p = new Autopilot(r, { quays: [] }, {}, { clock: 0 }), keys = { glance: [0, 0] };
    p.start(); p.way = p.road = line; p.s = 0; p.last = { quay: true };
    for (let i = 0; i < 600 && r.x < 3; i++) { p.drive(1 / 30, keys); r.update(1 / 30, keys); assert.ok(Math.hypot(r.x, r.y) >= .6); }
    assert.ok(r.x >= 3 && !p.tries); assert.deepEqual([...line.p], path);
  }
});

test('the list follows the drawing for the drone too, and shrubs and saplings bend', () => {
  const r = rider([0, 0, 5, 10, 2, 64, 1, 0, 5, 2.4, 1, 131, 2, 0, 5, 1.9, 1, 3]), drone = new Meets({ city: r.city });
  drone.stand(0, 0); assert.equal(drone.still.length, 0); assert.equal(r.trunks.length, 0);
  r.city.trees.every = true; r.city.version++; r.gather(); drone.stand(0, 0); assert.equal(drone.still.length, 1); assert.equal(r.trunks.length, 1);
});

test('a model can draw water as triangles without making a floor, and a bridge above still carries the rider', () => {
  const r = rider(), t = Object.assign(Object.create(Terrain.prototype), { land: null, built: [], floors: [], ground: () => 3, rideable: () => false });
  r.t = r.sky.t = t;
  const a = [-8, -8, 5], b = [8, -8, 5], c = [0, 8, 5];
  t.addLand([[a, b, c, null, { water: true }]]);
  r.place(0, 0); r.good = [-10, 0, 0]; move(r, 1, 1); assert.ok(r.lost?.wet);
  t.addFloor({ poly: [a, b, c], z: 7 }); r.place(0, 0, null, 7); r.lost = null; move(r, 1, 1); assert.ok(!r.lost && r.z === 7);
});

test('a seaplane already touching a trunk can taxi away, but cannot go deeper into it', () => {
  for (const v of [3, 6, 25]) for (const sign of [-1, 1]) {
    const r = plane(-900, -800, 0); r.z = 5 + KEEL; r.v = v * sign; r.fl.ground = true;
    r.city.near = () => [{ cars: [], trees: [r.x + .2 - sign * .8, -805, 5, 25, 4, 1] }];
    assert.equal(strikes(r), 'part');
    slide(r, r.fl, 1 / 60, { ...KEYS, go: sign }, 30);
    assert.ok(sign * (r.x + 900) > 0);
  }
  const r = plane(-900, -800, 0); r.z = 5 + KEEL; r.v = 3; r.fl.ground = true;
  r.city.near = () => [{ cars: [], trees: [-899, -805, 5, 25, 4, 1] }];
  slide(r, r.fl, 1 / 60, { ...KEYS, go: 1 }, 30);
  assert.equal(r.x, -900);
});

test('a walker can reload at the exact point of contact with a trunk', () => {
  const r = rider([0, 0, 5, 18, 4, 6]), garage = { land: 'bike', rides: {}, show() {} };
  r.walk = true; move(r, 1, 120);
  const { x, y, z, a } = r;
  assert.ok(Math.abs(x + .86) < 1e-6);
  assert.ok(!stands(r, x + .01, y, z));
  r.place(-8, 0);
  assert.equal(resume(r, garage, {}, { kind: 'walk', x, y, z, a }), 'same');
  assert.deepEqual([r.x, r.y], [x, y]);
});

test('walkers swim past the lake edge even over a high grid, wheels stay on the bank even over a deep bed', () => {
  for (const kind of ['walk', 'bike', 'scooter']) {
    const r = rider([], 30); r.walk = kind === 'walk'; if (!r.walk) r.spec = VEHICLES[kind];
    r.t.surface = (x, y, z, built) => built ? -Infinity : x < 10 || kind === 'walk' ? 5.45 : 2;
    r.swim = new Swim(r); r.place(8, 0); r.good = [7, 0, 0]; move(r, 1, 360);
    if (kind === 'walk') { assert.ok(!r.lost && r.swim.afloat && r.x > 18); move(r, -1, 800); assert.ok(!r.swim.on && r.x < 10); }
    else { assert.ok(r.lost?.wet && !r.swim.on && !r.walk); }
  }
});

test('a path cannot silently turn a pond into dry ground', () => {
  const { sky } = rider(), faults = [], check = () => opened('vancouver', sky, (kind) => faults.push(kind));
  sky.fords([[9, 0, 12, 0]]);
  check(); assert.deepEqual(faults, []);
  sky.fords([[12, 0, 14, 0]]);
  assert.equal(sky.pond(13, 0, 6), null);
  check(); assert.deepEqual(faults, ['long ford']);
  const lake = sky.ponds[0];
  sky.ponds = [...Array.from({ length: 29 }, () => ({})), lake];
  lake.fords = Array.from({ length: 5 }, (_, y) => ({ x: 10, y, dx: 30, dy: 0 }));
  check(); assert.deepEqual(faults, ['long ford']);
  lake.fords.push({ x: 10, y: 5, dx: 30, dy: 0 });
  check(); assert.deepEqual(faults, ['long ford', 'long ford']);
});

test('adding the walking paths can pause, then finish with the same crossings', () => {
  const { sky } = rider(), path = [-5, 0, 55, 0];
  const routes = Array(600).fill({ line: { p: [-5, 30, 55, 30] } });
  routes.push({ line: { p: path } });
  const work = sky.crossings(routes);
  assert.equal(work.next().done, false);
  assert.equal(sky.pond(25, 0, 6), 5.22);
  while (!work.next().done) continue;
  assert.equal(sky.pond(25, 0, 6), null);
  assert.equal(sky.pond(25, 2, 6), 5.22);
});

test('automatic rides and walks cross a mapped path in a pond, with water on both sides', () => {
  for (const walk of [false, true]) {
    const r = rider(), path = [-5, 0, 55, 0], line = new Line(new Float32Array(path));
    r.sky.fords(walk ? [{ line }] : [path]);
    assert.equal(r.sky.pond(25, 1.1, 6), null);
    for (const y of [-1.3, 1.3]) assert.equal(r.sky.pond(25, y, 6), 5.22);
    r.walk = walk; r.swim = new Swim(r); r.place(-5, 0); r.good = [-5, 0, 0];
    const p = new Autopilot(r, { quays: [] }, {}, { clock: 0 }), keys = { glance: [0, 0] };
    p.start(); p.way = p.road = line; p.s = 0; p.last = { quay: true };
    for (let i = 0; i < 1200 && r.x < 42 && !r.lost; i++) { p.drive(1 / 30, keys); r.update(1 / 30, keys); }
    assert.ok(r.x >= 42 && !r.lost && !r.swim.on && !p.tries);
    r.t.deck = () => 12; assert.equal(r.sky.pond(25, 0, 6), 5.22);
  }
});
