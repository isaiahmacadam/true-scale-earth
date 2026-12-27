// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import { Trees } from '../src/world/trees.js';
import { Solid } from '../src/world/solid.js';
import { Drift } from '../src/world/drift.js';
import { runGLSL } from './glsl.js';
import { Scene, ShaderLib } from 'three';
import assert from 'node:assert/strict';
import { U } from '../src/core/shared.js';
import { Litter, AROUND, STEP } from '../src/world/litter.js';

const cover = (l, x, y) => { const N = l.map.image.width, c = AROUND * 2 / N, i = Math.floor((x - l.x + AROUND) / c), j = Math.floor((y - l.y + AROUND) / c); return l.map.image.data[(j * N + i) * 4 + 3] / 255; };
const under = (day, r = 5) => { const l = new Litter(); l.on(day); l.begin(100, -50); l.tree(130, -20, r, 2, .5); l.end(); return l; };

test('in early November the leaves lie under their own tree and not out in the open', () => { const l = under(307); assert.ok(cover(l, 130, -20) > .3); assert.ok(cover(l, 130, -20) > cover(l, 136, -20)); assert.equal(cover(l, 100, -50), 0); });
test('in July nothing lies there', () => { const l = under(196); assert.ok(!l.any && !l.full); });
test('the map reaches further than the step after which it is drawn anew', () => assert.ok(AROUND > STEP * 4));
test('at the end of the season the leaves cover most of a tile, and early on only a little of it', () => {
  new Litter(); const d = U.uScatter.value.image.data, share = (from) => { let n = 0; for (let i = 1; i < d.length; i += 4) n += d[i] >= from; return n / (d.length / 4); }; assert.ok(share(40) > .5, share(40)); assert.ok(share(230) < .15 && share(230) > .01, share(230));
});

function street(day, kind, deck = null) {
  const city = new Solid({}), litter = new Litter();
  city.terrain = { ground: () => 0, deck: () => deck };
  city.near = () => [{ trees: [.75, .75, 0, 9, 5, kind << 8] }];
  const trees = Object.assign(Object.create(Trees.prototype), { city, litter });
  litter.on(day);
  const fill = (up = 1.7) => { do { trees.fall(0, 0, up); } while (trees.checking); };
  const roof = () => city.addRoofs(Float32Array.of(9, 1, 4, -4, -4, 4, -4, 4, 4, -4, 4, 0), 'glass');
  return { city, litter, fill, roof, trees };
}

test('fallen leaves stop at a roof that arrives after the trees, even while standing still', () => {
  const { city, litter, fill, roof } = street(312, 2);
  fill(); assert.ok(cover(litter, .75, .75) > .2);
  roof(); fill(); assert.equal(cover(litter, .75, .75), 0);
  assert.ok(cover(litter, 5.25, .75) > 0);
  city.dropRoofs('glass'); fill(); assert.ok(cover(litter, .75, .75) > .2);
});

test('the wind can lift neither a leaf nor a petal inside, even beside a rooftop tree', () => {
  const s = { ...ShaderLib.standard, uniforms: {} };
  new Drift(new Scene(), 1).m.material.onBeforeCompile(s);
  const at = s.vertexShader.indexOf('vec2 l_ ='), until = s.vertexShader.indexOf('float a_ = turn_', at);
  const some = s.vertexShader.slice(at, until) + 'return some_;';
  for (const [day, kind] of [[312, 2], [103, 7]]) {
    const { litter, fill, roof } = street(day, kind);
    const blows = () => runGLSL(some, {
      uLitterAt: U.uLitterAt.value.toArray(), uLitter: 1, float: Number, textureSize: () => [256, litter.map.image.height],
      texture: (_, [u, v]) => [0, 0, 0, litter.map.image.data[(Math.floor(v * litter.map.image.height) * 256 + Math.floor(u * 256)) * 4 + 3] / 255],
      w_: [.75, -.75], uWind: [1, 0, 12, 0], gust: () => 1, h_: 2, seed: [0, 0, .0001, 0], mod: (a, b) => a % b,
    });
    fill(); assert.ok(blows() > 0, 'out in the wind on day ' + day);
    roof(); fill(); assert.equal(blows(), 0, 'under glass on day ' + day);
  }
});

test('below a bridge the street stays clear, up on the deck leaves can lie', () => {
  const { litter, fill } = street(312, 2, 8);
  fill(); assert.equal(cover(litter, .75, .75), 0);
  fill(9.7); assert.ok(cover(litter, .75, .75) > .2);
  fill(14); assert.equal(cover(litter, .75, .75), 0);
  fill(); assert.equal(cover(litter, .75, .75), 0);
});

test('a ride keeps the old map until nearby cover is ready and ignores distant roof changes', () => {
  const { city, litter, fill, roof, trees } = street(312, 2);
  litter.trace = l => { l.nearWay = true; };
  fill(); assert.equal(U.uLitterAt.value.w, 3);
  const check = litter.shelter;
  litter.shelter = function* (...args) { yield; yield* check.call(this, ...args); };
  city.addRoofs(Float32Array.of(9, 1, 3, 400, 0, 420, 0, 420, 10, 0), 'far');
  trees.fall(0, 0); assert.equal(trees.checking, null);
  city.dropRoofs('far'); trees.fall(0, 0); assert.equal(trees.checking, null);
  roof(); trees.fall(0, 0);
  assert.ok(trees.checking);
  assert.equal(U.uLitterAt.value.w, 3); assert.ok(cover(litter, .75, .75) > .2);
  fill(); assert.equal(U.uLitterAt.value.w, 3);
  assert.equal(cover(litter, .75, .75), 0);
  trees.day = 321; trees.fell = null; litter.on(trees.day); trees.fall(0, 0);
  assert.equal(U.uLitterAt.value.w, 2);
});
