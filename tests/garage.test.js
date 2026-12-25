// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { Rider } from '../src/play/rider.js'; import { Garage, grounded } from '../src/play/garage.js'; import { SWITCH } from '../src/settings.js'; import { VEHICLES } from '../src/play/vehicles.js';

const flat = { ground: () => 5, surface: () => 5 };
const setup = (walls = []) => { const city = { man: { seaLevel: .35, extent: [-500, -500, 500, 500] }, wallsNear: () => walls, near: () => [] }, r = new Rider(city, flat), rides = Object.fromEntries(Object.keys(VEHICLES).map((k) => [k, { g: {}, pose(p) { this.at = { ...p }; } }])); r.place(0, 0, [10, 0]); return { r, g: new Garage(rides, r, 'bike') }; };

test('V switches and F steps off', () => assert.deepEqual([SWITCH.key, SWITCH.walk], ['KeyV', 'KeyF']));
test('each press moves on through walking and every vehicle, and round again', () => { const { g } = setup(), seen = [g.now]; for (let i = 0; i < g.fitting().length; i++) { g.next(); seen.push(g.now); } assert.deepEqual(seen, ['bike', 'scooter', 'walk', 'bike']); });
test('the new ride appears under you, wherever the old one was left', () => { const { r, g } = setup(); g.use('walk'); r.x = 120; r.y = -40; g.use('scooter'); assert.deepEqual([r.x, r.y], [120, -40]); assert.ok(g.rides.scooter.g.visible && !g.rides.bike.g.visible); assert.equal(r.spec, VEHICLES.scooter); });
test('speed carries over, up to what the new one can do', () => { const { r, g } = setup(); r.v = 8; g.use('scooter'); assert.equal(r.v, 8); g.use('walk'); assert.ok(Math.abs(Math.hypot(r.wx, r.wy) - 8) < 1e-6); g.use('bike'); assert.ok(Math.abs(r.v - 8) < 1e-6); r.v = 25; g.use('walk'); assert.ok(Math.abs(Math.hypot(r.wx, r.wy) - 40 / 3.6) < 1e-6); });
test('stepping off leaves the bike standing and never puts you in a wall', () => { const { r, g } = setup([{ ax: -50, ay: .8, bx: 50, by: .8, top: 9, bot: -1e9, kind: 0 }]); g.use('walk'); assert.deepEqual([g.rides.bike.at.x, g.rides.bike.at.y], [0, 0]); assert.ok(r.y < -.6, `${r.y}`); assert.ok(g.rides.bike.g.visible); });
test('a vehicle that does not fit the spot is skipped', () => { const { g } = setup(); VEHICLES.scooter.fits = () => false; g.next(); assert.equal(g.now, 'walk'); delete VEHICLES.scooter.fits; });
test('the drone comes last in the round, only where it can take off, and coming back the round goes on', () => {
  const { r, g } = setup(); let can = true; g.flies = () => can; assert.deepEqual(g.fitting(), ['walk', 'bike', 'scooter', 'drone']); assert.equal(g.label('drone'), 'Drone'); g.use('scooter'); assert.equal(g.coming(), 'drone');
  g.flown = true; assert.equal(g.now, 'scooter', 'back on what it was'); assert.equal(g.coming(), 'walk', 'not up again'); g.next(); assert.equal(g.now, 'walk'); g.next(); g.next(); assert.equal(g.coming(), 'drone', 'and the next time round it is there again'); can = false; assert.equal(g.coming(), 'walk');
  const at = (o) => grounded({ rider: { walk: true, spec: {}, ...o.rider }, rooms: o.rooms, garage: { last: 'seaplane', label: () => 'Seaplane' } }); assert.equal(at({}), ''); for (const [o, word] of [[{ rooms: { inside: true } }, /outside/], [{ rider: { walk: false, spec: { move() {} } } }, /seaplane/], [{ rider: { swims: true } }, /water/], [{ rider: { lift: { b: {} } } }, /ashore/]]) assert.match(at(o), word); assert.ok(r);
});
