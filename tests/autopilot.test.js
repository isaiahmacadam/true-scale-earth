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
// A player, 2026-12-25: on automatic walks the view swung left and right, by hand it was smooth. A glance aside had turned the whole
// walker, and the autopilot turned them back in the same picture. It showed most where pictures take unequal times, so both are tried.
test('an automatic walk or ride never swings the view, with even pictures and with uneven ones', async () => {
  globalThis.matchMedia ??= () => ({ matches: false }); const [{ PerspectiveCamera }, { parse }, { Network }, { Rider }, { Head }, { gunzipSync }, { readFileSync }] = await Promise.all(['three', '../src/city/format.js', '../src/life/network.js', '../src/play/rider.js', '../src/play/camera.js', 'node:zlib', 'node:fs'].map((m) => import(m)));
  const b = gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url))), net = new Network(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), at = {};
  for (const [walk, rows, most] of [[true, net.walks, 80], [false, net.edges.filter((e) => !e.inner), 110]]) for (const gaps of [[1 / 60], [4 / 60, 5 / 60, 4 / 60, 3 / 60]]) {
    let fast = 0, jumps = 0, minutes = 0, looks = 0, gone = 0;
    for (let k = 7; k < rows.length; k += Math.ceil(rows.length / 16)) {
      const { line } = rows[k]; line.at(line.L / 2, 0, at); const r = new Rider({ near: () => [], wallsNear: () => [], man: { extent: [-1e5, -1e5, 1e5, 1e5] } }, { ground: () => 0, surface: () => 0 }); r.walk = walk; r.place(at.x, at.y); r.a = at.a;
      const p = new Autopilot(r, w.man, net), c = new PerspectiveCamera(64), h = new Head(c), inp = controls(); p.on = true; p.start(); h.reset(r.a); let yaw = null, rate = 0, far = 0;
      for (let t = 0, i = 0; t < 60; i++) {
        const dt = gaps[i % gaps.length]; t += dt; p.drive(dt, inp); r.update(dt, inp); h.update(dt, r, { base: 64, glance: inp.glance, alone: true }); c.rotation.setFromQuaternion(c.quaternion, 'YXZ'); looks = Math.max(looks, Math.abs(turn(c.rotation.y + Math.PI / 2 - r.a)));
        const now = yaw === null ? 0 : turn(c.rotation.y - yaw) / dt; if (t > 2) { fast = Math.max(fast, Math.abs(now) * 57.3); if (Math.abs(now - rate) > .3) jumps++; } rate = now; yaw = c.rotation.y; far = Math.max(far, Math.hypot(r.x - at.x, r.y - at.y));
      }
      minutes++; gone += far > 25;      // at any time, so farther than the 15 m asked for at the end before: a walk may lead back to where it began
    }
    const said = `${walk ? 'on foot' : 'on wheels'}, ${gaps.length} lengths of picture: ${fast.toFixed(0)}° a second at most, ${jumps} jolts in ${minutes} minutes, looked aside by ${looks.toFixed(2)}, ${gone} of ${minutes} got away`; if (process.env.SAY) console.log(said);
    assert.ok(fast < most, said); assert.ok(jumps <= minutes, said); assert.ok(looks > .3, said); assert.ok(gone > minutes * .8, said);
  }
});
