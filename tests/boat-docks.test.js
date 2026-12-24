// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The motorboat's places in the real city: at each of them it has room, can be boarded from the dock and left again, and gets out to
// open water. And driven at random among the docks and boats of False Creek it is never stuck.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Garage } from '../src/play/garage.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { HULL, room, settle, shut } from '../src/play/boating.js';
import { around, man } from './world.js';

const { berths } = JSON.parse(readFileSync(new URL('../cities/vancouver/boats.json', import.meta.url))), S = VEHICLES.motorboat, KEYS = { go: 0, turn: 0, sharp: 0, fast: false }, { cos, hypot, max, sin } = Math;
let tried = 0; const model = (o) => ({ g: { visible: false }, pose() {}, moor(b, z) { this.at = b; this.z = z; }, ...o }), visit = ({ T, city, sky }) => { const r = new Rider(city, T); r.sky = sky; sky.man ||= man; r.limit = 45; return r; };
for (const [part, at, reach] of [['False Creek', { x: 90, y: -1370 }, 1130], ['the harbour', { x: -277, y: 819 }, 120]]) {
  const W = await around(at, [], reach), here = berths.filter(([x, y]) => hypot(x - at.x, y - at.y) < reach + 60); tried += here.length;
  for (const [x, y, a, name] of here) test(`${name}: aboard, out to open water, back again and ashore`, () => {
    const r = visit(W), home = { x: x + sin(a) * 1.2, y: y - cos(a) * 1.2, a, z: W.sky.sea }, g = new Garage({ bike: model(), scooter: model(), motorboat: model({ stays: true }) }, r, 'bike'); r.stall('motorboat').home = home; g.use('walk'); assert.ok(room(r, home.x, home.y, a), 'there is room for it');
    const dock = [x - sin(a) * .7, y + cos(a) * .7], up = W.T.surface(...dock, W.sky.sea + 3); r.place(...dock, [home.x, home.y], up); assert.ok(up > W.sky.sea + .3 && up < W.sky.sea + 2, `the dock is ${up} m high`); assert.equal(g.offer(), 'motorboat'); assert.equal(g.next(), 'motorboat'); assert.ok(hypot(r.x - home.x, r.y - home.y) < .1);
    let far = 0; for (const plan of [[[4, { go: 1 }], [6, { go: 1, turn: 1 }]], [[4, { go: 1 }], [6, { go: 1, turn: -1 }]], [[10, { go: 1 }]], [[8, { go: -1 }], [8, { go: 1, turn: -1 }]]]) { settle(r, home.x, home.y, a); for (const [s, keys] of plan) for (let t = 0; t < s; t += 1 / 60) { r.update(1 / 60, { ...KEYS, ...keys }); far = max(far, hypot(r.x - home.x, r.y - home.y)); } } assert.ok(far > 25, `${far} m away from the dock at most`);
    settle(r, home.x, home.y, a); assert.equal(g.use('walk'), 'walk'); assert.ok(hypot(r.x - home.x, r.y - home.y) < 6 && Math.abs(r.z - up) < .5, `ashore at ${r.z}`); for (let t = 0; t < 1; t += 1 / 60) r.update(1 / 60, KEYS); assert.ok(!r.lost && r.stall('motorboat').left === null);
  });
  if (part === 'False Creek') test('a quarter of an hour at random among docks and boats', () => {
    let n = 9; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, r = visit(W); r.walk = false; r.spec = S; settle(r, 100, -1500, 1); let k = {}, still = 0, worst = 0, at, back = 0, hits = 0; for (let i = 0; i < 900 * 30; i++) {
      if (i % 75 === 0) { if (hypot(r.x - 90, r.y + 1370) > 1000) settle(r, 100, -1500, rnd() * 6); k = { ...KEYS, go: rnd() < .8 ? 1 : -1, turn: Math.round(rnd() * 2 - 1), sharp: rnd() < .3 ? 1 : 0, fast: rnd() < .25 }; r.limit = k.fast ? S.top : 45; } r.update(1 / 30, k); if (r.note === 'bump') hits++;
      if (r.lost) { back++; settle(r, r.lost.x, r.lost.y, r.lost.a); } still = Math.abs(r.v) < .12 ? still + 1 / 30 : 0; if (still > worst) { worst = still; at = [r.x, r.y]; } assert.ok(W.sky.water(r.x, r.y) !== null, `on land at ${r.x}, ${r.y}`); } assert.ok(!back && worst < 11, `still for ${worst} s at ${at}, ${back} times put back, ${hits} bumps`);
  });
}
test('every place in the list was tried', () => assert.equal(tried, berths.length));
