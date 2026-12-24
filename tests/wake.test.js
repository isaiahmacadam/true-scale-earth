// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What hulls and rotors do to the water looks the same however many pictures a second are drawn, and in films, which take many small steps.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Scene } from 'three';
import { Ripples } from '../src/world/ripples.js';

const ink = new Proxy({}, { get: (o, k) => o[k] ?? (() => ink), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => ink }) };
const { Motorboat } = await import('../src/play/motorboat.js'), { Helicopter } = await import('../src/play/helicopter.js'), { Wake } = await import('../src/world/wake.js'), { abs, max } = Math;
const POWER = { rise: 1, helm: 0, gas: 1, sway: 0, slam: 0, load: 0, wet: 0, vx: 0, vy: 0, power: 1 };
// the highest wave or the deepest trough, how lively the water is altogether, and how much foam lies on it after a few seconds
function after(rate, v, make, s = 4) {
  let seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;      // the drops under a rotor fall by chance: the same ones every time
  const w = new Ripples({ water: () => 0 }), p = { x: -v * s / 2, y: 0, z: 0, a: 0, v, lean: 0, pitch: 0, fl: { ...POWER } }, move = make(w); w.follow(0, 0); let most = 0, busy = 0, n = 0;
  for (let i = 0; i < s * rate; i++) { p.x += v / rate; move(p, 1 / rate); w.update(1 / rate); if (i > s * rate / 2 && i % (rate / 30) === 0) { n++; for (const h of w.h) { most = max(most, abs(h)); busy += h * h; } } } let foam = 0; for (const f of w.foam) foam += f; return { most, busy: Math.sqrt(busy / n), foam };
}
const boat = (w) => { const m = new Motorboat(new Scene()); m.wake.ripples = w; return (p, dt) => m.wake.update(p, dt); };
const plane = (w) => { const k = new Wake(new Scene(), [[-.3, 1.42, 3.4], [-.3, -1.42, 3.4]]); k.ripples = w; return (p, dt) => k.update(p, dt); };
const rotor = (w) => { const h = new Helicopter(new Scene()); h.wake.ripples = w; return (p, dt) => h.wash({ ...p, z: 3 }, dt); };

for (const [name, make, v] of [['the motorboat at walking speed', boat, 3], ['the motorboat at 45 km/h', boat, 12.5], ['the motorboat at 100 km/h', boat, 27.8], ['the seaplane at 60 km/h', plane, 16], ['the helicopter above the water', rotor, 0]]) test(`${name} makes the same waves at 30, 60, 120 and 720 steps a second`, () => {
  const same = after(60, v, make); for (const rate of [30, 120, 720]) { const o = after(rate, v, make); for (const [k, off] of [['most', make === rotor ? .5 : .15], ['busy', make === rotor ? .4 : .15], ['foam', .1]]) assert.ok(same[k] > 0 && abs(o[k] / same[k] - 1) < off, `${k} at ${rate}: ${o[k]}, at 60: ${same[k]}`); }
});
