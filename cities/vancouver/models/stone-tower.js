// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The bank tower at 675 West Hastings Street, on the corner of Granville: sixteen floors of grey-buff andesite from Haddington Island,
// 1929 to 1931, architect S. G. Davenport. It steps back twice towards Granville Street, with rows of small arches along every roof edge, tall round
// windows for the banking hall and a deep round-arched entrance. Only the western half was ever built, so its east side is a plain wall with a light well.
// Measured in the 2016 federal laser scan: outline and height of all steps, roofs, parapets and the light well. Outline: OpenStreetMap.
// Compared with photos on Wikimedia Commons (2007 and 2015, listed in docs/OLD-BUILDINGS.md) and set against the scan: the rows and columns of
// windows, the small arches, the lane side. The City's report of 2020 names the round-arched windows of the base, the great entrance and its lights.
// Estimated: the number of arches in the base, the look of the lanterns, the side door, the east side, the ground floor in the lane, the hall behind the glass, how deep things are carved, and the lights at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { flat, HOOD, mould, ogive, orders, plan, wall } from '../../../src/world/gothic.js';
import { lathe, panel, roll, sheet } from '../../../src/world/classical.js';
import { later } from '../../../src/world/later.js';

// u along Granville Street towards the harbour, v towards Granville Street. Depths `d` count from the face of the wall, negative is inwards
const AT = [558, 84], { pt, wall: side, rect } = plan(...AT), U0 = -18.8, U1 = 17.9, V0 = -11.9, V1 = 12.1, FOOT = 15.2;
const TU = -16.5, TV = 6, SV = 9.6, SA = 13.5, SB = -14, PU = -8.3, PV = -4.7, QU = 12, WELL = [-4.5, 7.5, -6.2], MID = [4.4, -4.2, -17.2];      // front and side of the tower, the shoulder beside it, both upper boxes, the light well, the lower middle of the front
const stone = { c: '#c5c1b6', r: .9, finish: FINISH.ashlar }, trim = { c: '#cdc9be', r: .88 }, carved = { c: '#b3ada0', r: .92 }, shade = { c: '#6f6a60', r: 1 }, party = { c: '#b5b0a4', r: .95, finish: FINISH.ashlar }, tar = { c: '#6d6b66', r: 1 };
const frame = { c: '#3a3d3c', r: .6, m: .2 }, bronze = { c: '#4a3a26', r: .45, m: .5 }, brass = { c: '#a88a4c', r: .35, m: .7 }, lens = { c: '#ffe9c0', r: .3, glow: .75 }, hall = [{ c: '#4c463b', r: .1, glow: .17 }, { c: '#423f38', r: .1, glow: .145 }], door = { c: '#4b4030', r: .11, glow: .2 }, fan = { c: '#9fb3b3', r: .16 };
const panes = ['#2d3438', '#384145', '#242a2e', '#4a5254', '#8d8f88'].map((c, i) => ({ c, r: i === 4 ? .5 : .12, m: i === 4 ? 0 : .15 })), lit = { c: '#7a6c52', r: .1, glow: .21 };
const pane = (F, ...k) => F.far ? panes[Math.floor(rnd(...k) * 3)] : rnd(...k, 5) < .13 ? lit : panes[Math.floor(rnd(...k) * panes.length)];

const PLINTH = 20.3, BAND = 31.62, LEDGE = 32.5, H = 1.8, W = .98, LOW = Array.from({ length: 7 }, (_, k) => 33 + k * 3.38), HIGH = [57, 60.5, 63.95, 67.4, 70.85, 74.25, 77.6], BASE = 57.2, STEP = 72, TOP = 83.3;
const BELT = [[0, 29.02], [.1, 29.06], [.14, 29.2], [.14, 29.28], [0, 29.36]], CORNICE = [[0, 31.7], [.2, 31.72], [.2, 31.9], [.3, 31.96], [.44, 32.14], [.44, 32.3], [0, LEDGE]], SKIRT = [[.1, 20.06], [.18, 20.1], [.18, 20.22], [0, PLINTH]];
const bar = (F, f, x0, z0, x1, z1, d, out, st, o) => F.block(f, x0, z0, x1, z1, d, d + out, st, { back: false, ...o });
const reveal = (F, f, a, b, z0, z1, d0, d1, st) => F.quad(f(a, z0, d1), f(a, z0, d0), f(a, z1, d0), f(a, z1, d1), st).quad(f(b, z0, d0), f(b, z0, d1), f(b, z1, d1), f(b, z1, d0), st).quad(f(a, z1, d0), f(b, z1, d0), f(b, z1, d1), f(a, z1, d1), st).quad(f(a, z0, d1), f(b, z0, d1), f(b, z0, d0), f(a, z0, d0), st);
const sash = (F, f, a, b, lo, hi, d) => { F.rect(f, a, (lo + hi) / 2 - .04, b, (lo + hi) / 2 + .04, d + .06, frame); F.fine(() => { for (const t of [1 / 3, 2 / 3]) { const x = a + (b - a) * t; F.rect(f, x - .018, lo, x + .018, hi, d + .055, frame); } for (const [x, y] of [[a, a + .05], [b - .05, b]]) F.rect(f, x, lo, y, hi, d + .055, frame); }); };

