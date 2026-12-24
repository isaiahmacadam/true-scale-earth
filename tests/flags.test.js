// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every flag on the map is the shared one of src/world/flags.js, in its official proportions. Nobody draws a rough one of his own.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { U } from '../src/core/shared.js'; import { device } from '../src/world/small.js';
import { DESIGNS, LEAF, RED, flags } from '../src/world/flags.js';

const flat = (p) => Math.abs(p.reduce((a, [x, y], i) => { const q = p[(i + 1) % p.length]; return a + x * q[1] - q[0] * y; }, 0) / 2);
test('every flag has its official proportions', () => { for (const [k, r] of Object.entries({ canada: 2, bc: 5 / 3, vancouver: 2 })) { const { ratio, at } = DESIGNS[k]; assert.equal(ratio, r, k); assert.ok(Math.abs(at[2] / at[3] - r) < .005, `${k} is stretched in the picture`); } });
test('the designs do not overlap in the picture', () => { const l = Object.values(DESIGNS).map((d) => d.at); l.forEach(([x, y, w, h], i) => { assert.ok(x + w <= 1024 && y + h <= 1024); l.slice(i + 1).forEach(([a, b, c, d]) => assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y)); }); });
test('the flag of Canada: red, a white square, one leaf', () => {
  const seen = [], g = { set fillStyle(c) { this.c = c; }, fillRect(...a) { seen.push([this.c, ...a]); }, beginPath() { this.n = 0; }, lineTo() { this.n++; }, closePath() {}, fill() { seen.push([this.c, this.n]); } }; DESIGNS.canada.draw(g);
  assert.deepEqual(seen.map((s) => s.slice(1)), [[0, 0, 2, 1], [.5, 0, 1, 1], [LEAF.length]]); assert.equal(seen[0][0], RED); assert.equal(seen[2][0], RED);
});
test('the maple leaf has eleven points, is the same on both sides and as large as the official one', () => {
  // a point is where the outline comes furthest from the heart of the leaf: count them round the leaf, without the stem
  const r = LEAF.map(([x, y]) => Math.hypot(x, y + .06)), n = r.length, tips = LEAF.filter((p, i) => p[1] > -.3 && r[i] > r[(i + 1) % n] && r[i] >= r[(i + n - 1) % n]); assert.equal(tips.length, 11, tips.join(' | '));
  for (const [x, y] of LEAF) assert.ok(LEAF.some(([a, b]) => a === -x && b === y) || x === 0); const hi = Math.max(...LEAF.map((p) => p[1])), lo = Math.min(...LEAF.map((p) => p[1])), w = Math.max(...LEAF.map((p) => p[0])) * 2; assert.ok(Math.abs(hi - lo - .8396) < .002 && Math.abs(w - .775) < .002); assert.ok(flat(LEAF) > .24 && flat(LEAF) < .32, flat(LEAF));
});
test('one drawing for all flags of a place, shown only near it', () => { const moving = [], m = flags([['canada', 10, 20, 30, 3], ['bc', 14, 20, 30, 2]], moving); assert.equal(m.count, 2); moving[0](.1, { x: 5000, y: 0 }); assert.equal(m.visible, false); moving[0](.1, { x: 12, y: 60 }); assert.equal(m.visible, true); assert.ok(m.geometry.drawRange.count / 3 < 400);
  device.small = true; const level = U.uLevel.value; U.uLevel.value = 0; moving[0](.1, { x: 12, y: 60 }); assert.ok(m.geometry.drawRange.count / 3 < 120, 'a phone draws the cloth in fewer pieces'); assert.equal(m.castShadow, false); U.uLevel.value = level; device.small = false; });
test('no model draws a flag or a maple leaf of its own', () => {
  const root = new URL('../cities/', import.meta.url); for (const city of readdirSync(root)) { let files = []; try { files = readdirSync(new URL(`${city}/models/`, root)).filter((f) => f.endsWith('.js')); } catch { continue; }
    for (const f of files) {
      const t = readFileSync(new URL(`${city}/models/${f}`, root), 'utf8').replace(/^\s*\/\/.*$/gm, ''), name = `${city}/models/${f}`; if (/\b(flags?|ensign|pennant)\b/i.test(t)) assert.ok(/\.flag\('|\braise\(|\bLEAF\b/.test(t), `${name} has a flag that is not the shared one: use s.flag() or raise() of src/world/flags.js`);
      for (const [, body] of t.matchAll(/function flags?\([^)]*\) \{([\s\S]*?)\n\}/g)) assert.ok(!/setAttribute|\.panel\(|\.quad\(|\.tri\(/.test(body), `${name} draws the cloth of a flag itself`); assert.ok(!/leaf = \[\[-?[\d.]+, -?[\d.]+\], \[/.test(t), `${name} has a maple leaf of its own: use LEAF of src/world/flags.js`);
    } }
});
