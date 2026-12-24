// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { grey_, sunLeft, veilOf } from '../src/world/sky.js';
import { contrast, FLAT } from '../tools/contrast.mjs';

test('under closing clouds the sun fades away before the light comes from above, so no shadow swings around', () => {
  assert.equal(sunLeft(grey_(.3)), 1, 'a clear day keeps its sun'); assert.equal(veilOf(grey_(.3), 40), 0);
  for (let c = 0; c <= 1; c += .005) assert.ok(sunLeft(grey_(c)) === 0 || veilOf(grey_(c), 40) === 0, `both at ${c}`);
  assert.ok(veilOf(grey_(.86), 40) > .95, 'a cloudy day'); assert.equal(veilOf(grey_(.97), 40), 1, 'rain'); assert.equal(veilOf(1, -3), 0, 'night has the moon');
});
test('the shader changes over at the same clouds as the lamp', () => {
  const [, a, b] = readFileSync(new URL('../src/core/shared.js', import.meta.url), 'utf8').match(/float veiled\(\)\{ return smoothstep\(([.\d]+), ([.\d]+), uCover\)/).map(Number);
  assert.ok(Math.abs(grey_(a) - .45) < .02 && Math.abs(grey_(b) - .75) < .02, `${grey_(a)}, ${grey_(b)}`); for (let c = .5; c < 1; c += .01) { const t = Math.min(1, Math.max(0, (c - a) / (b - a))); assert.ok(Math.abs(t * t * (3 - 2 * t) - veilOf(grey_(c), 40)) < .06, `at ${c}`); }
});
test('contrast tells an evenly lit picture from one with light and shade', () => {
  const picture = (...greys) => new Uint8ClampedArray(greys.flatMap((g) => Array(100).fill([g, g, g, 255]).flat())); const even = contrast(picture(150, 160, 170, 180, 190)), shaded = contrast(picture(10, 60, 110, 160, 230));
  assert.ok(even.times < FLAT / 4, `${even.times}`); assert.ok(shaded.times > FLAT * 2, `${shaded.times}`); assert.ok(Math.abs(contrast(picture(255)).bright - 1) < 1e-6 && contrast(picture(0)).times === 0);
});
