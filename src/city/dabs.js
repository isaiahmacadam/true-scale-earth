// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the walls of a tile add to the map of colours that mirrors read (world/tones.js), five numbers for each dab: place in the tile, brightness (as
// a square root), how warm the colour is (0 is the middle), share of glass. Made in the tile worker, for it goes through every wall.

export const CELL = 8; const IN = 1.6;                  // metres; a wall colours the cell this far behind it
// how much of a wall is glass, by the name of its style
const GLASS = { condo: .75, glassoffice: .92, slab: .45, brick: .30, stucco: .28, house: .15, ribbon: .5, shed: .06, stone: .32 };

// styles: the numbers of the styles, from styles.js. They are handed over, because this file may import nothing that the worker itself uses: see tools/alone.mjs
export function dabs({ pos, nor, sty, col, idx }, styles) {
  const glass = []; for (const k in GLASS) glass[styles[k]] = GLASS[k]; const out = []; for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], c = a * 4; if (Math.abs(nor[c + 1]) > 60 || col[c + 3] > 127) continue; let lo = a, hi = a, far = 0;      // roofs and floors are left out; the two corners that lie furthest apart are the run of the wall
    for (const [p, q] of [[a, idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], a]]) { const l = Math.hypot(pos[p * 3] - pos[q * 3], pos[p * 3 + 2] - pos[q * 3 + 2]); if (l > far) { far = l; lo = p; hi = q; } }
    if (far < .5) continue; const [r, g, l] = [col[c] / 255, col[c + 1] / 255, col[c + 2] / 255], light = Math.sqrt(.3 * r * r + .5 * g * g + .2 * l * l), warm = (r * r - l * l) / Math.max(r * r + l * l, .02), n = Math.ceil(far / (CELL * .7));
    for (let s = 0; s <= n; s++) { const f = s / n; out.push(pos[lo * 3] + (pos[hi * 3] - pos[lo * 3]) * f - nor[c] / 127 * IN, -pos[lo * 3 + 2] - (pos[hi * 3 + 2] - pos[lo * 3 + 2]) * f + nor[c + 2] / 127 * IN, light, warm, glass[sty[c]] ?? .3); }
  }
  return new Float32Array(out);
}
