// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Three materials share the surfaces of FINISHES in site.js. When a surface there began to call a new function, the material of the walk-in
// buildings didn't know it: the graphics card refused it, and every floor and shelf in them was gone while all other tests stayed green.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { insideMaterial } from '../src/world/inside.js'; import { hallMaterial } from '../src/world/hall.js';

// built into the language, or filled in by three.js
const KNOWN = new Set('if for while switch return int uint float bool vec2 vec3 vec4 ivec2 ivec3 uvec2 uvec3 mat2 mat3 mat4 radians degrees sin cos tan asin acos atan sinh cosh tanh pow exp log exp2 log2 sqrt inversesqrt abs sign floor trunc round ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize reflect refract faceforward dFdx dFdy fwidth texture textureLod textureGrad texelFetch textureSize any all not lessThan greaterThan lessThanEqual greaterThanEqual equal notEqual isnan isinf transpose inverse determinant floatBitsToUint floatBitsToInt uintBitsToFloat intBitsToFloat layout defined packHalf2x16 unpackHalf2x16 matrixCompMult outerProduct texture2D ReflectedLight sRGBTransferEOTF elif toneMapping linearToOutputTexel'.split(' '));
const plain = (s) => s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').replace(/#include <(\w+)>/g, (_, n) => THREE.ShaderChunk[n] ? plain(THREE.ShaderChunk[n]) : '');
function unknown(material) {
  const s = { uniforms: {}, defines: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; material.onBeforeCompile(s); const t = plain(s.fragmentShader), made = new Set([...t.matchAll(/\b(?:void|bool|int|uint|float|[iu]?vec[234]|mat[234]|[A-Z]\w+)\s+(\w+)\s*\(/g)].map((m) => m[1])); for (const m of t.matchAll(/#define\s+(\w+)/g)) made.add(m[1]);
  return [...new Set([...t.matchAll(/\b([a-zA-Z_]\w*)\s*\(/g)].map((m) => m[1]))].filter((n) => !KNOWN.has(n) && !made.has(n) && !/^[A-Z_0-9]+$/.test(n));
}
const H = { x: 0, y: 0, a: 0, long: 20, wide: 20, z: 0 };
test('the materials of halls and walk-in buildings know every function their surfaces call', () => {
  // `light_`, `feet_` and `level_` come from the light that is worked out for each building
  const shape = { rows: true, glsl: () => 'void light_(vec2 q, float y, vec3 m, out vec3 sky, out float lamp){} vec2 feet_(vec2 q, float h, float l, vec3 m){ return vec2(1.); } float level_(float y){ return 0.; }' };
  assert.deepEqual(unknown(insideMaterial({ H, levels: [0, 4, 8], shape, lit: {} })), [], 'inside.js'); assert.deepEqual(unknown(hallMaterial(H, { u0: 0, du: 4, nu: 3, v: [2], h: 4 })), [], 'hall.js');
});
