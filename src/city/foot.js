// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The lawn map uses the same materials in whole metres and in the sixteen smaller squares along an edge.
// Gravel counts as paving. Shore sand (32) stays soft in whole metres but keeps grass off at the edge.
export const lawn = (m) => m === 2 || m === 10, paved = (m) => !lawn(m) && m !== 4 && m !== 9 && m !== 32;

// What lies underfoot at a place, to the square metre: a number as in core/materials.js, 255 for nothing, undefined while the exact
// ground of its tile is not loaded. tiles: those of the city by name, each with the `foot` that tile.worker.js made; man: city.json
export function foot(tiles, man, x, y) { const S = man.tile, e = man.grid || man.extent, i = Math.floor((x - e[0]) / S), j = Math.floor((y - e[1]) / S); return tiles.get(`${i}_${j}`)?.foot?.[Math.min(399, y - e[1] - j * S | 0) * 400 + Math.min(399, x - e[0] - i * S | 0)]; }
// How far the lawn is drawn above the land's own height in the square metre i, j, in metres, and null where no grass is: its triangles cut corners
export function rise(tiles, man, i, j) { const S = man.tile, e = man.grid || man.extent, a = Math.floor((i - e[0]) / S), b = Math.floor((j - e[1]) / S), v = tiles.get(`${a}_${b}`)?.rise?.[(j - e[1] - b * S) * 400 + i - e[0] - a * S] ?? -128; return v === -128 ? null : v / 500; }

// Which quarters of a metre have grass. Between edges it is all or none, as recorded at the centre.
export function quarters(tiles, man, x, y) {
  const S = man.tile, e = man.grid || man.extent, i = Math.floor((x - e[0]) / S), j = Math.floor((y - e[1]) / S), t = tiles.get(`${i}_${j}`);
  if (!t?.foot) return 0;
  const k = Math.floor(y - e[1] - j * S) * 400 + Math.floor(x - e[0] - i * S);
  if (t.masks) {
    let l = 0, r = t.masks.length / 2;
    while (l < r) { const m = (l + r) >> 1, v = t.masks[m * 2]; if (v === k) return t.masks[m * 2 + 1]; if (v < k) l = m + 1; else r = m; }
  }
  return lawn(t.foot[k]) ? 65535 : 0;
}
