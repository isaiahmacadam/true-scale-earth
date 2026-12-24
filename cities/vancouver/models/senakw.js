// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sen̓áḵw, the three towers beside the Burrard Bridge (first phase, 2025), and the round pavilion between two of them.
// Outlines on the ground: OpenStreetMap. Heights and floors: 76.5 m with 26, 90.4 m with 31 and 112.8 m with 39 (Council on
// Vertical Urbanism, skyscrapercenter.com, read 2026-12-23). They are newer than the open laser scans. Estimated from photos
// taken from the bridge, from the air and at dusk: how far the walls lean in, how wide each corner facet grows, the slope of
// the roof edge, the balconies one by one, the pavilion's storeys and the plaza.
// The flowing curves on the walls are our own design, a placeholder. They are not Indigenous art and not a copy of the art on
// the real towers; `waves` below holds all of them, so they can be swapped if the Nation or an artist wants to contribute.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Kit } from '../../../src/world/kit.js';
import { Front, near, pick, rnd } from '../../../src/world/front.js';

const copper = { c: '#9a5a43', r: .5, m: .15 }, band = { c: '#a0563f', r: .45, m: .2 }, white = { c: '#dfe2de', r: .5 }, line = { c: '#3b4650', r: .35, m: .5 }, rim = { c: '#4a5660', r: .35, m: .6 }, sill = { c: '#3f5261', r: .12, m: .7 };
const roofing = { c: '#8b8d8c', r: .95 }, plant = { c: '#6c7072', r: .8, m: .2 }, concrete = { c: '#bdb8ad', r: .85, finish: FINISH.concrete }, slabs = { c: '#4a4746', r: .6 }, soffit = { c: '#8d8379', r: .8, glow: .25 }, soil = { c: '#566b3a', r: 1, finish: FINISH.meadow }, joint = { c: '#8c877c', r: .9 }, post = { c: '#3a3d40', r: .5, m: .5 };
// blue glass on the broad walls, darker glass on the corner facets, first of each with the light on
const blue = [{ c: '#46443d', r: .07, m: .7, glow: .55 }, { c: '#5f7a8c', r: .06, m: .75 }, { c: '#587183', r: .05, m: .77 }, { c: '#688394', r: .07, m: .73 }, { c: '#4f6777', r: .05, m: .78 }, { c: '#728b99', r: .08, m: .7 }];
const dark = [{ c: '#332d24', r: .06, m: .7, glow: 1 }, { c: '#2b3440', r: .06, m: .7 }, { c: '#323c49', r: .06, m: .7 }, { c: '#252c37', r: .05, m: .72 }], lobby = [{ c: '#3a3226', r: .07, m: .6, glow: 1.6 }, { c: '#20272e', r: .06, m: .6 }, { c: '#283038', r: .06, m: .6 }], screen = [blue[3], blue[5], { c: '#8ba3b1', r: .08, m: .65 }];

