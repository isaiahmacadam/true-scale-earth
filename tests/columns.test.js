// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Columns below bridges: the check has to find each kind of wrong place, and pipeline/posts.py has to avoid them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync, spawnSync } from 'node:child_process';
import { wrong } from '../tools/check-columns.mjs';

const none = new Uint8Array(0), box = (x0, y0, x1, y1) => [[x0, y0, x1, y0, x1, y1, x0, y1].map((v) => v * 100), [0, 1, 2, 0, 2, 3]];
const tile = (more = {}) => { const [deckv, decki] = box(20, 100, 300, 110); return { meta: { x: 0, y: 0 }, cells: new Uint8Array(2500).fill(255), deckv, decki, rdeckv: none, rdecki: none, ...more }; };
const says = (d, x, y) => wrong([d], [[x, y]]).map((q) => q[0]);

test('a column in the middle of its deck is right, one at the edge or outside is not', () => {
  assert.deepEqual(says(tile(), 60, 105), []); assert.deepEqual(says(tile(), 60, 100.3), ['beside its deck']); assert.deepEqual(says(tile(), 60, 96), ['beside its deck']);
});

test('a column in a street, in a house or on a railway is found', () => {
  const [gv, gi] = box(50, 0, 60, 300), street = tile({ gmat: [0], gnv: [4], gni: [6], gv, gi }); assert.deepEqual(says(street, 55, 105), ['in a street or on a bike path']); assert.deepEqual(says(street, 64, 105), []);
  const square = tile(); square.cells[13 * 50 + 10] = 0; assert.deepEqual(says(square, 84, 107), ['in a street or on a bike path']);      // 80 to 88, 104 to 112: a square that is all street
  assert.deepEqual(says(tile({ rn: [4], xy: box(50, 90, 70, 120)[0] }), 60, 105), ['in a house']); assert.deepEqual(says(tile({ railn: [2], rail: [6000, 0, 6000, 30000] }), 61, 105), ['on a railway']);
});

const python = ['python3', 'python'].find((p) => spawnSync(p, ['-c', 'import numpy, shapely']).status === 0);
test('rows stand square to a deck that bends, wholly below it, and let a street through', { skip: python ? false : 'needs Python with numpy and shapely' }, () => {
  const out = execFileSync(python, ['-c', `
import json, math, sys; sys.path.insert(0, "pipeline")
import shapely, posts
line = shapely.LineString([(0, 0), (100, 0)] + [(100 + 80 * math.sin(a / 20), 80 - 80 * math.cos(a / 20)) for a in range(1, 32)]); deck = line.buffer(6, cap_style="flat"); street = shapely.box(40, -50, 54, 50)
print(json.dumps([[*r[:4], *[[r[0] + r[2] * c, r[1] + r[3] * c] for c in r[6:]]] for r in posts.rows(deck, [street])]))`], { cwd: new URL('..', import.meta.url) }), rows = JSON.parse(out);
  assert.ok(rows.length >= 7 && rows.length <= 13, `${rows.length} rows on 225 m`);
  for (const [x, y, ux, uy, ...at] of rows) {
    const bend = x > 100, along = bend ? [80 - y, x - 100].map((v) => v / Math.hypot(x - 100, y - 80)) : [1, 0]; assert.ok(Math.abs(ux * along[0] + uy * along[1]) < .25, `the row at ${x}, ${y} lies across the deck`);
    assert.ok(at.length); for (const [a, b] of at) { assert.ok(Math.abs(a > 100 ? Math.hypot(a - 100, b - 80) - 80 : b) < 4.9, `${a}, ${b} lies below the deck`); assert.ok(a < 40 - 1.7 || a > 54 + 1.7 || Math.abs(b) > 50, `${a}, ${b} is not in the street`); }
  }
});
