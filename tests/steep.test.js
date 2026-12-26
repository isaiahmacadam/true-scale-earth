// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Space in the seaplane climbs almost straight up, at most 75 degrees. The speed there is pays for it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { PerspectiveCamera } from 'three';
import { plane, fly, mode } from './bay.js'; Object.assign(globalThis, { matchMedia: () => ({ matches: false }), innerWidth: 1024, innerHeight: 600, addEventListener() {}, document: { body: { classList: { toggle() {} } }, documentElement: { style: { setProperty() {} } } } }); const { Head } = await import('../src/play/camera.js'), { Chase } = await import('../src/play/chase.js');
const DEG = 180 / Math.PI, path = (r) => Math.asin(Math.max(-1, Math.min(1, r.fl.vz / Math.max(r.v, 1)))) * DEG, at = (z, v, gas = v > 60 ? 1 : .5) => { const r = plane(-1900, 800, 0, z); r.v = v; r.fl.gas = gas; return r; };
const most = (r, s, keys) => { let up = -99, down = 99, high = 0; fly(r, s, keys, () => { up = Math.max(up, path(r)); down = Math.min(down, path(r)); high = Math.max(high, r.z); }); return { up, down, high }; };

test('Space with up or down goes to about 75 degrees, and without it the nose keeps its old limits', () => {
  assert.ok(Math.abs(most(at(100, 72), 5, { hop: true, pitch: 1, go: 1 }).up - 75) < 3); assert.ok(Math.abs(most(at(800, 60), 5, { hop: true, pitch: -1 }).down + 75) < 4);
  const { up } = most(at(100, 72), 5, { pitch: 1, go: 1 }), { down } = most(at(800, 60), 5, { pitch: -1 }); assert.ok(up < 25 && down > -31, `${up} ${down}`); const r = at(200, 46); fly(r, 5, { hop: true }); assert.ok(Math.abs(r.z - 200) < 2 && !r.fl.steep, 'Space alone does nothing');
});
test('a steep climb is paid for with speed: it ends, the nose falls, and the plane catches itself again with height below it', () => {
  const r = at(150, 46); let v = 99, gave = 0, nose = 0; fly(r, 9, { hop: true, pitch: 1 }, (t) => { v = Math.min(v, r.v); if (r.fl.stall && !gave) gave = t; if (gave) nose = Math.min(nose, r.pitch); }); assert.ok(gave > 2 && gave < 5 && v < 18 && nose < -.3, `${gave} ${v} ${nose}`);
  fly(r, 12, { go: 1 }); assert.ok(mode(r) === 'air' && !r.fl.stall && r.v > 40 && r.fl.steep === 0 && Math.abs(path(r)) < 3, `${mode(r)} ${r.v} ${path(r)}`);
  const high = (v, k) => most(at(100, v), 12, { hop: true, pitch: 1, ...k }).high; assert.ok(high(72, { go: 1 }) > high(46, {}) + 150, 'more speed, more height'); const b = at(100, 111); fly(b, 6, { hop: true, pitch: 1, go: 1, fast: true }); assert.ok(b.v < 100, 'even the boost cannot hold its speed straight up');
});
test('a steep dive gains speed, comes out of it by itself when let go, and nothing pulls it up near the water', () => {
  const r = at(850, 50); fly(r, 5, { hop: true, pitch: -1 }); assert.ok(r.v > 70, `${r.v}`); fly(r, 8, {}); assert.ok(mode(r) === 'air' && Math.abs(path(r)) < 2 && r.fl.steep === 0); const low = at(90, 50); assert.ok(fly(low, 8, { hop: true, pitch: -1 }, () => low.fl.body || !low.fl.up) < 8, 'it reaches the water');
});
test('steep, the plane and the view move smoothly, from behind and from the seat, and a dive shows where it leads', () => {
  for (const motion of ['gentle', 'off']) for (const seat of [false, true]) for (const pitch of [1, -1]) {
    const r = at(pitch > 0 ? 100 : 850, 72), C = new PerspectiveCamera(64), head = new Head(C); head.motion = motion; head.outside = new Chase(r.sky); head.outside.first = seat; head.reset(r.a); let p = 0, w = 0, c = 0, cw = 0, far = 0, first = true;
    fly(r, 11, (t) => (t > .5 && t < 4.5 ? { hop: true, pitch, go: 1 } : {}), () => { head.update(1 / 60, r, { base: 64 }); C.rotation.setFromQuaternion(C.quaternion, 'YXZ'); const x = C.rotation.x, dp = (r.pitch - p) * 60, dc = (x - c) * 60; if (!first) { assert.ok(Math.abs(dp) < 1.35 && Math.abs(dp - w) < .16, `nose ${dp} after ${w}`); assert.ok(Math.abs(dc) < 1.35 && Math.abs(dc - cw) < .16, `eyes ${dc} after ${cw}`); w = dp; cw = dc; } first = false; p = r.pitch; c = x; far = pitch > 0 ? Math.max(far, x) : Math.min(far, x); });
    if (!seat) assert.ok(Math.abs(far) > .25 && Math.abs(far) < .85, `the view follows by ${far}`);
  }
});
test('half a stick is half a nose, and a trigger moves the throttle as fast as it is pressed', () => {
  const nose = (p, hop) => most(at(300, 72), 4, { pitch: p, hop, go: 1 }).up, l = [.25, .5, .75, 1].map((p) => nose(p, true)); for (let i = 1; i < 4; i++) assert.ok(l[i] > l[i - 1] + 9, l.join(' ')); assert.ok(nose(.4) < nose(1) * .75);
  const gain = (go) => { const r = at(300, 46); fly(r, 4, { go }); return r.v - 46; }, g = [.25, .5, 1].map(gain), s = [-.25, -.5, -1].map(gain); assert.ok(g[0] > .5 && g[1] > g[0] * 1.3 && g[2] > g[1] * 1.3, g.join(' ')); assert.ok(s[0] < -.5 && s[1] < s[0] * 1.3 && s[2] < s[1] * 1.3, s.join(' '));
});

