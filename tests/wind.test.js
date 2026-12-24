// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { SPEC, plane, fly, mode } from './bay.js'; import { Wind } from '../src/world/wind.js'; import { sea } from '../src/world/swell.js';

test('one wind: along the waves, stronger in the rain and higher up, calmer after dark', () => {
  const w = new Wind(), o = {}, mean = (weather, night, z) => { for (let i = 0; i < 60; i++) w.blow(.5, weather, night); let x = 0, y = 0; for (let i = 0; i < 600; i++) { w.blow(.5, weather, night); w.at(0, 0, z, o); x += o.x / 600; y += o.y / 600; } return [Math.hypot(x, y), Math.atan2(y, x)]; };
  const [clear, way] = mean('clear', 0, 10), [night] = mean('clear', 1, 10), [rain] = mean('rain', 1, 10), [high] = mean('clear', 0, 300); assert.ok(Math.abs(way - sea.toward) < .1, `${way}`); assert.ok(night < clear * .75 && rain > clear * 2 && high > clear * 1.3, `${clear} ${night} ${rain} ${high}`);
});
test('behind a tower it is calm, in front of it and high above it is not', () => { const w = new Wind(plane().sky), c = Math.cos(w.toward), s = Math.sin(w.toward), at = (d, z) => w.shelter(c * d, -880 + s * d, z); assert.ok(at(120, 2) < at(-160, 2) * .6, `${at(120, 2)} ${at(-160, 2)}`); assert.ok(at(120, 260) > .95); });
test('gusts come and go: mostly calm, now and then a restless stretch', () => { const w = new Wind(); let busy = 0, calm = 0, most = 0; for (let i = 0; i < 6000; i++) { w.blow(.1); const g = w.gust(0, 0); busy += g.busy > .3; calm += g.busy < .05; most = Math.max(most, Math.abs(g.side), Math.abs(g.up)); } assert.ok(busy > 300 && busy < 2700, `${busy}`); assert.ok(calm > 2000, `${calm}`); assert.ok(most > .4 && most <= 1, `${most}`); });
test('in the wind the plane rocks and drifts a little, holds its height, and never needs the pilot', () => {
  for (const [weather, z] of [['clear', 60], ['clear', 300], ['rain', 300]]) {
    const r = plane(-1900, 700, 0, z); r.wind = new Wind(r.sky); r.wind.mean = weather === 'rain' ? 9 : 3.5; let lean = 0, off = 0, step = 0, was = r.lean, side = 0;
    fly(r, 75, {}, () => { r.wind.blow(1 / 60, weather); lean = Math.max(lean, Math.abs(r.lean)); off = Math.max(off, Math.abs(r.z - z)); step = Math.max(step, Math.abs(r.lean - was)); was = r.lean; side = Math.max(side, Math.abs(r.y - 700)); return r.x > 1900; });
    assert.equal(mode(r), 'air'); assert.ok(lean < .14 && lean > (z > 100 ? .008 : 0), `${weather} ${z} m: leans ${lean * 57.3}°`); assert.ok(off < 4, `${weather} ${z} m: ${off} m off its height`); assert.ok(step < .006, `jerks, ${step}`); assert.ok(side < 90, `${side} m aside`); if (process.env.TABLE) console.log(weather, z, (lean * 57.3).toFixed(1), off.toFixed(1), side.toFixed(0));
  }
});
test('low over the water the gusts leave the pilot alone', () => { const a = plane(-1500, 700, 0, 6), b = plane(-1500, 700, 0, 6); b.wind = new Wind(b.sky); fly(a, 5, { pitch: .2 }); fly(b, 5, { pitch: .2 }, () => { b.wind.blow(1 / 60); }); assert.ok(Math.abs(a.lean - b.lean) < .03 && Math.abs(a.z - b.z) < 1, `${b.lean} ${b.z - a.z}`); });
