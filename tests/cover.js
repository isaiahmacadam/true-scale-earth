// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// what lies on the ground of a tile, a letter for every half metre: s street, w sidewalk or path, h house
export function cover(t, S) {
  const N = S * 2, G = new Uint8Array(N * N), STREET = [0, 27, 28], WAY = [1, 7];
  const fill = (rings, v) => { let y0 = Infinity, y1 = -Infinity; for (const r of rings) for (const [, y] of r) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } for (let y = Math.max(0, Math.floor(y0 * 2)); y < Math.min(N, y1 * 2); y++) { const h = (y + .5) / 2, X = []; for (const r of rings) for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; if (a[1] <= h !== b[1] <= h) X.push(a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1])); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.ceil(X[k] * 2 - .5)); x < Math.min(N, X[k + 1] * 2 - .5); x++) G[y * N + x] = v; } };
  let v = 0, o = 0; for (let k = 0; k < t.gmat.length; k++) { const c = STREET.includes(t.gmat[k]) ? 115 : WAY.includes(t.gmat[k]) ? 119 : 0; if (c) for (let q = o; q < o + t.gni[k]; q += 3) fill([[0, 1, 2].map((r) => [t.gv[v + t.gi[q + r] * 2] / 100, t.gv[v + t.gi[q + r] * 2 + 1] / 100])], c); v += t.gnv[k] * 2; o += t.gni[k]; }
  let q = 0; o = 0; for (let b = 0; b < t.pr.length; b++) { const R = []; for (let r = 0; r < t.pr[b]; r++, q++) { const ring = []; for (let k = 0; k < t.rn[q]; k++, o += 2) ring.push([t.xy[o] / 50, t.xy[o + 1] / 50]); R.push(ring); } fill(R, 104); }
  return (x, y) => x < 0 || y < 0 || x >= S || y >= S ? 0 : G[(y * 2 | 0) * N + (x * 2 | 0)];
}
