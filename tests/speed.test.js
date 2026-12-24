// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Nothing but the propeller, the weight and the air says how fast the seaplane flies (a player, 2026-12-24: "the top speed gets
// limited even if you're in a dive"). And at any speed it meets what stands in its way.
import test from 'node:test'; import assert from 'node:assert/strict'; import { plane, fly, mode, SPEC, SHORE } from './bay.js';
const at = (z, v, gas = .5) => { const r = plane(0, 800, 0, z); r.sky.e = [-1e6, -1e6, 1e6, 1e6]; r.v = v; r.fl.gas = gas; return r; }, kmh = (r) => r.v * 3.6;

test('a dive goes on gaining, less and less, past anything the engine can do', () => {
  const r = at(6000, 46), v = [r.v]; fly(r, 40, { pitch: -1, hop: true, go: 1 }, (t) => { if (t >= v.length * 5) v.push(r.v); }); const more = v.slice(1).map((q, i) => q - v[i]); for (let i = 1; i < more.length; i++) assert.ok(more[i] > 0 && more[i] < more[i - 1], more.map((q) => q.toFixed(1)).join(' ')); assert.ok(kmh(r) > 580, `${kmh(r)}`);
  const s = at(860, 46); fly(s, 14, { pitch: -1 }); assert.ok(kmh(s) > 300, `an ordinary dive from a cruise, ${kmh(s)} km/h`);
});
test('level again it keeps the speed for a while, and only the air takes it back to where the throttle is', () => {
  const r = at(400, 130), l = []; fly(r, 60, {}, (t) => { if (t >= l.length * 10) l.push(kmh(r)); }); assert.ok(l[1] > 290 && l[2] > 220 && l[5] < 210 && l[5] > 164, l.map(Math.round).join(' ')); for (let i = 1; i < l.length; i++) assert.ok(l[i] < l[i - 1]);
  const w = at(400, 46); fly(w, 90, { go: 1 }); assert.ok(Math.abs(kmh(w) - 260) < 3, `W ends at ${kmh(w)}`); const b = at(400, 46); fly(b, 90, { fast: true }); assert.ok(Math.abs(kmh(b) - SPEC.boost * 3.6) < 6, `Shift ends at ${kmh(b)}`);
});
test('a steep dive at 550 km/h can be flown out of within 350 m', () => { const r = at(3000, 153); fly(r, 1, { pitch: -1, hop: true }); r.v = 153; r.fl.vz = -153 * Math.sin(1.2); r.fl.ask = -1.2; const z = r.z; let low = z; fly(r, 9, { pitch: 1, hop: true }, () => { low = Math.min(low, r.z); }); assert.ok(z - low < 350, `${z - low} m`); });
test('at 550 and 720 km/h it goes through nothing: a tower, a bridge from above, the water, the ground', () => {
  for (const v of [153, 200]) for (const pace of [1 / 60, 1 / 20]) for (const [name, x, y, a, z, vz] of [['tower', -170, -880, 0, 70, 0], ['bridge', 712, 300, 0, 160, -.94], ['bridge, slanting', 560, 300, 0, 130, -.5], ['water', -900, 900, 0, 160, -.94], ['ground', -1400, SHORE - 500, 0, 160, -.94]]) {
    const r = plane(x, y, a, z); r.v = v; Object.assign(r.fl, { vz: v * vz, ask: Math.asin(vz), steep: 1, bold: 1, hold: null }); r.pitch = Math.asin(vz); let met = false; for (let t = 0; t < 3 && !met; t += pace) { r.update(pace, { go: 0, turn: 0, sharp: 0, fast: false, pitch: vz ? -1 : 0, hop: !!vz }); met = !!r.fl.body || !r.fl.up; if (!met) assert.ok(!(r.sky.top(r.x, r.y) > r.z + 3 && r.sky.hard(r.x, r.y)) && r.z > -1, `${name} at ${v} m/s: inside it`); } assert.ok(met, `${name} at ${v} m/s: went through`);
  }
});
