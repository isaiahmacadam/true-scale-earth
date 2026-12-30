// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull of English Bay always goes back to its place (play/homeward.js): seen, it flies there without a jump, and unseen it is there at once.
// With the real garage, the real rider and the real ground.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { around } from './world.js'; import { Gulls } from '../src/life/gulls.js'; import { Garage } from '../src/play/garage.js'; import { capture, resume } from '../src/play/resume.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { middle } from '../src/world/gullview.js';

const el = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, children: [el0, el0, el0], append() {}, appendChild: (e) => e, querySelector: () => null }), el0 = { style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} } };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.innerWidth = 852; globalThis.innerHeight = 393; globalThis.addEventListener ||= () => {};
globalThis.document = { documentElement: el(), addEventListener() {}, head: el(), createElement: () => Object.assign(el(), { get firstElementChild() { return Object.assign(el(), { firstElementChild: el(), lastElementChild: el() }); } }) };
const say = console.error; console.error = (what, ...a) => what === 'antics' || say(what, ...a);      // what makes it somebody needs the whole screen, and is left out here
const { Seagull } = await import('../src/play/seagull.js'), place = JSON.parse(readFileSync(new URL('../cities/vancouver/gull.json', import.meta.url))), [HX, HY] = place.spots[0].at, { hypot, max } = Math, DT = 1 / 30;
const { T, city, sky, streets } = await around({ x: -1625, y: 125 }, [], 260); city.near = () => [...city.tiles.values()]; city.version = 1; const flat = () => ({ g: { visible: true }, pose() {} });

// resumed: the rider and the garage of a page that has just been opened again
function visit(resumed) {
  const rider = resumed?.rider || new Rider(city, T); if (!resumed) { rider.sky = sky; rider.walk = true; rider.place(HX + 30, HY + 10); } const garage = resumed?.garage || new Garage({ bike: flat() }, rider, 'bike'), flock = new Gulls({ terrain: T, city, sky, seed: 3 }), camera = new THREE.PerspectiveCamera(60, 2, .1, 3000);
  const game = { rider, garage, camera, city, skyline: sky, gulls: { flock }, sound: {}, scene: new THREE.Scene(), landmarks: { models: {} }, head: { outside: { update() {} }, reset() {} }, ui: { root: el(), cut() {}, hint() {} } }, s = new Seagull(game, place, { by: (a) => a, store: { get: (k, v) => v, set() {} } }), g = s.g;
  // your eyes: at what you look, or away from it
  const look = (x, y, away) => { const z = rider.z + 1.7, k = away ? -1 : 1; camera.position.set(rider.x, z, -rider.y); camera.lookAt(rider.x + (x - rider.x) * k, away ? z : g.z, -(rider.y + (y - rider.y) * k)); camera.updateMatrixWorld(); };
  const v = { rider, garage, s, g, flock, look, home: () => hypot(g.x - HX, g.y - HY), step() { flock.time += DT; g.d = hypot(g.x - rider.x, g.y - rider.y); g.act(g, DT); garage.tidy(DT); if (!s.on && hypot(g.x - rider.x, g.y - rider.y) > 90) s.home(); },
    be(x, y) { rider.place(g.x + 1, g.y); assert.equal(garage.use('gull'), 'gull'); assert.ok(s.on); if (x !== undefined) { rider.spec.put(rider, x, y, 0); v.step(); } },
    // how it gets back while you watch it: the longest way in one step, and how it moved
    watch(most = 60) { let jump = 0, t = 0; const how = new Set(); for (; t < most && (s.way.on || !t); t += DT) { const a = [g.x, g.y, middle(g)]; look(g.x, g.y); v.step(); jump = max(jump, hypot(g.x - a[0], g.y - a[1], middle(g) - a[2])); how.add(g.state); } return { t, jump, how: [...how] }; } };
  return v;
}
const there = (v, why) => { assert.ok(!v.s.way.on && !v.s.on, why); assert.ok(v.home() < 13.5, `${why}: ${v.home().toFixed(0)} m from its place`); assert.ok(Math.abs(v.g.z - T.surface(v.g.x, v.g.y, v.g.z + 1)) < .1, `${why}: not on the sand`); };
const SPOT = [-1603.8, 141], NEAR = [-1646, 112];

