// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two faces of a model in the same place would flicker, because a graphics card can't tell which one is in front. So the one
// that was added later gets a rank above the earlier one, and the material draws it a hair nearer (see closer() in shared.js).
import { whole } from '../core/bits.js';

const LEAST = .04, GAP = .03, MOST = 3, CELL = 10;               // twice the m² that count, m between two faces that count as one, the highest rank, m of a square

// Every hand-made model of the city goes through here before the game can start, a million triangles: so numbers, and no small lists for each of them.
const S = new Float64Array(6), T = new Float64Array(6), cellOf = [], highOf = [];
const flat = (o, h, p, Q) => { const u = h ? 0 : 1, w = h === 2 ? 1 : 2; Q[0] = p[o.a + u]; Q[1] = p[o.a + w]; Q[2] = p[o.b + u]; Q[3] = p[o.b + w]; Q[4] = p[o.c + u]; Q[5] = p[o.c + w]; return Q; };
const LOOK = 50, alike = (o, t) => { for (let k = 0; k < 3; k++) if (Math.round(o.C[o.a + k] * LOOK) !== Math.round(t.C[t.a + k] * LOOK)) return false; const i = o.a / 3 * 4, j = t.a / 3 * 4; for (let k = 1; k < 4; k++) if (Math.round(o.K[i + k] * LOOK) !== Math.round(t.K[j + k] * LOOK)) return false; return o.rough === t.rough; };

const BIT = 1500;                                                // corners looked at before there may be a pause, see bits.js
export const rank = (parts) => whole(ranking(parts));
export function* ranking(parts) {
  const cells = new Map(); let ranked = 0, left = BIT;
  for (const g of parts) for (let from = 0, n = g.index.count; from < n;) { const to = Math.min(n, from + left); ranked += some(cells, g, from, to); left -= to - from; from = to; if (left <= 0) { left = BIT; yield; } }
  cellOf.length = highOf.length = 0; return ranked;
}
function some(cells, g, from, to) {
  const p = g.attributes.position.array, idx = g.index.array, C = g.attributes.color.array, K = g.attributes.kit.array; let ranked = 0;
  for (let i = from; i < to; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
    let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.sqrt(x * x + y * y + z * z); if (l < LEAST) continue; x /= l; y /= l; z /= l;
    // seen flat along its main direction: three corners, the box around them, and its look. Where that is the same, nobody can tell which one is in front.
    const h = Math.abs(x) > .6 ? 0 : Math.abs(z) > .6 ? 2 : 1, u = h ? 0 : 1, w = h === 2 ? 1 : 2, nh = h === 0 ? x : h === 1 ? y : z, nu = h ? x : y, nw = h === 2 ? y : z, pa = p[a + u], pb = p[b + u], pc = p[c + u], qa = p[a + w], qb = p[b + w], qc = p[c + w];
    const t = { p, C, K, a, b, c, x0: Math.min(pa, pb, pc), x1: Math.max(pa, pb, pc), y0: Math.min(qa, qb, qc), y1: Math.max(qa, qb, qc), x, y, z, r: 0, rough: Math.round(K[idx[i] * 4] % 2 * LOOK) }, way = h * 2 + (nh > 0), gap = GAP / Math.abs(nh); let n = 0, set = false;
    // compared square by square, each time by how high the two planes lie in the middle of that square
    for (let X = Math.floor(t.x0 / CELL); X * CELL < t.x1; X++) for (let Y = Math.floor(t.y0 / CELL); Y * CELL < t.y1; Y++) {
      const at = p[a + h] - (nu * ((X + .5) * CELL - pa) + nw * ((Y + .5) * CELL - qa)) / nh, m = Math.floor(at), key = (((X & 1023) * 1024 + (Y & 1023)) * 4096 + (m & 4095)) * 6 + way, beside = at - m < gap ? m - 1 : at - m > 1 - gap ? m + 1 : m;
      for (let q = m; ; q = beside) {
        const near = cells.get(q === m ? key : key + ((q & 4095) - (m & 4095)) * 6);
        if (near) for (let e = 0; e < near.length; e += 2) { const o = near[e]; if (o.r >= t.r && Math.abs(near[e + 1] - at) < gap && o.x0 < t.x1 && t.x0 < o.x1 && o.y0 < t.y1 && t.y0 < o.y1 && o.x * x + o.y * y + o.z * z > .9995 && !alike(o, t)) { if (!set) { flat(t, h, p, S); set = true; } if (meet(S, flat(o, h, o.p, T))) t.r = Math.min(MOST, o.r + 1); } }
        if (q === beside) break;
      }
      cellOf[n] = key; highOf[n++] = at;
    }
    for (let e = 0; e < n; e++) { const q = cells.get(cellOf[e]); if (q) q.push(t, highOf[e]); else cells.set(cellOf[e], [t, highOf[e]]); }
    if (t.r) { ranked++; for (let j = 0; j < 3; j++) { const q = idx[i + j] * 4; K[q] = K[q] % 2 + Math.max(t.r, K[q] >> 1) * 2; } }      // in twos on top of the roughness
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