// For each tower, counter-clockwise from the north-west corner: corners on the ground; `lean`, how far the wall that starts there
// stands back at the top; `cut`, how much the corner facet takes from the walls before and after it at the top.
// `fall`: the way the roof edge drops, metres per metre. `wedge`: a corner that is also cut off at the foot, [corner, before, after, up to].
// waves: [wall, place along it, floor, storeys, direction, colour]
const TOWERS = [
  { ground: 11.3, high: 76.5, floors: 26, fall: [-.12, -.05], line: [[-1765.5, -1192.1], [-1764.6, -1208.3], [-1727.9, -1212.7], [-1725.4, -1189.8]], lean: [2, 2.6, 2.4, 2.6], cut: [[9, 2.5], [2.5, 9], [10, 6], [4, 10]],
    waves: [[1, .3, 4, 3, 1, 0], [1, .66, 8, 3, -1, 1], [2, .5, 6, 3, 1, 0], [3, .35, 5, 3, 1, 1], [3, .7, 9, 3, -1, 0]] },
  { ground: 12.2, high: 90.4, floors: 31, fall: [-.05, -.17], line: [[-1690.9, -1186.5], [-1703.1, -1216.7], [-1681.8, -1225.5], [-1658.6, -1184.6]], lean: [3, 3, 3.2, 3], cut: [[6, 6], [9, 4], [4.5, 11], [9, 6]],
    waves: [[1, .52, 4, 3, 1, 1], [1, .45, 9, 3, -1, 0], [1, .58, 13, 3, 1, 0], [2, .24, 3, 3, 1, 0], [2, .6, 6, 4, -1, 1], [2, .32, 10, 4, 1, 1], [2, .66, 13, 3, 1, 0], [0, .5, 7, 3, 1, 0], [3, .5, 5, 3, -1, 1]] },
  { ground: 9.9, high: 112.8, floors: 39, fall: [-.03, -.2], line: [[-1627.4, -1182.3], [-1621, -1207.2], [-1576.7, -1197.8], [-1577.6, -1179.3]], lean: [2.6, 3.4, 3.2, 3], cut: [[10, 3], [4.5, 12], [11, 2.6], [1.5, 10]], wedge: [1, 3.4, 8, 18],
    waves: [[0, .4, 8, 3, 1, 1], [0, .55, 17, 3, -1, 0], [1, .74, 3, 3, 1, 0], [1, .45, 7, 4, -1, 1], [1, .82, 10, 3, 1, 0], [1, .3, 14, 3, 1, 0], [1, .66, 15, 4, -1, 1], [2, .5, 5, 3, 1, 1], [2, .5, 14, 3, -1, 0], [3, .35, 6, 4, 1, 1], [3, .68, 12, 3, -1, 0]] },
];
export const at = { x: -1665, y: -1201, radius: 115 };

export function build(s) { const F = new Front(s), trays = []; TOWERS.forEach((t, k) => tower(s, F, t, k, trays)); balconies(s, trays); pavilion(s, F); plaza(s); F.done(); }

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l]; };
// The frame of a leaning wall: through o at height z0, level along e, moved sideways by m for every metre up
function plane(o, z0, e, m) { const f = (u, z, d = 0) => [o[0] + e[0] * u + m[0] * (z - z0) + e[1] * d, o[1] + e[1] * u + m[1] * (z - z0) - e[0] * d, z]; f.u = (p) => dot(sub(p, o), e); f.a = Math.atan2(e[1], e[0]); return f; }
// the part of a convex outline between two values of u or z
function between(poly, axis, lo, hi) {
  for (const [v, k] of [[lo, 1], [hi, -1]]) { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], p = (a[axis] - v) * k, q = (b[axis] - v) * k; if (p >= 0) out.push(a); if (p * q < 0) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); poly = out; if (poly.length < 3) return []; }
  return poly;
}
const span = (poly, axis, v) => { const c = poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], p = a[axis] - v, q = b[axis] - v; return p * q < 0 ? [a[1 - axis] + (b[1 - axis] - a[1 - axis]) * p / (p - q)] : []; }); return c.length > 1 ? [Math.min(...c), Math.max(...c)] : null; };

