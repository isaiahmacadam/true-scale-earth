// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The soft lights that lit shop windows throw on the sidewalk, along the plain shop walls of a tile: [x, y, z of the pavement]
// for each of them, in metres from the corner of the tile. The worker finds them, so that they are there from any distance.
export const SHOP = { every: 5, out: 1.6, height: 2.6, reach: 8, power: .34 };

// below comes from styles.js and is handed over, see tools/alone.mjs
export function shine({ pos, nor, fac, sty }, below) {
  const o = []; for (let i = 0; i + 4 < fac.length; i += 4) {
    if (!(sty[i + 1] & 1) || fac[i] !== 0 || Math.abs(fac[i + 1] / 100 - below) > .6 || Math.abs(nor[i + 1]) > 63) continue; const len = fac[i + 2] / 100, n = Math.round(len / SHOP.every); if (n < 1 || fac[i + 4] < len * 99) continue;
    const p = i / 4 * 3, on = (e, f) => pos[p + e] + (pos[p + 3 + e] - pos[p + e]) * f + nor[i + e] / 127 * SHOP.out; for (let k = 0; k < n; k++) o.push(on(0, (k + .5) / n), -on(2, (k + .5) / n), pos[p + 1]);
  } return new Float32Array(o);
}
