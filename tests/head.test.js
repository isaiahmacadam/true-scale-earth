// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
globalThis.matchMedia = () => ({ matches: false }); const { Head } = await import('../src/play/camera.js'), { Chase } = await import('../src/play/chase.js');
const cam = () => ({ fov: 64, position: { set() {} }, rotation: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, quaternion: { copy() { return this; }, multiply(q) { this.x = q.x; } }, updateProjectionMatrix() {} });
const rider = (o) => ({ a: 0, x: 0, y: 0, z: 0, v: 6, walk: false, steer: 0, lean: 0, pitch: 0, bump: 0, bob: 0, spec: { wheelbase: 1.12 }, ...o });
const view = (steps, o) => { const c = cam(), h = new Head(c), r = rider(o), out = []; h.reset(0); for (const [s, glance] of steps) for (let t = 0; t < s; t += 1 / 60) { h.update(1 / 60, r, { base: 64, glance }); out.push(-(c.rotation.y + Math.PI / 2) * 180 / Math.PI); } return { out, r }; };

test('a held arrow key brings the head to 60 degrees in about 1.2 seconds', () => { const { out } = view([[2, [1, 0]]]); const t = out.findIndex((v) => v > 57) / 60; assert.ok(t > 1.05 && t < 1.35, `${t.toFixed(2)} s`); assert.ok(Math.abs(out.at(-1) - 60) < 1.2); });
test('the head comes back softly and stops straight ahead', () => { const { out } = view([[3, [1, 0]], [3, [0, 0]]]); const back = out.slice(181), t = back.findIndex((v) => v < 3) / 60; assert.ok(t > 1.1 && t < 1.5, `${t.toFixed(2)} s`); assert.ok(Math.abs(out.at(-1)) < .5 && Math.min(...back) > -.5); });
test('a tap never snaps the view', () => { const { out } = view([[.08, [1, 0]], [1.5, [0, 0]]]); let jerk = 0; for (let i = 2; i < out.length; i++) jerk = Math.max(jerk, Math.abs(out[i] - 2 * out[i - 1] + out[i - 2])); assert.ok(Math.max(...out) < 25); assert.ok(jerk < 1.4, `${jerk.toFixed(2)} degrees per frame per frame`); });
test('holding up looks up, waits two seconds, then looks 15 degrees higher', () => {
  const tilt = (steps) => { const c = cam(), h = new Head(c), r = rider({ v: 0 }), out = []; h.reset(0); for (const [s, up] of steps) for (let t = 0; t < s; t += 1 / 60) { h.update(1 / 60, r, { base: 64, glance: [0, up] }); out.push((c.rotation.x + .15) * 180 / Math.PI); } return out; };
  const out = tilt([[6, 1], [2.5, 0]]), first = out.findIndex((v) => v > 28), second = out.findIndex((v) => v > 31.5); assert.ok(out[Math.round(2.8 * 60)] < 30.5, 'it waits at the first height'); assert.ok((second - first) / 60 > 1.9 && (second - first) / 60 < 2.7, `${((second - first) / 60).toFixed(2)} s`); assert.ok(Math.abs(out[359] - 45) < 1); assert.ok(Math.abs(out.at(-1)) < .5);
  let jerk = 0; for (let i = 2; i < out.length; i++) jerk = Math.max(jerk, Math.abs(out[i] - 2 * out[i - 1] + out[i - 2])); assert.ok(jerk < 1, `${jerk.toFixed(2)}`); assert.ok(Math.min(...tilt([[6, -1]])) > -32.5, 'down has one height');
});
test('on foot the arrow keys turn the walker', () => { const { r } = view([[1, [-1, 0]], [.6, [0, 0]]], { walk: true, v: 0 }); assert.ok(r.a > 1.4 && r.a < 2.2, `${r.a}`); });
test('turning a corner never takes the view past 60 degrees', () => { for (const steer of [-.6, .6]) for (const way of [-1, 0, 1]) { const { out } = view([[4, [way, 0]]], { steer, v: 9 }); assert.ok(Math.max(...out.map(Math.abs)) < 60.01); } });
test('in an aircraft, up and down never move the head, however long they are held', () => { for (const first of [false, true]) for (const up of [1, -1]) { const c = cam(), h = new Head(c), r = rider({ spec: { view: 'chase', seat: [1, 2.5, 0] }, fl: { vz: 0 }, z: 100, lean: 0, pitch: 0, v: 46 }); h.outside = new Chase({ top: () => 0, water: () => 0, sea: 0 }); h.outside.first = first; h.reset(0); let least = 9, most = -9; for (let t = 0; t < 6; t += 1 / 60) { h.update(1 / 60, r, { base: 64, glance: [0, up] }); if (t > .5) { const now = first ? c.quaternion.x : c.rotation.x; least = Math.min(least, now); most = Math.max(most, now); } } assert.ok(most - least < 1e-6, `${most - least}`); } });
test('on foot the eyes follow a flight of stairs a little, up and down, and come back at the landing', () => {
  // 20 metres of flat ground, stairs of 17 cm on 30 cm for 6 metres, and a landing
  const flight = (way, still, glance = [0, 0]) => { const c = cam(), h = new Head(c), z = (x) => way * .17 * Math.floor(Math.max(0, Math.min(20, (x - 20) / .3))), r = rider({ walk: true, v: 1.35, t: { surface: z }, z: 0 }), out = []; if (still) h.motion = 'off'; h.reset(0); r.x = 16; for (let i = 0; i < 60 * 12; i++) { r.x += r.v / 60; r.z = z(r.x); h.update(1 / 60, r, { base: 64, glance }); out.push([r.x, c.rotation.x * 180 / Math.PI]); } return out; };
  for (const way of [1, -1]) {
    const out = flight(way), on = out.filter(([x]) => x > 22 && x < 24).map(([, v]) => v * way), after = out.at(-1)[1], before = out.filter(([x]) => x < 17.5).map(([, v]) => Math.abs(v));
    assert.ok(Math.min(...on) > 2.5 && Math.max(...on) < 5.5, `${Math.min(...on).toFixed(1)} to ${Math.max(...on).toFixed(1)} degrees`); assert.ok(Math.abs(after) < .5 && Math.max(...before) < .1);
    let jerk = 0; for (let i = 2; i < out.length; i++) jerk = Math.max(jerk, Math.abs(out[i][1] - 2 * out[i - 1][1] + out[i - 2][1])); assert.ok(jerk < .05, `no single step shows: ${jerk.toFixed(3)}`);
  }
  assert.ok(flight(1, true).every(([, v]) => v === 0), 'not with reduced motion'); assert.ok(flight(1, false, [0, -1]).filter(([x]) => x > 23 && x < 24).every(([, v]) => v < -20), 'the arrow keys win');
});
test('a kerb, a wall or an edge does not move the eyes', () => { for (const jump of [.15, 2, -2]) { const c = cam(), h = new Head(c), z = (x) => x > 20 ? jump : 0, r = rider({ walk: true, v: 1.35, t: { surface: z }, x: 18 }); h.reset(0); for (let i = 0; i < 90; i++) { r.x += r.v / 60; r.z = z(r.x); h.update(1 / 60, r, { base: 64 }); assert.ok(Math.abs(c.rotation.x) < .01, `${jump}`); } } });
test('on foot the horizon stays level, whatever the walker does; with a steady camera it does on a bike too', () => {
  const roll = (o, motion) => { const c = cam(), h = new Head(c), r = rider({ t: { surface: () => 0 }, ...o }); let most = 0; if (motion) h.motion = motion; h.reset(0); for (let i = 0; i < 180; i++) { h.update(1 / 60, r, { base: 64, glance: [i < 90 ? 1 : -1, 0] }); most = Math.max(most, Math.abs(c.rotation.z)); } return [most, c.fov]; };
  assert.equal(roll({ walk: true, v: 3 })[0], 0); assert.ok(roll({ v: 9, lean: .3 })[0] > .01); assert.deepEqual(roll({ v: 20, lean: .3 }, 'off'), [0, 64], 'no roll and no widening view');
});
test('when the plane is thrown about, the view goes smoothly outside, does not spin along, and returns to the seat', () => {
  const c = new PerspectiveCamera(), h = new Head(c), r = rider({ spec: { view: 'chase', seat: [1, 2.5, 0] }, fl: { vz: 0 }, z: 100, lean: 0, pitch: 0, v: 40 }), chase = h.outside = new Chase({ top: () => 0, water: () => 0, sea: 0 }); chase.first = true; h.reset(0); const look = { base: 64, glance: [0, 0] }; let was = null, least = 1, far = 0;
  for (let t = 0; t < 9; t += 1 / 60) {
    if (t > 1 && t < 4) { const a = (t - 1) * 5; r.lean = Math.sin(a) * 2; r.a = a; r.pitch = Math.sin(a * 2) * .7; r.fl.body = { w: [3, 0, 4], U: [0, 0, Math.cos(a)], F: [Math.cos(a), 0, 0] }; r.fl.face = 0; } else if (t >= 4) { r.fl.body = null; r.lean = r.pitch = 0; r.a = 0; }
    h.update(1 / 60, r, look); const q = c.quaternion.clone(); if (t > 1.1 && t < 3.9) { assert.ok(!chase.seated); least = Math.min(least, Math.abs(q.dot(was))); far = Math.max(far, Math.hypot(c.position.x - r.x, c.position.z + r.y)); } was = q;
  } assert.ok(least > Math.cos(.01), `turned ${2 * Math.acos(least) * 57.3}° in one frame`); assert.ok(far > 12, `${far} m away`); assert.ok(chase.seated, 'never back in the seat');
});