function tower(s, F, t, id, trays) {
  const P = t.line, n = P.length, G = t.ground, H = t.high, top = G + H, h = (H - 7) / (t.floors - 1), dir = P.map((p, i) => unit(sub(P[(i + 1) % n], p))), level = (k) => k ? G + 4.4 + (k - 1) * h : G - 2.5;
  const peak = Math.max(...P.map((p) => dot(p, t.fall) * -1)), edge = (p) => top - (peak + dot(p, t.fall)), wall = dir.map((e, i) => plane(P[i], G, e, [-e[1] * t.lean[i] / H, e[0] * t.lean[i] / H]));
  const start = (i) => t.wedge?.[0] === i ? G + t.wedge[3] : G + 4.4;
  // where the walls before and after corner i meet at height z, and the two edges of its facet there
  const corner = (i, z) => { const a = wall[(i + n - 1) % n], b = wall[i], p = a(0, z), q = b(0, z), e = dir[(i + n - 1) % n], g = dir[i], k = e[0] * g[1] - e[1] * g[0], w = sub(q, p), r = (w[0] * g[1] - w[1] * g[0]) / k; return [p[0] + e[0] * r, p[1] + e[1] * r]; };
  const edges = (i, z) => { const c = corner(i, z), e = dir[(i + n - 1) % n], g = dir[i], o = start(i), up = Math.max(0, (z - o) / (top - o)), low = t.wedge?.[0] === i && z < o ? (o - z) / (o - G) : 0, a = t.cut[i][0] * up + (low && t.wedge[1] * low), b = t.cut[i][1] * up + (low && t.wedge[2] * low); return [[c[0] - e[0] * a, c[1] - e[1] * a], [c[0] + g[0] * b, c[1] + g[1] * b]]; };
  const summit = (i, side) => { let z = top; for (let k = 0; k < 8; k++) z = edge(edges(i, z)[side]); return z; }, rims = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, f = wall[i], zl = summit(i, 1), zr = summit(j, 0), L = (z) => [f.u(edges(i, z)[1]), z], R = (z) => [f.u(edges(j, z)[0]), z], poly = [L(G - 2.5), R(G - 2.5), R(start(j)), R(zr), L(zl), L(start(i))];
    if (t.wedge?.[0] === i || t.wedge?.[0] === j) { poly[0] = [L(G)[0], G - 2.5]; poly[1] = [R(G)[0], G - 2.5]; }
    glass(F, f, poly, { level, floors: t.floors + 4, id: id * 10 + i, list: blue, under: sill, tall: .55, roof: (u, z) => edge(f(u, z)) - 3 }); rims.push(f(...L(zl)), f(...R(zr)));
    const busy = t.waves.filter((w) => w[0] === i).map(([, u, k, rise, way, c]) => { const w = span(poly, 1, level(k) + 1), m = w[0] + (w[1] - w[0]) * u; wave(F, f, m, level(k), rise * h, way, c ? white : copper); return [m - 7.4, k, m + 7.4, k + rise]; });
    // balconies: a few on every floor, never in line with the ones below
    for (let k = 1; k < t.floors - 2; k++) {
      const w = span(poly, 1, level(k) + .1), hi = Math.min(zl, zr) - 7; if (!w || level(k) > hi) continue; const a = w[0] + 1.2, l = w[1] - 1.2 - a, m = Math.max(1, Math.round(l / 7.6)), each = l / m;
      for (let q = 0; q < m; q++) { const r = (e) => rnd(id, i, k, q, e); if (r(1) < .12) continue; const long = Math.min(each - .5, [3.2, 4.4, 5.4, 6.8, 7.4][Math.floor(r(2) * 5)]), u = a + q * each + long / 2 + r(3) * (each - long); if (long < 2.4 || busy.some(([x0, k0, x1, k1]) => k >= k0 && k <= k1 && u + long / 2 > x0 && u - long / 2 < x1)) continue; const [x, y, z] = f(u, level(k)); trays.push({ x, y, z, a: f.a, s: [long / 5, 1, .85 + r(4) * .25], tone: r(5) < .15 ? '#c9cfc8' : '#9a5a43' }); }
    }
    // the facet on the corner: a long triangle that starts as a point
    facet(i, start(i), top, [summit(i, 0), summit(i, 1)]); if (t.wedge?.[0] === i) facet(i, start(i), G - .01, [G - .01, G - .01]);
    const m = f.u(P[j]) / 2; if (i % 2) { F.block(f, m - 4, G + 3.4, m + 4, G + 3.75, -.1, 2.4, slabs); for (const u of [-3.4, 3.4]) F.block(f, m + u - .1, G - 1, m + u + .1, G + 3.4, 1.9, 2.1, post); }
  }
  function facet(i, z0, z1, ends) {
    const o = corner(i, z0), [a, b] = edges(i, z1), k = Math.abs(z1 - z0), a1 = sub(a, o).map((v) => v / k), b1 = sub(b, o).map((v) => v / k), e = unit(sub(b1, a1)), q = dot(a1, e), up = Math.sign(z1 - z0), m = [a1[0] - e[0] * q, a1[1] - e[1] * q].map((v) => v * up), f = plane(o, z0, e, m), at = (side, z) => [f.u(edges(i, z)[side]), z];
    const poly = up > 0 ? [[0, z0], at(1, ends[1]), at(0, ends[0])] : [[0, z0], at(0, ends[0]), at(1, ends[1])]; glass(F, f, poly, { level, floors: t.floors + 4, id: id * 10 + i + 5, list: dark, under: band, tall: up > 0 ? .75 : 1.1, twice: true, roof: () => 1e3 });
  }
  // the roof lies below the edge of the glass, with the machine rooms on it
  const back = rims.map((p, i) => { const c = [0, 1].map((d) => rims.reduce((v, r) => v + r[d], 0) / rims.length), l = Math.hypot(c[0] - p[0], c[1] - p[1]); return [p[0] + (c[0] - p[0]) / l * .15, p[1] + (c[1] - p[1]) / l * .15, p[2] - 3]; }); F.flat(back, roofing);
  rims.forEach((p, i) => s.rod(p, rims[(i + 1) % rims.length], .11, rim, 5)); const c = [0, 1].map((d) => rims.reduce((v, r) => v + r[d], 0) / rims.length);
  for (const [u, w, d, r] of [[-3.5, 6, 5, .6], [4, 4.5, 4, 1]]) { const x = c[0] + u * dir[1][0], y = c[1] + u * dir[1][1]; s.box(x, y, edge([x, y]) - 5, w, d, 5 - r, plant, wall[1].a); }
  // solid in steps, so that nothing invisible stands where the walls lean back
  for (let k = 0; k < 6; k++) { const z = G + (H - 12) * k / 6, ring = P.flatMap((_, i) => edges(i, Math.max(z, G + 4.4))); if (!k) s.solid(ring, G + (H - 12) / 6); else ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; s.rails.push(a[0], a[1], b[0], b[1], k < 5 ? z + (H - 12) / 6 : top - 3, z); }); }
  s.roofs.push(Math.min(...back.map((p) => p[2])) + 1, 1, back.length, ...back.flatMap((p) => p.slice(0, 2)), 0);
}

