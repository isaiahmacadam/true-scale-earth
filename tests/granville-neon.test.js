// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The neon signs of Granville Street: light, all tubes in one drawing, and letters that are whole outlines.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Site } from '../src/world/site.js'; import { GLYPHS, groundPlane, patches } from '../src/world/neon.js'; import { U } from '../src/core/shared.js'; import { written } from '../src/world/oldfront.js'; import * as signs from '../cities/vancouver/models/granville-neon.js';

test('the signs are light, hang above people\'s heads and share one drawing for all tubes', () => {
  const s = new Site({ height: () => 27, level: () => 27, ground: () => 27 }); signs.build(s); const tris = s.kit.parts.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0), neon = s.extra.filter((o) => o.geometry?.attributes.beat);
  assert.ok(tris > 1000 && tris < 20000, String(tris)); assert.equal(neon.length, 1); assert.ok(s.extra.length <= 3);
  for (const a of [...s.kit.parts, ...s.extra.map((o) => o.geometry)].map((g) => g.attributes.position.array)) { assert.ok(a.every(Number.isFinite)); for (let i = 1; i < a.length; i += 3) assert.ok(a[i] > 29.5, `${a[i]}`); }
});
test('every letter is an outline that fills with triangles, with its holes inside it', () => {
  const V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y)), size = (p) => Math.abs(THREE.ShapeUtils.area(V(p)));
  for (const [set, glyphs] of Object.entries(GLYPHS)) for (const [c, { o, h }] of Object.entries(glyphs)) {
    const all = [o, ...h].flat(), sum = THREE.ShapeUtils.triangulateShape(V(o), h.map(V)).reduce((n, t) => n + size(t.map((i) => all[i])), 0), want = size(o) - h.reduce((n, p) => n + size(p), 0);
    assert.ok(THREE.ShapeUtils.area(V(o)) > 0, `${set} ${c} runs the wrong way round`); assert.ok(Math.abs(sum - want) < .01, `${set} ${c}: ${sum} instead of ${want}`);
  }
});
test('a word as lines keeps its height, and an unknown sign leaves a gap', () => {
  const l = written('HI', 2); assert.ok(l.length >= 3); assert.equal(Math.max(...l.flat().map((p) => p[1])), 2); assert.equal(Math.min(...l.flat().map((p) => p[1])), 0); assert.deepEqual(written(' ', 1), []);
});
test('on wet ground the tubes shine as soft patches: all their light, in few pieces, over a plane that follows the street', () => {
  const runs = [{ p: [[0, 0, 5], [0, 0, 9]], c: '#ff0000', r: .03 }, { p: [[20, 0, 6], [21, 0, 6], [21, 0, 7]], c: '#00ff00', closed: true, power: .5 }], l = patches(runs, 1.6), sum = (n) => l.slice(...n).reduce((a, q) => a + q.shine, 0);
  assert.ok(Math.abs(sum([0, -1]) - .12) < 1e-9, String(sum([0, -1]))); assert.equal(l.at(-1).c, '#00ff00'); assert.ok(l.every((q) => q.up >= 0 && [...q.at, ...q.side, q.shine].every(Number.isFinite)));
  const [a, b, c, d] = groundPlane(runs, (x, y) => 4 + .1 * x - .05 * y); for (const [x, y] of [[0, 0], [30, 5], [-9, 40]]) assert.ok(Math.abs(a * x + b * (4 + .1 * x - .05 * y) - c * y + d) < 1e-6);
});
test('the light on the ground stays away in dry weather, by day and from afar', () => {
  const s = new Site({ height: () => 27, level: () => 27, ground: () => 27 }); signs.build(s); const wet = s.extra.find((o) => o.geometry?.attributes.corner), go = (x, y) => { for (const f of s.moving) f(.016, { x, y, z: 30, hour: 23 }); return wet.visible; };
  const { uWet, uNight } = U, was = [uWet.value, uNight.value]; try { uNight.value = 1; uWet.value = 0; assert.equal(go(-20, -470), false); uWet.value = 1; assert.equal(go(-20, -470), true); assert.equal(go(2000, 0), false); uNight.value = 0; assert.equal(go(-20, -470), false); } finally { [uWet.value, uNight.value] = was; }
});
