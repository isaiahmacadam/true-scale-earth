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

test('upper walls of a narrow court see daylight even under taller roofs, with no change on the street', () => {
  const code = read('core/shared.js'), body = code.match(/float wallOpen\(vec3 p\)\{([^}]+)\}/)[1];
  assert.equal(body.match(/texture2D\(/g).length, 1, 'same city map read');
  const wall = new Function('p', 'm', 'deep', 'mix', 'smoothstep', 'max', 'const u = 0; ' + body.slice(body.indexOf('return 1. -')));
  const at = (y, sky, roof, start) => {
    const d = Math.max(92 - y, 0), depth = d / Math.sqrt(d * d + 36), mix = (a, b, t) => a + (b - a) * t;
    return wall({ y }, { r: sky, g: roof / 255, a: start / 510 }, () => depth, mix, smoothstep, Math.max);
  };
  const low = at(35, .047, 0, 32), high = at(76, .047, 0, 32);
  assert.ok(low < .06 && high > .7 && high < .9, 'from the pavement to the top floor: ' + [low, high]);
  for (let y = 33; y <= 93; y++) {
    assert.ok(at(y, .047, 0, 32) >= at(y - 1, .047, 0, 32), 'no dark band at ' + y);
    for (const roof of [0, 1, 2.5, 5, 15]) {
      const d = Math.max(92 - y, 0), old = .47 + (.8 - .47) * smoothstep(.004, .02, roof / 255);
      assert.equal(at(y, .47, roof, 510), 1 - (1 - old) * (d / Math.sqrt(d * d + 36)));
    }
  }
});

test('the same court height reaches the wall on a phone, at startup and with the fine map', () => {
  const main = read('main.js'), maps = main.slice(main.indexOf('function cityMaps('), main.indexOf('\n}', main.indexOf('function cityMaps(')) + 2);
  const pieces = [], cityMaps = new Function('THREE', 'piece', maps + '\nreturn cityMaps;')({ DataTexture: class { source = {}; } }, (_, data) => pieces.push(data.slice()));
  const coarse = { w: 2, full: 42, cell: 4 }, terrain = { w: 2, cell: 4, cm: [5200, 5200, 6800, 6800] };
  for (const small of [true, false]) {
    const t = cityMaps({ sky: Uint8Array.of(2, 18, 0, 0), roof: new Uint8Array(16), tree: new Uint8Array(4), meta: { w: 4, h: 4, open: coarse, treecell: 4 } }, small, terrain);
    const alpha = () => Array.from(pieces.pop().filter((_, i) => i % 4 === 3));
    const fine = [16, 16, 255, 255, 16, 16, 255, 255, 24, 24, 255, 255, 24, 24, 255, 255];
    assert.deepEqual(alpha(), small ? [16, 255, 24, 255] : fine);
    if (!small) {
      const sky = new Uint8Array(16); sky[0] = 2; sky[2] = 18;
      t.last(sky, new Uint8Array(16), { w: 4, cell: 2, full: 42 });
      assert.deepEqual(alpha(), fine);
    }
  }
});
