// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Curb ramps (src/city/ramps.js, pipeline/21_ramps.py): the ground goes down to the road without a step, and what one sees is what one rides on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { DEPTH, EDGE, dip, fold, ramps } from '../src/city/ramps.js';

const one = ramps([500, 500, 9000, 75]);                 // at 10, 10, into the sidewalk is north
test('a ramp is as low as the road at the kerb, as high as the sidewalk behind it, and has no step', () => {
  assert.equal(dip(one, 10, 10), 1); assert.equal(dip(one, 10, 10 + DEPTH + .01), 0); assert.equal(dip(one, 10 + .75 + EDGE + .01, 10), 0); assert.equal(dip([], 10, 10), 0);
  for (let a = 0; a < 6.3; a += .1) for (let r = 0, last = null; r < 3; r += .02) { const x = 10 + Math.cos(a) * r, y = 10 + Math.abs(Math.sin(a)) * r, d = dip(one, x, y); if (last !== null) assert.ok(Math.abs(d - last) < .04, `a step at ${x}, ${y}`); last = d; }
});
test('a sidewalk cut for a ramp keeps its area, and every piece lies flat enough', () => {
  const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + (x * v - u * y) / 2; }, 0), pieces = []; let level = 0;
  for (const t of [[[4, 10], [16, 10], [16, 18]], [[4, 10], [16, 18], [4, 18]]]) assert.ok(fold(one, t, (p, flat) => { pieces.push(p); if (flat) level += area(p); }));
  assert.ok(Math.abs(pieces.reduce((s, p) => s + area(p), 0) - 96) < 1e-6); assert.ok(pieces.every((p) => area(p) > -1e-9)); assert.ok(Math.abs(level - 1.5 * DEPTH) < 1e-6);
  for (const p of pieces) { const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length, mean = p.reduce((s, q) => s + dip(one, ...q), 0) / p.length; assert.ok(Math.abs(dip(one, x, y) - mean) < .2); }
  assert.equal(fold(one, [[40, 40], [50, 40], [50, 50]], () => assert.fail()), false);
});
const dir = new URL('../public/data/vancouver/tiles/', import.meta.url), all = []; for (const f of readdirSync(dir)) { const b = gunzipSync(readFileSync(new URL(f, dir))), d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); all.push(...ramps(d.ramp).map((r) => ({ ...r, tile: f, X: d.meta.x + r.x, Y: d.meta.y + r.y }))); }
test('ramps of the map stay inside their tile and out of each other', { skip: !all.length && 'the map files have no ramps yet: run pipeline/21_ramps.py' }, () => {
  assert.ok(all.length > 3000, `only ${all.length}`); for (const r of all) assert.ok(r.x > r.w + EDGE - .1 && r.x < 400.1 - r.w - EDGE && r.y > r.w + EDGE - .1 && r.y < 400.1 - r.w - EDGE, `${r.tile}: ${r.x}, ${r.y}`);
  const by = Map.groupBy(all, (r) => r.tile); for (const l of by.values()) for (const [i, r] of l.entries()) for (const q of l.slice(i + 1)) assert.ok(Math.hypot(r.x - q.x, r.y - q.y) > Math.min(r.w, q.w) + EDGE, `two ramps at ${r.X}, ${r.Y}`);
});
