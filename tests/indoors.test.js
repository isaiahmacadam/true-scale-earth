// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The checks that look straight down leave out what lies inside a building (tools/indoors.mjs), but not what lies in its courtyard, under a bridge or under a roof on posts.
import test from 'node:test'; import assert from 'node:assert/strict';
import { STYLE } from '../src/city/styles.js'; import { hulls, indoors, outlines } from '../tools/indoors.mjs';

const box = (x, y, l, w) => [[x, y], [x + l, y], [x + l, y + w], [x, y + w]], cm = (z) => Math.round((z + 20) * 100);
// parts: [building, foot, rings]
const tile = (parts, bstyle = [0], bflag = [0]) => ({ pb: parts.map((p) => p[0]), pr: parts.map((p) => p[2].length), rn: parts.flatMap((p) => p[2].map((r) => r.length)), xy: parts.flatMap((p) => p[2].flat(2).map((v) => v * 50)), pz: parts.flatMap((p) => [cm(p[1]), cm(p[1] + 9)]), bstyle, bflag, mb: [], mr: [] });
const at = (shapes, x, y) => indoors(shapes, 80, .25)[(y * 4 | 0) * 80 + (x * 4 | 0)], flat = () => 5;

test('the ground inside a building is left out, its courtyard is not', () => {
  const o = outlines(tile([[0, 5, [box(2, 2, 12, 12), box(6, 6, 4, 4)]]]), flat);
  assert.equal(at(o, 3, 3), 1); assert.equal(at(o, 8, 8), 0); assert.equal(at(o, 16, 8), 0);
});
test('what people walk below counts: an overhang, and a roof on posts', () => {
  assert.equal(outlines(tile([[0, 9, [box(2, 2, 12, 12)]]]), flat).length, 0); assert.equal(outlines(tile([[0, 5, [box(2, 2, 12, 12)]]], [STYLE.shed], [64]), flat).length, 0); assert.equal(outlines(tile([[0, 5, [box(2, 2, 12, 12)]]], [STYLE.shed], [0]), flat).length, 1);
});
test('buildings with a shape from the scan count by their ring', () => {
  const t = tile([]); t.mb = [0, 0, 0, 4, cm(5)]; t.mr = box(2, 2, 12, 12).flatMap(([x, y]) => [x, y, 14]); const o = outlines(t, flat); assert.equal(o.length, 1); assert.equal(at(o, 8, 8), 1);
});
test('closed walls of a landmark model count when they are higher than a planter', () => { assert.equal(hulls({ hulls: [[box(0, 0, 9, 9), 5.6], [box(0, 0, 9, 9), 12]] }, flat).length, 1); });
