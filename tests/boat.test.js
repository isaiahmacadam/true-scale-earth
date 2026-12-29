// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The motorboat: easy to steer, lively and never wild, soft against everything it touches, and a view that keeps the horizon level.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Garage, grounded } from '../src/play/garage.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { HULL, again, eyes, free, room, settle, shut } from '../src/play/boating.js'; import { swell } from '../src/world/swell.js';
import { E, SHORE, dock, plane } from './bay.js';

const S = VEHICLES.motorboat, KEYS = { go: 0, turn: 0, sharp: 0, fast: false }, DEG = 57.3, { abs, cos, hypot, max, min, sin } = Math;
const boat = (x = -900, y = 200, a = 0, v = 0) => { const r = plane(); r.walk = false; r.spec = S; r.limit = 45; settle(r, x, y, a); r.v = v; return r; };
const drive = (r, s, keys = {}, each) => { for (let t = 0; t < s; t += 1 / 60) { const k = { ...KEYS, ...(typeof keys === 'function' ? keys(t, r) : keys) }; r.limit = k.fast ? S.top : r.mode || 45; r.update(1 / 60, k); if (each?.(t)) return t; if (r.lost) { r.back = (r.back || 0) + 1; settle(r, r.lost.x, r.lost.y, r.lost.a); } } return s; };
const sane = (r) => [r.x, r.y, r.z, r.a, r.lean, r.pitch, r.v, r.fl.sway].every(Number.isFinite), afloat = (r) => HULL.every(([p, o]) => !shut(r, r.x + cos(r.a) * p + sin(r.a) * o, r.y + sin(r.a) * p - cos(r.a) * o));

