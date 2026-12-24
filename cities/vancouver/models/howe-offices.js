// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The grey offices of 1911 at West Hastings and Howe Street (architect Thomas Hooper), the south-west corner of Sinclair Centre: a base of banded
// granite with fifteen wide arches and a carved portal, pairs of windows in three storeys, a row of small columns under a deep cornice.
// One of the buildings in sinclair-centre.js.
// Measured in the 2016 federal laser scan: outline, cornice, roofs, parapets. Worked out from an openly licensed photo of 2007 set against the
// scan (see docs/OLD-BUILDINGS.md): storeys, windows, hoods, arches, cloth awnings, the rounded corner.
// Estimated: the carving of the portal, half hidden by trees on every photo found, the doors, the back, everything behind the windows.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, inset, rnd } from '../../../src/world/front.js';
import { fill, mould, ogive, plan, wall } from '../../../src/world/gothic.js';
import { brackets, cartouche, column, console as bracket, lathe, roll, sash, scrolls, sheet } from '../../../src/world/classical.js';
import { bonnet, lantern } from '../../../src/world/groundfloor.js';

const { pt, wall: side, rect } = plan(519, 152), U0 = -38.1, U1 = -3.2, V0 = 11.2, V1 = 39.45, R = 1.3, FOOT = 15.5;
const stone = { c: '#9b9993', r: .9, finish: FINISH.ashlar }, block = { c: '#9a9892', r: .92 }, joint = { c: '#64625d', r: .95 }, trim = { c: '#a2a09a', r: .88 }, carved = { c: '#979590', r: .93 }, hollow = { c: '#73716c', r: 1 }, sooty = { c: '#7b7973', r: .95 }, plain = { c: '#94918b', r: .95, finish: FINISH.ashlar }, tar = { c: '#6f6d68', r: 1 };
const frame = { c: '#26302f', r: .5, m: .1 }, cloth = { c: '#2a4c4e', r: .85, glow: .02 }, hem = { c: '#dcdad0', r: .85, glow: .05 }, wood = { c: '#4c3524', r: .5, glow: .04 }, brass = { c: '#a88a4c', r: .35, m: .7 }, iron = { c: '#23282a', r: .5, m: .3 };
const panes = ['#30403f', '#39484a', '#28333a', '#46585a'].map((c) => ({ c, r: .11, m: .12 })), lamp = { c: '#75694f', r: .1, glow: .2 }, shop = [{ c: '#645f4c', r: .1, glow: .22 }, { c: '#57523f', r: .1, glow: .2 }], slot = { c: '#1d2222', r: .3 };
const pane = (F, ...k) => F.far ? panes[Math.floor(rnd(...k) * 3)] : rnd(...k, 5) < .3 ? lamp : panes[Math.floor(rnd(...k) * panes.length)];

const SILL = 21.4, SPRING = 24.35, HEAD = 26.42, LEDGE = 27.45, BAND = 38.85, FIFTH = 39.2, CORNICE = 41.5, TOP = 42.62, ROOF = 42, PAV = .1, BACK = -.2;
const ROWS = [[28.6, 30.65], [32, 34.1], [35.95, 38.02]], LAST = [39.62, 41.32], HIGH = [.62, 1.2];
// Hastings Street from the corner to the old post office, Howe Street from the back to the corner; singles stand in the ends, pairs between
const front = (f, a, b, single, n, id) => ({ f, a, b, single, id, step: (b - a) / n, pairs: Array.from({ length: n }, (_, i) => a + (i + .5) * (b - a) / n) });
const H = front(side([U0, V1], [U0, V0]), 4.25, 24.65, [2.25, 26.6], 5, 500), G = front(side([U1, V1], [U0, V1]), 5.1, 29.7, [2.45, 32.1], 6, 600), DOOR = 2;
const at = (o, x, d = 0) => o.f(x, 0, d).slice(0, 2), turn = (F, d = 0) => { const n = F.far ? 3 : 8, m = [U0 + R, V1 - R]; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI / 2; return pt(m[0] - Math.sin(t) * (R + d), m[1] + Math.cos(t) * (R + d)); }); };
const line = (F, a, b, d = 0) => [at(G, a, d), ...turn(F, d), at(H, b, d)], strip = (F, l, z0, z1, st) => F.cornice(l, [[0, z0], [0, z1]], st, { closed: false });
// one course of a banded wall along a line, a raised strip with narrow slopes above and below
const course = (F, l, z0, z1, st = block) => F.cornice(l, [[0, z0 + .02], [.055, z0 + .05], [.055, z1 - .05], [0, z1 - .02]], st, { closed: false });
const levels = (z0, z1, h) => { const n = Math.round((z1 - z0) / h); return Array.from({ length: n }, (_, i) => [z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n]); };