// A wall with columns of sash windows from z0 to z1. `pairs` stand in strips set back between slim piers that end in round arches, `plain` ones are single openings.
function tall(F, f, a, b, z0, z1, { pairs = [], plain = [], sills, id, st = stone, arched = true, w = 1.12 }) {
  const cols = [...pairs.flatMap((m) => m.length ? m : [m - .95, m + .95]).map((m) => ({ m, w: W, strip: true })), ...plain.map((m) => ({ m, w }))].sort((p, q) => p.m - q.m); if (F.far) { F.rect(f, a, z0, b, z1, 0, st); cols.forEach((c, i) => sills.forEach((lo, k) => F.rect(f, c.m - c.w / 2, lo, c.m + c.w / 2, lo + H, .06, pane(F, id, i, k)))); return; }
  let u = a; cols.forEach((c, i) => {
    const x0 = c.m - c.w / 2, x1 = c.m + c.w / 2, e = c.strip ? -.27 : 0, p = e - .24, end = sills.at(-1) + H, round = c.strip && arched, zs = round ? end - c.w / 2 : end; F.rect(f, u, z0, x0, z1, 0, st); u = x1;
    F.quad(f(x0, z0, 0), f(x0, z0, p), f(x0, zs, p), f(x0, zs, 0), st).quad(f(x1, z0, p), f(x1, z0, 0), f(x1, zs, 0), f(x1, zs, p), st); if (c.strip) F.quad(f(x0, z0, 0), f(x1, z0, 0), f(x1, z0, e), f(x0, z0, e), st); let z = z0;
    sills.forEach((lo, k) => {
      const last = k === sills.length - 1, hi = last ? zs : lo + H, look = pane(F, id, i, k); F.rect(f, x0, z, x1, lo, e, c.strip ? carved : st).quad(f(x0, lo, e), f(x1, lo, e), f(x1, lo, p), f(x0, lo, p), trim).rect(f, x0, lo, x1, hi, p, look); if (!(last && round)) F.quad(f(x0, hi, p), f(x1, hi, p), f(x1, hi, last ? 0 : e), f(x0, hi, last ? 0 : e), st); sash(F, f, x0, x1, lo, hi, p); z = hi;
      if (last && round) { F.arch(f, x0, zs, x1, z1, [x0, zs, x1, zs], -p, { wall: st, pane: look, n: 6 }); F.fine(() => mould(F, f, ogive(c.m, c.w / 2, zs, zs, c.w / 2, 4), HOOD(.02, .14, .09), trim, { foot: null })); }
      F.fine(() => { bar(F, f, x0 - (c.strip ? 0 : .08), lo - .1, x1 + (c.strip ? 0 : .08), lo, e, .1, trim); if (c.strip && lo - .1 - (k ? sills[k - 1] + H : z0) > .6) { const y = k ? sills[k - 1] + H : z0; panel(F, f, x0 + .1, Math.max(y + .22, lo - 1.36), x1 - .1, lo - .24, e, trim, { w: .06, out: .04 }); } });
    });
    if (!round) F.rect(f, x0, zs, x1, z1, 0, st);
  });
  F.rect(f, u, z0, b, z1, 0, st);
}
// The rows of small arches under a roof edge. groups: [middle, how many, step]; the wall between them stands a little higher, like the end of a pier
function arcade(F, f, a, b, z0, z1, groups, { w = .3, lo = z0 + .25, hi = z1 - .5, st = stone } = {}) {
  if (F.far) return F.rect(f, a, z0, b, z1, 0, st); const all = groups.flatMap(([m, n, step]) => Array.from({ length: n }, (_, i) => m + (i - (n - 1) / 2) * step)).sort((p, q) => p - q); let u = a;
  all.forEach((m, i) => { const to = i < all.length - 1 ? (m + all[i + 1]) / 2 : b; F.arch(f, u, z0, to, z1, [m - w / 2, lo, m + w / 2, hi - w / 2], .2, { wall: st, side: st, pane: shade, n: 4 }); u = to; });
  const at = groups.map(([m, n, step]) => [m - n * step / 2 - .1, m + n * step / 2 + .1]).sort((p, q) => p[0] - q[0]); let x = a; for (const [p, q] of [...at, [b, b]]) { if (p - x > .3) F.block(f, x, z1, p, z1 + .28, -.35, .03, st, { back: true }); x = q; }
  F.fine(() => { for (const [p, q] of at) { bar(F, f, p, lo - .16, q, lo - .04, 0, .1, trim); const k = Math.round((q - p) / .3); for (let i = 0; i < k; i++) { const y = p + (i + .5) * (q - p) / k; bar(F, f, y - .06, z1 - .22, y + .06, z1 - .06, 0, .08, trim); } } });
}
// the inner side and the top of a roof edge
const rim = (F, p, q, roof, z) => { const f = side(p, q), g = side(q, p); F.rect(g, 0, roof - .1, g.l, z, .35, party).quad(f(0, z, 0), f(f.l, z, 0), f(f.l, z, -.35), f(0, z, -.35), trim); };
// a dark iron lantern on an arm, with a crown
function lantern(F, s, f, u, z) { if (F.far) return; const c = f(u, 0, .5); bar(F, f, u - .09, z - .1, u + .09, z + .5, 0, .08, bronze); bar(F, f, u - .04, z + .1, u + .04, z + .2, .08, .3, bronze); lathe(F, c, [[.04, z - .45], [.16, z - .3], [.2, z - .24]], bronze, { sides: 6 }); lathe(F, c, [[.2, z - .24], [.24, z + .34]], lens, { sides: 6 }); lathe(F, c, [[.24, z + .34], [.27, z + .4], [.14, z + .56], [.03, z + .72]], bronze, { sides: 6 }); F.fine(() => { for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; F.s.rod([c[0] + Math.cos(t) * .21, c[1] + Math.sin(t) * .21, z - .26], [c[0] + Math.cos(t) * .25, c[1] + Math.sin(t) * .25, z + .4], .018, bronze, 4, true); } }); if (F.part !== 'fine') s.sparks([[c[0], c[1], z + .05]], { c: '#ffdca8', size: .8, power: .6 }); }
// one window of the lower storeys, its opening already cut into the wall
function opening(F, f, o, i, { deep = .34, grille = false } = {}) { const a = o.m - o.w, b = o.m + o.w; F.rect(f, a, o.sill, b, o.spring, -deep, pane(F, 900, i, Math.round(o.sill))); if (F.far) return; reveal(F, f, a, b, o.sill, o.spring, -deep, 0, stone); sash(F, f, a, b, o.sill, o.spring, -deep); bar(F, f, a - .08, o.sill - .12, b + .08, o.sill, 0, .1, trim); if (grille) F.fine(() => { for (let k = 0; k < 5; k++) { const x = a + (k + .5) * (b - a) / 5; bar(F, f, x - .015, o.sill, x + .015, o.spring, -.1, .03, frame); } for (const z of [o.sill + .3, o.spring - .3]) bar(F, f, a, z, b, z + .03, -.08, .03, frame); }); }
// the small round arches on brackets under the upper band
function corbels(F, f) { F.fine(() => { const n = Math.round(f.l / .88), w = f.l / n; for (let i = 0; i < n; i++) { const a = i * w, m = a + w / 2, r = w * .34; F.arch(f, a, 31.36, a + w, 31.7, [m - r, 31.36, m + r, 31.38], .16, { wall: trim, d: .16, n: 4 }); bar(F, f, a - (i ? .14 : 0), 31.12, a + .14, 31.36, 0, .13, trim); } }); }

