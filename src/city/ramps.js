// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Curb ramps, see pipeline/21_ramps.py: at crossings the kerb and the sidewalk behind it go down to the road.
export const EDGE = .9, DEPTH = 1.6;         // metres: the sloping sides, and from the kerb to where the sidewalk is level again
const REACH = 3.6;                                       // no ramp reaches further from its middle

// a tile's list -> middle of the ramp at the kerb, direction into the sidewalk, half the width of its level part
export const ramps = (l = []) => { const out = []; for (let i = 0; i < l.length; i += 4) { const h = l[i + 2] / 18000 * Math.PI; out.push({ x: l[i] / 50, y: l[i + 1] / 50, c: Math.cos(h), s: Math.sin(h), w: l[i + 3] / 100 }); } return out; };
// where a point lies for a ramp: metres along the kerb and into the sidewalk
const folds = (r) => [[across, -r.w - EDGE], [across, r.w + EDGE], [into, DEPTH], [across, -r.w], [across, r.w]];
const across = (r, x, y) => (y - r.y) * r.c - (x - r.x) * r.s, into = (r, x, y) => (x - r.x) * r.c + (y - r.y) * r.s;
// how far down the ground is: 0 as high as the sidewalk, 1 as low as the road
export function dip(list, x, y) {
  // The flares of adjoining crossings can meet. Keep the lower surface
  // whichever order the two ramps have in the tile.
  let down = 0;
  for (const r of list) { if (Math.abs(x - r.x) > REACH || Math.abs(y - r.y) > REACH) continue; const u = Math.abs(across(r, x, y)), v = into(r, x, y); if (u < r.w + EDGE && v < DEPTH && v > -.7) down = Math.max(down, Math.min(1, (r.w + EDGE - u) / EDGE) * Math.min(1, (DEPTH - v) / DEPTH)); }
  return down;
}
// where a kerb from a to b changes its slope, as shares of its length
export function bends(list, a, b) {
  const out = []; for (const r of list) for (const [k, d] of folds(r)) { const p = k(r, ...a) - d, q = k(r, ...b) - d, m = p / (p - q); if (p * q >= 0 || m < .001 || m > .999) continue; const x = a[0] + (b[0] - a[0]) * m, y = a[1] + (b[1] - a[1]) * m; if (Math.abs(across(r, x, y)) < r.w + EDGE + .05 && into(r, x, y) > -.7 && into(r, x, y) < DEPTH + .05) out.push(m); }
  return out.sort((p, q) => p - q);
}
// Cuts the triangles of a sidewalk along the folds of the ramps in it, and nowhere else. t: corners [x, y], done: gets each piece and whether it is the level part
export function fold(list, t, done) {
  const [[ax, ay], [bx, by], [cx, cy]] = t, x0 = Math.min(ax, bx, cx) - REACH, x1 = Math.max(ax, bx, cx) + REACH, y0 = Math.min(ay, by, cy) - REACH, y1 = Math.max(ay, by, cy) + REACH;
  const near = list.filter((r) => { if (r.x < x0 || r.x > x1 || r.y < y0 || r.y > y1) return false; const u = t.map((p) => across(r, ...p)), v = t.map((p) => into(r, ...p)), w = r.w + EDGE - .01; return Math.min(...u) < w && Math.max(...u) > -w && Math.min(...v) < DEPTH - .01 && Math.max(...v) > -.7; }); if (!near.length) return false;
  let all = [t]; for (const r of near) {
    const out = [], cut = (k, d, keep) => { all = all.flatMap((q) => {       // keep: which side goes on to the next cut, the other one is done; 0 for both
      const h = q.map((p) => k(r, ...p) - d), sides = [[], []]; if (Math.max(...h) < .01) sides[0] = q; else if (Math.min(...h) > -.01) sides[1] = q;
      else q.forEach((p, i) => { const e = q[(i + 1) % q.length], a = h[i], b = h[(i + 1) % q.length]; if (a <= 0) sides[0].push(p); if (a >= 0) sides[1].push(p); if (a * b < 0) { const m = a / (a - b), c = [p[0] + (e[0] - p[0]) * m, p[1] + (e[1] - p[1]) * m]; sides[0].push(c); sides[1].push(c); } });
      return sides.filter((s, i) => s.length > 2 && (!keep || (i ? 1 : -1) === keep || !out.push(s)));
    }); };
    folds(r).forEach(([k, d], i) => cut(k, d, [1, -1, -1, 0, 0][i])); all.push(...out);
  }
  for (const q of all) { const x = q.reduce((s, p) => s + p[0], 0) / q.length, y = q.reduce((s, p) => s + p[1], 0) / q.length; done(q, near.some((r) => Math.abs(across(r, x, y)) < r.w && into(r, x, y) < DEPTH)); }
  return true;
}
