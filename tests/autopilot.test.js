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
// Isaiah, 2026-12-25: "The autopilot mode ... doesn't seem to be that aware of vehicles? ... just noticed it crash into the back of a van"
test('it sees a waiting van, a red light and somebody who stands in the way', async () => {
  globalThis.matchMedia ??= () => ({ matches: false }); const [{ parse }, { Network }, { Rider }, { CAR_SIZE }, { gunzipSync }, { readFileSync }] = await Promise.all(['../src/city/format.js', '../src/life/network.js', '../src/play/rider.js', '../src/world/cars.js', 'node:zlib', 'node:fs'].map((f) => import(f)));
  const b = gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url))), net = new Network(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))), at = {}, long = net.edges.filter((e) => !e.inner && !e.dead && !e.deck && e.stop > 110 && e.kmh <= 50), straight = (e) => { const s = [40, 70, 100].map((d) => { e.line.at(d, 0, at); return at.a; }); return Math.abs(s[0] - s[2]) < .03 && Math.abs(s[0] - s[1]) < .03; };
  const ride = (e, see, seconds, each) => {
    const k = e.lanes - 1; e.line.at(30, net.lane(e, k), at); const r = new Rider({ near: () => [], wallsNear: () => [], man: { extent: [-1e5, -1e5, 1e5, 1e5] } }, { ground: () => 0, surface: () => 0 }); r.place(at.x, at.y); r.a = at.a;
    const p = new Autopilot(r, { ...w.man, finds: [], quays: [] }, net, see), inp = controls(); p.start(); let hard = 0; for (let t = 0; t < seconds; t += 1 / 30) { see.clock += see.runs ? 1 / 30 : 0; const v = r.v; p.drive(1 / 30, inp); r.update(1 / 30, inp); hard = Math.max(hard, (v - r.v) * 30); each(r, t, e); } return { r, p, hard };
  };
  // a delivery van waits in the lane, and drives on after 20 seconds
  for (const e of long.filter((e) => e.sig < 0 && e.lanes === 1 && straight(e)).slice(0, 4)) {
    e.line.at(80, net.lane(e, 0), at); const van = { x: at.x, y: at.y, z: 0, a: at.a, v: 0, l: 5.6, kind: 3, wait: 9, why: 'line', acc: 0, e, s: 80, nose: 2, halt: null }, see = { cars: [van], people: [], clock: 0 }; let least = 99, stood = 0;
    const { r } = ride(e, see, 40, (r, t) => { if (t < 20) { least = Math.min(least, Math.hypot(r.x - van.x, r.y - van.y) - van.l / 2 - .8); if (r.v < .05 && t > 5) stood += 1 / 30; } else see.cars = []; });
    assert.ok(least > .4 && least < 4, `${least.toFixed(1)} m left behind the van`); assert.ok(stood > 4, `stood ${stood.toFixed(0)} s`); e.line.at(80, net.lane(e, 0), at); assert.ok((r.x - at.x) * Math.cos(at.a) + (r.y - at.y) * Math.sin(at.a) > 0 || Math.hypot(r.x - at.x, r.y - at.y) > 20, 'it rides on afterwards');
  }
  // a red light that stays red
  for (const e of long.filter((e) => e.sig >= 0 && straight(e)).slice(0, 4)) {
    let clock = 0; while (net.light(e.sig, e.phase, clock)[0] !== 2) clock++; const see = { cars: [], people: [], clock }; let most = -99;
    const { r, hard } = ride(e, see, 45, (r) => { e.line.at(e.stop, net.lane(e, e.lanes - 1), at); most = Math.max(most, (r.x - at.x) * Math.cos(at.a) + (r.y - at.y) * Math.sin(at.a) + .8); }); assert.ok(most < 0 && most > -3, `${most.toFixed(1)} m past the line`); assert.ok(r.v < .1); assert.ok(hard < 5);
  }
  // somebody stands on the line that it follows
  for (const e of long.filter((e) => e.sig < 0 && e.lanes === 1 && straight(e)).slice(0, 4)) {
    e.line.at(70, net.lane(e, 0), at); const who = { x: at.x, y: at.y, z: 0, a: 0, v: 0, ox: 0, oy: 0, still: true }; let least = 99; const { r } = ride(e, { cars: [], people: [who], clock: 0 }, 25, (r) => { least = Math.min(least, Math.hypot(r.x - who.x, r.y - who.y)); }); assert.ok(least > .7, `${least.toFixed(2)} m`); assert.ok(Math.hypot(r.x - who.x, r.y - who.y) > 8, 'past them');
  }
});