// A sill on two small brackets
const sill = (F, f, a, b, z, d) => { if (F.far) return; F.block(f, a - .16, z - .17, b + .16, z, d, d + .2, trim, { back: false }); F.fine(() => { for (const x of [a + .05, b - .05]) F.block(f, x - .09, z - .42, x + .09, z - .17, d, d + .13, trim, { back: false, top: false }); }); };
// What stands round one opening, or round two that share a frame: `k` is the storey, `round` gives it a hood like a bow
function dress(F, f, a, b, mid, [lo, hi], d, k, round) {
  if (F.far) { if (round) F.block(f, a - .25, hi + .3, b + .25, hi + 1.05, d, d + .2, trim, { back: false }); return; } sill(F, f, a, b, lo, d); const w = k ? .2 : .13, out = k ? .13 : .06, o = { back: false, under: false, top: false };
  for (const x of [a - w, b, ...(mid ? [mid - .1] : [])]) { F.block(f, x, lo, x + w, hi, d, d + out, trim, o); if (k) F.fine(() => F.block(f, x - .04, hi - .2, x + w + .04, hi - .02, d, d + out + .05, trim, { back: false }).block(f, x - .03, lo, x + w + .03, lo + .14, d, d + out + .04, trim, { back: false })); }
  F.block(f, a - w, hi, b + w, hi + (k ? .24 : .15), d, d + out, trim, { back: false }); if (!k) return;
  if (!round) { F.block(f, a - w - .08, hi + .24, b + w + .08, hi + .38, d, d + .26, trim, { back: false }); return; }
  const m = (a + b) / 2, W = (b - a) / 2 + w + .1, rise = 1, r = (W * W + rise * rise) / (2 * rise), n = 10, t0 = Math.asin(Math.min(1, W / r)), z = hi + .24, p = (i, e) => { const t = -t0 + i / n * 2 * t0; return [m + Math.sin(t) * (r - e), Math.max(z, z + rise - r + Math.cos(t) * (r - e))]; };
  F.block(f, m - W, z, m + W, z + .12, d, d + .24, trim, { back: false }); for (let i = 0; i < n; i++) F.quad(f(...p(i, .17), d + .27), f(...p(i + 1, .17), d + .27), f(...p(i + 1, 0), d + .27), f(...p(i, 0), d + .27), trim).quad(f(...p(i, 0), d + .27), f(...p(i + 1, 0), d + .27), f(...p(i + 1, 0), d), f(...p(i, 0), d), trim).quad(f(...p(i, .17), d + .04), f(...p(i + 1, .17), d + .04), f(...p(i + 1, .17), d + .27), f(...p(i, .17), d + .27), trim);
  sheet(F, f, [...Array.from({ length: n + 1 }, (_, i) => p(i, .16))], d + .05, hollow); F.fine(() => { for (let i = 0; i < 5; i++) { const t = (i - 2) * .52, c = (q, e) => [m + Math.sin(t + e) * q * Math.min(1, W), z + .16 + Math.cos(t + e) * q * .72]; F.shape(f, [c(.1, 0), c(.62, -.2), c(.8, 0), c(.62, .2)], d + .04, d + .17, carved); } });
}
// the windows themselves over all storeys, one or two next to each other round m
function windows(F, f, u0, u1, m, pair, d, id) {
  const w = pair ? 1.17 : 1.3, l = pair ? [m - .73, m + .73] : [m]; F.grid(f, u0, u1, LEDGE, BAND, l, ROWS, { wall: stone, panes, lit: 0, w, d, deep: .3, id }); F.grid(f, u0, u1, FIFTH - .4, CORNICE, l, [LAST], { wall: stone, panes, lit: 0, w, d, deep: .3, id: id + 7 });
  if (!F.far) [...ROWS, LAST].forEach(([lo, hi], k) => l.forEach((x, i) => { F.rect(f, x - w / 2, lo, x + w / 2, hi, d - .29, pane(F, id, k, i)); sash(F, f, x - w / 2, x + w / 2, lo, hi, d - .29, frame); }));
}

