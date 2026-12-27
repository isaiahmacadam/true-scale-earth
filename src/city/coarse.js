// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A light copy of a tile's ground for looking at from afar: streets, parks and squares keep their shapes, and kerbs and the
// fine steps that wheels need are left out. Corners that hang together and share a cell become one. Inside one kind of surface,
// away from its edge, the cells are larger.
export { dabs } from './dabs.js'; export { fill } from './fill.js'; export { MACHINE, standing, topOf } from './machines.js'; export { FAR, pieces, tuck } from './tuck.js'; export { bankOf, distant, foreOf, unpack } from './distant.js';      // what packs all shapes comes along, so that the worker itself stays a small file
// Puts the exact and the simpler triangles one after the other in memory, each ordered by 100 m squares of the tile, so that every square
// can be drawn on its own. `part` holds for each square where its exact and its simpler triangles start and end, `box` its limits.
// A triangle that lies across a border belongs to both sides: the two versions are cut differently, so where an exact square meets a
// simpler one, slits would stay open between them, with the sea in sight below.
// A triangle with two corners at one place can never be seen, as where a kerb runs out to nothing: it is left out.
export function squares(pos, ...lists) {
  const same = (a, b) => pos[a] === pos[b] && pos[a + 1] === pos[b + 1] && pos[a + 2] === pos[b + 2];
  const part = new Uint32Array(16 * 4), box = new Float32Array(16 * 6), sorted = [], c = (v) => Math.min(3, Math.max(0, v / 100 | 0)); for (let k = 0; k < 96; k++) box[k] = k % 6 < 3 ? 1e9 : -1e9; let n = 0;
  lists.forEach((a, l) => {
    const size = new Uint32Array(17), each = (f) => { for (let t = 0; t < a.length; t += 3) { const p = a[t] * 3, q = a[t + 1] * 3, r = a[t + 2] * 3; if (same(p, q) || same(q, r) || same(p, r)) continue; const X = pos[p], Y = pos[q], Z = pos[r], U = -pos[p + 2], V = -pos[q + 2], W = -pos[r + 2], x0 = c(Math.min(X, Y, Z) + .01), x1 = c(Math.max(X, Y, Z) - .01), y1 = c(Math.max(U, V, W) - .01); for (let y = c(Math.min(U, V, W) + .01); y <= y1; y++) for (let x = x0; x <= x1; x++) f(y * 4 + x, t, p, q, r); } };
    const wide = (k, v) => { for (let e = 0; e < 3; e++) { const u = pos[v + e], b = k * 6 + e; if (u < box[b]) box[b] = u; if (u > box[b + 3]) box[b + 3] = u; } }; each((k, t, p, q, r) => { size[k + 1]++; wide(k, p); wide(k, q); wide(k, r); });
    for (let k = 0; k < 16; k++) { size[k + 1] += size[k]; part[k * 4 + l * 2] = n + size[k] * 3; part[k * 4 + l * 2 + 1] = n + size[k + 1] * 3; }
    const o = new Uint32Array(size[16] * 3); each((k, t) => { const i = size[k]++ * 3; o[i] = a[t]; o[i + 1] = a[t + 1]; o[i + 2] = a[t + 2]; }); sorted.push(o); n += o.length;
  });
  const idx = new Uint32Array(n); idx.set(sorted[0]); idx.set(sorted[1], sorted[0].length); return { idx: idx.subarray(0, sorted[0].length), mid: idx.subarray(sorted[0].length), part, box };
}
// every triangle just once: what lies across a border of two squares is listed in both, see squares()
export const single = (idx, n) => { const seen = new Set(), out = []; for (let t = 0; t < idx.length; t += 3) { const k = (idx[t] * n + idx[t + 1]) * n + idx[t + 2]; if (!seen.has(k)) { seen.add(k); out.push(idx[t], idx[t + 1], idx[t + 2]); } } return new Uint32Array(out); };
const KERB = 12, ROAD = 0;                               // as in tile.worker.js: seen from afar a kerb belongs to its street
// A place to within 5 cm as one whole number, which a list finds many times faster than words. 17 bits each way: 3 km to either side of the corner of the tile
const HALF = 65536, WIDE = 131072, spotOf = (p, k) => ((Math.round(p[k] * 20) + HALF) * WIDE + Math.round(p[k + 1] * 20) + HALF) * WIDE + Math.round(p[k + 2] * 20) + HALF;
const TILE = 400, SAG = .03;                             // m: the side of a tile
export function coarse({ pos, nor, mat, idx: listed }, cell = 8, inside = 32) {
  const idx = single(listed, pos.length / 3), n = pos.length / 3, kind = (i) => mat[i * 4] === KERB ? ROAD : mat[i * 4];
  // corners at one place are one point, whatever lies on either side of them
  const spots = new Map(), spot = new Int32Array(n), from = []; let m = 0;
  for (let i = 0; i < n; i++) { const k = spotOf(pos, i * 3); let s = spots.get(k); if (s === undefined) { spots.set(k, s = m++); from.push(i); } spot[i] = s; }
  // where a surface ends, or meets another kind, there is an edge
  const edge = new Uint8Array(m), meets = new Uint8Array(m), sides = new Map(), tri = idx.length / 3, at = new Float64Array(m * 3); for (let s = 0; s < m; s++) for (let e = 0; e < 3; e++) at[s * 3 + e] = pos[from[s] * 3 + e];
  for (let t = 0; t < tri; t++) for (let e = 0; e < 3; e++) { const i = idx[t * 3 + e], a = spot[i], b = spot[idx[t * 3 + (e + 1) % 3]]; if (a === b) continue; const k = a < b ? a * m + b : b * m + a, c = kind(i) + 1, had = sides.get(k); sides.set(k, had === undefined ? c : had === c ? 0 : -1); }
  const side = new Int32Array(sides.size * 3); { let o = 0; for (const [k, c] of sides) { const a = k % m, b = Math.floor(k / m); side[o++] = a; side[o++] = b; side[o++] = c; if (c) { edge[a] = edge[b] = 1; if (c < 0) meets[a] = meets[b] = 1; } } }
  const X = (s) => at[s * 3], Y = (s) => at[s * 3 + 1], Z = (s) => at[s * 3 + 2], flat = (a, b, c) => (X(b) - X(a)) * (Z(c) - Z(a)) - (Z(b) - Z(a)) * (X(c) - X(a));
  // At a side of the tile the next one goes on, exact, as light as this or lighter. So the line there keeps its corners. For kilometres away it keeps those without which it would be more than SAG off. rim: 1 on a side, 2 where the corner stays
  const rim = new Uint8Array(m), off = cell > 8 ? SAG : 0; for (const [e, at, along] of [[X, 0, Z], [X, TILE, Z], [Z, 0, X], [Z, -TILE, X]]) {
    const line = []; for (let s = 0; s < m; s++) if (e(s) === at) { line.push(s); rim[s] ||= 1; } line.sort((a, b) => along(a) - along(b) || Y(a) - Y(b));
    const go = (a, b) => { let far = -1, k = 0; const p = line[a], q = line[b]; for (let i = a + 1; i < b; i++) { const d = Math.abs(Y(line[i]) - Y(p) - (Y(q) - Y(p)) * (along(line[i]) - along(p)) / (along(q) - along(p) || 1)); if (d >= off && d > far) { far = d; k = i; } } if (k) { rim[line[k]] = 2; go(a, k); go(k, b); } }; if (line.length) { rim[line[0]] = rim[line.at(-1)] = 2; go(0, line.length - 1); }
  }
  const held = new Uint8Array(m), fine = new Uint8Array(m), root = new Int32Array(m), rep = new Int32Array(m), homes = new Float64Array(m), sum = new Float64Array(m * 3), best = new Float64Array(m), find = (s) => { while (root[s] !== s) s = root[s] = root[root[s]]; return s; };
  const size = (s) => fine[s] ? cell : edge[s] ? cell : inside, home = (s) => { const c = size(s); return Math.floor(X(s) / c) * 4096 + Math.floor(Z(s) / c); };
  // A large cell can fold the land over a street beside it. Such cells are tried again with small ones, and in the end with none.
  for (let round = 0; ; round++) {
    for (let s = 0; s < m; s++) { root[s] = s; homes[s] = home(s); } held.set(rim);             // corners of an edge join along it, never across, so that a narrow path keeps its width
    for (let e = 0; e < side.length; e += 3) { const a = side[e], b = side[e + 1], c = side[e + 2]; if (!c && edge[a] || !off && (rim[a] || rim[b])) continue; if (fine[a] > 1 || fine[b] > 1 || edge[a] !== edge[b] || fine[a] !== fine[b] || homes[a] !== homes[b] || Math.abs(Y(a) - Y(b)) > 3 || c > 0 && (meets[a] || meets[b])) continue; const p = find(a), q = find(b); if (p === q || held[p] + held[q] > 3) continue; root[p] = q; held[q] = Math.max(held[p], held[q]); }
    // each group is drawn at its middle corner, or at the one that stays, or at one on the side
    sum.fill(0); best.fill(1e9); for (let s = 0; s < m; s++) { const r = find(s); sum[r * 3] += X(s); sum[r * 3 + 1] += Z(s); sum[r * 3 + 2]++; }
    for (let s = 0; s < m; s++) { const r = find(s), d = (held[r] - rim[s]) * 1e4 + Math.hypot(X(s) - sum[r * 3] / sum[r * 3 + 2], Z(s) - sum[r * 3 + 1] / sum[r * 3 + 2]); if (d < best[r]) { best[r] = d; rep[r] = s; } }
    if (round === 3) break; let folds = 0;
    for (let t = 0; t < tri; t++) {
      const a = spot[idx[t * 3]], b = spot[idx[t * 3 + 1]], c = spot[idx[t * 3 + 2]], was = flat(a, b, c); if (Math.abs(was) < .02) continue; const now = flat(rep[find(a)], rep[find(b)], rep[find(c)]);
      if (now * Math.sign(was) < -.5) { folds++; for (const s of [a, b, c]) if (!edge[s] || round) fine[s] = Math.min(2, round + 1) | 4; }
    }
    if (!folds) break; for (let s = 0; s < m; s++) if (fine[s] & 4) { fine[s] &= 3; }
  }
  // only corners that a triangle still needs are kept, once for each kind of surface that meets there
  const own = new Map(), P = [], N = [], A = [], I = [], seen = new Set();
  const corner = (i) => {
    const r = rep[find(spot[i])], f = from[r], c = kind(i), k = r * 32 + c; let o = own.get(k);
    if (o === undefined) { own.set(k, o = P.length / 3); P.push(pos[f * 3], pos[f * 3 + 1], pos[f * 3 + 2]); N.push(nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2], 0); A.push(c, mat[i * 4 + 1], mat[i * 4 + 2], mat[i * 4 + 3]); } return o;
  };
  for (let q = 0; q < idx.length; q += 3) {
    const [i, j, k] = [idx[q], idx[q + 1], idx[q + 2]], x = rep[find(spot[i])], y = rep[find(spot[j])], z = rep[find(spot[k])]; if (x === y || y === z || x === z) continue;
    const lo = Math.min(x, y, z), hi = Math.max(x, y, z), id = ((lo * m + (x + y + z - lo - hi)) * m + hi) * 32 + kind(i); if (seen.has(id)) continue; seen.add(id); I.push(corner(i), corner(j), corner(k));
  }
  return { pos: new Float32Array(P), nor: new Int8Array(N), mat: new Uint8Array(A), idx: new Uint32Array(I) };
}

