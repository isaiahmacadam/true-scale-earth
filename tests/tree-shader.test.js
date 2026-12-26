// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Scene, ShaderLib } from 'three';
import { rule } from './glsl.js';

// Let the game assemble its materials and depth passes. No leaf drawings, models or renderer needed.
const hook = registerHooks({ load(url, context, next) {
  const file = next(url, context);
  if (url.endsWith('/world/trees.js')) file.source = file.source.toString()
    .replace('this.map = leafTexture()', 'this.map = new THREE.Texture()')
    .replace('VARIANTS.map(([k, s]) => model(k, s))', '[{ leaf: new THREE.BufferGeometry(), wood: new THREE.BufferGeometry(), fine: new THREE.BufferGeometry() }]')
    .replace('this.bake(renderer, models);', 'this.atlas = this.atlasN = new THREE.Texture();')
    .replace('new Litter()', 'null');
  return file;
} });
const { Trees } = await import('../src/world/trees.js');
hook.deregister();

const make = fine => new Trees({ getContext: () => ({ getParameter: () => 1 }) }, new Scene(), 128, fine);
function shaders(trees, material) {
  const { vertexShader, fragmentShader } = ShaderLib.standard, s = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(s);
  assert.equal(s.uniforms.uTreeNear, trees.reachU);
  assert.equal(s.uniforms.uTreeBand, trees.band);
  return s;
}

