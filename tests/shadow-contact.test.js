// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { groundMaterial, paintMaterial, facadeMaterial } from '../src/core/materials.js';
import { corners } from './glsl.js';
import { firm } from '../src/core/shared.js';
import { Site } from '../src/world/site.js';
import { Sky } from '../src/world/sky.js';
import { SPARE } from '../src/core/kept.js';

function shader(mat) {
  const { vertexShader, fragmentShader } = THREE.ShaderLib.standard, s = { uniforms: {}, vertexShader, fragmentShader };
  mat.onBeforeCompile(s);
  return s.fragmentShader;
}

// Run the fragment function as the x coordinate of one vertex. Supply a texture comparison
// in place of the graphics card. Everything from the projected plane to the blend is GLSL.
function lookup(source, expression, uniforms, reversed = true) {
  const text = source.replace(/#ifdef USE_REVERSED_DEPTH_BUFFER([\s\S]*?)#else([\s\S]*?)#endif/, reversed ? '$1' : '$2');
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 1);
  m.material.onBeforeCompile = (s) => { s.vertexShader = text + '\n#include <begin_vertex>\ntransformed = vec3(' + expression + ');'; };
  const run = corners({ m, g: m.geometry }, { texture: (map, p) => map(p), ...uniforms });
  return () => run(0, 0).x;
}

function cast(site, degrees, dots = 2048) {
  const m = site.finish().children[0], eye = new THREE.PerspectiveCamera(64, 16 / 9, .06, 90000);
  const renderer = { shadowMap: { render() {} }, getRenderTarget() {}, setRenderTarget() {}, render() {} };
  const sky = new Sky(renderer, new THREE.Scene(), {}), s = sky.sun.shadow;
  sky.sun.position.set(0, Math.sin(degrees * Math.PI / 180), -Math.cos(degrees * Math.PI / 180));
  sky.sun.updateMatrixWorld();
  s.mapSize.setScalar(dots * (1 + 2 * SPARE));
  s.updateMatrices(sky.sun, eye);
  sky.kept.widen(0);
  const sun = s._cameras[0];
  assert.ok(m.castShadow);
  assert.equal(m.material.shadowSide ?? m.material.side, THREE.DoubleSide, 'a thin roof still casts from both sides');
  m.updateMatrixWorld();
  m.modelViewMatrix.multiplyMatrices(sun.matrixWorldInverse, m.matrixWorld);
  const z = m.modelViewMatrix.elements[14];
  m.onBeforeShadow({ tall: 720 }, m, eye, sun, m.geometry);
  m.onAfterShadow();
  return { material: m.material, bias: s.bias, lift: s.normalBias, radius: s.radius, guard: z - m.modelViewMatrix.elements[14], dot: (sun.right - sun.left) / s.mapSize.x, span: sun.far - sun.near };
}

function wall(degrees, dots) {
  const site = new Site({});
  site.panel([0, 0, -1], [3, 0, -1], [3, 0, 6], [0, 0, 6], {});
  return cast(site, degrees, dots);
}

function filterAt(material, tap, { radius, bias }, soft, reversed = true) {
  const f = shader(material);
  // Stop before the stock sampling code made unreachable by our four-tap filter.
  const filter = f.slice(f.indexOf('float four('), f.indexOf('float phi =', f.indexOf('float four('))) + '} return shadow; }';
  const offset = f.match(/sunLightShadow\.shadowIntensity,\s*(.*?),\s*sunLightShadow\.shadowRadius/)[1].replace('sunLightShadow.shadowBias', 'bias');
  return lookup(filter, `getShadow(tap, vec2(4096., 2048.), 1., ${offset}, radius, vec4(.5, .5, .5, 1.))`,
    { tap, bias, radius, wide_: 0, veiled: () => 0, uSoft: soft ? .42 : 0 }, reversed)();
}

// A ray crossing 3 cm of shoe beyond the normal lift must still cast. A model may
// also cast on itself, so in its case the two offsets must add up to the old one.
for (const fixed of [true, false]) test(`a shoe can shade pavement, paint and a built deck, fixed phone shader ${fixed}`, () => {
  firm.on = fixed;
  try {
    const site = new Site({});
    site.slab([[0, 0, 1], [2, 0, 1], [2, 3, 1], [0, 3, 1]], .3, { top: {} });
    const map = cast(site, 58, fixed ? 1024 : 2048);
    assert.ok(Math.abs(map.guard + map.span / 65535 + map.bias * map.span) < 1e-6);
    for (const reversed of [true, false]) {
      const sign = reversed ? 1 : -1;
      const light = (material, depth) => filterAt(material, ([, , z]) => Number(sign * (z - .5) * map.span >= depth), map, !fixed, reversed);
      for (const m of [groundMaterial(), paintMaterial(), map.material]) {
        assert.equal(light(m, map.span / 65535 / 2), 1);
        assert.equal(light(m, .03 - map.span / 65535 / 2), 0);
      }
      assert.equal(light(facadeMaterial(), .03), 1, 'ordinary facades retain their allowance');
    }
  } finally { firm.on = false; }
});

// Equivalent length of full shade on a wall under a 50 cm overhang. Ask the shader for
// each tap. At offset t the ray hits the sheet between its root and its lip, and only
// counts if the depth difference clears both allowances. Average over sub-texel positions.
function overhang(degrees, dots) {
  const { material, guard, bias, span, lift, dot, radius } = wall(degrees, dots);
  const a = degrees * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), thickness = .10;
  const tap = ([, v, z]) => {
    let length = 0;
    for (let i = -64; i <= 64; i++) {
      const t = ((v - .5) * 2048 + i / 64) * dot, weight = 1 - Math.abs(i / 64);
      const root = (t - lift * s) / c, lip = root + .5 * s / c;
      const allowance = guard + (z - .5) * span, clears = allowance * s + t * c;
      if (.5 - lift + t * s > allowance * c) length += weight * Math.max(0, lip - Math.max(0, root - thickness, clears - thickness));
    }
    return length / 64;
  };
  return filterAt(material, tap, { radius, bias }, dots === 2048);
}

for (const quality of ['high', 'low', 'phone']) test(`a 50 cm overhang still shades the wall on ${quality}`, () => {
  firm.on = quality === 'phone';
  try {
    const dots = quality === 'high' ? 2048 : 1024;
    assert.ok(overhang(58, dots) > .53);
    assert.ok(overhang(30, dots) > .18);
  } finally { firm.on = false; }
});
