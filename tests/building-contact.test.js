// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { gather } from '../src/city/blocks.js';
import { STYLE } from '../src/city/styles.js';
import { buildingsOf } from '../src/city/tile.worker.js';
import { parts, side, survey } from '../tools/check-building-contact.mjs';
import { Solid } from '../src/world/solid.js';
import { Rider } from '../src/play/rider.js';
import { Garage } from '../src/play/garage.js';
import { stands } from '../src/play/resume.js';
import { Float, photoSpace } from '../src/play/float.js';
import { solid, floor, KEEL } from '../src/play/contact.js';
import { hover, lift, settle, climbOut } from '../src/play/hover.js';
import { ashore } from '../src/play/flight.js';
import { VEHICLES } from '../src/play/vehicles.js';
import { Quad } from '../src/play/quad.js';

const man = { grid: [0, 0], tile: 400, extent: [0, 0, 800, 800] };
const flat = { ground: () => 0, surface: () => 0 };
const sky = { inCity: () => true, top: () => 0, water: () => null, deck: () => null, hard: () => false, broad: () => 0 };
const walls = (x, top, low) => Float32Array.of(x, 0, x, 20, top, low);
const roof = (x, top) => [top, 1, 4, x, 0, x + 10, 0, x + 10, 20, x, 20, 0];

function place() {
  const city = new Solid(man), r = new Rider(city, flat);
  city.decks = null; city.near = () => []; r.sky = sky; r.fl = {};
  const add = (x = 402) => {
    const tile = { id: '0_0' };
    city.wait(tile, { walls: [], rails: [], raised: walls(x, 50, 10), roofs: Float32Array.from([...roof(x - 10, 10), ...roof(x, 50)]) });
    return tile;
  };
  return { city, r, add };
}

test('walk, ride and jump from a lower roof, with no earlier drone flight', () => {
  for (const walk of [false, true]) for (const fast of [false, true]) {
    const { r, city, add } = place(); add();
    const v = (walk ? fast ? 40 : 6 : fast ? 100 : 30) / 3.6;
    Object.assign(r, { walk, pace: v * 3.6, x: 400.4, y: 10, z: 10, base: 10, floor: 10, on: true, v, wx: v });
    for (let i = 0; i < Math.ceil(2 * 120 / v); i++) {
      if (walk) r.stepWalk(1 / 120, { go: 1, turn: 0 }); else r.roll(1 / 120);
    }
    assert.ok(r.x <= 402 - (walk ? .339 : .959), String(r.x));
    assert.equal([...city.wallsNear(402, 10)].length, 0, 'other walkers still see the same street');
    r.floor = r.z = r.base = 0; assert.deepEqual(r.collide(401.9, 10, .34), [0, 0], 'pass below');
    r.air = true; r.z = 20; assert.ok(r.collide(401.9, 10, .34)[0] < 0);
    r.z = 51; assert.deepEqual(r.collide(401.9, 10, .34), [0, 0], 'clear the top');
  }
});

test('a wall arriving across a tile boundary, leaving and coming back at a different position', () => {
  const { r, city, add } = place(); r.floor = r.z = r.base = 12;
  const hit = () => r.collide(401.9, 10, .34)[0];
  assert.equal(hit(), 0); const tile = add(); assert.ok(hit() < 0);
  city.upper.delete(tile.id); city.dropWalls(tile.segs, tile.id); city.dropRoofs(tile.id);
  add(410); assert.equal(hit(), 0); assert.ok(r.collide(409.9, 10, .34)[0] < 0);
});

test('a doorway stays open on foot, a rail leaves room underneath', () => {
  const { city, r } = place(); city.addWalls([402, 0, 402, 20, 3], 'door', 3);
  city.addWalls(walls(402, 14, 8), 'span', 2);
  const hit = () => r.collide(401.9, 10, .34)[0];
  assert.ok(hit() < 0); r.walk = true; assert.equal(hit(), 0);
  r.floor = 9; assert.ok(hit() < 0);
});