// Take the actual tests for one dot, after Three's material has been patched. Wood, twigs and leaves
// must agree, and so must the first look which writes only the distance to the surface.
function change(trees) {
  const [leaf, wood, twigs] = trees.near[0].map(p => p.m), card = trees.tileMesh(new Float32Array([0, 0, 0, 12, 4, 0]));
  const parts = [leaf, wood, twigs, leaf.children[0], card, card.children[0]].map(m => shaders(trees, m.material));
  const take = (text, re) => { const found = text.match(re); assert.ok(found, `missing tree rule ${re}`); return found[1]; };
  const near = parts.slice(0, 4).map(s => take(s.vertexShader, /#ifdef USE_INSTANCING\s+(vFade\s*=[^#]+)#else/));
  const far = parts.slice(4).map(s => {
    assert.match(s.vertexShader, /transformed\s*=\s*mid_[^;]*\*\s*show_\s*;/);
    return take(s.vertexShader, /(dn_\s*=\s*distance\([^;]+;\s*vFar\s*=[^;]+;\s*float show_\s*=[^;]+?),\s*flat_/);
  });
  const extra = s => take(s.vertexShader, /(if\s*\(pick\b[^;]+;)/);
  const dots = parts.map(s => take(s.fragmentShader, /(float treeDot\(\)[^}]+})/));
  const masks = parts.map(s => take(s.fragmentShader, /(if\s*\(v(?:Fade|Far)\b[^;]+\)\s*discard;)/));
  for (const a of [near, far, dots, masks.slice(0, 4), masks.slice(4)]) assert.equal(new Set(a).size, 1, 'colour and depth must agree');
  assert.equal(extra(parts[0]), extra(parts[3]));
  const inputs = ['uTreeNear', 'uTreeBand'];
  return {
    model: rule(`float vFade; vec3 transformed = vec3(1.); ${near[0]} ${extra(parts[0])} return vec2(vFade, transformed.x);`, ...inputs, 'cameraPosition', 'tone', 'pick', 'vHue'),
    card: rule(`float dn_, vFar; ${far[0]}; return vec2(vFar, show_);`, ...inputs, 'cameraPosition', 'at'),
    give: rule(`${dots[0]} ${masks[0]} return true;`, ...inputs, 'gl_FragCoord', 'vFade'),
    take: rule(`${dots[4]} ${masks[4]} return true;`, ...inputs, 'gl_FragCoord', 'vFar'),
  };
}

for (const fine of [false, true]) test(`each dot belongs to exactly one form of the tree with ${fine ? 'four samples' : 'one sample'}`, () => {
  const { model, card, give, take } = change(make(fine)), root = [15, 8, -6], tone = [.3, ...root];
  for (const [reach, width] of [[26.04, 14], [62, 14], [62, 39.5], [165, 39.5], [280, 64]]) {
    for (let i = -1; i <= 33; i++) {
      const share = i / 32, d = reach - width * share, eye = [15, 8 + d, -6], where = `${d} m, reach ${reach} m, width ${width} m`;
      const [fade, solid] = model(reach, width, eye, tone, .3, .7), [far, show] = card(reach, width, eye, root);
      assert.ok(Math.abs(fade - share) < 1e-10 && Math.abs(far - d) < 1e-10, where);
      assert.equal(solid, +(share > 0), where);
      assert.equal(show, +(share <= 1), where);
      let count = 0;
      for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
        const dot = [x + 937.5 + i * 17, y + 541.5 - i * 13];
        const near = solid && give(reach, width, dot, fade), picture = show && take(reach, width, dot, far);
        assert.equal(+near + +picture, 1, where); count += near;
      }
      assert.ok(Math.abs(count / 256 - Math.max(0, Math.min(1, share))) < .03, `${where}, model took ${count} of 256 dots`);
    }
  }
  // At the exact threshold, one comparison must include equality. Halve the interval down to
  // adjacent numbers. With distance zero and width one, both shaders compare the same number.
  const dot = [414.5, 721.5];
  let lo = 0, hi = 1;
  for (let i = 0; i < 64; i++) {
    const value = (lo + hi) / 2, near = give(value, 1, dot, value);
    assert.notEqual(near, take(value, 1, dot, 0), `threshold ${value}`);
    if (near) hi = value; else lo = value;
  }
});

test('Ultra adds its extra sprays only inside the fully modelled part', () => {
  const { model } = change(make(true));
  for (const width of [14, 39.5]) for (const hue of [.01, .25, .5, .75, .99]) {
    for (const inside of [-width / 2, 0, 35 * hue - .01, 35 * hue + .01, 35]) {
      const keep = pick => model(165, width, [165 - width - inside, 0, 0], [.2, 0, 0, 0], pick, hue)[1];
      assert.equal(keep(.2), 1);
      assert.equal(keep(-.8), +(inside >= 35 * hue));
    }
  }
});

test('the first depth pass includes pictures as soon as they can cover a dot, also in flight', () => {
  const trees = make(false), distances = Array.from({ length: 501 }, (_, i) => i * .4);
  trees.tileMesh(new Float32Array(distances.flatMap(d => [d, 0, 0, 13, 4, 0])));
  trees.arrange(0, 0);
  for (const reach of [62, 165]) for (const width of [14, 39.5]) {
    trees.band.value = width;
    trees.nearest(0, 0, 0, reach);
    const got = Array.from({ length: trees.first.instanceCount }, (_, i) => trees.first.attributes.at_.getX(i));
    assert.deepEqual(got, distances.filter(d => d > reach - width && d < 200).map(d => Math.round(d / .04)));
  }
});

// A regular screen can put exactly half the dots in each picture and still show through
// the branches. Compare the choices with themselves one or several dots away.
test('no repeating mesh while the crown changes', () => {
  const { give } = change(make(false));
  for (const [w, h] of [[1704, 786], [1600, 900]]) for (const share of [.25, .5, .75]) {
    const n = 80, a = Float64Array.from({ length: n * n }, (_, i) =>
      +give(share, 1, [w / 2 + i % n + .5, h / 2 + Math.floor(i / n) + .5], share) - share);
    let peak = 0;
    for (let y = 0; y <= 8; y++) for (let x = y ? -8 : 1; x <= 8; x++) {
      let sum = 0;
      for (let i = 8; i < n - 8; i++) for (let j = 8; j < n - 8; j++) sum += a[i * n + j] * a[(i + y) * n + j + x];
      peak = Math.max(peak, Math.abs(sum) / ((n - 16) ** 2 * share * (1 - share)));
    }
    assert.ok(peak < .35, `${w} by ${h}, share ${share}, strongest correlation ${peak}`);
  }
});
