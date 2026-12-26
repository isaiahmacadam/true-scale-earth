// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two faces of a model in the same place would flicker, because a graphics card can't tell which one is in front. So the one
// that was added later gets a rank above the earlier one, and the material draws it a hair nearer (see closer() in shared.js).
import { whole } from '../core/bits.js';

const LEAST = .04, GAP = .03, MOST = 3, CELL = 10;               // twice the m² that count, m between two faces that count as one, the highest rank, m of a square

// Every hand-made model of the city goes through here before the game can start, a million triangles. So nothing is made for a single one of them: all that is
// remembered stands in lists of numbers, for thousands of small objects would have to be cleaned up later, and the picture waits for that.
// A triangle is seen flat along its main direction: three corners (`flat`), the box around them, the way it faces, its rank, and where its look stands.
// The city is cut into squares, and `head` leads from a square to the last one put in there, `next` from that to the one before.
const longer = (a) => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
class Faces {
  constructor(most) {
    const f = (n) => new Float32Array(most * n), i = (n) => new Int32Array(n); let size = 64; while (size < most) size *= 2;
    Object.assign(this, { n: 0, flat: f(6), box: f(4), way: new Float64Array(most * 3), r: new Uint8Array(most), rough: new Uint8Array(most), part: i(most), at: i(most), parts: [], used: 0, keys: new Float64Array(size), head: i(size), ins: 1, who: i(size), next: i(size), high: new Float64Array(size) });
  }
  // the place of a square in the table, or the free one where it belongs
  find(key) { const { keys } = this, m = keys.length - 1; let h = Math.imul(key | 0, 0x9e3779b1) >>> 7 & m; while (keys[h] && keys[h] !== key) h = h + 1 & m; return h; }
  put(h, key, t, high) {
    if (!this.keys[h]) { if (++this.used * 2 > this.keys.length) { const { keys, head } = this; this.keys = new Float64Array(keys.length * 2); this.head = new Int32Array(keys.length * 2); for (let i = 0; i < keys.length; i++) if (keys[i]) { const to = this.find(keys[i]); this.keys[to] = keys[i]; this.head[to] = head[i]; } h = this.find(key); } this.keys[h] = key; }
    const e = this.ins++; if (e >= this.who.length) for (const k of ['who', 'next', 'high']) this[k] = longer(this[k]); this.who[e] = t; this.high[e] = high; this.next[e] = this.head[h]; this.head[h] = e;
  }
  alike(o, t) { const a = this.parts[this.part[o]].attributes, b = this.parts[this.part[t]].attributes, i = this.at[o], j = this.at[t]; if (this.rough[o] !== this.rough[t]) return false; for (let k = 0; k < 3; k++) if (Math.round(a.color.array[i * 3 + k] * LOOK) !== Math.round(b.color.array[j * 3 + k] * LOOK) || Math.round(a.kit.array[i * 4 + k + 1] * LOOK) !== Math.round(b.kit.array[j * 4 + k + 1] * LOOK)) return false; return true; }
}
const LOOK = 50, BIT = 1500;                                     // steps in which two looks are compared; corners looked at before there may be a pause, see bits.js
export const rank = (parts) => whole(ranking(parts));
export function* ranking(parts) {
  let all = 0, ranked = 0, left = BIT; for (const g of parts) all += g.index.count / 3; const s = new Faces(Math.ceil(all));
  for (const g of parts) { s.parts.push(g); for (let from = 0, n = g.index.count; from < n;) { const to = Math.min(n, from + left); ranked += some(s, g, from, to); left -= to - from; from = to; if (left <= 0) { left = BIT; yield; } } } return ranked;
}
function some(s, g, from, to) {
  const p = g.attributes.position.array, idx = g.index.array, K = g.attributes.kit.array, { flat, box, way: W, r: R } = s; let ranked = 0;
  for (let i = from; i < to; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
    let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.sqrt(x * x + y * y + z * z); if (l < LEAST) continue; x /= l; y /= l; z /= l;
    const h = Math.abs(x) > .6 ? 0 : Math.abs(z) > .6 ? 2 : 1, u = h ? 0 : 1, w = h === 2 ? 1 : 2, nh = h === 0 ? x : h === 1 ? y : z, nu = h ? x : y, nw = h === 2 ? y : z, pa = p[a + u], pb = p[b + u], pc = p[c + u], qa = p[a + w], qb = p[b + w], qc = p[c + w];
    const x0 = Math.min(pa, pb, pc), x1 = Math.max(pa, pb, pc), y0 = Math.min(qa, qb, qc), y1 = Math.max(qa, qb, qc), side = h * 2 + (nh > 0) + 1, gap = GAP / Math.abs(nh), t = s.n++, f = t * 6; let r = 0;
    flat[f] = pa; flat[f + 1] = qa; flat[f + 2] = pb; flat[f + 3] = qb; flat[f + 4] = pc; flat[f + 5] = qc; box[t * 4] = x0; box[t * 4 + 1] = x1; box[t * 4 + 2] = y0; box[t * 4 + 3] = y1; W[t * 3] = x; W[t * 3 + 1] = y; W[t * 3 + 2] = z; s.rough[t] = Math.round(K[idx[i] * 4] % 2 * LOOK); s.part[t] = s.parts.length - 1; s.at[t] = idx[i];
    // compared square by square, each time by how high the two planes lie in the middle of that square
    for (let X = Math.floor(x0 / CELL); X * CELL < x1; X++) for (let Y = Math.floor(y0 / CELL); Y * CELL < y1; Y++) {
      const at = p[a + h] - (nu * ((X + .5) * CELL - pa) + nw * ((Y + .5) * CELL - qa)) / nh, m = Math.floor(at), base = ((X & 1023) * 1024 + (Y & 1023)) * 4096 * 6 + side, beside = at - m < gap ? m - 1 : at - m > 1 - gap ? m + 1 : m, key = base + (m & 4095) * 6, here = s.find(key), { who, high, next } = s;
      for (let q = m; ; q = beside) {
        // where the look is the same, nobody can tell which one is in front
        for (let e = s.head[q === m ? here : s.find(base + (q & 4095) * 6)]; e; e = next[e]) { const o = who[e], B = o * 4; if (R[o] >= r && Math.abs(high[e] - at) < gap && box[B] < x1 && x0 < box[B + 1] && box[B + 2] < y1 && y0 < box[B + 3] && W[o * 3] * x + W[o * 3 + 1] * y + W[o * 3 + 2] * z > .9995 && !s.alike(o, t) && !apart(flat, f, o * 6) && !apart(flat, o * 6, f)) r = Math.min(MOST, R[o] + 1); }
        if (q === beside) break;
      }
      s.put(here, key, t, at);
    }
    if (R[t] = r) { ranked++; for (let j = 0; j < 3; j++) { const q = idx[i + j] * 4; K[q] = K[q] % 2 + Math.max(r, K[q] >> 1) * 2; } }      // in twos on top of the roughness
  }
  return ranked;
}
// do two triangles in one plane lie side by side: one side of the first, which starts at `s`, has all of the other one, which starts at `t`, beyond it
function apart(F, s, t) {
  for (let i = 0; i < 6; i += 2) {
    const x = F[s + i], y = F[s + i + 1], j = s + (i + 2) % 6, o = s + (i + 4) % 6, L = Math.hypot(F[j] - x, F[j + 1] - y), X = (F[j] - x) / L, Y = (F[j + 1] - y) / L, w = Math.sign(X * (F[o + 1] - y) - Y * (F[o] - x));
    if (w * (X * (F[t + 1] - y) - Y * (F[t] - x)) < .02 && w * (X * (F[t + 3] - y) - Y * (F[t + 2] - x)) < .02 && w * (X * (F[t + 5] - y) - Y * (F[t + 4] - x)) < .02) return true;
  }
  return false;
}
