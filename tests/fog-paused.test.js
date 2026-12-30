// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Fog that somebody picks or takes away during a pause shows at once, as rain and clouds do.
import test from 'node:test'; import assert from 'node:assert/strict'; globalThis.matchMedia ||= () => ({ matches: false }); const { Still } = await import('../src/play/still.js'), none = () => {};

test('a paused view shows fog arriving and clearing, without a change of time or cloud', () => {
  const state = { hour: 12, day: 196, weather: 'clear' }, sky = { ...state, cloud: .3, rain: 0, fog: 0, update: none };
  const still = Object.assign(new Still({ state, sky, rider: { walk: true }, garage: {}, dated: none, shade: { update: none }, lamps: { update: none }, rain: { v: {}, update: none } }), { dots: () => 1, near: none });
  for (const weather of ['fog', 'clear']) { state.weather = weather; still.light(1 / 30); assert.ok(sky.fog > 0 && sky.fog < 1, 'softly'); for (let i = 0; i < 120; i++) still.light(1 / 30); assert.equal(sky.fog, +(weather === 'fog')); assert.equal(sky.hour, 12); assert.ok(!still.busy); }
});
