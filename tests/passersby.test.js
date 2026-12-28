// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// People take part only once they can be drawn: their shapes come in small steps while somebody rides, and nobody bumps into a person without a body.
import test from 'node:test'; import assert from 'node:assert/strict'; import { PerspectiveCamera, Scene } from 'three';
Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, innerWidth: 1280, innerHeight: 800 }); const { Figures } = await import('../src/world/figures.js'), { Passersby } = await import('../src/world/passersby.js');

test('nobody walks, meets you or is in your way before the figures are there', async () => {
  const figures = new Figures(new Scene()); let moved = 0, drawn = 0, slowed = 0; const people = { list: [], dogs: [], scenes: { things: [] }, terrain: { ground: () => 0 }, set() {}, update(dt, me) { moved++; me.push = { x: 1, y: 0, keep: .5 }; } }, rider = { x: 0, y: 0, z: 0, a: 0, v: 7, spec: { wide: .3 } };
  const p = Object.assign(Object.create(Passersby.prototype), { people, figures, me: {}, lawns: [], dogs: { draw() {} }, play: { draw() {} }, speak() {}, yield() { slowed++; } }), draw = figures.draw; figures.draw = (...a) => { assert.ok(figures.cast); drawn++; draw.apply(figures, a); };
  const turn = () => p.update(1 / 60, rider, new PerspectiveCamera(), 900, { hour: 12, level: 'heavy' }); let ready = false, n = 0; figures.ready.then(() => { ready = true; });
  while (!ready) { const there = !!figures.cast, was = [moved, slowed]; turn(); n++; if (!there) assert.deepEqual([moved, slowed], was, 'somebody without a body took part'); await new Promise((r) => setTimeout(r, 2)); }
  assert.ok(n > 1, 'the figures need a while'); const was = moved; turn(); assert.equal(moved, was + 1); assert.ok(slowed > 0 && drawn === moved);
});