// how each vehicle answers to a controller pressed a quarter, half, three quarters and all the way
test('every vehicle goes by degrees with a controller: the trigger, the brake, the stick', async () => {
  const { Pad, B } = await import('../src/play/pad.js'), { Input, hold } = await import('../src/play/input.js'), { Rider } = await import('../src/play/rider.js'), { VEHICLES } = await import('../src/play/vehicles.js'), boat = await import('../src/play/boating.js'), heli = await import('../src/play/hover.js');
  const g = { connected: true, index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] }; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [g] }, configurable: true });  const l = {}, input = new Input({ addEventListener: (n, f) => { l[n] = f; }, setPointerCapture() {} }, {}); input.pad = new Pad({ key() {}, look() {}, menu: { read() {} } });
  const run = (make, s, set, craft) => { g.axes = [0, 0, 0, 0]; g.buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); set((b, v) => { g.buttons[b] = { pressed: v > .5, value: v }; }, g.axes); const r = make(); r.limit = 30; for (let t = 0; t < s; t += 1 / 60) { input.pad.frame(1 / 60, false); input.pad.stale = false; input.read(1 / 60, false, craft && r.fl); if (!craft) hold(input, r.v, 30); r.update(1 / 60, input); } return r; };
  const street = (kind, v = 0) => () => { const r = new Rider({ near: () => [], wallsNear: () => [], rough: () => false, man: { extent: [-1e5, -1e5, 1e5, 1e5] } }, { ground: () => 0, surface: () => 0 }); r.spec = VEHICLES[kind]; r.place(0, 0, [10, 3]); r.v = v; return r; }, sea = (v = 0) => () => { const r = plane(); r.walk = false; r.spec = VEHICLES.motorboat; boat.settle(r, -1900, 900, 0); r.v = v; return r; }, up = () => { const r = plane(-900, 800, 0); r.spec = VEHICLES.helicopter; heli.settle(r, -900, 800, 0, 60); r.fl.up = true; r.fl.power = 1; r.z = 300; return r; }, air = () => at(400, 60);
  const by = (name, f, step) => { const q = [.25, .5, .75, 1].map(f), d = Math.sign(q[3] - q[0]); if (process.env.TABLE) console.log(name.padEnd(28), q.map((v) => v.toFixed(2)).join('  ')); for (let i = 1; i < 4; i++) assert.ok((q[i] - q[i - 1]) * d > step, `${name}: ${q.map((v) => v.toFixed(2)).join(', ')}`); };
  for (const [name, make] of [['bike', street('bike')], ['scooter', street('scooter')], ['boat', sea()]]) { by(`${name}, right trigger km/h`, (v) => run(make, 14, (b) => b(B.RT, v)).v * 3.6, 3); by(`${name}, left stick km/h`, (v) => run(make, 14, (b, a) => { a[1] = -v; }).v * 3.6, 3); }
  for (const [name, make] of [['bike', street('bike', 8)], ['scooter', street('scooter', 8)], ['boat', sea(8)]]) { by(`${name}, brake km/h`, (v) => run(make, name === 'boat' ? 1.2 : .8, (b) => b(B.LT, v)).v * 3.6, .5); by(`${name}, turn degrees`, (v) => run(make, 1.5, (b, a) => { b(B.RT, 1); a[0] = v; }).a * DEG, 1.5); }
  by('plane, right trigger m/s', (v) => { const make = () => at(400, 46); return run(make, 4, (b) => b(B.RT, v), true).v; }, .8); by('plane, left trigger m/s', (v) => run(air, 4, (b) => b(B.LT, v), true).v, .8); by('plane, bank degrees', (v) => run(air, 2, (b, a) => { a[0] = v; }, true).fl.bank * DEG, 3); by('plane, nose degrees', (v) => run(air, 1.6, (b, a) => { a[1] = v; }, true).fl.ask * DEG, 1.5); by('plane, nose with A', (v) => run(air, 2.4, (b, a) => { a[1] = -v; b(B.A, 1); }, true).fl.ask * DEG, 5);
  by('helicopter, up m/s', (v) => run(up, 3, (b) => b(B.RT, v), true).fl.vz, .5); by('helicopter, down m/s', (v) => run(up, 2, (b) => b(B.LT, v), true).fl.vz, .4); by('helicopter, ahead m/s', (v) => run(up, 5, (b, a) => { a[1] = -v; }, true).v, .8); by('helicopter, turn degrees', (v) => run(up, 1.5, (b, a) => { a[0] = v; }, true).a * DEG, 3);
});
