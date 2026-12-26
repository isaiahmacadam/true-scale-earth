// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small map while the drone flies: it is there, and it shows where the drone is, not the player who stayed behind.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1280, innerHeight: 800 }); const { Drone } = await import('../src/play/drone.js'), { Photo } = await import('../src/play/photo.js');
const camera = () => ({ position: { set() {} }, rotation: { set() {} }, fov: 60, updateMatrixWorld() {} }), place = (kind, f, seen = []) => { const miniCv = {}; kind.prototype.place.call(Object.assign(Object.create(kind.prototype), { f: { z: 60, tip: 0, lean: 0, bank: 0, fov: 60, ...f }, g: { camera: camera(), rider: { x: -500, y: -500, a: 2 }, map: { mini: (cv, ...at) => seen.push([cv === miniCv, ...at]) }, ui: { miniCv } } })); return seen; };

test('the map of the street shows where the drone is and where it looks', () => {
  assert.deepEqual(place(Drone, { x: 10, y: 20, a: 1.2 }), [[true, 10, 20, 1.2]]); assert.deepEqual(place(Photo, { x: 10, y: 20, a: 1.2 }), [], 'the photo mode has none');
  assert.match(Drone.prototype.step.toString(), /this\.place\(\)/, 'in every picture');
});
test('the photo mode hides everything, and the drone brings the map back, only to look at', () => {
  const css = (f) => readFileSync(new URL(`../src/play/${f}`, import.meta.url), 'utf8'), drone = css('drone.css'); assert.match(css('photo.css'), /#ui\.photo > :not\([^)]*\) \{ opacity: 0 !important; \}/);
  assert.match(drone, /#ui\.photo\.photo:has\(\.drone\) > \.mini \{ opacity: 1 !important; \}/); assert.match(drone, /\.mini button \{ visibility: hidden; \}/); assert.match(drone, /\.mini canvas \{ visibility: visible; \}/);
});
