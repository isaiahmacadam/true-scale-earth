// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull that you can be always goes back to its place at English Bay (play/homeward.js), whichever way you stop being it: seen, it flies there
// without a jump, and unseen it is there at once. With the real garage, the real rider and the real beach.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as THREE from 'three';
import { around } from './world.js'; import { Gulls } from '../src/life/gulls.js'; import { Garage } from '../src/play/garage.js'; import { capture, resume } from '../src/play/resume.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { middle } from '../src/world/gullview.js';

const el = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, children: [el0, el0, el0], append() {}, appendChild: (e) => e, querySelector: () => null }), el0 = { style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} } };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.innerWidth = 852; globalThis.innerHeight = 393; globalThis.addEventListener ||= () => {};
globalThis.document = { documentElement: el(), addEventListener() {}, head: el(), createElement: () => Object.assign(el(), { get firstElementChild() { return Object.assign(el(), { firstElementChild: el(), lastElementChild: el() }); } }) };
const say = console.error; console.error = (what, ...a) => what === 'antics' || say(what, ...a);      // what makes it somebody needs the whole screen, and is left out here
const { Seagull } = await import('../src/play/seagull.js'), place = JSON.parse(readFileSync(new URL('../cities/vancouver/gull.json', import.meta.url))), [HX, HY] = place.spots[0].at, { hypot, max } = Math, DT = 1 / 30;
const { T, city, sky, streets } = await around({ x: -1625, y: 125 }, [], 260); city.near = () => [...city.tiles.values()]; city.version = 1; const flat = () => ({ g: { visible: true }, pose() {} });

function visit() {
  const rider = new Rider(city, T); rider.sky = sky; rider.walk = true; rider.place(HX + 30, HY + 10); const garage = new Garage({ bike: flat() }, rider, 'bike'), flock = new Gulls({ terrain: T, city, sky, seed: 3 }), camera = new THREE.PerspectiveCamera(60, 2, .1, 3000);
  const game = { rider, garage, camera, city, skyline: sky, gulls: { flock }, sound: {}, scene: new THREE.Scene(), landmarks: { models: {} }, head: { outside: { update() {} }, reset() {} }, ui: { root: el(), cut() {}, hint() {} } }, s = new Seagull(game, place, { by: (a) => a, store: { get: (k, v) => v, set() {} } }), g = s.g;
  // your eyes: at what you look, or away from it
  const look = (x, y, away) => { const z = rider.z + 1.7, k = away ? -1 : 1; camera.position.set(rider.x, z, -rider.y); camera.lookAt(rider.x + (x - rider.x) * k, away ? z : g.z, -(rider.y + (y - rider.y) * k)); camera.updateMatrixWorld(); };
  const v = { rider, garage, s, g, flock, look, home: () => hypot(g.x - HX, g.y - HY), step() { flock.time += DT; g.act(g, DT); garage.tidy(DT); if (!s.on && hypot(g.x - rider.x, g.y - rider.y) > 90) s.home(); },
    be(x, y) { rider.place(g.x + 1, g.y); assert.equal(garage.use('gull'), 'gull'); assert.ok(s.on); if (x !== undefined) { rider.spec.put(rider, x, y, 0); v.step(); } },
    // how it gets back while you watch it: the longest way in one step, and how it moved
    watch(most = 60) { let jump = 0, t = 0; const how = new Set(); for (; t < most && (s.way.on || !t); t += DT) { const a = [g.x, g.y, middle(g)]; look(g.x, g.y); v.step(); jump = max(jump, hypot(g.x - a[0], g.y - a[1], middle(g) - a[2])); how.add(g.state); } return { t, jump, how: [...how] }; } };
  return v;
}
const there = (v, why) => { assert.ok(!v.s.way.on && !v.s.on, why); assert.ok(v.home() < place.reach + 5, `${why}: ${v.home().toFixed(0)} m from its place`); assert.ok(Math.abs(v.g.z - T.surface(v.g.x, v.g.y, v.g.z + 1)) < .1, `${why}: not on the sand`); };
const SPOT = [-1603.8, 141], NEAR = [-1616, 112];

