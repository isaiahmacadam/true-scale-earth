// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A light copy of a tile's ground for looking at from afar: streets, parks and squares keep their shapes, and kerbs and the
// fine steps that wheels need are left out. Corners that hang together and share a cell become one. Inside one kind of surface,
// away from its edge, the cells are larger.
export { dabs } from './dabs.js'; export { blockOf, tipsOf } from './box.js'; export { trimmed } from './ledges.js'; export { shine } from './shine.js'; export { fill, streets } from './fill.js'; export { UP, brim, rims, seated, shift, skirts, under, upOf } from './flats.js'; export { MACHINE, standing, topOf } from './machines.js'; export { FAR, pieces, tuck } from './tuck.js'; export { bankOf, distant, foreOf, unpack } from './distant.js'; export { jointsOf } from './mouths.js';      // what packs all shapes comes along, with the boxes, ledges and shop lights of the buildings, so that the worker itself stays a small file
// Each 100 m square has a range of exact triangles and one of simpler triangles. Its box covers both.
// If a triangle crosses a border and has the very same corners in both versions, the first square can
// draw it alone whichever detail its neighbours choose. Otherwise both sides must still be able to draw
// it, or a change of detail opens a slit. Two neighbours in a row can share the end of one range as the
// start of the next. Leave the simpler list in the same order: it also feeds the ground for afar.
export function squares(pos, exact, mid) {
  const part = new Uint32Array(16 * 4), box = new Float32Array(16 * 6), c = (v) => Math.min(3, Math.max(0, v / 100 | 0));
  for (let k = 0; k < 96; k++) box[k] = k % 6 < 3 ? 1e9 : -1e9;
  const wide = (k, v) => { for (let e = 0; e < 3; e++) { const u = pos[v + e], b = k * 6 + e; if (u < box[b]) box[b] = u; if (u > box[b + 3]) box[b + 3] = u; } };
  const shared = new Set(), each = (a, fine, count, put) => {
    for (let t = 0; t < a.length; t += 3) {
      const p = a[t] * 3, q = a[t + 1] * 3, r = a[t + 2] * 3, X = pos[p], Y = pos[q], Z = pos[r], U = -pos[p + 2], V = -pos[q + 2], W = -pos[r + 2];
      const x0 = c(Math.min(X, Y, Z) + .01), x1 = c(Math.max(X, Y, Z) - .01), y0 = c(Math.min(U, V, W) + .01), y1 = c(Math.max(U, V, W) - .01);
      if (x0 > x1 || y0 > y1) continue;
      if (count) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = y * 4 + x; wide(k, p); wide(k, q); wide(k, r); }
      if ((x0 !== x1 || y0 !== y1) && exact.length) {
        const key = `${p},${q},${r}`;
        if (!fine && count) shared.add(key);
        if (fine && shared.has(key)) { put(2 * (4 * y0 + x0), t); continue; }
      }
      for (let y = y0; y <= y1; y++) {
        if (fine && x1 === x0 + 1) put(2 * (4 * y + x0) + 1, t);
        else for (let x = x0; x <= x1; x++) put((fine ? 2 : 1) * (4 * y + x), t);
      }
    }
  };
  // Even slots hold the square itself, odd slots the triangles it shares with the next square.
  const offsets = (a, fine) => {
    const start = new Uint32Array(fine ? 33 : 17);
    each(a, fine, true, (k) => { start[k + 1] += 3; });
    for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
    return start;
  };
  const far = offsets(mid, false), near = offsets(exact, true), n = near[32], idx = new Uint32Array(n + far[16]);
  for (let k = 0; k < 16; k++) {
    part[4 * k] = near[Math.max(0, 2 * k - 1)]; part[4 * k + 1] = near[2 * k + 2];
    part[4 * k + 2] = n + far[k]; part[4 * k + 3] = n + far[k + 1];
  }
  const write = (a, start, base, fine) => each(a, fine, false, (k, t) => { const i = base + start[k]; start[k] += 3; idx[i] = a[t]; idx[i + 1] = a[t + 1]; idx[i + 2] = a[t + 2]; });
  write(exact, near, 0, true); write(mid, far, n, false);
  return { idx: idx.subarray(0, n), mid: idx.subarray(n), part, box };
}
// every triangle just once: what lies across a border of two squares is listed in both, see squares()
export const single = (idx, n) => { const seen = new Set(), out = []; for (let t = 0; t < idx.length; t += 3) { const k = (idx[t] * n + idx[t + 1]) * n + idx[t + 2]; if (!seen.has(k)) { seen.add(k); out.push(idx[t], idx[t + 1], idx[t + 2]); } } return new Uint32Array(out); };
const KERB = 12, ROAD = 0;                               // as in tile.worker.js: seen from afar a kerb belongs to its street
// A place to within 5 cm as one whole number, which a list finds many times faster than words. 17 bits each way: 3 km to either side of the corner of the tile
const HALF = 65536, WIDE = 131072, spotOf = (p, k) => ((Math.round(p[k] * 20) + HALF) * WIDE + Math.round(p[k + 1] * 20) + HALF) * WIDE + Math.round(p[k + 2] * 20) + HALF;
const TILE = 400, SAG = .03, CUT = .1, THIN = .01;      // m: the side of a tile, and what may go of the ground kilometres away: bends of its sides, bends that an edge passes, and slivers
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
  // At a side of the tile the next one goes on, exact, as light as this or lighter. So the line there keeps its corners. For kilometres away it keeps those without which it would be more than SAG off, and those where the ground on the line begins or ends: without them a piece of it would be missing. rim: 1 on a side, 2 where the corner stays
  const rim = new Uint8Array(m), stops = [], ends = [], off = cell > 8 ? SAG : 0; for (const [e, at, along] of [[X, 0, Z], [X, TILE, Z], [Z, 0, X], [Z, -TILE, X]]) {
    const line = [], goes = new Map(); for (let s = 0; s < m; s++) if (e(s) === at) { line.push(s); rim[s] ||= 1; } line.sort((a, b) => along(a) - along(b) || Y(a) - Y(b)); if (!line.length) continue;
    const go = (a, b) => { let far = -1, k = 0; const p = line[a], q = line[b]; for (let i = a + 1; i < b; i++) { const d = Math.abs(Y(line[i]) - Y(p) - (Y(q) - Y(p)) * (along(line[i]) - along(p)) / (along(q) - along(p) || 1)); if (d >= off && d > far) { far = d; k = i; } } if (k) { rim[line[k]] = 2; go(a, k); go(k, b); } };
    if (off) for (let o = 0; o < side.length; o += 3) { const a = side[o], b = side[o + 1]; if (e(a) !== at || e(b) !== at || along(a) === along(b)) continue; const up = along(b) > along(a); goes.set(a, goes.get(a) | (up ? 1 : 2)); goes.set(b, goes.get(b) | (up ? 2 : 1)); }      // to which sides the ground goes on along the line
    rim[line[0]] = rim[line.at(-1)] = 2; go(0, line.length - 1); if (off) for (const s of line) if (goes.get(s) < 3) stops.push(s);
    ends.push([e, at, along, line.filter((s) => rim[s] === 2)]);
  }
  // whether a straight edge from a to b would pass more than CUT above or below a corner that stays between them
  const across = (a, b) => rim[a] && rim[b] && ends.some(([e, at, along, l]) => e(a) === at && e(b) === at && l.some((s) => { const t = (along(s) - along(a)) / (along(b) - along(a)); return t > 0 && t < 1 && Math.abs(Y(a) + (Y(b) - Y(a)) * t - Y(s)) > CUT; }));
  const held = new Uint8Array(m), fine = new Uint8Array(m), root = new Int32Array(m), rep = new Int32Array(m), homes = new Float64Array(m), sum = new Float64Array(m * 3), best = new Float64Array(m), find = (s) => { while (root[s] !== s) s = root[s] = root[root[s]]; return s; };
  const size = (s) => fine[s] ? cell : edge[s] ? cell : inside, home = (s) => { const c = size(s); return Math.floor(X(s) / c) * 4096 + Math.floor(Z(s) / c); };
  // A large cell can fold the land over a street beside it. Such cells are tried again with small ones, and in the end with none.
  for (let round = 0; ; round++) {
    for (let s = 0; s < m; s++) { root[s] = s; homes[s] = home(s); } held.set(rim);           // corners of an edge join along it, never across, so that a narrow path keeps its width
    for (let e = 0; e < side.length; e += 3) { const a = side[e], b = side[e + 1], c = side[e + 2]; if (!c && edge[a] || !off && (rim[a] || rim[b])) continue; if (fine[a] > 1 || fine[b] > 1 || edge[a] !== edge[b] || fine[a] !== fine[b] || homes[a] !== homes[b] || Math.abs(Y(a) - Y(b)) > 3 || c > 0 && (meets[a] || meets[b])) continue; const p = find(a), q = find(b); if (p === q || held[p] + held[q] > 3) continue; root[p] = q; held[q] = Math.max(held[p], held[q]); }
    // each group is drawn at its middle corner, or at the one that stays, or at one on the side
    sum.fill(0); best.fill(1e9); for (let s = 0; s < m; s++) { const r = find(s); sum[r * 3] += X(s); sum[r * 3 + 1] += Z(s); sum[r * 3 + 2]++; }
    for (let s = 0; s < m; s++) { const r = find(s), d = (held[r] - rim[s]) * 1e4 + Math.hypot(X(s) - sum[r * 3] / sum[r * 3 + 2], Z(s) - sum[r * 3 + 1] / sum[r * 3 + 2]); if (d < best[r]) { best[r] = d; rep[r] = s; } }
    if (round === 3) break; let folds = 0;
    for (let t = 0; t < tri; t++) {
      const a = spot[idx[t * 3]], b = spot[idx[t * 3 + 1]], c = spot[idx[t * 3 + 2]];
      const was = flat(a, b, c); if (Math.abs(was) < .02) continue; const now = flat(rep[find(a)], rep[find(b)], rep[find(c)]);
      if (now * Math.sign(was) < -.5) { folds++; for (const s of [a, b, c]) if (!edge[s] || round) fine[s] = Math.min(2, round + 1) | 4; }
    }
    if (!folds) break;
    for (let s = 0; s < m; s++) if (fine[s] & 4) { fine[s] &= 3; }
  }
  // the corner that each one is drawn at
  const to = Int32Array.from(root, (_, s) => rep[find(s)]);
  // whether a triangle is thinner than THIN: twice its area against its longest side
  const thin = (a, b, c) => { const ux = X(b) - X(a), uy = Y(b) - Y(a), uz = Z(b) - Z(a), vx = X(c) - X(a), vy = Y(c) - Y(a), vz = Z(c) - Z(a); return (uy * vz - uz * vy) ** 2 + (uz * vx - ux * vz) ** 2 + (ux * vy - uy * vx) ** 2 < THIN ** 2 * Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2); };
  // For kilometres away some leave their group and stay where they are, which moves nothing else. First those where the ground on a side of the tile begins or ends
  if (off) {
    for (const s of stops) to[s] = s;
    // then corners inside that were drawn on a side, where the ground would cut off a bend of the line there
    for (let more = 1, k = 0; more && k < 4; k++) { more = 0; for (let t = 0; t < tri * 3; t++) { const p = spot[idx[t]], q = spot[idx[t % 3 === 2 ? t - 2 : t + 1]]; if (!rim[to[p]] || !rim[to[q]] || !across(to[p], to[q])) continue; const s = rim[p] ? q : p; if (!rim[s] && to[s] !== s) { to[s] = s; more = 1; } } }
    // and those of a piece of ground that would fold flat onto the side: a wedge between a path and the border, say
    const left = new Uint8Array(m), by = []; for (let t = 0; t < tri * 3; t += 3) { const a = spot[idx[t]], b = spot[idx[t + 1]], c = spot[idx[t + 2]], p = to[a], q = to[b], r = to[c]; if (Math.abs(flat(p, q, r)) > .02) left[a] = left[b] = left[c] = 1; if (rim[a] + rim[b] + rim[c] > 1 || rim[p] + rim[q] + rim[r] > 1) by.push([a, b, c]); }
    for (const c of by) if (c.filter((s) => rim[s]).length === 2) for (const s of c) if (!rim[s] && !left[s]) to[s] = s;
    for (const [e, at, along] of ends) {
      const on = [], had = []; for (const c of by) for (let k = 0; k < 3; k++) { const a = c[k], b = c[(k + 1) % 3], s = c[(k + 2) % 3], p = to[a], q = to[b]; if (p !== q && e(p) === at && e(q) === at && e(to[s]) !== at) on.push([Math.min(along(p), along(q)), Math.max(along(p), along(q))]); if (!rim[s] && e(a) === at && e(b) === at) had.push([(along(a) + along(b)) / 2, s]); }
      for (const [x, s] of had) if (!on.some(([u, v]) => u <= x && x <= v)) to[s] = s;
    }
  }
  // only corners that a triangle still needs are kept, once for each kind of surface that meets there
  const own = new Map(), P = [], N = [], A = [], I = [], seen = new Set();
  const corner = (i) => {
    const r = to[spot[i]], f = from[r], c = kind(i), k = r * 32 + c; let o = own.get(k);
    if (o === undefined) { own.set(k, o = P.length / 3); P.push(pos[f * 3], pos[f * 3 + 1], pos[f * 3 + 2]); N.push(nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2], 0); A.push(c, mat[i * 4 + 1], mat[i * 4 + 2], mat[i * 4 + 3]); } return o;
  };
  for (let q = 0; q < idx.length; q += 3) {
    const [i, j, k] = [idx[q], idx[q + 1], idx[q + 2]], x = to[spot[i]], y = to[spot[j]], z = to[spot[k]]; if (x === y || y === z || x === z || off && thin(x, y, z)) continue;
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