// Glass in panes of 1.5 m, storey by storey, with a strip at every floor; everything is trimmed to the slanting edges
function glass(F, f, poly, { level, floors, id, list, under, tall, roof, twice = false }) {
  const B = 1.5, us = poly.map((p) => p[0]), zs = poly.map((p) => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), i0 = Math.floor(Math.min(...us) / B), i1 = Math.ceil(Math.max(...us) / B), put = (p, st, d = 0) => { for (let i = 1; i < p.length - 1; i++) F.tri(f(...p[0], d), f(...p[i], d), f(...p[i + 1], d), st); };
  for (let k = 0; k < floors; k++) {
    const a = level(k), b = level(k + 1); if (b <= z0 || a >= z1) continue; const row = between(poly, 1, a, b); if (!row.length) continue; const cut = k ? tall : 0; if (cut) put(between(row, 1, a, a + cut), under); const rest = between(row, 1, a + cut, b); if (!rest.length) continue;
    for (let i = i0; i < i1; i++) { const p = between(rest, 0, i * B, i * B + B); if (p.length) put(p, a > roof(i * B, a) - 1 ? screen[Math.floor(rnd(id, i, k) * 3)] : pick(k ? list : lobby, rnd(id, i >> 2, k) < .3 ? .7 : .03, id, i, k)); }
    const w = span(poly, 1, a); if (w && k) for (const z of twice ? [a, a + cut / 2, a + cut] : [a, a + cut]) { const q = span(poly, 1, z); if (q) F.rect(f, q[0], z - .035, q[1], z + .035, .05, line); }
  }
  for (let i = i0; i <= i1; i++) { const w = span(poly, 0, i * B + .001); if (w) F.rect(f, i * B - .03, w[0], i * B + .03, w[1], .05, line); }
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (Math.abs(b[1] - a[1]) > 12) { const w = a[1] < b[1] ? -.1 : .1; F.quad(f(a[0] + Math.min(w, 0), a[1], .05), f(a[0] + Math.max(w, 0), a[1], .05), f(b[0] + Math.max(w, 0), b[1], .05), f(b[0] + Math.min(w, 0), b[1], .05), line); } });
}

