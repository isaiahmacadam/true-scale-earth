// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplane and the helicopter with nobody on board: simple from 240 m on, in full before you are close, also when only the camera of a photo moves. Never simple while somebody flies them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { PerspectiveCamera, Scene, Vector3 } from 'three';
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
// Whoever plays is the one who flies: nobody else sits in an aircraft, close by or far away, from outside or from the seat
test('nobody sits in an aircraft, and from outside one sees what it is flown with', async () => {
  const { VEHICLES } = await import('../src/play/vehicles.js'), v = new Vector3();
  const inside = (o, [lo, hi]) => { let n = 0; o.updateMatrixWorld(true); o.traverse((m) => { for (let p = m; p; p = p.parent) if (!p.visible) return; const a = m.geometry?.attributes.position; if (!m.isMesh || !a) return; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (v.x > lo[0] && v.x < hi[0] && v.y > lo[1] && v.y < hi[1] && v.z > lo[2] && v.z < hi[2]) n++; } }); return n; };
  for (const [C, kind] of [[Seaplane, 'seaplane'], [Helicopter, 'helicopter']]) for (const seat of [false, true]) {
    const c = new C(new Scene()), [x, y, z] = VEHICLES[kind].seat; c.detail(true, true); c.view(seat); for (const s of [1, -1]) assert.equal(inside(c.near, [[x - .12, y - .55, s * z - .14], [x + .14, y + .25, s * z + .14]]), 0, `${kind}, ${seat ? 'from the seat' : 'from outside'}: somebody on the ${s * z > 0 ? 'right' : 'left'}`);
    for (const o of kind === 'seaplane' ? [c.yoke] : [c.stick, c.lever]) for (let p = o; p; p = p.parent) assert.ok(p.visible, `${kind}: its controls`);
  }
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); for (const f of ['world/floatplane.js', 'world/helicopter.js', 'play/seaplane.js', 'play/helicopter.js', 'life/air.js']) assert.doesNotMatch(src(f), /skin = \{ c:|hair = |crew\(|pilots\(/, f);
});
