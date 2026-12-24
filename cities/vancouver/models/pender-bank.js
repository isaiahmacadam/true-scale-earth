// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old bank at 500 Granville and 640 West Pender Street: the half at the corner of 1915 to 1916 (architects Somervell and Putnam), the
// southern half and the entrance with two columns in the middle of 1924 to 1926 (K. G. Rea). Cream stone and terra cotta, dark bronze
// windows, two wide cornices. A university's business school since 2005; here it carries no name. One of the buildings in old-banks.js.
// Measured in the 2016 federal laser scan: both cornices, roof, parapet and the width of all sides. Outline: OpenStreetMap.
// From old photos of 1916 and about 1926 (City of Vancouver Archives, listed in docs/OLD-BUILDINGS.md) set against the scan: seven bays on
// both streets, heights of windows and bands, bronze panels, round shields, lanterns, the entrances.
// Estimated: the colour of the stone, that the lanterns still hang there, the doors of today, the south side and what stands on the roof.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { plan } from '../../../src/world/gothic.js';
import { column, courses, lathe, panel, roll, sheet } from '../../../src/world/classical.js';

// u along Granville Street towards the harbour, v towards Granville Street. Depths `d` count from the face of the piers, negative is inwards
const AT = [447, -33], { pt, wall: side, rect } = plan(...AT), U0 = -17.6, U1 = 18.65, V0 = -16.3, V1 = 15.45, FOOT = 20.4;
const stone = { c: '#d0c5af', r: .85, finish: FINISH.ashlar }, trim = { c: '#d7cdb8', r: .8 }, foot = { c: '#8f8c86', r: .7, finish: FINISH.stone }, rear = { c: '#b5ae9d', r: .95, finish: FINISH.ashlar }, tar = { c: '#6d6b66', r: 1 }, box = { c: '#a9a7a0', r: .85 };
const bronze = { c: '#33302a', r: .5, m: .35 }, relief = { c: '#5a5141', r: .55, m: .4 }, copper = { c: '#4d7a6b', r: .7, m: .1 }, brass = { c: '#a88a4c', r: .35, m: .7 }, globe = { c: '#fff0d2', r: .3, glow: .7 };
const hall = [{ c: '#4a463e', r: .1, glow: .16 }, { c: '#3f3e3a', r: .1, glow: .14 }], panes = ['#2b3236', '#363d40', '#22282b', '#4c5352'].map((c) => ({ c, r: .1, m: .15 })), lit = { c: '#6d6250', r: .1, glow: .2 }, door = { c: '#5a4a34', r: .11, glow: .2 };

const BASE = 23, SILL = 23.7, HEAD = 29.75, CAP = 30.35, LEDGE = 32.5, UP = 33.35, TOPS = 38.5, EDGE = 41.4, ROOF = 42.1, TOP = 42.65, WALL = -.28, GLASS = -.75;
const ARCH = [[WALL, CAP], [.06, CAP], [.06, 30.5], [.11, 30.52], [.11, 30.66], [.18, 30.7], [.24, 30.8], [.24, 30.86], [0, 30.88], [0, 31.56], [.1, 31.6], [.1, 31.78], [.42, 31.82], [.42, 32], [.52, 32.06], [.65, 32.3], [.65, LEDGE - .04], [-.1, LEDGE + .06]];
const SHOULDER = [[-.02, LEDGE + .04], [-.02, 32.95], [-.1, 33.05]], CROWN = [[-.1, 38.95], [0, 39], [.04, 39.14], [.2, 39.2], [.2, 39.36], [-.06, 39.42], [-.06, 40.22], [.06, 40.28], [.06, 40.5], [.6, 40.54], [.6, 40.8], [.72, 40.88], [.95, 41.26], [.95, EDGE], [.2, 42.32]];
const some = (list, ...k) => list[Math.floor(rnd(...k) * list.length)];

