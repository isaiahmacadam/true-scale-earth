// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { Scene, ShaderLib } from 'three';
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
    .replace('new Litter()', 'null') + `
      export const hooks = new WeakMap();
      function patch(m, h) { hooks.set(m, h); return shared(m, h); }`;
  return file;
} });
const { cards } = await import('../src/world/across.js');
const { Trees, model: grow, VARIANTS, SHAPES, hooks } = await import('../src/world/trees.js');
hook.deregister();

const make = fine => new Trees({ getContext: () => ({ getParameter: () => 1 }), getCurrentViewport: v => v.set(0, 0, 1600, 900) }, new Scene(), 128, fine);
function shaders(trees, material) {
  const { vertexShader, fragmentShader } = ShaderLib.standard, s = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(s);
  assert.equal(s.uniforms.uTreeNear, trees.reachU);
  assert.equal(s.uniforms.uTreeBand, trees.band);
  assert.equal(s.uniforms.uTreeMove, trees.motion);
  assert.equal(s.uniforms.uTreeRest, trees.rest);
  for (const stage of [s.vertexShader, s.fragmentShader]) assert.match(stage, /flat varying float vFade;/);
  return s;
}

// Take the actual tests for one dot, after Three's material has been patched. Wood, twigs and leaves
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
  const dots = parts.map(s => take(s.fragmentShader, /(float treeDot\(float stem\)[^}]+})/));
  const masks = parts.map((s, i) => take(s.fragmentShader, i < 4 ? /(if\s*\(vFade\b[^;]+\)\s*discard;)/ : /(if\s*\(vFade\b[^;]+\{[^}]+discard;\s*})/));
  for (const a of [near, far, share, dots, masks.slice(0, 4), masks.slice(4)]) assert.equal(new Set(a).size, 1, 'colour and depth must agree');
  assert.equal(extra(parts[0]), extra(parts[3]));
  const foot = take(parts[1].vertexShader, /(stem_ = step\([^;]+;)/);
  const leaves = [0, 2, 3].map(i => take(parts[i].fragmentShader, /const (float stem_ = 0\.;)/));
  const pictureAt = rule(`${dots[4]} ${masks[4]} return true;`, 'vSide', 'vTall', 'wide_', 'trunk_', 'solid_', 'full_', 'gl_FragCoord', 'vFade', 'vFoot');
  const anchor = parts.map(s => s.uniforms.uTreeScreen ? take(s.vertexShader, /(vec2 treeFoot\([^}]+})/) : '');
  assert.equal(new Set(anchor).size, 1);
  const inputs = ['uTreeNear', 'uTreeBand'], screen = parts[0].uniforms.uTreeScreen?.value.toArray();
  const origin = anchor[0] && rule(`vec2 vFoot; ${anchor[0]} ${share[0]} float f = treeShare(.5, root); return vFoot;`,
    'viewMatrix', 'projectionMatrix', 'uTreeScreen', 'root', 'uTreeMove');
  const vertex = text => `vec2 vFoot; ${anchor[0]} ${text}`;
  const model = rule(`${vertex(share[0])} float vFade; vec3 transformed = vec3(1.); ${near[0]} ${extra(parts[0])} return vec2(vFade, transformed.x);`, ...inputs, 'cameraPosition', 'tone', 'pick', 'vHue', 'uTreeMove', 'uTreeRest', 'viewMatrix', 'projectionMatrix', 'uTreeScreen');
  const card = rule(`${vertex(share[4])} float dn_, vFar, vFade; ${far[0]}; return vec3(vFar, show_, vFade);`, ...inputs, 'cameraPosition', 'at', 'uTreeMove', 'uTreeRest', 'viewMatrix', 'projectionMatrix', 'uTreeScreen');
  const identity = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => +(i === j)));
  const view = [identity, identity, screen];
  const give = rule(`${leaves[0]} ${dots[0]} ${masks[0]} return true;`, 'gl_FragCoord', 'vFade', 'vFoot');
  return {
    model: (reach, width, eye, tone, pick, hue, move = [1, 1], rest = [0, 0, 0, 0]) => model(reach, width, eye, tone, pick, hue, move, rest, ...view),
    card: (reach, width, eye, at, move = [1, 1], rest = [0, 0, 0, 0]) => card(reach, width, eye, at, move, rest, ...view),
    give: (dot, f, foot = [0, 0]) => give(dot, f, foot),
    wood: rule(`vec2 vFoot = vec2(0.); float stem_; ${foot} ${dots[1]} ${masks[1]} return true;`, 'position', 'gl_FragCoord', 'vFade'),
    bark: (...args) => pictureAt(...args, [0, 0]),
    take: (dot, f, foot = [0, 0]) => pictureAt(0, 12, 4, 0, 0, 1, dot, f, foot),
    origin: (shift, root) => origin([...identity.slice(0, 3), [...shift, 1]], [[1, 0, 0, 0], [0, 2, 0, 0], [0, 0, -1, -1], [0, 0, -1, 0]], screen, root, [1, 1]),
  };
}