// The banded base: wedges round every arch whose joints run on level to the next one, and even courses below
function base1(F, s, o, ends) {
  const { f, single, pairs, a, b } = o, all = [single[0], ...pairs, single[1]], w = 1.5, arches = all.map((m, i) => ogive(m, w, SILL, SPRING, w, F.far ? 4 : 8)), door = o === H ? DOOR + 1 : -1, g = (i) => i < 0 ? ends[0] : i >= all.length - 1 ? ends[1] : (all[i] + all[i + 1]) / 2;
  const slots = (i) => i % 7 && s.height(f(all[i], 0, 1).slice(0, 2)) < 19.75;
  wall(F, f, ends[0], ends[1], FOOT, LEDGE - .6, arches.map((q, i) => [i === door ? { ...q, sill: 19.75 } : q, 0]), F.far ? stone : joint);
  arches.forEach((q, i) => {
    if (i === door) return; const e = -.42; mould(F, f, q, F.far ? [[0, 0], [0, e]] : [[0, .05], [0, -.14], [-.07, -.16], [-.07, e]], trim); F.quad(f(q.m - w, SILL, .02), f(q.m + w, SILL, .02), f(q.m + w, SILL, e), f(q.m - w, SILL, e), trim); fill(F, f, q, e, shop[i % 2]);
    bonnet(F, f, q.m, SPRING, w - .05, -.02, cloth, { up: w * .97, out: .95, drop: .5, hem: cloth }); if (F.far) return;
    const n = 10, p = (k, z, x = .96) => { const t = k / n * Math.PI; return f(q.m - Math.cos(t) * (w - .04), z, Math.sin(t) * x); }; for (let k = 0; k < n; k++) F.quad(p(k, SPRING - .5), p(k + 1, SPRING - .5), p(k + 1, SPRING - .03), p(k, SPRING - .03), hem);
    F.fine(() => { for (const x of [-w + .07, w - .15]) F.bar(f, q.m + x, SILL, q.m + x + .08, SPRING, e, e + .08, frame); F.bar(f, q.m - w, SILL, q.m + w, SILL + .1, e, e + .08, frame).bar(f, q.m - w, SPRING - .5, q.m + w, SPRING - .42, e, e + .08, frame); });
    if (slots(i)) F.rect(f, q.m - 1.15, 19.95, q.m + 1.15, 20.5, .012, slot);
  });
  if (F.far) return; const G1 = .05, put = (poly) => { const q = poly.filter((p, i) => { const r = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - r[0], p[1] - r[1]) > .02; }); F.shape(f, inset(q, .026), 0, G1, block); };
  // wedges
  const T = [0, .32, .63, .94, 1.22], r1 = w + .62; arches.forEach((q, i) => { for (const e of [-1, 1]) {
    const edge = e < 0 ? g(i - 1) : g(i), on = (t, r) => [q.m + e * Math.cos(t) * r, SPRING + Math.sin(t) * r], far = (t) => { const x = on(t, r1), k = e * (edge - x[0]); return k < .06 ? [on(t, w + Math.max(.1, (e * (edge - q.m) - .001) / Math.cos(t) - w)), null] : [x, [edge, x[1]]]; };
    for (let k = 0; k < T.length; k++) { const last = k === T.length - 1, [p, h] = far(T[k]), n = last ? null : far(T[k + 1]), t1 = last ? 1.42 : T[k + 1], mid = on((T[k] + t1) / 2, w); if (last) { const c = on(1.42, w); put([on(T[k], w), p, ...(h ? [h] : []), [edge, HEAD + .33], [q.m + e * .3, HEAD + .33], c]); } else put([on(T[k], w), p, ...(h ? [h] : [[edge, p[1]]]), ...(n[1] ? [n[1]] : [[edge, n[0][1]]]), n[0], on(T[k + 1], w), mid]); }
  } if (i !== door) bracket(F, f, q.m, .52, SPRING + w - .12, HEAD + .36, 0, .32, trim); });
  // courses between the openings
  const cut = [ends[0], ...arches.flatMap((q) => [q.m - w, q.m + w]), ends[1]]; for (const [z0, z1] of levels(SILL + .06, SPRING, .42)) for (let i = 0; i < cut.length; i += 2) if (cut[i + 1] - cut[i] > .15) F.block(f, cut[i] + (i ? .015 : 0), z0 + .026, cut[i + 1] - (i < cut.length - 2 ? .015 : 0), z1 - .026, 0, G1, block, { back: false });
  const low = door < 0 ? [[ends[0], ends[1]]] : [[ends[0], arches[door].m - w], [arches[door].m + w, ends[1]]]; for (const [x0, x1] of low) { F.block(f, x0, 20.62, x1, 20.8, 0, .16, trim, { back: false }).block(f, x0, 20.8, x1, SILL + .04, 0, .07, block, { back: false }).block(f, x0, 20.5, x1, 20.62, 0, .04, block, { back: false }); const c = [x0, ...all.flatMap((m, i) => i !== door && m > x0 && m < x1 && slots(i) ? [m - 1.15, m + 1.15] : []), x1]; for (let i = 0; i < c.length; i += 2) F.block(f, c[i], 19.93, c[i + 1], 20.5, 0, .04, block, { back: false }); F.fine(() => { for (const [z0, z1] of levels(FOOT + .1, 19.9, .55)) F.block(f, x0, z0 + .02, x1, z1 - .02, 0, .04, block, { back: false }); }); }
}