// Both fronts from left to right; bays: [from, to, kind], 'way' is the entrance with the columns, 'door' the small one
const GRAN = { id: 1, f: side([U1, V1], [U0, V1]), bays: [[2.3, 5.2], [6.75, 9.65], [11.2, 14.1], [16.1, 20.15, 'way'], [22.15, 25.05], [26.6, 29.5], [31.05, 33.95]], lamps: [5.98, 10.42, 25.82, 30.28] };
const PEND = { id: 2, f: side([U1, V0], [U1, V1]), bays: Array.from({ length: 7 }, (_, i) => [1.3 + i * 4.236, 4.036 + i * 4.236, i ? undefined : 'door']), lamps: [] };

const sides = (F, f, a, b, z0, z1, d0, d1, st, { top = true, under = true } = {}) => { F.quad(f(a, z0, d1), f(a, z0, d0), f(a, z1, d0), f(a, z1, d1), st).quad(f(b, z0, d0), f(b, z0, d1), f(b, z1, d1), f(b, z1, d0), st); if (top) F.quad(f(a, z1, d0), f(b, z1, d0), f(b, z1, d1), f(a, z1, d1), st); if (under) F.quad(f(a, z0, d1), f(b, z0, d1), f(b, z0, d0), f(a, z0, d0), st); };
const bar = (F, f, x0, z0, x1, z1, d, out, st = bronze) => F.block(f, x0, z0, x1, z1, d, d + out, st, { back: false });
const disc = (F, f, u, z, r, d, st, out = .08) => roll(F, f, u, z, r, d, d + out, st, 1, { turns: 1, n: 14, back: false });

