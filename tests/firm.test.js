// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { firm, fix } from '../src/core/shared.js'; import { facadeMaterial, groundMaterial, paintMaterial } from '../src/core/materials.js'; import { kitMaterial } from '../src/world/kit.js'; import { shopMaterial } from '../src/world/shops.js';
import { tight } from '../tools/tight.mjs';

const text = (m) => { const s = { uniforms: {}, defines: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); return s.fragmentShader; }, times = (s, w) => s.split(w).length - 1;
test('on a phone the level and the soft shadows are fixed numbers, each said once, and elsewhere they can change', () => {
  for (const make of [groundMaterial, facadeMaterial, paintMaterial, shopMaterial, kitMaterial]) {
    const m = make(), key = m.customProgramCacheKey(); for (const n of ['uLevel', 'uSoft']) assert.ok(times(text(m), `uniform float ${n};`) > 0, `${n} has a line of its own, or fix() would not find it`);
    firm.on = true; try { const s = text(m); for (const n of ['uLevel', 'uSoft']) { assert.equal(times(s, `const float ${n} = 0.;`), 1); assert.doesNotMatch(s, new RegExp(`uniform [^;]*\\b${n}\\b`)); } assert.notEqual(m.customProgramCacheKey(), key, 'another program, or a heavier level would keep this one'); } finally { firm.on = false; }
  }
});
test('the build, which takes spaces out, leaves the lines that are looked for', () => { const s = 'vec3 a;\nuniform float uSoft; uniform float uLevel; uniform float uSunFar, uTime;'; assert.match(fix(tight(s)), /const float uSoft = 0\.;.*const float uLevel = 0\.;/); });