test('it starts in its place', () => { const v = visit(); there(v, 'at the start'); assert.ok(v.home() < 1); });
test('in view, it takes off, flies home and lands there, without a jump', () => {
  for (const [x, y] of [SPOT, NEAR]) { const v = visit(); v.be(x, y); assert.equal(v.garage.use('walk'), 'walk'); assert.ok(v.s.way.on && hypot(v.g.x - x, v.g.y - y) < 1, 'it goes from where it was'); assert.ok(!v.s.near(v.rider), 'not while it flies'); const w = v.watch(); there(v, `from ${x}, ${y}, after ${w.t.toFixed(0)} s`); assert.ok(w.t < 30, `${w.t.toFixed(0)} s`); assert.ok(w.jump < .5, `${w.jump.toFixed(2)} m in one step`); for (const h of ['walk', 'glide']) assert.ok(w.how.includes(h), w.how.join()); assert.ok(v.s.near(Object.assign(v.rider, { x: v.g.x + 1, y: v.g.y, z: v.g.z })), 'as before'); }
});
test('it is there as soon as it is too far behind you to be noticed', () => { const v = visit(); v.be(...SPOT); v.garage.use('walk'); for (let i = 0; i < 35; i++) { v.rider.place(SPOT[0] + 1 + i * 1.5, SPOT[1]); v.look(...SPOT, true); v.step(); } there(v, 'behind you'); });
test('from its own place it doesn\'t fly off, it stays with you', () => { const v = visit(); v.be(); v.garage.use('walk'); assert.ok(!v.s.way.on); assert.ok(v.home() < place.reach); });
test('left a few steps away it doesn\'t fly either: it walks home', () => {
  for (const [x, y] of [[HX, HY + 10], [HX, HY - 8], [HX - 3, HY + 7]]) { const v = visit(); v.be(x, y); v.garage.use('walk'); assert.ok(!v.s.way.on, `${x}, ${y}: it flies off`); v.rider.place(HX + 25, HY); let t = 0; for (; t < 90 && v.home() > place.reach; t += DT) { v.look(v.g.x, v.g.y); v.step(); assert.ok(!v.s.way.on); } assert.ok(v.home() <= place.reach, `${x}, ${y}: still ${v.home().toFixed(1)} m from its place after ${t.toFixed(0)} s`); }
  const v = visit(); v.be(HX + 10, HY - 2); v.garage.use('walk'); assert.ok(v.s.way.on, 'across the path it does');
});
test('it goes the same way when you take the bike', () => { const v = visit(); v.be(...SPOT); assert.equal(v.garage.use('bike'), 'bike'); assert.ok(v.s.way.on); v.watch(); there(v, 'by bike'); });
test('a trip across the map, from the ground, the air or the water: there before you look', () => {
  for (const [x, y, z] of [[...SPOT], [HX + 30, HY - 20, 25], [HX - 60, HY - 20]]) for (const to of [[HX + 20, HY + 72], [900, -300]]) { const v = visit(); v.be(x, y); if (z) { v.rider.z = z; v.rider.fl.up = true; v.step(); } v.look(v.g.x, v.g.y); v.garage.quit(); assert.ok(!v.s.on); v.rider.walk = true; Object.assign(v.rider, { x: to[0], y: to[1], z: 5 }); v.look(HX, HY); v.step(); there(v, `trip from ${x}, ${y} to ${to}`); }
});
test('nothing of it is kept: after a reload it is in its place, also with a note of an older version', () => {
  const v = visit(); v.be(...SPOT); const flying = capture(v.rider, v.garage); v.garage.use('walk'); const note = capture(v.rider, v.garage); assert.deepEqual(note.left, {}); assert.deepEqual(flying.left, {});
  for (const s of [note, flying, { ...note, left: { gull: { x: SPOT[0], y: SPOT[1], a: 0, z: 3.7 } } }]) { delete VEHICLES.gull; const r = new Rider(city, T), g = new Garage({ bike: flat() }, r, 'bike'); r.sky = sky; assert.ok(resume(r, g, streets, s)); const at = [r.x, r.y], v = visit({ rider: r, garage: g }); assert.ok(v.garage === g && v.s.rider === r && hypot(r.x - SPOT[0], r.y - SPOT[1]) < 3 && hypot(r.x - at[0], r.y - at[1]) < .01, 'you are where you were'); assert.ok(!r.stalls.gull.left); there(v, 'after a reload'); assert.ok(v.home() < 1); v.step(); there(v, 'and a moment later'); }
});
test('it lands beside you when you stand in its place, and nobody waits longer than a moment', () => { const v = visit(); v.be(...SPOT); v.garage.use('walk'); for (let i = 0; i < 40; i++) { v.look(v.g.x, v.g.y); v.step(); } v.rider.place(HX, HY); v.s.way.was = [HX, HY]; const w = v.watch(); there(v, 'with you in its place'); assert.ok(hypot(v.g.x - HX, v.g.y - HY) > 2, 'not into you'); assert.ok(w.t < 30); });

