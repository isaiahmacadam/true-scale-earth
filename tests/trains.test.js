// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Track, Trains, place } from '../src/life/trains.js';

const straight = (n) => Array.from({ length: n }, (_, i) => [i * 5, 0, 10]).flat();
const make = (out = true) => new Track({ parts: [{ p: straight(401), step: 5, from: 0 }], length: 2000, stops: [['A', 0], ['B', 900], ['C', 1400]], out });

test('a train stops in the right place, waits, and never jumps or speeds', () => {
  const { run } = make(); let last = place(run, 0), still = 0; for (let t = .1; t < run.total; t += .1) { const [s, v] = place(run, t); assert.ok(s >= last[0] - 1e-3 && s - last[0] < 2.4, `moved ${s - last[0]} m in a tenth of a second`); assert.ok(v <= 22.3 && Math.abs(v - last[1]) < .2, `speed ${last[1]} to ${v}`); if (Math.abs(s - 900) < .6 && v < .01) still += .1; last = [s, v]; } assert.ok(Math.abs(still - 22) < 1, `stood ${still} s at B`);
});
test('trains keep their distance all day and none run in the small hours', () => {
  const every = Array(24).fill(150); every[3] = 0; const line = new Trains([make()], { every, kinds: [4, 5] }); line.update(0, 8);
  for (let k = 0; k < 6000; k++) { line.update(.25, 8); const s = line.list.map((q) => q.s).sort((a, b) => a - b); for (let i = 1; i < s.length; i++) assert.ok(s[i] - s[i - 1] > 95, `${s[i] - s[i - 1]} m apart`); }
  assert.ok(line.list.length > 0); line.update(.25, 3); assert.equal(line.list.length, 0);
});
test('the measured track is smooth enough to ride', () => {
  const d = JSON.parse(readFileSync(new URL('../cities/vancouver/models/skytrain.json', import.meta.url)));
  for (const [name, t] of [...Object.entries(d.tracks).flatMap(([n, q]) => q.parts.map((p) => [n, p])), ...Object.entries(d.idle), ...Object.entries(JSON.parse(readFileSync(new URL('../cities/vancouver/models/skytrain-new.json', import.meta.url))).idle)]) for (let i = 5; i < t.p.length; i += 3) assert.ok(Math.abs(t.p[i] - t.p[i - 3]) / t.step < .07, `${name} climbs ${(Math.abs(t.p[i] - t.p[i - 3]) / t.step * 100).toFixed(1)}% at point ${(i - 2) / 3}`);
});
test('a train that has turned goes back on the other track without a jump, and nobody else leaves there', () => {
  const away = make(false), back = make(), line = new Trains([back, away], { every: Array(24).fill(150), kinds: [4, 5], then: [-1, 0] }); line.update(0, 8); let turned = 0;
  for (let k = 0; k < 8000; k++) {
    const before = new Set(line.list.filter((q) => q.k === 0)), ends = line.list.filter((q) => q.k === 1 && q.t + .25 > away.run.total).length; line.update(.25, 8);
    const fresh = line.list.filter((q) => q.k === 0 && !before.has(q)); assert.equal(fresh.length, ends); turned += ends; for (const q of fresh) assert.ok(q.s < 1 && q.v === 0, 'it stands where it stopped');
  }
  assert.ok(turned > 5);
});
test('a line shows only its open stretches', () => {
  const t = new Track({ parts: [{ p: straight(21), step: 5, from: 0 }, { p: straight(41).map((v, i) => i % 3 ? v : v + 900), step: 5, from: 900 }], length: 1100, stops: [['A', 50], ['B', 1000]], out: true }), o = [0, 0, 0];
  assert.deepEqual([50, 500, 950].map((s) => t.shows(s)), [true, false, true]); assert.ok(Math.abs(t.at(950, o)[0] - 950) < 1e-6); assert.ok(Math.abs(t.at(50, o)[0] - 50) < 1e-6);
});
test('trains turn on one and the same track', () => {
  const d = JSON.parse(readFileSync(new URL('../cities/vancouver/models/skytrain.json', import.meta.url))), { out, stops } = d.tracks.inbound, [x, y] = d.tracks.inbound.parts.at(-1).p.slice(-3), [u, v] = d.tracks.outbound.parts[0].p;
  assert.equal(out, false); assert.equal(stops.at(-1)[0], d.tracks.outbound.stops[0][0]); assert.ok(Math.hypot(x - u, y - v) < 1, 'both tracks end at one buffer');
});
