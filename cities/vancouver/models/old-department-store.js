// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old department store at Granville and West Georgia Street (1913, enlarged 1926 and 1949, architects Burke, Horwood and White of
// Toronto): six storeys of cream glazed terra cotta with Corinthian columns four storeys high, a balustrade and a long glass canopy.
// It stands empty since 2025, so no window is lit after dark and its walls carry no name. One of the buildings in old-buildings.js.
// Measured in the 2016 federal laser scan: the ledge over the street storey, every window sill, the cornices, balustrade, roofs, canopies
// and the footbridge over Seymour Street. Outline: OpenStreetMap. From openly licensed photos (Wikimedia Commons, 2005 to 2026, listed in
// docs/OLD-BUILDINGS.md): eleven bays on Georgia Street, the windows, louvres, columns, panels, canopies and the shut shop windows.
// Estimated: eleven bays on Granville and fifteen on Seymour Street from the width of a bay, which panes are papered over, the doors under
// the dark canopies, the brick walls and loading doors towards the lane, and the few lamps left on under the canopies at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, inset, rnd } from '../../../src/world/front.js';
import { plan } from '../../../src/world/gothic.js';
import { balustrade, brackets, column, lathe, panel, pilaster, sheet } from '../../../src/world/classical.js';

// u along Granville Street towards the harbour, v towards Granville Street. Depths `d` count from the edge of the great cornice, negative is inwards
const { pt, wall: side, rect } = plan(291, -230), Q = Math.PI / 4, U0 = -46.6, U1 = 30.1, U2 = 63.1, V0 = -36.45, V1 = 44.6, VL = -3.1;
const tile = { c: '#cbc1a9', r: .5, finish: FINISH.ashlar }, trim = { c: '#d2c9b3', r: .55 }, carved = { c: '#c6bca4', r: .7 }, lattice = { c: '#c4baa2', r: .7, finish: FINISH.tiles }, granite = { c: '#5b5a57', r: .6, finish: FINISH.stone }, plain = { c: '#a9a293', r: .95 }, brick = { c: '#a3957c', r: .95, finish: FINISH.brick }, shutter = { c: '#6f7274', r: .6, m: .2, finish: FINISH.slats }, tar = { c: '#6d6b66', r: 1 }, box = { c: '#a3a39e', r: .8, finish: FINISH.ribs, run: Q };
const frame = { c: '#9b9484', r: .6 }, louvre = { c: '#5d5a52', r: .7, finish: FINISH.slats }, dark = { c: '#1b1e20', r: .12, m: .15 }, iron = { c: '#26282a', r: .5, m: .3 }, steel = { c: '#55595b', r: .4, m: .5 }, paper = { c: '#8f8878', r: .9 }, clear = { c: '#a9c4c8' }, bulb = { c: '#fff1d6', r: .3, glow: .8 };
const panes = ['#2c3438', '#353d40', '#262c2f', '#6f7672', '#3b4549'].map((c, i) => ({ c, r: .1, m: i === 3 ? 0 : .2 }));

const FOOT = 26.5, SHOP = 38.5, LEDGE = 40, HEAD = 57.5, ATTIC = 58.42, EAVES = 61.3, TOP = 62.9, RAIL = 64.9, ROOF = 63.62, LOW = 62.55;
const PIER = 1.95, FACE = -.6, WALL = -1.5, GLASS = -2.05, SILLS = [40.3, 44.6, 49.2, 53.8], HEADS = [43.45, 48.05, 52.65, 57.15];
const LEDGES = [[-.35, SHOP], [-.28, 38.55], [-.28, 39], [-.2, 39.05], [-.2, 39.62], [-.05, 39.74], [0, 39.85], [0, LEDGE], [GLASS, 40.12]], BEAM = [[GLASS, HEAD], [-.65, HEAD], [-.65, 57.74], [-.6, 57.78], [-.6, 58.04], [-.46, 58.12], [-.32, 58.28], [-.32, 58.36], [-.95, ATTIC]];
const CROWN = [[-.95, EAVES], [-.86, 61.36], [-.86, 61.56], [-.8, 61.6], [-.8, 61.92], [-.14, 61.92], [-.14, 62.2], [-.06, 62.32], [0, 62.56], [0, 62.8], [-2.3, TOP]];
const pick = (...k) => panes[Math.floor(rnd(...k) * 5)];

