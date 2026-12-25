// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What carries a concrete bridge that bends and splits: long beams that run along each deck at a fixed distance from its middle line, and
// frames across it. Every beam begins and ends at a frame, at a beam it branches off from, or where the deck comes down to the ground.
// So nothing ends in the air, whatever the shape of the bridge. Used by the ramps of the Granville Bridge. 3D made with: Claude Opus 5.6

const middle = (...p) => [0, 1, 2].map((k) => p.reduce((a, q) => a + q[k], 0) / p.length);

// The middle line of a deck, from points [x, y]. at(s, o): the place s metres along it and o metres to the right; dir(s): which way it runs there
export function way(points) {
  const S = [0]; for (let i = 1; i < points.length; i++) S.push(S[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const on = (s) => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1]), a = points[i - 1], b = points[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const dir = (s) => { const a = on(Math.max(0, s - 3)), b = on(Math.min(S.at(-1), s + 3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  return { length: S.at(-1), dir, at: (s, o = 0) => { const p = on(s), u = dir(s); return [p[0] + u[1] * o, p[1] - u[0] * o]; } };
}
// A frame across a way: `cols` in metres from the middle. `ends`: how far its crossbeam reaches at least. `reach`: beams of any way that cross it this far from the middle lie on it
export const across = (way, s, cols, ends = [0, 0], reach = Math.max(-ends[0], ends[1]) + 1) => { const u = way.dir(s), c = way.at(s); return { c, u, cols, ends, reach, at: (a, o) => [c[0] + u[0] * a + u[1] * o, c[1] + u[1] * a - u[0] * o] }; };
// where [x, y] lies seen from a frame: metres along the bridge and across it
const seen = (f, [x, y]) => { const dx = x - f.c[0], dy = y - f.c[1]; return [dx * f.u[0] + dy * f.u[1], dx * f.u[1] - dy * f.u[0]]; };

// SLAB: the deck reaches this far below the road. ROOM: what stays free for whoever passes below. HALF: half as wide as a beam
export const SLAB = 1.44, ROOM = 3, HALF = .28, BEAM = 2.1, THICK = .85, POST = .95;

// The course of one beam at distance o from the middle of a way, as rows { s, l, r }: left and right corner. `from`, `to`: metres along the
// way. `off(p)` is above zero where the beam runs free, and zero at the side of the one it branches off from: it starts there, cut to fit.
export function course(way, o, from, to, off = null, step = 3) {
  const side = (e) => (s) => way.at(s, o + e * HALF), L = side(-1), R = side(1), start = (f) => { if (!off || off(f(from)) >= 0) return from; let a = from, b = from; while (b < to && off(f(b)) < 0) { a = b; b += .5; } if (b >= to) return null; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (off(f(m)) < 0) a = m; else b = m; } return b; };
  const l = start(L), r = start(R); if (l === null || r === null) return []; const first = Math.max(l, r), rows = [{ s: (l + r) / 2, l: L(l), r: R(r) }], n = Math.max(1, Math.round((to - first) / step));
  for (let i = l === r ? 1 : 0; i <= n; i++) { const s = first + (to - first) * i / n + (i ? 0 : .02); rows.push({ s, l: L(s), r: R(s) }); } return rows;
}
// where each beam crosses each frame: metres along the beam's way
export function crossings(rows, frames) {
  const out = []; for (const f of frames) for (let i = 1; i < rows.length; i++) {
    const m = (q) => [(q.l[0] + q.r[0]) / 2, (q.l[1] + q.r[1]) / 2], a = seen(f, m(rows[i - 1])), b = seen(f, m(rows[i])); if (Math.min(Math.abs(a[1]), Math.abs(b[1])) > f.reach || a[0] > (i === 1 ? THICK : .05) || b[0] < (i === rows.length - 1 ? -THICK : -.05) || b[0] - a[0] < 1e-6) continue;
    const k = Math.min(1, Math.max(0, -a[0] / (b[0] - a[0]))); out.push({ f, s: rows[i - 1].s + (rows[i].s - rows[i - 1].s) * k, o: a[1] + (b[1] - a[1]) * k }); break;
  } return out.sort((p, q) => p.s - q.s);
}

// F: the Front that collects the shapes; beams: lists of rows from course(); st: { concrete, patch, beam }. Heights come from the terrain
export function underdeck(F, s, beams, frames, st) {
  const face = (p, inside, c) => { const [a, b, d] = [p[0], p[1], p[2]], u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => d[k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) < 0) p = p.toReversed(); p.length > 3 ? F.quad(...p, c) : F.tri(...p, c); };      // looks away from a point inside
  const T = s.terrain, near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]], deck = ([x, y]) => { for (const r of [1, 1.6]) for (const [a, b] of near) { const z = T.deck(x + a * r, y + b * r); if (z !== null && z !== undefined) return z; } return null; };
  const met = beams.map((rows) => crossings(rows, frames)), under = new Map(frames.map((f) => [f, 1e9]));      // the lowest beam that comes in at each frame
  // Beams: deeper where they meet a frame, and shallower where people pass close below
  beams.forEach((rows, n) => {
    const stops = met[n].map((q) => q.s), sharp = (v) => { const i = stops.findIndex((q) => q > v), a = i < 0 ? stops.at(-1) : stops[i - 1], b = i < 0 ? undefined : stops[i], l = a !== undefined && b !== undefined ? b - a : 23, d = Math.min(a === undefined ? 1e9 : v - a, b === undefined ? 1e9 : b - v); return Math.max(0, 1 - 2 * d / l) ** 4; };
    const all = [...rows]; for (const q of stops) if (!all.some((r) => Math.abs(r.s - q) < .5) && q > rows[0].s && q < rows.at(-1).s) { const i = all.findIndex((r) => r.s > q), a = all[i - 1], b = all[i], k = (q - a.s) / (b.s - a.s), mix = (p, r) => [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k]; all.splice(i, 0, { s: q, l: mix(a.l, b.l), r: mix(a.r, b.r) }); }
    for (const q of met[n]) q.r = all.reduce((a, b) => Math.abs(b.s - q.s) < Math.abs(a.s - q.s) ? b : a);
    const put = all.map((r) => { const m = [(r.l[0] + r.r[0]) / 2, (r.l[1] + r.r[1]) / 2], D = deck(m); if (D === null) return null; const top = D - SLAB, deep = Math.min(1.06 + .85 * sharp(r.s), Math.max(.3, top - T.ground(...m) - ROOM)); for (const q of met[n]) if (q.r === r) under.set(q.f, Math.min(under.get(q.f), top - deep)); return { l: [...r.l, top], r: [...r.r, top], L: [...r.l, top - deep], R: [...r.r, top - deep] }; });
    for (let i = 1; i < put.length; i++) { const a = put[i - 1], b = put[i], c = a && b && middle(a.L, b.R, a.r, b.l); if (!c) continue; face([a.R, b.R, b.r, a.r], c, st.beam); face([a.L, b.L, b.l, a.l], c, st.beam); face([a.L, b.L, b.R, a.R], c, st.beam); face([a.l, b.l, b.r, a.r], c, st.beam); if (!put[i - 2]) face([a.L, a.R, a.r, a.l], c, st.beam); if (!put[i + 1]) face([b.L, b.R, b.r, b.l], c, st.beam); }
  });
  for (const f of frames) {
    // its crossbeam reaches under every beam that crosses here
    const hit = met.flatMap((l) => l.filter((q) => q.f === f).map((q) => q.o)), o0 = Math.min(f.cols[0] - POST, f.ends[0], ...hit.map((o) => o - .75)), o1 = Math.max(f.cols.at(-1) + POST, f.ends[1], ...hit.map((o) => o + .75));
    const n = Math.max(1, Math.ceil((o1 - o0) / 2)), at = Array.from({ length: n + 1 }, (_, i) => o0 + (o1 - o0) * i / n), high = at.map((o) => { const z = [-THICK, 0, THICK].map((a) => deck(f.at(a, o))).filter((v) => v !== null); return z.length ? Math.min(...z) - SLAB : null; });
    const known = high.filter((z) => z !== null), least = Math.min(...known), top = high.map((z) => z === null ? least : z + .06), mid = f.at(0, (f.cols[0] + f.cols.at(-1)) / 2), low1 = Math.min(under.get(f) - .06, least - .5), low = Math.max(Math.min(low1, least - BEAM), Math.min(low1, T.ground(...mid) + ROOM));
    // the crossbeam in pieces between its ends and the columns: shallower where it sticks out
    const cuts = [...new Set([o0, f.cols[0], f.cols.at(-1), o1, ...at].map((v) => +v.toFixed(3)))].sort((a, b) => a - b), Z = (o) => { const i = Math.min(n - 1, Math.max(0, Math.floor((o - o0) / (o1 - o0) * n))), k = (o - at[i]) / (at[i + 1] - at[i]); return top[i] + (top[i + 1] - top[i]) * k; };
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i], m = (a + b) / 2, z = m < f.cols[0] || m > f.cols.at(-1) ? low1 : low, P = (e, o, h) => [...f.at(e * THICK, o), h], c = P(0, m, (z + Z(m)) / 2);
      for (const e of [-1, 1]) face([P(e, a, z), P(e, b, z), P(e, b, Z(b)), P(e, a, Z(a))], c, st.concrete); face([P(1, a, z), P(1, b, z), P(-1, b, z), P(-1, a, z)], c, st.concrete); face([P(1, a, Z(a)), P(1, b, Z(b)), P(-1, b, Z(b)), P(-1, a, Z(a))], c, st.concrete);
      for (const o of [a, b]) if (o === cuts[0] || o === cuts.at(-1)) face([P(-1, o, z), P(1, o, z), P(1, o, Z(o)), P(-1, o, Z(o))], c, st.concrete);
    }
    // columns: a stretch in another grey below the crossbeam, as if painted over, and round corners between two of them
    f.cols.forEach((o, i) => {
      const t = THICK + .06, box = [f.at(-t, o - POST), f.at(-t, o + POST), f.at(t, o + POST), f.at(t, o - POST)], g = Math.min(...box.map((p) => T.ground(...p))) - .5, tall = low - g > 8, parts = tall ? [[g, low - 3.2, st.concrete], [low - 3.2, low - .9, st.patch], [low - .9, low1, st.concrete]] : [[g, low1, st.concrete]];
      for (const [z0, z1, c] of parts) box.forEach((p, k) => { const q = box[(k + 1) % 4]; face([[...p, z0], [...q, z0], [...q, z1], [...p, z1]], [...f.at(0, o), (z0 + z1) / 2], c); }); s.solid(box, low);
      const next = f.cols[i + 1]; if (next === undefined) return; const r = Math.min(1.7, (next - o) / 2 - POST - .05, low - g - 3.4); if (r < .3) return;
      for (const [u, e] of [[o + POST, 1], [next - POST, -1]]) for (let j = 0; j < 5; j++) {
        const arc = (k) => { const x = k / 5 * Math.PI / 2; return [u + e * r * (1 - Math.sin(x)), low - r * (1 - Math.cos(x))]; }, P = (a, [o, z]) => [...f.at(a * THICK, o), z], [a, b] = [arc(j), arc(j + 1)], c = [u, low];
        for (const k of [-1, 1]) face([P(k, a), P(k, c), P(k, b)], P(0, c), st.concrete); face([P(-1, a), P(-1, b), P(1, b), P(1, a)], P(0, c), st.concrete);
      }
    });
  }
}
