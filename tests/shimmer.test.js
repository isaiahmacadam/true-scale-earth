// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nothing on a vehicle, a boat or a plane may flicker: no two surfaces of different colours in the same place, moving parts at
// rest and on their way included.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { twins } from '../tools/twins.mjs'; import { BOATS } from '../src/world/boats.js'; import { floatplane } from '../src/world/craft.js'; import { carModels, CAR_KINDS } from '../src/world/cars.js';

const any = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any()), apply: () => any(), set: () => true }); globalThis.document ??= { createElement: () => ({ getContext: any, width: 0, height: 0 }) };
const { Seaplane } = await import('../src/play/seaplane.js'), { Bike } = await import('../src/play/bike.js'), { Scooter } = await import('../src/play/scooter.js'), { Helicopter } = await import('../src/play/helicopter.js'), { helicopter } = await import('../src/world/helicopter.js');
const LEAST = .0008;                                    // m²: about a thumbnail
const list = (o) => { const pos = [], kind = [], v = new THREE.Vector3(); o.updateMatrixWorld(true); o.traverse((m) => {
  for (let p = m; p; p = p.parent) if (!p.visible) return; const a = m.geometry?.attributes; if (!m.isMesh || !a.color) return; const x = m.geometry.index?.array || Array.from({ length: a.position.count }, (_, i) => i);
  for (let i = 0; i < x.length; i += 3) { for (let j = 0; j < 3; j++) { v.fromBufferAttribute(a.position, x[i + j]).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); } kind.push([a.color.getX(x[i]), a.color.getY(x[i]), a.color.getZ(x[i])].map((c) => c.toFixed(2)).join()); }
}); return twins(Float64Array.from(pos), kind, { least: LEAST }).map(([s, x, y, z]) => `${(s * 1e4).toFixed(0)} cm² at ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`); };
const still = (g) => (g.isObject3D ? g : new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
const none = (name, o) => { const l = list(o); assert.equal(l.length, 0, `${name}: ${l.length} places, ${l.slice(0, 8).join('; ')}`); };

test('the seaplane', () => { for (const inside of [false, true]) for (const flap of [0, .3]) { const s = new Seaplane(new THREE.Scene()); s.detail(true, true); s.view(inside); for (const o of [...s.flaps, ...s.ailerons, s.elevator]) o.rotation.z = flap; s.rudder.rotation.y = flap; none(`inside ${inside}, flaps ${flap}`, s.g); } });
test('the helicopter', () => { for (const inside of [false, true]) { const s = new Helicopter(new THREE.Scene()); s.detail(true, true); s.view(inside); none(`inside ${inside}`, s.g); } none('from afar', still(helicopter())); });
test('the motorboat', async () => { const { Motorboat } = await import('../src/play/motorboat.js'), { plain } = await import('../src/world/motorboat.js'); for (const seat of [false, true]) { const s = new Motorboat(new THREE.Scene()); s.detail(true, true); s.view(seat); await s.man(); s.crew.visible = true; for (const l of s.limbs) l.top.visible = l.low.visible = l.hand.visible = false; none(`at the helm ${seat}`, s.g); } none('from afar', still(plain())); });
test('the bike and the scooter', () => { for (const C of [Bike, Scooter]) none(C.name, new C(new THREE.Scene()).g); });
test('boats and moored planes', () => { for (const [make] of BOATS) none(make.name, still(make())); none('floatplane', still(floatplane())); });
test('cars, vans and buses', () => { carModels().forEach((l, i) => l.forEach((g, k) => none(`${CAR_KINDS[i]} ${k}`, still(g)))); });