const GRAN = side([U1, V1], [U0, V1]), HAST = side([U0, V1], [U0, V0]), LANE = side([U1, V0], [U1, V1]), pairs = Array.from({ length: 6 }, (_, k) => 7.2 + k * 4.6), ENTRY = 12.05, DOOR = 20.4;

// Granville Street up to the band: six tall round windows of the banking hall, small ones below and above
function granville(F, s) {
  const f = GRAN, arches = pairs.map((m) => ogive(m, 1.35, 21.05, 25.7, 1.35, 5)), small = [2.3, 34.4].flatMap((m) => [flat(m, .56, 21.1, 22.95), flat(m, .56, 25.6, 27.4), flat(m, .56, 29.5, 31.05)]), attic = pairs.flatMap((m) => [m - .95, m + .95]).map((m) => flat(m, .49, 29.5, 31.05));
  wall(F, f, 0, f.l, PLINTH, BAND + .1, [...arches.map((o) => [o, .24]), ...small.map((o) => [o, 0]), ...attic.map((o) => [o, 0])], stone); [...small, ...attic].forEach((o, i) => opening(F, f, o, i));
  arches.forEach((o, i) => {
    const d = -.62, look = hall[i % 2]; F.rect(f, o.m - 1.35, o.sill, o.m + 1.35, o.spring, d, look); for (let k = 0, n = F.far ? 4 : 10; k < n; k++) { const p = (j) => f(o.m - Math.cos(j / n * Math.PI) * 1.35, o.spring + Math.sin(j / n * Math.PI) * 1.35, d); F.tri(f(o.m, o.spring, d), p(k + 1), p(k), look); }
    if (F.far) return mould(F, f, o, [[.24, 0], [0, d]], stone); mould(F, f, o, [[.24, 0], [.24, -.16], [.1, -.22], [.1, -.4], [0, -.46], [0, d]], stone); mould(F, f, o, [[.62, 0], [.62, .06], [.5, .09], [.34, .09], [.24, .02], [.24, 0]], trim, { foot: null }); F.quad(f(o.m - 1.59, o.sill, 0), f(o.m + 1.59, o.sill, 0), f(o.m + 1.59, o.sill, d), f(o.m - 1.59, o.sill, d), trim); bar(F, f, o.m - 1.75, o.sill - .2, o.m + 1.75, o.sill, 0, .14, trim);
    for (const x of [-.45, .45]) bar(F, f, o.m + x - .05, o.sill, o.m + x + .05, o.spring + 1.18, d, .14, frame); for (const z of [23.4, 25.7]) bar(F, f, o.m - 1.35, z - .05, o.m + 1.35, z + .05, d, .12, frame); F.fine(() => { for (const x of [-.9, 0, .9]) bar(F, f, o.m + x - .025, o.sill, o.m + x + .025, o.spring + (x ? .95 : 1.3), d, .07, frame); for (const z of [21.8, 22.6, 24.2, 24.95, 26.35]) bar(F, f, o.m - (z > 26 ? 1.15 : 1.3), z - .02, o.m + (z > 26 ? 1.15 : 1.3), z + .02, d, .06, frame); });
  });
  // the plinth with the cellar's windows, and a small door down the hill
  const low = (u) => { const [x, y] = f(u, 0, .6); return s.height([x, y]); }, zd = low(5.9), way = flat(5.6, .95, zd + .02, zd + 2.35), cellar = pairs.slice(1).flatMap((m) => [m - .75, m + .75]).filter((m) => 18.85 - low(m) > .9).map((m) => flat(m, .56, Math.max(17.5, low(m) + .35), 18.85));
  wall(F, f, -.1, f.l, FOOT, 20.1, [...cellar, way].map((o) => [o, 0]), stone, .1); cellar.forEach((o, i) => { F.rect(f, o.m - o.w, o.sill, o.m + o.w, o.spring, -.2, pane(F, 77, i)); if (!F.far) { reveal(F, f, o.m - o.w, o.m + o.w, o.sill, o.spring, -.2, .1, stone); F.fine(() => { for (let k = 1; k < 6; k++) { const x = o.m - o.w + k * o.w / 3; bar(F, f, x - .015, o.sill, x + .015, o.spring, 0, .03, frame); } }); } });
  F.rect(f, way.m - way.w, way.sill, way.m + way.w, way.spring, -.4, door); if (F.far) return; reveal(F, f, way.m - way.w, way.m + way.w, way.sill, way.spring, -.4, .1, stone); bar(F, f, way.m - .03, way.sill, way.m + .03, way.spring, -.4, .06, brass); bar(F, f, way.m - way.w, way.spring - .5, way.m + way.w, way.spring - .43, -.4, .06, brass); F.block(f, way.m - 1.5, way.spring + .1, way.m + 1.5, way.spring + .34, .1, 1.3, bronze, { back: false });
}
// West Hastings Street: the great arch with its carved ring, the way up to the offices beside it under a fan of glass
function hastings(F, s) {
  const f = HAST, land = (u) => { const [x, y] = f(u, 0, .6); return s.height([x, y]); }, floor = land(ENTRY) + .62, o = ogive(ENTRY, 2.15, FOOT, 24.4, 2.15, 8), zd = land(DOOR) + .1, small = flat(DOOR, .85, FOOT, zd + 2.55);
  const first = [2.7, 4.65, 19.35, 21.3].map((m) => flat(m, .56, 25.3, 27.1)), ground = [2.7, 4.65].map((m) => flat(m, .56, 21, 23.05)), attic = [2.7, 4.65, ...[-2.87, -.97, .97, 2.87].map((x) => ENTRY + x), 19.35, 21.3].map((m) => flat(m, .5, 29.5, 31.05));
  wall(F, f, 0, f.l, FOOT, BAND + .1, [[o, .66], [small, 0], ...[...first, ...ground, ...attic].map((q) => [q, 0])], stone); [...first, ...attic].forEach((q, i) => opening(F, f, q, i + 40)); ground.forEach((q, i) => opening(F, f, q, i + 60, { grille: true }));
  for (const [a, b] of [[0, ENTRY - 3.62], [ENTRY + 3.62, DOOR - 1.35], [DOOR + 1.35, f.l]]) F.block(f, a - (a ? 0 : .1), FOOT, b, 20.1, 0, .1, stone, { back: false, top: false, under: false });
  // ring and steps of the arch
  const back = -2.3, ring = [[1.42, 0], [1.42, .1], [1.32, .17], [1.26, .12], [.78, .12], [.72, .17], [.66, .1], [.66, 0]]; if (F.far) mould(F, f, o, [[.66, 0], [0, -.9], [0, back]], stone); else { mould(F, f, o, ring, trim, { foot: FOOT }); mould(F, f, o, [...orders(.66, 1.15, 3), [0, back]], stone); }
  const w = o.w; F.rect(f, ENTRY - w, FOOT, ENTRY + w, o.spring, back, door); for (let k = 0, n = 10; k < n; k++) { const p = (j) => f(ENTRY - Math.cos(j / n * Math.PI) * w, o.spring + Math.sin(j / n * Math.PI) * w, back); F.tri(f(ENTRY, o.spring, back), p(k + 1), p(k), hall[1]); }
  F.quad(f(ENTRY - 2.81, floor, -.02), f(ENTRY + 2.81, floor, -.02), f(ENTRY + 2.81, floor, back), f(ENTRY - 2.81, floor, back), trim).rect(f, ENTRY - 2.81, FOOT, ENTRY + 2.81, floor, -.02, trim); for (let k = 1; k < 4; k++) F.block(f, ENTRY - 2.7, FOOT, ENTRY + 2.7, floor - k * .155, -.02 + (k - 1) * .32, -.02 + k * .32, trim, { under: false, back: false });
  if (!F.far) {
    for (const e of [-1, 1]) { const p = ENTRY + e * 2.72, q = ENTRY + e * 3.68, [a, b] = [Math.min(p, q), Math.max(p, q)]; for (const [z0, z1, t, out] of [[23.62, 23.72, 0, .2], [24.24, 24.4, .06, .28], [PLINTH - .2, PLINTH, .04, .2]]) bar(F, f, a - t, z0, b + t, z1, 0, out, trim); F.fine(() => { for (let k = 0; k < 4; k++) { const x = a + .12 + k * (b - a - .24) / 3; F.shape(f, [[x - .07, 23.72], [x + .07, 23.72], [x + .13, 24.24], [x - .13, 24.24]], .12, .24, carved); roll(F, f, x, 24.13, .1, .24, .29, carved, 1, { turns: 1, n: 6, back: false }); } }); }
    F.fine(() => { for (let k = 0; k <= 22; k++) { const t = k / 22 * Math.PI; roll(F, f, ENTRY - Math.cos(t) * 3.17, 24.5 + Math.sin(t) * 3.12, .19, .12, .18, carved, k % 2 ? 1 : -1, { turns: 1, n: 7, back: false }); } });
    // doors at the back of the porch, a tall window over them
    const z = floor, h = z + 2.5; bar(F, f, ENTRY - w, h, ENTRY + w, h + .42, back, .24, bronze); for (const x of [-1.42, -.02, 1.38]) bar(F, f, ENTRY + x - .05, z, ENTRY + x + .09, h, back, .14, bronze); for (const x of [-1.05, 0, 1.05]) bar(F, f, ENTRY + x - .04, h + .42, ENTRY + x + .04, o.spring + (x ? 1.8 : 2.1), back, .12, bronze); for (const y of [z + 4, o.spring]) bar(F, f, ENTRY - w, y - .04, ENTRY + w, y + .04, back, .12, bronze);
    F.fine(() => { for (const x of [-.72, .68]) for (const e of [-.09, .05]) bar(F, f, ENTRY + x + e, z + .8, ENTRY + x + e + .04, z + 1.6, back + .06, .06, brass); for (const x of [-1.75, -.72, .68, 1.72]) bar(F, f, ENTRY + x - .015, z, ENTRY + x + .015, h, back, .05, bronze); }); if (F.part !== 'fine') s.sparks([f(ENTRY, 23.6, -1.4)], { c: '#ffdca8', size: 1, power: .6 });
    // the way to the offices
    reveal(F, f, DOOR - .85, DOOR + .85, FOOT, small.spring, -.5, 0, stone); for (const e of [-1, 1]) bar(F, f, DOOR + e * 1.1 - .24, FOOT, DOOR + e * 1.1 + .24, small.spring + .3, 0, .16, trim); bar(F, f, DOOR - 1.34, small.spring + .3, DOOR + 1.34, small.spring + .75, 0, .12, carved); bar(F, f, DOOR - 1.5, small.spring + .75, DOOR + 1.5, small.spring + .95, 0, .34, trim); bar(F, f, DOOR - .03, FOOT, DOOR + .03, small.spring, -.5, .08, brass); bar(F, f, DOOR - .85, small.spring - .5, DOOR + .85, small.spring - .42, -.5, .08, brass);
    const n = 10, r = 1.75, zc = small.spring + .55, ze = small.spring - .05, e = (i, k = 1, z = ze) => { const t = i / n * Math.PI; return f(DOOR - Math.cos(t) * r * k, z, .02 + Math.sin(t) * r * k); }, tip = f(DOOR, zc, .02), under = f(DOOR, zc - .06, .02); for (let i = 0; i < n; i++) { F.tri(tip, e(i), e(i + 1), fan).tri(under, e(i + 1, 1, ze - .06), e(i, 1, ze - .06), fan).quad(e(i, 1.02, ze - .2), e(i + 1, 1.02, ze - .2), e(i + 1, 1.02), e(i, 1.02), bronze).quad(e(i + 1, .98, ze - .2), e(i, .98, ze - .2), e(i, .98, ze - .06), e(i + 1, .98, ze - .06), bronze).quad(e(i + 1, 1.02, ze - .2), e(i, 1.02, ze - .2), e(i, .98, ze - .2), e(i + 1, .98, ze - .2), bronze); } F.fine(() => { for (let i = 0; i <= n; i++) F.s.rod(tip, e(i), .025, bronze, 4, true); });
    for (const u of [1.2, 7.8, 16.6]) lantern(F, s, f, u, 22.8);
  }
  F.rect(f, DOOR - .85, FOOT, DOOR + .85, small.spring, -.5, door);
}

