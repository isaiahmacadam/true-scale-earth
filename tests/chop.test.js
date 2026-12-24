// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A player, 2026-12-23: "In some areas, the waves might be a bit more sheltered [...] In other areas, there are more waves, so then it
// might be choppy with aircraft or boats." The run of the seaplane is smooth in a basin and bumpy in the wind, and never shakes.
import test from 'node:test'; import assert from 'node:assert/strict';
import { sea, swell } from '../src/world/swell.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { Rider } from '../src/play/rider.js'; import { float } from '../src/play/flight.js';

// k: how much of the waves reaches this water, rough: how windy it is
function run(k, rough, keys, s = 40, start) {
  Object.assign(sea, { t: 0, size: 1, toward: .1, shelter: null, rough }); const e = [-9e4, -9e4, 9e4, 9e4], r = new Rider({ man: { seaLevel: 0, extent: e }, wallsNear: () => [], near: () => [] }, { ground: () => -9, deck: () => null, surface: () => -9 }); r.spec = VEHICLES.seaplane;
  r.sky = { sea: 0, e, water: () => 0, top: () => 0, deck: () => null, run: () => 700, dock: () => false, inCity: () => true, hard: () => false, broad: () => 0, farGround: () => -9, wave: (x, y) => swell(x, y) * k, chop: () => rough * k }; float(r, 0, 0, 0); start?.(r);
  const z = [], slaps = []; for (let t = 0; t < s && !r.fl.up; t += 1 / 60) { sea.t = t; r.update(1 / 60, { go: 0, turn: 0, side: 0, sharp: 0, fast: false, pitch: 0, ...keys }); if (r.landed) { slaps.push(r.landed); r.landed = 0; } if (r.v > 15) z.push(r.z); }
  sea.rough = 1; return { r, z, slaps, swing: Math.max(...z) - Math.min(...z) };
}
test('the run over the water: smooth in a basin, bumpy in the wind', () => {
  const calm = run(.12, 1, { go: 1 }, 20), usual = run(1, 1, { go: 1 }, 20), windy = run(1, 2, { go: 1 }, 20); assert.equal(calm.slaps.length, 0); assert.ok(calm.swing < .12, `${calm.swing} m in a basin`);
  assert.ok(usual.swing > calm.swing * 1.5, `${usual.swing} m`); assert.ok(windy.swing > usual.swing * 1.5 && windy.swing < .9, `${windy.swing} m`); assert.ok(windy.slaps.length > usual.slaps.length, 'it slaps down between the crests'); assert.ok(Math.max(...windy.slaps) < 1, 'not as hard as a landing');
});
test('it still takes off in a strong wind, and not much later', () => { const at = (k, rough) => { const { r } = run(k, rough, { go: 1, pitch: 1 }); assert.ok(r.fl.up); return r.dist; }; const calm = at(.12, 1); for (const rough of [2.1, 2.6]) assert.ok(Math.abs(at(1, rough) - calm) < 60, `${rough}: ${at(1, rough)} m, ${calm} in a basin`); });
test('on the water nothing moves in a shake: every bump takes its time', () => { for (const rough of [2.1, 2.6]) { const { z } = run(1, rough, { go: 1 }, 24); let most = 0; for (let i = 12; i < z.length - 12; i++) most = Math.max(most, Math.abs(z[i] - (z[i - 4] + z[i + 4]) / 2)); assert.ok(most < .02, `${rough}: ${(most * 1000).toFixed(1)} mm within an eighth of a second`); } });
