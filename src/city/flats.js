// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Flat roofs of the houses from the map: what each part of a building stands on, whether it is a storey or a room for machines, and the edge of its roof.
// The height in the map is the roof itself: the laser scan has it to within 2 cm on half of 8,600 roofs. Where the scan shows a raised edge the wall goes on above it as a parapet (`pe` in the tile, for a map without it UP everywhere), and because a wall is seen from
// outside only, that parapet gets an inner side and a top.
// 3D made with: Claude Opus 5.6
export const UP = .55, THICK = .25, HIGH = 7;           // m that a parapet stands above its roof (an estimate: the laser scan shows a raised edge on 2,151 of 8,986 flat roofs, half of those are between .4 and .9 m high, and it cannot resolve the rest), how thick it is (a guess), and how high over the street a roof is that has one
// how high the edge of part p stands above its roof, in m. pe: what the scan shows, in steps of 5 cm: 0 is a roof without an edge, 255 one that nobody could measure. That one gets the estimate, and so does a map without `pe`
export const upOf = (pe, p) => !pe || pe[p] === 255 ? UP : pe[p] / 20;
const SLAB = .6, SEAT = .7, PROBE = .12, LAP = .25, BEHIND = .02; // m: a roof thinner than this is a slab, so far below its foot a wall looks for others in its plane, how far beside a wall one looks for that roof, how much lower a neighbour may be that ends the board of a roof, and how far a skirt stands behind its wall

const inside = (R, x, y) => { let on = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) on = !on; return on; };
const within = (p, x, y) => x > p.box[0] && x < p.box[2] && y > p.box[1] && y < p.box[3] && p.rings.reduce((on, r) => on !== inside(r, x, y), false);
const area = (R) => Math.abs(R.reduce((n, v, i) => { const w = R[(i + 1) % R.length]; return n + v[0] * w[1] - w[0] * v[1]; }, 0)) / 2;
// the stretches of the wall from a to b, from 0 to 1 along it, where ok() says yes. It gets the points `ds` metres outside the wall there, and changes its mind only where the outline of a part in `list` crosses one of these lines
function along(a, b, list, ds, ok, least = .3) {
  const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y); if (L < .05) return []; const cuts = [0, 1], out = [], lines = ds.map((d) => [a[0] + y / L * d, a[1] - x / L * d]);
  for (const [px, py] of lines) for (const p of list) for (const R of p.rings) R.forEach((c, i) => { const d = R[(i + 1) % R.length], u = d[0] - c[0], v = d[1] - c[1], k = x * v - y * u; if (Math.abs(k) < 1e-9) return; const t = ((c[0] - px) * v - (c[1] - py) * u) / k, s = ((c[0] - px) * y - (c[1] - py) * x) / k; if (t > 0 && t < 1 && s >= 0 && s <= 1) cuts.push(t); });
  cuts.sort((p, q) => p - q); for (let i = 1; i < cuts.length; i++) { const [p, q] = [cuts[i - 1], cuts[i]], m = (p + q) / 2; if ((q - p) * L < .02 || !ok(...lines.map(([u, v]) => [u + x * m, v + y * m]))) continue; if (out.length && (p - out.at(-1)[1]) * L < .05) out.at(-1)[1] = q; else out.push([p, q]); }
  return out.filter(([p, q]) => (q - p) * L > least || q - p > .99);
}
const sum = (l) => l.reduce((n, [p, q]) => n + q - p, 0);

