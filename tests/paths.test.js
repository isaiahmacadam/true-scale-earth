// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Paved ways from doors over the lawn and paving before shops (pipeline/22_paths.py): each one begins at a front and is no longer than it says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';

const dir = new URL('../public/data/vancouver/', import.meta.url), raw = (f) => { const b = gunzipSync(readFileSync(new URL(f, dir))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const tiles = readdirSync(new URL('tiles/', dir)).map((f) => [f, raw(`tiles/${f}`)]).filter(([, d]) => d.path);
test('ways over lawns lead from a front, stay short and wide enough to walk on', { skip: !tiles.length && 'the map files have no ways yet: run pipeline/22_paths.py' }, () => {
  let n = 0; for (const [f, d] of tiles) {
    const s = existsSync(new URL(`shops/${f}`, dir)) ? raw(`shops/${f}`) : null; assert.ok(s, `${f} has ways but no doors`); const doors = []; for (let i = 0; i < s.wall.length; i += 4) doors.push([0, 1, 2, 3].map((k) => s.wall[i + k] * s.meta.step - (k & 1 ? d.meta.y : d.meta.x)));
    for (let i = 0; i < d.path.length; i += 5, n++) { const [a, b, x, y, w] = d.path.subarray(i, i + 5), L = Math.hypot(x - a, y - b) / 50; assert.ok(L > .8 && L < 27 && w >= 50 && w < 500, `${f}: ${L} m long, ${w / 50} m wide`); assert.ok(doors.some(([u, v, p, q]) => { const t = Math.max(0, Math.min(1, ((a / 50 - u) * (p - u) + (b / 50 - v) * (q - v)) / ((p - u) ** 2 + (q - v) ** 2))); return Math.hypot(u + (p - u) * t - a / 50, v + (q - v) * t - b / 50) < .2; }), `${f}: no front at ${a / 50}, ${b / 50}`); }
  }
  assert.ok(n > 500, `only ${n}`);
});
