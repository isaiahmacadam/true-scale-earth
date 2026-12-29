// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Ray, Scene, ShaderLib, Vector3 } from 'three';
import { cover } from '../src/core/cover.js';
import { U } from '../src/core/shared.js';
import { rule } from './glsl.js';

// Let the game assemble its materials and depth passes. No leaf drawings, models or renderer needed.
const hook = registerHooks({ load(url, context, next) {
  const file = next(url, context);
  if (url.endsWith('/world/across.js')) file.source = file.source.toString() + '\nexport { cards };';
  if (url.endsWith('/world/trees.js')) file.source = file.source.toString()
    .replace('import { U, patch }', 'import { U, patch as shared }')
    .replace('this.map = leafTexture()', 'this.map = new THREE.Texture()')
    .replace('VARIANTS.map(([k, s]) => model(k, s))', 'VARIANTS.map(() => ({ leaf: new THREE.BufferGeometry(), wood: new THREE.BufferGeometry(), fine: new THREE.BufferGeometry() }))')
    .replace('this.bake(renderer, models);', 'this.atlas = this.atlasN = new THREE.Texture();')
    .replace(/new Litter\((?:false)?\)/, 'null') + `
      export const hooks = new WeakMap();
      function patch(m, h) { hooks.set(m, h); return shared(m, h); }`;
  return file;
} });
const { cards } = await import('../src/world/across.js');
const { Trees, model: grow, VARIANTS, SHAPES, hooks } = await import('../src/world/trees.js');
hook.deregister();

const make = (fine, samples = 1) => new Trees({ getContext: () => ({ getParameter: () => samples }), getCurrentViewport: v => v.set(0, 0, 1600, 900) }, new Scene(), 128, fine);
function shaders(trees, material) {
  const { vertexShader, fragmentShader } = ShaderLib.standard, s = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(s);
  assert.equal(s.uniforms.uTreeNear, trees.reachU);
  assert.equal(s.uniforms.uTreeBand, trees.band);
  assert.equal(s.uniforms.uTreeMove, trees.motion);
  assert.equal(s.uniforms.uTreeRest, trees.rest);
  assert.equal(s.uniforms.uTreeShift, trees.shift);
  for (const stage of [s.vertexShader, s.fragmentShader]) assert.match(stage, /flat varying float vFade;/);
  return s;
}

