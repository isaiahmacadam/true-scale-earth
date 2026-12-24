// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What lies underfoot at a place, to the square metre: a number as in core/materials.js, 255 for nothing, undefined while the exact
// ground of its tile is not loaded. tiles: those of the city by name, each with the `foot` that tile.worker.js made; man: city.json
export function foot(tiles, man, x, y) { const S = man.tile, e = man.grid || man.extent, i = Math.floor((x - e[0]) / S), j = Math.floor((y - e[1]) / S); return tiles.get(`${i}_${j}`)?.foot?.[Math.min(399, y - e[1] - j * S | 0) * 400 + Math.min(399, x - e[0] - i * S | 0)]; }