function draw(F, s) {
  const cut = (p) => F.far ? [p[0], p[Math.floor(p.length / 2)], p.at(-1)] : p, round = [[U1, V0], [U1, V1], [U0, V1], [U0, V0]].map((q) => pt(...q)), G = (u) => U1 - u, Q = (v) => V1 - v;
  granville(F, s); hastings(F, s); for (const p of [BELT, CORNICE]) F.cornice(round, cut(p), trim, { closed: false }); if (!F.far) for (const l of [[[U1, V0], [U1, V1], [U0, V1], [U0, Q(ENTRY - 3.62)]], [[U0, Q(ENTRY + 3.62)], [U0, Q(DOOR - 1.35)]], [[U0, Q(DOOR + 1.35)], [U0, V0]]]) F.cornice(l.map((q) => pt(...q)), SKIRT, trim, { closed: false }); corbels(F, GRAN); corbels(F, HAST);
  // the lane: a plain copy of the lower storeys
  { const f = LANE, l = [2.4, 4.7, 9, 10.9, 12.8, 14.7, 19.25, 21.15], H1 = [21.1, 25.6, 29.5].flatMap((z, k) => l.map((m) => flat(m, .5, z, z + (k === 2 ? 1.55 : 1.8)))); wall(F, f, 0, f.l, PLINTH, BAND + .1, H1.map((o) => [o, 0]), stone); H1.forEach((o, i) => opening(F, f, o, i + 100)); F.rect(f, 0, FOOT, f.l + .1, 20.1, .1, stone); if (!F.far) { const z = s.height(f(12, 0, 1).slice(0, 2)); F.block(f, 10.4, FOOT, 13.6, z + 2.9, .1, .16, frame, { back: false }).block(f, 16.6, FOOT, 17.7, z + 2.15, .1, .16, frame, { back: false }); } }
  // the block up to the first roof edge
  const four = (m, w = 1.93) => [m - 1.5 * w, m - .5 * w, m + .5 * w, m + 1.5 * w], trio = (list) => list.map((m) => [m, 4, .5]);
  tall(F, GRAN, 0, GRAN.l, LEDGE, 55.55, { pairs, plain: [2.3, 34.4], sills: LOW, id: 1 }); arcade(F, GRAN, 0, GRAN.l, 55.55, BASE, trio([2.3, ...pairs, 34.4].map((m) => m)));
  for (const [a, b, m, id] of [[0, Q(MID[0]), 3.68, 2], [Q(MID[1]), HAST.l, 20.33, 3]]) { tall(F, HAST, a, b, LEDGE, 55.55, { pairs: [m], sills: LOW, id }); arcade(F, HAST, a, b, 55.55, BASE, [[m - .95, 3, .48], [m + .95, 3, .48]]); }
  tall(F, HAST, Q(MID[0]), Q(MID[1]), LEDGE, 52.05, { pairs: [four(ENTRY)], sills: LOW.slice(0, 6), id: 4, arched: false }); arcade(F, HAST, Q(MID[0]), Q(MID[1]), 52.05, 53.8, four(ENTRY).map((m) => [m, 3, .46]));
  { const f = side([MID[2], MID[0]], [MID[2], MID[1]]); arcade(F, f, 0, f.l, 51.9, BASE, four(f.l / 2).map((m) => [m, 3, .46]), { lo: 55.3 }); for (const [p, q] of [[[U0, MID[0]], [MID[2], MID[0]]], [[MID[2], MID[1]], [U0, MID[1]]]]) { const g = side(p, q); F.rect(g, 0, 51.9, g.l, BASE, 0, stone); } }
  { const f = LANE, c = TV - V0; tall(F, f, c, f.l, LEDGE, 55.55, { pairs: [20.2], sills: LOW, id: 5 }); arcade(F, f, c, f.l, 55.55, BASE, [[19.25, 3, .48], [21.15, 3, .48]]); }
  // the tower, its shoulder towards Granville Street and the taller boxes of stairs and lifts
  const T = TOP - 2.8; { const f = side([TU, TV], [TU, V0]), b = TV - PV, m = 6; tall(F, f, 0, b, 55.9, T, { pairs: [four(m, 2)], sills: HIGH, id: 6 }); arcade(F, f, 0, b, T, TOP, four(m, 2).map((x) => [x, 2, .52]), { w: .36, hi: 82.35 }); tall(F, f, b, f.l, 55.9, 83.4, { plain: [14.35], sills: HIGH, id: 7 }); tall(F, f, b, f.l, 83.4, 86.9, { pairs: [14.35], sills: [84.1], id: 8 }); arcade(F, f, b, f.l, 86.9, 92, [[14.35, 4, .85]], { w: .46, lo: 87.4, hi: 90.2 }); }
  { const f = side([U1, TV], [TU, TV]); tall(F, f, 0, f.l, 55.9, T, { pairs: pairs.slice(1, 5), plain: [2.5, 6.8, 29.9], sills: HIGH, id: 9 }); arcade(F, f, 0, f.l, T, TOP, [[6.8, 2, .52], ...pairs.slice(1, 5).flatMap((m) => [[m - .95, 2, .52], [m + .95, 2, .52]]), [29.9, 2, .52]], { w: .36, hi: 82.35 }); }
  { const f = side([SA, SV], [SB, SV]), k = U1 - SA; tall(F, f, 0, f.l, 55.9, 69.95, { pairs: pairs.slice(1, 5).map((m) => m - k), plain: [6.8 - k, 29.9 - k], sills: HIGH.slice(0, 4), id: 10, arched: false }); arcade(F, f, 0, f.l, 69.95, STEP, [6.8, ...pairs.slice(1, 5), 29.9].map((m) => [m - k, 4, .5])); for (const [p, q, id] of [[[SB, SV], [SB, TV], 11], [[SA, TV], [SA, SV], 12]]) { const g = side(p, q); tall(F, g, 0, g.l, 55.9, STEP, { plain: [g.l / 2], sills: HIGH.slice(0, 4), id }); } }
  { const f = LANE, a = PV - V0, b = TV - V0, m = (a + b) / 2, l = four(m, 1.95); tall(F, f, a, b, LEDGE, 55.55, { pairs: [l], sills: LOW, id: 13 }); arcade(F, f, a, b, 55.55, BASE, l.map((x) => [x, 3, .46])); tall(F, f, a, b, BASE, T, { pairs: [l], sills: HIGH.slice(1), id: 14 }); arcade(F, f, a, b, T, TOP, l.map((x) => [x, 2, .52]), { w: .36, hi: 82.35 }); tall(F, f, 0, a, LEDGE, 81.5, { plain: [2.5, 4.7], sills: [...LOW, ...HIGH.slice(1)], id: 15 }); tall(F, f, 0, a, 81.5, 87, { pairs: [3.6], sills: [83.4], id: 16 }); }
  // the east side, meant to be built against: plain stone, and windows round a light well; the bands of the front end there
  const S = [[.1, FOOT], ...SKIRT, ...BELT, ...CORNICE], end = (e, L) => (e ? S.map(([d, z]) => [L + d, z]) : S.map(([d, z]) => [-d, z])), E = (a, b, z, e) => { const f = side([a, V0], [b, V0]), L = f.l; sheet(F, f, e === 0 ? [...end(0), [0, z], [L, z], [L, FOOT]] : e === 1 ? [...end(1, L), [L, z], [0, z], [0, FOOT]] : [[0, FOOT], [L, FOOT], [L, z], [0, z]], 0, party); };
  E(U0, TU, BASE, 0); E(TU, PU, 92); E(PU, WELL[0], TOP); E(WELL[1], QU, TOP); E(QU, U1, 87, 1); { const f = side([WELL[0], V0], [WELL[1], V0]); F.rect(f, 0, FOOT, f.l, 34.2, 0, party); }
  for (const [p, q, l, id] of [[[WELL[0], V0], [WELL[0], WELL[2]], [2.8], 17], [[WELL[0], WELL[2]], [WELL[1], WELL[2]], [2, 4.6, 7.4, 10], 18], [[WELL[1], WELL[2]], [WELL[1], V0], [2.8], 19]]) { const f = side(p, q); tall(F, f, 0, f.l, 32.9, TOP, { plain: l, sills: [34.6, ...LOW.slice(1), ...HIGH.slice(1)], id, st: party }); }
  { const f = side([WELL[1], V0], [WELL[0], V0]); F.rect(f, 0, 32.9, f.l, 34.2, .3, party); const g = side([WELL[0], V0], [WELL[1], V0]); F.quad(g(0, 34.2, 0), g(g.l, 34.2, 0), g(g.l, 34.2, -.3), g(0, 34.2, -.3), trim); }
  // roofs
  const R = (a, b, c, d, z) => F.flat(rect(a, b, c, d).map((q) => [...q, z]), tar); R(TU, TV, U1, V1, 56); R(U0, MID[0], TU, V1, 56); R(U0, V0, TU, MID[1], 56); R(U0, MID[1], MID[2], MID[0], 52); R(MID[2], MID[1], TU, MID[0], 56); R(SB, TV, SA, SV, 69.6); R(...WELL.slice(0, 1), V0, WELL[1], WELL[2], 33);
  F.flat([[TU, V0], [WELL[0], V0], [WELL[0], WELL[2]], [WELL[1], WELL[2]], [WELL[1], V0], [U1, V0], [U1, TV], [TU, TV]].map((q) => pt(...q, 82)), tar); R(TU, V0, PU, PV, 91.1); R(QU, V0, U1, PV, 86.1); F.prism(rect(-6, -2, 1, 0), 81.9, 85.4, party, tar);
  for (const [p, q, z] of [[[PU, V0], [PU, PV], 92], [[PU, PV], [TU, PV], 92], [[U1, PV], [QU, PV], 87], [[QU, PV], [QU, V0], 87]]) { const f = side(p, q); F.rect(f, 0, 81.9, f.l, z, 0, stone); }
  for (const [z, roof, ...l] of [[BASE, 56, [[U1, TV], [U1, V1]], [[U1, V1], [U0, V1]], [[U0, V1], [U0, MID[0]]], [[U0, MID[0]], [MID[2], MID[0]]], [[MID[2], MID[0]], [MID[2], MID[1]]], [[MID[2], MID[1]], [U0, MID[1]]], [[U0, MID[1]], [U0, V0]], [[U0, V0], [TU, V0]]], [53.8, 52, [[U0, MID[0]], [U0, MID[1]]]], [STEP, 69.6, [[SA, SV], [SB, SV]], [[SB, SV], [SB, TV]], [[SA, TV], [SA, SV]]],
    [TOP, 82, [[U1, TV], [TU, TV]], [[TU, TV], [TU, PV]], [[U1, PV], [U1, TV]], [[PU, V0], [WELL[0], V0]], [[WELL[0], V0], [WELL[0], WELL[2]]], [[WELL[0], WELL[2]], [WELL[1], WELL[2]]], [[WELL[1], WELL[2]], [WELL[1], V0]], [[WELL[1], V0], [QU, V0]]], [92, 91.1, [[TU, PV], [TU, V0]], [[TU, V0], [PU, V0]], [[PU, V0], [PU, PV]], [[PU, PV], [TU, PV]]], [87, 86.1, [[QU, V0], [U1, V0]], [[U1, V0], [U1, PV]], [[U1, PV], [QU, PV]], [[QU, PV], [QU, V0]]]]) for (const [p, q] of l) rim(F, p, q, roof, z);
}

export const at = { x: AT[0], y: AT[1], radius: 26 };
export function build(s) {
  const way = V1 - ENTRY, [a, b] = [way + 2.1, way - 2.1]; s.solid([[U0, V0], [U1, V0], [U1, V1], [U0, V1], [U0, a], [U0 + 2.2, a], [U0 + 2.2, b], [U0, b]].map((q) => pt(...q)), 56); s.solid(rect(TU, V0, U1, TV), 82); s.lamp(...pt(U0 - 1.6, way), 24, 5, { reach: 8, power: .6, glow: false });
  return later(s, [{ at: [...AT, 50], r: 26, far(k) { const F = new Front(k, 'main'); F.far = true; draw(F, k); F.done(); }, near(k) { const F = new Front(k, 'main'); draw(F, k); F.done(); }, fine(k) { const F = new Front(k, 'fine'); draw(F, k); F.done(); } }]);
}