for (const fine of [false, true]) test(`each dot belongs to exactly one form of the tree with ${fine ? 'four samples' : 'one sample'}`, () => {
  const { model, card, give, take } = change(make(fine)), root = [15, 8, -6], tone = [.3, ...root];
  for (const [reach, width] of [[26.04, 14], [62, 14], [62, 39.5], [165, 39.5], [280, 64]]) {
    for (let i = -1; i <= 33; i++) {
      const share = i / 32, d = reach - width * share, eye = [15, 8 + d, -6], where = `${d} m, reach ${reach} m, width ${width} m`;
      const [fade, solid] = model(reach, width, eye, tone, .3, .7), [far, show, other] = card(reach, width, eye, root);
      assert.ok(Math.abs(fade - share) < 1e-10 && Math.abs(far - d) < 1e-10, where);
      assert.equal(solid, +(share > 0), where);
      assert.equal(other, fade, where);
      assert.equal(show, +(share < 1), where);
      let count = 0;
      for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
        const dot = [x + 937.5 + i * 17, y + 541.5 - i * 13];
        const near = solid && give(dot, fade), picture = show && take(dot, other);
        assert.equal(+near + +picture, 1, where); count += near;
      }
      assert.ok(Math.abs(count / 256 - Math.max(0, Math.min(1, share))) < .03, `${where}, model took ${count} of 256 dots`);
    }
  }
  // At the exact threshold, one comparison must include equality. Halve the interval down to
  // adjacent numbers. Both shaders receive the same share from their corners.
  const dot = [414.5, 721.5];
  let lo = 0, hi = 1;
  for (let i = 0; i < 64; i++) {
    const value = (lo + hi) / 2, near = give(dot, value);
    assert.notEqual(near, take(dot, value), `threshold ${value}`);
    if (near) hi = value; else lo = value;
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
    const place = rule(`${pieces[0]} return gl_Position;`, 'vFade', 'gl_Position', 'projectionMatrix', 'cameraPosition', 'tone', 'instanceMatrix', 'vW');
    // An eye under the crown must not push the boughs through the camera.
    const clip = [.1, .2, .3, 1];
    assert.deepEqual(place(.5, clip.slice(), [[], [], [0, 0, 0, -1], [0, 0, .1]], [0, 1.7, 1], [.2, 0, 0, 0], [[4, 0, 0], [0, 13, 0]], [1, 4, -.5]), clip);
    for (const [kind] of VARIANTS) for (const angle of [0, 40, 82]) for (const b of [-.2, .1]) {
      const r = 4, h = r * SHAPES[kind].tall, mid = .53 * h;
      const height = angle ? mid : 1.7, camera = [0, height + 55 * Math.sin(angle * Math.PI / 180), 55 * Math.cos(angle * Math.PI / 180)];
      const at = (f, d) => {
        const point = [0, camera[1] + (height - camera[1]) * d / 55, camera[2] * (1 - d / 55)];
        const [x, y, z, w] = place(f, [.1, .2, b, d], [[], [], [0, 0, 0, -1], [0, 0, b]], camera, [.2, 0, 0, 0], [[r, 0, 0], [0, h, 0]], point);
        assert.deepEqual([x, y, w], [.1, .2, d]);
        return b * d / z;
      };
      const plane = 55 - .18 * r * SHAPES[kind].pic;
      for (const d of [52, 58]) {
        assert.ok(Math.abs(at(.5, d) - plane) < .16, `kind ${kind}, ${angle}°, ${d} m`);
        assert.ok(Math.abs(at(1, d) - d) < 1e-6);
        assert.ok(Math.abs(at(.85, d) - d) < Math.abs(at(.5, d) - d));
      }
      for (const f of [.01, .25, .5, .75, .99, 1]) assert.ok(at(f, 58) - at(f, 52) > .03, `kind ${kind}, ${angle}°, share ${f} lost the space between leaves`);
    }
  }
});