// The three fronts to the streets, each as its own wall from left to right. n: bays; ends: a pier that runs on round the corner, or one that ends flush;
// shut: bays with louvres instead of windows; roofs over the sidewalk: [from, to, height, 'glass' or 'iron']; doors: bays with a way in
const FRONTS = [
  { f: side([U1, V1], [U0, V1]), n: 11, id: 1, ends: [false, 'corner'], shut: [], vents: [9, 10], doors: [0, 8, 9], canopies: [[0, 8.2, 33.25, 'iron'], [8.2, 25, 33.9, 'glass'], [25, 42, 34.75, 'glass'], [42, 47, 35.2, 'glass'], [56.5, 68, 36, 'iron'], [68, 76.7, 36.42, 'glass']] },
  { f: side([U0, V1], [U0, V0]), n: 11, id: 2, ends: ['corner', 'corner'], shut: [1, 9], vents: [3], doors: [3, 7], canopies: [[-3.2, 20.1, 36.42, 'glass'], [20.1, 31.1, 36.45, 'iron'], [31.1, 50.1, 36.42, 'glass'], [50.1, 61.1, 36.45, 'iron'], [61.1, 84.25, 36.42, 'glass']] },
  { f: side([U0, V0], [U2, V0]), n: 15, id: 3, ends: ['corner', false], shut: [1, 13], vents: [0, 5, 6, 10], doors: [2, 9], canopies: [[0, 11.6, 36.42, 'glass'], [11.6, 19.6, 36.5, 'iron'], [19.6, 54, 36.1, 'glass'], [54, 74.5, 35.4, 'glass'], [74.5, 109.7, 34.72, 'glass']] },
].map((o) => { const a = o.ends[0] ? -FACE : 0, b = o.f.l - (o.ends[1] ? -FACE : 0), m = PIER / 2, w = (b - a - PIER) / o.n; return { ...o, a, b, w, mid: Array.from({ length: o.n + 1 }, (_, i) => a + m + i * w) }; });
const STREET = [[U1, V1], [U0, V1], [U0, V0], [U2, V0]].map((q) => pt(...q));