// Our own pattern: a ribbon that swells like a wave from one ledge to the next a few storeys up, with three slanting strokes in its lee
function wave(F, f, u, z, rise, way, st) {
  const N = 16, W = 3.1, mid = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, x = 2 * t - 1; return [u + way * W * (x * .35 + .65 * x ** 3), z + rise * t * t * (3 - 2 * t)]; }), side = (e) => mid.map((p, i) => { const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = .17 + .85 * Math.sin(i / N * Math.PI) ** 1.6; return [p[0] - (b[1] - a[1]) / l * w * e, p[1] + (b[0] - a[0]) / l * w * e]; }), a = side(1), b = side(-1);
  for (let i = 0; i < N; i++) for (const d of [1.45]) { const q = [a[i], a[i + 1], b[i + 1], b[i]]; F.quad(...q.map((p) => f(...p, d)).reverse(), st).quad(...q.map((p) => f(...p, d - .4)), st).quad(f(...a[i], d), f(...a[i + 1], d), f(...a[i + 1], d - .4), f(...a[i], d - .4), st).quad(f(...b[i], d), f(...b[i + 1], d), f(...b[i + 1], d - .4), f(...b[i], d - .4), st); }
  // the ledges it grows out of
  for (const [e, y] of [[-1, z], [1, z + rise]]) { const x0 = u + way * e * (W - .3), x1 = u + way * e * (W + 4), [p, q] = [Math.min(x0, x1), Math.max(x0, x1)], o = [[p, 0], [p + .5, 1.25], [p + 1.1, 1.6], [q - 1.1, 1.6], [q - .5, 1.25], [q, 0]]; for (let i = 0; i < 5; i++) { const [c, g] = [o[i], o[i + 1]]; F.quad(f(c[0], y - .17, c[1]), f(g[0], y - .17, g[1]), f(g[0], y + .17, g[1]), f(c[0], y + .17, c[1]), st); } for (const v of [-.17, .17]) for (let i = 1; i < 5; i++) F.tri(f(o[0][0], y + v, 0), f(o[i][0], y + v, o[i][1]), f(o[Math.min(5, i + 1)][0], y + v, o[Math.min(5, i + 1)][1]), st); }
  for (let i = 0; i < 3; i++) { const x = u + way * (1.9 + i * .95), y = z + rise * (.2 + i * .05), l = rise * (.34 - i * .07), k = way * l * .3; F.shape(f, [[x, y], [x + .34, y], [x + .34 + k, y + l], [x + k, y + l]], .02, .55, st); }
}

// One balcony, a tray 5 m long with round ends and a hull-like underside, drawn some 900 times at its own length
function balconies(s, list) {
  const o = [[-2.5, -.3], [-2.45, .7], [-1.95, 1.42], [-1, 1.78], [1, 1.78], [1.95, 1.42], [2.45, .7], [2.5, -.3]], ring = (y, k = 1, j = 1) => o.map(([x, z]) => [x * k, y, z < 0 ? z : z * j]), paint = { c: '#fff', r: .5, m: .1, paint: 1 }, deck = { c: '#a9a49b', r: .9 }, k = new Kit();
  const up = (rows, st) => k.loft(rows.map((r) => [...r].reverse()), st); up([ring(-.55, .7, .5), ring(-.12)], paint); up([ring(-.12), ring(.1)], paint); up([ring(1.06), ring(1.12)], paint);
  const fan = (y, a, b, st) => { const r = ring(y, a, b), c = r.map(() => [0, y, -.3]); k.loft([r, c], st); }; fan(-.55, .7, .5, paint); fan(.08, 1, 1, deck); s.instances(k.build(), list);
  // the thin rails between the tray and its top bar are only drawn from nearby
  near(s, [at.x, at.y], 330, (d) => { const b = new Kit(), r = ring(0); for (let i = 0; i < 7; i++) { const [p, q] = [r[i], r[i + 1]], n = i === 3 ? 6 : i === 0 || i === 6 ? 2 : 3; for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, l = Math.hypot(q[0] - p[0], q[2] - p[2]), w = .032 / l, dx = (q[0] - p[0]) * w, dz = (q[2] - p[2]) * w; b.loft([[[x + dx, .1, z + dz], [x - dx, .1, z - dz]], [[x + dx, 1.08, z + dz], [x - dx, 1.08, z - dz]]], paint); } } d.instances(b.build(), list); });
}

