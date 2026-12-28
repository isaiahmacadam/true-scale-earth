// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A large level roof that a model draws is one the city knows. Otherwise a helicopter finds no place there where somebody can get out, and stays in the air.
import test from 'node:test';
import assert from 'node:assert/strict';
import { around, man } from './world.js';
import { unknownRoofs } from './flat-roofs.js';
import { Front } from '../src/world/front.js';
import { Rider } from '../src/play/rider.js';
import { VEHICLES } from '../src/play/vehicles.js';
import { Garage } from '../src/play/garage.js';
import { beside, climbOut, lift } from '../src/play/hover.js';
import { ashore, float } from '../src/play/flight.js';
import { KEEL } from '../src/play/contact.js';
import { perch } from '../src/play/wings.js';
import { enter } from '../src/world/inside.js';
import { build as library } from '../cities/vancouver/rooms/central-library.js';
import { RING, SKY, oval, own, spot } from '../cities/vancouver/rooms/parts/central-library-plan.js';

const LEAST = 60;      // m²
// What is level, large and drawn, and still not told: [height in m, how many m² of it at most, why]. A height that no longer occurs has to go from here
const NOT_TOLD = {
  'bc-place': [[67.9, 300, 'the hub of the fabric roof, which hangs on cables']],
  'cambie-bridge': [[16.5, 12300, 'the underside of the bridge, below its road']],
  'canada-place': [[40.3, 300, 'the round hall: its roof is curved, and a level floor there would be a step that nobody sees']],
  'convention-centre': [[24.4, 140, 'a canopy over the entrance']],
  'cruise-ship': [[36.5, 230], [42.5, 3400], [45.5, 820], [45.9, 940]].map((q) => [...q, 'the decks of a ship that comes and goes']),
  'hockey-arena': [[42.4, 1000, 'the top of the dome, a skin without edges']],
  'kits-beach-restaurant': [[11.6, 95, 'a thin roof over the open terrace']],
  'one-wall': [[178.5, 300, 'the lid of the crown, which bends down steeply behind the open screen']],
  port: [[61.1, 290, 'the machinery of a container crane']],
  'queen-elizabeth-theatre': [[29.4, 350, 'a canopy over the sidewalk'], [30, 125, 'a canopy over the sidewalk']],
  roundhouse: [[10.3, 70, 'the roof of an arcade that is open to the front, with shops behind'], [14, 350, 'the roof of the glass pavilion around Engine 374, on timber beams, wide over its walls']],
  // these two could carry somebody, so they may be told one day
  'second-beach-pavilion': [[6.6, 315, 'the low roof of the food stand, a closed building: not told yet'], [9, 110, 'its higher part in the middle: not told yet']],
  skytrain: [[8.2, 100, 'the low end of the roof over the stairs at Stadium, a closed house: not told yet'], [11.6, 135, 'the bed of the track to Broadway'], [12.6, 155, 'the roof over the stairs at Yaletown, open to the front'], [16, 1100, 'the roof over the open platforms at Stadium, with slots above the tracks'],
    [24.5, 365, 'the roof of the glass hall on Beatty Street: not told yet'], [37.8, 120, 'the roof over the stairs at City Centre, open to the front']],
  waterfront: [[5.8, 200], [7.7, 1200], [8.3, 215], [15.9, 650]].map((q) => [...q, 'the light roofs of the ferry terminal and its covered walk, and the ferries']),
};

test('every large level roof of a model is known to the city, and every roof that is told is drawn', async (t) => {
  const { T } = await around(() => false, []), bad = []; let n = 0;
  for (const name of man.models) {
    const found = unknownRoofs((await import(new URL(`../cities/vancouver/models/${name}.js`, import.meta.url))).build, T, man, LEAST), list = NOT_TOLD[name] || [], seen = new Map(); n++;
    for (const r of found) { const q = list.find(([z]) => Math.abs(z - r.z) < .35); if (q) seen.set(q, (seen.get(q) || 0) + r.area); else bad.push(`${name}: ${r.area} m² at ${r.z.toFixed(1)} m, near ${r.x}, ${r.y}, is drawn and not known: use F.roof, F.box or s.stand`); }
    for (const q of list) { const [z, most] = q, area = seen.get(q); if (!area) bad.push(`${name}: nothing of this kind at ${z} m any more, take it off the list`); else if (area > most) bad.push(`${name}: ${area} m² at ${z} m, and only ${most} are explained`); }
    for (const q of found.told) bad.push(`${name}: a roof is told where none is drawn, as solid and at that height: ${q.join(', ')}`);
  }
  t.diagnostic(`${n} models`); assert.deepEqual(bad, []); assert.deepEqual(Object.keys(NOT_TOLD).filter((k) => !man.models.includes(k)), []);
});

