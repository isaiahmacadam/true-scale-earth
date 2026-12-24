// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// All shops of a city in one piece, for tests: shops.bin lists the tiles that have some, shops/ holds one file for each.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { parse } from '../src/city/format.js';

export const read = (url) => { const b = gunzipSync(readFileSync(url)); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
export function readShops(base) {      // base: the city's folder in public/data, as a URL that ends in /
  const { types, tiles } = read(new URL('shops.bin', base)).meta, all = [];
  for (const id of tiles) { const { wall, rec, meta } = read(new URL(`shops/${id}.bin`, base)); for (let k = 0; k < rec.length / 8; k++) { const [type, name, line, walk, no, i, j, b] = rec.subarray(k * 8, k * 8 + 8), [ax, ay, bx, by] = [...wall.subarray(k * 4, k * 4 + 4)].map((v) => v * meta.step), W = Math.hypot(bx - ax, by - ay); all.push({ id, type: types[type], name: meta.names[name], line: meta.names[line], own: meta.fronts?.[meta.names[name]], walk, no, tile: `${i}_${j}`, b, a: [ax, ay], t: [(bx - ax) / W, (by - ay) / W], W, x: (ax + bx) / 2, y: (ay + by) / 2 }); } }
  return { types, tiles, all };
}
