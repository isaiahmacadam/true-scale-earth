// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Marks a triangle of the ground in maps of a tile that hold one bit for every half metre, 800 by 800. A bit is set where the middle of its square
// lies in the triangle. to: the maps; P: the corners as x, height, -y in metres; a, b, c: where in P the three begin.
export function fill(to, P, a, b, c) {
  const x0 = P[a] * 2, y0 = -P[a + 2] * 2, x1 = P[b] * 2, y1 = -P[b + 2] * 2, x2 = P[c] * 2, y2 = -P[c + 2] * 2, w = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(w) < 1e-6) return;
  const i0 = Math.max(0, Math.floor(Math.min(x0, x1, x2))), i1 = Math.min(799, Math.max(x0, x1, x2)), j1 = Math.min(799, Math.max(y0, y1, y2));
  for (let j = Math.max(0, Math.floor(Math.min(y0, y1, y2))); j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = i + .5, y = j + .5, u = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / w, v = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / w;
    if (u >= 0 && v >= 0 && u + v <= 1) { const k = j * 800 + i, bit = 1 << (k & 7); for (const map of to) map[k >> 3] |= bit; }
  }
}

// Only the 8 m cells cut by an edge have separate paving triangles. Keep the road
// ones in centimetres for the wheels. A half-metre bit can straddle a diagonal curb.
export function streets(d, road) {
  const rows = new Array(2500);
  let size = 0;
  for (let k = 0, v = 0, q = 0; k < d.gmat.length; v += 2 * d.gnv[k], q += d.gni[k++]) {
    if (!road.has(d.gmat[k])) continue;
    for (let n = q; n < q + d.gni[k]; n += 3) {
      const a = v + d.gi[n] * 2, b = v + d.gi[n + 1] * 2, c = v + d.gi[n + 2] * 2, p = d.gv;
      const i = (p[a] + p[b] + p[c]) / 2400 | 0, j = (p[a + 1] + p[b + 1] + p[c + 1]) / 2400 | 0;
      (rows[j * 50 + i] ||= []).push(p[a], p[a + 1], p[b], p[b + 1], p[c], p[c + 1]);
      size += 6;
    }
  }
  if (!size) return null;
  const start = new Uint32Array(2501), xy = new Uint16Array(size);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i]) xy.set(rows[i], start[i]);
    start[i + 1] = start[i] + (rows[i]?.length || 0);
  }
  return { start, xy };
}
