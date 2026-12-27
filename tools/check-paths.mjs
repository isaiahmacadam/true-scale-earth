// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does grass stand on a path, or does a lawn stay bare? The lawns draw their blades after a small map of what is paved around you (src/world/lawn.js).
// Here that map is compared with the ground itself, everywhere in the city, and in the order in which a visitor gets it: a tile comes first,
// its exact ground a moment later. The map once stayed as empty as it was before, and blades covered the paths.
// usage: node tools/check-paths.mjs [city]        lists the worst places. The limit is in tools/limits.json
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import '../src/city/terrain.js'; import { U } from '../src/core/shared.js'; import { parse } from '../src/city/format.js'; import { Wear } from '../src/world/lawn.js';

const N = 256, EACH = 2, SOFT = 1, SPOT = 3, GRASS = new Set([2, 10]);      // cells a metre, metres beside an edge that may be either, and square metres that count as a place

// the material that lies on top in every cell of a tile, 255 where there is none or where a bridge passes over the ground
export function topmost({ pos, mat, idx }, size, q = EACH) {
  const n = size * q, top = new Uint8Array(n * n).fill(255), high = new Float32Array(n * n).fill(-1e9), low = new Float32Array(n * n).fill(1e9);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], ax = pos[a], ay = -pos[a + 2], bx = pos[b], by = -pos[b + 2], cx = pos[c], cy = -pos[c + 2], w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(w) < 1e-6) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(ay, by, cy) * q - .5)), J = Math.min(n - 1, Math.max(ay, by, cy) * q - .5); j <= J; j++) for (let i = Math.max(0, Math.ceil(Math.min(ax, bx, cx) * q - .5)), I = Math.min(n - 1, Math.max(ax, bx, cx) * q - .5); i <= I; i++) {
      const x = (i + .5) / q, y = (j + .5) / q, u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w; if (u < 0 || v < 0 || u + v > 1) continue;
      const z = u * pos[a + 1] + v * pos[b + 1] + (1 - u - v) * pos[c + 1], k = j * n + i; if (z < low[k]) low[k] = z; if (z > high[k]) { high[k] = z; top[k] = mat[idx[t] * 4]; }
    }
  }
  for (let k = 0; k < top.length; k++) if (high[k] - low[k] > 1.5) top[k] = 255;
  return top;
}
// what the shader makes of the map at a point: below 0 blades stand there
export const paved = (d, wear, x, y) => { const u = x - wear.x + N / 2 - .5, v = y - wear.y + N / 2 - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, at = (a, b) => d[(N * N * 3 + b * N + a) * 4] / 255; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g - .5; };

export async function checkPaths(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url), only = null) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), S = man.tile, q = EACH, n = S * q, out = [];
  const send = globalThis.postMessage, get = globalThis.fetch, map = U.uLitter.value; let got; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: raw('terrain.bin'), extent: man.extent, sea: man.seaLevel } } });
  U.uLitter.value = { image: { data: new Uint8Array(N * N * 4 * 4) } }; const d = U.uLitter.value.image.data; let grass = 0, paths = 0;
  for (const [ti, tj] of man.tiles) {
    const id = `${ti}_${tj}`; if (only && !only.includes(id)) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, near: true } }); const g = got; if (!g.foot) continue;
    const top = topmost(g.ground, S), lawn = Uint8Array.from(top, (m) => +GRASS.has(m)); if (!lawn.includes(1)) continue; const r = SOFT * q, spots = new Map();
    for (const [cx, cy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
      const t = { trees: g.trees || [], objs: [] }, town = { tiles: new Map([[id, t]]), man, version: 1, floors: 0, near: () => [t] }, wear = new Wear(town), x = g.x + cx * S, y = g.y + cy * S; wear.update(x, y);
      t.foot = g.foot; t.rim = g.rim; town.floors++; for (let k = 0; k < 40; k++) wear.update(x, y);        // the exact ground comes later than the tile
      for (let j = Math.round((cy - .25) * n) + r; j < Math.round((cy + .25) * n) - r; j++) for (let i = Math.round((cx - .25) * n) + r; i < Math.round((cx + .25) * n) - r; i++) {
        const k = j * n + i, m = lawn[k]; if (top[k] === 255) continue; let same = true; for (let b = -r; b <= r && same; b++) for (let a = -r; a <= r; a++) if (lawn[k + b * n + a] !== m || top[k + b * n + a] === 255) { same = false; break; } if (!same) continue;
        const px = g.x + (i + .5) / q, py = g.y + (j + .5) / q, p = paved(d, wear, px, py), hard = ![4, 9, 32].includes(top[k]); if (m) grass++; else if (hard) paths++; else continue;
        if (m ? p > .1 : p < -.1) { const key = `${m ? 'bare lawn' : 'grass on paving'} ${Math.floor(px / 10)} ${Math.floor(py / 10)}`, o = spots.get(key) || { what: m ? 'bare lawn' : 'grass on paving', x: px, y: py, on: top[k], n: 0 }; o.n++; spots.set(key, o); }
      }
    }
    for (const o of spots.values()) if (o.n / q / q >= SPOT) out.push({ ...o, size: o.n / q / q });
  }
  globalThis.postMessage = send; globalThis.fetch = get; U.uLitter.value = map; out.sort((a, b) => b.size - a.size); out.grass = grass / q / q; out.paths = paths / q / q; return out;
}
export const sayPath = (o) => `${o.what}: ${o.size.toFixed(0)} m² at ${o.x.toFixed(0)}, ${o.y.toFixed(0)} (material ${o.on})`;

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const all = await checkPaths(process.argv[2]); console.log(`${all.length} places, out of ${(all.grass / 1e4).toFixed(0)} ha of lawn and ${(all.paths / 1e4).toFixed(0)} ha of paving`); for (const o of all.slice(0, 30)) console.log(sayPath(o)); }
