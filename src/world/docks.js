// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Old loading docks along a street of warehouses, today its sidewalk: a raised platform before the shop doors with stairs cut into its edge,
// ramps, a railing here and there and steel canopies above. Knows nothing about any one city: cities/<id>/docks.json holds the
// measures and says what they mean. The platform carries you from the start, what it looks like is put together when you come near.
// 3D made with: Claude Opus 5.6
import { FINISH } from './site.js';
import { visited } from './later.js';

const TOP = { c: '#aeaba2', r: .9, finish: FINISH.slabs }, BRICK = { c: '#8a5a4c', r: .9, finish: FINISH.herring }, STAIR = { c: '#b4b1a8', r: .9 }, FACE = { c: '#8f8c84', r: .92, finish: FINISH.formwork }, STEEL = { c: '#2f3335', r: .55, m: .5 }, SHEET = { c: '#a3a8a8', r: .6, m: .4, finish: FINISH.ribs }, RAIL = { c: '#2b2e30', r: .5, m: .5 };
const DEEP = 1.6, RISE = .165, TREAD = .3, FENCE = 1.05, REACH = 260;

// the value of a list of [s, a, b ...] at s, in column k
export const along = (list, s, k = 1) => { let i = 1; while (i < list.length - 1 && s > list[i][0]) i++; const [a, b] = [list[i - 1], list[i]], t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0] || 1))); return a[k] + (b[k] - a[k]) * t; };
// s and c of a dock as a place on the map
export function frame({ line: [a, b] }) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; return (s, c, ...z) => [a[0] + u * s + v * c, a[1] + v * s - u * c, ...z]; }

// The ground of a dock on `site`: slabs, stairs, steps and ramps, with walls below their edges. Without `look` it only carries.
export function lay(site, d, look) {
  const at = frame(d), run = Math.atan2(d.line[1][1] - d.line[0][1], d.line[1][0] - d.line[0][0]), [top, rim, face, flight] = look ? [{ ...TOP, run }, { ...BRICK, run }, FACE, STAIR] : [null, null, null, null], from = d.edge[0][0], to = d.edge.at(-1)[0], wall = (s) => along(d.wall, s);
  const height = (s, c) => { const e = along(d.edge, s), t = Math.min(1, Math.max(0, (c - e) / (wall(s) - e))), z = along(d.top, s); return z + (along(d.top, s, 2) - z) * t; };
  const stair = (s) => d.stairs.find(([m, w]) => Math.abs(s - m) < w / 2), cuts = [...d.edge, ...d.wall, ...d.top].map((q) => q[0]).concat(d.stairs.flatMap(([m, w]) => [m - w / 2, m + w / 2])); for (let s = from; s < to; s += 4) cuts.push(s);
  const list = [...new Set(cuts.filter((s) => s >= from && s <= to).map((s) => Math.round(s * 100) / 100))].sort((a, b) => a - b);
  for (let i = 0; i < list.length - 1; i++) {
    const [u, v] = [list[i], list[i + 1]], e = [u, v].map((s) => along(d.edge, s)), p = (s, c) => at(s, c, height(s, c)), open = stair((u + v) / 2), row = (k) => { const s = [u, v][k]; return [p(s, e[k]), p(s, e[k] + DEEP), p(s, wall(s))]; }, [A, B] = [row(0), row(1)];
    if (open) site.steps(at(u, e[0]), at(v, e[1]), A[1], B[1], flight);
    for (let k = open ? 1 : 0; k < 2; k++) { const s = k ? top : rim; site.tri(A[k], B[k], B[k + 1], s); site.tri(A[k], B[k + 1], A[k + 1], s); }
  }
  // steps down at an end, as many as its lowest corner needs
  d.ends.forEach((q, i) => { if (!q) return; const s = i ? to : from, out = i ? 1 : -1, high = q.map((c) => at(s, c, height(s, c))), n = Math.max(1, Math.round(Math.max(...q.map((c, k) => high[k][2] - site.height(at(s + out, c)))) / RISE)); site.steps(...q.map((c) => at(s + out * n * TREAD, c)), ...high, flight); });
  for (let i = 0; i < d.ramp.length - 1; i++) { const [a, b] = [d.ramp[i], d.ramp[i + 1]], row = ([s, c, w, z]) => [at(s, c, z ?? null), at(s, w, z ?? null)]; site.run([row(a), row(b)], top); }
  return site.ledges(face);
}

