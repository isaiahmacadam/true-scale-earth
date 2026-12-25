// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { grey_, sunLeft, veilOf } from '../src/world/sky.js';
import { COMMON, U, patch } from '../src/core/shared.js';
import { Shade } from '../src/world/shade.js';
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
test('shade by day has tones: it opens with height, darkens at a wall, and sunlit walls throw light into it', () => {
  const flat = COMMON.replace(/\s+/g, ' '), body = (name) => { const i = flat.search(new RegExp(`(float|vec3) ${name}\\(`)); assert.ok(i >= 0, name); return flat.slice(i, flat.indexOf('} ', i)); };
  assert.match(body('skyOpen'), /deep\(p, u\)/); assert.match(body('wallOpen'), /deep\(p, u\)/); assert.match(body('thrown'), /around\(/); assert.match(body('cityShadow'), /u\.y \* uStrip\.x/);
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; patch(new THREE.MeshStandardMaterial(), { key: 'day' }).onBeforeCompile(s); assert.match(s.fragmentShader.replace(COMMON, ''), /thrown\(/);
});
test('the shade is worked out in bands that cover every row of the city once, each with two rows of its neighbours on either side', () => {
  let to = null; const rows = new Set(), r = { getRenderTarget: () => null, setRenderTarget: (t) => { to = t; }, autoClear: true, render: (scene) => { const { material } = scene.children[0], { uAt } = shade.uniforms;
    if (material === shade.mat) assert.ok(to === shade.band && Math.abs(uAt.value.y * shade.rows - to.height) < 1e-6 && Math.abs(uAt.value.x * shade.rows - rows.size + 2) < 1e-6); if (material !== shade.even) return;
    const { x, y, z, w } = to.viewport; assert.ok(to === shade.rt && x === 0 && z === to.width && uAt.value.x === y && w + 4 <= shade.band.height); for (let i = 0; i < w; i++) { assert.ok(!rows.has(y + i)); rows.add(y + i); } } }, was = U.uStrip.value.clone();
  const shade = new Shade(r, { w: 4, h: 4, cm: new Uint16Array(16) }, [0, 0, 900, 6100]); shade.update(new THREE.Vector3(.4, .6, .2)); assert.equal(rows.size, shade.low.w); assert.equal(Math.max(...rows), shade.low.w - 1); U.uStrip.value.copy(was);
});
test('the strip with thrown back light sits above the shade of the city and never runs into it', () => {
  const made = [], r = { getRenderTarget: () => null, setRenderTarget: () => {}, render: (scene) => made.push(scene.children[0].material), autoClear: true }, was = U.uStrip.value.clone(), cm = new Uint16Array(16);
  const shade = new Shade(r, { w: 4, h: 4, cm }, [0, 0, 9000, 6000]), [low, wide] = U.uStrip.value.toArray();
  assert.equal(shade.rt.width, 3000); assert.equal(shade.low.w, 2000); assert.equal(shade.top.y, 2000); assert.equal(shade.top.y + shade.top.w, shade.rt.height); assert.ok(Math.abs(low - shade.low.w / shade.rt.height) < 1e-9); assert.ok(Math.abs(wide * 2 - shade.top.z / shade.rt.width) < 1e-9);
  shade.update(new THREE.Vector3(.4, .6, .2)); assert.deepEqual(made, [...Array(8).fill([shade.mat, shade.even]).flat(), shade.around, shade.copy]); shade.update(new THREE.Vector3(.401, .6, .2)); assert.equal(made.length, 18, 'worked out again only when the sun has moved'); U.uStrip.value.copy(was);
});
