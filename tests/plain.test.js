// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Far trees have a shorter sum for their light (core/plain.js). It has to stay the same light as everywhere else, so that a tree doesn't change its colour on the way to you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LIT, ONCE, PLAIN } from '../src/core/plain.js';
import { COMMON, patch } from '../src/core/shared.js';
import { CUT, VARIANTS } from '../src/world/trees.js';

const std = THREE.ShaderLib.standard, made = (h) => { const s = { uniforms: {}, vertexShader: std.vertexShader, fragmentShader: std.fragmentShader }; patch(new THREE.MeshStandardMaterial(), { key: 'plain', ...h }).onBeforeCompile(s); return s; };
const far = () => made({ vBegin: true, vPars: LIT, fPars: LIT, vEnd: `float open_ = 1.; ${ONCE('vW')}`, light: PLAIN('vLit.z', '.25'), fColor: 'vec3 fN = N;' }), tight = (t) => t.replace(/\s+/g, '');

test('it stands instead of the long sum, not beside it', () => {
  const { fragmentShader: f, vertexShader: v } = far(), long = made({}).fragmentShader; for (const w of ['lights_fragment_maps', 'lights_physical_fragment', 'aomap_fragment']) assert.ok(long.includes(`#include <${w}>`) && !f.includes(`#include <${w}>`), w);
  assert.equal(f.split('lampLight(').length, 3); assert.equal(f.split('vec3 outgoingLight = ').length, 2); assert.match(f, /#define NO_HAZE[^]*#include <opaque_fragment>/); for (const t of [f, v]) assert.equal(t.split('{').length, t.split('}').length);
});
test('the same numbers as in the long sum', () => {
  const here = tight(PLAIN('', '')), long = tight(made({}).fragmentShader), chunks = tight(Object.values(THREE.ShaderChunk).join('\n')), both = (a, b, where = long) => { assert.ok(here.includes(tight(a)), a); assert.ok(where.includes(tight(b)), b); };
  both('lampLight(vW, n_, -v_, rough_, shine_)', 'lampLight(vW, inverseTransformDirection(normal, viewMatrix), normalize(vW - cameraPosition), rough_, shine_)'); both('emi + diffuseColor.rgb * lamp_ + shine_ * lampy', 'emi + diffuseColor.rgb * lamp_ + shine_ * lampy');
  for (const t of ['nightGlow(diffuseColor.rgb, occ) * mix(.4, 1., dark_)', 'sunny *= mix(1., .3 + .7 * dark_, uNight)', 'under_ = mix(1., .7 + .3 * near_, veiled())', 'bounce_ * mix(1., occ, .5)', 'gloss * sunny * (1. - veiled()) * mix(1., .1, uNight)']) both(t, t);
  both('smoothstep(uSunFar * .75, uSunFar * .95, vSunShadowWorldPosition.w)', 'smoothstep(SHADOW_FAR * .75, SHADOW_FAR * .95, vSunShadowWorldPosition.w)'); both('uHorizon * .2 * max(-N.y, 0.) * (1. - uNight)', 'uHorizon * .2 * max(-n.y, 0.) * (1. - uNight)', tight(COMMON)); both('uSunCol * vec3(1.04, .98, .88) * (1. - veiled()) *', 'uSunCol * vec3(1.04, .98, .88) * (1. - veiled()) * around(u, 0.) * (.7 - .45 * n.y) * mix(.3, 1., deep_) * .8', tight(COMMON)); assert.ok(here.includes('(.7-.45*N.y)*mix(.3,1.,deep_)*.8'));
  both('exp2((-5.55473 * vh_ - 6.98316) * vh_)', 'exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH )', chunks); assert.ok(chunks.includes('(1.0-Fr)*0.047619')); assert.ok(Math.abs(.04 + .96 * .047619 - .085714) < 1e-6);
});
test('what a tree hands on from its corners to its dots stays below what the smallest phones can take', () => {
  const src = readFileSync(new URL('../src/world/trees.js', import.meta.url), 'utf8'), cards = src.match(/const CARDS = `([^`]*)`/)[1].replace('${LIT}', LIT), size = { float: 1, vec2: 2, vec3: 3, vec4: 4 };
  const n = [...cards.matchAll(/varying (\w+) ([^;]+);/g)].reduce((s, [, t, l]) => s + size[t] * l.split(',').length, 0); assert.ok(n + 3 + 2 + 4 + 3 <= 42, `${n} and 12 more: the place, the place on the picture, and two for the shadow map`);
});
test('four corners stand around every kind of tree, turning left at each of them, none outside its picture', () => {
  assert.equal(CUT.length, VARIANTS.length); for (const [k, P] of CUT.entries()) { assert.equal(P.length, 4); assert.ok(P.flat().every((v) => v >= 0 && v <= 1), k);
    for (const [i, [x, y]] of P.entries()) { const [a, b] = P[(i + 1) % 4], [c, d] = P[(i + 2) % 4]; assert.ok((a - x) * (d - b) - (b - y) * (c - a) > .02, `tree ${k}, corner ${i}`); } }
});
