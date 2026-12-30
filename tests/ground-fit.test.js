// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground is drawn in triangles. A long edge that is right in its middle can still run through a hill or over a dip on either side of it: a ridge in the woods, a dark groove in a lawn, or paving above or below the feet.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Crags } from '../src/city/profile.js'; import { Joints } from '../src/city/joints.js'; import { Terrain } from '../src/city/terrain.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
const T = new Terrain(raw('terrain.bin'), man.extent), send = globalThis.postMessage; globalThis.postMessage = () => {}; const { lay } = await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: T.parts(), extent: man.extent, sea: man.seaLevel, own: man.ownDecks } } }); globalThis.postMessage = send;
// as in tile.worker.js: streets lie on the land, everything else a kerb higher. Grass, gravel, woods and unpaved ground may be further off than what people walk and ride on
const STREET = new Set([0, 26, 27, 28, 29, 30]), SOFT = new Set([2, 8, 9, 11]), HARD = new Set([0, 1, 3, 5, 6, 7, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
// how far the edges of 2 m and more are off at their quarters, and where: only those whose ends lie on the land, for a bridge or a terrace has a height of its own
function quarters(id) {
  const d = raw(`tiles/${id}.bin`), { pos, nor, mat, idx } = lay(d, true).ground, { x: ox, y: oy } = d.meta, seen = new Set(), soft = [], hard = []; T.crags = new Crags(); T.crags.add(ox, oy, d.crag); T.joints = new Joints(); T.joints.add(ox, oy, d.joints);
  for (let t = 0; t < idx.length; t++) {
    const a = idx[t], b = idx[t % 3 === 2 ? t - 2 : t + 1], m = mat[a * 4], key = Math.min(a, b) * 4194304 + Math.max(a, b); if (seen.has(key) || !SOFT.has(m) && !HARD.has(m) || nor[a * 4 + 1] < 100 || nor[b * 4 + 1] < 100) continue; seen.add(key);
    const [ax, ay, az, bx, by, bz] = [a, b].flatMap((v) => [ox + pos[v * 3], oy - pos[v * 3 + 2], pos[v * 3 + 1] - (STREET.has(m) ? 0 : .15)]); if (Math.hypot(ax - bx, ay - by) < 2 || Math.abs(az - T.level(ax, ay)) > .01 || Math.abs(bz - T.level(bx, by)) > .01 || T.deck(ax, ay) !== null) continue;
    for (const f of [.25, .75]) { const x = ax + (bx - ax) * f, y = ay + (by - ay) * f; (SOFT.has(m) ? soft : hard).push([Math.abs(az + (bz - az) * f - T.level(x, y)), x, y]); }
  }
  return { soft, hard };
}
test('a long edge of the ground follows the land all along, not only in its middle', () => {
  for (const id of ['12_16', '3_9']) {
    const { soft, hard } = quarters(id), worst = hard.reduce((a, b) => b[0] > a[0] ? b : a); assert.ok(hard.length > 5000 && soft.length > 5000, `${hard.length} and ${soft.length} places in ${id}`);
    assert.ok(worst[0] < .035, `paving is ${worst[0]} m off at ${worst.slice(1)}`);
    const far = soft.filter((e) => e[0] > .1); assert.ok(far.length < 6, `lawns and woods are more than 10 cm off at ${far.length} places in ${id}, such as ${far[0]?.slice(1)}`);      // a few stay on steep banks, where the splitting ends
  }
});
