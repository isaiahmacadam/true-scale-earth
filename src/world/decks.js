// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whatever floats is solid: you stand on its decks and roofs, and its hull and cabins stop you. Nothing is written down for that by hand.
// The shape that is drawn is cut into small columns once, when somebody first comes near a boat of that kind, and each column knows
// from where to where it is filled. The sides between them are walls like those of buildings, so whoever keeps clear of a wall
// keeps clear of a boat. They move with the boat, and carry along who stands on it.
// Whoever moves boats hands them over once: float({ near(x, y, reach, see) }), and calls see(boat, shape, id) for those close by.
// A boat: { x, y, z, a: heading, p: bow up, q: right side down, sx, sy, sz: its scales }.
const { abs, ceil, cos, floor, hypot, max, min, sin } = Math, HEAD = .35, FLAT = .3, REACH = 14, SQUARE = 8;      // m: gaps in a column lower than this are filled; steps smaller than this between two columns need no wall; how far around boats are looked for; walls are kept in squares
export const BOAT = 5;                                   // the kind of these walls, see addWalls in solid.js
const sources = []; let stamp = 0;
export const float = (s) => { sources.push(s); return s; };
// once a frame: the boats have moved, and the shapes that somebody will need soon are cut, a little at a time
export function tide(ms = 1.5) { stamp++; for (const s of waiting) { if (s.work(ms)) { waiting.delete(s); spot = null; } break; } }

// make: () => a shape in metres, +x ahead, +y up, +z to the right, the waterline at 0. cell: how wide a column is
export class Shape {
  constructor(make, cell = .2) { this.cell = cell; this.job = this.cut(make); this.done = false; }
  // works on it for some milliseconds. True once it is ready
  work(ms = Infinity) { const end = performance.now() + ms; while (!this.done) { if (this.job.next().done) { this.done = true; this.job = null; } else if (performance.now() > end) break; } return this.done; }
  *cut(make) {
    const geo = make(), { cell } = this, P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, at = (i) => { const k = I ? I.getX(i) : i; return [P.getX(k), P.getY(k), P.getZ(k)]; }; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; yield;
    for (let i = 0; i < P.count; i++) { x0 = min(x0, P.getX(i)); x1 = max(x1, P.getX(i)); z0 = min(z0, P.getZ(i)); z1 = max(z1, P.getZ(i)); } x0 -= cell / 2; z0 -= cell / 2;
    const w = this.w = ceil((x1 - x0) / cell) + 1, h = this.h = ceil((z1 - z0) / cell) + 1, hits = new Map(), fine = cell * .6; this.x0 = x0; this.z0 = z0; this.far = hypot(max(-x0, x1), max(-z0, z1));
    for (let i = 0; i < n; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2), u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]), m = max(1, ceil(max(hypot(...u), hypot(...v), hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2])) / fine));
      for (let j = 0; j <= m; j++) for (let k = 0; k <= m - j; k++) { const s = j / m, t = k / m, y = a[1] + u[1] * s + v[1] * t, key = floor((a[2] + u[2] * s + v[2] * t - z0) / cell) * w + floor((a[0] + u[0] * s + v[0] * t - x0) / cell), l = hits.get(key); if (l) l.push(y); else hits.set(key, [y]); } if (i % 24 === 0) yield;
    }
    // something thin fills only a part of its column: the faces themselves say what is drawn, and in wide columns also how high it is
    { const l = []; for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (up > 1e-4) l.push(...a, ...b, ...c, up); } this.faces = new Float32Array(l); yield; }
    // every column: [bottom, top, bottom, top ...], from below. What touches the water is filled down into it
    const C = this.columns = new Array(w * h); let k = 0; for (const [key, l] of hits) { l.sort((p, q) => p - q); const c = [l[0], l[0]]; for (const y of l) if (y - c.at(-1) > HEAD) c.push(y, y); else c[c.length - 1] = y; if (c[0] < .5) c[0] = -9; C[key] = c; if (++k % 200 === 0) yield; }
    this.sides = []; yield* this.edges(); this.squares = new Map(); for (const s of this.sides) { const key = floor((s[0] + s[2]) / 2 / SQUARE) * 1000 + floor((s[1] + s[3]) / 2 / SQUARE), l = this.squares.get(key); if (l) l.push(s); else this.squares.set(key, [s]); }
  }
  // walls between neighbouring columns, joined along straight runs: [ax, az, bx, bz, bottom, top]
  *edges() {
    const { w, h, cell, columns: C, x0, z0, sides: out } = this, open = (A, B) => { const l = []; if (A) for (let i = 0; i < A.length; i += 2) { let bot = A[i], shut = false; if (B) for (let j = 0; j < B.length; j += 2) if (B[j] < A[i + 1] && B[j + 1] > A[i] - .05) { if (B[j + 1] > A[i + 1] - FLAT) shut = true; else bot = max(bot, B[j + 1]); } if (!shut && A[i + 1] > .15) l.push([bot, A[i + 1]]); } return l; };
    const run = function* (lines, steps, pair, put) { for (let j = 0; j < lines; j++) { yield; let live = []; for (let i = 0; i <= steps; i++) { const now = i < steps ? pair(i, j).flatMap(([A, B]) => open(A, B)) : [], next = []; for (const [bot, top] of now) { const r = live.find((r) => !r.used && i - r.from < SQUARE / cell && abs(r.top - top) < .12 && abs(max(r.bot, -1) - max(bot, -1)) < .25); if (r) { r.used = true; r.high = max(r.high, top); next.push(r); } else next.push({ from: i, bot, top, high: top, used: true }); } for (const r of live) if (!r.used) out.push(put(j, r.from, i, r.bot, r.high)); for (const r of next) r.used = false; live = next; } } };
    const at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? undefined : C[j * w + i]), X = (i) => x0 + i * cell, Z = (j) => z0 + j * cell;
    yield* run(h + 1, w, (i, j) => [[at(i, j - 1), at(i, j)], [at(i, j), at(i, j - 1)]], (j, a, b, bot, top) => [X(a), Z(j), X(b), Z(j), bot, top]);
    yield* run(w + 1, h, (j, i) => [[at(i - 1, j), at(i, j)], [at(i, j), at(i - 1, j)]], (i, a, b, bot, top) => [X(i), Z(a), X(i), Z(b), bot, top]);
  }
  // the highest top at a place that is no higher than y, or -Infinity
  top(x, z, y) {
    const { w, h, columns: C } = this, i = floor((x - this.x0) / this.cell), j = floor((z - this.z0) / this.cell), c = C[j * w + i]; if (!c || i < 0 || i >= w) return -Infinity; if (this.cell >= .3) return this.exact(x, z, y);
    const under = (c) => { if (c) for (let k = c.length - 1; k > 0; k -= 2) if (c[k] <= y) return c[k]; return -Infinity; }; let best = under(c); if (!c.some((_, k) => k % 2 && c[k - 1] <= y && c[k] > y)) return best;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) if (i + p >= 0 && i + p < w && j + q >= 0) best = max(best, under(C[(j + q) * w + i + p])); return best;      // right on a mast it is the deck around it: its walls push you off
  }
  exact(x, z, y) {
    const F = this.faces; let best = -Infinity; for (let i = 0; i < F.length; i += 10) {
      const ax = F[i] - x, az = F[i + 2] - z, bx = F[i + 3] - x, bz = F[i + 5] - z, cx = F[i + 6] - x, cz = F[i + 8] - z, u = bz * cx - bx * cz, v = cz * ax - cx * az, w = az * bx - ax * bz; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const h = (F[i + 1] * u + F[i + 4] * v + F[i + 7] * w) / (u + v + w); if (h <= y && h > best) best = h;
    } return best;
  }
}