test('it starts in its place', () => { const v = visit(); there(v, 'at the start'); assert.ok(v.home() < 1); });
test('left with the button in view, it takes off, flies home and lands there, without a jump', () => {
  for (const [x, y] of [SPOT, NEAR]) { const v = visit(); v.be(x, y); assert.equal(v.garage.use('walk'), 'walk'); assert.ok(v.s.way.on && hypot(v.g.x - x, v.g.y - y) < 1, 'it goes from where it was'); assert.ok(!v.s.near(v.rider), 'on its way it is nobody'); const w = v.watch(); there(v, `from ${x}, ${y}, after ${w.t.toFixed(0)} s`); assert.ok(w.t < 30, `${w.t.toFixed(0)} s`); assert.ok(w.jump < .5, `${w.jump.toFixed(2)} m in one step`); for (const h of ['walk', 'glide']) assert.ok(w.how.includes(h), w.how.join()); assert.ok(v.s.near(Object.assign(v.rider, { x: v.g.x + 1, y: v.g.y, z: v.g.z })), 'and you can be it again'); }
});
test('left with the button, it is there as soon as it is too far behind you to be noticed', () => { const v = visit(); v.be(...SPOT); v.garage.use('walk'); for (let i = 0; i < 35; i++) { v.rider.place(SPOT[0] + 1 + i * 1.5, SPOT[1]); v.look(...SPOT, true); v.step(); } there(v, 'behind you'); });
test('from its own stretch of sand it doesn\'t fly off, it stays with you', () => { const v = visit(); v.be(); v.garage.use('walk'); assert.ok(!v.s.way.on); assert.ok(v.home() < place.reach); });
test('stepping straight over to the bike leaves it like the button', () => { const v = visit(); v.be(...SPOT); assert.equal(v.garage.use('bike'), 'bike'); assert.ok(v.s.way.on); v.watch(); there(v, 'by bike'); });
test('a trip across the map, from the ground, the air or the water: there before you look', () => {
  for (const [x, y, z] of [[...SPOT], [HX + 30, HY - 20, 25], [HX - 60, HY - 20]]) for (const to of [[HX + 20, HY + 72], [900, -300]]) { const v = visit(); v.be(x, y); if (z) { v.rider.z = z; v.rider.fl.up = true; v.step(); } v.look(v.g.x, v.g.y); v.garage.quit(); assert.ok(!v.s.on); v.rider.walk = true; Object.assign(v.rider, { x: to[0], y: to[1], z: 5 }); v.look(HX, HY); v.step(); there(v, `trip from ${x}, ${y} to ${to}`); }
});
test('nothing of it is kept: after a reload it is in its place, also when you were it, and with a note of an older version', () => {
  const v = visit(); v.be(...SPOT); const flying = capture(v.rider, v.garage); v.garage.use('walk'); const note = capture(v.rider, v.garage); assert.deepEqual(note.left, {}); assert.deepEqual(flying.left, {});
  for (const s of [note, flying, { ...note, left: { gull: { x: SPOT[0], y: SPOT[1], a: 0, z: 3.7 } } }]) { delete VEHICLES.gull; const r = new Rider(city, T), g = new Garage({ bike: flat() }, r, 'bike'); r.sky = sky; assert.ok(resume(r, g, streets, s)); assert.ok(!r.stalls.gull?.left); there(visit(), 'after a reload'); }
});
test('it lands beside you when you stand in its place, and nobody waits longer than a moment', () => { const v = visit(); v.be(...SPOT); v.garage.use('walk'); for (let i = 0; i < 40; i++) { v.look(v.g.x, v.g.y); v.step(); } v.rider.place(HX, HY); v.s.way.was = [HX, HY]; const w = v.watch(); there(v, 'with you in its place'); assert.ok(hypot(v.g.x - HX, v.g.y - HY) > 2, 'not into you'); assert.ok(w.t < 30); });
