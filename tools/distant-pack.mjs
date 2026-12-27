// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Packs the ground of a tile as it is seen from afar. src/city/distant.js is the other half and says how it is stored. Both walk the same way, so a change here needs one there.
import { EDGES, GRID, NEWS, REST, STEP, bankOf, fresh, kept, leans, onSide, seen, zig } from '../src/city/distant.js';

const halves = (o, name, list) => { o[`${name}0`] = Uint8Array.from(list, (v) => v & 255); o[`${name}1`] = Uint8Array.from(list, (v) => { if (v > 65535) throw new Error(`${name}: ${v} is too much for two bytes`); return v >> 8; }); };
export function pack({ pos, nor, mat, idx }, T, ox, oy) {
  // corners of all kinds that lie at one place are one spot
  const slope = bankOf(T, ox, oy), n = pos.length / 3, spots = new Map(), spot = new Int32Array(n), X = [], Y = [], U = [], V = [], up = [], rest = []; for (let i = 0; i < n; i++) {
    const e = pos[i * 3] * GRID, n = -pos[i * 3 + 2] * GRID, x = Math.round(e), y = Math.round(n), r = onSide(x, y) ? [e - x, n - y].map((v) => Math.round(v * REST)) : [], [a = 0, b = 0] = r, u = (x + a / REST) / GRID, v = (y + b / REST) / GRID;
    const z = Math.round((pos[i * 3 + 1] - T.level(ox + u, oy + v)) * STEP), k = `${x},${y},${z},${r}`; let s = spots.get(k); if (s === undefined) { spots.set(k, s = X.length); X.push(x); Y.push(y); U.push(u); V.push(v); up.push(z); rest.push(r); } spot[i] = s;
  }
  const hubs = new Set(); for (let i = 0; i < n; i++) if (mat[i * 4 + 2] || mat[i * 4 + 3]) hubs.add(mat[i * 4]);      // brick fans, and slabs in a bend, say more than the way they lie: the centre they turn about
  const tri = []; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [spot[idx[t]], spot[idx[t + 1]], spot[idx[t + 2]]]; if (a !== b && b !== c && a !== c) tri.push([a, b, c, t]); }
  const at = new Map(), key = (a, b) => a * X.length + b; tri.forEach(([a, b, c], t) => { for (const k of [key(a, b), key(b, c), key(c, a)]) { const l = at.get(k); if (l) l.push(t); else at.set(k, [t]); } });
  const name = new Int32Array(X.length).fill(-1), order = [], edges = [], list = [], done = new Uint8Array(tri.length), ft = [], fk = [], ff = [], fx = [], fy = [], fz = [], fr = [], fc = [], fn = [], fa = [], fh = [], own = [], corner = new Set(), last = new Uint8Array(1024), wall = [0, 0, 0]; let kind = 0, next = 0;
  const code = (s, x, y) => {
    if (name[s] < 0) { name[s] = order.push(s) - 1; fx.push(zig(X[s] - x)); fy.push(zig(Y[s] - y)); fz.push(zig(up[s])); fr.push(...rest[s]); fresh(list, s); return 0; }
    const r = list.indexOf(s) + 1; if (r) seen(list, r); else ff.push(order.length - name[s]); fresh(list, s); return r || NEWS + 1;
  };
  const same = (a, b) => a.every((v, e) => Math.abs(v - b[e]) < 2);
  const put = (i) => {
    const s = spot[i], k = s * 256 + kind; if (corner.has(k)) return; corner.add(k); const v = [nor[i * 4], nor[i * 4 + 1], nor[i * 4 + 2]], lies = leans(slope(U[s], V[s])), was = own[s] || lies;
    let is; if (same(v, was)) { fc.push(0); is = was; } else if (same(v, [0, 127, 0])) { fc.push(1); is = [0, 127, 0]; } else if (same(v, lies)) { fc.push(2); is = lies; } else if (same(v, wall)) { fc.push(3); is = wall.slice(); } else { fc.push(4); fn.push(...v); wall.splice(0, 3, ...v); is = v; }
    own[s] ||= is; const ways = [1, 2, 3].map((e) => mat[i * 4 + e] - last[kind * 4 + e] & 255); fa.push(ways[0]); if (hubs.has(kind)) fh.push(ways[1], ways[2]); last.set(mat.subarray(i * 4, i * 4 + 4), kind * 4);
  };
  for (let left = tri.length; left; left--) {
    let t = -1, e = 0, turn = 0; for (; e < EDGES && e < edges.length; e++) { const [a, b] = edges[edges.length - 1 - e]; t = at.get(key(b, a))?.find((q) => !done[q]) ?? -1; if (t >= 0) { turn = tri[t].indexOf(b); break; } }
    if (t < 0) { while (done[next]) next++; t = next; } done[t] = 1; const [a, b, c] = [0, 1, 2].map((k) => tri[t][(turn + k) % 3]), from = tri[t][3], own3 = [0, 1, 2].map((k) => idx[from + k] * 4), m = mat[own3[2]], start = t === next && !(e < EDGES && e < edges.length);
    // the last corner speaks for the whole triangle (core/corner.js), so where it differs from the others it has to stay the last
    fk.push((m === kind ? 0 : m + 1) | ([1, 2, 3].every((e) => mat[own3[0] + e] === mat[own3[2] + e] && mat[own3[1] + e] === mat[own3[2] + e]) ? 0 : (3 - turn) % 3 << 6)); kind = m;
    if (start) { const s = list[0], p = code(a, s === undefined ? 0 : X[s], s === undefined ? 0 : Y[s]), q = code(b, X[a], Y[a]); ft.push(EDGES << 4 | p, q << 4 | code(c, X[b], Y[b])); edges.push([a, b, c]); }
    else { const o = edges.splice(edges.length - 1 - e, 1)[0][2]; ft.push(e << 4 | code(c, X[a] + X[b] - X[o], Y[a] + Y[b] - Y[o])); }
    edges.push([b, c, a], [c, a, b]); kept(edges); for (let k = 0; k < 3; k++) put(idx[from + (turn + k) % 3]);
  }
  const o = { ft: Uint8Array.from(ft), fk: Uint8Array.from(fk), fc: Uint8Array.from(fc), fn: Int8Array.from(fn), fr: Int8Array.from(fr), fa: Uint8Array.from(fa), fh: Uint8Array.from(fh) }; halves(o, 'ff', ff); halves(o, 'fx', fx); halves(o, 'fy', fy); halves(o, 'fz', fz); return { arrays: o, hubs: [...hubs] };
}
