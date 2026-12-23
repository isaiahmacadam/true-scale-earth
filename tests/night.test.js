// A night is dark but never black: parks, beaches and woods without a lamp stay readable, and lit streets keep their own light.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { COMMON, patch } from '../src/core/shared.js';

test('every surface gets the glow of the night, held back where lamps shine', () => {
  const m = patch(new THREE.MeshStandardMaterial(), { key: 'night' }), s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); const own = s.fragmentShader.replace(COMMON, '');
  assert.equal(own.split('nightGlow(').length - 1, 1); assert.match(own, /nightGlow\([^;]*\) \* dark_;/); assert.match(own, /sunny \*= mix\(1\., [^;]*dark_, uNight\)/, 'the moon counts for less beside a lamp');
  assert.ok(own.indexOf('lampLight(') < own.indexOf('nightGlow('), 'lampLight() says first how dark the place is');
});
