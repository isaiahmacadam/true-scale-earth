// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Shapes as the graphics card keeps them: a corner's place and direction in 8 bytes instead of 16. The corners are put in order, so that those that
// lie together stand together, in blocks of BLOCK. Each block has its middle in a table, in whole metres, and a corner counts its steps
// from there. The steps are the same everywhere, so two shapes that meet round a corner to the same spot and no gap opens between them. src/world/batch.js holds the other half, which reads them.
export const BLOCK = 128, FINE = 1 / 512, FAR = 1 / 128; // corners, and the steps in metres: for what is seen up close, and for the ground far away
const CELL = 50;                                         // m, the squares by which the corners are put in order

// a direction as two bytes, a point on an unfolded octahedron: straight up and the four winds come out exactly
const near = (v) => Math.round((v + 1) * 127), side = (v) => v < 0 ? -1 : 1;
export function turn(x, y, z) { const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / l, b = z / l; if (y < 0) [a, b] = [(1 - Math.abs(b)) * side(a), (1 - Math.abs(a)) * side(b)]; return near(a) | near(b) << 8; }

// `pos` and `nor` become `place`, `table` holds the middle and the step of each block, and `span` the box around it all. What else a corner has moves along with
// it, and the numbers in `idx` (and `mid` and `edge`) follow.
export function tuck({ pos, nor, idx, mid, edge, ...rest }, step = FINE) {
  const n = pos.length / 3, key = new Uint32Array(n), span = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const v = pos[i], a = i % 3; if (v < span[a]) span[a] = v; if (v > span[a + 3]) span[a + 3] = v; }
  // back and forth through the squares, and up and down in each of them, so that the next one is always a neighbour
  const [x0, y0, z0] = span, size = [0, 1, 2].map((a) => n ? Math.floor((span[a + 3] - span[a]) / CELL) + 1 : 0), first = new Uint32Array(size[0] * size[1] * size[2] + 1);
  for (let i = 0; i < n; i++) { const x = (pos[i * 3] - x0) / CELL | 0, z = (pos[i * 3 + 2] - z0) / CELL | 0, y = (pos[i * 3 + 1] - y0) / CELL | 0, s = z * size[0] + (z & 1 ? size[0] - 1 - x : x); first[(key[i] = s * size[1] + (s & 1 ? size[1] - 1 - y : y)) + 1]++; }
  for (let k = 1; k < first.length; k++) first[k] += first[k - 1]; const order = new Uint32Array(n), at = new Uint32Array(n); for (let i = 0; i < n; i++) order[first[key[i]]++] = i;
  // a block ends when it is full, or before a corner that lies too far away
  const table = [], from = [], wide = 65534 * step - 1.01; let lo, hi; const close = () => { if (lo) table.push(...lo.map((v, a) => Math.round((v + hi[a]) / 2)), step); };
  for (const i of order) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; if (from.length % BLOCK && p.some((v, a) => Math.max(hi[a], v) - Math.min(lo[a], v) > wide)) while (from.length % BLOCK) from.push(-1);
    if (from.length % BLOCK === 0) { close(); lo = p.slice(); hi = p; } else for (let a = 0; a < 3; a++) { if (p[a] < lo[a]) lo[a] = p[a]; if (p[a] > hi[a]) hi[a] = p[a]; } at[i] = from.length; from.push(i);
  }
  close(); const m = Math.ceil(from.length / BLOCK) * BLOCK, place = new Int16Array(m * 4), more = {}; let was = NaN, w = 0;
  for (const k of ['mat', 'fac', 'sty', 'col']) if (rest[k]) more[k] = new rest[k].constructor(m * 4);
  for (let q = 0; q < from.length; q++) {
    const i = from[q]; if (i < 0) continue; const c = (q / BLOCK | 0) * 4, d = i * 4, now = nor[d] << 16 ^ (nor[d + 1] & 255) << 8 ^ nor[d + 2] & 255; if (now !== was) { was = now; w = turn(nor[d], nor[d + 1], nor[d + 2]); }
    for (let a = 0; a < 3; a++) place[q * 4 + a] = Math.round((pos[i * 3 + a] - table[c + a]) / step); place[q * 4 + 3] = w; for (const k in more) for (let a = 0; a < 4; a++) more[k][q * 4 + a] = rest[k][d + a];
  }
  // Put the backs of real shops first, shared walls in the middle and plain fronts last.
  // Both views use a single contiguous range, even on a tile split between buffers.
  if (rest.fac) {
    let end = idx.length;
    for (let i = idx.length - 3; i >= 0; i -= 3) if (nor[idx[i] * 4 + 3] === 1) {
      end -= 3;
      for (let j = 0; j < 3; j++) { const k = idx[i + j]; idx[i + j] = idx[end + j]; idx[end + j] = k; }
    }
    let start = 0;
    for (let i = 0; i < end; i += 3) if (nor[idx[i] * 4 + 3] === 2) {
      for (let j = 0; j < 3; j++) { const k = idx[i + j]; idx[i + j] = idx[start + j]; idx[start + j] = k; }
      start += 3;
    }
    rest.backs = start; rest.plain = idx.length - end;
  }
  for (const l of [idx, mid, edge]) if (l) for (let k = 0; k < l.length; k++) l[k] = at[l[k]]; return { ...rest, ...more, idx, mid, edge, place, table: new Float32Array(table), span };
}