// The direct sun catches the outer branches. Under closed clouds the light comes from overhead.
// Looking for shade towards the hidden sun can put the sample in a gap between trees.
test('the picture samples shade at the crown under cloud', () => {
  const trees = make(true), { vertexShader } = shaders(trees, trees.farMat);
  const veil = vertexShader.match(/float veiled\(\)[^}]+}/)[0];
  const shift = vertexShader.match(/vSunShadowWorldPosition.xyz \+= ([^;]+);/)[1];
  const offset = rule(`${veil} return ${shift};`, 'uSun', 'uCover', 'is_', 'to_', 'dim');
  for (const [kind] of VARIANTS) for (const direction of [[.6, .8, 0], [0, .8, -.6]]) {
    const con = +!!SHAPES[kind].needles, size = 5, front = [0, 0, 1];
    const at = cloud => offset(direction, cloud, [con], front, [size]);
    const clear = at(.3), dull = at(.86), between = at(.8);
    for (let i = 0; i < 3; i++) {
      const reach = direction[i] * (con ? 1.9 : 1.1) * size;
      assert.ok(Math.abs(clear[i] - front[i] - reach) < 1e-6);
      assert.ok(Math.abs(dull[i] - front[i]) < 1e-6, `kind ${kind}, cloud moved the sample by ${dull[i] - front[i]} m`);
      if (reach) assert.ok((between[i] - dull[i]) * (clear[i] - between[i]) > 0);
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

// A regular screen can put exactly half the dots in each picture and still show through
// the branches. Compare the choices with themselves one or several dots away.
test('no repeating mesh while the crown changes', () => {
  const { give } = change(make(false));
  for (const [w, h] of [[1704, 786], [1600, 900]]) for (const share of [.25, .5, .75]) {
    const n = 80, a = Float64Array.from({ length: n * n }, (_, i) =>
      +give([w / 2 + i % n + .5, h / 2 + Math.floor(i / n) + .5], share) - share);
    let peak = 0;
    for (let y = 0; y <= 8; y++) for (let x = y ? -8 : 1; x <= 8; x++) {
      let sum = 0;
      for (let i = 8; i < n - 8; i++) for (let j = 8; j < n - 8; j++) sum += a[i * n + j] * a[(i + y) * n + j + x];
      peak = Math.max(peak, Math.abs(sum) / ((n - 16) ** 2 * share * (1 - share)));
    }
    assert.ok(peak < .35, `${w} by ${h}, share ${share}, strongest correlation ${peak}`);
  }
});

// At halfway a lone picture dot surrounded by the nearer model can be shaded on all four sides.
// Count the isolated dots and the changes of depth along a row or column, then move the view.
test('desktop leaves change in patches which follow the tree', () => {
  const { give, take, origin } = change(make(true)), root = [5.0001, 4, -50];
  const from = origin([0, 0, 0], root), to = origin([1, -.5, 0], [4.9999, 4, -50]);
  assert.deepEqual(from, [80, 72]); assert.deepEqual(to, [96, 63]);
  const n = 96, a = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dot = [x + 847.5, y + 513.5], moved = [dot[0] + 16, dot[1] - 9], keep = give(dot, .5, from);
    assert.equal(give(moved, .5, to), keep);
    assert.notEqual(take(moved, .5, to), keep);
    a.push(keep);
  }
  let alone = 0, edges = 0;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x, different = [i - 1, i + 1, i - n, i + n].filter(j => a[i] !== a[j]).length;
    alone += +(different === 4); edges += different;
  }
  const area = (n - 2) ** 2;
  assert.ok(alone / area < .01, `${alone} lone dots in ${area}`);
  assert.ok(edges / (4 * area) < .33, `${edges} changes in ${4 * area} neighbours`);
});