test('W reaches the speed of the mode and holds it, Shift goes to 100 km/h, and let go it glides to a stop', () => {
  for (const [mode, keys, kmh, by] of [[30, { go: 1 }, 30, 8], [45, { go: 1 }, 45, 10], [45, { go: 1, fast: true }, 100, 18]]) { const r = boat(-1900, 900); r.mode = mode; drive(r, by, keys); assert.ok(abs(r.v * 3.6 - kmh) < 3, `${r.v * 3.6} km/h after ${by} s instead of ${kmh}`); drive(r, 5, keys); assert.ok(abs(r.v * 3.6 - kmh) < 1.5, `${r.v * 3.6} km/h held`); }
  const r = boat(0, 500, 0, 12.5); drive(r, 3); assert.ok(r.v > 3.5 && r.v < 9, `${r.v} m/s after 3 s`); drive(r, 25); assert.ok(abs(r.v) < .3, `${r.v}`);
});
test('S slows it down, then backs it up at walking speed', () => { const r = boat(0, 500, 0, S.fast), t = drive(r, 20, { go: -1 }, () => r.v < .1); assert.ok(t > 2 && t < 7, `${t} s to stop`); drive(r, 6, { go: -1 }); assert.ok(r.v < -1.5 && r.v > -S.reverse - .1, `${r.v}`); });
test('D turns it to the right and leans it to the right, Q and E turn tighter, and it turns on the spot', () => {
  const round = (keys, v) => { const r = boat(-900, 400, 0, v); let lean = 0, way = 0, was = r.a; drive(r, 5, { go: v ? 1 : 0, ...keys }, (t) => { if (t > 2) way += Math.atan2(sin(r.a - was), cos(r.a - was)); was = r.a; lean = abs(r.lean) > abs(lean) ? r.lean : lean; }); return { lean: lean * DEG, way: way * DEG / 3, r }; };
  for (const k of [1, -1]) { const a = round({ turn: k }, 12.5), b = round({ turn: k, sharp: 1 }, 12.5), c = round({ turn: k }, 0); assert.ok(a.way * k < -14 && a.lean * k > 8 && abs(a.lean) < 24, `${a.way} degrees a second, leans ${a.lean}`); assert.ok(abs(b.way) > abs(a.way) * 1.3 && abs(b.lean) < 28, `${b.way}, ${b.lean}`); assert.ok(c.way * k < -10 && hypot(c.r.x + 900, c.r.y - 400) < 4, `on the spot ${c.way}`); }
});
test('it floats on the waves that are drawn, and rides higher with its bow up once it is fast', () => {
  const r = boat(-900, 200), off = []; drive(r, 20, {}, (t) => { if (t > 3) off.push(abs(r.z - swell(r.x, r.y))); }); assert.ok(max(...off) < .2, `${max(...off)} m off the water`);
  const f = boat(-1900, 200, 0, 12.5); let low = 1, high = -1; drive(f, 12, { go: 1 }, (t) => { if (t > 3) { low = min(low, f.pitch); high = max(high, f.pitch); } }); assert.ok(f.fl.rise > .9 && low > -.03 && high < .16, `${low} to ${high}`);
});
test('whatever it runs into, at any speed, it is stopped softly, stays on the water and gets away again', () => {
  for (const [x, y, a] of [[-900, SHORE + 90, -Math.PI / 2], [-60, SHORE + 20, 0], [60, SHORE + 18, Math.PI], [-300, SHORE + 60, -.4], [0, SHORE + 120, -Math.PI / 2]]) for (const fast of [false, true]) {
    const r = boat(x, y, a, fast ? S.fast : 8); let bad = 0, spin = 0, lean = 0; drive(r, 8, { go: 1, fast }, () => { if (!sane(r)) bad++; if (r.t.ground(r.x, r.y) > 0) bad++; spin = max(spin, abs(r.fl.turn)); lean = max(lean, abs(r.lean)); }); assert.ok(!bad && spin < 1.7 && lean < .5, `${[x, y]}: ${bad}, spin ${spin}, lean ${lean}`); drive(r, 5, { go: -1 }); const at = [r.x, r.y]; drive(r, 7, { go: -1 }); assert.ok(hypot(r.x - at[0], r.y - at[1]) > 4, `${[x, y]}: stuck`); }
});
test('driven at random for ten minutes it never leaves the water and is never stuck', () => {
  let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, r = boat(-300, SHORE + 80); let k = {}, still = 0, worst = 0; drive(r, 600, (t) => { if (t % 2 < 1 / 60) k = { go: rnd() < .8 ? 1 : -1, turn: Math.round(rnd() * 2 - 1), sharp: rnd() < .3 ? 1 : 0, fast: rnd() < .3 }; return k; }, () => { assert.ok(sane(r) && r.t.ground(r.x, r.y) < 0); still = abs(r.v) < .15 ? still + 1 / 60 : 0; worst = max(worst, still); }); assert.ok((r.back || 0) < 1 && worst < 8, `${r.back} times put back, ${worst} s still`);
});
test('past the end of the map it turns round by itself', () => { const r = boat(1700, 0); let out = 0, told = false; drive(r, 90, { go: 1, fast: true }, () => { out = max(out, r.x - E[2]); told ||= r.note === 'edge'; return told && !r.fl.home; }); assert.ok(told && !r.fl.home && out < S.roam + 120, `${out} m out`); });
test('the same steps give the same ride, whatever the size of a picture', () => { const run = (dt) => { const r = boat(-900, 300); for (let i = 0; i < 10 / dt; i++) r.update(dt, { ...KEYS, go: 1, turn: i * dt > 5 ? .5 : 0 }); return r; }, a = run(1 / 60), b = run(1 / 30); assert.ok(hypot(a.x - b.x, a.y - b.y) < .6 && abs(a.v - b.v) < .1, `${a.x - b.x}, ${a.y - b.y}`); });

