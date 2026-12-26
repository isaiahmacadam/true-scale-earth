// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { experiments, ordinary } from '../src/experimental.js';
import { drivingShare, parkedShare } from '../src/life/day.js';
import { PEOPLE } from '../src/settings.js';

const usual = { quality: 'auto', people: 'light', traffic: 'light', sharp: 900 };
const chosen = { ...usual, experimental: true, quality: 'xultra', distance: 3, people: 'chaotic', traffic: 'chaotic' };
const level = Object.freeze({ far: 1e6, reach: 1.5, people: [5, 26, 160] });
test('unlocking keeps all four choices and the original drawing instructions', () => {
  const e = experiments(false, 8), state = { ...usual, experimental: true };
  e.restore(state, false);
  assert.deepEqual(state, { ...usual, experimental: true });
  assert.equal(e.detail(state, level), level);
  assert.deepEqual(e.count(state, level.people), level.people);
  for (const key of ['quality', 'traffic', 'people', 'distance']) {
    assert.equal(e.allowed(usual, key, chosen[key]), false);
    assert.equal(e.allowed(state, key, chosen[key]), true);
  }
  assert.equal(e.allowed(state, 'distance', 4), false);
  assert.equal(e.allowed(state, 'distance', 1.5), false);
});
test('a clean restart keeps the choices, switching off or an interrupted visit removes them together', () => {
  const e = experiments(false, 8), s = { ...chosen };
  e.restore(s, false); assert.deepEqual(s, chosen);
  const normal = { ...usual, quality: 'ultra', people: 'heavy', traffic: 'heavy' };
  ordinary(s); assert.deepEqual(s, normal);
  const again = { ...chosen }; e.restore(again, true); assert.deepEqual(again, normal);
  e.restore(again, false); assert.deepEqual(again, normal);
  const stale = { ...chosen, experimental: false }; e.restore(stale, false); assert.deepEqual(stale, normal);
});
test('a phone rejects the heavy choices even on a shared saved visit', () => {
  const e = experiments(true), s = { ...chosen }; e.restore(s, false);
  assert.deepEqual(s, { ...usual, experimental: true, people: 'heavy', traffic: 'heavy' });
  for (const key of ['quality', 'people', 'traffic', 'distance']) assert.equal(e.allowed(s, key, chosen[key]), false);
  assert.ok(e.allowed(s, 'distance', 1));
  assert.equal(experiments(false, 4).allowed(s, 'distance', 3), false);
});
test('distance leaves people alone, traffic follows the hour and parking never exceeds capacity', () => {
  const e = experiments(false, 8), s = { ...chosen }; e.restore(s, false);
  const far = e.detail({ ...usual, distance: 3 }, level);
  assert.equal(far.reach, 3); assert.equal(far.people, level.people);
  assert.deepEqual(e.count(s, level.people), [5, 26, 300]);
  assert.ok(PEOPLE.chaotic > PEOPLE.heavy);
  assert.equal(drivingShare('chaotic', 17), 1.6);
  for (let h = 0; h < 24; h++) {
    assert.ok(drivingShare('chaotic', h) > drivingShare('heavy', h));
    assert.ok(parkedShare('chaotic', h) >= parkedShare('heavy', h) && parkedShare('chaotic', h) <= 1);
  }
  const drive = { pools: [[{ cap: 24 }, { cap: 110 }]], wheels: { cap: 160 }, places: { cap: 12 }, taxis: { cap: 40 }, poles: { cap: 40 }, contact: { cap: 90 }, beams: { cap: 60 } };
  const before = structuredClone(drive); e.cars(drive, true); e.cars(drive, true);
  assert.equal(drive.wheels.cap, 864); assert.equal(drive.pools[0][0].cap, 216);
  e.cars(drive, false); assert.deepEqual(drive, before);
});
test('XUltra and the longest view can be chosen separately, Best quality borrows both', () => {
  const e = experiments(false, 8), s = { ...usual, experimental: true };
  const x = e.detail({ ...s, quality: 'xultra' }, level);
  assert.equal(x.reach, level.reach); assert.equal(x.forest.far, 330); assert.equal(x.forest.most, 3400);
  assert.equal(x.shadows, 500); assert.equal(x.finish.shade, 60); assert.equal(x.finish.air, 48);
  const far = e.detail({ ...s, quality: 'ultra', distance: 3 }, level);
  assert.equal(far.finish, undefined); assert.equal(far.forest.own, 42); assert.equal(far.forest.far, 660);
  const best = e.detail(s, level, true);
  assert.equal(best.finish, x.finish); assert.equal(best.reach, far.reach); assert.equal(best.forest.far, far.forest.far);
  assert.equal(e.detail(s, level), level); assert.deepEqual(s, { ...usual, experimental: true });
  assert.equal(experiments(true).detail(s, level, true), level);
});
test('a second destination or a closed map cannot take the player to the first one', async () => {
  const e = experiments(false, 8), ui = { mapEl: {} };
  let x;
  const city = { buildings: 2800, update(a) { x = a; }, ready: () => +(x === 2), near: () => [] };
  const first = e.prepare({ city, ui }, 1, 0);
  assert.ok(await e.prepare({ city, ui }, 2, 0));
  const last = e.prepare({ city, ui }, 3, 0); ui.mapEl = null;
  assert.equal(await first, false); assert.equal(await last, false);
});
