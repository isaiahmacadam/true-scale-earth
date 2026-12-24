// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nothing shakes: not the eyes, not the vehicle, at no speed and on no ground (a player, 2026-12-23: "the shake at slow speed feels
// unnatural, same on rough surfaces"). Rides and flies for a while and measures every movement faster than 3.5 times a second.
import { readFileSync, readdirSync } from 'node:fs'; import test from 'node:test'; import assert from 'node:assert/strict'; import { PerspectiveCamera } from 'three';
import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { settle } from '../src/play/hover.js'; import { SHORE, plane, fly } from './bay.js';
globalThis.matchMedia = () => ({ matches: false }); const { Head } = await import('../src/play/camera.js'), { Chase } = await import('../src/play/chase.js');

// the strongest movement between 3.5 and 20 times a second in a row of values, 60 a second
function quick(l) {
  const n = l.length, a = l[0], b = (l.at(-1) - a) / (n - 1), w = l.map((v, i) => (v - a - b * i) * (1 - Math.cos(2 * Math.PI * i / (n - 1)))); let most = 0;
  for (let f = 3.5; f < 20; f += .25) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const p = 2 * Math.PI * f * i / 60; c += w[i] * Math.cos(p); s += w[i] * Math.sin(p); } most = Math.max(most, Math.hypot(c, s) * 2 / n); } return most;
}
const parts = (l) => { let most = 0; for (let i = 0; i + 180 <= l.length; i += 90) most = Math.max(most, quick(l.slice(i, i + 180))); return most; };
const swing = (l) => Math.max(...l) - Math.min(...l), MM = .001, wrap = (l) => l.reduce((o, v) => { const d = o.length ? v - o.at(-1) : 0; o.push(o.length ? o.at(-1) + Math.atan2(Math.sin(d), Math.cos(d)) : v); return o; }, []);
// one ride: what the eyes and the vehicle did, frame by frame
function watch(r, s, keys, { steady = false, seat = false, from = 0 } = {}) {
  const C = new PerspectiveCamera(64), head = new Head(C), out = { eye: [], look: [], z: [], lean: [], pitch: [] }; if (steady) head.motion = 'off'; if (r.sky) { head.outside = new Chase(r.sky); head.outside.first = seat; } head.reset(r.a);
  for (let t = 0; t < s; t += 1 / 60) { r.update(1 / 60, { go: 0, turn: 0, sharp: 0, fast: false, hop: false, pitch: 0, ...(typeof keys === 'function' ? keys(t) : keys) }); if (r.lost) break; head.update(1 / 60, r, { base: 64 }); if (t < from) continue; out.eye.push(C.position.y); C.rotation.setFromQuaternion(C.quaternion, 'YXZ'); out.look.push(C.rotation.x); out.z.push(r.z + (r.sway?.up || 0)); out.lean.push(r.lean); out.pitch.push(r.pitch + (r.sway?.nod || 0)); }
  return out;
}
const calm = (o, name, eye = 1.5, body = 4) => { if (process.env.TABLE) console.log(name.padEnd(44), 'eye mm', (parts(o.eye) * 1e3).toFixed(2), 'look mrad', (parts(o.look) * 1e3).toFixed(2), '| body mm', (parts(o.z) * 1e3).toFixed(2), 'lean', (parts(o.lean) * 1e3).toFixed(2), 'pitch', (parts(o.pitch) * 1e3).toFixed(2)); assert.ok(parts(o.eye) < eye * MM, `${name}: the eyes shake by ${(parts(o.eye) * 1e3).toFixed(2)} mm`); for (const k of ['look', 'lean', 'pitch']) assert.ok(parts(o[k]) < 2 * MM, `${name}: ${k} shakes by ${(parts(o[k]) * 57.3).toFixed(2)} degrees`); assert.ok(parts(o.z) < body * MM, `${name}: it shakes by ${(parts(o.z) * 1e3).toFixed(1)} mm`); };

const street = (kind, rough) => { const r = new Rider({ near: () => [], wallsNear: () => [], rough: () => rough, man: { extent: [-1e5, -1e5, 1e5, 1e5] } }, { ground: () => 0, surface: () => 0 }); r.spec = VEHICLES[kind]; r.place(0, 0, [10, 3]); return r; };
for (const kind of ['bike', 'scooter']) for (const rough of [false, true]) test(`${kind}, ${rough ? 'brick and stone' : 'asphalt'}: no shaking at any speed, and none at all when it stands`, () => {
  for (const top of [8, 30, 45, 60, 100]) { const r = street(kind, rough); r.limit = Math.max(30, top); const o = watch(r, 26, () => ({ go: top > 8 || r.v < 2.2 ? 1 : .05 }), { from: 14 }); calm(o, `${kind} ${rough ? 'stone' : 'asphalt'} ${top}`); if (rough && top === 30) assert.ok(swing(o.z) > 6 * MM, `stone can be felt: ${swing(o.z) * 1e3} mm`); if (!rough) assert.ok(swing(o.z) < 1 * MM); }
  const r = street(kind, rough); r.limit = 30; watch(r, 6, { go: 1 }); watch(r, 6, { go: -.6 }, {}); r.v = 0; const o = watch(r, 9, {}, { from: 4 }); for (const k in o) assert.ok(swing(o[k]) < 1e-5, `${k} moves by ${swing(o[k])} while it stands`);
});
test('with a steady camera the eyes stay out of it altogether', () => { const a = street('bike', true); a.limit = 45; const o = watch(a, 20, { go: 1 }, { from: 14, steady: true }); assert.ok(swing(o.eye) < 1e-6 && swing(o.look) < .002, `${swing(o.eye)} ${swing(o.look)}`); });

