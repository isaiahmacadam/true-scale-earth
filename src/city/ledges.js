// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ledges and roof edges that really stand out from old brick and stone fronts, on the sides that look at a street: a cornice at the top,
// a band over the ground floor and one under the top floor. Blocks go to `put`, which writes them into the shape of the tile, so they
// cost no draw call. How far they stand out is a guess that fits the age.
// 3D made with: Claude Opus 5.6

const TRIM = [[203, 196, 180], [172, 165, 152], [64, 60, 56], [120, 128, 118], null], HIGH = 6;      // cream, stone, dark metal, grey green, or a darker tone of the wall
// [from, to, out], metres above the street, for a wall that ends at `top`
export function ledges(styles, st, top, low) {
  const o = [], old = st.style === styles.stone || st.seed % 5 < 3, floor = st.fh / 25; if (top < HIGH) return o;
  if (old) o.push([top - .62, top - .24, .15], [top - .24, top + .06, st.style === styles.stone ? .46 : .36]); else o.push([top - 1.05, top - .88, .07], [top - .1, top + .1, .07]);
  if (low < 2 && top > 8 && !st.real && !(st.flags >> 6)) { const g = Math.max(floor, st.flags & 1 ? 4.2 : top > 10 ? 4.5 : 3.4); o.push([g - (st.flags & 1 ? .06 : .3), g + (st.flags & 1 ? .16 : 0), .13]); }
  if (top > 17 && old) o.push([top - floor - .75, top - floor - .5, .16]); return o.filter(([z]) => z > low + .3);
}
// street(x, y, nx, ny): whether a street lies before this place. ring: counter-clockwise, z0 and z1 its foot and top. fronts: the shops and doors in this part, a ledge stops beside them.
// styles: the numbers of the styles, from styles.js, handed over because a part of the worker may import nothing that the worker itself uses: see tools/alone.mjs
export function trimmed(styles, st, ring, z0, z1, street, put, fronts = []) {
  if (st.style !== styles.brick && st.style !== styles.stone) return; const list = ledges(styles, st, z1 - st.front, z0 - st.front); if (!list.length) return;
  const n = ring.length, side = ring.map((a, i) => { const b = ring[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y); return { L, tx: x / L, ty: y / L, on: L > 2.4 && street((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y / L, -x / L) }; });
  const apart = Math.abs(Math.round(ring[0][0] * 10 + ring[0][1] * 7 + z1 * 3)) % 7 * .011;      // two parts of a building can share a wall: their ledges may not lie in one plane
  const own = st.style === styles.stone ? st.rgb.map((v) => Math.min(255, v * 1.04)) : TRIM[st.seed % 7 % 5] || st.rgb.map((v) => v * .72), look = { ...st, style: styles.stucco, flags: 0, rgb: own };
  side.forEach((s, i) => {
    if (!s.on) return; const [ax, ay] = ring[i], p = side[(i + n - 1) % n], q = side[(i + 1) % n], turn = (a, b) => a.tx * b.ty - a.ty * b.tx, end = (o, c) => (Math.abs(c) < .2 ? 0 : c > 0 ? o : -o);        // round an outer corner they meet, at an inner one they stop
    const doors = fronts.map((f) => ({ u: (f.a[0] - ax) * s.tx + (f.a[1] - ay) * s.ty, off: (f.a[0] - ax) * s.ty - (f.a[1] - ay) * s.tx, turn: f.t[0] * s.tx + f.t[1] * s.ty, W: f.W, top: f.top })).filter((f) => Math.abs(f.off) < .1 && f.turn > .99 && f.u > -.1 && f.u < s.L).sort((f, g) => f.u - g.u);
    for (const [lo, hi, far] of list) {
      const out = far + apart, e = i % 2 * .006 + apart, at = (u, d, z) => [ax + s.tx * u + s.ty * d, ay + s.ty * u - s.tx * d, st.front + z + e], w = [s.ty, -s.tx, 0], b = -.05, spans = []; let from = -end(out, turn(p, s));
      for (const f of doors) if (st.front + lo < f.top) { if (f.u - from > .05) spans.push([from, f.u]); from = Math.max(from, f.u + f.W); } const last = s.L + end(out, turn(s, q)); if (last - from > .05) spans.push([from, last]);
      for (const [u0, u1] of spans) {
        put(look, w, [at(u0, out, lo), at(u1, out, lo), at(u1, out, hi), at(u0, out, hi)]); put(look, [0, 0, -1], [at(u0, b, lo), at(u1, b, lo), at(u1, out, lo), at(u0, out, lo)]); put(look, [0, 0, 1], [at(u0, out, hi), at(u1, out, hi), at(u1, b, hi), at(u0, b, hi)]);
        put(look, [-s.tx, -s.ty, 0], [at(u0, b, lo), at(u0, out, lo), at(u0, out, hi), at(u0, b, hi)]); put(look, [s.tx, s.ty, 0], [at(u1, out, lo), at(u1, b, lo), at(u1, b, hi), at(u1, out, hi)]);
      }
    }
  });
}