// parts: every part of the buildings of a tile, { rings, z0, z1, top: the ridge of a pitched one, b: its building, front: the height of the street, pitched, bare: no parapet, up: how high its parapet stands above the roof, fh: height of a storey, gh: of the ground floor }. Each gets
// low: the parts it stands on, by their number. feet: for each of its walls the stretches that stand on a roof, without those above another wall, see skirts(). room: a room for machines or stairs, without windows.
// screen: a wall round the machines, open to the sky, without windows either: pipeline/screens.py
// shut: the sides of a house without a board round its roof. front: moved so that a storey begins at the roof it stands on. rim: for each of its walls the stretches that have a parapet
// how thick the walls of a ring are, all in all, in m
const thick = (a) => 2 * a.rings.reduce((n, r, i) => n + (i ? -area(r) : area(r)), 0) / a.rings.flatMap((r) => r.map((v, i) => Math.hypot(r[(i + 1) % r.length][0] - v[0], r[(i + 1) % r.length][1] - v[1]))).reduce((n, l) => n + l);
// All in all such a wall is thinner than 5.5 m, thick corners and rooms in it included. A storey round a court is thicker, and one of 7 m and more has storeys, unless nobody could stand in it
const screen = (a, h = a.z1 - a.z0) => a.rings.length > 1 && a.z0 > a.front + 8 && h < 11 && thick(a) < (h < 7 ? 5.5 : 2.5);
// shell: the map holds the outer wall of six buildings once more, as a part of its own that goes all round and is SKIN thin (04_buildings.py cuts what is seen out of the whole with 5 cm to spare). It stood in the window of a shop, before the glass. It is not drawn, and nothing takes notice of it
const SKIN = .1, shell = (a) => a.rings.length > 1 && thick(a) < SKIN;      // m
export function seated(parts) {
  parts.forEach((a, n) => { a.n = n; const X = a.rings[0].map((v) => v[0]), Y = a.rings[0].map((v) => v[1]); a.box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; a.size = area(a.rings[0]); a.feet = a.rings.map(() => []); a.shell = shell(a); a.screen = !a.shell && screen(a); }); const real = parts.filter((a) => !a.shell);
  for (const a of [...real].sort((p, q) => p.z0 - q.z0)) {
    const near = real.filter((c) => c !== a && c.box[0] < a.box[2] + 1 && c.box[2] > a.box[0] - 1 && c.box[1] < a.box[3] + 1 && c.box[3] > a.box[1] - 1), low = a.z0 < a.front + 1.5 ? [] : near.filter((c) => !c.pitched && Math.abs(c.z1 - a.z0) < .1), h = a.z1 - a.z0;
    if (low.length) {
      let flush = 0, all = 0; const both = (c, o, n) => within(c, ...o) && within(c, ...n), seat = near.filter((c) => c.z0 < a.z0 - .01 && c.z1 > a.z0 - SEAT); a.low = low.map((c) => c.n);
      a.rings.forEach((R, r) => R.forEach((p, i) => {
        const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); all += L; flush += L * (1 - sum(along(p, q, low, [PROBE], (o) => low.some((c) => within(c, ...o)))));
        a.feet[r][i] = along(p, q, seat, [PROBE, -PROBE], (o, n) => low.some((c) => both(c, o, n)) && !seat.some((c) => within(c, ...o) !== within(c, ...n)), .05);
      }));
      // What it stands on: the largest part below it. On a room for machines there is only another one
      const base = low.reduce((m, c) => (c.size > m.size ? c : m)); a.wide = base.room ? base.wide : base.size; flush /= all || 1;
      a.room = a.z0 > a.front + 8 && !parts.some((c) => c.b === a.b && c.pitched) && (a.size < .3 * a.wide && (h < 7 && a.size < 500 || h < 12 && a.size < 40) || h < 2.6 && flush < .5);
      if (!a.room && flush < .05 && a.gh && a.z0 > a.front + a.gh) { const f = a.z0 - a.gh; a.front = f - Math.max(0, Math.round((f - a.front) / a.fh)) * a.fh; }
    }
    // The board round the roof of a house ends where the house next to it is as high: it would lie in that roof
    if (a.bare && !a.pitched) { const next = near.filter((c) => c.z0 < a.z1 && c.z1 > a.z1 - LAP); if (next.length) a.shut = a.rings[0].map((p, i) => !along(p, a.rings[0][(i + 1) % a.rings[0].length], next, [PROBE], (o) => !next.some((c) => within(c, ...o))).length); }
    if (!a.up || a.pitched || a.bare || a.room || a.z1 - a.front <= HIGH) continue;
    const over = near.filter((c) => c.z0 < a.z1 + .1 && (c.top ?? c.z1) > a.z1 + .3); a.rim = a.rings.map((R) => R.map((p, i) => along(p, R[(i + 1) % R.length], over, [-PROBE], (n) => !over.some((c) => within(c, ...n)))));
  }
  return parts;
}

