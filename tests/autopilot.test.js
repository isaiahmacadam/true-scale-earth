// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { Autopilot, WAIT } from '../src/play/autopilot.js'; import { FlyIn, SECONDS } from '../src/play/flyin.js'; import { world, pilot, flyFor } from '../tools/check-flight.mjs';

const w = await world(), controls = () => ({ go: 0, turn: 0, glance: [0, 0] });
test('it waits, starts by itself and gives the controls back at the first touch', () => {
  const r = { x: 0, y: 0, a: 0, walk: false, spec: {} }, p = new Autopilot(r, { finds: [] }, {}); for (let t = 0; t < WAIT - 2; t++) assert.equal(p.rest(1), false); assert.equal(p.touch(), false); for (let t = 0; t < WAIT - 2; t++) assert.equal(p.rest(1), false);
  p.rest(1); p.rest(1); assert.equal(p.on, true); assert.equal(p.touch(), true); assert.equal(p.on, false); assert.equal(p.idle, 0);
});
test('from the dock it takes off and circles high over the city, and hits nothing', () => {
  const r = pilot(w, w.berth.x, w.berth.y, w.berth.a), p = new Autopilot(r, w.man, {}), inp = controls(); p.on = true; const log = flyFor(r, 240, () => { p.drive(1 / 30, inp); return { ...inp }; });
  assert.equal(log.bumps, 0); assert.equal(log.lost.length, 0); assert.ok(log.up > 200, `${log.up} s in the air`); assert.ok(r.z > 250);
});
test('the opening flight clears every roof and ends at the rider', () => {
  for (const [x, y] of [w.man.spawn.xy, [-300, 100], [900, -60], [-1200, 300], [1300, -1200]]) for (const again of [false, true]) {
    const z = w.terrain.ground(x, y), f = new FlyIn(w.sky, { x, y, z, a: 1 }, { again }); let t = 0; assert.ok(f.p[0][2] > z + 200);
    for (const [px, py, pz] of f.p.slice(0, -12)) assert.ok(pz > w.sky.top(px, py) + 1, `${px | 0}, ${py | 0} at ${pz | 0} m, roof ${w.sky.top(px, py) | 0} m`);
    const eye = { x, y: z + 1.6, z: -y }, cam = { position: new (f.v.constructor)(), quaternion: f.q.clone() }; f.go(); for (let done = false; !done; t += .05) { cam.position.set(eye.x, eye.y, eye.z); done = f.update(.05, cam); assert.ok(t < SECONDS + 1); } assert.ok(cam.position.distanceTo(eye) < .01);
  }
});