// how near its body comes to yours, from your feet to your head
const gap = ({ g, rider: r }) => { const m = middle(g) - r.z; return hypot(g.x - r.x, g.y - r.y, max(0, m - 1.8, -m)); };
// off it flies, until ok() says so
const off = (v, from, ok) => { v.be(...from); v.garage.use('walk'); for (let t = 0; t < 40 && !ok(); t += DT) { v.look(v.g.x, v.g.y); v.step(); } assert.ok(v.s.way.on && ok()); };
const stand = (v, x, y) => { v.rider.x = x; v.rider.y = y; v.rider.z = T.surface(x, y, 6); v.s.way.was = [x, y]; };
test('it never lands on you, also when you step onto its spot in the last metres', () => {
  for (const from of [SPOT, NEAR]) for (const last of [4, 2, 1, .4]) {
    const v = visit(), { g, s, rider: r } = v, why = `${last} m before it lands`; off(v, from, () => s.way.flies && g.spot && hypot(g.to[0] - g.x, g.to[1] - g.y) < last); stand(v, g.to[0], g.to[1]); const at = gap(v); let near = 9, jump = 0, t = 0;
    for (; t < 60 && s.way.on; t += DT) { const a = [g.x, g.y, middle(g)]; v.look(g.x, g.y); v.step(); near = Math.min(near, gap(v)); jump = max(jump, hypot(g.x - a[0], g.y - a[1], middle(g) - a[2])); }
    there(v, why); assert.ok(hypot(g.x - r.x, g.y - r.y) > 2, `${why}: ${hypot(g.x - r.x, g.y - r.y).toFixed(1)} m from you`); assert.ok(near > at * .5, `${why}: ${near.toFixed(2)} m from you on its way`); assert.ok(jump < .5, `${why}: ${jump.toFixed(2)} m in one step`); assert.ok(t < 30, `${why}: ${t.toFixed(0)} s`);
  }
});
test('somebody who goes after it for two minutes: it comes down clear of them all the same, and is back once they stop', () => {
  const dry = (x, y) => sky.water(x, y) === null || T.surface(x, y, 6) > sky.water(x, y) + .1;
  for (const [speed, most] of [[1.67, 20], [5, 60], [11, 60]]) for (const mark of ['its spot', 'the gull']) {
    const v = visit(), { g, s, rider: r } = v, why = `${speed} m/s after ${mark}`; off(v, SPOT, () => s.way.flies); stand(v, HX, HY); let near = 9, turns = 0, down = 0, was = null;
    for (let t = 0; t < 120; t += DT) {
      const to = mark === 'its spot' && s.way.flies && g.spot ? g.to : [g.x, g.y], dx = to[0] - r.x, dy = to[1] - r.y, d = hypot(dx, dy) || 1, k = Math.min(d, speed * DT) / d; if (s.way.on && dry(r.x + dx * k, r.y + dy * k)) { r.x += dx * k; r.y += dy * k; } r.z = T.surface(r.x, r.y, 6);
      v.look(g.x, g.y); v.step(); if (s.way.on) near = Math.min(near, gap(v)); if (s.way.flies && g.spot && g.spot !== was) { was = g.spot; turns++; } if (!s.way.flies && !down) { down = t; assert.ok(hypot(g.x - r.x, g.y - r.y) > 2, `${why}: comes down ${hypot(g.x - r.x, g.y - r.y).toFixed(1)} m from you`); }
    }
    assert.ok(down && down < most, `${why}: down after ${down.toFixed(0)} s`); assert.ok(near > 1.5, `${why}: ${near.toFixed(2)} m from you on its way`); assert.ok(turns < 120, `${why}: ${turns} spots`); v.watch(120); there(v, `${why}, after you stop`);
  }
});
test('as long as the ground around you hasn\'t arrived it stays in the air, and it is there once you look away', () => {
  for (const away of [false, true]) {
    const v = visit(), { g, s, rider: r, flock } = v; off(v, SPOT, () => s.way.flies && g.spot && hypot(g.to[0] - g.x, g.to[1] - g.y) < 4); stand(v, g.to[0], g.to[1]); flock.floor = () => null; let near = 9;
    for (let t = 0; t < 20; t += DT) { v.look(g.x, g.y); v.step(); near = Math.min(near, gap(v)); assert.ok(s.way.flies, 'in the air'); } assert.ok(near > 2, `${near.toFixed(2)} m from you`);
    if (away) { for (let i = 0; i < 60 && s.way.on; i++) { r.x += 1.5; v.look(HX, HY, true); v.step(); } assert.ok(!s.way.on && v.home() < 1); } else { delete flock.floor; v.watch(); there(v, 'once the ground is there'); assert.ok(hypot(g.x - r.x, g.y - r.y) > 2); }
  }
});