const model = (o) => ({ g: { visible: false }, pose() {}, moor(b, z) { this.at = b; this.z = z; }, ...o }), tied = () => { const r = plane(); r.sky.man = { boats: [] }; r.walk = true; r.stall('motorboat').home = { x: 12.4, y: SHORE + 24, a: Math.PI / 2, z: 0 }; const g = new Garage({ bike: model(), scooter: model(), motorboat: model({ stays: true }) }, r, 'bike'); g.use('walk'); return { r, g }; };
test('V gets in from the dock and nowhere else, out again onto the dock, never on open water, and it waits where it was left', () => {
  const { r, g } = tied(); r.place(0, SHORE - 40, [0, 0]); assert.equal(g.offer(), null); r.place(8.5, SHORE + 24, [12, SHORE + 24], 1.2); assert.equal(g.offer(), 'motorboat'); assert.equal(g.next(), 'motorboat'); assert.ok(room(r, r.x, r.y, r.a)); assert.equal(g.use('walk'), 'walk'); assert.ok(dock(r.x, r.y) && abs(r.z - 1.2) < .05, `${r.x} ${r.y} ${r.z}`); assert.equal(r.stall('motorboat').left, null);
  g.next(); settle(r, -600, 100, 0); assert.equal(g.use('walk'), 'motorboat', 'nobody gets out on open water'); assert.match(S.stay(r), /Come closer/); r.v = 9; assert.match(S.stay(r), /Slow down/); settle(r, 12.4, SHORE + 12, Math.PI / 2); assert.equal(g.use('walk'), 'walk'); assert.ok(r.stall('motorboat').left && g.offer() === 'motorboat');
});
test('Backspace puts it on open water, and a reload goes on at the same place and speed', () => { const r = boat(-900, 200, .3, 9); free(r); assert.ok(r.lost && r.lost.say); const b = boat(); assert.equal(again(b, { x: -500, y: 300, a: 1, v: 9 }), 'same'); assert.ok(b.v === 9 && b.x === -500); assert.equal(again(b, { x: -500, y: SHORE - 60, a: 1, v: 9 }), 'moved'); assert.ok(afloat(b)); });
test('the view stays level and calm over waves, in turns, bumps and at speed, from the helm and from behind', () => {
  for (const first of [true, false]) for (const motion of ['gentle', 'off']) for (const [name, keys, v] of [['waves', { go: 1 }, 12.5], ['boost', { go: 1, fast: true }, 18], ['slalom', (t) => ({ go: 1, turn: t % 4 < 2 ? 1 : -1, sharp: 1 }), 12], ['into the shore', { go: 1 }, 10]]) {
    const r = boat(-900, name === 'into the shore' ? SHORE + 90 : 200, name === 'into the shore' ? -Math.PI / 2 : 0, v), chase = { a: null, first }, C = { fov: 60, position: { set(...p) { this.p = p; } }, rotation: { set(...q) { this.q = q; } }, updateProjectionMatrix() {} }, head = { yaw: 0, side: 0, pitch: 0, tip: 0, motion }; let was = null, wv = null; const top = { roll: 0, nod: 0, jerk: 0 };
    drive(r, 12, keys, (t) => { eyes(chase, C, head, r, 1 / 60, 60); const p = C.position.p, [tip, , roll] = C.rotation.q; if (was && t > 1) { const vy = (p[1] - was[0]) * 60, nod = (tip - was[1]) * 60 * DEG; top.nod = max(top.nod, abs(nod)); if (wv !== null) top.jerk = max(top.jerk, abs(vy - wv) * 60); wv = vy; } top.roll = max(top.roll, abs(roll) * DEG); was = [p[1], tip]; });
    assert.ok(top.roll <= (motion === 'off' || !first ? 0 : 4), `${name}: rolls ${top.roll}`); assert.ok(top.nod < 5 && top.jerk < (first ? 5 : 2), `${name}, ${first ? 'helm' : 'behind'}: ${JSON.stringify(top)}`); if (motion === 'off') assert.equal(C.fov, first ? 60 : 54);
  }
});

