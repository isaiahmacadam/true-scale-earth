// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Rock and sand of the shore (`fore` in the tiles) that stands alone in the water on a few square metres is no island: it is what a wall, a step
// or a pier left of a slope, drawn as a flat splinter that sticks out of the sea. pipeline/overhead.py `lone()` sinks it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs';

const data = new URL('../public/data/vancouver/', import.meta.url), open = (f) => { const b = gunzipSync(readFileSync(new URL(f, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', data)));
const T = man.tile, S = T + 1, ABOVE = man.seaLevel, SMALL = 12, FLAT = .15;      // a hand's breadth out of the water is a shoal that the waves cover

test('no splinter of rock or sand stands alone in the water', () => {
  const land = landOf(open('terrain.bin'), man, data), high = new Map(), bad = []; let rocks = 0;
  for (const f of readdirSync(new URL('tiles/', data))) {
    const { arrays = null, meta, ...rest } = open(`tiles/${f}`), h = (arrays || rest).fore, m = meta || rest; if (!h?.length) continue;
    for (let j = 0; j <= T; j++) for (let i = 0, v = 0; i <= T; i++) { v = v + h[j * S + i] & 65535; if (v && (v & 1023) / 100 - 1 > ABOVE) high.set(`${m.x + i},${m.y + j}`, (v & 1023) / 100 - 1); }
  }
  const seen = new Set(), dry = (x, y) => high.has(`${x},${y}`) ? 1 : land.ground(x, y) > ABOVE ? 2 : 0;
  for (const start of high.keys()) {
    if (seen.has(start)) continue; seen.add(start); rocks++; const todo = [start.split(',').map(Number)], own = [todo[0]]; let ashore = false;
    while (todo.length) { const [x, y] = todo.pop(); for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { const k = `${x + dx},${y + dy}`, d = dry(x + dx, y + dy); if (d === 2) ashore = true; if (d === 1 && !seen.has(k)) { seen.add(k); todo.push([x + dx, y + dy]); own.push([x + dx, y + dy]); } } }
    const top = Math.max(...own.map((p) => high.get(`${p}`))); if (!ashore && own.length <= SMALL && top > ABOVE + FLAT) bad.push(`${own[0]}: ${top.toFixed(1)} m high`);
  }
  assert.ok(rocks > 100, `${rocks} pieces of shore`); assert.deepEqual(bad, []);
});