// The walls of a tile in pieces of at most `most` corners, cut in the middle again and again. What lies behind you or beside the picture is then left out piece by piece, and the
// shared buffers of world/batch.js stay well filled: a whole tile can need half a buffer, and what is left beside it fits no other. A corner that two pieces use is in both.
// From `rim` on the numbers are the inner sides and tops of parapets, see rims() in flats.js: they become a list of their own, `edge`, with the height of the lowest of these roofs, `lid`.
export function pieces({ pos, nor, idx, rim = idx.length, ...rest }, most = 9000) {
  const out = [], mid = (t, a) => pos[idx[t] * 3 + a] + pos[idx[t + 1] * 3 + a] + pos[idx[t + 2] * 3 + a], to = new Int32Array(pos.length / 3), todo = [Uint32Array.from({ length: idx.length / 3 }, (_, i) => i * 3)]; let round = 0;
  while (todo.length) {
    const list = todo.pop(), box = [1e9, 1e9, -1e9, -1e9]; let n = 0; round++; for (const t of list) { for (let c = 0; c < 3; c++) if (to[idx[t + c]] !== round) { to[idx[t + c]] = round; n++; } const x = mid(t, 0), z = mid(t, 2); if (x < box[0]) box[0] = x; if (z < box[1]) box[1] = z; if (x > box[2]) box[2] = x; if (z > box[3]) box[3] = z; }
    const w = box[2] - box[0], d = box[3] - box[1], a = w > d ? 0 : 2, at = (w > d ? box[0] + box[2] : box[1] + box[3]) / 2; if (n > most && Math.max(w, d) > 3) { todo.push(list.filter((t) => mid(t, a) > at), list.filter((t) => mid(t, a) <= at)); continue; }
    const name = new Map(), name_ = (t) => { const v = idx[t]; let q = name.get(v); if (q === undefined) name.set(v, q = name.size); return q; }, [I, edge] = [list.filter((t) => t < rim), list.filter((t) => t >= rim)].map((l) => new idx.constructor(l.length * 3).map((_, k) => name_(l[k / 3 | 0] + k % 3)));
    const own = (src, per) => { const o = new src.constructor(name.size * per); for (const [v, q] of name) for (let i = 0; i < per; i++) o[q * per + i] = src[v * per + i]; return o; }, one = { pos: own(pos, 3), nor: own(nor, nor.length / pos.length * 3), idx: I }; if (edge.length) Object.assign(one, { edge, lid: edge.reduce((h, q) => Math.min(h, one.pos[q * 3 + 1]), 1e9) }); for (const k in rest) one[k] = own(rest[k], rest[k].length / pos.length * 3); out.push(one);
  }
  return out;
}