// The light copy once more, for the ground kilometres away that is seen flat along the land: its triangles are named in `mid`, from the
// same corners. The few that are missing there are added.
export function flatter(d) {
  const { pos, nor, mat } = d, far = coarse(d, 24, 96), kinds = [], of = (g, i) => kinds[g.mat[i * 4]] ||= new Map(), n = pos.length / 3, more = []; for (let i = 0; i < n; i++) of(d, i).set(spotOf(pos, i * 3), i);      // for each kind of surface, which corner lies where
  const own = Array.from({ length: far.pos.length / 3 }, (_, i) => of(far, i).get(spotOf(far.pos, i * 3)) ?? n + more.push(i) - 1), join = (a, b, k) => { const o = new a.constructor(a.length + more.length * k); o.set(a); more.forEach((i, q) => o.set(b.subarray(i * k, i * k + k), a.length + q * k)); return o; };
  return { ...d, pos: join(pos, far.pos, 3), nor: join(nor, far.nor, 4), mat: join(mat, far.mat, 4), mid: far.idx.map((i) => own[i]) };
}

// The same shape with every corner kept once. Neighbouring pieces of ground bring their own corners along, and one in five is there twice.
export function once({ pos, nor, mat, idx, ...rest }) {
  const n = pos.length / 3, at = new Uint32Array(n), first = [], bits = new Uint32Array(pos.buffer, pos.byteOffset, pos.length), N = new Uint32Array(nor.buffer, nor.byteOffset, n), A = new Uint32Array(mat.buffer, mat.byteOffset, n), size = 1 << Math.ceil(Math.log2(n * 2 + 2)), table = new Int32Array(size).fill(-1);
  for (let i = 0; i < n; i++) {
    let h = Math.imul(bits[i * 3], 0x9e3779b1) ^ Math.imul(bits[i * 3 + 1], 0x85ebca6b) ^ Math.imul(bits[i * 3 + 2], 0xc2b2ae35) ^ Math.imul(N[i] ^ A[i], 0x27d4eb2f); h = (h ^ h >>> 15) & size - 1;
    for (;; h = h + 1 & size - 1) { const k = table[h]; if (k < 0) { table[h] = at[i] = first.length; first.push(i); break; } const j = first[k]; if (bits[j * 3] === bits[i * 3] && bits[j * 3 + 1] === bits[i * 3 + 1] && bits[j * 3 + 2] === bits[i * 3 + 2] && N[j] === N[i] && A[j] === A[i]) { at[i] = k; break; } }
  }
  const m = first.length, P = new Uint32Array(m * 3), Q = new Uint32Array(m), B = new Uint32Array(m); for (let k = 0; k < m; k++) { const i = first[k]; P[k * 3] = bits[i * 3]; P[k * 3 + 1] = bits[i * 3 + 1]; P[k * 3 + 2] = bits[i * 3 + 2]; Q[k] = N[i]; B[k] = A[i]; }
  const all = new Uint32Array(idx.buffer); for (let i = 0; i < all.length; i++) all[i] = at[all[i]];      // the simpler version of the ground (mid) names its corners in the same list
  return { pos: new Float32Array(P.buffer), nor: new Int8Array(Q.buffer), mat: new Uint8Array(B.buffer), idx, ...rest };
}
