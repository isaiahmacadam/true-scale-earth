// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { TreeShade, shadowAway } from '../src/world/treeshade.js'; import { U } from '../src/core/shared.js';

const FORMS = { map: null, clusters: null, columns: 2, year: '', season: {}, base: [.3, .1], cone: [0, 1], open: [0, 1], below: .08, frame: 1.22 };
// a row of trees to the east, one every 5 m, up to 400 m
const row = new Float32Array(Array.from({ length: 81 }, (_, i) => [i * 5, 0, 0, 15, 4, i % 9 === 8 ? 64 : 16]).flat()), trees = { city: { version: 1, near: () => [{ trees: row }] }, entry(o, i, at, dim, k) { at.set([o[i], o[i + 2], -o[i + 1], o[i + 3]], k * 4); dim.set([o[i + 4], 0, 0], k * 3); } };
const shades = (s) => { const { at } = s.g.attributes, { x, z, w } = s.inner.value; return Array.from({ length: s.g.instanceCount }, (_, i) => at.array[i * 4]).filter((v) => Math.hypot(v - x, z) >= w); };

test('a long shadow counts from where it ends, not from where the tree stands', () => {
  const low = [Math.cos(.35), 0, Math.sin(.35)];      // sun in the east, 20 degrees up
  assert.equal(shadowAway(30, 0, 15, low), 0); assert.ok(shadowAway(60, 0, 15, low) < 20); assert.equal(shadowAway(-30, 0, 15, low), 30); assert.equal(shadowAway(30, 0, 15, [0, 0, 1]), 30);
});

test('every tree whose shadow can be seen throws one, wherever the viewer walks', () => {
  U.uSun.value.set(Math.cos(.35), Math.sin(.35), 0); const s = new TreeShade({ add() {} }, FORMS);
  for (let x = 0; x < 250; x += 4) {
    s.update(trees, x, 0, 0, 38); const cast = new Set(shades(s)); for (let i = 0; i < row.length; i += 6) if (!(row[i + 5] & 64)) { const d = Math.abs(row[i] - x), seen = shadowAway(row[i] - x, 0, 15, [Math.cos(.35), 0, Math.sin(.35)]) < U.uSunFar.value * .95; assert.equal(cast.has(row[i]), d >= 38 && (seen || cast.has(row[i])), `tree at ${row[i]}, viewer at ${x}`); }
  }
});

test('trees that are left out of a street throw no shadow, and nothing is drawn where there are none', () => {
  U.uSun.value.set(0, 1, 0); const s = new TreeShade({ add() {} }, FORMS); s.update(trees, 0, 0, 0, 38); assert.ok(!shades(s).includes(40) && s.m.visible); s.update({ ...trees, city: { version: 2, near: () => [] } }, 0, 0, 0, 38); assert.ok(!s.m.visible);
  s.m.onBeforeRender(); assert.ok(s.g.drawRange.count < 0); s.m.onBeforeShadow(); assert.equal(s.g.drawRange.count, 18);
});

test('the trunk is not drawn into the lowest corners of the crown, which a high sun moves aside', () => {
  const { g } = new TreeShade({ add() {} }, FORMS), row = (i) => g.attributes.position.getY(i), { array } = g.index;
  for (let i = 0; i < array.length; i += 3) { const l = [...array.slice(i, i + 3)].map(row); assert.ok(Math.max(...l) - Math.min(...l) === 1 && !(l.includes(1) && l.includes(2)), `a triangle between the rows ${l}`); }
});
