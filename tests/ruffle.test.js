// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { Ruffle, pace, waves } from '../src/world/ruffle.js';

// Player report: "it's looking like a pixelated grid". Eight waves in three directions cross like woven cloth.
test('the small waves run in many directions, so that they never cross as a grid', () => {
  for (const [layer, slope] of [[[211, 4, 26, .0022], .0022], [[37.3, 4, 27, .0085], .0085], [[7.7, 4, 36, .012], .012]]) {
    const w = waves(layer, .1), total = w.reduce((s, v) => s + v.s ** 2 / 2, 0); assert.ok(Math.abs(total / slope - 1) < 1e-6, 'as steep as asked');
    const fan = new Float64Array(18); for (const v of w) { assert.ok(Number.isInteger(v.i) && Number.isInteger(v.j), 'repeats without a seam'); const a = Math.atan2(v.j, v.i); fan[Math.floor(((a + Math.PI * 2) % Math.PI) / Math.PI * 18) % 18] += v.s ** 2 / 2 / total; }
    assert.ok(Math.max(...fan) < .3, `at most 30% of the slope within 10 degrees, here ${(Math.max(...fan) * 100).toFixed(0)}%`); assert.ok(fan.filter((v) => v > .015).length >= 7, 'spread over at least 70 degrees');
  }
});

const LAYERS = [[211, 4, 26, .0022, .0], [37.3, 4, 27, .0085, .61], [7.7, 4, 36, .0120, 1.37]], stub = () => { let n = 0; return { get drawn() { return n; }, render() { n++; }, getRenderTarget: () => null, setRenderTarget() {}, capabilities: { getMaxAnisotropy: () => 8 }, autoClear: true }; };
// Working the pictures out took an M5 about 2 ms for every picture of a ride, also downtown.
test('the pictures of the small waves are worked out at most 40 times a second, and 4 times while no water is in sight', () => {
  for (const [rate, seen, least, most] of [[30, true, 29, 31], [60, true, 29, 31], [120, true, 39, 41], [60, false, 4, 5], [30, false, 4, 5]]) { const r = stub(), w = new Ruffle(r); for (let i = 0; i < rate; i++) w.update(100 + i / rate, seen); assert.ok(r.drawn / 3 >= least && r.drawn / 3 <= most, `${rate} pictures a second, seen ${seen}: ${r.drawn / 3} rounds`); }
  const r = stub(), w = new Ruffle(r); w.update(100, true); w.update(50, true); assert.equal(r.drawn, 6, 'also when the clock jumps back'); w.update(50.1, false); assert.equal(r.drawn, 6); w.update(50.11, true); assert.equal(r.drawn, 9, 'at once when water comes into sight');
});

test('in between, the pictures travel along with their waves', () => {
  LAYERS.forEach((l, n) => {
    const list = waves(l, -.1 - l[4], 7 + n), [x, y] = pace(list), dt = 1 / 60, slope = (u, v, t) => list.reduce((s, w) => { const h = Math.hypot(w.i, w.j), c = Math.cos(Math.PI * 2 * (w.i * u + w.j * v) + w.at - w.w * t) * w.s; return [s[0] + w.i / h * c, s[1] + w.j / h * c]; }, [0, 0]);
    let all = 0, still = 0, along = 0; for (let k = 0; k < 4000; k++) { const u = k * .7548776662 % 1, v = k * .5698402910 % 1, a = slope(u, v, dt), b = slope(u, v, 0), c = slope(u - x * dt, v - y * dt, 0); all += a[0] ** 2 + a[1] ** 2; still += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; along += (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2; }
    const left = Math.sqrt(along / all); assert.ok(left < .1, `off by ${(left * 100).toFixed(1)}% of the slope after a sixtieth of a second`); assert.ok(along < still * .5, 'much closer than standing still');
  });
});