// The way in on Hastings Street: two columns under a beam and a round gable full of carving
function portal(F, s) {
  const f = H.f, m = H.pairs[DOOR], g = s.height(f(m, 0, 1.6).slice(0, 2)), z = Math.max(19.75, g + .3), w = 1.5, W = 2.65, e = -1.5, q = ogive(m, w, 19.75, SPRING, w, F.far ? 4 : 10), BEAM = 25.3, COR = 26.35, OUT = 1.5;
  mould(F, f, q, F.far ? [[0, 0], [0, e]] : [[0, .05], [0, -.2], [-.08, -.22], [-.08, e]], trim); F.quad(f(m - w, z, .1), f(m + w, z, .1), f(m + w, z, e), f(m - w, z, e), trim).rect(f, m - w, FOOT, m + w, z, .1, trim); fill(F, f, { ...q, sill: z }, e, F.far ? shop[0] : wood);
  for (const x of [-1, 1]) { const u = m + x * 2.12; F.block(f, u - .42, FOOT, u + .42, 21, 0, 1.42, trim, { back: false, under: false }); column(F, f, u, 1, 21, BEAM, .31, trim, { flutes: 0, capital: .5, order: scrolls }); F.block(f, u - .3, 21, u + .3, BEAM, 0, .16, trim, { back: false, under: false, top: false }); if (!F.far) F.block(f, u - .48, 20.84, u + .48, 21.005, 0, 1.48, trim, { back: false }).block(f, u - .36, BEAM - .4, u + .36, BEAM, 0, .24, trim, { back: false }); }
  const ring = [at(H, m - W, 0), at(H, m - W, OUT - .1), at(H, m + W, OUT - .1), at(H, m + W, 0)]; F.quad(f(m - W, BEAM, 0), f(m + W, BEAM, 0), f(m + W, BEAM, OUT - .1), f(m - W, BEAM, OUT - .1), hollow); F.cornice(ring, F.far ? [[0, BEAM], [0, 26], [.3, 26.2], [0, COR]] : [[0, BEAM], [0, 25.55], [.04, 25.57], [.04, 25.72], [0, 25.74], [0, 26], [.08, 26.04], [.24, 26.1], [.3, 26.22], [.3, 26.28], [0, COR]], trim, { closed: false });
  const n = F.far ? 6 : 16, rise = 1.95, V = W + .3, r = (V * V + rise * rise) / (2 * rise), t0 = Math.asin(V / r), p = (i, k) => { const t = -t0 + i / n * 2 * t0; return [m + Math.sin(t) * (r - k), Math.max(COR - .06, COR + rise - r + Math.cos(t) * (r - k))]; };
  for (let i = 0; i < n; i++) { F.quad(f(...p(i, 0), OUT + .2), f(...p(i + 1, 0), OUT + .2), f(...p(i + 1, 0), 0), f(...p(i, 0), 0), sooty); for (const [k0, k1, d] of F.far ? [[0, .3, OUT + .2]] : [[0, .12, OUT + .2], [.12, .3, OUT + .1]]) F.quad(f(...p(i, k1), d), f(...p(i + 1, k1), d), f(...p(i + 1, k0), d), f(...p(i, k0), d), trim); F.quad(f(...p(i, .3), .7), f(...p(i + 1, .3), .7), f(...p(i + 1, .3), OUT + .1), f(...p(i, .3), OUT + .1), hollow); if (!F.far) F.quad(f(...p(i, .12), OUT + .1), f(...p(i + 1, .12), OUT + .1), f(...p(i + 1, .12), OUT + .2), f(...p(i, .12), OUT + .2), trim); }
  sheet(F, f, Array.from({ length: n + 1 }, (_, i) => p(i, .29)), .72, hollow); F.quad(f(m - W, COR, OUT), f(m + W, COR, OUT), f(m + W, COR, .7), f(m - W, COR, .7), trim); if (F.far) return;
  cartouche(F, f, m, COR + .08, COR + 1.5, 1.7, .74, { trim, carved, hollow, out: .34 }); F.fine(() => { for (const x of [-1, 1]) { roll(F, f, m + x * 1.35, COR + .42, .33, .7, 1.2, carved, x, { turns: 1.5, n: 9 }); roll(F, f, m + x * 1.95, COR + .24, .2, .7, 1.1, carved, -x, { turns: 1, n: 8 }); for (let i = 0; i < 4; i++) { const u = m + x * (1.05 + i * .32), y = COR + .95 - i * .16; F.shape(f, [[u, y - .16], [u + x * .24, y - .05], [u + x * .1, y + .22], [u - x * .1, y + .12]], .7, .98 - i * .03, carved); } } });
  // steps, doors, lanterns
  const k = Math.max(1, Math.round((z - g) / .17)); for (let i = 0; i < k; i++) F.block(f, m - 1.66, FOOT, m + 1.66, z - i * (z - g) / k - .004, i ? .1 + (i - 1) * .34 + 1.3 : 0, .1 + i * .34 + 1.3, trim, { under: false, back: false });
  const h = z + 2.45, l = m - w + .1, t = m + w - .1; for (const [x0, x1] of [[l + .14, m - .1], [m + .1, t - .14]]) F.rect(f, x0, z + .3, x1, h - .14, e + .03, lamp); F.rect(f, l + .1, h + .25, t - .1, SPRING - .05, e + .03, lamp); F.block(f, l, h, t, h + .16, e, e + .14, wood, { back: false }).block(f, m - .05, z, m + .05, h, e, e + .07, wood, { back: false }); for (const x of [-.16, .11]) F.block(f, m + x, z + .8, m + x + .05, z + 1.55, e + .05, e + .11, brass, { back: false });
}