// an outline moved inwards by d. Nothing, if a wall would turn round. One shorter than a hand may: round corners are full of them, and nobody sees it
const SHORT = .12, SKIP = .05;      // m: shorter than SKIP is no wall at all, see wallRun() in tile.worker.js
export function inset(R, d) {
  const n = R.length, side = R.map((a, i) => { const b = R[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return L < SKIP ? null : [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; }), of = (i, s) => { for (let k = 0; k < n; k++) { const w = side[(i + s * k + n * n) % n]; if (w) return w; } return [0, 0]; };
  const out = R.map((a, i) => { const p = of(i + n - 1, -1), q = of(i, 1), k = d / Math.max(.35, 1 + p[0] * q[0] + p[1] * q[1]); return [a[0] - (p[0] + q[0]) * k, a[1] - (p[1] + q[1]) * k]; });
  return R.every((a, i) => { const j = (i + 1) % n, b = R[j]; return !side[i] || Math.hypot(b[0] - a[0], b[1] - a[1]) < SHORT || (out[j][0] - out[i][0]) * (b[0] - a[0]) + (out[j][1] - out[i][1]) * (b[1] - a[1]) > 0; }) ? out : null;
}

// The outlines of a part (the first one, and its courtyards) moved inwards by m, each with as many corners as before, so that walls, roof, underside and collision share them and nothing opens between.
// Where walls would cross, their corners move less, at worst not at all. Where a courtyard would meet the street side, in a part thinner than both steps, it goes along with that side
export function stepped(rings, m) {
  const full = rings.map((R) => moveIn(R, m) || R), other = rings.map((R, r) => r ? moveIn(R, -m) || R : null), part = rings.map((R) => new Float64Array(R.length).fill(1)), free = ([, , r, i]) => part[r][i] || part[r][(i + 1) % rings[r].length];
  for (;;) {
    const O = rings.map((R, r) => R.map((a, i) => { const [x, y] = full[r][i], k = part[r][i]; return k === 1 ? [x, y] : [a[0] + (x - a[0]) * k, a[1] + (y - a[1]) * k]; })), all = O.flatMap((o, r) => o.map((a, i) => [a, o[(i + 1) % o.length], r, i])), hit = new Map();
    const back = (l, meet) => { const on = l.filter(free), yard = meet && on.some((w) => w[2]); for (const [, , r, i] of on) if (!yard || r) for (const k of [i, (i + 1) % rings[r].length]) hit.set(`${r},${k}`, [r, k, meet]); };
    all.forEach((v, i) => { for (let j = i + 1; j < all.length; j++) if (cross(v[0], v[1], all[j][0], all[j][1])) back([v, all[j]], v[2] !== all[j][2]); });
    if (!hit.size && O.some((o, r) => turn(o) / turn(rings[r]) < .05 || r && !inside(O[0], ...o[0]))) back(all, true);      // no wall crosses, and yet nothing is left of it
    if (!hit.size) return O; const along = new Set([...hit.values()].filter(([r, , meet]) => meet && other[r]).map(([r]) => r)); for (const r of along) { full[r] = other[r]; other[r] = null; part[r].fill(1); } for (const [r, i] of hit.values()) if (!along.has(r)) part[r][i] = part[r][i] > .2 ? part[r][i] / 2 : 0;
  }
}
const turn = (r) => r.reduce((s, v, i) => { const w = r[(i + 1) % r.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0), far = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cross = (a, b, c, d) => far(a, b, c) * far(a, b, d) < -1e-9 && far(c, d, a) * far(c, d, b) < -1e-9;
// the point of wall i of outline O that stands behind the point u metres along that wall in the outline R it came from
const beside = (R, O, i, u) => { const j = (i + 1) % R.length, [a, b, A, B] = [R[i], R[j], O[i], O[j]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L, k = (B[0] - A[0]) * x + (B[1] - A[1]) * y, t = Math.abs(k) < .01 ? 0 : ((a[0] - A[0]) * x + (a[1] - A[1]) * y + u) / k; return u < .01 ? A : u > L - .01 ? B : [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; };
// One outline moved inwards by m. Where a short wall would turn round, its two corners become one: where the walls beside it meet. Nothing, if it is thinner than that
function moveIn(R, m) {
  const n = R.length, gone = new Uint8Array(n), side = R.map((a, i) => { const b = R[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return L < SKIP ? null : [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; }), lives = (i) => side[i] && !gone[i];
  const corner = (a, p, q) => { const k = m / Math.max(p[0] * q[1] > p[1] * q[0] === m > 0 ? .001 : .35, 1 + p[0] * q[0] + p[1] * q[1]); return [a[0] - (p[0] + q[0]) * k, a[1] - (p[1] + q[1]) * k]; };
  const lay = () => R.map((a, i) => {
    let s = i, e = i, met = false; for (let k = 0; k < n && !lives(e); k++) { met ||= !!gone[e]; e = (e + 1) % n; } for (let k = 0; k < n; k++) { s = (s + n - 1) % n; if (lives(s)) break; met ||= !!gone[s]; }
    const p = side[s], q = side[e]; if (!p || !q) return a; if (!met) return corner(a, p, q);
    const u = R[(s + 1) % n], v = R[e], w = p[0] * q[1] - p[1] * q[0], g = p[0] * u[0] + p[1] * u[1] - m, h = q[0] * v[0] + q[1] * v[1] - m; return Math.abs(w) > .1 ? [(g * q[1] - h * p[1]) / w, (h * p[0] - g * q[0]) / w] : corner([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], p, q);
  });
  let O = lay(), left = side.filter(Boolean).length;
  for (; left > 2; left--) { let worst = -1e-6, at = -1; O.forEach((a, i) => { if (!lives(i)) return; const b = O[(i + 1) % n], on = (b[1] - a[1]) * side[i][0] - (b[0] - a[0]) * side[i][1]; if (on < worst) { worst = on; at = i; } }); if (at < 0) break; gone[at] = 1; O = lay(); }
  return left > 2 ? O : null;
}

// What apart() moves: the walls and roofs in `faces`, and with the roofs in `list` their undersides and what stops a player (`solid`, from e.at on: the height, how many outlines, and each with its length and corners).
// stops: the walls that stop a player, { unit, r: the outline, i: the side of it, to: the list they are in, at: where }
// The roof is cut into triangles anew: those of the old outline can fold over each other
export function shift(faces, list, stops, moved, { P, I, earcut }, solid, ox, oy) {
  const all = new Map(faces.map((f) => [f.unit, f.rings || [f.r]])), kept = new Map(), out = (u) => kept.get(u) || kept.set(u, stepped(all.get(u), moved(u))).get(u), ring = (u, r) => out(u)[all.get(u).indexOf(r)];      // the roof of a part comes after its walls and names all its outlines
  const lay = (O, k, from, room, up) => {
    const flat = O.flat(), holes = []; for (let r = 1, n = O[0].length; r < O.length; n += O[r].length, r++) holes.push(n); flat.forEach(([x, y], i) => { P.a[(k + i) * 3] = x; P.a[(k + i) * 3 + 2] = -y; });
    const tri = earcut(flat.flat(), holes); for (let i = 0; i < Math.max(tri.length, room); i += 3) {
      const [a, b, c] = i < tri.length ? tri.slice(i, i + 3) : [0, 0, 0], [A, B, C] = [flat[a], flat[b], flat[c]], left = (B[0] - A[0]) * (C[1] - A[1]) > (B[1] - A[1]) * (C[0] - A[0]) === up, t = [k + a, k + (left ? b : c), k + (left ? c : b)]; if (i < room) for (const j of [0, 1, 2]) I.a[from + i + j] = t[j]; else I.push(...t);
    }
  };
  for (const f of faces) {
    const m = moved(f.unit); if (!m) continue; if (f.rings) { for (let i = 0; i < f.n; i++) P.a[(f.k + i) * 3 + 1] -= m; lay(out(f.unit), f.k, f.from, f.tri.length, true); continue; }
    const O = ring(f.unit, f.r), ends = [f.u, f.w].map((u) => beside(f.r, O, f.i, u)); [0, 1, 1, 0].forEach((k, j) => { P.a[(f.k + j) * 3] = ends[k][0]; P.a[(f.k + j) * 3 + 2] = -ends[k][1]; });
  }
  for (const { unit, r, i, to, at } of stops) if (moved(unit)) { const O = ring(unit, r); [O[i], O[(i + 1) % O.length]].forEach(([x, y], k) => { to[at + k * 2] = x + ox; to[at + k * 2 + 1] = y + oy; }); }
  for (const e of list) {
    const m = moved(e.unit); if (!m) continue; solid[e.at] -= m; const O = e.out = out(e.unit); let i = e.at + 2; for (const r of O) { i++; for (const [x, y] of r) { solid[i++] = x + ox; solid[i++] = y + oy; } }
    if (e.under) lay(O, e.under, e.below, e.room, false);
  }
  return ({ unit, r, i, u, a }) => { if (!moved(unit)) return [0, 0]; const [x, y] = beside(r, ring(unit, r), i, u); return [x - a[0], y - a[1]]; };      // how far a point of a wall has moved: a, u metres along it
}

// Two buildings that lie in one place are moved apart, and then a roof can lie a little lower than what stands on it. Here its walls go on down to that roof.
// A roof thinner than SLAB would sink through its own underside, so that goes down with it.
// list, moved: as in rims(). faces: the walls and roofs that apart() moved
export function skirts(list, moved, { V, I, P }, faces) {
  const slabs = new Map(list.filter(({ p, unit, under }) => under && p.z1 - p.z0 < SLAB && moved(unit)).map((e) => [e.unit, moved(e.unit)]));
  for (const f of faces) if (!f.rings && slabs.has(f.unit)) for (const i of [0, 1]) P.a[(f.k + i) * 3 + 1] -= slabs.get(f.unit);
  for (const { p, unit, under } of list) if (slabs.has(unit)) for (let i = 0; i < p.rings.flat().length; i++) P.a[(under + i) * 3 + 1] -= slabs.get(unit);
  for (const { p, st, out = p.rings } of list) {
    const d = Math.max(0, ...(p.low || []).map(moved)); if (!d || !p.feet.some((r) => r.some((l) => l?.length))) continue; const all = stepped(out, BEHIND); p.rings.forEach((R, r) => { R.forEach((a, i) => {
      const b = R[(i + 1) % R.length], x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y), nx = y / L, ny = -x / L;
      for (const [f, g] of p.feet[r][i] || []) { const k = P.n / 3, at = (s) => beside(R, all[r], i, s * L); for (const [s, z] of [[f, p.z0 - d - .02], [g, p.z0 - d - .02], [g, p.z0], [f, p.z0]]) V(...at(s), z, nx, ny, 0, s * L, z - st.front, L, p.z1 - st.front, st, st.rgb, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    }); });
  }
}

// The inner side and the top of the parapets round the roofs in `list`: { p: the part, st, unit, out: its outline after shift() }. moved(unit): how far apart() has moved a part.
// put: a corner of a parapet, its last number is 1 for the top and 0 at the foot. idx: the list of triangles. These triangles come last in the list, because from afar nobody sees them, see world/batch.js
export function rims(list, moved, put, idx) {
  for (const { p, st, unit, out } of list) {
    const m = moved(unit), long = p.rings.reduce((n, r) => n + r.reduce((s, v, i) => { const w = r[(i + 1) % r.length]; return s + Math.hypot(w[0] - v[0], w[1] - v[1]); }, 0), 0), net = p.size - p.rings.slice(1).reduce((n, r) => n + area(r), 0), t = Math.min(THICK, net / long * .5), cap = st.rgb.map((v, i) => v * .6 + [50, 51, 51][i]);
    p.rings.forEach((R, r) => {
      const n = R.length, O = out?.[r] || R, T = [1, .4, .12].reduce((T, k) => T || inset(O, t * k), null), three = [];
      const three_ = (o, i) => [put(...o, p.z1 + p.up, st, cap, 1), put(...i, p.z1 + p.up, st, cap, 1), put(...i, p.z1 - m - .03, st, st.roof, 0)];
      if (p.rim && T) R.forEach((_, i) => { const j = (i + 1) % n, on = (A, u) => [A[i][0] + (A[j][0] - A[i][0]) * u, A[i][1] + (A[j][1] - A[i][1]) * u], end = (u) => u > 0 && u < 1 ? three_(on(O, u), on(T, u)) : three[u ? j : i] ??= three_(O[u ? j : i], T[u ? j : i]);
        for (const [u, v] of p.rim[r][i]) { const [a, c, e] = end(u), [b, d, f] = end(v); idx.push(a, b, d, a, d, c, f, e, c, f, c, d); } });
    });
  }
}

// The underside of a skywalk, an overhang or a roof on posts. pen: what the worker draws with
export function under({ V, I, P, earcut }, st, rings, z0) {
  const flat = rings.flat(), holes = [], u = P.n / 3; for (let r = 1, n = rings[0].length; r < rings.length; n += rings[r].length, r++) holes.push(n); const tri = earcut(flat.flat(), holes);
  for (const v of flat) V(v[0], v[1], z0, 0, 0, -1, v[0], v[1], 0, 0, st, st.rgb, 255); for (let i = 0; i < tri.length; i += 3) { const A_ = flat[tri[i]], B_ = flat[tri[i + 1]], C_ = flat[tri[i + 2]], cr = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (B_[1] - A_[1]) * (C_[0] - A_[0]); I.push(u + tri[i], u + tri[cr > 0 ? i + 2 : i + 1], u + tri[cr > 0 ? i + 1 : i + 2]); }
  if (st.lit) { const r = rings[0], i = r.reduce((b, p, k) => { const l = (q) => Math.hypot(r[q][0] - r[(q + 1) % r.length][0], r[q][1] - r[(q + 1) % r.length][1]); return l(k) > l(b) ? k : b; }, 0), [ax, ay] = r[i], [bx, by] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, by - ay), t = [(bx - ax) / L, (by - ay) / L], lamp = { ...st, flags: 24, seed: 7 };      // rows of lamps below the roof of a gas station
    for (let u = 2; u < L - 1; u += 3.6) for (let v = 1.6; v < 40; v += 3.2) { const x = ax + t[0] * u - t[1] * v, y = ay + t[1] * u + t[0] * v; if (!inside(r, x, y)) continue; const k = P.n / 3; for (const [p, q] of [[-.5, -.2], [-.5, .2], [.5, .2], [.5, -.2]]) V(x + t[0] * p - t[1] * q, y + t[1] * p + t[0] * q, z0 - .015, 0, 0, -1, 0, 0, 0, 0, lamp, [250, 246, 235], 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
}

// The edge of a flat roof on a house or a garage: a board that stands out over the walls, or since the nineties a thin dark cap
export function brim({ V, I, P }, st, ring, z, rgb, shut) {
  const cap = st.age === 3 && st.paint < 96, out = (cap ? .07 : st.paint > 95 ? .17 : st.age === 2 ? .38 : .24) + st.seed % 5 * .007, up = .03 + st.seed % 7 * .009, lo = z - (cap ? .1 : .19), hi = z + up, n = ring.length, dye = cap ? [70, 71, 72] : rgb;
  const side = ring.map((a, i) => { const b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; });
  const far_ = ring.map((a, i) => { const p = side[(i + n - 1) % n], q = side[i], k = out / Math.max(.35, 1 + p[0] * q[0] + p[1] * q[1]); return [a[0] + (p[0] + q[0]) * k, a[1] + (p[1] + q[1]) * k]; });
  ring.forEach((a, i) => { if (shut?.[i]) return; const j = (i + 1) % n, b = ring[j], A = far_[i], B_ = far_[j], quad = (c, m) => { const k = P.n / 3; for (const v of c) V(...v, ...m, 0, 0, 0, 0, st, dye, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    quad([[...A, lo], [...B_, lo], [...B_, hi], [...A, hi]], [...side[i], 0]); quad([[...b, lo], [...B_, lo], [...A, lo], [...a, lo]], [0, 0, -1]); quad([[...A, hi], [...B_, hi], [...b, hi], [...a, hi]], [0, 0, 1]); });
}