// the lower part of one bay between two piers: a window as high as the hall, or a way in
function lower(F, o, [a, b, kind], i) {
  const { f, id } = o, m = (a + b) / 2, foot0 = Math.min(...[a, b].map((u) => o.land(u))) - .8;
  if (kind === 'way') return;
  F.rect(f, a, HEAD, b, CAP, WALL, stone); if (!F.far) { const w = (b - a - .5) / 3; for (let k = 0; k < 3; k++) { const x = a + .15 + k * (w + .1); F.block(f, x, 29.86, x + w, 30.28, WALL, WALL + .05, relief, { back: false }); F.fine(() => { for (let j = 0; j < 5; j++) { const t = (j - 2) / 2; F.block(f, x + w / 2 + t * w * .36 - .05, 30.1 - .12 * (1 - t * t), x + w / 2 + t * w * .36 + .05, 30.2 - .1 * (1 - t * t), WALL + .05, WALL + .1, trim, { back: false }); } }); } }
  sides(F, f, a, b, foot0, HEAD, GLASS, WALL, stone, { under: false });
  if (kind === 'door') {
    const z = o.land(m) + .16, h = z + 2.9; F.rect(f, a, 26.9, b, HEAD, GLASS, F.far ? panes[0] : some(panes, id, i)).rect(f, a, foot0, b, 26.9, GLASS + .12, stone).quad(f(a, 26.9, GLASS + .12), f(b, 26.9, GLASS + .12), f(b, 26.9, GLASS), f(a, 26.9, GLASS), trim).rect(f, m - .8, z, m + .8, h, GLASS + .19, door); if (F.far) return;
    for (const [p, q] of [[m - 1.08, m - .8], [m + .8, m + 1.08]]) bar(F, f, p, foot0, q, h + .28, GLASS + .12, .24, trim); bar(F, f, m - .8, h, m + .8, h + .28, GLASS + .12, .24, trim); bar(F, f, m - 1.2, h + .28, m + 1.2, h + .75, GLASS + .12, .16, trim); bar(F, f, m - 1.3, h + .75, m + 1.3, h + .92, GLASS + .12, .42, trim); bar(F, f, m - .04, z, m + .04, h, GLASS + .19, .06, brass); bar(F, f, m - .8, h - .55, m + .8, h - .47, GLASS + .19, .06, brass); bar(F, f, m - .05, 26.9, m + .05, HEAD, GLASS, .1); bar(F, f, a, 28.7, b, 28.8, GLASS, .1); disc(F, f, m, h + .52, .17, GLASS + .28, trim, .07); return;
  }
  F.rect(f, a, SILL, b, HEAD, GLASS, some(hall, id, i)).rect(f, a, BASE, b, SILL, WALL, stone).rect(f, a, foot0, b, BASE, WALL + .06, foot).quad(f(a, SILL, WALL), f(b, SILL, WALL), f(b, SILL, GLASS), f(a, SILL, GLASS), trim).quad(f(a, BASE, WALL + .06), f(b, BASE, WALL + .06), f(b, BASE, WALL), f(a, BASE, WALL), foot); if (F.far) return;
  bar(F, f, a, SILL - .32, b, SILL, WALL, .2, trim); F.fine(() => { const n = Math.round((b - a) / .22); for (let k = 0; k < n; k++) { const x = a + (k + .5) * (b - a) / n; F.block(f, x - .06, SILL - .46, x + .06, SILL - .32, WALL, WALL + .12, trim, { back: false, top: false }); } });
  for (const x of [a, m - .75, m + .65, b - .1]) bar(F, f, x, SILL, x + .1, HEAD, GLASS, x > a && x < b - .2 ? .1 : .16); for (const [z, h] of [[SILL, .12], [28.15, .16], [HEAD - .12, .12]]) bar(F, f, a, z, b, z + h, GLASS, .15);
  { const g = o.land(m); if (BASE - g > .75) { bar(F, f, m - .8, g + .25, m + .8, BASE - .25, WALL + .06, .04, bronze); F.fine(() => { for (let k = 1; k < 8; k++) bar(F, f, m - .8 + k * .2 - .02, g + .25, m - .8 + k * .2 + .02, BASE - .25, WALL + .1, .03, relief); }); } }      // the grille of the cellar
}
// two storeys of offices: a pair of sash windows, a bronze panel, another pair
function upper(F, o, [a0, b0], i) {
  const { f, id } = o, m = (a0 + b0) / 2, w = Math.min(1.36, (b0 - a0) / 2), a = m - w, b = m + w, d = -.1, e = -.5, on = (k) => F.far ? panes[0] : rnd(id, i, k, 7) < .22 ? lit : some(panes, id, i, k);
  F.rect(f, a, UP, b, TOPS, e, on(1)); sides(F, f, a, b, UP, TOPS, e, d, trim); if (F.far) return F.rect(f, a, 35.3, b, 36.5, e + .06, bronze);
  F.rect(f, m, UP, b, 35.3, e + .012, on(2)).rect(f, a, 36.5, m, TOPS, e + .012, on(3)); F.block(f, a, 35.3, b, 36.5, e, e + .16, bronze, { back: false, ends: false }); for (const x of [a, m - .09, b - .12]) bar(F, f, x, UP, x + (x === m - .09 ? .18 : .12), TOPS, e, .2);
  for (const z of [UP, 34.28, 37.45, TOPS - .1]) bar(F, f, a, z, b, z + .09, e, .12); bar(F, f, a - .06, UP - .14, b + .06, UP, d, .14, trim);
  F.fine(() => { for (const c of [(a + m) / 2, (m + b) / 2]) { panel(F, f, c - .5, 35.42, c + .5, 36.38, e + .16, relief, { w: .07, out: .05 }); panel(F, f, c - .34, 35.58, c + .34, 36.22, e + .16, relief, { w: .04, out: .03 }); disc(F, f, c, 35.9, .19, e + .16, relief); } });
}
// a flat pier with a stepped foot and a small capital, from a to b; edge: its outer side runs on round a corner
function pier(F, o, a, b, l, r) {
  const { f } = o, z = Math.min(o.land(a), o.land(b)) - .8, bit = (e, z0, z1, st) => { const x0 = a - (l ? 0 : e), x1 = b + (r ? 0 : e), c0 = l === 'turn' ? a - e : x0, c1 = r === 'turn' ? b + e : x1; F.rect(f, c0, z0, c1, z1, e, st); if (!l) F.quad(f(c0, z0, WALL), f(c0, z0, e), f(c0, z1, e), f(c0, z1, WALL), st); if (!r) F.quad(f(c1, z0, e), f(c1, z0, WALL), f(c1, z1, WALL), f(c1, z1, e), st); if (!e) return; const lid = (y, up) => { const q = [f(c0, y, e), f(c1, y, e), f(c1, y, 0), f(c0, y, 0)]; F.quad(...(up ? q : q.reverse()), st); }; lid(z1, true); lid(z0, false); };
  bit(0, BASE, CAP, stone); if (F.far) return bit(0, z, BASE, foot); bit(.1, z, BASE, foot); bit(.06, BASE, BASE + .16, trim); for (const [e, p, q] of [[.05, 29.62, 29.7], [.05, 29.98, 30.06], [.1, 30.06, 30.18], [.15, 30.18, CAP]]) bit(e, p, q, trim); F.fine(() => { disc(F, f, (a + b) / 2, 29.84, .1, 0, trim, .06); });
}
// The way in on Granville Street: a deep porch between two Corinthian columns, a door with a gable of its own at the back
function way(F, s, o, [a, b]) {
  const { f } = o, m = (a + b) / 2, back = -2.6, z = o.land(m) + .33, low = z - 1.2, h = z + 3.1; F.rect(f, a, CAP - .02, b, CAP, 0, trim).quad(f(a, CAP, back), f(b, CAP, back), f(b, CAP, 0), f(a, CAP, 0), trim).quad(f(a, low, 0), f(a, low, back), f(a, CAP, back), f(a, CAP, 0), stone).quad(f(b, low, back), f(b, low, 0), f(b, CAP, 0), f(b, CAP, back), stone);
  F.rect(f, a, low, b, CAP, back, stone).rect(f, m - 1, z, m + 1, h, back + .06, door).quad(f(a, z, -.02), f(b, z, -.02), f(b, z, back), f(a, z, back), foot).rect(f, a, low, b, z, -.02, foot).block(f, a, low, b, z - .165, -.02, .3, foot, { ends: true, under: false, back: false });
  for (const u of [a + .52, b - .52]) { F.block(f, u - .55, z, u + .55, z + .5, -1.07, -.02, foot, { under: false, back: true }); column(F, f, u, -.55, z + .5, CAP, .42, trim, { flutes: 20, capital: 1.05 }); }
  if (F.far) return; for (const [p, q] of [[m - 1.4, m - 1], [m + 1, m + 1.4]]) bar(F, f, p, z, q, h + .35, back, .2, trim); bar(F, f, m - 1, h, m + 1, h + .35, back, .2, trim); bar(F, f, m - 1.6, h + .35, m + 1.6, h + .52, back, .5, trim); F.shape(f, [[m - 1.6, h + .52], [m + 1.6, h + .52], [m, h + 1.35]], back, back + .4, trim); disc(F, f, m, h + .82, .19, back + .4, trim);
  for (const x of [m - 1, m - .04, m + .92]) bar(F, f, x, z, x + .08, h, back + .06, .08, brass); bar(F, f, m - 1, h - .7, m + 1, h - .62, back + .06, .08, brass); bar(F, f, m - 1, z, m + 1, z + .25, back + .06, .06, brass); F.hole(f, m - 1.1, 27.4, m + 1.1, 29.6, [m - .8, 27.7, m + .8, 29.3], .3, { wall: trim, pane: panes[1], d: back + .08 });
  F.fine(() => { for (const x of [m - .22, m + .16]) bar(F, f, x, z + .9, x + .06, z + 1.7, back + .14, .06, brass); }); F.block(f, m - .28, CAP - 1.1, m + .28, CAP - .55, -1.6, -1.05, globe, { back: true }).block(f, m - .03, CAP - .55, m + .03, CAP, -1.35, -1.3, bronze, { back: true }); if (F.part !== 'fine') s.sparks([f(m, CAP - .8, -1.3)], { c: '#ffdca8', size: .9, power: .7 });
}
// a half round bowl of glass on a bracket
function lantern(F, s, f, u) { if (F.far) return; const c = f(u, 0, .42), z = 25.9; F.block(f, u - .1, z - .75, u + .1, z + .1, 0, .1, bronze, { back: false }).block(f, u - .05, z - .3, u + .05, z - .18, .1, .45, bronze, { back: false }); lathe(F, c, [[.05, z - .3], [.2, z - .2], [.27, z], [.3, z + .04]], bronze, { sides: 12 }); lathe(F, c, [[.27, z + .04], [.26, z + .16], [.18, z + .28], [.02, z + .33]], globe, { sides: 12 }); if (F.part !== 'fine') s.sparks([[c[0], c[1], z + .16]], { c: '#ffdca8', size: .8, power: .6 }); }