test('a helicopter lands on such roofs, level and sloping, and whoever gets out stays there', async () => {
  for (const [name, places] of [['harbour-centre', [[640.2, 8.6, 158.5], [661.6, 49.8, 43.1]]], ['waterfront', [[652.6, 126.2, 30], [684.5, 148.7, 18]]], ['vancouver-house', [[-645, -1129.3, 39.9]]]]) {
    const { city, T, sky } = await around(() => false, [name]);
    for (const [x, y, z] of places) {
      const r = new Rider(city, T); Object.assign(r, { sky, spec: VEHICLES.helicopter, x, y, z: z + 12 }); Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: r.z });
      for (let i = 0; i < 1500 && r.fl.up; i++) r.update(1 / 60, { go: -1, turn: 0, side: 0, pitch: 0 });
      assert.ok(!r.fl.up && Math.abs(r.z - z) < .4, `${name} ${x}, ${y}: ${r.z} instead of ${z}`); assert.ok(climbOut(r), `${name} ${x}, ${y}: nobody gets out`); const out = r.z;
      for (let i = 0; i < 300; i++) r.update(1 / 60, { go: 0, turn: 0, side: 0, pitch: 0 }); assert.ok(!r.lost && Math.abs(r.z - out) < .5, `${name} ${x}, ${y}: from ${out} to ${r.z}`);
    }
  }
});

test('no floor below the skylights of the library, only around them, and nobody gets out above one', async () => {
  const { city, T, sky } = await around(() => false, ['central-library']);
  for (const [a, b, c, d] of SKY) for (const [u, v] of [[(a + c) / 2, (b + d) / 2], [a + .3, b + .3], [c - .3, d - .3]]) assert.ok(city.roof(...spot(u, v), 1e4) < 63, `${u}, ${v}`);
  for (const u of [34.77, 14.1]) {
    const [x, y] = spot(u, 23), r = new Rider(city, T); assert.ok(Math.abs(city.roof(...spot(u, 28), 1e4) - 63.5) < .01);
    Object.assign(r, { sky, spec: VEHICLES.helicopter, x, y: y - 2.6, a: 0, z: 75.5 }); Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: r.z }); for (let i = 0; i < 1500 && r.fl.up; i++) r.update(1 / 60, { go: -1, turn: 0, side: 0, pitch: 0 });
    if (r.fl.up) continue; assert.ok(climbOut(r)); const out = r.z; for (let i = 0; i < 300; i++) r.update(1 / 60, { go: 0, turn: 0, side: 0, pitch: 0 }); assert.ok(Math.abs(r.z - out) < .3 && Math.abs(city.roof(r.x, r.y, 1e4) - r.z) < .3, `${u}: out at ${out}, then ${r.z}`);
  }
});

// The rooms of the library are loaded when somebody comes near, and where they are one is indoors: the ride waits outside then, and nobody boards
test('on top of the library one gets out on solid roof, no step leads into the glass, and one can board again', async () => {
  const { city, T, sky } = await around(() => false, ['central-library']), b = await library(undefined, { bare: true }); enter(city, T, b, 'inside central-library'); const still = { go: 0, turn: 0, side: 0, pitch: 0 }; let n = 0;
  for (const [u, v, d] of [[34.77, 23, 2.6], [14.1, 23, 2.6], [9, 24.6, 0], [31, 24.6, 0], [36.5, 20, 0], [25.5, 10.8, 0]]) {
    const [x, y] = spot(u, v), r = new Rider(city, T), at = `${u}, ${v}`; Object.assign(r, { sky, spec: VEHICLES.helicopter, x, y: y - d, a: 0, z: 75.5 }); Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: r.z }); for (let i = 0; i < 1500 && r.fl.up; i++) r.update(1 / 60, { ...still, go: -1 });
    if (r.fl.up) continue; for (let i = 0; i < 90; i++) r.update(1 / 60, still); if (r.fl.up) continue; assert.ok(climbOut(r), at); n++; { const [p, q] = own(r.x, r.y); if (r.z > 63) for (const [a, c, e, f] of SKY) assert.ok(Math.hypot(Math.max(a - p, 0, p - e), Math.max(c - q, 0, q - f)) > .9, `${at}: out at ${p}, ${q}, beside the glass`); }
    // F, V and the buttons all ask first whether one is indoors, see go() in main.js, and then what can be used right here
    const g = new Garage({ bike: { g: {}, pose() {} }, helicopter: { g: {}, pose() {}, moor() {} } }, r, 'bike'); r.walk = true; assert.ok(b.level(...b.own(r.x, r.y), r.z) < 0, `${at}: indoors, so nothing can be used`); assert.ok(beside(r) && g.fitting().includes('helicopter'), `${at}: the helicopter can't be boarded`);
    const from = [r.x, r.y, r.z, r.a]; for (let k = 0; k < 8; k++) for (const go of [1, -1]) { Object.assign(r, { x: from[0], y: from[1], z: from[2], a: from[3] + k * Math.PI / 4, v: 0, wx: 0, wy: 0, vz: 0, on: true }); for (let i = 0; i < 25; i++) r.update(1 / 60, { ...still, go }); for (let i = 0; i < 125; i++) r.update(1 / 60, still); assert.ok(r.z > from[2] - .5, `${at}: a step ${go} towards ${k * 45} degrees leads down to ${r.z}, at ${own(r.x, r.y)}`); }
  }
  assert.ok(n > 3, `${n} landings`); assert.ok(b.level(30, 10, 27.1) === 0 && b.level(30, 10, 59.3) === 7 && b.level(30, 10, 63.5) === -1);
});