test('a saved position and the first step off a bike need space even exactly on a wall', () => {
  const { city, r } = place();
  r.sky = { ...sky, e: man.extent, lake: () => null, sea: -1 };
  const garage = new Garage({ bike: { g: {}, pose() {} } }, r, 'bike');
  r.place(200, 200, [210, 200]);
  assert.ok(stands(r, 200, 200.75, 0));
  city.addPanels(Float32Array.of(195, 200.75, 205, 200.75, 8, 0));
  assert.ok(!stands(r, 200, 200.75, 0));
  assert.ok(!stands(r, 205.3, 200.75, 0), 'the end of the wall');
  assert.ok(stands(r, 205.35, 200.75, 0));
  assert.ok(stands(r, 200, 200.75, 8), 'standing on top');
  garage.use('walk'); assert.equal(r.y, 199.25);
  city.addWalls([195, 199.25, 205, 199.25, 8], 'door', 3);
  assert.ok(stands(r, r.x, r.y, r.z), 'an open door');
});

test('photo and drone stop from both speeds, including straight down', () => {
  for (const Type of [Float, Quad]) for (const swift of [false, true]) for (const down of [false, true]) {
    const { city, add } = place(); add(); city.high = Type === Quad;
    city.there = () => true;
    const space = photoSpace({ city, terrain: flat, skyline: sky });
    const f = new Type({ x: down ? 407 : 399, y: 10, z: down ? 53 : 22, a: 0, tip: 0, fov: 60 }, [399, 10, 22], space);
    const w = { ahead: +!down, side: 0, up: down ? -1 : 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift };
    for (let i = 0; i < 100; i++) f.step(.016, w);
    assert.ok(down ? f.z >= 50 : f.x < 402, JSON.stringify([f.x, f.z]));
  }
});

test('thin upper walls and a roof between pilot map samples stop both aircraft', () => {
  for (const spec of [VEHICLES.helicopter, VEHICLES.seaplane]) {
    const { r, add } = place(); add(); r.spec = spec;
    for (const v of [spec.cruise || spec.fast, spec.boost]) {
      const q = solid(r, 402 + v / 240, 10, 26, [v, 0, 0]);
      assert.ok(q && q.n[0] < -.99);
      assert.equal(solid(r, 402 + v / 240, 10, 4, [v, 0, 0]), null);
      assert.equal(solid(r, 402 - v / 240, 10, 51, [-v, 0, 0]), null);
      assert.ok(solid(r, 408, 10, 49.95, [0, 0, -v]).floor);
      assert.equal(floor(r, 408, 10, 50.2), 50);
    }
  }
});

test('the whole helicopter rebounds once, even with a blank pilot map and long frames', () => {
  for (const step of [1 / 60, .1]) for (const v of [56, 90]) {
    const { r, add } = place(); add(); r.spec = VEHICLES.helicopter;
    r.sky = { ...sky, e: man.extent }; Object.assign(r, { x: 395, y: 10, z: 35, v });
    const f = lift(r); Object.assign(f, { up: true, ground: false, vx: v, gas: .5, power: 1, hold: r.z });
    for (let i = 0; i < Math.ceil(.5 / step); i++) {
      const x = r.x;
      hover(r, step, {});
      assert.ok(!r.lost && r.x < 402 && Math.abs(r.x - x) <= step * v + .001, String(r.x));
    }
    assert.ok(f.vx < 0 && r.x < 396, JSON.stringify([r.x, f.vx]));
  }
});

test('place a helicopter on the loaded roof when the pilot map misses it', () => {
  const { r, add } = place(); add(); r.spec = VEHICLES.helicopter;
  assert.ok(!settle(r, 407, 10, 0).up);
  assert.equal(r.z, 50);
});

test('a narrow wall between the floats prevents landing but leaves the pilot in control', () => {
  const { r, city } = place(); r.spec = VEHICLES.helicopter;
  r.sky = { ...sky, sea: -1, e: man.extent };
  city.addPanels(Float32Array.of(198, 200, 202, 200, 8, 0));
  const f = settle(r, 200, 200, 0);
  assert.ok(f.up && r.z >= 8);
  r.z = .02; Object.assign(f, { vz: -.6, gas: .4, hold: null });
  for (let i = 0; i < 12; i++) hover(r, 1 / 60, { go: -1 });
  assert.ok(f.up && !r.lost && r.z >= 0 && r.z < .1);
  r.y += 2;
  for (let i = 0; i < 30 && f.up; i++) hover(r, 1 / 60, { go: -1 });
  assert.ok(f.ground && !f.up);
});