function upper(F, o, ends) {
  const { f, a, b, step, pairs, single, id } = o; pairs.forEach((m, i) => {
    const x0 = m - step / 2, x1 = m + step / 2, p = .42; windows(F, f, x0 + p, x1 - p, m, true, BACK, id + i * 11); ROWS.forEach((r, k) => dress(F, f, m - 1.315, m + 1.315, m, r, BACK, k, k === 1 && (i === 1 || i === pairs.length - 2)));
  });
  // piers between the bays, up to the band, and the small columns of the last storey
  const lines = [a, ...pairs.map((m) => m + step / 2)]; lines.forEach((x, i) => { const x0 = i ? x - .42 : x, x1 = i < lines.length - 1 ? x + .42 : x; for (const [z0, z1] of [[LEDGE, BAND], [FIFTH - .4, CORNICE]]) { F.rect(f, x0, z0, x1, z1, 0, stone); F.quad(f(x1, z0, 0), f(x1, z0, BACK), f(x1, z1, BACK), f(x1, z1, 0), stone).quad(f(x0, z0, BACK), f(x0, z0, 0), f(x0, z1, 0), f(x0, z1, BACK), stone); } });
  const small = (u) => { const d = .12; if (F.far) return F.block(f, u - .13, FIFTH + .2, u + .13, CORNICE, 0, .26, trim, { back: false, under: false }); lathe(F, at(o, u, d), [[.21, 39.42], [.2, 39.52], [.165, 39.6], [.14, 41.14], [.17, 41.18]], trim, { sides: 8 }); F.block(f, u - .19, 41.18, u + .19, 41.36, BACK, d + .19, trim, { back: false }); F.fine(() => { for (const e of [-1, 1]) roll(F, f, u + e * .15, 41.24, .08, d - .1, d + .2, trim, e, { turns: 0, n: 7 }); }); };
  for (const m of pairs) small(m); lines.forEach((x, i) => { for (const e of i === 0 ? [1] : i === lines.length - 1 ? [-1] : [-1, 1]) small(x + e * .22); });
  F.block(f, a, FIFTH - .02, b, FIFTH + .2, BACK, .3, trim, { ends: false, back: false }).block(f, a, 41.36, b, CORNICE, BACK, .3, trim, { ends: false, back: false });
  for (const m of single) { windows(F, f, m - 1.05, m + 1.05, m, false, PAV - .06, id + 90 + Math.round(m)); [...ROWS, LAST].forEach((r, k) => k < 3 ? dress(F, f, m - .65, m + .65, 0, r, PAV - .06, k, k === 1) : sill(F, f, m - .65, m + .65, r[0], PAV - .06)); }
}
// the banded ends of both fronts: strips on either side of the single windows
function ends(F) {
  const [gm, gx] = G.single, [hx, hm] = H.single, row = [...levels(LEDGE + .02, BAND, .43), ...levels(FIFTH + .02, CORNICE, .43)], d = PAV - .055;
  const pieces = [[at(G, 0, d), at(G, gm - 1.05, d)], [at(G, gm + 1.05, d), at(G, G.a, d)], [at(G, G.b, d), at(G, gx - 1.05, d)], line(F, gx + 1.05, hx - 1.05, d), [at(H, hx + 1.05, d), at(H, H.a, d)], [at(H, H.b, d), at(H, hm - 1.05, d)], [at(H, hm + 1.05, d), at(H, H.f.l, d)]];
  for (const l of pieces) { for (const [z0, z1] of [[LEDGE, BAND], [FIFTH - .4, CORNICE]]) strip(F, l, z0, z1, F.far ? stone : joint); if (!F.far) for (const [z0, z1] of row) course(F, l, z0, z1); }
  for (const [o, x, e] of [[G, G.a, -1], [G, G.b, 1], [H, H.a, -1], [H, H.b, 1]]) F.quad(...(e < 0 ? [o.f(x, LEDGE, PAV), o.f(x, LEDGE, BACK), o.f(x, CORNICE, BACK), o.f(x, CORNICE, PAV)] : [o.f(x, LEDGE, BACK), o.f(x, LEDGE, PAV), o.f(x, CORNICE, PAV), o.f(x, CORNICE, BACK)]), trim);
}

