// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Road paint is a drawing in plan. Each 4 m square lists just the strokes that reach it.
// A stroke takes two texels: centre, unit direction, half length, half width, kind and
// the height of its street (to distinguish stacked roads, never to position the paint).
// An arrowhead has its three corners in place of the first six numbers.
const N = 100, CELL = 4, PAD = 1.75; // half the maximum pixel footprint in materials.js
export const split = (p, step, gap = 0) => {                        // add points so long lines follow the ground, and leave out those that lie closer together than `gap`
  const o = [p[0]];
  for (let i = 1; i < p.length; i++) { const [ax, ay] = o[o.length - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), n = l > gap ? Math.ceil(l / step) : 0; for (let k = 1; k <= n; k++) o.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); }
  return o;
};
// offset copy of a polyline, d metres to its right
export const right = (p, r) => p.map(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (b[1] - a[1]) / L * r, y - (b[0] - a[0]) / L * r]; });

export function markings(d, ground, deck, visit) {
  if (!d.markn.length) return null;
  const bins = [], edges = {}, strokes = [], field = (x) => Math.floor(x / CELL);
  let index, flags;
  const put = (x, y, dx, dy, a, b, kind, l, r, bottom, top) => {
    // At the end of a bridge a mapped line can continue onto the road.
    const z = flags & 16 ? deck(x, y) : null, tag = kind + (z == null ? flags & ~16 : flags), h = z ?? ground(x, y);
    const mark = [x, y, dx, dy, a, b, tag, h];
    visit?.(index, mark);
    const at = N * N / 4 + 2 * strokes.length; strokes.push(mark);
    for (let j = field(bottom - PAD); j <= field(top + PAD); j++) for (let i = field(l - PAD); i <= field(r + PAD); i++) {
      // Skip empty corners of the box of a long diagonal.
      if (kind !== 8 && Math.abs(((i + .5) * CELL - x) * dy - ((j + .5) * CELL - y) * dx) > b + PAD + CELL / 2 * (Math.abs(dx) + Math.abs(dy))) continue;
      const u = Math.floor(i / N), v = Math.floor(j / N), cell = (j - v * N) * N + i - u * N;
      if (!u && !v) (bins[cell] ||= []).push(at);
      else {
        // Bike symbols belong to the tile of their centre. A neighbouring tile
        // needs the part over its edge too, in its own coordinates.
        const X = u * N * CELL, Y = v * N * CELL, out = edges[(v + 1) * 3 + u + 1] ||= [];
        out.push(cell, x - X, y - Y, dx - (kind === 8 ? X : 0), dy - (kind === 8 ? Y : 0), a - (kind === 8 ? X : 0), b - (kind === 8 ? Y : 0), tag, h);
      }
    }
  };
  const stroke = ([ax, ay], [bx, by], w, kind = 0, caps = 0) => {
    const length = Math.hypot(bx - ax, by - ay); if (length < .001) return;
    const dx = (bx - ax) / length, dy = (by - ay) / length, r = w / 2;
    const x = (ax + bx) / 2, y = (ay + by) / 2, a = length / 2, ex = a * Math.abs(dx) + r, ey = a * Math.abs(dy) + r;
    put(x, y, dx, dy, a, r, kind + caps, x - ex, x + ex, y - ey, y + ey);
  };
  // Round joins fill bends, but stop bars and crossings end square.
  const joins = (i, q) => (i > 1 ? 64 : 0) + (i < q.length - 1 ? 128 : 0);
  const tip = ([x, y], [u, v], [a, b]) => put(x, y, u, v, a, b, 8, Math.min(x, u, a), Math.max(x, u, a), Math.min(y, v, b), Math.max(y, v, b));
  const arrow = (a, b, bits) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, at = (s, l) => [a[0] + ux * s - uy * l, a[1] + uy * s + ux * l];
    stroke(a, at(bits & 1 ? L - .9 : L * .5, 0), .18); if (bits & 1) tip(at(L - .95, -.32), b, at(L - .95, .32));
    for (const e of [bits & 2 ? 1 : 0, bits & 4 ? -1 : 0]) if (e) {
      const m = L * .5, c = at(m + .28, e * .22), end = at(m + .36, e * .55);
      stroke(at(m - .04, 0), c, .18); stroke(c, end, .18);
      const p = at(m - .02, e * .5), q = at(m + .5, e * 1.2), r = at(m + .72, e * .48); e > 0 ? tip(p, r, q) : tip(p, q, r);
    }
  };
  const bikes = (p, k) => {
    if (k === 2 || k === 5) return stroke(p[0], p[1], 1.2, k === 2 ? 5 : 6);
    if (k === 4) {       // white squares, evenly spaced through bends
      for (const e of [1.55, -1.55]) right(p, e).reduce((t, [x, y], i, s) => { if (!i) return .2; const [ax, ay] = s[i - 1], L = Math.hypot(x - ax, y - ay), at = (d) => [ax + (x - ax) * d / L, ay + (y - ay) * d / L]; for (; t < L; t += .8) stroke(at(t - .2), at(t + .2), .4); return t - L; }, .2);
      return;
    }
    if (k > 6) return;
    const q = split(p, k === 0 || k === 3 ? 12 : 1);
    for (let i = 1; i < q.length; i++) {
      if (k === 1 && i % 3 || k === 6 && !(i % 2)) continue;
      stroke(q[i - 1], q[i], k === 3 ? 2.7 : k === 6 ? 1.5 : .1, k === 1 ? 1 : k ? 7 : 0, k === 0 ? 192 : k === 3 ? joins(i, q) : 0);
    }
  };
  for (let o = 0, n = 0; n < d.markn.length; o += d.markn[n++] * 2) {
    const kind = d.markk[n], k = kind & 15, p = [];
    index = n; flags = kind & 48;
    for (let j = 0; j < d.markn[n]; j++) p.push([d.mark[o + j * 2] / 50, d.mark[o + j * 2 + 1] / 50]);
    if (kind & 32) { bikes(p, k); continue; }
    if (k > 7) { arrow(p[0], p[1], k & 7); continue; }
    if (k === 3) { stroke(p[0], p[1], .6); continue; }
    const dashed = k === 1 || k === 5, q = split(p, dashed ? 1.5 : 12), col = k === 2 || k === 5 ? 1 : 0, w = k === 4 ? .2 : k === 6 ? .45 : .11;
    // A dash can span several sampling intervals. Combine straight intervals
    // before filtering the ends, or a faint seam appears in the middle.
    let s = 0, start, last;
    const finish = () => { if (start) stroke(start, last, w, col); start = last = null; };
    const dash = (a, b) => {
      if (start && (Math.abs((a[0] - start[0]) * (b[1] - a[1]) - (a[1] - start[1]) * (b[0] - a[0])) > 1e-6 ||
          (a[0] - start[0]) * (b[0] - a[0]) + (a[1] - start[1]) * (b[1] - a[1]) < 0)) finish();
      start ||= a; last = b;
    };
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (dashed && kind & 16) {   // on bridges the dash ends exactly 3 m from its start
        const at = (u) => a.map((x, j) => x + (b[j] - x) * (u - s) / L);
        for (let t = s; t < s + L;) {
          const phase = t % 9, end = Math.min(s + L, t - phase + (phase < 3 ? 3 : 9));
          if (phase < 3) dash(at(t), at(end)); else finish();
          t = end;
        }
      } else if (dashed) {
        if (s % 9 < 3) dash(a, b); else finish();
      } else stroke(a, b, w, col, k === 6 || k === 4 ? joins(i, q) : 192);
      s += L;
    }
    if (dashed) finish();
  }
  if (!bins.length && !Object.keys(edges).length) return null;
  for (const k in edges) edges[k] = new Float32Array(edges[k]);
  return { data: pack(null, strokes, bins), edges };
}

