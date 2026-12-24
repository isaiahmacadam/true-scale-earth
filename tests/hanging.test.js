// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { cells, loose } from '../tools/check-hanging.mjs';

// a flat square of 2 m at a height, as two triangles
const slab = (x, z) => [x, 0, z, x + 2, 0, z, x + 2, 2, z, x, 0, z, x + 2, 2, z, x, 2, z], N = 65536 * 2048, at = (i, j, k) => (i + 32768) * N + (j + 32768) * 2048 + k + 64;
const pieces = (...t) => { const all = new Set(), held = new Set(); cells(t.flat(), (i, j, k) => { all.add(at(i, j, k)); if (k < 2) held.add(at(i, j, k)); }); return loose(all, held).length; };
test('a piece in the air is loose, one that touches the rest is not', () => {
  assert.equal(pieces(slab(0, 0)), 0); assert.equal(pieces(slab(0, 0), slab(0, 5)), 1); assert.equal(pieces(slab(0, 0), slab(100, 5), slab(200, 5)), 2);
  assert.equal(pieces(slab(0, 0), [0, 0, 0, 0, 2, 0, 0, 0, 5], slab(0, 5)), 0);
});
test('every loose piece that may stay says why', () => { for (const [name, m] of Object.entries(JSON.parse(readFileSync(new URL('../cities/vancouver/hanging.json', import.meta.url))).models)) assert.ok((m.todo || m.why)?.length > 10 && (m.all || m.places.length), name); });
