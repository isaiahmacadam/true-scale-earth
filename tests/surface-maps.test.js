// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { SURFACES, drawSurfaces } from '../src/core/surfaces.js';
import { LOOKED } from '../src/core/shared.js';
import { groundMaterial, facadeMaterial } from '../src/core/materials.js';

const compact = (s) => s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|\s+/g, '');

test('ground and walls take roughness from colour alpha at the same coordinates as the slopes', () => {
  for (const [material, at, detail] of [[groundMaterial(), 'uv,sf.x', 'det'], [facadeMaterial(), 'wuv,lay', 'dt'], [facadeMaterial(true), 'wuv,lay', 'dt']]) {
    const { vertexShader, fragmentShader } = THREE.ShaderLib.standard, shader = { uniforms: {}, defines: {}, vertexShader, fragmentShader };
    material.onBeforeCompile(shader);
    const code = compact(shader.fragmentShader);
    assert.ok(code.includes(`finish_=texture(uSurf,vec3(${at}));`), `colour at ${at}`);
    assert.ok(code.includes(`${detail}=vec3(texture(uSurfN,vec3(${at})).rg,finish_.a);`), `slopes and roughness at ${at}`);
  }
});

test('every relief lookup uses only the two stored channels, in order', () => {
  const root = new URL('../src/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.js')) continue;
    const source = readFileSync(new URL(file, root), 'utf8');
    if (!source.includes('uSurfN')) continue;
    const code = compact(source);
    for (const read of code.matchAll(/(?:texture(?!Size)\w*|texelFetch\w*)\(uSurfN,/g)) {
      // Skip the whole coordinate expression, including nested calls such as textureSize.
      let i = read.index + read[0].length, depth = 1;
      for (; depth && i < code.length; i++) depth += (code[i] === '(') - (code[i] === ')');
      assert.match(code.slice(i, i + 6), /^\.(?:rg?|xy?|g|y)\b/, `${file} reads ${code.slice(read.index, i + 5)}`);
    }
  }
});

for (const size of [256, 512]) test(`the ${size} surface maps keep colour, roughness, two slopes and one shared pattern`, async () => {
  const draws = [], renderer = {
    getRenderTarget() { return this.target; },
    setRenderTarget(target, layer) { this.target = target; this.layer = layer; },
    compileAsync() {},
    render(scene) {
      const { texture } = this.target, { uniforms, fragmentShader } = scene.children[0].material;
      draws.push({ texture, layer: this.layer, fragmentShader, size: uniforms.uSize?.value, rough: uniforms.uRough?.value, strength: uniforms.uStrength?.value, pattern: uniforms.uPattern?.value, mip: texture.generateMipmaps && texture.mipmapsAutoUpdate });
    },
  };
  const { color, relief } = await drawSurfaces(renderer, size), n = SURFACES.length;
  assert.equal(color.format, THREE.RGBAFormat);
  assert.equal(color.colorSpace, THREE.SRGBColorSpace);
  assert.equal(relief.format, THREE.RGFormat);
  assert.equal(relief.colorSpace, THREE.NoColorSpace);
  for (const [map, count] of [[color, n], [relief, n + 1]]) {
    assert.deepEqual([map.image.width, map.image.height, map.image.depth], [size, size, count]);
    assert.equal(map.type, THREE.UnsignedByteType);
    assert.equal(map.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(map.anisotropy, 8);
    const writes = draws.filter((d) => d.texture === map);
    assert.deepEqual(writes.map((d) => d.layer), Array.from({ length: count }, (_, i) => i));
    assert.deepEqual(writes.filter((d) => d.mip).map((d) => d.layer), [count - 1]);
    const programs = new Set(writes.map((d) => d.fragmentShader));
    if (map === color) {
      assert.deepEqual(writes.map((d) => d.rough), SURFACES.map((s) => s[1]));
      for (const shader of programs) assert.match(compact(shader), /o=vec4\([^;]+,uRough\);}$/, 'roughness in colour alpha');
    } else {
      for (const write of writes) assert.equal(write.size, size);
      assert.deepEqual(writes.filter((d) => d.pattern).map((d) => d.layer), [n]);
      assert.deepEqual(writes.slice(0, n).map((d) => d.strength), SURFACES.map((s) => s[2]));
      for (const shader of programs) {
        const main = compact(shader).split('voidmain(){').at(-1);
        assert.ok(main.startsWith('if(uPattern){o=vec4(unit(cell(ivec2(gl_FragCoord.xy),ivec2(uSize),99u)),0.,0.,1.);return;}'), 'shared noise at the original seed and resolution');
        assert.ok(main.endsWith('o=vec4(v.xy*.5+.5,0.,1.);}'), 'horizontal slope in red and vertical slope in green');
      }
    }
  }
  assert.equal(draws.length, 3 * n + 1);
  assert.ok(LOOKED.includes(`/ vec2(textureSize(uSurfN, 0).xy), ${n}.), 0.).r`));
});
