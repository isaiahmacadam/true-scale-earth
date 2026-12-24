// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two surfaces may not lie in the same place: they flicker, or the wrong one shows. Samples the ground of every tile as it is
// drawn, every 2 metres, and reports where two different materials that face up are less than 12 cm apart.
// usage: node tools/check-overlap.mjs [city]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js';
import '../src/city/terrain.js';      // so that the tile worker can read the land from the file

const THIN = new Set([12, 13, 16]);                    // kerbs, granite edges and rails lie on top of a surface on purpose
export async function checkOverlap(city = 'vancouver', step = 2, base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), S = man.tile;
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  const n = S / step, spots = new Map(); let count = 0;
  for (const [i, j] of man.tiles) {
    await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    const { pos, nor, mat, idx } = d.ground, seen = Array(n * n);
    for (let q = 0; q < idx.length; q += 3) {
      const [a, b, c] = [idx[q], idx[q + 1], idx[q + 2]]; if (nor[a * 4 + 1] < 40 || THIN.has(mat[a * 4])) continue; const m = mat[a * 4], ax = pos[a * 3], ay = -pos[a * 3 + 2], bx = pos[b * 3], by = -pos[b * 3 + 2], cx = pos[c * 3], cy = -pos[c * 3 + 2], w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(w) < 1e-6) continue;
      for (let v = Math.max(0, Math.ceil(Math.min(ay, by, cy) / step)); v < n && v * step <= Math.max(ay, by, cy); v++) for (let u = Math.max(0, Math.ceil(Math.min(ax, bx, cx) / step)); u < n && u * step <= Math.max(ax, bx, cx); u++) {
        const x = u * step, y = v * step, e = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w, f = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w; if (e < 1e-4 || f < 1e-4 || e + f > 1 - 1e-4) continue; const z = e * pos[a * 3 + 1] + f * pos[b * 3 + 1] + (1 - e - f) * pos[c * 3 + 1], l = seen[v * n + u] ||= []; count++;
        for (const [p, h] of l) if (p !== m && Math.abs(h - z) < .12) { const k = `${Math.floor((x + d.x) / 60)},${Math.floor((y + d.y) / 60)},${Math.min(p, m)},${Math.max(p, m)}`, s = spots.get(k); s ? s.n++ : spots.set(k, { n: 1, x: Math.round(x + d.x), y: Math.round(y + d.y), kinds: [Math.min(p, m), Math.max(p, m)] }); } l.push([m, z]);
      }
    }
  }
  globalThis.fetch = real; return { count, spots: [...spots.values()].sort((a, b) => b.n - a.n) };
}
export const sayOverlap = (o) => `materials ${o.kinds.join(' and ')} lie in the same place at ${o.x}, ${o.y}, about ${o.n * 4} m2`;
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const r = await checkOverlap(process.argv[2]); for (const o of r.spots.slice(0, 40)) console.log('WRONG', sayOverlap(o)); console.log(`${r.count} points looked at, ${r.spots.length || 'no'} places where two surfaces lie in one`); process.exitCode = r.spots.length ? 1 : 0; }
