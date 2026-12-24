// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every lamp of an airliner used to be a disc of the same size however far away it was, and a few of them looked like several moons.
import test from 'node:test'; import assert from 'node:assert/strict';

test('the lights of a plane far away are points, never discs like the moon, and planes keep their distance', async () => {
  const { AirTraffic } = await import('../src/life/air.js'), { plan } = await import('../cities/vancouver/models/air-traffic.js'), air = new AirTraffic(plan, { lights: true, rnd: () => .3 }), wide = air.lamps.geometry.attributes.wide, MOON = .0184;
  let most = 0, many = 0; for (let t = 0; t < 7200; t += .5) { air.update(.5, { x: 0, y: 0, z: 200, hour: 22, night: 1, wind: 'west', on: true }); many = Math.max(many, air.jets.length); for (let i = 0; i < air.jets.length * 5; i++) most = Math.max(most, wide.getX(i)); for (const a of air.jets) for (const b of air.jets) if (a !== b && a.r === b.r) assert.ok(Math.abs(a.s - b.s) > 4000, 'too close'); }
  assert.ok(most > .003 && most < MOON * .6, `${most} of the distance`); assert.ok(many > 1 && many < 9, `${many} at once`);
});