test('a boat left at full speed, by a jump across the map, comes to rest without a fault while its foam still falls', async () => {
  const ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) };
  const { Motorboat } = await import('../src/play/motorboat.js'), { Scene } = await import('three'), ride = new Motorboat(new Scene()), r = boat(-900, 200, 0, 20), foam = ride.wake;
  for (let i = 0; i < 60; i++) { r.v = 20; foam.update(r, 1 / 60); } assert.ok(foam.mesh.visible, 'foam at speed');
  for (let i = 0; i < 90; i++) foam.update({ x: 0, y: 0, a: 0, v: 0, lean: 0, fl: null }, 1 / 60); assert.ok(!foam.mesh.visible && foam.much < .02, 'and none at rest');
});
test('boulders and logs of the shore stop it where they are drawn, and what lies deep or high on the beach does not', async () => {
  const { propModels } = await import('../src/world/props.js'), { Pool } = await import('../src/world/scatter.js'), { moorings } = await import('../src/play/boating.js'), { BoxGeometry, Scene, MeshBasicMaterial } = await import('three'), ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) };
  const P = { ...propModels(), log: new BoxGeometry(.5, .6, 4.8) }, scene = new Scene(), pools = {}, put = (name, ...rest) => { const p = new Pool(scene, P[name], new MeshBasicMaterial(), 9); p.begin(); p.put(...rest); p.end(); pools[name] = { pools: [p] }; }, scatter = { pools, at: [0, 0] };
  put('rockBig', -880, 200, -.6, .4); put('rockSmall', -880, 240, -.2, 1); put('rock', -880, 280, -1.8, 0); put('riprap', -880, 320, 1.6, 0); put('log', -880, 360, 0, 0); const r = boat(-900, 200, 0), g = new Garage({ bike: { g: {}, pose() {} }, scooter: { g: {}, pose() {} } }, r, 'bike');
  moorings({ scene, garage: g, rider: r, ripples: { height: () => 0 }, moving: [], sound: { learn() {}, asleep: () => true }, scatter }, [[500, 500, 0]]); r.walk = false; r.spec = S;
  for (const [what, y, stops] of [['a big boulder', 200, true], ['a small one', 240, true], ['one deep below', 280, false], ['one high on the beach', 320, false], ['a log across', 360, true]]) for (const v of [4, S.fast]) { settle(r, -900, y, 0); r.v = v; let most = -900; drive(r, 3, { go: 1, fast: v > 9 }, () => { if (Math.abs(r.y - y) < .8) most = max(most, r.x); }); assert.equal(most < -881.2, stops, `${what} at ${v} m/s: as far as ${most}`); }
  for (const o of [-1, -.6, -.3, .3, .6, 1]) { settle(r, -900, 240 + o, 0); drive(r, 4, { go: 1 }); const c = cos(r.a), s = sin(r.a), u = c * (-880 - r.x) + s * (240 - r.y), w = c * (240 - r.y) - s * (-880 - r.x); assert.ok(abs(u) > 2.3 || abs(w) > .9, `${o} m to the side it went over the stone: ${u}, ${w}`); }
});

test('a ferry stops it, one that has gone for the night does not', async () => {
  const { trail } = await import('../src/world/wakes.js'), ferry = { x: -880, y: 200, a: 0, v: 0 }, r = boat(-900, 200, 0); trail([ferry], 4, 3);
  for (const gone of [false, true]) { ferry.gone = gone; settle(r, -900, 200, 0); drive(r, 8, { go: 1 }); assert.equal(r.x > -860, gone, `${gone ? 'gone' : 'there'}: it came to ${r.x}`); }
});

