// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds the places where the land has to meet a bridge, for joints.js. It comes with the parts of the worker that load by themselves
import { LEAST, REACH } from './joints.js';
const TORN = .25;      // metres of height within half a metre of the edge: there the deck's own height may be wrong, at a corner over a drop, and counts only if the land lies no further from it than that
const FULL = .4, NONE = .9, BESIDE = 4;      // metres: up to which difference the land follows whole, and from which not at all. Between them it follows whole too, unless a larger one comes within BESIDE m: there the side of a ramp begins

// The places along those edges in one tile, one every metre: x and y in steps of 2 cm, how many millimetres the deck lies above what is drawn on
// the land, the way out of the bridge in thousandths of a radian, and the height of the land in steps of 2 cm. lift: that of joints.js, for a sidewalk is a curb higher than its road. It is handed over, because this part may not import what the worker runs itself, see tools/alone.mjs
export function jointsOf(d, T, ox, oy, lift) {
  let all = []; const open = new Map(), cell = (x, y) => Math.min(49, Math.max(0, y / 8 | 0)) * 50 + Math.min(49, Math.max(0, x / 8 | 0)); let o = 0, last = null;
  for (let e = 0; e < (d.dedgen?.length || 0); o += d.dedgen[e++] * 2) {
    const kind = d.dedgek[e]; if (!(kind & 64) || ![0, 1, 4, 11].includes(kind & 63)) continue;      // 64: a way comes on to the deck here
    for (let q = o; q < o + d.dedgen[e] * 2 - 2; q += 2) {
      const [ax, ay, bx, by] = [0, 1, 2, 3].map((k) => d.dedge[q + k] / 50 + (k & 1 ? oy : ox)), l = Math.hypot(bx - ax, by - ay), n = Math.ceil(l); if (l < .01) continue;
      const put = (k, from) => {
        const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, far = !(from ? all : last ? [last] : []).some((p) => Math.hypot(x - p[0], y - p[1]) <= (from ? .3 : .4)), z = far ? T.deck(x, y) : null; if (z === null) return; let u = (by - ay) / l, v = (ax - bx) / l; const on = T.rideable(x + u * 1.2, y + v * 1.2); if (on === T.rideable(x - u * 1.2, y - v * 1.2)) return; if (on) { u = -u; v = -v; }
        const torn = [[-v, u], [v, -u], [-u, -v]].some(([p, q]) => Math.abs((T.deck(x + p / 2, y + q / 2) ?? z) - z) > TORN);
        const i = x + u * .2 - ox, j = y + v * .2 - oy, c = cell(i, j), m = d.cells[c], own = T.level(x, y), p = [x, y, z - own, u, v, own, torn, from]; all.push(p); if (!from) last = p; if (m !== 255) p[2] -= lift(m); else if (open.has(c)) open.get(c).push([i, j, p]); else open.set(c, [[i, j, p]]);
        if (torn && !from) for (const e of [-.5, .5]) if (k + e > 0 && k + e < n) put(k + e, p);      // so that the land steps where the deck does
      };
      for (let k = 0; k <= n; k++) put(k);
    }
  }
  // Which surface lies outside, where a cell has several: no triangle reaches past its cell
  for (let k = 0, v0 = 0, i0 = 0; open.size && k < d.gmat.length; v0 += d.gnv[k] * 2, i0 += d.gni[k++]) for (let q = i0; q < i0 + d.gni[k]; q += 3) {
    const a = v0 + d.gi[q] * 2, b = v0 + d.gi[q + 1] * 2, c = v0 + d.gi[q + 2] * 2, g = d.gv, l = open.get(cell((g[a] + g[b] + g[c]) / 300, (g[a + 1] + g[b + 1] + g[c + 1]) / 300)); if (!l) continue;
    for (const s of l) { if (!s[2]) continue; const x = s[0] * 100, y = s[1] * 100, f = (p, q) => (g[q] - g[p]) * (y - g[p + 1]) - (g[q + 1] - g[p + 1]) * (x - g[p]), u = f(a, b), v = f(b, c), w = f(c, a); if (u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0) { s[2][2] -= lift(d.gmat[k]); s[2] = null; } }
  }
  all = all.filter((p) => { p = p[7] || p; return !p[6] || Math.abs(p[2]) <= TORN; });
  const near = (p, l, r) => l.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r(q)), deep = all.filter((p) => Math.abs(p[2]) >= NONE), up = all.map((p) => { const a = Math.abs(p[2]); return a < .02 || a >= NONE ? 0 : a > FULL && near(p, deep, () => BESIDE) ? p[2] * (NONE - a) / (NONE - FULL) : p[2]; });
  all.forEach((p, k) => { p[2] = up[k]; }); const some = all.filter((p) => p[2]); return Int16Array.from(all.filter((p) => near(p, some, (q) => 2 * Math.max(LEAST, Math.abs(q[2]) * REACH))).flatMap(([x, y, z, u, v, own]) => [(x - ox) * 50, (y - oy) * 50, z * 1000, Math.atan2(v, u) * 1000, own * 50].map(Math.round)));
}