function draw(F, s) {
  const lh = G.f.l, lc = H.f.l; base1(F, s, G, [0, lh - R]); base1(F, s, H, [R, lc]); portal(F, s); upper(F, G); upper(F, H); ends(F);
  // the round corner of the base
  strip(F, turn(F), FOOT, LEDGE - .6, F.far ? stone : joint); if (!F.far) { for (const [z0, z1] of [...levels(FOOT + .1, 19.9, .55), ...levels(SILL + .06, SPRING, .42), ...levels(SPRING, HEAD + .33, .48)]) course(F, turn(F), z0, z1); F.cornice(turn(F), [[0, 20.62], [.16, 20.62], [.16, 20.8], [.07, 20.8], [.07, SILL + .04], [0, SILL + .04]], trim, { closed: false }); }
  // ledges all the way round, the cornice with its blocks
  const l = line(F, 0, lc), run = (p, q, st = trim) => F.cornice(l, F.far ? q : p, st, { closed: false }); run([[0, 26.75], [.08, 26.8], [.08, 26.95], [.16, 27], [.16, 27.12], [.34, 27.16], [.42, 27.24], [.42, 27.34], [0, LEDGE]], [[0, 26.75], [.4, 27.2], [0, LEDGE]], sooty); run([[0, BAND - .02], [.14, BAND], [.14, 39], [.26, 39.06], [.26, FIFTH], [BACK, FIFTH + .02]], [[0, BAND - .02], [.24, 39.02], [BACK, FIFTH]]);
  run([[BACK, CORNICE - .01], [.3, CORNICE], [.3, 41.62], [.38, 41.68], [.38, 42.02], [.46, 42.06], [.94, 42.08], [.96, 42.24], [1.1, 42.38], [1.12, 42.5], [-.12, TOP]], [[BACK, CORNICE], [.36, CORNICE], [.36, 42], [1.12, 42.4], [-.12, TOP]]);
  for (const [o, a, b] of [[G, 0, lh - R], [H, R, lc]]) { brackets(F, o.f, a, b, 41.76, 42.06, .38, .86, trim, { every: .58, w: .24 }); brackets(F, o.f, a, b, 26.98, 27.13, .16, .27, trim, { every: .3, w: .15 }); }
  F.fine(() => { const c = [U0 + R, V1 - R]; for (let i = 0; i < 3; i++) { const t = (i + .5) / 3 * Math.PI / 2, q = (r, w) => pt(c[0] - Math.sin(t) * r - Math.cos(t) * w, c[1] + Math.cos(t) * r - Math.sin(t) * w); F.prism([q(R + .38, -.12), q(R + .86, -.12), q(R + .86, .12), q(R + .38, .12)], 41.76, 42.06, trim, trim, true); } });
  // parapet: low between the ends, with a raised block over every pier, higher over the corner
  const rail = (o, a, b, z, d = -.1) => F.block(o.f, a, ROOF - .02, b, z, d - .4, d, stone, { back: true, under: false }).block(o.f, a - .04, z, b + .04, z + .1, d - .46, d + .07, trim, { back: true, under: !F.far });
  for (const o of [G, H]) { rail(o, o.a, o.b, 43.4); [o.a, ...o.pairs.map((m) => m + o.step / 2)].forEach((x, i, q) => { if (i && i < q.length - 1) rail(o, x - .55, x + .55, 43.78, -.04); }); }
  rail(G, .3, G.a, 43.9, -.05); rail(H, H.b, lc - .1, 43.9, -.05); for (const [a, b, z] of [[G.b, H.a, 44], [G.b + .7, H.a - .7, 44.4]]) { const p = line(F, a, b, -.05), q = line(F, a, b, -.5); strip(F, p, TOP - .1, z, stone); strip(F, [...q].reverse(), ROOF - .02, z, stone); for (let i = 0; i < p.length - 1; i++) F.quad([...p[i], z], [...p[i + 1], z], [...q[i + 1], z], [...q[i], z], trim); for (const [i, e] of [[0, 1], [p.length - 1, 0]]) F.quad(...(e ? [[...q[i], TOP], [...p[i], TOP], [...p[i], z], [...q[i], z]] : [[...p[i], TOP], [...q[i], TOP], [...q[i], z], [...p[i], z]]), stone); F.cornice(p, [[0, z - .14], [.08, z - .1], [.08, z], [0, z + .01]], trim, { closed: false }); }
  // roof, the walls at the back and towards the old post office, what stands on the roof
  F.flat([...line(F, 0, lc, -.3), pt(U1, V0)].map((p) => [...p, ROOF]), tar); { const f = side([U1, V0], [U1, V1]), n = 6, c = Array.from({ length: n }, (_, i) => 2.6 + i * 4.6); F.grid(f, 0, f.l, FOOT, 42.8, c, [[24, 26], ...ROWS, LAST], { wall: plain, panes, lit: .16, w: 1.5, deep: .25, id: 70 }).block(f, 0, 42.8, f.l, 42.9, -.4, .05, trim, { back: true }); F.rect(side([U1 - .4, V1], [U1 - .4, V0]), 0, ROOF, f.l, 42.8, 0, plain); const g = side([U0, V0], [U1, V0]); F.rect(g, 0, 36, g.l, 43.4, 0, plain).rect(g, 0, FOOT, 1.6, 36, 0, plain).rect(side([U1, V0 + .4], [U0, V0 + .4]), 0, ROOF, g.l, 43.4, 0, plain).block(g, 0, 43.4, g.l, 43.5, -.4, 0, trim, { back: true }); }
  F.prism(rect(-29.5, 22, -11.7, 32.3), ROOF, 46.8, plain, tar); { const g = (u, v, z) => [...pt(u, v), z], [a, b] = [12, 21.5]; F.quad(g(-25.5, b, ROOF), g(-25.5, a, ROOF), g(-21, a, 44.7), g(-21, b, 44.7), panes[1]).quad(g(-16, a, ROOF), g(-16, b, ROOF), g(-21, b, 44.7), g(-21, a, 44.7), panes[1]).tri(g(-25.5, a, ROOF), g(-16, a, ROOF), g(-21, a, 44.7), plain).tri(g(-16, b, ROOF), g(-25.5, b, ROOF), g(-21, b, 44.7), plain); }
}

export function base(s) {
  s.solid([[U1, V0], [U1, V1], [U0 + R, V1], [U0 + R * .3, V1 - R * .3], [U0, V1 - R], [U0, V0]].map((q) => pt(...q)), ROOF); const m = V1 - H.pairs[DOOR]; for (const x of [-2.12, 2.12]) s.solid(rect(U0 - 1.45, m + x - .45, U0, m + x + .45), 26);
  s.lamp(...H.f(H.pairs[DOOR], 0, 2).slice(0, 2), 24, 5, { reach: 8, power: .55, glow: false });
}
export const part = {
  at: [...pt(-20.6, 25.3), 33], r: 24,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