// Let the real clock and both vertex programs carry a tree up to a stop and away again.
test('the whole tree settles within half a second and stays put at the boundary', () => {
  const before = U.uTime.value;
  try {
    for (const [reach, speed] of [[26.04, 6 / 3.6], [26.04, 30 / 3.6], [62, 92 / 3.6], [165, 79]]) for (const fps of [10, 17, 60]) {
      const trees = make(reach >= 62), { model, card } = change(trees);
      Object.assign(trees, { stocked: trees.near, edge: reach, ready: reach + 5, up: 2 });
      let time = 0, eye = [0, 2, -4];
      const move = x => {
        trees.at = [x, 4]; eye = [x, 2, -4]; U.uTime.value = time++ / fps;
        trees.within(x, 4, 2);
      };
      const at = x => {
        const width = trees.band.value, motion = trees.motion.value.toArray(), rest = trees.rest.value.toArray(), root = [x, 2, -4];
        const [f, solid] = model(reach, width, eye, [.5, ...root], .3, .7, motion, rest);
        const [, show, other] = card(reach, width, eye, root, motion, rest);
        assert.equal(other, f);
        assert.equal(solid, +(f > 0)); assert.equal(show, +(f < 1));
        return Math.max(0, Math.min(1, f));
      };
      const whole = () => {
        for (let i = 0; i <= 64; i++) assert.equal(at(reach - 14 * i / 64), +(i >= 32));
      };
      whole();
      for (let i = 2 * fps; i >= 0; i--) move(-speed * i / fps);
      const middle = reach - trees.band.value / 2, span = Math.max(1, speed / 2);
      for (const f of [.05, .25, .5, .75, .95]) assert.ok(Math.abs(at(middle + (.5 - f) * span) - f) < .0001);
      let last = at(middle);
      for (let i = 0; i < Math.ceil(fps / 2); i++) {
        move(0); const now = at(middle);
        assert.ok(now >= last - 1e-8 && now - last < 4 / fps); last = now;
      }
      whole();
      for (let i = 0; i < 6; i++) { move(i % 2 ? .02 : -.02); whole(); }
      move(-.08); assert.ok(at(reach - 7) > .7, 'the first step away keeps the old choice');
      for (let i = 0; i <= fps; i++) move(-.08);
      assert.equal(at(reach - 7), 0, 'a short tap ends with a complete tree too');
    }
  } finally { U.uTime.value = before; }
});

test('the last digit of the tile origin cannot split a resting trunk', () => {
  const trees = make(false), { model, card } = change(trees), move = trees.motion.value.toArray();
  for (const rest of [[0, 0, 0, 0], [2300, 12, -1700, 55]]) {
    const eye = [2300, 12, -1700];
    const [f, solid] = model(62, 14, eye, [.3, 2355.0001, 12, -1700], .3, .5, move, rest);
    const [, show, other] = card(62, 14, eye, [2354.9999, 12, -1700], move, rest);
    assert.deepEqual([f, solid, show, other], [1, 1, 0, 1]);
  }
});