// a beach that rises 12 cm a metre from the water, with a quay further along, a bank of 45 degrees and a post
const BEACH = -600, shore = (steep = .12) => {
  const t = { deck: () => null, ground: (x, y) => (y > BEACH ? -6 : 0), shore: (x, y) => (y < BEACH + 20 && y > BEACH - 200 ? (x > 500 ? (y < BEACH ? 1.6 : -6) : (BEACH - y) * steep) : null) }; t.surface = (x, y) => t.shore(x, y) ?? t.ground(x, y); t.level = t.surface;
  const r = boat(0, -500, -Math.PI / 2); r.t = t; r.sky.t = t; r.city.sand = (x, y) => y > BEACH - 60; r.city.soft = () => 1; return r;
};
const up = (r) => BEACH - r.y, land = (v, { x = 0, steep = .12, fast = v > 13, each, s = 12 } = {}) => { const r = shore(steep); settle(r, x, BEACH + 45, -Math.PI / 2); r.v = v; r.limit = r.mode = v * 3.6; drive(r, s, (t) => ({ go: up(r) < 0 ? 1 : 0, fast }), () => each?.(r)); return r; };
test('up a beach it slides as far as its speed carries it, lies as steep as the sand and stays there', () => {
  const far = [5, 8.3, 12.5, 27.8].map((v) => { let deep = 0; const r = land(v, { each: (q) => { deep = max(deep, q.t.surface(q.x, q.y) - (q.z - .3)); } }); assert.ok(sane(r) && hypot(r.v, r.fl.sway) < .02, `${v}: still at ${r.v}`); assert.ok(deep < .3, `${deep} m in the sand at ${v} m/s`); if (v > 8) { assert.ok(r.fl.load > .95 && abs(Math.tan(r.pitch) - .12) < .03 && abs(r.z - .3 - r.t.surface(r.x, r.y)) < .12, `${v}: load ${r.fl.load}, nose ${r.pitch}, ${r.z}`); } return up(r); });
  assert.ok(far[0] < far[1] && far[1] < far[2] && far[2] < far[3] && far[2] > 5 && far[2] < 25 && far[3] > 25 && far[3] < 80, far.map((d) => d.toFixed(1)).join());
});
test('on land the engine moves it no more, and with the stern still in the water it backs off again', () => {
  const r = land(12.5), at = [r.x, r.y]; for (const k of [{ go: 1, fast: true }, { go: -1 }, { go: 1, turn: 1, sharp: 1 }]) drive(r, 5, k); assert.ok(hypot(r.x - at[0], r.y - at[1]) < .3, 'it crept along'); 
  const q = land(2.2, { s: 40 }); assert.ok(q.fl.load > .02 && q.fl.load < .97, `${q.fl.load}`); const y = q.y; drive(q, 9, { go: -1 }); assert.ok(q.y > y + 5 && q.fl.load < .01, `${q.y - y} m back`);
});
test('a quay and a steep bank stop it as before', () => {
  const r = land(12.5, { x: 700 }); assert.ok(up(r) < 0 && r.fl.load < .5, `${up(r)} m up a quay`); const q = land(12.5, { steep: 1 }); assert.ok(up(q) < 3, `${up(q)} m up a bank of 45 degrees`); drive(q, 6, { go: -1 }); assert.ok(up(q) < -2, 'stuck at the bank');
});
test('you get out where it lies, it waits there as it lay, and you can get in again or go back on the water', () => {
  const r = land(12.5); new Garage({ bike: { g: {}, pose() {} }, scooter: { g: {}, pose() {} }, motorboat: { g: {}, pose() {}, moor(b, z) { this.at = { ...b, z }; } } }, r, 'motorboat'); const z = r.z, a = r.a, p = r.pitch; r.stall('motorboat').home = { x: 900, y: 900, a: 0 };
  assert.equal(S.leave(r), true); const l = r.stall('motorboat').left; assert.ok(r.walk && l.dry && l.z === z && l.pitch === p && hypot(l.x - r.x, l.y - r.y) < 5, JSON.stringify(l)); assert.ok(abs(r.z - r.t.surface(r.x, r.y)) < .1);
  assert.ok(S.fits(r)); S.board(r); r.spec = S; assert.ok(r.z === z && r.a === a && r.fl.load === 1); drive(r, 2); assert.ok(abs(r.z - z) < .1 && !r.lost, `${r.z} instead of ${z}, ${JSON.stringify(r.lost)}, ${r.fl.load}, ${r.pitch} ${p}`); S.free(r); assert.ok(r.lost && r.lost.y > BEACH, JSON.stringify(r.lost));
});
const reaches = (r, g) => { g.flies = () => !grounded({ rider: r, garage: g }); const seen = []; for (let i = 0; i < 8 && g.coming() !== 'drone'; i++) seen.push(g.next()); assert.equal(g.coming(), 'drone', seen.join(', ')); return seen; };
test('at a boat dock one button pressed again and again comes to the drone', () => { const { r, g } = tied(); r.place(8.5, SHORE + 24, [12, SHORE + 24], 1.2); const seen = reaches(r, g); assert.equal(seen.filter((k) => k === 'motorboat').length, 1, seen.join(', ')); });
