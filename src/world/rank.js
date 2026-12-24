// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two faces of a model in the same place would flicker, because a graphics card can't tell which one is in front. So the one
// that was added later gets a rank above the earlier one, and the material draws it a hair nearer (see closer() in shared.js).
const LEAST = .04, GAP = .03, MOST = 3, CELL = 10;               // twice the m² that count, m between two faces that count as one, the highest rank, m of a square

export function rank(parts) {
  const cells = new Map(); let ranked = 0;
  for (const g of parts) {
    const p = g.attributes.position.array, idx = g.index.array, C = g.attributes.color.array, K = g.attributes.kit.array;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
      let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.hypot(x, y, z); if (l < LEAST) continue; x /= l; y /= l; z /= l;
      // seen flat along its main direction: three corners, the box around them, and its look. Where that is the same, nobody can tell which one is in front.
      const n = [x, y, z], h = Math.abs(x) > .6 ? 0 : Math.abs(z) > .6 ? 2 : 1, u = h ? 0 : 1, w = h === 2 ? 1 : 2, k = idx[i] * 4, A = [p[a + u], p[a + w], p[b + u], p[b + w], p[c + u], p[c + w]];
      const t = { A, x0: Math.min(A[0], A[2], A[4]), x1: Math.max(A[0], A[2], A[4]), y0: Math.min(A[1], A[3], A[5]), y1: Math.max(A[1], A[3], A[5]), x, y, z, r: 0, look: [C[a], C[a + 1], C[a + 2], K[k] % 2, K[k + 1], K[k + 2], K[k + 3]].map((v) => Math.round(v * 50)).join() }, way = h * 2 + (n[h] > 0), mine = [];
      // compared square by square, each time by how high the two planes lie in the middle of that square
      for (let X = Math.floor(t.x0 / CELL); X * CELL < t.x1; X++) for (let Y = Math.floor(t.y0 / CELL); Y * CELL < t.y1; Y++) {
        const at = p[a + h] - (n[u] * ((X + .5) * CELL - p[a + u]) + n[w] * ((Y + .5) * CELL - p[a + w])) / n[h], m = Math.floor(at), key = (((X & 1023) * 1024 + (Y & 1023)) * 4096 + (m & 4095)) * 6 + way, gap = GAP / Math.abs(n[h]);
        for (const q of at - m < gap ? [m, m - 1] : at - m > 1 - gap ? [m, m + 1] : [m]) for (const [o, high] of cells.get(key + (((q & 4095) - (m & 4095)) * 6)) || []) if (o.r >= t.r && Math.abs(high - at) < gap && o.x0 < t.x1 && t.x0 < o.x1 && o.y0 < t.y1 && t.y0 < o.y1 && o.look !== t.look && o.x * x + o.y * y + o.z * z > .9995 && meet(A, o.A)) t.r = Math.min(MOST, o.r + 1);
        mine.push([key, at]);
      }
      for (const [key, at] of mine) { const q = cells.get(key); q ? q.push([t, at]) : cells.set(key, [[t, at]]); }
      if (t.r) { ranked++; for (let j = 0; j < 3; j++) { const q = idx[i + j] * 4; K[q] = K[q] % 2 + Math.max(t.r, K[q] >> 1) * 2; } }      // in twos on top of the roughness
    }
  }
  return ranked;
}
// do two triangles in one plane overlap: no side of either one may lie between them
function meet(A, B) {
  for (const [S, T] of [[A, B], [B, A]]) for (let i = 0; i < 6; i += 2) {
    const x = S[i], y = S[i + 1], j = (i + 2) % 6, o = (i + 4) % 6, L = Math.hypot(S[j] - x, S[j + 1] - y), X = (S[j] - x) / L, Y = (S[j + 1] - y) / L, s = Math.sign(X * (S[o + 1] - y) - Y * (S[o] - x));
    if (s * (X * (T[1] - y) - Y * (T[0] - x)) < .02 && s * (X * (T[3] - y) - Y * (T[2] - x)) < .02 && s * (X * (T[5] - y) - Y * (T[4] - x)) < .02) return false;
  }
  return true;
}
