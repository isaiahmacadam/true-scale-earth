// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { around } from './world.js';
import { Rider } from '../src/play/rider.js';
import { VEHICLES } from '../src/play/vehicles.js';
import { beside, climbOut, lift } from '../src/play/hover.js';
import { ashore, docked, float, rescue } from '../src/play/flight.js';
import { KEEL } from '../src/play/contact.js';

test('the helicopter settles above a lower roof without bouncing back into the air', async () => {
  const x = 477.2, y = -447.2, { city, T, sky } = await around(() => false, ['the-post']);
  const r = new Rider(city, T), top = sky.top(x, y);
  const lower = city.roof(x, y, top + 1);
  assert.ok(lower > T.ground(x, y) && lower < top - 2, 'both levels are present');
  Object.assign(r, { sky, spec: VEHICLES.helicopter, x, y, z: top + 14 });
  const f = lift(r);
  Object.assign(f, { up: true, ground: false, gas: .5, power: 1, hold: r.z });
  const keys = { go: -1, turn: 0, side: 0, pitch: 0 };
  for (let i = 0; i < 1200; i++) {
    r.update(1 / 60, keys);
    assert.ok(!r.lost, 'no rescue during the descent');
  }
  const drawn = city.roof(x, y, Infinity);
  assert.ok(Math.abs(drawn - 114.9) < .01, `the roof of the South Tower is at ${drawn}`);
  assert.ok(!f.up && f.ground && Math.abs(r.z - drawn) < .3, String([r.z, drawn]));
  stays(r);
});

// out of the door, and five seconds later still on that roof
function stays(r) {
  const { z } = r;
  assert.ok(climbOut(r) && r.walk, 'one gets out');
  for (let i = 0; i < 300; i++) r.update(1 / 60, { go: 0, turn: 0, side: 0, pitch: 0 });
  assert.ok(!r.lost && Math.abs(r.z - z) < .3, String([r.z, z]));
}

// Its lower end and the North Tower are not here yet: the map of heights reaches 5 to 8 m above their drawn roofs, so an aircraft stays above them
test('the South Tower of The Post carries a helicopter on its roof and on the room above it, and whoever gets out', async () => {
  const { city, T, sky } = await around(() => false, ['the-post']);
  for (const [x, y, z] of [[477.5, -434.5, 114.9], [485.5, -442.5, 118.3]]) {
    const r = new Rider(city, T); Object.assign(r, { sky, spec: VEHICLES.helicopter, x, y, z: z + 12 });
    Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: r.z });
    for (let i = 0; i < 1500 && r.fl.up; i++) r.update(1 / 60, { go: -1, turn: 0, side: 0, pitch: 0 });
    assert.ok(!r.fl.up && Math.abs(r.z - z) < .3, `${[x, y]}: ${r.z} instead of ${z}`);
    stays(r);
  }
});

// Beside the closed room on the South Tower the first free spot on that side lies behind its wall
test('beside the room on the South Tower whoever gets out of either aircraft stands in the open, walks away and gets in again', async () => {
  const { city, T, sky } = await around(() => false, ['the-post']), [x, y, a] = [472, -442, -Math.PI / 4], still = { go: 0, turn: 0, side: 0, pitch: 0 };
  for (const kind of ['helicopter', 'seaplane']) {
    const r = new Rider(city, T), heli = kind === 'helicopter'; Object.assign(r, { sky, spec: VEHICLES[kind], walk: false });
    if (heli) { Object.assign(r, { x, y, a, z: sky.top(x, y) + 14 }); Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: r.z }); for (let i = 0; i < 1200; i++) r.update(1 / 60, { ...still, go: -1 }); }
    else { float(r, x, y, a); r.z = 114.9 + KEEL; Object.assign(r.fl, { ground: true, up: false, wet: null }); for (let i = 0; i < 180; i++) r.update(1 / 60, still); }
    assert.ok(!r.fl.up && Math.abs(r.z - 114.9) < .6, `${kind}: ${r.z}`); assert.ok((heli ? climbOut : ashore)(r) && r.walk, kind);
    const open = () => Math.abs(city.roof(r.x, r.y, Infinity) - r.z) < .3; assert.ok(open(), `${kind}: out at ${[r.x, r.y, r.z]}, below a roof at ${city.roof(r.x, r.y, Infinity)}`); assert.ok((heli ? beside : docked)(r), `${kind}: one gets in again`);
    for (let i = 0; i < 300; i++) r.update(1 / 60, still); assert.ok(open() && !r.lost, `${kind}: ${[r.x, r.y, r.z]}`);
    const from = [r.x, r.y]; let far = 0; for (let k = 0; k < 4; k++) { for (let i = 0; i < 60; i++) r.update(1 / 60, { ...still, go: 1 }); far = Math.max(far, Math.hypot(r.x - from[0], r.y - from[1])); r.a += Math.PI / 2; } assert.ok(far > 1, `${kind}: ${far} m on foot`);
  }
});

// Where the map of heights lies above the drawn roof a seaplane can come to rest and nobody finds a way out. Then the game says what does help, and that works
test('a seaplane that rests where nobody gets out says how it comes back on the water, and it does', async () => {
  const { city, T, sky } = await around(() => false, ['the-post']), [x, y] = [505, -433], r = new Rider(city, T); Object.assign(r, { sky, spec: VEHICLES.seaplane, walk: false });
  float(r, x, y, 0); r.z = sky.top(x, y) + KEEL; Object.assign(r.fl, { ground: true, up: false, wet: null }); for (let i = 0; i < 60; i++) r.update(1 / 60, { go: 0, turn: 0, side: 0, pitch: 0 });
  assert.ok(r.fl.ground && !ashore(r), 'nobody gets out'); for (const [k, way] of ['Backspace', '"To street"', '"To street"'].entries()) assert.ok(r.spec.stay(r, (...a) => a[k]).includes(way));
  rescue(r); assert.ok(r.lost && sky.water(r.lost.x, r.lost.y) !== null, JSON.stringify(r.lost));
});
