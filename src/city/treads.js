// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the drawn ground tells the sounds and the grass. Loaded by the tile worker together with seams.js. P, A and I are the corners, the
// surfaces and the triangles of the ground, M the numbers of the surfaces, GIVES those that are soft like a lawn.

// What lies underfoot, one number for each square metre of a tile and 255 where there is nothing: for the sounds, so that the page
// need not keep the shapes themselves. And how far the drawn lawn lies above the land's own height there, in steps of 2 mm (-128: no
// lawn): its triangles are up to some metres long and cut corners by a few centimetres, as much as a blade of grass is long.
export function underfoot(P, A, I, level, M) {
  const o = new Uint8Array(160000).fill(255), rise = new Int8Array(160000).fill(-128); for (let q = 0; q < I.n; q += 3) {
    const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, X = [P.a[a], P.a[b], P.a[c]], Y = [-P.a[a + 2], -P.a[b + 2], -P.a[c + 2]], w = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(w) < 1e-6) continue;
    const m = A.a[I.a[q] * 4], i0 = Math.max(0, Math.ceil(Math.min(...X) - .5)), i1 = Math.min(399, Math.floor(Math.max(...X) - .5)), j1 = Math.min(399, Math.floor(Math.max(...Y) - .5));
    for (let j = Math.max(0, Math.ceil(Math.min(...Y) - .5)); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * 400 + i; if (o[k] !== 255) continue; const x = i + .5, y = j + .5, u = ((X[1] - x) * (Y[2] - y) - (X[2] - x) * (Y[1] - y)) / w, v = ((X[2] - x) * (Y[0] - y) - (X[0] - x) * (Y[2] - y)) / w; if (u >= 0 && v >= 0 && u + v <= 1) { o[k] = m; if (m === M.grass || m === M.turf) rise[k] = Math.max(-127, Math.min(127, (P.a[a + 1] * u + P.a[b + 1] * v + P.a[c + 1] * (1 - u - v) - level(x, y)) * 500)); }
    }
  } return [o, rise];
}

// Where the edge of a lawn runs through a square metre: its number times 32, plus how many of its 16 parts are paved, or water or a house. For the worn
// edges of paths, see lawn.js. Only squares on a border are listed, a few thousand in a tile.
export function rims(o, P, A, I, M, GIVES) {
  const lawn = (m) => m === M.grass || m === M.turf, on = new Map(); for (let k = 0; k < 160000; k++) { const g = lawn(o[k]); if (k % 400 < 399 && lawn(o[k + 1]) !== g) { on.set(k, 0); on.set(k + 1, 0); } if (k < 159600 && lawn(o[k + 400]) !== g) { on.set(k, 0); on.set(k + 400, 0); } }
  if (!on.size) return null; for (const curb of [true, false]) for (let q = 0; q < I.n; q += 3) {      // the low 16 bits say which parts are known, the high ones which of them are paved. Curbs first: they lie on top of the lawn that goes on below them
    if ((A.a[I.a[q] * 4] === M.kerb) !== curb) continue;
    const a = I.a[q] * 3, b = I.a[q + 1] * 3, c = I.a[q + 2] * 3, x0 = P.a[a], y0 = -P.a[a + 2], x1 = P.a[b], y1 = -P.a[b + 2], x2 = P.a[c], y2 = -P.a[c + 2], w = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(w) < 1e-6) continue; const m = A.a[I.a[q] * 4], hard = !lawn(m) && !GIVES.has(m);
    const i0 = Math.max(0, Math.floor(Math.min(x0, x1, x2))), i1 = Math.min(399, Math.floor(Math.max(x0, x1, x2))), j1 = Math.min(399, Math.floor(Math.max(y0, y1, y2)));
    for (let j = Math.max(0, Math.floor(Math.min(y0, y1, y2))); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      let v = on.get(j * 400 + i); if (v === undefined || (v & 65535) === 65535) continue;
      for (let s = 0; s < 16; s++) { if (v >>> s & 1) continue; const x = i + ((s & 3) + .5) / 4, y = j + ((s >> 2) + .5) / 4, e = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / w, f = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / w; if (e >= 0 && f >= 0 && e + f <= 1) v |= (hard ? 65537 : 1) << s; }
      on.set(j * 400 + i, v);
    }
  } return Uint32Array.from(on, ([k, v]) => { let n = 0; for (v = v >>> 16 | ~v & 65535; v; v &= v - 1) n++; return k * 32 + n; });
}
