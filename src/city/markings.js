// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Road paint is a drawing in plan. Each 4 m square lists just the strokes that reach it.
// A stroke takes two texels: centre, unit direction, half length, half width, kind and
// the height of its street (to distinguish stacked roads, never to position the paint).
// An arrowhead has its three corners in place of the first six numbers.
const N = 100, CELL = 4, PAD = .3;
export function markings(d, ground, deck, split, right, visit) {
  if (!d.markn.length) return null;
  const bins = [], stop = N * N, field = (x) => Math.max(0, Math.min(N - 1, Math.floor(x / CELL)));
  let index, flags, height;
  const put = (x, y, dx, dy, a, b, kind, h, l, r, bottom, top) => {
    const mark = [x, y, dx, dy, a, b, kind + flags, h];
    visit?.(index, mark);
    for (let j = field(bottom - PAD); j <= field(top + PAD); j++) for (let i = field(l - PAD); i <= field(r + PAD); i++) {
      // Skip empty corners of the box of a long diagonal.
      if (kind !== 8 && Math.abs(((i + .5) * CELL - x) * dy - ((j + .5) * CELL - y) * dx) > b + PAD + CELL / 2 * (Math.abs(dx) + Math.abs(dy))) continue;
      (bins[j * N + i] ||= []).push(mark);
    }
  };
  const stroke = ([ax, ay], [bx, by], w, kind = 0, join = false) => {
    const length = Math.hypot(bx - ax, by - ay); if (length < .001) return;
    const dx = (bx - ax) / length, dy = (by - ay) / length, r = w / 2;
    // A tile cuts the centre of the line at its border. Continue the full width
    // up to the cut, including the corner beyond that centre point.
    const extra = (x, y) => Math.max(x === 0 || x === 400 ? r * Math.abs(dy / (dx || 1)) : 0, y === 0 || y === 400 ? r * Math.abs(dx / (dy || 1)) : 0);
    const u = join ? Math.min(length, extra(ax, ay)) : 0, v = join ? Math.min(length, extra(bx, by)) : 0;
    const x = (ax + bx + dx * (v - u)) / 2, y = (ay + by + dy * (v - u)) / 2, a = (length + v + u) / 2, ex = a * Math.abs(dx) + r, ey = a * Math.abs(dy) + r;
    put(x, y, dx, dy, a, r, kind + (join ? 64 : 0), height(x, y), x - ex, x + ex, y - ey, y + ey);
  };
  const tip = ([x, y], [u, v], [a, b]) => put(x, y, u, v, a, b, 8, height(x, y), Math.min(x, u, a), Math.max(x, u, a), Math.min(y, v, b), Math.max(y, v, b));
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
      stroke(q[i - 1], q[i], k === 3 ? 2.7 : k === 6 ? 1.5 : .1, k === 1 ? 1 : k ? 7 : 0, k === 0 || k === 3);
    }
  };
  for (let o = 0, n = 0; n < d.markn.length; o += d.markn[n++] * 2) {
    const kind = d.markk[n], k = kind & 15, p = [];
    index = n; flags = kind & 48; height = kind & 16 ? deck : ground;
    for (let j = 0; j < d.markn[n]; j++) p.push([d.mark[o + j * 2] / 50, d.mark[o + j * 2 + 1] / 50]);
    if (kind & 32) { bikes(p, k); continue; }
    if (k > 7) { arrow(p[0], p[1], k & 7); continue; }
    if (k === 3) { stroke(p[0], p[1], .6); continue; }
    const dashed = k === 1 || k === 5, q = split(p, dashed ? 1.5 : 12), col = k === 2 || k === 5 ? 1 : 0, w = k === 4 ? .2 : k === 6 ? .45 : .11;
    let s = 0;
    for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (dashed && kind & 16) {   // on bridges the dash ends exactly 3 m from its start
        const at = (u) => a.map((x, j) => x + (b[j] - x) * (u - s) / L);
        for (let t = s; t < s + L;) { const phase = t % 9, end = Math.min(s + L, t - phase + (phase < 3 ? 3 : 9)); if (phase < 3) stroke(at(t), at(end), w, col); t = end; }
      } else if (!dashed || s % 9 < 3) stroke(a, b, w, col, !dashed);
      s += L;
    }
  }
  if (!bins.length) return null;
  const size = bins.reduce((n, list) => n + list.length, 0), data = new Float32Array(stop + size * 8);
  let at = stop;
  bins.forEach((list, i) => {
    if (list.length > 255 || at / 8 >= 65536) throw new Error('road paint exceeds the cell index');
    data[i] = at / 8 * 256 + list.length;
    for (const mark of list) { data.set(mark, at); at += 8; }
  });
  return data;
}