// where a railing stands, 10 cm in from the edge and open at the stairs: [[x, y, z], ...]
export function rails(d) {
  const at = frame(d), out = []; for (let [from, to] of d.rails) {
    const gaps = d.stairs.filter(([m]) => m > from && m < to).sort((a, b) => a[0] - b[0]); for (const [m, w] of [...gaps, [to, 0]]) { const n = Math.max(1, Math.round((m - w / 2 - from) / 6)), line = Array.from({ length: n + 1 }, (_, i) => { const s = from + (m - w / 2 - from) * i / n; return at(s, along(d.edge, s) + .1, along(d.top, s)); }); if (m - w / 2 - from > 1) out.push(line); from = m + w / 2; }
  }
  // across an end that no stairs lead down from
  (d.closed || []).forEach((q, i) => { if (!q) return; const s = i ? d.edge.at(-1)[0] - .1 : d.edge[0][0] + .1, z = [along(d.top, s), along(d.top, s, 2)], e = along(d.edge, s), w = along(d.wall, s); out.push(q.map((c) => at(s, c, z[0] + (z[1] - z[0]) * (c - e) / (w - e)))); });
  return out;
}

// The railing on the edge and beside the stairs: posts with a handrail and level bars.
function fence(site, line) { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8)), at = (t, h) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + (k > 1 ? h : 0)); site.rod(at(0, FENCE), at(1, FENCE), .032, RAIL, 5, true); for (const h of [.2, .41, .62, .83]) site.rod(at(0, h), at(1, h), .012, RAIL, 3, true); for (let k = 0; k <= n; k++) site.rod(at(k / n, 0), at(k / n, FENCE), .028, RAIL, 4, true); } }

// A canopy that hangs from the wall: a sheet of ribbed steel in a frame, on beams, with rods up to the wall.
function canopy(site, d, [from, to, c, low, high]) {
  const at = frame(d), w = (s) => along(d.wall, s), z = (s, q) => low + (high - low) * (q - c) / (w(s) - c), p = (s, q, h = 0) => at(s, q, z(s, q) + h), L = to - from, n = Math.max(2, Math.round(L / 2.4)), m = Math.max(1, Math.round(L / 5));
  site.slab([p(from, c), p(to, c), p(to, w(to)), p(from, w(from))], .05, { top: SHEET, edge: STEEL, under: SHEET });
  const beam = (a, b, deep) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * .05, y = (b[0] - a[0]) / l * .05, q = (r, k, h) => [r[0] + x * k, r[1] + y * k, r[2] + h]; for (const k of [-1, 1]) site.panel(q(a, k, -deep), q(b, k, -deep), q(b, k, .06), q(a, k, .06), STEEL); site.panel(q(a, -1, -deep), q(b, -1, -deep), q(b, 1, -deep), q(a, 1, -deep), STEEL); };
  beam(p(from, c), p(to, c), .24); for (const s of [from, to]) beam(p(s, c), p(s, w(s)), .24); for (let i = 1; i < n; i++) { const s = from + L * i / n; beam(p(s, c), p(s, w(s)), .16); }
  if (w(from) - c > 1.2) for (let i = 0; i <= m; i++) { const s = from + .3 + (L - .6) * i / m, q = c + (w(s) - c) * .2; site.rod(p(s, q, .04), at(s, w(s) - .02, z(s, w(s)) + Math.min(2.2, (w(s) - q) * .55)), .02, STEEL, 5); }
}

export function docks(s, list) {
  for (const d of list) {
    lay(s, d); for (const line of rails(d)) for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]]; s.rails.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + FENCE, Math.min(a[2], b[2]) - .4); }
  }
  // a part for every half block, so that from the next street nothing of it is drawn
  for (const d of list) { const m = (d.edge[0][0] + d.edge.at(-1)[0]) / 2; visited(s, frame(d)(m, 8), REACH, [(q) => lay(q, d, true), (q) => { for (const line of rails(d)) fence(q, line); const at = frame(d); for (const [m, w] of d.stairs) for (const s of [m - w / 2 - .06, m + w / 2 + .06]) { const e = along(d.edge, s); fence(q, [[...at(s, e + .1), q.height(at(s, e)) + .1], at(s, e + DEEP, along(d.top, s))]); } }, (q) => { for (const c of d.canopies) canopy(q, d, c); }]); }
}
