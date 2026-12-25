// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the land runs gently into the water, no quay wall stands at its edge. pipeline/shore.py `open_shore()` finds these shores in the laser scan.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { foreOf } from '../src/city/distant.js';

const data = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', data))), T = man.tile, had = new Map();
const tile = (i, j) => { const k = `${i}_${j}`; if (!had.has(k)) { let d = null; try { const b = gunzipSync(readFileSync(new URL(`tiles/${k}.bin`, data))); d = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } catch { /* no such tile: open water */ } had.set(k, d); } return had.get(k); };
// metres of wall by the water within `r` of a place
function wall(x, y, r = 25) {
  let sum = 0; const gx = Math.floor((x - man.grid[0]) / T), gy = Math.floor((y - man.grid[1]) / T);
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) {
    const d = tile(i, j); if (!d?.shore) continue; let o = 0;
    for (const n of d.shoren) { for (let k = 0; k < n - 1; k++) { const [ax, ay, bx, by] = [0, 1, 2, 3].map((q) => d.shore[(o + k) * 2 + q] / 50 + (q % 2 ? d.meta.y : d.meta.x)); if (Math.hypot((ax + bx) / 2 - x, (ay + by) / 2 - y) < r) sum += Math.hypot(bx - ax, by - ay); } o += n; }
  }
  return sum;
}

test('natural shores run into the water without a wall', () => {
  for (const [name, x, y] of [['English Bay', -1293, -644], ['below Point Grey Road', -3271, -1273], ['Deadman\'s Island', -33, 1187], ['Ambleside', -1196, 3760]]) assert.ok(wall(x, y) < 8, `${name}: ${wall(x, y).toFixed()} m of wall`);
});
test('real quays keep theirs', () => {
  for (const [name, x, y] of [['Yaletown', 331, -1308], ['Coal Harbour', -700, 921], ['Olympic Village', 1061, -1394]]) assert.ok(wall(x, y) > 15, `${name}: ${wall(x, y).toFixed()} m of wall`);
});
test('Lost Lagoon is no sea: earth holds its bank, and no rock or sand of the sea shore lies on its south side', () => {
  // the rule for natural shores once took the lagoon too, which lies at the height of the sea: a strip of rock 3 m wide buried its grass and reeds.
  // In the north and west the scan itself saw some gravel above the water, that may stay
  const rock = new Map(), strip = (x, y) => { const d = tile(Math.floor((x - man.grid[0]) / T), Math.floor((y - man.grid[1]) / T)); if (!d?.fore?.length) return false; if (!rock.has(d)) rock.set(d, foreOf(d.fore)); const h = rock.get(d)[Math.round(y - d.meta.y) * 401 + Math.round(x - d.meta.x)]; return h && !(h & 2048) && (h & 1023) / 100 - 1 > man.seaLevel; };
  const lake = man.lakes.reduce((a, b) => (b.p.length > a.p.length ? b : a)).p; let near = 0, n = 0; assert.ok(lake.some((v, i) => i % 2 === 0 && Math.hypot(v + 1654, lake[i + 1] - 1149) < 60), 'the longest outline is not Lost Lagoon');
  for (let i = 0; i < lake.length; i += 2) { const [x, y] = [lake[i], lake[i + 1]]; if (y > 1200 || x > -1250) continue; n++; let hit = 0; for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) if (strip(x + a, y + b)) hit = 1; near += hit; }
  assert.ok(n > 60, `only ${n} corners were looked at`); assert.ok(near < n * .05, `the strip of the sea shore lies at ${near} of ${n} corners of its bank`); assert.ok(wall(-1654, 1149) > 15, 'nothing closes the side of the bank');
});