// In the garden and on the terraces the ride would "wait outside". The plan says where they are, so it makes no difference whether the rooms are loaded yet.
// On the pavement outside the curved wall, which the plan takes in too, one gets out as anywhere in the street
test('no aircraft lets anybody out in the garden or on a terrace of the library, but on the pavement below it does, loaded or not', async () => {
  Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 }); const { Seagull } = await import('../src/play/seagull.js');
  const still = { go: 0, turn: 0, side: 0, pitch: 0 }, up = [...[[25.5, 10.8], [40, 10], [31, 10.8]].map((q) => [...q, 59.25]), ...[[-2, 10.8], [-2, 24.6], [64, 24.6]].map((q) => [...q, 55.3])];
  const { city, T, sky } = await around(() => false, ['central-library']), b = await library(undefined, { bare: true }), level = (r) => b.level(...b.own(r.x, r.y), r.z), said = [], fresh = (kind, x, y, z, a = 0) => Object.assign(new Rider(city, T), { sky, spec: VEHICLES[kind], walk: false, x, y, z, a });
  const plane = (x, y, z, a) => { const p = fresh('seaplane', x, y, z, a); float(p, x, y, a); p.z = z + KEEL; Object.assign(p.fl, { ground: true, up: false, wet: null }); return p; };
  const heli = (x, y, z) => { const r = fresh('helicopter', x, y, z); Object.assign(lift(r), { up: true, ground: false, gas: .5, power: 1, hold: z }); for (let i = 0; i < 1500 && r.fl.up; i++) r.update(1 / 60, { ...still, go: -1 }); return r; };
  let shut; for (const loaded of [false, true]) { if (loaded) shut = enter(city, T, b, 'inside central-library'); const out = [], note = (free, r) => out.push(free && [r.x, r.y, r.z].map((q) => +q.toFixed(1)).join());
    for (const [u, v, z] of up) { const [x, y] = b.at(u, v), at = `${u}, ${v}, ${loaded ? 'loaded' : 'not loaded'}`; assert.ok(city.indoors(x, y, z), at);
      for (let k = 0; k < 4; k++) { const p = plane(x, y, z, k * Math.PI / 2), free = ashore(p); assert.ok(!free || level(p) < 0, `${at}: the seaplane lets out at ${b.own(p.x, p.y)}, ${p.z}`); note(free, p); }
      const r = heli(x, y, 76); assert.ok(r.fl.up || !climbOut(r) || level(r) < 0, `${at}: the helicopter lets out at ${b.own(r.x, r.y)}, ${r.z}`); }
    for (const i of [7, 8, 9]) { const [x, y] = oval(RING[i], 5), z = T.surface(x, y, 30), at = `pavement ${i}, ${loaded ? 'loaded' : 'not loaded'}`; assert.ok(level({ x, y, z }) === 0 && !city.indoors(x, y, z), at); let from; const near = (r) => Math.hypot(r.x - from[0], r.y - from[1]) < 4 && Math.abs(r.z - z) < 1;
      const g = fresh('bike', x, y, z); perch(g, x, y, 0, z); from = [g.x, g.y]; assert.ok(Seagull.prototype.leave.call({ game: { ui: { cut() {} } }, stall: {}, done() {} }, g) && g.walk && near(g), `${at}: nobody gets out of the gull`);
      const p = plane(x, y, z, 0); for (let n = 0; n < 180; n++) p.update(1 / 60, still); from = [p.x, p.y]; assert.ok(ashore(p) && near(p), `${at}: the seaplane lets out at ${p.x}, ${p.y}`);
      const r = heli(x, y, z + 12); assert.ok(!r.fl.up, `${at}: the helicopter doesn't land`); from = [r.x, r.y]; assert.ok(climbOut(r) && near(r), `${at}: the helicopter lets out at ${r.x}, ${r.y}`); }
    said.push(out); } shut(); assert.deepEqual(said[0], said[1]);
});

test('the check sees a floor that is told over a hole, too high, or on a slope', () => {
  const level = { ground: () => 0, deck: () => null }, sq = (a, b, z) => [[a, a, z], [b, a, z], [b, b, z], [a, b, z]], told = (f) => unknownRoofs((s) => { const F = new Front(s); f(F, s); F.done(); }, level, man, 60).told.length, st = { c: '#888888' };
  assert.equal(told((F) => F.roof(sq(0, 20, 10), st)), 0); assert.equal(told((F) => F.flat(sq(0, 20, 10), st).stand(sq(0, 20), 10.1)), 1); assert.equal(told((F) => F.flat(sq(0, 20, 10), st).stand(sq(0, 22), 10)), 1);
  assert.equal(told((F) => F.roof([[0, 0, 10], [20, 0, 20], [20, 20, 20], [0, 20, 10]], st)), 1);
});