test('the trunk changes as a piece on every tree, in leaf and bare', () => {
  const { wood, bark, give } = change(make(false));
  for (const [kind, seed] of VARIANTS) {
    const { index, attributes } = grow(kind, seed).wood, p = attributes.position, h = SHAPES[kind].tall;
    // The trunk is the first connected pipe, followed by separate limbs.
    let end = 0;
    for (let i = 0; i < index.count && index.getX(i) <= end; i += 3) end = Math.max(end, index.getX(i), index.getX(i + 1), index.getX(i + 2));
    assert.ok(end > 0);
    for (let i = 0; i <= end; i++) {
      const point = [p.getX(i), p.getY(i), p.getZ(i)], side = Math.hypot(point[0], point[2]) * 1.6 / h;
      const dot = [i + .5, 12.5 + seed];
      for (const share of [.1, .35, .36, .5, .9]) {
        const solid = wood(point, dot, share);
        assert.equal(solid, share > .35, `trunk ${kind}/${seed} at ${i}`);
        assert.notEqual(solid, bark(side, h, 1, 1, 0, 1, dot, share));
        assert.notEqual(solid, bark(side, h, 1, 0, 1, 0, dot, share));
        assert.equal(wood([.5, .6, .5], dot, share), give(dot, share), 'outer branches change with the crown');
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

test('High keeps the two stages of 7 m each, at any speed, including a change of level mid-ride', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /function applyQuality\([^]*?quality = pace\.name;[^]*?trees\.wantHigh = quality === 'high';/);
  assert.match(main, /high: \{[^{}]*\breach: 1,/);
  const before = U.uTime.value;
  try {
    for (const fine of [false, true]) {
      const trees = make(fine), root = new Float32Array([55.013, 3.174, 2.015, 12, 4, 8]), tile = trees.tileMesh(root), shore = cards(trees);
      trees.tileMesh(new Float32Array([47, 0, 2, 12, 4, 0, 48, 0, 2, 12, 4, 0, 49, 0, 2, 12, 4, 0]));
      const group = trees.near[trees.variant(root[0], root[1], root[5], 3)], [leaf, wood, twigs] = group.map(p => p.m);
      const parts = [leaf.material, wood.material, twigs.material, tile.material];
      const all = [...parts, leaf.children[0].material, tile.children[0].material, shore, cover(shore)];
      const keys = () => all.map(m => m.customProgramCacheKey()), initial = keys(), adaptive = parts.map(fingerprint);
      Object.assign(trees, { city: { near: () => [{ trees: root }], version: 2 }, fall() {}, shade: { update() {}, look() {} } });
      const move = x => { U.uTime.value += .05; trees.within(x, 0, 2); };
      for (let i = 40; i >= 0; i--) move(-79 * .05 * i);
      assert.ok(trees.band.value > 39);
      const high = [fine ? '40978b98b3628c7ce85a' : '50cdf7a0a514e7ff75f1', '9e4ffdca296e31367f69', 'a4fcd42cf020643a470b', trees.counts ? '766a4179400b03f72e3e' : '884232bb47014b9498ed'];
      for (const want of [true, false, true, false]) {
        const versions = all.map(m => m.version);
        trees.wantHigh = want;
        // A draw before the next update must still see the previous set, including its first depth pass.
        assert.deepEqual(parts.map(fingerprint), want ? adaptive : high);
        trees.first.instanceCount = 1;
        move(0);
        assert.equal(trees.first.instanceCount, 0);
        assert.deepEqual(parts.map(fingerprint), want ? high : adaptive);
        assert.equal(trees.reachU.value, 62);
        assert.equal(trees.band.value, 14);
        assert.deepEqual(trees.motion.value.toArray(), [1, 0]);
        assert.equal(wood.count, 1);
        const seed = trees.seed(root[0], root[1]), tone = group[1].tone.array.slice(0, 4);
        if (want) assert.deepEqual(tone, new Float32Array([seed, 0, 0, 1]));
        else assert.deepEqual(tone.slice(1), new Float32Array([55, 2, -3.16]));
        for (const [i, mat] of all.entries()) {
          assert.ok(mat.version > versions[i]);
          assert.equal(mat.customProgramCacheKey() !== initial[i], want);
          const s = { vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader, uniforms: {} };
          mat.onBeforeCompile(s);
          assert.equal(s.vertexShader.includes('treeShare('), !want);
          assert.equal(s.fragmentShader.includes('treeDot('), !want);
          assert.equal(s.vertexShader.startsWith('invariant gl_Position;'), trees.counts && [3, 5, 6, 7].includes(i));
          assert.equal(s.uniforms.uTreeNear.value, i < 6 ? 62 : 0);
        }
        if (want) {
          const weight = mat => rule('return ' + hooks.get(mat).vMain.match(/vFade = (1\. - smoothstep[^;]+;)/)[1], 'cameraPosition', 'ip_', 'uTreeNear');
          const leaves = weight(leaf.material), branches = weight(twigs.material);
          for (const [d, a, b] of [[62, 0, 0], [58.5, .5, 0], [55, 1, 0], [51.5, 1, .5], [48, 1, 1]]) {
            assert.equal(leaves([0, 0, d], [0, 0, 0], 62), a);
            assert.equal(branches([0, 0, d], [0, 0, 0], 62), b);
          }
          trees.nearest(0, 0, 2, 62);
          assert.equal(trees.first.instanceCount, trees.counts ? 0 : 2, 'only the pictures beyond 48 m');
        }
        for (let i = 1; i <= 40; i++) move(i * 79 * .05);
        assert.equal(trees.reachU.value, 62);
        if (want) assert.equal(trees.band.value, 14);
        else assert.ok(trees.band.value > 39);
        trees.update(0, 0, 2);
      }
    }
  } finally { U.uTime.value = before; }
});