// One storey of a bay between x0 and x1: three windows with stone posts between them, the outer two narrower, and the panelled wall below the next sill
function windows(F, o, x0, x1, k, bay) {
  const { f, id } = o, W = x1 - x0, post = .52, n = (W - 2 * post) * .28, m = W - 2 * post - 2 * n, at = [[x0, x0 + n], [x0 + n + post, x0 + n + post + m], [x1 - n, x1]], [lo, hi] = [SILLS[k], HEADS[k]], next = k < 3 ? SILLS[k + 1] : HEAD, off = o.shut.includes(bay);
  if (off) F.rect(f, x0, lo, x1, hi, GLASS + .1, louvre); else for (let i = 0; i < 3; i++) F.rect(f, at[i][0], lo, at[i][1], hi, GLASS, F.far ? panes[0] : pick(id, bay, k, i));
  F.quad(f(x0, hi, GLASS), f(x1, hi, GLASS), f(x1, hi, WALL), f(x0, hi, WALL), trim).rect(f, x0, hi, x1, next, WALL, tile);
  for (const [a, b] of [[at[0][1], at[1][0]], [at[1][1], at[2][0]]]) { F.rect(f, a, lo, b, hi, WALL, tile); if (!F.far) F.quad(f(a, lo, GLASS), f(a, lo, WALL), f(a, hi, WALL), f(a, hi, GLASS), trim).quad(f(b, lo, WALL), f(b, lo, GLASS), f(b, hi, GLASS), f(b, hi, WALL), trim); }
  if (F.far) return; const d = GLASS + .01, t = lo + (hi - lo) * .72;
  if (!off) at.forEach(([a, b], i) => { F.block(f, a, t - .06, b, t + .06, d, d + .12, frame, { ends: false }); for (const [p, q] of [[a, a + .09], [b - .09, b]]) F.block(f, p, lo, q, hi, d, d + .09, frame, { top: false, under: false }); F.fine(() => { F.block(f, a, hi - .09, b, hi, d, d + .09, frame, { ends: false, top: false }).block(f, a, lo, b, lo + .1, d, d + .09, frame, { ends: false, under: false }); if (i === 1 && k) F.bar(f, (a + b) / 2 - .05, lo, (a + b) / 2 + .05, t, d, d + .08, frame); }); });
  F.block(f, x0, lo - .3, x1, lo - .12, WALL, WALL + .1, carved, { ends: false }).block(f, x0, lo - .12, x1, lo, WALL, WALL + .22, trim, { ends: false }).quad(f(x0, lo, WALL), f(x1, lo, WALL), f(x1, lo, GLASS), f(x0, lo, GLASS), trim);
  if (k < 3) for (const [a, b] of at) panel(F, f, a + .04, hi + .18, b - .04, next - .4, WALL, carved, { w: .06, out: .05 });
}
// the low storey under the roof: three sash windows in every bay, carved strips between them and a panel with a garland over every column
function attic(F, o) {
  const { f, mid, n, shut, id, a, b } = o, lo = 58.78, hi = 60.98, d = -.95, deep = -1.3, cap = [-d, f.l + d], from = o.ends[0] ? cap[0] : 0, to = o.ends[1] ? cap[1] : f.l; let u = from;
  for (let i = 0; i < n; i++) { const x0 = mid[i] + .62, x1 = mid[i + 1] - .62, w = (x1 - x0 - 2 * .62) / 3; for (let k = 0; k < 3; k++) { const p = x0 + k * (w + .62), q = p + w; F.rect(f, u, ATTIC, p, EAVES, d, trim); u = q; F.rect(f, p, ATTIC, q, lo, d, trim).rect(f, p, hi, q, EAVES, d, trim).rect(f, p, lo, q, hi, deep, shut.includes(i) ? louvre : F.far ? panes[0] : pick(id, i, k, 9));
    if (!F.far) { F.quad(f(p, lo, d), f(p, lo, deep), f(p, hi, deep), f(p, hi, d), trim).quad(f(q, lo, deep), f(q, lo, d), f(q, hi, d), f(q, hi, deep), trim).quad(f(p, lo, d), f(q, lo, d), f(q, lo, deep), f(p, lo, deep), trim).quad(f(p, hi, deep), f(q, hi, deep), f(q, hi, d), f(p, hi, d), trim); if (!shut.includes(i)) F.block(f, p, 59.84, q, 59.94, deep, deep + .08, frame, { ends: false }); if (k < 2) panel(F, f, q + .14, lo + .05, q + .48, hi - .05, d, carved, { w: .05, out: .05 }); } } }
  F.rect(f, u, ATTIC, to, EAVES, d, trim); mid.forEach((m, i) => { const e = i === 0 && o.ends[0] ? .3 : i === n && o.ends[1] ? -.3 : 0; panel(F, f, m - .44 + e, lo - .05, m + .44 + e, hi + .1, d, carved, { w: .08, out: .07, garland: true }); });
}
// everything of the street storey: granite feet, piers, shut shop windows, the tiled wall over the canopy
function street(F, o, land) {
  const { f, n, mid, id, ends } = o, d = -.35, back = -.72, deep = -1.2, over = (u) => o.canopies.find(([a, b]) => u >= a && u <= b)?.[2] ?? 36.1, half = .68, piers = mid.map((m, i) => i === 0 ? [ends[0] ? -d : 0, o.a + PIER + .1] : i === n ? [o.b - PIER - .1, f.l - (ends[1] ? -d : 0)] : [m - half, m + half]);
  piers.forEach(([a, b], i) => { F.rect(f, a, FOOT, b, SHOP, d, tile); if (i) F.quad(f(a, FOOT, deep), f(a, FOOT, d), f(a, SHOP, d), f(a, SHOP, deep), tile); if (i < n) F.quad(f(b, FOOT, d), f(b, FOOT, deep), f(b, SHOP, deep), f(b, SHOP, d), tile); if (F.far) return;
    const g = land(f, (a + b) / 2), z = over((a + b) / 2), e0 = i || !ends[0] ? .07 : .07, l = i === 0 && !ends[0] ? 0 : e0, r = i === n && !ends[1] ? 0 : e0; F.block(f, a - l, FOOT, b + r, g + 1.15, d, d + .07, granite, { under: false }); F.block(f, a - l * .6, g + 1.15, b + r * .6, g + 1.32, d, d + .05, trim, { under: false });
    panel(F, f, a + .2, g + 1.6, b - .2, z - .6, d, carved, { w: .06, out: .04 }); if (SHOP - z > 1.2) panel(F, f, a + .22, z + .35, b - .22, SHOP - .15, d, carved, { w: .08, out: .05, garland: true }); });
  for (let i = 0; i < n; i++) {
    const a = piers[i][1], b = piers[i + 1][0], m = (a + b) / 2, z = over(m) - .12, gs = [land(f, a), land(f, b)], g = Math.min(...gs), door = o.doors.includes(i), high = SHOP - z;
    F.quad(f(a, z, deep), f(b, z, deep), f(b, z, back), f(a, z, back), trim).quad(f(a, SHOP, back), f(b, SHOP, back), f(b, SHOP, d), f(a, SHOP, d), trim);
    if (high > 3) F.hole(f, a, z, b, SHOP, [a + .5, SHOP - 2.1, b - .5, SHOP - .45], .3, { wall: tile, side: trim, pane: F.far ? panes[0] : pick(id, i, 5), d: back }); else F.rect(f, a, z, b, SHOP, back, tile);
    if (o.vents.includes(i) && high < 3) F.rect(f, a + .7, z + .5, b - .7, SHOP - .35, back + .03, louvre); else if (high > 3 && !F.far) F.bars(f, [a + .5, SHOP - 2.1, b - .5, SHOP - .45], 4, 1, back - .3, .08, frame, .08);
    if (F.far) { F.rect(f, a, FOOT, b, z, deep, dark); continue; }
    const sill = door ? g : Math.max(...gs) + .45, parts = 3, w = (b - a) / parts; if (!door) F.rect(f, a, FOOT, b, sill, deep + .12, granite).quad(f(a, sill, deep + .12), f(b, sill, deep + .12), f(b, sill, deep), f(a, sill, deep), granite); else F.rect(f, a, FOOT, b, g + .1, deep + .02, granite);
    for (let k = 0; k < parts; k++) F.rect(f, a + k * w, sill, a + k * w + w, z, deep, !door && rnd(id, i, k, 4) < .3 ? paper : dark);
    F.bars(f, [a, sill, b, z], parts, 1, deep, .09, iron, .08); F.block(f, a, z - .75, b, z - .66, deep, deep + .08, iron, { ends: false });
    if (door) for (let k = 0; k < 3; k++) { const c = a + (k + .5) * w; F.block(f, c - .05, sill, c + .05, z - .7, deep, deep + .07, iron); F.fine(() => { for (const e of [-.16, .16]) F.block(f, c + e - .02, g + .85, c + e + .02, g + 1.55, deep + .06, deep + .12, steel); }); }
  }
}
// Canopies over the sidewalk: glass on steel beams hung from the piers, and between them dark iron ones with a crest over the doors
function canopies(F, s, o, glow) {
  const { f, mid } = o, OUT = 3.2;
  for (const [a, b, z, kind] of o.canopies) {
    if (F.far) { F.block(f, a, z - .2, b, z, -.35, OUT, iron, { back: false }); continue; }
    if (kind === 'iron') {
      F.block(f, a, z - .42, b, z + .12, -.35, OUT + .1, iron); for (const [y, e] of [[z - .42, .16], [z + .04, .2]]) F.block(f, a - .03, y, b + .03, y + .1, OUT + .1, OUT + e, iron);
      F.fine(() => { const n = Math.round((b - a) / .24); for (let i = 0; i < n; i++) { const u = a + (i + .5) * (b - a) / n; F.tri(f(u - .09, z + .12, OUT + .06), f(u + .09, z + .12, OUT + .06), f(u, z + .28, OUT + .06), iron).tri(f(u + .09, z + .12, OUT + .05), f(u - .09, z + .12, OUT + .05), f(u, z + .28, OUT + .05), iron); } const m = (a + b) / 2; for (const [w, h] of [[.9, .3], [.55, .55], [.25, .8]]) F.block(f, m - w, z + .12, m + w, z + .12 + h, OUT - .05, OUT + .08, iron, { back: true }); });
      const n = Math.round((b - a) / 2.4); for (let i = 0; i < n; i++) { const u = a + (i + .5) * (b - a) / n; F.quad(f(u - .16, z - .43, 1.5), f(u - .16, z - .43, 1.82), f(u + .16, z - .43, 1.82), f(u + .16, z - .43, 1.5), bulb); glow.push([...f(u, z - .5, 1.66)]); }
    } else {
      if (F.part !== 'fine') s.panel(f(a, z, -.35), f(a, z + .02, OUT), f(b, z + .02, OUT), f(b, z, -.35), clear, s.glass); F.block(f, a, z - .24, b, z - .02, OUT - .1, OUT, steel).block(f, a, z - .2, b, z - .04, .9, 1, steel);
      const n = Math.max(1, Math.round((b - a) / 1.77)); for (let i = 0; i <= n; i++) { const u = Math.min(b - .04, Math.max(a + .04, a + i * (b - a) / n)); F.block(f, u - .035, z - .2, u + .035, z - .03, -.35, OUT - .1, steel, { ends: true, top: false }); }
    }
    for (const m of mid) if (m > a + .3 && m < b - .3 && SHOP - z > 1) F.fine(() => { const [p, q] = [f(m, z + .1, OUT - .35), f(m, Math.min(z + 1.75, 38.3), -.3)]; s.rod(p, q, .028, iron, 5); F.block(f, m - .09, Math.min(z + 1.65, 38.2), m + .09, Math.min(z + 1.85, 38.4), -.35, -.2, iron); });
  }
}