// Store a stroke once, however many cells it crosses. Each cell header holds
// the number of strokes and a texel address. A lone stroke lives at that
// address directly. For several, a texel lists four addresses at a time.
function pack(own, strokes, bins) {
  let at = own?.length || N * N, size = at + strokes.length * 8;
  bins.forEach((list) => { if (list.length > 1) size += Math.ceil(list.length / 4) * 4; });
  const data = new Float32Array(size); if (own) data.set(own);
  for (const stroke of strokes) { data.set(stroke, at); at += 8; }
  bins.forEach((list, i) => {
    const n = list.length, address = n === 1 ? list[0] : at / 4;
    if (n > 255 || address >= 65536) throw new Error('road paint exceeds the cell index');
    data[i] = address * 256 + n;
    if (n > 1) { data.set(list, at); at += Math.ceil(n / 4) * 4; }
  });
  return data;
}

// Only the cells along a shared edge change when a neighbour arrives or leaves.
// Leave the original table intact so the same tile can meet different neighbours.
export function joined(own, edges) {
  if (!edges.length) return own;
  const cells = new Map(), strokes = [], start = (own?.length || N * N) / 4;
  for (const list of edges) for (let j = 0; j < list.length; j += 9) {
    const i = list[j];
    if (!cells.has(i)) {
      const head = own?.[i] || 0, from = head >> 8, n = head & 255;
      cells.set(i, !n ? [] : n === 1 ? [from] : [...own.subarray(from * 4, from * 4 + n)]);
    }
    cells.get(i).push(start + strokes.length * 2);
    strokes.push(list.subarray(j + 1, j + 9));
  }
  return pack(own, strokes, cells);
}
