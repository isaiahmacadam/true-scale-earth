// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// In the shade there is no sun to bring out the grain of concrete and asphalt, and under some skies a street there looked like painted
// paper. And between morning and noon the picture was flatter than before and after. Reads the formulas from the shaders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

test('a stone in the shade is lighter on the side of the sun, by day under every sky', () => {
  const line = read('core/shared.js').match(/float relief\(vec3 n, vec3 plain\)\{.*?return clamp\((1\. \+ dot\(n - plain, vec3\(s\.x, \.5, s\.y\)\) \* mix\(([\d.]+), ([\d.]+), uCover\).*?), ([\d.]+), ([\d.]+)\);/);
  assert.ok(line, 'relief() in shared.js reads differently now: look at concrete in the shade and bring this test up to date');
  const [clear, grey, least, most] = line.slice(2).map(Number);
  assert.ok(clear >= .8 && clear <= 2, `clear sky: ${clear}`); assert.ok(grey > .2 && grey < clear, `closed clouds: ${grey}`); assert.ok(least > .2 && most < 2.2, 'never black, never glowing');
  const ground = read('core/materials.js').match(/occ \*= relief\(gN, N\)/g) || []; assert.equal(ground.length, 2, 'the ground and the walls both use it');
});

test('the picture has the same depth from sunrise to noon', () => {
  const line = read('world/finish.js').match(/float rich = (.*?) \* \(1\. - smoothstep\(\.5, \.95, uCover\)\);/); assert.ok(line, 'the grade in finish.js reads differently now');
  const rich = new Function('smoothstep', 'uSun', 'low', `return ${line[1]}`); for (let deg = 5; deg <= 64; deg++) { const y = Math.sin(deg * Math.PI / 180), low = smoothstep(.45, .05, y) * smoothstep(-.06, .03, y); assert.ok(rich(smoothstep, { y }, low) > .95, `sun ${deg} degrees high: ${rich(smoothstep, { y }, low)}`); }
});