for (const seat of [false, true]) test(`the plane too slow to fly, seen from ${seat ? 'the seat' : 'behind'}: heavy and sinking, never shaking`, () => {
  const r = plane(-1500, 800, 0, 700); let felt = 0; const o = watch(r, 40, (t) => ({ go: t < 12 ? -1 : 0 }), { seat }); calm(o, `stall ${seat ? 'seat' : 'behind'}`); assert.ok(r.fl.shake >= 0); const s = plane(-1500, 800, 0, 700); let drop = 0, nose = 0; fly(s, 40, (t) => ({ go: t < 12 ? -1 : 0 }), () => { felt = Math.max(felt, s.fl.shake); drop = Math.max(drop, Math.abs(s.lean)); nose = Math.min(nose, s.pitch); }); if (process.env.TABLE) console.log('stall: felt', felt.toFixed(2), 'wing', (drop * 57.3).toFixed(0), 'nose', (nose * 57.3).toFixed(0)); assert.ok(felt > .9 && drop > .1 && drop < .6 && nose < -.08, `felt ${felt}, wing ${drop}, nose ${nose}`);
});
for (const [name, soft] of [['grass', true], ['pavement', false]]) test(`the plane sliding over ${name}: soft springs, and still when it stands`, () => {
  const land = (v) => { const r = plane(-1500, SHORE - 300, 0); r.city.soft = () => soft; r.z = 5.63; r.v = v; r.fl.ground = true; r.fl.wet = null; return r; };
  for (const seat of [false, true]) for (const v of [4, 12, 24]) { const r = land(v), o = watch(r, 8, { go: 1 }, { seat, from: 1 }); assert.ok(r.fl.ground && !r.fl.body, 'it slides'); calm(o, `${name} ${v} m/s ${seat ? 'seat' : 'behind'}`, 2, 6); }
  const r = land(6); watch(r, 20, {}); const o = watch(r, 6, {}, { from: 1 }); assert.ok(Math.abs(r.v) < .05, `${r.v}`); for (const k in o) assert.ok(swing(o[k]) < 2e-3, `${k} moves by ${swing(o[k])} while it stands`);
});
test('the plane in level flight and on the water at every speed', () => { for (const [name, make, keys] of [['cruise', () => plane(-1900, 800, 0, 200), {}], ['full speed', () => plane(-1900, 800, 0, 200), { go: 1, turn: .4 }], ['boost', () => plane(-1900, 800, 0, 200), { fast: true, turn: .4 }], ['taxi', () => plane(-1900, 800), (t) => ({ go: t < 2 ? 1 : 0 })], ['skimming', () => plane(-1900, 800), { go: 1, pitch: -1 }]]) for (const seat of [false, true]) calm(watch(make(), 16, keys, { seat, from: 4 }), `${name} ${seat ? 'seat' : 'behind'}`, 4, 9); });
test('the helicopter hovering, turning, sinking fast, landing and standing', () => {
  const up = () => { const r = plane(-900, 800, 0); r.spec = VEHICLES.helicopter; settle(r, -900, -800, 0, 5); return r; };
  for (const seat of [false, true]) for (const [name, keys] of [['take-off', { go: 1 }], ['ahead', (t) => ({ go: t < 6 ? 1 : 0, pitch: 1 })], ['round and down', (t) => ({ go: t < 12 ? 1 : -1, pitch: 1, turn: 1, fast: t > 7 })], ['hover', (t) => ({ go: t < 5 ? 1 : 0 })]]) calm(watch(up(), 16, (t) => ({ side: 0, ...(typeof keys === 'function' ? keys(t) : keys) }), { seat, from: 4 }), `helicopter ${name} ${seat ? 'seat' : 'behind'}`, 4, 9);
  const o = watch(up(), 5, { side: 0 }); for (const k in o) assert.ok(swing(o[k]) < 1e-4, `${k} moves by ${swing(o[k])} while it stands`);
});
test('no line of the vehicles, the eyes or the engine swings by the clock faster than twice a second', () => { const dir = new URL('../src/play/', import.meta.url), fast = []; for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/Math\.(?:sin|cos)\((?:this\.)?(?:t|clock|time)\s*\*\s*([\d.]+)/g)) if (+m[1] > 12.6) fast.push(`${f}: ${m[0]}`); assert.deepEqual(fast, []); });