function draw(F, s) {
  const all = [[U1, V0], [U1, V1], [U0, V1], [U0, V0]].map((q) => pt(...q)), cut = (p) => F.far ? [p[0], ...p.slice(1, -1).filter((q, i, l) => i % 4 === 0 || i === l.length - 1), p.at(-1)] : p; for (const p of [ARCH, SHOULDER, CROWN]) F.cornice(all, cut(p), trim, { closed: false });
  for (const o of [GRAN, PEND]) {
    const { f, bays, id } = o, n = bays.length; o.land = (u) => { const [x, y] = f(u, 0, .6); return s.height([x, y]); };
    bays.forEach((b, i) => { lower(F, o, b, i); upper(F, o, b, i); if (b[2] === 'way') way(F, s, o, b); pier(F, o, i ? bays[i - 1][1] : 0, b[0], i ? false : o === GRAN ? 'turn' : true, false); }); pier(F, o, bays[n - 1][1], f.l, false, 'turn');
    // the wall of the upper storeys, with thin raised strips on its piers
    const wide = bays.map(([a, b]) => { const m = (a + b) / 2, w = Math.min(1.36, (b - a) / 2); return [m - w, UP, m + w, TOPS]; }); courses(F, f, .1, f.l + (o === PEND ? -.1 : -.1), 33.05, 38.95, -.1, [], wide, stone); F.fine(() => { for (const [p, q] of [...wide.map((w, i) => [i ? wide[i - 1][2] : .1, w[0]]), [wide[n - 1][2], f.l - .1]]) { for (const x of [p + .2, q - .24]) bar(F, f, x, 33.2, x + .05, 38.35, -.1, .035, trim); bar(F, f, p + .08, 38.45, q - .08, 38.55, -.1, .06, trim); bar(F, f, p + .05, 38.7, q - .05, 38.86, -.1, .1, trim); disc(F, f, (p + q) / 2, 38.62, .08, -.1, trim, .05); } });
    // grilles in the band under the roof, round bronze shields in the band over the hall, small teeth under both cornices
    if (!F.far) for (const [x0, , x1] of wide) { const m = (x0 + x1) / 2; F.block(f, m - .75, 39.55, m + .75, 40.08, -.06, -.02, bronze, { back: false }); F.fine(() => { for (let k = 1; k < 10; k++) bar(F, f, m - .75 + k * .15 - .015, 39.55, m - .75 + k * .15 + .015, 40.08, -.02, .02, relief); }); }
    const at = o === PEND ? [.65, ...bays.slice(1).map((b, i) => (bays[i][1] + b[0]) / 2), f.l - .9] : [.9, 15.1, 21.15, f.l - 1]; if (!F.far) for (const u of at) disc(F, f, u, 31.22, .27, 0, bronze, .07);
    F.fine(() => { for (const [z0, z1, d0, d1] of [[31.62, 31.8, .1, .3], [40.32, 40.5, .06, .32]]) { const k = Math.round(f.l / .34); for (let i = 0; i < k; i++) { const u = (i + .5) * f.l / k; F.block(f, u - .09, z0, u + .09, z1, d0, d1, trim, { top: false, back: false }); } } });
    for (const u of o.lamps) lantern(F, s, f, u);
    // copper leaves along the edge of the roof
    const k = Math.round(f.l / .78); if (!F.far) for (let i = 0; i < k; i++) { const u = (i + .5) * f.l / k; F.shape(f, [[u - .14, 42.25], [u + .14, 42.25], [u + .17, 42.5], [u, 42.78], [u - .17, 42.5]], .12, .22, copper); }
  }
  // the south side and the wall towards the neighbour
  const section = [[0, FOOT], [0, CAP], ...ARCH.slice(1, -1), ...SHOULDER.slice(0, 1), [-.1, 33.05], ...CROWN, [.2, TOP - .3], [0, TOP]];
  { const f = side([U0, V1], [U0, V0]), holes = []; for (const z of [25.2, 33.6, 36.4]) for (const u of [4, 9.5, 15, 20.5, 26]) holes.push([u - .9, z, u + .9, z + (z < 30 ? 3.2 : 1.9)]); courses(F, f, 0, f.l, FOOT, CAP, 0, [], holes.slice(0, 5), rear); courses(F, f, .1, f.l, 33.05, 38.95, -.1, [], holes.slice(5), rear);
    holes.forEach(([a, z0, b, z1], i) => { const d = z0 < 30 ? 0 : -.1; F.rect(f, a, z0, b, z1, d - .3, F.far ? panes[0] : some(panes, i, 5)); if (F.far) return; sides(F, f, a, b, z0, z1, d - .3, d, trim); bar(F, f, a, (z0 + z1) / 2 - .04, b, (z0 + z1) / 2 + .04, d - .3, .08); bar(F, f, (a + b) / 2 - .05, z0, (a + b) / 2 + .05, z1, d - .3, .09); }); }
  { const f = side([U0, V0], [U1, V0]), L = f.l; sheet(F, f, [...section.map(([d, z]) => [L + d, z]), ...[...section].reverse().map(([d, z]) => [-d, z])], 0, rear); }
  F.flat(all.map((q) => [...q, ROOF]), tar); for (const [p, q] of [[[U1, V0], [U1, V1]], [[U1, V1], [U0, V1]], [[U0, V1], [U0, V0]]]) { const f = side(q, p), g = side(p, q); F.rect(f, 0, ROOF - .1, f.l, TOP, .25, box).quad(g(-.2, 42.32, .2), g(g.l + .2, 42.32, .2), g(g.l, TOP, 0), g(0, TOP, 0), copper).quad(g(0, TOP, 0), g(g.l, TOP, 0), g(g.l, TOP, -.25), g(0, TOP, -.25), copper); } { const f = side([U1, V0], [U0, V0]); F.rect(f, 0, ROOF - .1, f.l, TOP, .2, box).quad(f(0, TOP, .2), f(f.l, TOP, .2), f(f.l, TOP, 0), f(0, TOP, 0), copper); }
  F.prism(rect(-4, -6, 3.5, 1.5), ROOF - .1, 45.3, box, tar); if (!F.far) { F.prism(rect(5.5, -4, 8.5, -1), ROOF - .1, 43.6, box, box); lathe(F, pt(16, 6), [[.09, ROOF], [.05, 50]], box, { sides: 6 }); }
}

export function base(s) { const a = U1 - GRAN.bays[3][0], b = U1 - GRAN.bays[3][1]; s.solid([[U0, V0], [U1, V0], [U1, V1], [a, V1], [a, V1 - .3], [b, V1 - .3], [b, V1], [U0, V1]].map((q) => pt(...q)), ROOF); s.lamp(...pt((a + b) / 2, V1 + .6), 26, 4, { reach: 7, power: .5, glow: false }); }
export const part = {
  at: [...AT, 32], r: 27,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
