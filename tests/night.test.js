// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A night is dark but never black: parks, beaches and woods without a lamp stay readable, and lit streets keep their own light.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { COMMON, LOOKED, patch } from '../src/core/shared.js';
import { readFileSync } from 'node:fs';
import { DUSK, airLight } from '../src/world/air.js';

test('every surface gets the glow of the night, held back where lamps shine', () => {
  const m = patch(new THREE.MeshStandardMaterial(), { key: 'night' }), s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); const own = s.fragmentShader.replace(LOOKED, '');
  assert.equal(own.split('nightGlow(').length - 1, 1); assert.match(own, /nightGlow\([^;]*\) \* mix\(\.4, 1\., dark_\);/); assert.match(own, /sunny \*= mix\(1\., [^;]*dark_, uNight\)/, 'the moon counts for less beside a lamp');
  assert.ok(own.indexOf('lampLight(') < own.indexOf('nightGlow('), 'lampLight() says first how dark the place is');
});
test('the sky stays blue after sunset, however far the sun is below the horizon', () => {
  const D = Math.PI / 180, bright = (c) => c[0] * .3 + c[1] * .5 + c[2] * .2;
  for (let e = -4; e >= -64; e -= 2) { const S = Math.max(e * D, DUSK), up = airLight(1, Math.sin(S), S), low = airLight(.06, 0, S); assert.ok(up[2] > up[0] * 2, `straight up at ${e} degrees: ${up}`); assert.ok(low[0] < bright(low) * 1.02, `low down at ${e} degrees: ${low}`); }
  for (const f of ['../src/world/sky.js', '../src/world/skymap.js']) assert.match(readFileSync(new URL(f, import.meta.url), 'utf8'), /DUSK/, `${f} holds the sun there`);
});
test('street light is warm white, and fades up a wall instead of ending at the lamp', () => {
  const [, r, g, b] = COMMON.match(/vec3\(1\.62, \.98, \.46\), vec3\(([\d.]+), ([\d.]+), ([\d.]+)\)/).map(Number); assert.ok(r > g && g > b && b / r > .55, `${r}, ${g}, ${b}`);
  assert.match(COMMON, /over = max\(over, 0\.\);[^;]*\/ \(1\. \+ over \* over \* [\d.]+\)/); assert.match(COMMON, /uOldLamps/);
});
