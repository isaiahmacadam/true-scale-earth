// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small map while the drone flies: it is there, and it shows where the drone is, not the player who stayed behind.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
import { advanceClock, clock } from '../src/life/calendar.js';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1280, innerHeight: 800 }); const { Drone } = await import('../src/play/drone.js'), { Photo } = await import('../src/play/photo.js');
const camera = () => ({ position: { set() {} }, rotation: { set() {} }, fov: 60, updateMatrixWorld() {} }), place = (kind, f, seen = []) => { const miniCv = {}; kind.prototype.place.call(Object.assign(Object.create(kind.prototype), { f: { z: 60, tip: 0, lean: 0, bank: 0, fov: 60, ...f }, g: { camera: camera(), rider: { x: -500, y: -500, a: 2 }, map: { mini: (cv, ...at) => seen.push([cv === miniCv, ...at]) }, ui: { miniCv } } })); return seen; };

test('the map of the street shows where the drone is and where it looks', () => {
  assert.deepEqual(place(Drone, { x: 10, y: 20, a: 1.2 }), [[true, 10, 20, 1.2]]); assert.deepEqual(place(Photo, { x: 10, y: 20, a: 1.2 }), [], 'the photo mode has none');
  assert.match(Drone.prototype.step.toString(), /this\.place\(\)/, 'in every picture');
});
test('Time and weather follows a flying drone through midnight', () => {
  const state = { day: 196, hour: 23.95, cycle: true, fastTime: true }, shown = [];
  const ui = { open: 'sky', tick: () => shown.push([state.day, clock(state.hour)]) };
  const d = Object.assign(Object.create(Drone.prototype), { g: { state, ui, hood: () => '' }, told: 0, f: { v: [0, 0, 0], high: () => 30 },
    signs: { v: {}, h: {}, at: {} }, cell: { style: { setProperty() {} }, classList: { toggle() {} } } });
  for (let i = 0; i < 600; i++) { advanceClock(state, 1 / 60, 2026); d.read(1 / 60); }
  assert.deepEqual(shown.at(-1), [197, clock(7 / 60)]);
  const n = shown.length; state.cycle = false; d.read(.3); assert.equal(shown.length, n);
});
test('the photo mode hides everything, and the drone brings the map back, only to look at', () => {
  const css = (f) => readFileSync(new URL(`../src/play/${f}`, import.meta.url), 'utf8'), drone = css('drone.css'); assert.match(css('photo.css'), /#ui\.photo > :not\([^)]*\) \{ opacity: 0 !important; \}/);
  assert.match(drone, /#ui\.photo\.photo:has\(\.drone\) > :is\([^)]*\.mini\b[^)]*\):not\(\.off\) \{ opacity: 1 !important; \}/); assert.match(drone, /\.mini button \{ visibility: hidden; \}/); assert.match(drone, /\.mini canvas \{ visibility: visible; \}/);
});
test('in a low window the list of keys ends above the map', () => {
  const css = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), drone = css('play/drone.css'), num = (re, t = drone) => +t.match(re)[1], up = num(/--up: (\d+)px/), big = num(/--disc, (\d+)px/), small = num(/--disc: (\d+)px/), room = num(/var\(--disc, \d+px\) - (\d+)px\)/), HALF = 90;      // half of six rows, as a browser draws them
  assert.equal(big, num(/\.mini canvas \{ display: block; width: (\d+)px/, css('ui/style.css'))); assert.equal(small, num(/\.mini canvas \{ width: (\d+)px/, css('ui/style.css')), 'the map as large as on the street'); assert.match(drone, /\.card \{ top: min\(var\(--mid, 50%\), calc\(var\(--h\)/);
  for (const [w, h] of [[900, 600], [1280, 500], [700, 480], [1280, 800], [721, 481], [920, 665]]) { const low = w <= 720 || h <= 480, map = h - 20 - (w <= 920 ? up : 0) - (low ? small : big), end = Math.min(h * (low ? .34 : .5), map - room) + HALF; assert.ok(end <= map - 8, `${w} x ${h}: the list ends at ${end}, the map begins at ${map}`); assert.ok(end - 2 * HALF > 0, `${w} x ${h}: it fits`); }
});
