// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplane and the helicopter with nobody on board: simple from 240 m on, in full before you are close, also when only the camera of a photo moves. Never simple while somebody flies them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { PerspectiveCamera, Scene } from 'three';
import { lens } from '../src/play/float.js';

// what is painted on a canvas doesn't matter here
const ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) };
const { Seaplane } = await import('../src/play/seaplane.js'), { Helicopter } = await import('../src/play/helicopter.js'), c = new PerspectiveCamera();
for (const [name, Kind] of [['seaplane', Seaplane], ['helicopter', Helicopter]]) {
  const craft = new Kind(new Scene()), see = (metres, fov, full, what = '') => { c.position.set(metres, 0, 0); c.fov = fov; c.updateProjectionMatrix(); for (let i = 0; i < 8; i++) craft.look(c); assert.ok(craft.near.visible === full && craft.far.visible === !full, `${metres} m, ${fov} degrees ${what}`); };
  craft.moor({ x: 0, y: 0, a: 0 }, 0);
  test(`the ${name} gets its details while everything stands still and only the camera comes closer`, () => { for (const [metres, full] of [[500, false], [240, false], [239, true], [20, true], [241, false]]) see(metres, 64, full); });
  test(`through the longest lens the ${name} stays in full until it is as small as from 240 m on foot`, () => { const long = lens.fov(135); for (const [metres, full] of [[241, true], [1680, true], [1700, false]]) see(metres, long, full); });
  test(`with somebody on board the ${name} is never simple`, () => { craft.aboard = true; see(900, 64, true); craft.wake.update = () => {}; craft.rest(1 / 60); assert.equal(craft.aboard, false); see(900, 64, false, 'after getting out'); });
}
test('while its rotor still turns the helicopter is in full', () => { const h = new Helicopter(new Scene()); h.moor({ x: 0, y: 0, a: 0 }, 0); h.spin = 5; c.position.set(900, 0, 0); for (let i = 0; i < 8; i++) h.look(c); assert.ok(h.near.visible); });
test('both are looked at once a picture, also for a photo', () => { const s = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); for (const k of ['seaplane', 'helicopter']) assert.match(s, new RegExp(`function nearby\\(\\) \\{.*${k}\\?\\.look\\(camera\\)`)); });