// ---- the boats around a place ---------------------------------------------------------------------------------------
const known = new Map(), waiting = new Set(); let spot = null, live = [];
// Looks for boats again only after a few metres or a moment, so that asking for every step costs nothing
function around(x, y) {
  if (spot && stamp - spot.n < 20 && stamp >= spot.n && hypot(x - spot.x, y - spot.y) < 4) return live; spot = { x, y, n: stamp }; live = []; if (known.size > 400) known.clear();
  for (const s of sources) s.near(x, y, REACH, (b, shape, id) => { if (!shape.done) return waiting.add(shape); let e = known.get(id); if (!e || e.b !== b || e.shape !== shape) known.set(id, e = { b, shape, id, n: -1, walls: new Map(), far: shape.far * max(b.sx ?? 1, b.sz ?? 1) }); live.push(e); }); return live;
}
const close = (e, x, y, more) => { const dx = x - e.b.x, dy = y - e.b.y, d = e.far + more; return dx * dx + dy * dy < d * d; };
// a place in the boat's own metres: ahead and to the right, before its scales
export const inside = (b, x, y) => { const c = cos(b.a), s = sin(b.a), dx = x - b.x, dy = y - b.y; return [(c * dx + s * dy) / (b.sx ?? 1), (s * dx - c * dy) / (b.sz ?? 1)]; };
const lift = (b, u, v) => (b.z || 0) + (b.p || 0) * u * (b.sx ?? 1) - (b.q || 0) * v * (b.sz ?? 1);
let last = null;
// the highest deck at a place that is no higher than z, or -Infinity. `on()` says whose it was
export function deck(x, y, z) {
  let best = -Infinity; last = null; for (const e of around(x, y)) { if (!close(e, x, y, 0)) continue; const [u, v] = inside(e.b, x, y), up = lift(e.b, u, v), k = e.b.sy ?? 1, t = e.shape.top(u, v, (z - up) / k) * k + up; if (t > best) { best = t; last = e; } } return best;
}
export const on = () => last;
// is that deck really drawn at this place, or only in its column?
export function drawn(e, x, y, z) { const [u, v] = inside(e.b, x, y), up = lift(e.b, u, v), k = e.b.sy ?? 1; return z - e.shape.exact(u, v, (z + .05 - up) / k) * k - up < .1; }
export function* walls(x, y) {
  for (const e of around(x, y)) {
    if (!close(e, x, y, 3)) continue; const { b, shape } = e, sx = b.sx ?? 1, sy = b.sy ?? 1, sz = b.sz ?? 1, [u, v] = inside(b, x, y), i = floor(u / SQUARE), j = floor(v / SQUARE), c = cos(b.a), s = sin(b.a);
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const key = (i + p) * 1000 + j + q, l = shape.squares.get(key); if (!l) continue; let W = e.walls.get(key); if (!W) { W = l.map(() => ({ id: e.id, kind: BOAT })); W.n = -1; e.walls.set(key, W); }
      if (W.n !== stamp) { W.n = stamp; for (let k = 0; k < l.length; k++) { const [ax, az, bx, bz, bot, top] = l[k], w = W[k], up = lift(b, (ax + bx) / 2, (az + bz) / 2); w.ax = b.x + c * ax * sx + s * az * sz; w.ay = b.y + s * ax * sx - c * az * sz; w.bx = b.x + c * bx * sx + s * bz * sz; w.by = b.y + s * bx * sx - c * bz * sz; w.top = up + top * sy; w.bot = bot < -5 ? -1e9 : up + bot * sy; } } yield* W; }
  }
}
