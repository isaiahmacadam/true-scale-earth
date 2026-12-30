// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { streets } from '../src/city/fill.js';
import { ROAD } from '../src/city/joints.js';
import { Solid } from '../src/world/solid.js';
import { dip, ramps } from '../src/city/ramps.js';

function block() {
  const town = new Solid({ tile: 400, grid: [-400, -400] });
  const road = new Uint8Array(80000);
  // The road runs under y=x, with a painted crossing beside it.
  for (let j = 0; j < 16; j++) for (let i = j; i < 16; i++) road[j * 100 + (i >> 3)] |= 1 << (i & 7);
  const d = { gmat: [1, 0, 29], gnv: [3, 3, 3], gni: [3, 3, 3], gi: [0, 1, 2, 0, 1, 2, 2, 1, 0],
    gv: [0, 0, 0, 800, 800, 800, 0, 0, 800, 0, 800, 800, 800, 0, 1600, 0, 800, 800] };
  const tile = { road, streets: streets(d, ROAD) };
  town.tiles.set('0_0', tile);
  return { tile, at: (x, y) => town.step(x - 400, y - 400) };
}

test('a wheel beside a diagonal curb stays on its own side in every half-metre square', () => {
  const { at, tile } = block();
  for (let i = 1; i < 800; i++) {
    assert.equal(at(i / 100, i / 100 + .005), .15);
    assert.equal(at(i / 100, i / 100 - .005), 0);
  }
  assert.equal(at(9, 1), 0);
  assert.equal(at(9, 7.1), .15);
  assert.equal(at(18, 9), .15);
  tile.road.fill(255);
  assert.equal(at(18, 9), 0);
  assert.equal(at(9, 7.1), .15);
});

test('a crossing goes up the real slope on the sidewalk side', () => {
  const { at, tile } = block();
  tile.ramps = ramps([200, 200, 13500, 75]);
  assert.equal(at(4.1, 3.9), 0);
  const h = at(3.9, 4.1);
  assert.ok(h > 0 && h < .02);
  assert.equal(at(2.5, 5.5), .15);
});

test('side by side crossings share the lower slope, independent of tile order', () => {
  const pair = ramps([500, 500, 9000, 75, 600, 500, 9000, 120]);
  for (let y = 10; y < 11.6; y += .1) {
    for (let x = 10, last = dip(pair, x, y); x <= 12; x += .01) {
      const d = dip(pair, x, y);
      assert.equal(d, dip(pair.toReversed(), x, y));
      assert.ok(Math.abs(d - last) < .012);
      last = d;
    }
  }
  assert.equal(dip(pair, 10, 10), 1);
  assert.equal(dip(pair, 12, 10), 1);
});