// The pavilion: three round buildings of three, two and one storeys that run into each other, with planted roofs
function pavilion(s, F) {
  const N = 40, G = 11.1, h = 4.3, glow = [{ c: '#463e30', r: .07, m: .6, glow: 1.2 }, { c: '#34414c', r: .06, m: .6 }, { c: '#3d4c58', r: .06, m: .6 }];
  const rounds = [[-1643, -1194.8, 13.7, 3], [-1653.4, -1209.9, 11.35, 2], [-1635.9, -1209, 9.15, 1]];
  rounds.forEach(([x, y, R, floors], id) => {
    const within = (p, k) => rounds.some(([a, b, r, n], i) => i !== id && k < n && Math.hypot(p[0] - a, p[1] - b) < r - .8);      // inside its neighbour, where no column stands
    const o = id * .04, ring = (r, z) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, p = [x + Math.cos(a) * r, y + Math.sin(a) * r]; return z === undefined ? p : [...p, z]; }), hoop = (r0, z0, r1, z1, st) => { const a = ring(r0, z0), b = ring(r1, z1); a.forEach((p, i) => { const j = (i + 1) % N; F.quad(p, a[j], b[j], b[i], st); }); };
    hoop(R - 1.2, 8.8, R - 1.2, G + .02, concrete); F.flat(ring(R - 1.2, G + .02 + o), concrete);
    for (let k = 0; k < floors; k++) {
      const z = G + k * h, t = z + h, e = R - 2.1, a = ring(e, z), b = ring(e, t); a.forEach((p, i) => { const j = (i + 1) % N; F.quad(p, a[j], b[j], b[i], pick(glow, rnd(id, k, i >> 2) < .5 ? .8 : .1, id, k, i)); }); for (let i = 0; i < N; i += 2) s.rod(ring(e + .04, z + .2)[i], ring(e + .04, t)[i], .05, post, 4); hoop(e + .1, z, e + .1, z + .2, slabs); hoop(e + .1, z + .2, e, z + .2, slabs);
      hoop(R - 2.2, t - .8 - o, R, t - .8 - o, soffit); hoop(R, t - .8 - o, R, t + .12 + o, slabs); hoop(R, t + .12 + o, R - .35, t + .12 + o, slabs); for (let i = 0; i < N; i += 5) if (!within(ring(R - .9)[i], k)) s.rod(ring(R - .9, k ? z : 9.2)[i], ring(R - .9, t)[i], .2, concrete, 8);
      if (k < floors - 1) { F.flat(ring(R - .3, t + .05 + o), concrete); s.railing([...ring(R - .2, t + .1), ring(R - .2, t + .1)[0]].filter((_, i) => i % 2 < 1), 1, post, 9); } else { hoop(R - .35, t + .12 + o, R - .35, t - .1, slabs); F.flat(ring(R - .3, t - .02 + o), soil); }
    }
    s.solid(ring(R - 1.2).filter((_, i) => i % 2 < 1), G + floors * h);
  });
}

// The plaza: long curved joints in light concrete, low round planters and posts along the lane
function plaza(s) {
  for (let i = 0; i < 6; i++) s.overlay(Array.from({ length: 15 }, (_, k) => { const a = 3.75 + k * .075, r = 52 + i * 5.5; return [-1628 + Math.cos(a) * r, -1172 + Math.sin(a) * r]; }).filter(([x, y]) => y > -1229), .07, joint);
  for (const [i, [x, y, r]] of [[-1714.5, -1196, 2.8], [-1712, -1207.5, 2.1], [-1717, -1184.5, 2], [-1670.5, -1218, 2], [-1667, -1209, 2.6], [-1663.5, -1191, 1.6]].entries()) {
    const z = s.terrain.ground(x, y) + .15, a = -y; s.kit.cyl(r, r, .9, 24, concrete, x, z + .05, a).cyl(r - .3, r - .3, .06, 20, soil, x, z + .52, a); s.solid(Array.from({ length: 10 }, (_, k) => [x + Math.cos(k * .628) * r, y + Math.sin(k * .628) * r]), z + .5);
    for (let k = 0; k < 9; k++) { const b = k * 2.4, q = (r - .8) * Math.sqrt((k + .5) / 9), m = .3 + rnd(i, k) * .35; s.kit.ball(m, { c: ['#4c6236', '#5c7340', '#6f7a45'][k % 3], r: 1 }, x + Math.cos(b) * q, z + .45 + m * .6, a - Math.sin(b) * q, 7); }
  }
  for (let i = 0; i < 9; i++) { const x = -1712 + i * 5.5, y = -1181 + i * .25; s.kit.cyl(.09, .09, .95, 8, post, x, s.terrain.ground(x, y) + .6, -y); }
}