function draw(F, s) {
  const land = (f, u) => { const [x, y] = f(u, 0, .4); return s.height([x, y]); }, glow = [];
  for (const p of [LEDGES, BEAM, CROWN]) F.cornice(STREET, F.far ? [p[0], ...p.slice(1, -1).filter((q, i, l) => i % 3 === 0 || i === l.length - 1), p.at(-1)] : p, trim, { closed: false });
  for (const o of FRONTS) {
    const { f, n, mid, a, b, ends } = o; street(F, o, land); canopies(F, s, o, glow); attic(F, o); brackets(F, f, ends[0] ? .9 : 0, f.l - (ends[1] ? .9 : 0), 61.62, 61.9, -.8, -.22, trim, { every: .72, w: .3 });
    pilaster(F, f, a, a + PIER, FACE, GLASS, LEDGE, HEAD, tile, { trim, sides: [ends[0], true] }); pilaster(F, f, b - PIER, b, FACE, GLASS, LEDGE, HEAD, tile, { trim, sides: [true, ends[1]] });
    for (let i = 1; i < n; i++) { const m = mid[i]; F.rect(f, m - .75, LEDGE, m + .75, HEAD, WALL, tile); for (const [u, p, q] of [[m - .75, GLASS, WALL], [m + .75, WALL, GLASS]]) F.quad(f(u, LEDGE, p), f(u, LEDGE, q), f(u, HEAD, q), f(u, HEAD, p), trim); F.block(f, m - .82, LEDGE, m + .82, 40.75, WALL, -.45, tile, { under: false }); column(F, f, m, -1.2, 40.75, HEAD, .57, trim, { lower: lattice, band: .3, foot: trim }); }
    for (let i = 0; i < n; i++) { const x0 = i ? mid[i] + .75 : a + PIER, x1 = i < n - 1 ? mid[i + 1] - .75 : b - PIER; for (let k = 0; k < 4; k++) windows(F, o, x0, x1, k, i); }
    // the balustrade with a post over every column
    const posts = mid.map((m, i) => [i ? m - .5 : ends[0] ? 1.2 : 0, i < n ? m + .5 : ends[1] ? f.l - 1.2 : f.l]); posts.forEach(([p, q], i) => { if ((i === 0 && ends[0]) || (i === n && ends[1])) return; F.block(f, p, TOP - .1, q, RAIL + .1, -2.15, -1.25, trim, { back: true, under: false }); if (!F.far) F.block(f, p - .07, RAIL + .1, q + .07, RAIL + .28, -2.22, -1.18, trim, { back: true }); });
    for (let i = 0; i < n; i++) balustrade(F, f, i === 0 && ends[0] ? 1.2 + 1 : posts[i][1], i === n - 1 && ends[1] ? f.l - 2.2 : posts[i + 1][0], TOP - .06, RAIL, -1.7, trim, { t: .55, every: .4 });
    F.fine(() => { for (const m of mid.slice(1, -1)) for (const e of [-1.15, 1.15]) F.block(f, m + e - .22, 40.42, m + e + .22, 40.5, -.55, -.05, iron, { back: true }).block(f, m + e - .06, 40.06, m + e + .06, 40.42, -.4, -.28, iron, { back: true }); });      // floodlights, switched off
  }
  // taller posts on the two corners, and the bare boards where the name of the store used to be
  for (const [u, v] of [[U0, V1], [U0, V0]]) { const e = v > 0 ? -1 : 1, sq = (a, b) => [pt(u + a, v + e * a), pt(u + b, v + e * a), pt(u + b, v + e * b), pt(u + a, v + e * b)]; F.prism(sq(1.15, 2.25), TOP - .1, 65.45, trim); F.prism(sq(1.02, 2.38), 65.45, 65.7, trim, trim, true); F.prism(sq(1.3, 2.1), 65.7, 66.1, trim); if (!F.far) lathe(F, pt(u + 1.7, v + e * 1.7), [[.3, 66.1], [.42, 66.35], [.3, 66.62], [.02, 66.7]], trim, { sides: 10 }); }
  for (const [o, a, b] of [[FRONTS[0], FRONTS[0].f.l - 9.4, FRONTS[0].f.l - .2], [FRONTS[1], .2, 9.4], [FRONTS[1], FRONTS[1].f.l - 9.4, FRONTS[1].f.l - .2], [FRONTS[2], .2, 9.4]]) F.block(o.f, a, 38.36, b, 39.3, -.35, -.12, tile);
  // the walls towards the lane and the neighbour, with the outline of the fronts at their ends
  const section = [...LEDGES.slice(0, -1), [-.6, LEDGE], [-.6, HEAD], ...BEAM.slice(1, -1), [-.95, ATTIC], ...CROWN.slice(0, -1), [-1.4, TOP], [-1.4, RAIL], [-2, RAIL]];
  { const f = side([U2, V0], [U2, VL]); sheet(F, f, [[f.l, FOOT], [f.l, 63.4], [2, 63.4], ...[...section].reverse().map(([d, z]) => [-d, z]), [.35, FOOT]], 0, brick); F.block(f, 0, 33.4, 18.5, 33.65, 0, 5.8, plain, { back: false }); for (const [a, b, h] of [[2.5, 6, 3.1], [7.5, 11, 3.1], [12.5, 16, 3.1], [19.6, 20.6, 2.1]]) { const g = Math.max(land(f, a), land(f, b)); F.block(f, a - .14, FOOT, b + .14, g + h + .14, 0, .06, plain, { under: false }).rect(f, a, g, b, g + h, .075, h > 3 ? shutter : iron); } }
  { const f = side([U2, VL], [U1, VL]); F.rect(f, 0, FOOT, f.l, 63.4, 0, brick); }
  { const f = side([U1, VL], [U1, V1]), L = f.l; sheet(F, f, [[0, FOOT], [L - .35, FOOT], ...section.map(([d, z]) => [L + d, z]), [L - 2, 64], [0, 64]], 0, brick); }
  // roofs: the higher one of 1926 along Granville and Georgia Street, the lower one behind, and what stands on them
  const lot = (u0, v0, u1, v1, z0, z1, st = plain, top = tar) => F.prism(rect(u0, v0, u1, v1), z0, z1, st, top), E = 2.25;
  lot(U0 + E, 0, U1, V1 - E, TOP - .1, ROOF); lot(U0 + E, V0 + E, 8, 0, TOP - .1, ROOF); F.flat([[8, V0 + E], [U2, V0 + E], [U2, VL], [U1, VL], [U1, 0], [8, 0]].map((q) => pt(...q, LOW)), tar);
  { const f = side([U2, V0 + E], [8, V0 + E]); F.rect(f, 0, LOW - .1, f.l, TOP, 0, plain); } for (const [p, q] of [[[U2, VL], [U2, V0 + 2]], [[U1, VL], [U2, VL]]]) { const f = side(p, q); F.rect(f, 0, LOW - .1, f.l, 63.4, .4, plain).quad(f(0, 63.4, .4), f(f.l, 63.4, .4), f(f.l, 63.4, 0), f(0, 63.4, 0), plain); }
  { const f = side([U1, V1 - 2], [U1, VL]); F.rect(f, 0, LOW, f.l, 64, .4, plain).quad(f(0, 64, .4), f(f.l, 64, .4), f(f.l, 64, 0), f(0, 64, 0), plain); }
  { const f = side([U1 - .4, VL], [U1, VL]); F.rect(f, 0, LOW, f.l, 64, 0, plain); }
  lot(-26, -29, 8, .5, 62.4, 67.65); lot(-14, .5, 21.8, 9, 62.4, 67.85); lot(21.8, -.5, 30, 15.8, 62.4, 68.45); lot(-7.5, -33.5, 2.5, -29, 62.4, 67.6); lot(14.5, -12.5, 23, -8, 62.4, 67, box); lot(-21, -29.05, -12, -12, 67.5, 72.7, box); lot(-12, -29.05, -6, -19.5, 67.5, 72.7, box); lot(-8, -14, 1, -6, 67.5, 72.05, box); lot(7.5, -28, 16, -19.8, 62.4, 73.25, box); lot(37.4, -14, 45.4, -3.4, 62.4, 72.85, plain);
  lathe(F, pt(-3.8, -26), [[1.5, 67.5], [1.5, 75.5], [1.2, 76.2], [.05, 76.4]], steel, { sides: 12 });
  { const z = 65.4, t = 67.2, p = [[.3, 15.6], [6.9, 15.6], [6.9, 35.8], [.3, 35.8]], q = (u, v, h) => pt(u, v, h); lot(.3, 15.6, 6.9, 35.8, 63.5, z, plain, panes[2]); F.quad(q(.3, 15.6, z), q(3.6, 15.6, t), q(3.6, 35.8, t), q(.3, 35.8, z), panes[3]).quad(q(3.6, 15.6, t), q(6.9, 15.6, z), q(6.9, 35.8, z), q(3.6, 35.8, t), panes[3]).tri(q(.3, 15.6, z), q(6.9, 15.6, z), q(3.6, 15.6, t), plain).tri(q(6.9, 35.8, z), q(.3, 35.8, z), q(3.6, 35.8, t), plain); }
  // the footbridge over Seymour Street to the parking garage
  { const f = side([13, -55.2], [18.6, V0 + .3]), L = f.l, g = side([15.4, V0 + .3], [9.9, -55.2]); for (const w of [f, g]) { F.rect(w, 0, 43.5, w.l, 44.5, 0, plain).rect(w, 0, 44.5, w.l, 46.4, -.08, panes[1]).rect(w, 0, 46.4, w.l, 47.1, 0, plain); if (!F.far) F.bars(w, [0, 44.5, w.l, 46.4], 9, 1, -.08, .12, frame, .1); }
    const c = [f(0, 0), f(L, 0), g(0, 0), g(g.l, 0)]; const e = side([9.9, -55.2], [13, -55.2]); F.rect(e, 0, 43.5, e.l, 47.1, 0, plain); F.flat(c.map(([x, y]) => [x, y, 47.1]), tar).flat(c.map(([x, y]) => [x, y, 43.5]), plain, false); }
  if (glow.length && F.part !== 'fine') s.sparks(glow, { c: '#ffdca8', size: .6, power: .5 });
}

const outline = [[U0 + .35, V0 + .35], [U2, V0 + .35], [U2, VL], [U1, VL], [U1, V1 - .35], [U0 + .35, V1 - .35]].map((q) => pt(...q));
export function base(s) { s.solid(outline, ROOF); }
export const part = {
  at: [291, -230, 48], r: 66,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
