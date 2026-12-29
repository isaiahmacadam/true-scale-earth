// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bumps, ride, track, surfaces } from '../tools/check-bumps.mjs';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';

const straight = [[0, 0], [40, 0]], flat = () => 0;
function bike(ground, step = flat) {
  return new Rider({ near: () => [] }, { ground, step, surface: (x, y) => ground(x, y) + step(x, y) });
}

test('each offset follows the bend continuously at its own speed and ends at the same station', () => {
  const p = [[0, 0], [10, 0], [10, 10]];
  for (const side of [-1, 0, 1]) {
    const { line, station } = track(p, side);
    assert.equal(line.L, 20 + 2 * side);
    assert.equal(station(line.L / 2), 10);
    assert.equal(station(line.L), 20);
    assert.deepEqual(bumps(bike(flat), p, side, 30), []);
  }
  assert.throws(() => track([[0, 0], [0, 0]], 0));
  const { line } = JSON.parse(readFileSync(new URL('../cities/vancouver/seawall-ride.json', import.meta.url)));
  assert.ok(Math.abs(track(line, 0).line.L - 22564.78) < .1);
});

test('a raised road edge and a ground seam feel the same, but only the seam is a ground error', () => {
  const up = x => x >= 20 ? .15 : 0;
  for (const speed of [20, 30, 45]) {
    const [curb] = bumps(bike(flat, up), straight, 0, speed), [bad] = bumps(bike(up), straight, 0, speed);
    assert.equal(curb.ground, 0);
    assert.equal(bad.ground, .15);
    assert.equal(bad.felt, curb.felt);
    assert.ok(bad.felt > 4.905 && bad.acceleration > bad.felt);
    assert.ok(Math.abs(bad.x - 20) < .11);
  }
});

test('gravity acts for the whole flight until both wheels are supported again', () => {
  const r = bike(x => x < 10 ? 1 : 0);
  let air = 0, landed = false;
  ride(r, straight, 0, 45, r => {
    // The rider may briefly lose contact on the approach while looking ahead.
    if (r.x < 10) return;
    if (r.air) { assert.ok(!landed); air++; }
    else if (air) landed = true;
  });
  assert.ok(air > 35 && landed);
  assert.ok(Math.abs(r.z) < .001);
});

test('the headless ride keeps the full road squares, mixed paving, pier and curb ramp', () => {
  const t = new Solid({ grid: [0, 0], tile: 400, seaLevel: .35 });
  const cells = new Uint8Array(2500).fill(1);
  cells[50] = 0; cells[51] = 255;
  t.tiles.set('0_0', surfaces({ cells, gmat: [0], gnv: [3], gni: [3], gv: [800, 800, 1600, 800, 800, 1600], gi: [0, 1, 2],
    ramp: [200, 800, 9000, 75], pierv: [0, 0, 300, 0, 0, 300], pieri: [0, 1, 2] }));
  assert.equal(t.step(4, 12), 0);
  assert.equal(t.step(4, 16.8).toFixed(3), '0.075');
  assert.equal(t.step(9, 9), 0);
  assert.equal(t.step(14, 14), .15);
  assert.equal(t.pier(.3, .3), .95);
  assert.equal(t.pier(4, 4), null);
});

test('repeated changes from road to sidewalk within a wheelbase are reported', () => {
  const edge = x => x < 10 || x > 11 ? 0 : Math.floor(x * 5) % 2 * .15;
  const hits = bumps(bike(flat, edge), straight, 0, 30);
  assert.ok(hits.some(h => h.repeated));
  assert.ok(hits.every(h => h.ground === 0));
});

test('one tall curb across a mapped bicycle crossing is enough to flag it', () => {
  const up = x => x >= 20 ? .15 : 0;
  const check = (side, a, b) => bumps(bike(flat, up), straight, side, 30, [[a, b]])[0];
  assert.ok(check(0, 19, 21).crossing);
  assert.ok(!check(0, 17, 19).crossing);
  assert.ok(!check(1, 19, 21).crossing);
  assert.ok(!check(-1, 19, 21).crossing);
  const { cycleCrossingsMetres } = JSON.parse(readFileSync(new URL('../cities/vancouver/seawall-ride.json', import.meta.url)));
  assert.ok(cycleCrossingsMetres.length && cycleCrossingsMetres.every(([a, b]) => a >= 0 && b > a && b <= 22564.8));
});