// Take the actual rules for a spray, after Three's material has been patched. Wood, twigs and leaves
// must agree, and so must the first look which writes only the distance to the surface.
function change(trees) {
  const [leaf, wood, twigs] = trees.near[0].map(p => p.m), picture = trees.tileMesh(new Float32Array([0, 0, 0, 12, 4, 0]));
  const parts = [leaf, wood, twigs, leaf.children[0], picture, picture.children[0]].map(m => shaders(trees, m.material));
  const take = (text, re) => { const found = text.match(re); assert.ok(found, `missing tree rule ${re}`); return found[1]; };
  const share = parts.map(s => take(s.vertexShader, /(float treeShare\([^}]+})/));
  const near = parts.slice(0, 4).map(s => take(s.vertexShader, /#ifdef USE_INSTANCING\s+(vFade\s*=[^#]+)#else/));
  const far = parts.slice(4).map(s => {
    assert.match(s.vertexShader, /transformed\s*=\s*mid_[^;]*\*\s*show_\s*;/);
    return take(s.vertexShader, /(dn_\s*=\s*distance\([^;]+;\s*vFar\s*=[^;]+;\s*vFade\s*=[^;]+;\s*float show_\s*=[^;]+?),\s*flat_/);
  });
  const extra = s => take(s.vertexShader, /(if\s*\(pick\b[^;]+;)/);
  // No part of the tree change may read a screen position, even one relative to
  // the tree. Only inspect the tree code. The shared shadow filter uses the screen.
  for (const mesh of [leaf, wood, twigs, picture]) {
    const h = hooks.get(mesh.material);
    const text = { vertexShader: '#include <common>\n#include <shadowmap_vertex>', fragmentShader: '#include <map_fragment>\n#include <alphatest_fragment>' };
    h.after?.(text);
    for (const part of [h.vPars, h.vMain, h.vEnd, h.fPars, h.fColor, h.fNormal, text.vertexShader, text.fragmentShader]) {
      assert.doesNotMatch(part || '', /gl_FragCoord|uTreeScreen|vFoot/);
    }
  }
  const ramp = parts.map(s => take(s.fragmentShader, /(float treeDot\([^}]+})/));
  const turns = [0, 3].map(i => take(parts[i].vertexShader, /(vPick = [^;]+; if \([^;]+;)/));
  const bonus = [0, 2, 3, 4, 5].map(i => take(parts[i].vertexShader, /(float treeExtra\([^}]+})/));
  const opening = [0, 3].map(i => {
    const v = parts[i].vertexShader;
    assert.match(v, /#include <project_vertex>[^]*?vFade = take_;/);
    assert.match(v, /if \(take_(?: \* 1\.4)? <= vPick\)/);
    return take(v, /(float take_ = vFade;\s*#ifdef USE_INSTANCING[^#]+)/).replace('#ifdef USE_INSTANCING', '');
  });
  const leaving = parts.slice(4).map(s => take(s.vertexShader, /(vFade = clamp\(vFade,[^}]+})/));
  const alpha = [0, 3].map(i => take(parts[i].fragmentShader, /(float spray_ = [^\n]+)/));
  const cards = parts.slice(4).map(s => {
    assert.match(s.fragmentShader, /con \* full_\)\) \* fade_\);/);
    return take(s.fragmentShader, /(float fade_ = 1\.;\s*if \(vFade != 0\.\) {[^}]+})/);
  });
  for (const a of [near, far, share, ramp, turns, opening, leaving, bonus, alpha, cards]) assert.equal(new Set(a).size, 1, 'colour and depth must agree');
  assert.equal(extra(parts[0]), extra(parts[3]));
  const branch = take(parts[1].vertexShader, /(vBranch = [^;]+;)/);
  const woodTest = take(parts[1].fragmentShader, /(if \(vFade < 1\. && treeDot[^;]+;)/);
  const twig = take(parts[2].fragmentShader, /diffuseColor\.a \*= (treeDot\([^;]+;)/);
  const pictureAt = rule(`${ramp[4]} ${cards[0]} return fade_;`, 'vSide', 'vTall', 'wide_', 'trunk_', 'solid_', 'full_', 'vFade', 'vUp', 'base_', 'con', 'vNow', 'steep_', 'pic_', 'dense_');
  const takeUp = rule(`${bonus[0]} ${opening[0]} return take_;`, 'vFade', 'lf_', 'pick', 'cameraPosition', 'tone', 'instanceMatrix');
  const left = rule(`${bonus[0]} ${leaving[0]} return vFade;`, 'vFade', 'lf_', 'is_', 'to_');
  const gain = take(parts[2].vertexShader, /(if \(vFade > 0\. && vFade < 1\.\) {\s*vFade \+= treeExtra[^}]+})/);
  const inputs = ['uTreeNear', 'uTreeBand', 'cameraPosition', 'uTreeMove', 'uTreeRest', 'uTreeShift'];
  const model = rule(`${share[0]} float vFade; vec3 transformed = vec3(1.); ${near[0]} ${extra(parts[0])} return vec2(vFade, transformed.x);`, ...inputs, 'tone', 'pick', 'vHue');
  const card = rule(`${share[4]} float dn_, vFar, vFade; ${far[0]}; return vec3(vFar, show_, vFade);`, ...inputs, 'at');
  const start = rule(`float vPick; vec3 transformed = vec3(1.); ${turns[0]} return vec2(vPick, transformed.x);`, 'pick', 'sd_', 'take_');
  const leafAlpha = rule(`${ramp[0]} float a = 1.; ${alpha[0].replaceAll('diffuseColor.a', 'a')} return a;`, 'vFade', 'vPick', 'edge_');
  const none = [0, 0, 0, 0];
  const incoming = (f, con, up, leaf = 1) => takeUp(f, leaf, con, [0, 5.3 + up * 50, 50 * Math.sqrt(1 - up * up)], none, [none, [0, 10, 0, 0]]);
  return {
    model: (reach, width, eye, tone, pick, hue, move = [1, 1], rest = none) => model(reach, width, eye, move, rest, trees.shift.value.toArray(), tone, pick, hue),
    card: (reach, width, eye, at, move = [1, 1], rest = none) => card(reach, width, eye, move, rest, trees.shift.value.toArray(), at),
    spray: (f, pick, seed = 0, edge = 1) => {
      const [turn, show] = start(pick, seed, f), a = +leafAlpha(f, turn, edge);
      if (!show) assert.equal(a, 0, 'a spray was hidden while it still covered a sample');
      if (f * 1.4 <= turn) assert.equal(show, 0, 'an unopened spray should cost no shading');
      return a;
    },
    incoming,
    twig: rule(`${bonus[0]} ${ramp[2]} ${gain} return ${twig}`, 'vFade', 'turn'),
    wood: rule(`float vBranch; ${branch} ${ramp[1]} ${woodTest} return true;`, 'turn', 'vFade'),
    bark: (side, h, w, trunk, solid, full, f, up = 0, base = .3) => +pictureAt(side, h, w, trunk, solid, full, left(f, full, [0], [0, 0]), up, base, 0, [full, 0], 0, [0, 0, 0, 1], 0),
    picture: (f, con = 0, up = 0, leaf = 1, opacity = .7, steep = 0, height = .8, side = 0, dense = 0, bloom = 0) =>
      +pictureAt(side / 3, 12, 4, 0, (1 - leaf) * opacity, leaf, left(f, leaf, [con], [0, up]), height, .3, con, [leaf, bloom], steep, [0, 0, 0, opacity], dense),
  };
}

for (const [fine, samples, name] of [[false, 1, 'one sample'], [false, 4, 'four phone samples'], [true, 4, 'four desktop samples']]) {
  test(`the sprays gain the cover given up by the picture with ${name}`, () => {
    const { model, card, spray, twig, picture, incoming } = change(make(fine, samples)), root = [15, 8, -6], tone = [.3, ...root];
    // At a spray's turn the one-sample version gives the tie to the picture.
    // With more samples a whole opaque spray is half there, its edges even less.
    assert.equal(spray(.5, .5), samples === 1 ? 0 : .5);
    assert.equal(spray(.5, .5, .5), 1, 'another tree starts with different sprays');
    assert.equal(spray(.5, .5, 0, .25), samples === 1 ? 0 : .14);
    for (const [reach, width] of [[26.04, 14], [62, 14], [62, 39.5], [165, 39.5], [280, 64]]) {
      for (let i = -1; i <= 33; i++) {
        const share = i / 32, d = reach - width * share, eye = [15, 8 + d, -6], where = `${d} m, reach ${reach} m, width ${width} m`;
        const [fade, solid] = model(reach, width, eye, tone, .3, .7), [far, show, other] = card(reach, width, eye, root);
        assert.ok(Math.abs(fade - share) < 1e-10 && Math.abs(far - d) < 1e-10, where);
        assert.equal(solid, +(share > 0), where);
        assert.equal(other, fade, where);
        assert.equal(show, +(share < 1), where);
        const left = picture(other), right = incoming(fade, 0, 0), f = Math.max(0, Math.min(1, fade));
        const extra = f * (1 - f) * .4;
        assert.ok(Math.abs(left - (1 - f + extra)) < 1e-10);
        assert.ok(Math.abs(twig(fade, .5) - (f + f * (1 - f) * .3 * Math.min(1, f / .35))) < 1e-10);
        let count = 0, soft = 0;
        for (let j = 0; j < 256; j++) {
          const pick = (j + .5) / 256, a = spray(right, pick, .3);
          assert.equal(a, spray(right, pick + 1, .3), 'needles use the same turn');
          if (samples === 1) assert.ok(a === 0 || a === 1);
          count += a;
          if (a > 0 && a < 1) soft++;
        }
        if (share === .5 && samples > 1) assert.ok(soft > 60 && soft < 110, 'only the sprays near their turn should be soft');
        assert.ok(Math.abs(count / 256 - f - extra) < .03, `${where}, model took ${count} of 256 sprays`);
        assert.ok(Math.abs(count / 256 + left - 1 - 2 * extra) < .03, where);
      }
    }
  });
}

test('the sprays and the edges of the picture get the same overlap and keep the ends fixed at every angle', () => {
  const { incoming, picture, twig } = change(make(true));
  for (const leaf of [0, .5, 1]) for (const con of [0, 1]) for (const degrees of [0, 40, 60, 82, 90]) {
    const up = Math.sin(degrees * Math.PI / 180);
    let last = 0, left = 1;
    for (let i = 0; i <= 64; i++) {
      const f = i / 64, a = incoming(f, con, up, leaf), b = picture(f, con, up, leaf);
      assert.ok(last <= a && a <= 1 && left >= b && b >= 0);
      assert.ok(Math.abs(a - f - (b - (1 - f))) < 1e-10);
      if (!con && !leaf) assert.ok(Math.abs(twig(f, .5) - a) < 1e-10);
      if (i === 0 || i === 64) assert.deepEqual([a, b], [f, 1 - f]);
      if (i % 16 === 0 && degrees === 0 && leaf === 1) assert.ok(Math.abs((a - f) - f * (1 - f) * (con ? .6 : .4)) < 1e-10);
      if (degrees === 60 && con && i === 32) assert.ok(a > .55 && a < .57);
      if (degrees >= 82 && con) assert.ok(a - f < .001);
      if (!con && leaf === 1) assert.ok(Math.abs(a - f - f * (1 - f) * .4) < 1e-10);
      last = a; left = b;
    }
  }
});

test('a leafy picture keeps its dense middle while the first sprays arrive', () => {
  for (const [fine, samples] of [[false, 1], [false, 4], [true, 4]]) {
    const { picture } = change(make(fine, samples));
    for (const con of [0, 1]) for (const leaf of [0, .5, 1]) for (const steep of [0, 1]) {
      let previous = 1;
      for (let i = 0; i <= 100; i++) {
        const f = i / 100, at = opacity => picture(f, con, steep, leaf, opacity, steep);
        const edge = at(.7), middle = at(.95);
        assert.ok(edge <= middle && middle <= previous && middle >= 0);
        assert.ok(Math.abs(at(.825) - (edge + middle) / 2) < 1e-10);
        if (con || !leaf) assert.equal(middle, edge);
        else {
          const held = Math.min(1, edge / .6);
          assert.ok(Math.abs(middle - edge - (held - edge) * leaf * (steep ? .25 : 1)) < 1e-10);
          if (!steep && leaf === 1 && f <= .5) assert.equal(middle, 1, `gap at ${i}%`);
        }
        previous = middle;
      }
      assert.equal(previous, 0);
    }
  }
});

// Two points on the same ray can be many metres apart. At the change their depths must be close
// to the picture without swapping order. Test the clip correction for both depth conventions.
test('the model takes on depth as the picture goes away', () => {
  for (const fine of [false, true]) {
    const trees = make(fine), [leaves, wood, twigs] = trees.near[0].map(p => p.m);
    const pieces = [leaves, leaves.children[0], wood, twigs].map(m => {
      const { vertexShader } = shaders(trees, m.material);
      return vertexShader.match(/#include <project_vertex>\s*#ifdef USE_INSTANCING\s*(if \(vFade [^#]+)#endif/)?.[1];
    });
    assert.equal(new Set(pieces).size, 1);
    if (!fine) { assert.equal(pieces[0], undefined); continue; }
    assert.ok(pieces[0]);
    const place = rule(`${pieces[0]} return gl_Position;`, 'vFade', 'gl_Position', 'projectionMatrix', 'cameraPosition', 'tone', 'instanceMatrix', 'vW', 'bend_');
    // An eye under the crown must not push the boughs through the camera.
    const clip = [.1, .2, .3, 1];
    assert.deepEqual(place(.5, clip.slice(), [[], [], [0, 0, 0, -1], [0, 0, .1]], [0, 1.7, 1], [.2, 0, 0, 0], [[4, 0, 0], [0, 13, 0]], [1, 4, -.5], [0, 0]), clip);
    for (const [kind] of VARIANTS) for (const angle of [0, 40, 82]) for (const b of [-.2, .1]) {
      const r = 4, h = r * SHAPES[kind].tall, mid = .53 * h;
      const height = angle ? mid : 1.7, camera = [0, height + 55 * Math.sin(angle * Math.PI / 180), 55 * Math.cos(angle * Math.PI / 180)];
      const at = (f, d, wind = 0) => {
        const point = [0, camera[1] + (height - camera[1]) * d / 55, camera[2] * (1 - d / 55)];
        const [x, y, z, w] = place(f, [.1, .2, b, d], [[], [], [0, 0, 0, -1], [0, 0, b]], camera, [.2, 0, 0, 0], [[r, 0, 0], [0, h, 0]], point, [0, wind]);
        assert.deepEqual([x, y, w], [.1, .2, d]);
        return b * d / z;
      };
      const plane = 55 - .18 * r * SHAPES[kind].pic;
      // The dense picture still covers every sample for the first half of the
      // change. The front sprays must already pass its depth test as they open,
      // or the whole crown can appear together when the picture lets go.
      for (const f of [1 / 6, 2 / 6, 3 / 6]) for (const wind of angle ? [0] : [0, -.08, .08]) {
        const front = at(f, 55 - .5 * r - .25 * wind, wind), card = plane - .5 * wind;
        assert.ok(front < card - .001 * r, `kind ${kind}, ${angle}°, wind ${wind}, share ${f}: front at ${front} m, picture at ${card} m`);
      }
      for (const d of [52, 58]) {
        assert.ok(Math.abs(at(.5, d) - plane) < .16, `kind ${kind}, ${angle}°, ${d} m`);
        assert.ok(Math.abs(at(1, d) - d) < 1e-6);
        assert.ok(Math.abs(at(.85, d) - d) < Math.abs(at(.5, d) - d));
      }
      for (const f of [.01, .25, .5, .75, .99, 1]) assert.ok(at(f, 58) - at(f, 52) > .03, `kind ${kind}, ${angle}°, share ${f} lost the space between leaves`);
    }
  }
});

// Open conifers have a wide picture for their lowest boughs. Most of their
// sprays are much closer to the trunk. Count the actual centres in front of
// the trunk that can pass the picture's depth test halfway through the change.
test('the picture lets the front sprays of an open conifer through', () => {
  for (const fine of [false, true]) {
    const trees = make(fine), { vertexShader, uniforms } = shaders(trees, trees.farMat);
    const shift = vertexShader.match(/to_ \* dim\.x \* ([^;]+?)\) \* show_/)[1];
    assert.ok(shaders(trees, cover(trees.farMat)).vertexShader.includes(`to_ * dim.x * ${shift}) * show_`));
    const offset = rule(`return ${shift};`, 'is_');
    for (const [i, [kind, seed]] of VARIANTS.entries()) {
      const shape = SHAPES[kind], part = offset(uniforms.uKind.value[i * 3].toArray());
      if (!fine || !shape.needles || shape.dense || shape.old) { assert.equal(part, .18); continue; }
      const leaf = shaders(trees, trees.near[i][0].m.material).vertexShader;
      const depth = leaf.match(/#include <project_vertex>\s*#ifdef USE_INSTANCING\s*(if \(vFade [^#]+)#endif/)[1];
      const place = rule(`${depth} return gl_Position.z;`, 'vFade', 'gl_Position', 'projectionMatrix', 'cameraPosition', 'tone', 'instanceMatrix', 'vW', 'bend_');
      const p = grow(kind, seed).leaf.attributes.position;
      for (const [r, h] of [[4, 4 * shape.tall], [3.05, 15.8]]) {
        const plane = 55 - part * r * shape.pic;
        const at = z => .1 * (55 - z) / place(.5, [0, 0, .1, 55 - z], [[], [], [0, 0, 0, -1], [0, 0, .1]], [0, 1.7, 55], [0, 0, 0, 0], [[r, 0, 0], [0, h, 0]], [0, 1.7, z], [0, 0]);
        for (const z of [-3, 3]) assert.ok(Math.abs(at(z) - plane) < .16);
        for (const side of [-1, 1]) {
          let front = 0, pass = 0;
          for (let j = 0; j < p.count; j += 4) {
            const z = side * r * (p.getZ(j) + p.getZ(j + 1) + p.getZ(j + 2) + p.getZ(j + 3)) / 4;
            if (z > 0) { front++; if (at(z) < plane) pass++; }
          }
          assert.ok(front > 0 && pass >= .95 * front, `conifer ${seed}, ${h} m, side ${side}, ${pass}/${front} in front`);
        }
      }
    }
  }
});

test('extra cover stays inside the crown and leaves smoothly with the picture', () => {
  const { picture } = change(make(true));
  for (const [kind, seed] of VARIANTS) for (const up of [0, .65, 1]) for (const leaf of [0, .5, 1]) {
    const shape = SHAPES[kind], con = +!!shape.needles, dense = +!!shape.dense;
    const at = (f, x, y = .5) => picture(f, con, up, leaf, .65, Math.max(0, (up - .5) * 2), y, x, dense);
    for (const x of [0, .5, .8]) {
      let last = 1;
      for (let i = 0; i <= 100; i++) {
        const f = i / 100, mid = at(f, x), edge = at(f, 1);
        assert.equal(edge, at(f, 0, .8));
        assert.ok(mid >= edge && mid <= last && last - mid < .04, `${kind}/${seed} at ${i}%`);
        if (i === 0 || i === 100) assert.equal(mid, 1 - f);
        last = mid;
      }
    }
    if (leaf === 1 && con) {
      assert.ok(at(.4, 0) - at(.4, 1) > .1);
      assert.ok(at(.5, 0) - at(.5, 1) > (dense ? .2 : .15));
      assert.ok(at(.4, 0) > at(.4, .25) && at(.4, .25) > at(.4, .5));
    }
    if (leaf === 1 && !con && up === 1) assert.ok(at(.4, 0) > at(.4, 1));
    if (!leaf) {
      assert.ok(at(.25, 0) > at(.25, 1));
      assert.equal(at(.5, 0), at(.5, 1));
      if (!con) {
        const blossom = x => picture(.5, con, up, leaf, .65, 0, .5, x, dense, .45);
        assert.ok(blossom(0) > blossom(1));
        assert.equal(blossom(1), at(.5, 1));
      }
    }
  }
});

function shadowSample(trees) {
  const { vertexShader, uniforms } = shaders(trees, trees.farMat);
  const veil = vertexShader.match(/float veiled\(\)[^}]+}/)[0];
  const [, setup, shift] = vertexShader.match(/NUM_SUN_LIGHT_SHADOWS > 0\s*([^#]*)vSunShadowWorldPosition.xyz \+= ([^;]+);/);
  const offset = rule(`${veil} ${setup} return ${shift};`, 'uSun', 'uCover', 'is_', 'to_', 'dim', 'uKind', 'i_', 'dn_', 'uTreeCast');
  const forms = uniforms.uKind.value.map(v => v.toArray());
  return (index, direction, cloud, eye, size, distance) =>
    offset(direction, cloud, forms[index * 3], eye, [size], forms, index, distance, uniforms.uTreeCast?.value);
}

// Under closed clouds the light comes from overhead. Looking for shade towards
// the hidden sun can put the sample in a gap between trees.
test('the picture samples shade at the crown under cloud and below tall branches', () => {
  const offset = shadowSample(make(true));
  for (const [index, [kind]] of VARIANTS.entries()) for (const direction of [[.6, .8, 0], [0, .8, -.6]]) {
    const con = +!!SHAPES[kind].needles, size = 5, front = [0, 0, 1];
    const at = (cloud, distance = 150, eye = front) => offset(index, direction, cloud, eye, size, distance);
    const clear = at(.3), dull = at(.86), between = at(.8);
    for (let i = 0; i < 3; i++) {
      const reach = direction[i] * (con ? 1.9 : 1.1) * size;
      assert.ok(Math.abs(clear[i] - front[i] - reach) < 1e-6);
      assert.ok(Math.abs(dull[i] - front[i]) < 1e-6, `kind ${kind}, cloud moved the sample by ${dull[i] - front[i]} m`);
      if (reach) assert.ok((between[i] - dull[i]) * (clear[i] - between[i]) > 0);
      const near = at(.3, 55)[i], high = at(.3, 55, [0, 1, 0])[i];
      assert.ok(Math.abs(near - (kind === 1 || kind === 2 ? dull[i] : clear[i])) < 1e-6);
      assert.ok(Math.abs(at(.3, 91)[i] - (near + clear[i]) / 2) < 1e-6);
      assert.ok(Math.abs(high - (i === 1 ? 1 : 0) - reach) < 1e-6);
      assert.equal(at(.86, 42)[i], dull[i]);
    }
  }
});

// Only a high sun can take the usual sample over the lower branches.
test('the shade sample moves into tall crowns only as the sun climbs', () => {
  const trees = make(true), sample = shadowSample(trees);
  for (const [i, [kind]] of VARIANTS.entries()) {
    if (kind !== 1 && kind !== 2) continue;
    const usual = SHAPES[kind].needles ? 1.9 : 1.1;
    for (const [up, high] of [[.2, 0], [.45, 0], [.5375, .15625], [.625, .5], [.8, 1], [.95, 1]]) {
      const sun = [Math.sqrt(1 - up * up), up, 0];
      const along = d => sample(i, sun, .3, [0, 0, 1], 1, d)[1] / up;
      trees.reach = 1;
      assert.ok(Math.abs(along(55) - usual * (1 - high)) < 1e-6);
      trees.reach = .8; trees.shade.inner.value.w = 48;
      assert.ok(Math.abs(along(48) - Math.max(usual, 1.4 + .8 * high)) < 1e-6);
    }
  }
});

test('on Medium the picture takes on the shade of the middle leaves before the model arrives', () => {
  const trees = make(true, 4), { vertexShader, uniforms } = shaders(trees, trees.farMat);
  const veil = vertexShader.match(/float veiled\(\)[^}]+}/)[0];
  const [, setup, shade] = vertexShader.match(/NUM_SUN_LIGHT_SHADOWS > 0\s*([^#]*)vSunShadowWorldPosition.xyz \+= [^;]+;([^#]*)#endif/);
  const light = rule(`${veil} ${setup} ${shade} return vLit.w;`, 'uSun', 'uCover', 'is_', 'to_', 'uKind', 'i_', 'dn_', 'uTreeCast', 'vLit', 'lf_', 'show_', 'uSoft');
  const forms = uniforms.uKind.value.map(v => v.toArray()), sun = [Math.sqrt(1 - .85 ** 2), .85, 0];
  for (const [i, [kind]] of VARIANTS.entries()) {
    trees.reach = .8; trees.shade.inner.value.w = 48;
    const at = (d, facing = -1, { up = 0, cloud = .3, through = 1, leaf = 1, soft = .42, direction = sun } = {}) =>
      light(direction, cloud, forms[i * 3], [facing * Math.sqrt(1 - up * up), up, Math.sqrt((1 - facing ** 2) * (1 - up ** 2))], forms, i, d, uniforms.uTreeCast.value, [1, 1, 1, through], leaf, 1, soft);
    if (kind !== 1 && kind !== 2) { assert.equal(at(43), 1); continue; }
    // Fraction with a clear ray to a 58 degree sun. First visible leaf in the
    // central third, six turns per model, looking with, across and into the light.
    const seen = kind === 2 ? [.66, .33, .12] : [.40, .31, .19];
    // At speed the model already shades the picture. Fraction of the middle
    // strip still in sun at 38, 39, 40, 41 and 42 m, from the same rays.
    const clear = kind === 2 ? [[.68, .89, 1, 1, 1], [.39, .53, .83, .99, 1], [.15, .25, .50, .83, 1]]
      : [[.92, 1, 1, 1, 1], [.80, .91, 1, 1, 1], [.28, .30, .61, 1, 1]];
    for (const [j, facing] of [1, 0, -1].entries()) {
      const end = at(45, facing);
      assert.ok(Math.abs(end - seen[j]) < .02, `${kind} at ${facing} kept ${end} of the sun`);
      assert.equal(at(62, facing), 1);
      for (let n = 1; n <= 90; n++) {
        const d = 62 - .23 * n, step = at(d + .23, facing) - at(d, facing);
        assert.ok(step >= -1e-6 && step < .019, `${kind} at ${d} m changed by ${step}`);
      }
      for (const back of [3, 0]) {
        trees.back = back;
        for (const [n, share] of clear[j].entries()) {
          const d = 38 + n - back, kept = share * at(d, facing);
          assert.ok(Math.abs(kept - seen[j]) < .075, `${kind} at ${facing}, ${d} m kept ${kept} of the sun`);
        }
        assert.equal(at(30 - back, facing), at(38 - back, facing));
      }
      if (kind === 2) assert.equal(at(38, facing), 1);
    }
    for (const option of [{ cloud: .86 }, { up: .5 }, { up: 1 }, { leaf: 0 }, { soft: 0 }, { direction: [.8, 0, .6] }]) assert.equal(at(43, -1, option), 1);
    assert.equal(at(43, -1, { through: .1 }), .1);
    trees.reach = 1;
    assert.equal(at(54), 1);
  }
  const phone = make(false);
  assert.doesNotMatch(shaders(phone, phone.farMat).vertexShader, /vLit\.w\s*[*]?=/);
});

// Run the shadow card's corners in world space with the sun in the yz plane.
function shadowCard(trees, coordinates = false) {
  const { vertexShader } = trees.shade.dark;
  const crowns = vertexShader.match(/vec3\[\]\((.*)\);/)[1].match(/vec3\([^)]+\)/g).map(s => rule(`return ${s};`)());
  const body = vertexShader.slice(vertexShader.indexOf('vec3 crown ='), vertexShader.indexOf('bool away')).replace(/\bL\b/g, 'light');
  const uv = vertexShader.match(/float x = position\.x[^;]+; vAt = [^;]+;/)[0];
  const world = vertexShader.match(/viewMatrix \* vec4\(([^,]+), 1\.\)/)[1];
  const corner = rule(`float vHigh, vThick; vec2 vAt; ${body} ${uv} return ${coordinates ? 'vec4(vAt, vHigh, vThick)' : world};`,
    'int', 'crowns', 'light', 'S', 'V', 'position', 'at', 'dim');
  return (i, x, row, seed, sun) => {
    const { pic, tall } = SHAPES[VARIANTS[i][0]];
    return corner(Math.trunc, crowns, sun, [1, 0, 0], [0, sun[2], -sun[1]], [x, row, 0], [0, 0, 0, tall], [pic, i, seed]);
  };
}

test('each shadow uses its own crown base and column and cuts the gaps between bare twigs', () => {
  const trees = make(true), at = shadowCard(trees, true), { fragmentShader } = trees.shade.dark;
  const cut = rule(fragmentShader.split('void main(){')[1].split('gl_FragColor')[0] + 'return true;',
    'vAt', 'vNow', 'vHigh', 'vThick', 'uTrees', 'uClusters', 'texture2D');
  for (const [i, [kind]] of VARIANTS.entries()) {
    const shape = SHAPES[kind], open = shape.needles && !shape.dense;
    const [u, v, high, thick] = at(i, -1, 2, 0, [0, 1, 0]);
    assert.equal(u, i / VARIANTS.length);
    assert.equal(at(i, -1, 2, .04, [0, 1, 0])[0], (i + 1) / VARIANTS.length);
    assert.equal(high, +!!open);
    assert.equal(v, open ? .5 : ((shape.skirt ?? shape.base) + .08) / 1.22);
    const twig = alpha => cut([u, v], [0, 0], high, thick, 1, 0, (map, [x, y]) =>
      [0, 0, 0, map && x === u && Math.abs(y - (v + 1) / 3) < 1e-6 ? alpha : 0]);
    const edge = .5 / (.9 * (open ? 1.25 : 1));
    assert.equal(twig(edge - .001), false);
    assert.equal(twig(edge + .001), true);
  }
});

// Three copies the blended twigs' zero alpha test to the depth material.
// The model must still leave the gaps between twigs open to the sun.
test('bare twigs on the model cast a shadow only where the texture covers them', () => {
  const twigs = make(true).near[0][2].m, depth = twigs.customDepthMaterial;
  assert.equal(depth.map, twigs.material.map);
  const shader = { ...ShaderLib.depth, uniforms: {} };
  depth.onBeforeCompile(shader);
  const cut = shader.fragmentShader.match(/#include <alphamap_fragment>([^]*?)#include <alphahash_fragment>/)[1];
  const casts = rule(`${cut} return true;`, 'diffuseColor', 'alphaTest');
  for (const alpha of [0, .399, .4, 1]) assert.equal(casts([1, 1, 1, alpha], 0), alpha >= .4);
});

// Aim at the sun through the middle of the picture. Even if the samples move
// smoothly they can fall into shadow at once when the caster changes. Count
// whole triangles on both sides, so even holes in the texture cannot help.
test('a picture stays out of its own shadow when the model starts casting', () => {
  const trees = make(false), sample = shadowSample(trees), card = shadowCard(trees), ray = new Ray(), hit = new Vector3();
  const { attributes: { position }, index: sheet } = trees.shade.g;
  const city = { version: 1, near: () => [] };
  Object.assign(trees, { city, fall() {} });
  for (const [i, [kind, seed]] of VARIANTS.entries()) {
    if (kind !== 1 && kind !== 2) continue;
    const { pic, tall } = SHAPES[kind], { attributes, index } = grow(kind, seed).leaf;
    const corners = Array.from({ length: attributes.position.count }, (_, j) => {
      const p = new Vector3().fromBufferAttribute(attributes.position, j); p.y *= tall; return p;
    });
    const sprays = Array.from(index.array, j => corners[j]);
    for (const reach of [.42, .53, .8]) {
      trees.reach = reach; city.version++; trees.update(0, 0, 0);
      const line = trees.shade.inner.value.w;
      assert.equal(line, Math.min(48, 62 * reach + 5));
      for (const up of [.2, .85]) {
        ray.direction.set(0, up, Math.sqrt(1 - up * up));
        const sun = ray.direction.toArray(), at = d => new Vector3(...sample(i, sun, .3, [0, 0, -1], pic, d));
        const flat = Array.from(sheet.array, j => new Vector3(...card(i, position.getX(j), position.getY(j), 0, sun)));
        let last = at(line + 1);
        for (let j = 1; j <= 110; j++) {
          const shift = at(line + 1 - j / 10);
          assert.ok(shift.distanceTo(last) < .08 * pic, 'the sample must move smoothly');
          last = shift;
        }
        // Cover the five metres kept ready for travel and a late list in flight.
        for (const lag of [0, 5, 11]) for (const side of [-.01, .01]) {
          trees.back = Math.max(0, lag - 5);
          const d = line - lag + side;
          const tris = side > 0 ? flat : sprays, shift = at(d);
          let shaded = 0;
          for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
            ray.origin.set(x * .1, (.53 + .04 * y) * tall, -.18 * pic).add(shift);
            for (let t = 0; t < tris.length; t += 3) {
              if (ray.intersectTriangle(tris[t], tris[t + 1], tris[t + 2], false, hit)) { shaded++; break; }
            }
          }
          assert.ok(shaded <= 1, `${kind}/${seed}, reach ${reach}, sun ${up}, ${d} m, ${shaded}/49 in shade`);
        }
        trees.back = 0;
      }
    }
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

// vFade uses the root and season of one tree. Its only inputs that vary within the
// model are pick (also vPick) and turn (vBranch on wood, fade on twigs and buds).
test('every corner of a tree triangle gives the same choice, even at a fork', () => {
  const trees = make(true), card = trees.tileMesh(new Float32Array([0, 0, 0, 12, 4, 0])).geometry;
  for (const key of ['at_', 'dim_']) assert.ok(card.attributes[key].isInstancedBufferAttribute);
  for (const pool of trees.near.flat()) assert.ok(pool.m.geometry.attributes.tone.isInstancedBufferAttribute);
  // All levels share these meshes. Ultra can add sprays to the ordinary model.
  for (const [kind, seed] of VARIANTS) for (const sprays of [undefined, 900]) {
    const { leaf, wood, fine } = grow(kind, seed, sprays);
    for (const g of [leaf, wood, fine].filter(Boolean)) {
      const { index, attributes } = g, key = g === leaf ? 'pick' : 'turn', value = attributes[key];
      assert.ok(index.count > 0 && index.count % 3 === 0);
      assert.equal(value.count, attributes.position.count);
      for (let i = 0; i < index.count; i += 3) {
        const a = value.getX(index.getX(i));
        if (!Number.isFinite(a) || a !== value.getX(index.getX(i + 1)) || a !== value.getX(index.getX(i + 2))) {
          assert.fail(`tree ${kind}/${seed}, ${key} differs on triangle ${i / 3}`);
        }
      }
    }
  }
});

test('all four corners of each real spray change together, without a screen pattern', () => {
  const hard = change(make(false)), soft = change(make(true));
  for (const [kind, seed] of VARIANTS) {
    const { pick } = grow(kind, seed).leaf.attributes;
    const turns = new Set(), count = new Uint32Array(33);
    for (let i = 0; i < pick.count; i += 4) {
      const p = pick.getX(i);
      for (let j = 1; j < 4; j++) assert.equal(pick.getX(i + j), p);
      let last = 0, turn = 0;
      for (let k = 0; k <= 32; k++) {
        const f = k / 32, value = soft.spray(f, p);
        assert.ok(value >= last && value <= 1);
        assert.ok(soft.spray(f, p, 0, .5) <= value, 'a leaf edge cannot be denser than its middle');
        const on = hard.spray(f, p);
        if (!turn && on) turn = k;
        assert.equal(on, +!!turn);
        count[k] += on;
        last = value;
      }
      assert.equal(last, 1);
      assert.ok(turn);
      turns.add(turn);
    }
    for (let k = 0; k <= 32; k++) assert.ok(Math.abs(count[k] / (pick.count / 4) - k / 32) < .09, `${kind}/${seed}, step ${k}`);
    assert.ok(turns.size >= 30, `${kind}/${seed} used ${turns.size} of 32 intervals`);
  }
});

// Let the real clock and both vertex programs carry the eye past one tree.
function ride(reach, fps, paused = false) {
  const trees = make(reach >= 49), { model, card, wood, bark } = change(trees);
  Object.assign(trees, { stocked: trees.near, level: trees.reach, edge: reach, ready: reach + 5, up: 2 });
  let time = 0, eye = [0, 2, -4];
  const move = (x, up = 2) => {
    trees.at = [x, 4]; trees.up = up; eye = [x, up, -4];
    if (paused) trees.pausedStep = 1 / fps; else U.uTime.value = time++ / fps;
    trees.within(x, 4, up);
  };
  const at = x => {
    const width = trees.band.value, motion = trees.motion.value.toArray(), rest = trees.rest.value.toArray(), root = [x, 2, -4];
    const [f, solid] = model(reach, width, eye, [.5, ...root], .3, .7, motion, rest);
    const [, show, other] = card(reach, width, eye, root, motion, rest);
    assert.equal(other, f);
    assert.equal(solid, +(f > 0)); assert.equal(show, +(f < 1));
    assert.equal(+wood(0, f) + bark(0, 12, 3, 1, 0, 1, other), 1);
    return Math.max(0, Math.min(1, f));
  };
  return { trees, move, at };
}

test('a free camera crosses the line gradually even with the world paused', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /function step\(dt\) {\s*trees\.pausedStep = paused \? dt : 0;/);
  const before = U.uTime.value;
  try {
    for (const fps of [20, 30, 60]) {
      const cross = paused => {
        const { move, at } = ride(62, fps, paused), views = [];
        for (let i = -fps; i <= fps; i++) { move(7 * i / fps); views.push(at(55)); }
        return views;
      };
      const moving = cross(false), still = cross(true);
      assert.ok(still.filter(f => f > 0 && f < 1).length >= fps / 5 - 1);
      assert.ok(still.every((f, i) => Math.abs(f - moving[i]) < 1e-8));
    }
  } finally { U.uTime.value = before; }
});

test('the change takes a fifth of a second either way, from walking to flying', () => {
  const before = U.uTime.value;
  try {
    for (const fps of [20, 60]) for (const reach of [26.04, 32.86, 49.6, 62, 165]) {
      for (const kmh of [6, 25, 40, 92, 200]) for (const way of [-1, 1]) {
        const { move, at } = ride(reach, fps), speed = kmh / 3.6;
        const band = Math.min(Math.max(14, speed / 2), Math.max(14, reach - 13), .7 * reach);
        const middle = reach - band / 2 + way * .06;
        // Approach on the ground and recede overhead. At 200 km/h there must
        // still be four steps at 20 pictures a second and twelve at 60.
        for (let i = -2 * fps; i <= fps / 5; i++) {
          const d = middle + way * speed * i / fps;
          if (way < 0) move(d); else move(0, 2 + d);
          if (i >= -fps / 5) {
            const want = Math.min(1, Math.max(0, .5 - way * 5 * i / fps));
            assert.ok(Math.abs(at(0) - want) < .0001, `${kmh} km/h at ${fps}, reach ${reach}, frame ${i}`);
          }
        }
      }
    }
  } finally { U.uTime.value = before; }
});

test('small reversals across the trunk change cannot make it flicker', () => {
  const before = U.uTime.value;
  try {
    for (const fps of [20, 60]) {
      const { move, at } = ride(26.04, fps), x = 26.04 - 7 + .15 / 3 - .06 - .0001;
      for (let i = fps; i >= 0; i--) move(x + i / fps);
      const held = at(0);
      assert.ok(held > .35 && held < .351);
      for (let i = 0; i < fps; i++) {
        move(x + (i % 2 ? 0 : .02));
        assert.ok(Math.abs(at(0) - held) < 1e-8);
      }
      for (let i = 1; i <= fps; i++) move(x + i / fps);
      assert.equal(at(0), 0);
    }
  } finally { U.uTime.value = before; }
});

test('the whole tree settles within half a second and stays put at the boundary', () => {
  const before = U.uTime.value;
  try {
    for (const [reach, speed] of [[26.04, 6 / 3.6], [26.04, 30 / 3.6], [62, 92 / 3.6], [165, 200 / 3.6], [165, 79]]) for (const fps of [10, 17, 20, 60]) {
      const { trees, move, at } = ride(reach, fps);
      const whole = () => {
        for (let i = 0; i <= 64; i++) assert.equal(at(reach - 14 * i / 64), +(i >= 32));
      };
      whole();
      for (let i = 2 * fps; i >= 0; i--) move(-speed * i / fps);
      const middle = reach - trees.band.value / 2, span = Math.max(1 / 3, speed / 5);
      for (const f of [.05, .25, .5, .75, .95]) {
        const x = Math.round((middle + (.5 - f) * span - .06) * 25) / 25;
        assert.ok(Math.abs(at(x) - Math.max(0, Math.min(1, .5 + (middle - x - .06) / span))) < .0001);
      }
      let last = at(middle);
      for (let i = 0; i < Math.ceil(fps / 2); i++) {
        move(0); const now = at(middle);
        assert.ok(now >= last - 1e-8 && now - last < 4 / fps, JSON.stringify({ fps, speed, i, last, now, middle })); last = now;
      }
      whole();
      for (let i = 0; i < 6; i++) { move(i % 2 ? .02 : -.02); whole(); }
      move(-.08); assert.ok(at(reach - 7) > .7, 'the first step away keeps the old choice');
      for (let i = 0; i <= fps; i++) move(-.08);
      assert.equal(at(reach - 7), 0, 'a short tap ends with a complete tree too');
    }
  } finally { U.uTime.value = before; }
});

test('the last digit of the tile origin cannot split a moving or resting trunk', () => {
  const trees = make(false), { model, card } = change(trees), move = trees.motion.value.toArray();
  const moving = [42, 1], near = [2299.95, 12, -1700];
  const [a] = model(62, 14, near, [.3, 2355.0001, 12, -1700], .3, .5, moving);
  const [, , b] = card(62, 14, near, [2354.9999, 12, -1700], moving);
  assert.ok(Math.abs(a - .35) < 1e-8);
  assert.equal(a, b);
  for (const rest of [[0, 0, 0, 0], [2300, 12, -1700, 55]]) {
    const eye = [2300, 12, -1700];
    const [f, solid] = model(62, 14, eye, [.3, 2355.0001, 12, -1700], .3, .5, move, rest);
    const [, show, other] = card(62, 14, eye, [2354.9999, 12, -1700], move, rest);
    assert.deepEqual([f, solid, show, other], [1, 1, 0, 1]);
  }
});

test('the trunk changes as a piece on every tree, in leaf and bare', () => {
  const { wood, bark } = change(make(false));
  for (const [kind, seed] of VARIANTS) {
    const { index, attributes } = grow(kind, seed).wood, { position: p, grain } = attributes, h = SHAPES[kind].tall;
    // The trunk is the first connected pipe, followed by separate limbs.
    let end = 0;
    for (let i = 0; i < index.count && index.getX(i) <= end; i += 3) end = Math.max(end, index.getX(i), index.getX(i + 1), index.getX(i + 2));
    assert.ok(end > 0);
    for (let i = 0; i < p.count; i++) {
      const side = Math.hypot(p.getX(i), p.getZ(i)) * 1.6 / h, width = grain.getW(i);
      if (i > end) {
        assert.ok(width < .029);
        assert.ok(attributes.turn.getX(i) > .35);
        assert.equal(wood(attributes.turn.getX(i), .35), false);
        assert.equal(wood(attributes.turn.getX(i), .92), true);
        continue;
      }
      assert.ok(width >= .038);
      assert.equal(attributes.turn.getX(i), 0);
      for (const share of [.1, .35, .35 + Number.EPSILON, .36, .5, .9]) {
        const solid = wood(attributes.turn.getX(i), share);
        assert.equal(solid, share > .35, `trunk ${kind}/${seed} at ${i}`);
        assert.equal(+solid + bark(side, h, 1, 1, 0, 1, share), 1);
        assert.equal(+solid + bark(side, h, 1, 0, 1, 0, share), 1);
      }
    }
  }
});

test('only the exposed trunk switches at once, even directly below the bare crown', () => {
  const { bark, picture } = change(make(false));
  for (const s of SHAPES) {
    const base = s.skirt ?? s.base;
    for (const f of [.25, .35, .351, .5, .75]) for (const trunk of [0, 1]) {
      assert.equal(bark(0, s.tall, 1, trunk, 1, 0, f, base - .01, base), +(f <= .35));
      assert.equal(bark(0, s.tall, 1, trunk, 1, 0, f, base + .01, base), picture(f, 0, 0, 0));
    }
  }
});

test('bare limbs stay whole and share the change by area, with the trunk always first', () => {
  const { wood, twig } = change(make(true));
  for (const [kind, seed] of VARIANTS) {
    const { wood: trunk, fine } = grow(kind, seed), h = SHAPES[kind].tall;
    for (const g of [trunk, fine].filter(Boolean)) {
      const { index, attributes: { turn, position: p } } = g;
      let total = 0, middle = 0;
      assert.equal(turn.count, p.count);
      const phases = new Set();
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2), t = turn.getX(a);
        assert.equal(turn.getX(b), t);
        assert.equal(turn.getX(c), t);
        phases.add(t);
        if (g === fine || !t) continue;
        // Project each triangle onto vertical planes, averaged over all directions.
        const edge = j => [p.getX(j) - p.getX(a), h * (p.getY(j) - p.getY(a)), p.getZ(j) - p.getZ(a)];
        const [x, y, z] = edge(b), [u, v, w] = edge(c);
        const area = Math.hypot(y * w - z * v, x * v - y * u);
        total += area;
        if (wood(t, .5)) middle += area;
      }
      if (g === fine) {
        assert.ok(phases.size > 1);
        // Each short pipe carries the following sprays, or two crossed sprays form a larch bough.
        const base = i => g.attributes.shade.getX(i) === .5;
        for (let i = 1; i < p.count; i++) {
          if (SHAPES[kind].needles ? i % 8 === 0 : base(i) && !base(i - 1)) continue;
          assert.equal(turn.getX(i), turn.getX(i - 1));
        }
        for (const t of phases) {
          assert.equal(twig(0, t), 0);
          assert.equal(twig(1, t), 1);
          assert.ok(twig(.25, t) < twig(.5, t) && twig(.5, t) < twig(.75, t));
        }
        assert.ok(twig(.5, Math.min(...phases)) > twig(.5, Math.max(...phases)));
      } else {
        assert.equal(turn.getX(0), 0);
        for (const t of phases) if (t) {
          assert.ok(t > .35 && t < .92);
          assert.equal(wood(t, t), false);
          assert.equal(wood(t, t + 1e-6), true);
        }
        if (total) assert.ok(Math.abs(middle / total - .5) < .1, `limbs of ${kind}/${seed} at halfway`);
      }
    }
  }
});

// Fingerprint just the text supplied by trees.js, including its edits to the map, shadow
// and alpha tests. Changes to Three or the general light of the city need no new numbers.
function fingerprint(mat) {
  const { vPars, vMain, vEnd, fPars, fColor, fNormal, shadowAt, light, after } = hooks.get(mat);
  const s = { vertexShader: '#include <common>\n#include <shadowmap_vertex>', fragmentShader: '#include <map_fragment>\n#include <alphatest_fragment>' };
  after?.(s);
  const text = [vPars, vMain, vEnd || '', fPars, fColor, fNormal, shadowAt, light, s.vertexShader, s.fragmentShader];
  return createHash('sha256').update(JSON.stringify(text)).digest('hex').slice(0, 20);
}

test('High keeps the same timing, sprays and depth passes when the level changes mid-ride', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /function applyQuality\([^]*?quality = pace\.name;[^]*?trees\.reach = [^;]*q\.reach;[^]*?trees\.version = -1;/);
  assert.doesNotMatch(main, /trees\.wantHigh/);
  assert.match(main, /high: \{[^{}]*\breach: 1,/);
  const before = U.uTime.value;
  try {
    for (const fine of [false, true]) {
      const trees = make(fine), root = new Float32Array([53.013, 3.174, 2.015, 12, 4, 8]), tile = trees.tileMesh(root), shore = cards(trees);
      trees.tileMesh(new Float32Array([47, 0, 2, 12, 4, 0, 48, 0, 2, 12, 4, 0, 49, 0, 2, 12, 4, 0]));
      const group = trees.near[trees.variant(root[0], root[1], root[5], 3)], [leaf, wood, twigs] = group.map(p => p.m);
      const parts = [leaf.material, wood.material, twigs.material, tile.material];
      const all = [...parts, leaf.children[0].material, tile.children[0].material, shore, cover(shore)];
      const keys = () => all.map(m => m.customProgramCacheKey()), initial = keys(), programs = parts.map(fingerprint);
      assert.equal(leaf.material.userData.holes, true);
      Object.assign(trees, { city: { near: () => [{ trees: root }], version: 2 }, fall() {}, shade: { update() {}, look() {} } });
      const move = x => { U.uTime.value += .05; trees.within(x, 0, 2); };
      for (let i = 40; i >= 0; i--) move(-79 * .05 * i);
      assert.ok(trees.band.value > 39);
      for (const reach of [.8, 1, .8, 1]) {
        const versions = all.map(m => m.version);
        trees.reach = reach; trees.version = -1;
        assert.deepEqual(parts.map(fingerprint), programs);
        trees.first.instanceCount = 1;
        move(0);
        assert.equal(trees.first.instanceCount, 0);
        assert.deepEqual(parts.map(fingerprint), programs);
        assert.deepEqual(keys(), initial);
        assert.deepEqual(all.map(m => m.version), versions);
        assert.equal(trees.reachU.value, 62 * reach);
        assert.ok(trees.band.value > 14);
        assert.equal(wood.count, 1);
        const tone = group[1].tone.array.slice(0, 4);
        assert.deepEqual(tone.slice(1), new Float32Array([53, 2, -3.16]));
        for (const [i, mat] of all.entries()) {
          const s = { vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader, uniforms: {} };
          mat.onBeforeCompile(s);
          assert.ok(s.vertexShader.includes('treeShare('));
          assert.ok(s.fragmentShader.includes('treeDot('));
          assert.equal(s.vertexShader.startsWith('invariant gl_Position;'), trees.counts && [3, 5, 6, 7].includes(i));
          assert.equal(s.uniforms.uTreeNear.value, i < 6 ? 62 * reach : 0);
        }
        trees.nearest(0, 0, 2, 62 * reach);
        assert.equal(trees.first.instanceCount, trees.counts ? 0 : 4, 'the wide change needs all four pictures');
        // Fly out and back at 80 m/s, renewing the list after each draw.
        for (let i = 1; i <= 40; i++) {
          const x = (i <= 20 ? i : 40 - i) * 4;
          move(x); trees.update(x, 0, 2);
        }
        assert.equal(trees.reachU.value, 62 * reach);
        assert.ok(trees.band.value > (reach === 1 ? 39 : 34));
      }
    }
  } finally { U.uTime.value = before; }
});
