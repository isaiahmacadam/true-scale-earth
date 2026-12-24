// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Paving is level or gently sloped. It never hangs down over a quay, into a sunken court or into a light well: there the city
// builds a wall, steps or a ramp. Adds up the drawn paving that is steeper than 1 in 3, outside buildings and streets.
// One sum counts, not one for the shore and one for inland: how much lies by the water depends on how finely a map draws the
// water line, so two maps can't be compared that way. The two parts are only there to find the places.
// usage: node tools/check-bent.mjs [city]        lists the largest places, east and north in metres
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs';

const STEEP = 1 / 3, SHORE = 12, CELL = 40, PAVING = new Set([1, 3, 6, 7, 11, 18, 19, 20, 21, 22, 23, 24, 25]);      // material numbers of tile.worker.js: sidewalks, paths, plazas, seawalls
const inside = (ring, x, y) => { let odd = false; for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if ((ring[i + 1] > y) !== (ring[j + 1] > y) && x < (ring[j] - ring[i]) * (y - ring[i + 1]) / (ring[j + 1] - ring[i + 1]) + ring[i]) odd = !odd; return odd; };
// outlines of the roofs of a tile, from its list of [height, rings, (points, x, y, ...), triangles, ...]
function outlines(r) { const out = []; for (let i = 0; i < r.length;) { const n = r[i + 1]; i += 2; for (let k = 0; k < n; k++) { const m = r[i++]; if (!k) out.push(Array.from(r.subarray(i, i + m * 2))); i += m * 2; } i += 1 + r[i] * 9; } return out.map((p) => { const x = p.filter((_, i) => !(i & 1)), y = p.filter((_, i) => i & 1); return { p, x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; }); }

export async function checkBent(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base);
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const wet = (x, y) => T.ground(x, y) < man.seaLevel - .2, byWater = (x, y) => { for (let a = 0; a < 12; a++) for (const r of [SHORE / 3, SHORE * 2 / 3, SHORE]) if (wet(x + Math.cos(a * Math.PI / 6) * r, y + Math.sin(a * Math.PI / 6) * r)) return true; return false; }, spots = new Map(); let shore = 0, land = 0, all = 0;
  for (const [i, j] of man.tiles) {
    await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error); const { pos, nor, mat, idx } = d.ground, roofs = outlines(d.roofs);
    for (let q = 0; q < idx.length; q += 3) {
      const [a, b, c] = [idx[q], idx[q + 1], idx[q + 2]]; if (!PAVING.has(mat[a * 4]) || nor[a * 4 + 1] < 20) continue; const ux = pos[b * 3] - pos[a * 3], uh = pos[b * 3 + 1] - pos[a * 3 + 1], uy = pos[b * 3 + 2] - pos[a * 3 + 2], vx = pos[c * 3] - pos[a * 3], vh = pos[c * 3 + 1] - pos[a * 3 + 1], vy = pos[c * 3 + 2] - pos[a * 3 + 2], w = ux * vy - vx * uy; if (Math.abs(w) < .02) continue;
      const area = Math.abs(w) / 2; all += area; if (Math.hypot((uh * vy - vh * uy) / w, (vh * ux - uh * vx) / w) < STEEP) continue; const x = d.x + (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, y = d.y - (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3; if (roofs.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1 && inside(r.p, x, y))) continue;
      const sea = byWater(x, y), k = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`, s = spots.get(k) || { n: 0, x: 0, y: 0, sea: 0 }; s.n += area; s.x += x * area; s.y += y * area; if (sea) { s.sea += area; shore += area; } else land += area; spots.set(k, s);
    }
  }
  globalThis.fetch = real; return { all, shore, land, spots: [...spots.values()].map((s) => ({ x: Math.round(s.x / s.n), y: Math.round(s.y / s.n), m2: Math.round(s.n), sea: s.sea > s.n / 2 })).sort((a, b) => b.m2 - a.m2) };
}
export const sayBent = (s) => `${s.m2} m2 at ${s.x}, ${s.y}${s.sea ? ', by the water' : ''}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const r = await checkBent(process.argv[2]); console.log(`Paving steeper than 1 in 3, of ${Math.round(r.all)} m2: ${Math.round(r.shore)} m2 by the water, ${Math.round(r.land)} m2 inland`); for (const s of r.spots.slice(0, 40)) console.log('  ' + sayBent(s)); for (const s of r.spots.filter((s) => s.sea).slice(0, 25)) console.log('  sea ' + sayBent(s)); }
