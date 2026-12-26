// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The boat you can board, with nobody in it: one simple shape from 120 m on, which a phone draws in one go instead of fifteen. But never while it can be seen, through a long lens or with somebody at the helm.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { PerspectiveCamera, Scene } from 'three';
import { lens } from '../src/play/float.js';

// what is painted on a canvas doesn't matter here
const ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) };
const { Motorboat } = await import('../src/play/motorboat.js'), boat = new Motorboat(new Scene()), c = new PerspectiveCamera(); boat.moor({ x: 0, y: 0, a: 0, dry: true }, 0);
const see = (metres, fov, full, what = '') => { c.position.set(metres, 0, 0); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); for (let i = 0; i < 5; i++) boat.look(c); assert.ok(boat.near.visible === full && boat.far.visible === !full, `${metres} m, ${fov} degrees ${what}`); };

test('it is simple from 120 m on, on foot, on a phone and from behind something that flies, and in full before you are close', () => {
  for (const fov of [64, 57.6, 50]) for (const [metres, full] of [[60, true], [119.9, true], [120, false], [137, false], [119.9, true]]) see(metres, fov, full);
});
test('through the longest lens of the photo mode it stays in full, until it is as small as from 120 m on foot', () => {
  const long = lens.fov(135); for (const [metres, full] of [[121, true], [138, true], [843, true], [844, false]]) see(metres, long, full); see(138, 64, false, 'after zooming out');
});
test('the lens counts below 48 degrees', () => { for (const [fov, metres, full] of [[48.1, 119.9, true], [48.1, 120, false], [47.9, 120, true], [47.9, 168, true], [47.9, 170, false]]) see(metres, fov, full); });
test('with somebody at the helm it is never simple', () => { boat.crew.visible = true; boat.detail(true, true); see(500, 64, true); boat.crew.visible = false; see(500, 64, false); });
test('it is looked at once a picture, also while everything stands still for a photo', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); assert.match(read('main.js'), /function around\(\) \{ grass\(\); nearby\(\); \}/); assert.match(read('main.js'), /function nearby\(\) \{.*motorboat\?\.look\(camera\)/);
  assert.match(read('main.js'), /updateMatrixWorld\(\); grass\(\); if \(after\.running\(\) && level_ === quality && !\(photo && !photo\.flies && quality === 'ultra'\) && stood\.distanceTo\(camera\.position\) < 8\) look_ = true; else nearby\(\);/, 'at once after a jump or another graphics setting, and in a photo on Ultra'); assert.match(read('main.js'), /if \(look_\) nearby\(\);/, 'or as soon as the picture is on its way'); assert.match(read('play/still.js'), /^ {4}g\.around\(\);/m);
});