// somebody has gone after it until it sat down on the water
const afloat = () => { const v = visit(), { g, s, rider: r } = v; off(v, SPOT, () => s.way.flies); stand(v, HX, HY); for (let t = 0; t < 60 && g.state !== 'swim'; t += DT) { const d = hypot(g.x - r.x, g.y - r.y), k = Math.min(d, 11 * DT) / (d || 1), x = r.x + (g.x - r.x) * k, y = r.y + (g.y - r.y) * k; if (sky.water(x, y) === null) stand(v, x, y); v.look(g.x, g.y); v.step(); } assert.equal(g.state, 'swim'); return v; };
test('on the water it makes way for a swimmer and for a boat like every other gull, and comes home', () => {
  // m/s, m beside it at which they pass, how deep their feet are, whether it goes
  for (const [who, speed, beside, deep, goes] of [['a swimmer', 1.2, 0, 1.4, true], ['a boat', 10, 4, 0, true], ['a boat far off', 10, 40, 0, false]]) {
    const v = afloat(), { g, s, rider: r } = v, a = Math.atan2(g.y - HY, g.x - HX) + Math.PI / 2, c = Math.cos(a), n = Math.sin(a), [x, y] = [g.x, g.y], at = (d) => { r.x = x + c * d - n * beside; r.y = y + n * d + c * beside; r.z = sky.sea - deep; }; g.wait = 99; at(-30); s.way.was = [r.x, r.y]; let near = 99, left = 0;
    for (let d = -30; d < 30; d += speed * DT) { at(d); v.look(g.x, g.y); v.step(); near = Math.min(near, gap(v)); if (!left && g.state !== 'swim') left = hypot(x - r.x, y - r.y); }
    assert.equal(left > 0, goes, who); if (!goes) continue; assert.ok(near > 2, `${who}: ${near.toFixed(1)} m from it`); v.watch(); there(v, `after ${who}`);
  }
});
test('it also gets away from somebody who goes after it into the water', () => {
  const v = visit(), { g, s, rider: r } = v; off(v, SPOT, () => s.way.flies); stand(v, HX, HY); let near = 99, wet = 0, swum = 0;
  for (let t = 0; t < 120 && (s.way.on || !t); t += DT) { const w = sky.water(r.x, r.y), d = hypot(g.x - r.x, g.y - r.y), k = Math.min(d, (w === null ? 11 : 1.5) * DT) / (d || 1); r.x += (g.x - r.x) * k; r.y += (g.y - r.y) * k; r.z = w === null ? T.surface(r.x, r.y, 6) : w - 1.4; if (w !== null) swum += DT; v.look(g.x, g.y); v.step(); near = Math.min(near, gap(v)); if (g.state === 'swim') wet += DT; }
  assert.ok(wet > 0 && swum > 0, 'both were in the water'); assert.ok(near > 1.5, `${near.toFixed(1)} m from it`); v.watch(120); there(v, 'after that');
});
