// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sitting down on a real bench on the seawall, and standing up again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { around, man } from './world.js';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js'; import { Manners } from '../src/life/manners.js';
import { REACH, Seats, seatsNear } from '../src/play/seats.js';

const at = { x: 40, y: 660 }, { T, city } = await around(at, [], 200); city.near = (x, y, r) => [...city.tiles.values()];
const all = seatsNear(city, T, at.x, at.y, 180), still = { go: 0, turn: 0 }, stand = (s, far = 1.1) => { const r = new Rider(city, T); r.walk = true; r.place(s.x + Math.cos(s.a) * far, s.y + Math.sin(s.a) * far, null); r.a = s.a + Math.PI; for (let i = 0; i < 20; i++) r.update(1 / 60, still); return r; };

test('you can sit on the benches of the seawall and stand up in front of them', () => {
  assert.ok(all.length > 10, `${all.length} seats`); let sat = 0;
  for (const s of all) for (const steady of [false, true]) {
    const r = stand(s), S = new Seats(r, city, T), f = S.find(); if (!f) continue; sat++; S.sit(f, steady); let jump = 0, low = r.low || 0, x = r.x, y = r.y;
    for (let i = 0; i < 90; i++) { S.step(1 / 60); jump = Math.max(jump, Math.hypot(r.x - x, r.y - y), Math.abs(r.low - low)); x = r.x; y = r.y; low = r.low; } if (!steady) assert.ok(jump < .06, `a jump of ${jump}`);
    assert.ok(S.on && Math.hypot(r.x - f.x, r.y - f.y) < .01 && Math.abs(Math.sin(r.a - f.a)) < .01 && low > .3 && low < .5); S.rise(); for (let i = 0; i < 90 && S.on; i++) S.step(1 / 60);
    assert.ok(!S.on && r.low === 0); const { x: X, y: Y, z } = r; for (let i = 0; i < 30; i++) r.update(1 / 60, still); assert.ok(Math.hypot(r.x - X, r.y - Y) < .15 && Math.abs(r.z - z) < .4, 'pushed away after standing up');
  } assert.ok(sat > all.length * 1.4, `sat on ${sat / 2} of ${all.length}`);
});

test('the rest of a bench stays free when somebody sits on it', () => {
  const o = new Float32Array([0, 0, 0, 0, 0]), city = new Solid(man), T = { ground: () => 0, surface: () => 0, step: () => 0 }; city.near = () => [{ objs: o }]; const r = new Rider(city, T), S = new Seats(r, city, T); r.walk = true; Object.assign(r, { x: 1, y: .45, z: 0 }); assert.ok(Math.abs(S.find().k - .45) < .01); S.taken = () => [-.38];
  const M = new Manners({ city }), p = { x: 0, y: -.38, z: 0, ox: 0, oy: 0, a: 0, d: 5, key: '0.0,0.0', clip: 'sit', was: 'sit', blend: 0, still: 'sit' }; M.sit([p]); assert.ok([...city.wallsNear(0, 0)].length, 'nobody has a low wall round them'); const f = S.find(); assert.ok(f, 'the free end is not offered'); assert.ok(Math.abs(f.k - .45) < .01, `at ${f.k}`);
  // but what belongs to somebody else, such as the fence of an event or the low wall round whoever sits on another seat, leaves no room for legs
  const fence = new Float32Array([.55, -1, .55, 1, 1]); for (const id of [{ name: 'an event' }, { key: '3.0,0.0' }, 'a tile']) { const keys = city.addWalls(fence, id, 0); assert.equal(seatsNear(city, T, 0, 0, 2).length, 0, `offered behind the fence of ${JSON.stringify(id)}`); city.dropWalls(keys, id); assert.equal(seatsNear(city, T, 0, 0, 2).length, 1); }
});

test('no seat from far away, and none where somebody sits', () => {
  const s = all.find((s) => new Seats(stand(s), city, T).find()), far = new Seats(stand(s, REACH + 5), city, T).find(); assert.ok(!far || Math.hypot(far.x - s.x, far.y - s.y) > 1);
  const S = new Seats(stand(s), city, T); S.taken = () => [0]; assert.ok(!S.find() || Math.abs(S.find().k) >= .4); S.taken = () => [-.45, .45]; const g = S.find(); assert.ok(!g || g.key !== s.key);
});
