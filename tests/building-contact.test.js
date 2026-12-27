// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Solid } from '../src/world/solid.js';
import { Rider } from '../src/play/rider.js';
import { Float } from '../src/play/float.js';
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

test('photo and drone stop from both speeds, including straight down', () => {
  for (const Type of [Float, Quad]) for (const swift of [false, true]) for (const down of [false, true]) {
    const { city, add } = place(); add(); city.high = Type === Quad;
    const space = { ...flat, ...sky, top: 3500, walls: (x, y) => city.wallsNear(x, y, true), roof: (x, y, h) => city.roof(x, y, h) };
    const f = new Type({ x: down ? 407 : 399, y: 10, z: down ? 53 : 22, a: 0, tip: 0, fov: 60 }, [399, 10, 22], space);
    const w = { ahead: +!down, side: 0, up: down ? -1 : 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift };
    for (let i = 0; i < 100; i++) f.step(.016, w);
    assert.ok(down ? f.z >= 50 : f.x < 402, JSON.stringify([f.x, f.z]));
  }
});
