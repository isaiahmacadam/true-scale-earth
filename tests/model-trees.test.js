// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The trees of the map and the laser scan know nothing about hand-made buildings. tools/built.mjs lists what those fill from the ground up, and
// pipeline/06_nature_props.py leaves the trees out there: none may grow through a wall or a roof.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Site } from '../src/world/site.js'; import { landOf } from '../tools/rock.mjs';

const data = new URL('../public/data/vancouver/', import.meta.url), open = (f) => { const b = gunzipSync(readFileSync(new URL(f, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', data)));

test('no mapped tree grows through a hand-made building', async () => {
  const terrain = landOf(open('terrain.bin'), man, data), solids = [], G = 40, cells = new Map(), bad = []; let name = '';
  class Noted extends Site { solid(line, top, closed = true) { if (closed && line.length > 2 && top > Math.max(...line.map(([x, y]) => terrain.ground(x, y))) + 4) solids.push([line, name]); return super.solid(line, top, closed); } }
  for (name of man.models) (await import(`../cities/vancouver/models/${name}.js`)).build(new Noted(terrain));
  for (const s of solids) { const xs = s[0].map((p) => p[0]), ys = s[0].map((p) => p[1]); for (let i = Math.floor(Math.min(...xs) / G); i <= Math.max(...xs) / G; i++) for (let j = Math.floor(Math.min(...ys) / G); j <= Math.max(...ys) / G; j++) { const k = `${i},${j}`; cells.has(k) ? cells.get(k).push(s) : cells.set(k, [s]); } }
  const inside = (x, y, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  for (const f of readdirSync(new URL('tiles/', data))) { const { arrays = null, meta, ...rest } = open(`tiles/${f}`), A = arrays || rest, t = A.txy, m = meta || A; for (let i = 0; i < t.length; i += 2) { const x = m.x + t[i] / 50, y = m.y + t[i + 1] / 50, hit = cells.get(`${Math.floor(x / G)},${Math.floor(y / G)}`)?.find(([l]) => inside(x, y, l)); if (hit) bad.push(`${hit[1]} at ${x.toFixed(1)}, ${y.toFixed(1)}`); } }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} trees`);
});
