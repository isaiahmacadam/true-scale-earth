// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Surfaces look their fine patterns up. Where the corners of a shape follow a pattern too, its dots must see the very same one.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { COMMON, LOOKED, patch } from '../src/core/shared.js'; import { COMING, SAND, SURF } from '../src/world/shore.js';

const shader = (h) => { const m = patch(new THREE.MeshStandardMaterial(), { key: 'noise', ...h }), s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); return s.fragmentShader; };
test('a surface looks its patterns up, one that also moves its corners by them works them out', () => {
  assert.notEqual(COMMON, LOOKED); assert.ok(shader({}).includes(LOOKED)); assert.ok(shader({ vMain: 'transformed.y += vnoise(position.xz);' }).includes(COMMON)); assert.ok(shader({ vEnd: 'gl_Position.x += fbm(position.xz);' }).includes(COMMON));
});
test('the pattern fits a smaller table too, as on a phone that ran out of memory', () => assert.ok(LOOKED.includes('/ vec2(textureSize(uSurfN, 0).xy)')));
test('the wave on the water, its foam and the wet sand under it ask for the same pattern in every material', () => { for (const s of [SURF, SAND.split('}`')[0], COMING]) assert.doesNotMatch(s, /\bvnoise\(/); });
