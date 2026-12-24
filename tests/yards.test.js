// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Beds, shrubs and hedges before apartment blocks (pipeline/22_yards.py): they grow on lawns, never in a street, on a sidewalk, in a house or across a paved way.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { cover } from './cover.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const side = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px), cross = ([a, b, c, d], [e, f, g, h]) => side(a, b, c, d, e, f) * side(a, b, c, d, g, h) < 0 && side(e, f, g, h, a, b) * side(e, f, g, h, c, d) < 0;
const skip = !existsSync(new URL('yards.bin', base)) && 'no file yet: run pipeline/22_yards.py', BARRIER = 6;

test('plants before apartment blocks stand on open ground', { skip }, () => {
  const man = JSON.parse(readFileSync(new URL('city.json', base))), d = raw('yards.bin'), u = d.meta.unit, S = man.tile; let l = 0, t = 0, seen = 0, all = 0, n = 0, plants = 0, wrong = 0, shut = 0, ways = 0;
  for (let q = 0; q < d.tiles.length; q += 5) { const [i, j, L, T] = d.tiles.subarray(q, q + 5), full = T - t > 100 && seen++ % 4 === 0, tile = full && raw(`tiles/${i}_${j}.bin`), at = full && cover(tile, S), B = [];
    for (let k = l; full && k < L; k++) { if (d.lk[k] >= BARRIER) continue; const ax = d.lx[k] * u, ay = d.ly[k] * u, dx = d.lu[k] * u, dy = d.lv[k] * u, m = Math.hypot(dx, dy); B.push([ax, ay, ax + dx, ay + dy]); for (let s = .5; s < m - .5; s += .5) { all++; if (at(ax + dx * s / m, ay + dy * s / m)) n++; } }
    for (let k = t; full && k < T; k++) { plants++; if (at(d.tx[k] * u, d.ty[k] * u)) wrong++; }
    if (full && tile.path) for (let k = 0; k + 4 < tile.path.length; k += 5) { ways++; if (B.some((b) => cross(b, Array.from(tile.path.subarray(k, k + 4), (v) => v / 50)))) shut++; }
    l = L; t = T; }
  assert.equal(l, d.lx.length); assert.equal(t, d.tx.length); assert.ok(plants > 1000 && all > 1000, `${plants} plants, ${all} half metres`);
  assert.ok(ways > 50 && !shut, `${shut} of ${ways} ways to a door shut by a hedge`);
  assert.ok(n / all < .004, `${n} of ${all} half metres of hedge`); assert.ok(wrong / plants < .004, `${wrong} of ${plants} plants`);
});