test('both aircraft try another exit when a panel leaves too little space beside the door', () => {
  for (const heli of [true, false]) {
    const { r, city } = place(); r.sky = { ...sky, sea: -1, e: man.extent };
    city.addPanels(Float32Array.of(195, 202.6, 205, 202.6, 8, 0, 195, 203, 205, 203, 8, 0));
    if (heli) { r.spec = VEHICLES.helicopter; settle(r, 200, 200, 0); assert.ok(climbOut(r)); }
    else { Object.assign(r, { x: 200, y: 200, z: KEEL, spec: VEHICLES.seaplane, fl: { ground: true } }); assert.ok(ashore(r)); }
    assert.ok(r.walk && r.y <= 202.26 && !city.atWall(r.x, r.y, r.z));
  }
});

test('the whole seaplane hits a tower absent from its map, even in a long frame', async () => {
  const { plane, KEYS } = await import('./bay.js');
  for (const step of [1 / 60, .1]) for (const speed of [VEHICLES.seaplane.cruise, VEHICLES.seaplane.boost]) {
    const { city, add } = place(); add();
    const r = plane(390, 10, 0, 35); r.city = city; r.v = speed;
    let touched = false;
    for (let i = 0; i < Math.ceil(.5 / step); i++) {
      const x = r.x;
      r.update(step, KEYS);
      touched ||= !!r.fl.body;
      assert.ok(!r.lost && r.x < 402 && Math.abs(r.x - x) <= step * speed + .1, JSON.stringify([speed, step, x, r.x]));
    }
    assert.ok(touched);
  }
});

test('an omitted shell does not change whose roof comes next or where a wall under the eaves stands', async () => {
  const empty = gather(new Uint16Array(4), 2, 2);
  const terrain = { meta: { w: 2, h: 2, cell: 400, dw: 2, dh: 2, dcell: 400, rcell: 400, rw: 2, rh: 2 }, cm: new Uint16Array(4).fill(2000), decks: empty, ride: empty };
  await globalThis.onmessage({ data: { init: { terrain, extent: [0, 0, 400, 400] } } });
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  // A lower storey, a duplicate 4 cm shell and three overlapping pitched parts that step apart.
  const base = box(20, 20, 30, 20), inner = box(20.04, 20.04, 29.92, 19.92).reverse(), upper = box(28, 24, 12, 9);
  const d = {
    meta: { x: 0, y: 0 }, bstyle: [STYLE.house, STYLE.house], bflag: [0, 0], brgb: new Uint8Array(12).fill(170),
    bz: [2000, 2000, 300, 1, 2000, 2000, 300, 2], pb: [0, 0, 1, 1, 1], pz: [2000, 3000, 2000, 3000, 3000, 3900, 3000, 3900, 3000, 3900],
    pr: [1, 2, 1, 1, 1], rn: [4, 4, 4, 4, 4, 4], xy: [base, base, inner, upper, upper, upper].flat(2).map((x) => Math.round(x * 50)),
    gable: [2, 0, 2, 3, 0, 2, 4, 0, 2], mb: [],
  };
  const sources = [], { roofs, walls, raised } = buildingsOf(d, null, null, undefined, undefined, sources);
  const tile = { ...d, sources, roofs: Float32Array.from(roofs), walls: Float32Array.from(walls), rails: [] };
  const list = [...parts(tile, '0_0')];
  assert.deepEqual(list.map(({ p }) => p), [0, 2, 3, 4]);
  assert.equal(list[1].of, '0_0:1'); assert.equal(list[1].low, 10);
  assert.equal(side(list[3].rings).y, Math.fround(24.16));
  // Take away just the stops. The same approaches must now fail.
  for (const [stops, missed] of [[raised, 0], [[], 1]]) {
    const scan = survey(man, flat, sky);
    scan.run('0_0', { ...tile, raised: Float32Array.from(stops) });
    const { rows, untested } = scan.report();
    assert.deepEqual(untested, []);
    for (const mode of ['roof wheels', 'roof foot', 'photo', 'drone', 'gull', 'helicopter wall', 'seaplane wall']) assert.equal(rows[mode][1], missed, mode);
  }
});
