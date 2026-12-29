// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The old post office of 1910 at West Hastings and Granville Street (architect David Ewart), now one of the four buildings of Sinclair Centre:
// a base of rough granite blocks with round arches, tall columns with scrolled capitals, a green copper roof with a row of stone dormers,
// and on the corner two broad round hoods under a clock tower with a copper dome. One of the buildings in sinclair-centre.js.
// Measured in the 2016 federal laser scan: outline, both cornices, roofs, the tower, its dome, lantern and weather vane.
// Compared with photos on Wikimedia Commons of 2007 to 2023 (listed in docs/OLD-BUILDINGS.md) and set against the scan: bays, columns, windows,
// ledges and dormers on both streets, the corner and the tower.
// Estimated: the back towards the glass roofs, the inside behind the windows, how deep things are carved, what the crests show, the lights at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame as frameOf, Front, rnd } from '../../../src/world/front.js';
import { fill, mould, ogive, plan, wall } from '../../../src/world/gothic.js';
import { balustrade, brackets, cartouche, column, console as bracket, lathe, quarry, roll, sash, scrolls, sheet } from '../../../src/world/classical.js';
import { face, hands } from '../../../src/world/clockface.js';
import { round, sheetOn, wash } from '../../../src/world/wash.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

// u along Granville Street towards the harbour, v towards Howe Street. Depths `d` count from the wall of the base, negative is inwards
const { pt, wall: side, rect } = plan(519, 152), U0 = -37.5, U1 = -1.4, V0 = -36.8, V1 = 11.2, FOOT = 17.5;
const lit = (x, y, z) => z > 46.5 ? .012 : 0;
const stone = { c: '#9d9c97', r: .9, finish: FINISH.ashlar, glow: lit }, trim = { c: '#a4a39e', r: .88, glow: lit }, carved = { c: '#9b9a94', r: .93, glow: lit }, rough = { c: '#8a8985', r: .97, finish: FINISH.rough }, block = { c: '#92918c', r: .97 }, plain = { c: '#9c9a94', r: .95, finish: FINISH.ashlar }, dark = { c: '#6b6a62', r: 1 }, moss = { c: '#58584d', r: 1 }, hollow = { c: '#7b7a74', r: 1, glow: lit };
const copper = { c: '#74b29c', r: .66, finish: FINISH.ribs }, patina = { c: '#6fab96', r: .68 }, seam = { c: '#5c9582', r: .7 }, deep = { c: '#3f7060', r: .72 }, frame = { c: '#2f4640', r: .55, m: .1 }, green = { c: '#1f5240', r: .6 }, white = { c: '#eceade', r: .6, glow: .25 };
const panes = ['#30403c', '#39504a', '#26332f', '#4a625a'].map((c) => ({ c, r: .11, m: .12 })), lamp = { c: '#756a52', r: .1, glow: .2 }, shop = [{ c: '#5a5546', r: .1, glow: .19 }, { c: '#4b4a40', r: .1, glow: .16 }], wood = { c: '#5d3f25', r: .5, glow: .04 }, brass = { c: '#a88a4c', r: .35, m: .7 }, bulb = { c: '#fff1d6', r: .3, glow: .8 };
const dial = { c: '#ece6d3', r: .4, glow: .2 }, ink = { c: '#14181a', r: .6 }, iron = { c: '#23282a', r: .5, m: .3 }, tar = { c: '#6f6d68', r: 1 };
const pane = (F, ...k) => F.far ? panes[Math.floor(rnd(...k) * 3)] : rnd(...k, 5) < .16 ? lamp : panes[Math.floor(rnd(...k) * panes.length)];

const BASE = 26.1, LEDGE = 27.02, SHAFT = 28.2, BEAM = 35.9, TOP = 38.42, ROOF = 44.4, OUT = .4, WALL = -1, NICHE = -.62, AXIS = -.46, R = .46, PAIR = OUT + .12, ROWS = [[28.25, 30.4], [32.4, 34.65]];
const LEDGES = [[0, BASE], [.1, 26.16], [.2, 26.5], [.2, 26.6], [.34, 26.74], [.42, 26.8], [.42, 26.95], [.05, LEDGE]], PLINTH = [[.16, 20.12], [.22, 20.16], [.22, 20.3], [.04, 20.46], [0, 20.5]];
const ENTAB = [[-1.14, BEAM], [0, BEAM], [0, 36.3], [.05, 36.33], [.05, 36.78], [.17, 36.98], [.17, 37.06], [.02, 37.1], [.02, 37.46], [.1, 37.5], [.1, 37.88], [.34, 37.92], [.7, 37.96], [.74, 38.14], [.94, 38.24]], DRIP = [[.94, 38.24], [1, 38.32], [0, TOP]];
const H = { f: side([U0, V1], [U0, V0]), end: [0, 8.9, 4.1], corner: [39.3, 48, 43.7], bays: [11.07, 15.41, 19.76, 24.1, 28.44, 32.8, 37.1], cols: [9.45, 13.24, 17.58, 21.93, 26.27, 30.62, 34.95, 38.75] }, G = { f: side([U0, V0], [U1, V0]), end: [27.2, 36.1, 31.65], corner: [0, 8.9, 4.4], bays: [11.2, 15.77, 20.3, 24.9], cols: [9.45, 13.48, 18.05, 22.6, 26.65] };
const at = (o, x, d) => o.f(x, 0, d).slice(0, 2), cut = (F, p) => F.far ? [p[0], ...p.slice(1, -1).filter((q, i) => i % 4 === 0), p.at(-2), p.at(-1)] : p;
const jambs = (F, f, a, b, z0, z1, d0, d1, st) => F.quad(f(a, z0, d1), f(a, z0, d0), f(a, z1, d0), f(a, z1, d1), st).quad(f(b, z0, d0), f(b, z0, d1), f(b, z1, d1), f(b, z1, d0), st);

const bars = (F, f, a, b, lo, hi, d) => sash(F, f, a, b, lo, hi, d, frame);
// a flat stone frame round a window, with a sill
const surround = (F, f, a, b, lo, hi, d) => F.fine(() => { for (const [x0, y0, x1, y1] of [[a - .17, lo, a, hi + .17], [b, lo, b + .17, hi + .17], [a, hi, b, hi + .17]]) F.block(f, x0, y0, x1, y1, d, d + .06, trim, { back: false }); F.block(f, a - .22, lo - .16, b + .22, lo, d, d + .14, trim, { back: false }); });
// two windows above each other in a wall between two piers
function upper(F, f, a, b, m, d, id, w = 1.75) {
  F.grid(f, a, b, LEDGE, BEAM, [m], ROWS, { wall: stone, panes, lit: 0, w, d, deep: .3, id }); ROWS.forEach(([lo, hi], k) => { const p = pane(F, id, k, Math.round(m)); if (!F.far) F.rect(f, m - w / 2, lo, m + w / 2, hi, d - .29, p); bars(F, f, m - w / 2, m + w / 2, lo, hi, d - .29); surround(F, f, m - w / 2, m + w / 2, lo, hi, d); }); if (!F.far) F.block(f, a, 31.7, b, 31.86, d, d + .1, trim, { ends: false, back: false });
}
const CARVE = { trim, carved, hollow }, crest = (F, f, m, z0, z1, w, d, out) => cartouche(F, f, m, z0, z1, w, d, { ...CARVE, out });

// a square pier with a base and a scrolled capital in front of the wall at d0, its face at d1
function pier(F, f, u, d0, d1, w = .9) {
  const a = u - w / 2, b = u + w / 2, o = { under: false, back: false }; if (F.far) return F.block(f, a, SHAFT, b, BEAM, d0, d1, stone, o); F.block(f, a - .16, SHAFT, b + .16, SHAFT + .16, d0, d1 + .16, trim, o).block(f, a - .1, SHAFT + .16, b + .1, SHAFT + .4, d0, d1 + .1, trim, o).block(f, a - .04, SHAFT + .4, b + .04, SHAFT + .5, d0, d1 + .04, trim, o).block(f, a, SHAFT + .5, b, 35.24, d0, d1, trim, { ...o, top: false });
  F.block(f, a - .05, 35.24, b + .05, 35.34, d0, d1 + .05, trim, { back: false }).block(f, a, 35.34, b, 35.8, d0, d1 + .03, trim, { ...o, top: false }).block(f, a - .12, 35.78, b + .12, BEAM, d0, d1 + .12, trim, { back: false }); for (const e of [-1, 1]) roll(F, f, u + e * (w / 2 + .02), 35.57, .22, d1 - .3, d1 + .13, trim, e, { turns: 1.5, n: 10, waist: 1 });
}
const post = (F, f, u, d) => column(F, f, u, d, SHAFT, BEAM, R, trim, { flutes: 0, capital: .66, order: scrolls });
const pedestal = (F, f, a, b, d0, d1) => { F.block(f, a, LEDGE, b, SHAFT, d0, d1, trim, { under: false, back: false }); if (!F.far) F.block(f, a - .06, LEDGE, b + .06, LEDGE + .14, d0, d1 + .06, trim, { under: false, back: false }).block(f, a - .05, SHAFT - .14, b + .05, SHAFT + .005, d0, d1 + .05, trim, { back: false }); };

// the big stones round an arch, the one at the top longer
function stones(F, f, o, d) { if (F.far) return; const n = 9, r0 = o.w, r1 = o.w + .72; for (let i = 0; i < n; i++) { const key = i === 4, g = .018, a = (i + g) / n * Math.PI, b = (i + 1 - g) / n * Math.PI, e = key ? .2 : .07, q = (t, r) => [o.m - Math.cos(t) * r, o.spring + Math.sin(t) * r]; F.shape(f, [q(a, r0), q(a, r1 + (key ? .12 : 0)), q(b, r1 + (key ? .12 : 0)), q(b, r0)], d, d + e, key ? trim : block); } }

// a shop window in an arch of the base
function arch(F, f, o, d, i) {
  const e = d - .62; mould(F, f, o, F.far ? [[0, d], [0, e]] : [[0, d], [0, d - .22], [-.12, d - .26], [-.12, e]], block); F.quad(f(o.m - o.w, o.sill, d), f(o.m + o.w, o.sill, d), f(o.m + o.w, o.sill, e), f(o.m - o.w, o.sill, e), trim); fill(F, f, o, e, shop[i % 2]); stones(F, f, o, d);
  if (!F.far) { F.block(f, o.m - o.w - .1, o.sill - .16, o.m + o.w + .1, o.sill, d, d + .12, trim, { back: false }); const w = o.w - .12; F.bar(f, o.m - w, 23.32, o.m + w, 23.44, e, e + .1, frame); for (const x of [-w, w - .1]) F.bar(f, o.m + x, o.sill, o.m + x + .1, o.spring, e, e + .1, frame); F.bar(f, o.m - w, o.sill, o.m + w, o.sill + .12, e, e + .1, frame); }
}
// The one by the arcade opens on the landing of the stair down to the lower floor (granville-walk.js), 2.6 m below the walk.
// a way in: an arch down to the sidewalk, a porch with steps, and at its back glazed doors
function gate(F, s, f, o, d, z, foot = FOOT) {
  const e = d - 1.9, a = o.m - o.w, b = o.m + o.w, low = { ...o, sill: foot }; mould(F, f, low, F.far ? [[0, d], [0, e]] : [[0, d], [0, d - .3], [-.1, d - .34], [-.1, e]], block); stones(F, f, o, d); F.quad(f(a, z, d), f(b, z, d), f(b, z, e), f(a, z, e), trim).rect(f, a, foot, b, z, d, trim); fill(F, f, { ...o, sill: z }, e, F.far ? shop[0] : wood); if (F.far) return;
  const g = s.height(f(o.m, 0, d + 1).slice(0, 2)), n = Math.max(1, Math.round((z - g) / .17)); for (let k = 1; k < n; k++) F.block(f, a - .12, foot, b + .12, z - k * (z - g) / n, d + (k - 1) * .32, d + k * .32, trim, { under: false, back: false });
  const h = z + 2.35, lights = [[a + .22, o.m - .1], [o.m + .1, b - .22]]; for (const [x0, x1] of lights) F.rect(f, x0, z + .35, x1, h - .15, e + .03, lamp); F.rect(f, a + .22, h + .25, b - .22, o.spring - .1, e + .03, lamp); F.block(f, a, h, b, h + .16, e, e + .16, wood, { back: false }).block(f, o.m - .05, z, o.m + .05, h, e, e + .08, wood, { back: false }); for (const x of [-.16, .11]) F.block(f, o.m + x, z + .8, o.m + x + .05, z + 1.6, e + .06, e + .12, brass, { back: false });
  bracket(F, f, o.m, .5, o.spring + o.w - .15, BASE + .1, d, d + .5, trim);
  const c = f(o.m, 0, d - .95), y = o.spring + .1; lathe(F, c, [[.03, y - .5], [.16, y - .36], [.2, y], [.06, y + .16]], bulb, { sides: 6 }); F.fine(() => s.rod([...c, y + .1], [...c, o.spring + o.w - .15], .02, iron, 4)); if (F.part !== 'fine') s.sparks([[...c.slice(0, 2), y - .2]], { c: '#ffdca8', size: .8, power: .6 });
}

// The street front of one side between the sidewalk and the great cornice
function street(F, s, o, id) {
  const { f, end, corner, bays, cols } = o, land = (x) => s.height(f(x, 0, 1).slice(0, 2)), arches = bays.map((m) => ogive(m, 1.36, 20.58, 23.94, 1.36, 6)), ways = [end, corner].map(([, , m]) => ogive(m, 1.38, 20.58, 23.94, 1.38, 7)), gates = [0, 1];
  const [m0, m1] = o === H ? [end[1], corner[0]] : [corner[1], end[0]]; wall(F, f, m0, m1, 20.4, BASE, arches.map((a) => [a, 0]), rough); arches.forEach((a, i) => arch(F, f, a, 0, i)); quarry(F, f, m0, m1, 20.5, BASE, 0, arches.map((a) => [a.m, a.w, a.sill - .16, a.spring, a.w + .74]), block, { seed: id, row: .43, long: 1.05 });
  [end, corner].forEach(([a, b, m], k) => { const w = ways[k], open = gates.includes(k), x0 = a - (o === G && k ? OUT : 0), x1 = b + (o === H && k ? OUT : 0); wall(F, f, x0, x1, 20.4, BASE, [[open ? { ...w, sill: 20.3 } : w, 0]], rough, OUT); quarry(F, f, x0, x1, 20.5, BASE, OUT, [[w.m, w.w, FOOT, w.spring, w.w + .74]], block, { seed: id + k + 1, row: .43, long: 1.05 }); if (open) { if (o === G && !k) gate(F, s, f, w, OUT, 16.58, 15.2); else gate(F, s, f, w, OUT, land(m) + (k ? .34 : .5)); } else arch(F, f, w, OUT, 7); });
  for (const [x, a, b] of o === H ? [[m0, OUT, 0], [m1, 0, OUT]] : [[m0, OUT, 0], [m1, 0, OUT]]) F.quad(f(x, FOOT, a), f(x, FOOT, b), f(x, BASE, b), f(x, BASE, a), rough);
  // the foot, left open at the doors
  const line = [], gaps = [end, corner].map(([, , m], k) => gates.includes(k) ? [m - 1.38, m + 1.38] : null), run = [[o === H ? 0 : -OUT, o === H ? end[1] : corner[1], OUT, o === H ? 0 : 1], [m0, m1, 0, -1], [o === H ? corner[0] : end[0], o === H ? 48 + OUT : 36.1, OUT, o === H ? 1 : 0]]; for (const [a, b, d, k] of run) { const g = k >= 0 && gaps[k]; line.push(...(g ? [[a, g[0], d], [g[1], b, d]] : [[a, b, d]])); }
  for (const [a, b, d] of line) { F.rect(f, a, FOOT, b, 20.12, d + .16, rough); F.cornice([at(o, a, d), at(o, b, d)], PLINTH, trim, { closed: false }); if (!F.far) for (const [x, p, q] of [[a, d, d + .16], [b, d + .16, d]]) F.quad(f(x, FOOT, p), f(x, FOOT, q), f(x, 20.3, q), f(x, 20.3, p), block); }
  // columns, the wall behind them and the balustrade between their feet
  const x = [m0, ...cols, m1]; bays.forEach((m, i) => upper(F, f, i ? cols[i] : m0, i < bays.length - 1 ? cols[i + 1] : m1, m, WALL, id + i)); for (const m of cols) { pedestal(F, f, m - .66, m + .66, WALL, .07); post(F, f, m, AXIS); if (!F.far) F.block(f, m - .4, SHAFT, m + .4, BEAM, WALL, WALL + .16, stone, { under: false, top: false, back: false }); } F.quad(f(m0, LEDGE + .01, .1), f(m1, LEDGE + .01, .1), f(m1, LEDGE + .01, WALL), f(m0, LEDGE + .01, WALL), trim);
  for (let i = 0; i < cols.length - 1; i++) balustrade(F, f, cols[i] + .66, cols[i + 1] - .66, LEDGE, 27.86, -.16, trim, { t: .34, every: .34 });
  // both ends: a pair of columns on either side of one window
  [end, corner].forEach(([a, b, m], k) => {
    upper(F, f, a, b, m, NICHE, id + 20 + k); for (const [p, x0, x1] of [[a, WALL, NICHE], [b, NICHE, WALL]]) if (p > 1 && p < f.l - 1) F.quad(f(p, LEDGE, x0), f(p, LEDGE, x1), f(p, BEAM, x1), f(p, BEAM, x0), stone); F.quad(f(a, LEDGE + .01, OUT + .1), f(b, LEDGE + .01, OUT + .1), f(b, LEDGE + .01, NICHE), f(a, LEDGE + .01, NICHE), trim);
    for (const e of [-1, 1]) { const p = m + e * 1.4, q = m + e * 3.98; pedestal(F, f, Math.min(p, q), Math.max(p, q), NICHE, OUT + .1); post(F, f, m + e * 2.02, OUT - .5); pier(F, f, m + e * 3.38, NICHE, OUT - .02); } balustrade(F, f, m - 1.4, m + 1.4, LEDGE, 27.86, .1, trim, { t: .34, every: .34 });
  });
  if (o === G) F.block(f, f.l - .16, LEDGE, f.l - .005, BEAM, NICHE, OUT, stone, { back: false, top: false, under: false });      // the last pier closes the row of columns towards the court
  F.fine(() => { for (const [a, b, d] of o === H ? [[0, 8.9, OUT], [8.9, 39.7, 0], [39.7, 42.2, PAIR], [45.2, 47.7, PAIR]] : [[27.2, 36.1, OUT], [8.4, 27.2, 0], [.4, 2.9, PAIR], [5.9, 8.4, PAIR]]) brackets(F, f, a + .05, b - .05, 37.56, 37.86, d + .1, d + .27, trim, { every: .36, w: .2 }); });
}

// The attic over the outer end of each front: a window under a carved gable, a crown block on top
function attic(F, o, id) {
  const { f, end: [a, b, m] } = o, d = OUT - .3, back = -3, w = .98; F.hole(f, a, TOP, b, 43.1, [m - w, 39.3, m + w, 41.5], .32, { wall: stone, pane: pane(F, id, 3), d }); bars(F, f, m - w, m + w, 39.3, 41.5, d - .32);
  F.quad(f(a, TOP, back), f(a, TOP, d), f(a, 43.4, d), f(a, 43.4, back), stone).quad(f(b, TOP, d), f(b, TOP, back), f(b, 43.4, back), f(b, 43.4, d), stone).quad(f(a, 43.4, d), f(b, 43.4, d), f(b, 43.4, back), f(a, 43.4, back), trim); F.quad(f(b, TOP, back), f(a, TOP, back), f(a, 43.4, back), f(b, 43.4, back), stone);
  F.cornice([at(o, a, back), at(o, a, d), at(o, b, d), at(o, b, back)], F.far ? [[0, 42.9], [.3, 43.15], [0, 43.42]] : [[0, 42.75], [.08, 42.8], [.08, 42.95], [.3, 43.1], [.36, 43.3], [.36, 43.36], [0, 43.42]], trim, { closed: false }); if (!F.far) F.cornice([at(o, a, back), at(o, a, d), at(o, b, d), at(o, b, back)], [[.12, TOP], [.12, 39.1], [0, 39.2]], trim, { closed: false });
  for (const e of [-1, 1]) { const x = m + e * 1.4; F.block(f, x - .3, TOP, x + .3, 41.75, d, d + .28, trim, { under: false, back: false }); if (!F.far) F.block(f, x - .38, 41.45, x + .38, 41.6, d, d + .36, trim, { back: false }); }
  const g = [[m - 2.05, 41.75], [m + 2.05, 41.75], [m + 2.05, 42.1], [m, 44.1], [m - 2.05, 42.1]]; F.shape(f, [[m - 1.75, 41.75], [m + 1.75, 41.75], [m + 1.75, 42.15], [m, 43.75], [m - 1.75, 42.15]], d, d + .34, stone); if (!F.far) { F.block(f, m - 1.95, 41.72, m + 1.95, 41.95, d, d + .5, trim, { back: false }); for (const e of [-1, 1]) F.shape(f, [[m, 44.12], [m, 43.72], [m + e * 1.95, 41.95], [m + e * 2.12, 41.95], [m + e * 2.12, 42.18]], d + .3, d + .62, trim); crest(F, f, m, 41.98, 43.4, 1.5, d + .34, .16); }
  F.block(f, m - 1.25, 43.4, m + 1.25, 44.7, -1, d - .05, trim, { back: true, under: false }); if (!F.far) { F.shape(f, [[m - 1.35, 44.7], [m + 1.35, 44.7], [m + .9, 45.05], [m, 45.2], [m - .9, 45.05]], -1.05, d + .05, trim); F.quad(f(m + 1.35, 44.7, -1.05), f(m - 1.35, 44.7, -1.05), f(m - .9, 45.05, -1.05), f(m + .9, 45.05, -1.05), trim); for (const e of [-1, 1]) roll(F, f, m + e * 1.25, 43.85, .42, -.8, d + .06, trim, e, { turns: 1.5, n: 10 }); crest(F, f, m, 43.65, 44.6, 1.3, d - .05, .08); }
}

// A dormer on the copper roof: a window between two small piers under a round hood, and behind it a little copper vault
function dormer(F, f, m, id) {
  const d = -.32, w = .6, back = -1.75; F.hole(f, m - 1.3, TOP, m + 1.3, 41.85, [m - w, 39.2, m + w, 40.95], .22, { wall: stone, pane: pane(F, id, 9), d }); bars(F, f, m - w, m + w, 39.2, 40.95, d - .22);
  for (const [x, p, q] of [[m - 1.3, back, d], [m + 1.3, d, back]]) { const top = (y) => y === back ? -2.17 : y, low = (y) => y === back ? -.95 : y; F.quad(f(x, TOP, low(p)), f(x, TOP, low(q)), f(x, 41.85, top(q)), f(x, 41.85, top(p)), stone); }
  for (const e of [-1, 1]) { const x = m + e * .97; F.block(f, x - .23, TOP, x + .23, 41.5, d, d + .24, trim, { under: false, back: false }); if (!F.far) F.block(f, x - .3, 41.5, x + .3, 41.92, d, d + .36, trim, { back: false }); }
  const n = F.far ? 4 : 10, W = 1.42, h = 1.15, p = (i, k, e) => { const t = i / n * Math.PI; return f(m - Math.cos(t) * W * k, 41.85 + Math.sin(t) * h * k, e); }, deepAt = (z) => -.95 - (z - 38.6) * .37; for (let i = 0; i < n; i++) { const za = p(i, 1, 0)[2], zb = p(i + 1, 1, 0)[2]; F.quad(p(i, 1, d + .42), p(i + 1, 1, d + .42), p(i + 1, 1, deepAt(zb) - .1), p(i, 1, deepAt(za) - .1), patina).tri(f(m, 41.85, d + .02), p(i + 1, .8, d + .02), p(i, .8, d + .02), carved).quad(p(i, 1, d + .42), p(i, .78, d + .42), p(i + 1, .78, d + .42), p(i + 1, 1, d + .42), trim); if (!F.far) F.quad(p(i, .78, d + .42), p(i, .78, d), p(i + 1, .78, d), p(i + 1, .78, d + .42), trim); }
  F.fine(() => { for (let i = 0; i < 5; i++) { const t = (i + .5) / 5 * Math.PI, c = (r, q) => [m - Math.cos(t + q) * r * W, 41.95 + Math.sin(t + q) * r * h]; F.shape(f, [c(.14, 0), c(.5, -.22), c(.66, 0), c(.5, .22)], d + .02, d + .14, trim); } roll(F, f, m, 43.05, .14, d + .1, d + .5, trim, 1, { turns: 1, n: 8 }); });
}
// the copper roof with its dormers along one street, and the stone rail between them
function mansard(F, o, id) {
  const { f, bays, end } = o, [a, b] = o === H ? [end[1], 39.5] : [8.5, end[0]]; F.quad(f(a, 38.6, -.95), f(b, 38.6, -.95), f(b, ROOF, -3.1), f(a, ROOF, -3.1), copper).quad(f(a, TOP, 0), f(b, TOP, 0), f(b, TOP, -1), f(a, TOP, -1), dark).rect(f, a, TOP - .02, b, 38.62, -.95, dark); bays.forEach((m, i) => dormer(F, f, m, id + i));
  const x = [a, ...bays.flatMap((m) => [m - 1.3, m + 1.3]), b]; for (let i = 0; i < x.length; i += 2) if (x[i + 1] - x[i] > .5) balustrade(F, f, x[i], x[i + 1], 38.42, 40.1, -.5, trim, { t: .3, every: .33 }); if (F.far) return;
  F.block(f, a, ROOF - .12, b, ROOF + .14, -3.3, -3, patina, { back: true, ends: false }); F.fine(() => { for (let i = 0; i < bays.length; i++) { const m = bays[i]; F.shape(f, [[m - .3, ROOF + .1], [m + .3, ROOF + .1], [m + .14, ROOF + .3], [m, ROOF + .62], [m - .14, ROOF + .3]], -3.2, -2.95, patina); } });
}

// The corner: over every pair of columns the beam stands forward, and a broad round hood spans both, open to a carved crest
function hood(F, o) {
  const { f, corner: [, , m] } = o, n = F.far ? 6 : 16, w = 4.5, foot = 38, rise = 2.35, rr = (w * w + rise * rise) / (2 * rise), a = Math.asin(w / rr), front = 1.58, p = (i, k, d) => { const t = -a + i / n * 2 * a; return f(m + Math.sin(t) * (rr - k), foot + rise - rr + Math.cos(t) * (rr - k), d); }, inner = Array.from({ length: n + 1 }, (_, i) => { const q = -a + i / n * 2 * a; return [m + Math.sin(q) * (rr - .3), Math.max(foot, foot + rise - rr + Math.cos(q) * (rr - .3))]; });
  sheet(F, f, [[m - 4.1, BEAM], [m + 4.1, BEAM], ...inner.filter(([x]) => Math.abs(x - m) < 4.1).reverse()], NICHE - .02, stone);
  for (let i = 0; i < n; i++) { F.quad(p(i, 0, front), p(i + 1, 0, front), p(i + 1, 0, -.3), p(i, 0, -.3), moss).quad(p(i, .3, front - .1), p(i, .3, NICHE), p(i + 1, .3, NICHE), p(i + 1, .3, front - .1), hollow); for (const [k0, k1, d] of F.far ? [[0, .3, front]] : [[0, .12, front], [.12, .22, front - .07], [.22, .4, front - .14]]) F.quad(p(i, k0, d), p(i, k1, d), p(i + 1, k1, d), p(i + 1, k0, d), trim); if (!F.far) F.quad(p(i, .12, front), p(i, .12, front - .07), p(i + 1, .12, front - .07), p(i + 1, .12, front), trim).quad(p(i, .22, front - .07), p(i, .22, front - .14), p(i + 1, .22, front - .14), p(i + 1, .22, front - .07), trim); }
  for (const [i, s] of [[0, 1], [n, -1]]) { const q = [p(i, .4, NICHE), p(i, .4, front - .14), p(i, 0, front), p(i, 0, -.3)]; F.quad(...(s > 0 ? q : q.reverse()), trim); }
  crest(F, f, m, 36.05, 38.25, 2.2, NICHE - .02, .34);
  // urns on posts over both ends
  for (const e of [-1, 1]) { const x = m + e * 3.3, d = .62, c = f(x, 0, d); F.block(f, x - .52, 38.4, x + .52, 40.55, d - .52, d + .52, trim, { back: true, under: false }); if (!F.far) F.block(f, x - .62, 40.34, x + .62, 40.55, d - .62, d + .62, trim, { back: true }); lathe(F, c, F.far ? [[.35, 40.55], [.72, 41.45], [.1, 42.3]] : [[.42, 40.55], [.42, 40.63], [.18, 40.72], [.2, 40.84], [.5, 41], [.7, 41.3], [.72, 41.48], [.8, 41.55], [.8, 41.66], [.62, 41.76], [.4, 41.92], [.2, 42], [.32, 42.12], [.34, 42.26], [.22, 42.42], [.01, 42.48]], trim, { sides: 14 }); F.fine(() => { for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2, g = (R, z, o) => [c[0] + Math.cos(t + o) * R, c[1] + Math.sin(t + o) * R, z]; F.quad(g(.54, 41, -.07), g(.54, 41, .07), g(.76, 41.42, .1), g(.76, 41.42, -.1), carved); } }); }
}

const C = [-32.95, -32.75], TW = 3.95, CLOCK = 50.1, DIAL = 1.42, HALF = 3.42, sq = (h) => rect(C[0] - h, C[1] - h, C[0] + h, C[1] + h), faces = (h) => { const p = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [C[0] + a, C[1] + b]); return p.map((a, i) => side(a, p[(i + 1) % 4])); };
// an outline round the tower whose corners stand forward: `h` half its width there, `w` how wide the corners are, `e` how far the middle lies back
const stepped = (h, w, e) => faces(h).flatMap((f) => [f(0, 0, 0), f(w, 0, 0), f(w, 0, -e), f(2 * h - w, 0, -e), f(2 * h - w, 0, 0)]).map((p) => p.slice(0, 2)).filter((p, i, l) => { const q = l[(i + l.length - 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .01; });

function tower(F, s) {
  // the storey with two windows on each side
  faces(TW).forEach((f, k) => {
    const L = 2 * TW, a = 1.95, b = L - a, e = -.32; for (const [x0, x1] of [[0, a], [b, L]]) F.rect(f, x0, 38.2, x1, 45.8, 0, stone); jambs(F, f, a, b, 38.2, 45.8, e, 0, stone); F.grid(f, a, b, 38.2, 45.8, [TW - .87, TW + .87], [[42.35, 44.8]], { wall: stone, panes, lit: 0, w: 1.12, d: e, deep: .3, id: k }); if (F.far) return;
    for (const m of [TW - .87, TW + .87]) { F.rect(f, m - .56, 42.35, m + .56, 44.8, e - .29, pane(F, k, 77, Math.round(m))); bars(F, f, m - .56, m + .56, 42.35, 44.8, e - .29); } for (const m of [TW - 1.72, TW, TW + 1.72]) F.block(f, m - .2, 42.3, m + .2, 45, e, e + .16, trim, { under: false, back: false }).block(f, m - .26, 45, m + .26, 45.16, e, e + .24, trim, { back: false }); F.block(f, a, 42.2, b, 42.34, e, e + .3, trim, { ends: false, back: false });
    for (const m of [a / 2, L - a / 2]) { F.fine(() => F.block(f, m - .62, 43.55, m + .62, 45.12, 0, .06, trim, { back: false })); crest(F, f, m, 43.64, 45.03, 1.08, .06, .13); }
  });
  F.cornice(sq(TW), F.far ? [[0, 41.7], [.28, 42], [0, 42.3]] : [[0, 41.7], [.12, 41.76], [.28, 41.98], [.28, 42.14], [0, 42.28]], trim); F.cornice(stepped(TW, 1.95, .32), F.far ? [[0, 45.6], [.5, 46.3], [0, 46.65]] : [[0, 45.3], [.05, 45.33], [.05, 45.5], [.12, 45.56], [.12, 45.86], [.3, 45.92], [.44, 46.02], [.46, 46.2], [.56, 46.34], [.56, 46.44], [0, 46.6]], trim); F.flat(sq(TW).map((p) => [...p, 46.6]), trim); if (!F.far) F.cornice(stepped(TW, 1.95, .32), [[.56, 46.36], [.58, 46.45], [0, 46.62]], moss);
  F.fine(() => { for (const f of faces(TW)) for (const [a, b, d] of [[0, 1.95, 0], [1.95, 5.95, -.32], [5.95, 7.9, 0]]) brackets(F, f, a, b, 45.6, 45.84, d + .12, d + .26, trim, { every: .3, w: .17 }); });
  // the storey with the dials: a round moulding rises over each into the dome
  const h = HALF, r = DIAL, rim = 1.92, n = F.far ? 12 : 32; faces(h).forEach((f, k) => {
    const up = 50.2, t0 = Math.asin((up - CLOCK) / rim), arc = Array.from({ length: 13 }, (_, i) => { const t = t0 + i / 12 * (Math.PI - 2 * t0); return [h + Math.cos(t) * rim, CLOCK + Math.sin(t) * rim]; }); sheet(F, f, [[0, 46.6], [2 * h, 46.6], [2 * h, up], ...arc, [0, up]], 0, stone);
    for (let i = 0; i < 12; i++) F.quad(f(...arc[i + 1], .2), f(...arc[i], .2), f(...arc[i], -2.2), f(...arc[i + 1], -2.2), patina);
    const p = (i, [q, d]) => { const t = i / n * Math.PI * 2; return f(h + Math.cos(t) * q, CLOCK + Math.sin(t) * q, d); }, P = F.far ? [[rim, 0], [rim, .2], [r, .05]] : [[rim, 0], [rim, .2], [1.8, .28], [1.68, .2], [1.6, .22], [1.52, .18], [r, .05]]; for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) F.quad(p(i, P[j]), p(i + 1, P[j]), p(i + 1, P[j + 1]), p(i, P[j + 1]), j % 5 === 4 ? iron : trim);
    face(F, f, h, CLOCK, r, .05, { dial, ink }); if (!F.far) F.block(f, 1.12, 46.6, 2 * h - 1.12, 47.05, 0, .14, trim, { ends: false, under: false, back: false });
    for (const [a, b, m] of [[-.33, 1.12, .4], [2 * h - 1.12, 2 * h + .33, 2 * h - .4]]) { F.rect(f, a, 46.6, b, 50.3, .33, stone); const e = a > 0 ? a : b; F.quad(...(a > 0 ? [f(e, 46.6, 0), f(e, 46.6, .33), f(e, 50.3, .33), f(e, 50.3, 0)] : [f(e, 46.6, .33), f(e, 46.6, 0), f(e, 50.3, 0), f(e, 50.3, .33)]), stone); if (F.far) continue; F.fine(() => F.block(f, m - .5, 47.95, m + .5, 49.72, .33, .39, trim, { back: false })); crest(F, f, m, 48.05, 49.62, .84, .39, .12);
      F.fine(() => { const q = (i, R, d) => { const t = i / 8 * Math.PI; return f(m - Math.cos(t) * R, 50.35 + Math.sin(t) * R, d); }; for (let i = 0; i < 8; i++) F.quad(q(i, .8, .45), q(i, .58, .45), q(i + 1, .58, .45), q(i + 1, .8, .45), trim).quad(q(i, .8, .45), q(i + 1, .8, .45), q(i + 1, .8, -.2), q(i, .8, -.2), trim).quad(q(i, .58, .45), q(i, .58, .2), q(i + 1, .58, .2), q(i + 1, .58, .45), trim).tri(f(m, 50.35, .2), q(i + 1, .6, .2), q(i, .6, .2), carved); for (let i = 0; i < 5; i++) { const t = (i + .5) / 5 * Math.PI, g = (R, o) => [m - Math.cos(t + o) * R, 50.38 + Math.sin(t + o) * R]; F.shape(f, [g(.1, 0), g(.42, -.24), g(.52, 0), g(.42, .24)], .2, .28, trim); } }); }
  });
  for (const x of [-1, 1]) for (const y of [-1, 1]) { const q = 3, w = .75, a = C[0] + x * q, b = C[1] + y * q, c = pt(a, b), box = rect(a - w, b - w, a + w, b + w); F.prism(box, 46.62, 50.3, stone, trim); F.cornice(box, F.far ? [[0, 49.9], [.14, 50.2], [0, 50.32]] : [[0, 49.75], [.08, 49.8], [.08, 49.95], [.24, 50.08], [.24, 50.33], [0, 50.33]], trim); if (!F.far) F.cornice(box, [[.1, 46.6], [.1, 47.35], [0, 47.5]], trim);
    lathe(F, c, F.far ? [[.78, 50.3], [.66, 51], [.1, 51.7], [.02, 52.9]] : [[.8, 50.32], [.82, 50.55], [.76, 50.95], [.6, 51.3], [.36, 51.52], [.19, 51.64], [.17, 51.76], [.3, 51.88], [.1, 52.02], [.1, 52.2], [.24, 52.34], [.24, 52.48], [.09, 52.64], [.12, 52.78], [.01, 52.92]], patina, { sides: 14 }); }
  // dome, lantern and weather vane
  const c = pt(...C), D = [[3.4, 50.2], [3.4, 52], [3.36, 52.8], [3.22, 53.6], [2.98, 54.4], [2.64, 55.2], [2.26, 55.9], [1.86, 56.5], [1.48, 57], [1.32, 57.4], [1.3, 57.7]], N = F.far ? 8 : 32, turn = Math.PI / 4; for (let k = 0; k < D.length - 1; k += F.far ? 2 : 1) { const [p, q] = [D[k], D[Math.min(D.length - 1, k + (F.far ? 2 : 1))]], e = ([R, z], i) => { const t = turn + i / N * Math.PI * 2; return [c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R, z]; }; for (let i = 0; i < N; i++) F.quad(e(p, i), e(p, i + 1), e(q, i + 1), e(q, i), patina); }
  F.fine(() => { for (let i = 0; i < 24; i++) for (let k = 0; k < D.length - 1; k++) { const g = ([R, z], w, o) => { const t = i / 24 * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); return [c[0] + x * (R + o) - y * w, c[1] + y * (R + o) + x * w, z + o * .4]; }, [p, q] = [D[k], D[k + 1]]; F.quad(g(p, -.035, .06), g(p, .035, .06), g(q, .035, .06), g(q, -.035, .06), seam).quad(g(p, .035, .06), g(p, .05, 0), g(q, .05, 0), g(q, .035, .06), seam).quad(g(p, -.05, 0), g(p, -.035, .06), g(q, -.035, .06), g(q, -.05, 0), seam); } });
  const eight = (l, st) => lathe(F, c, l, st, { sides: 8, turn: turn / 2 }); eight(F.far ? [[1.3, 57.5], [1.85, 58.2], [1.4, 58.4]] : [[1.34, 57.5], [1.4, 57.7], [1.52, 57.76], [1.78, 58.02], [1.85, 58.08], [1.85, 58.24], [1.5, 58.34], [1.4, 58.4], [0, 58.4]], deep); eight(F.far ? [[1.36, 60.2], [1.85, 60.7], [1.8, 60.95], [.9, 61.9], [.2, 62.4], [.05, 63.3]] : [[1, 60.3], [1.36, 60.3], [1.36, 60.42], [1.44, 60.48], [1.74, 60.62], [1.85, 60.72], [1.85, 60.88]], deep); if (F.far) { eight([[.95, 57.9], [.95, 60.2]], dark); return; } eight([[1.85, 60.88], [1.66, 61], [1.32, 61.36], [1.04, 61.78], [.7, 62.08], [.26, 62.32]], patina);
  const ring8 = Array.from({ length: 8 }, (_, i) => { const t = turn / 2 + i * turn; return [c[0] + Math.cos(t) * 1.28, c[1] + Math.sin(t) * 1.28]; }); for (let i = 0; i < 8; i++) { const g = frameOf(ring8[i], ring8[(i + 1) % 8]), m = g.l / 2, o = ogive(m, .27, 58.55, 59.75, .27, 4); wall(F, g, 0, g.l, 58.3, 60.35, [[o, 0]], deep); mould(F, g, o, [[0, 0], [0, -.24]], deep); const b = frameOf(ring8[(i + 1) % 8], ring8[i]); wall(F, b, .1, b.l - .1, 58.3, 60.35, [[o, 0]], deep, -.24); F.quad(g(m - .27, 58.55, 0), g(m + .27, 58.55, 0), g(m + .27, 58.55, -.24), g(m - .27, 58.55, -.24), deep); lathe(F, ring8[i], [[.17, 58.36], [.17, 58.5], [.1, 58.56], [.1, 59.95], [.18, 60.1], [.18, 60.32]], patina, { sides: 6 }); }
  lathe(F, c, [[.26, 62.3], [.34, 62.44], [.16, 62.56], [.16, 62.7], [.32, 62.86], [.34, 63], [.2, 63.16], [.05, 63.34], [.04, 64.4]], deep, { sides: 10 }); lathe(F, c, [[.02, 64.38], [.17, 64.5], [.2, 64.6], [.17, 64.72], [.02, 64.82]], deep, { sides: 10 }); s.rod([...c, 64.7], [...c, 66.1], .025, iron, 5);
  // the vane is a ship under sail over the four points of the compass, which follow the real north
  F.fine(() => { const X = (a) => (u, z, d = 0) => [c[0] + Math.cos(a) * u + Math.sin(a) * d, c[1] + Math.sin(a) * u - Math.cos(a) * d, z]; for (const [a, l] of [[0, 'E'], [Math.PI / 2, 'N'], [Math.PI, 'W'], [-Math.PI / 2, 'S']]) { s.rod([...c, 65.2], X(a)(.62, 65.2), .016, iron, 4); const f = X(l === 'N' || l === 'S' ? 0 : Math.PI / 2), o = X(a)(.74, 0); letters(F, (u, z, d) => { const p = f(u, z, d); return [p[0] - c[0] + o[0], p[1] - c[1] + o[1], z]; }, l, -.09, 65.08, .24, 0, iron, 1.6); }
    const f = X(.5), S = [[[-.55, 65.96], [-.42, 65.8], [.42, 65.8], [.62, 66.02], [.2, 65.94]], [[-.36, 66], [-.02, 66], [-.02, 66.5], [-.3, 66.36]], [[.02, 65.98], [.3, 66], [.24, 66.34], [.02, 66.56]], [[.32, 66.02], [.58, 66.06], [.28, 66.4]]]; for (const p of S) for (const [d, e] of [[.02, 1], [-.02, -1]]) { const g = (u, z, o) => f(u, z, o); if (e > 0) sheet(F, g, p, d, iron); else sheet(F, (u, z, o) => f(-u, z, o), p.map(([x, y]) => [-x, y]), d, iron); } });
}

function draw(F, s) {
  street(F, s, H, 100); street(F, s, G, 200); const P = (...l) => l.map(([o, x, d]) => at(o, x, d)), ring = P([H, 0, OUT], [H, 8.9, OUT], [H, 8.9, 0], [H, 39.3, 0], [H, 39.3, OUT], [H, 48 + OUT, OUT], [G, 8.9, OUT], [G, 8.9, 0], [G, 27.2, 0], [G, 27.2, OUT]);
  F.cornice([...ring, pt(U1, V0 - OUT), pt(U1, V1)], cut(F, LEDGES), trim, { closed: false }); for (const l of [P([H, 0, OUT], [H, 8.9, OUT], [H, 8.9, 0], [H, 39.72, 0], [H, 39.72, PAIR], [H, 42.24, PAIR], [H, 42.24, NICHE]), P([H, 45.16, NICHE], [H, 45.16, PAIR], [H, 47.68, PAIR], [H, 47.68, 0], [H, 48, 0], [G, .42, 0], [G, .42, PAIR], [G, 2.94, PAIR], [G, 2.94, NICHE]), [...P([G, 5.86, NICHE], [G, 5.86, PAIR], [G, 8.38, PAIR], [G, 8.38, 0], [G, 27.2, 0], [G, 27.2, OUT]), pt(U1, V0 - OUT), pt(U1, V1)]]) F.cornice(l, cut(F, ENTAB), trim, { closed: false }).cornice(l, DRIP, moss, { closed: false });
  // the narrow pier where both fronts meet
  F.rect(H.f, 47.2, LEDGE, 48, 41, 0, stone).rect(G.f, 0, LEDGE, .8, 41, 0, stone); F.quad(H.f(47.2, LEDGE, NICHE), H.f(47.2, LEDGE, 0), H.f(47.2, BEAM, 0), H.f(47.2, BEAM, NICHE), stone).quad(G.f(.8, LEDGE, 0), G.f(.8, LEDGE, NICHE), G.f(.8, BEAM, NICHE), G.f(.8, BEAM, 0), stone); F.flat([pt(U0, V0), pt(U0 + .8, V0), pt(U0 + .8, V0 + .8), pt(U0, V0 + .8)].map((p) => [...p, 41]), trim);
  for (const o of [H, G]) { hood(F, o); attic(F, o, o === H ? 31 : 32); mansard(F, o, o === H ? 300 : 400); const [a, b] = o.corner, f = o.f; F.quad(f(a, TOP, .3), f(b, TOP, .3), f(b, TOP, -.4), f(a, TOP, -.4), dark); }
  tower(F, s);
  // the sign over the way into the shops on Hastings Street
  { const f = H.f, m = 4.1, z = 22.72, d = OUT; F.block(f, m - 2.1, z, m + 2.1, z + .62, d, d + 1.35, green, { back: false }); if (!F.far) { F.block(f, m - 2.16, z + .56, m + 2.16, z + .68, d, d + 1.41, green, { back: false }).block(f, m - 2.16, z - .05, m + 2.16, z + .04, d, d + 1.41, green, { back: false }); const t = 'SHOPS & FOOD HALL', h = .24; F.fine(() => letters(F, f, t, m - textWidth(t, h) / 2, z + .19, h, d + 1.37, white, 1.2)); F.fine(() => { for (const x of [-1.7, 1.7]) s.rod(f(m + x, z + .6, d + 1.2), f(m + x, z + 2.6, d), .02, iron, 4); }); for (const x of [-1.2, 0, 1.2]) F.quad(f(m + x - .1, z - .055, d + .6), f(m + x + .1, z - .055, d + .6), f(m + x + .1, z - .055, d + .8), f(m + x - .1, z - .055, d + .8), bulb); } if (F.part !== 'fine') s.sparks([f(m, z - .15, d + .7)], { c: '#ffe3b8', size: .8, power: .7 }); }
  // the back towards the glass roofs of the centre, a round light well in the roof, and the wall against the neighbour
  { const f = side([U1, V0 - OUT], [U1, V1]), k = OUT - V0, cols = [2.4, 6.8, 11.2, 15.6, 30.2, 34.6, 39, 43.4].map((x) => x + .4); F.rect(f, 0, FOOT, f.l, BASE, 0, rough).grid(f, 0, f.l, LEDGE, BEAM, cols, ROWS, { wall: rough, panes, lit: .16, w: 1.5, deep: .25, id: 55, rail: F.far ? null : frame }); const a = k - 18, b = k - 9, slope = (x0, x1) => F.quad(f(x0, 38.6, -.95), f(x1, 38.6, -.95), f(x1, ROOF, -3.1), f(x0, ROOF, -3.1), copper).rect(f, x0, TOP - .02, x1, 38.62, -.95, dark).quad(f(x0, TOP, 0), f(x1, TOP, 0), f(x1, TOP, -1), f(x0, TOP, -1), dark); slope(3.4, a); slope(b, f.l);
    const g = side([U0, V1], [U0 + .001, V1]); void g; const e = side([U1, V1], [U0, V1]); sheet(F, e, [[0, 25], [e.l, 25], [e.l, 43.4], [e.l - 3, 43.4], [e.l - 3.1, ROOF], [3.1, ROOF], [.95, 38.6], [0, 38.4]], 0, plain);
    const n = F.far ? 5 : 12, w = 4.5, mu = -9.5, mv = -13.5, bow = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI / 2 + i / n * Math.PI; return [mu + Math.cos(t) * w, mv + Math.sin(t) * w]; }), hall = [[U1 - 3.1, mv + w], ...bow, [U1 - 3.1, mv - w]];
    for (let i = 0; i < hall.length - 1; i++) F.rect(side(hall[i + 1], hall[i]), 0, 37.1, side(hall[i], hall[i + 1]).l, ROOF, 0, plain); for (const [p, q, r] of [[[U1 - 3.1, mv - w], [U1, mv - w], 0], [[U1, mv + w], [U1 - 3.1, mv + w], 1]]) { const y = side(p, q); sheet(F, y, [[0, 37.1], [3.1, 37.1], ...(r ? [[3.1, ROOF], [.95, 38.6], [0, TOP]] : [[3.1, TOP], [2.15, 38.6], [0, ROOF]])], 0, plain); }
    F.flat([...hall, [U1, mv - w], [U1, mv + w]].map((p) => [...pt(...p), 37.15]), panes[1]); F.flat([[U0 + 3.1, V0 + 3.1], [U1 - 3.1, V0 + 3.1], ...[...hall].reverse(), [U1 - 3.1, V1], [U0 + 3.1, V1]].map((p) => [...pt(...p), ROOF]), tar); F.flat([[U0, V1], [U0 + 3.1, V1], [U0 + 3.1, V1 - 8.9], [U0, V1 - 8.9]].map((p) => [...pt(...p), 43.38]), tar); }
  for (const [a, b, c, d] of [[-30, .5, -10.4, 9.2], [-30, -24, -19.8, -3.9], [-19.8, -16.6, -15, -10.4]]) F.prism(rect(a, b, c, d), ROOF - .1, 46.1, plain, tar);
}

// The lamps at night, as on a photo of 2007: amber ones behind the stone rails light the lower windows and the feet of the columns, white ones stand round the dials
function lights(s) {
  const l = [], amber = '#ff9a1c', white = '#fff0d0', bay = (f, m, a, b, wall, rail, cols) => {
    const lamps = [-.62, .62].map((e) => ({ at: f(m + e, LEDGE + .35, wall + .5), c: amber, power: .5 })), w = .875, [lo, hi] = ROWS[0], put = (u0, z0, u1, z1, nu, nv, d = wall + .075) => l.push([sheetOn(f, u0, z0, u1, z1, d), nu, nv, lamps]);
    put(a, LEDGE + .05, m - w, 31.6, 2, 8); put(m + w, LEDGE + .05, b, 31.6, 2, 8); put(m - w, LEDGE + .05, m + w, lo, 5, 3); put(m - w, hi, m + w, 31.6, 4, 2); put(m - w, lo, m + w, hi, 4, 4, wall - .17);
    l.push([(p, q) => f(m - w + .01, lo + (hi - lo) * q, wall - .28 * (1 - p)), 1, 4, lamps], [(p, q) => f(m + w - .01, lo + (hi - lo) * q, wall - .28 * p), 1, 4, lamps]); for (const [u, d] of cols) l.push([round(f(u, 0, d), .475, SHAFT + .45, 33.5), 10, 7, lamps]);
  };
  for (const { f, bays, cols, end, corner } of [H, G]) { bays.forEach((m, i) => bay(f, m, (i ? cols[i] : m - 1.6) + .5, (cols[i + 1] ?? m + 1.6) - .5, WALL, 0, [[cols[i], AXIS], [cols[i + 1], AXIS]].filter(([u]) => u))); for (const [, , m] of [end, corner]) bay(f, m, m - 1.5, m + 1.5, NICHE, 0, [[m - 2.02, OUT - .5], [m + 2.02, OUT - .5]]); }
  for (const f of faces(HALF)) { const at = (u, d) => ({ at: f(u, 46.85, d), c: white, power: .34 }), lamps = [at(.4, .95), at(HALF, .8), at(2 * HALF - .4, .95)]; l.push([sheetOn(f, 1.12, 47.05, 2 * HALF - 1.12, 50, .03), 6, 5, lamps], [sheetOn(f, -.33, 46.65, 1.12, 50.3, .4), 3, 6, lamps], [sheetOn(f, 2 * HALF - 1.12, 46.65, 2 * HALF + .33, 50.3, .4), 3, 6, lamps]); }
  const c = pt(...C), turn = Math.PI / 8, gold = Array.from({ length: 6 }, (_, i) => { const t = i / 6 * Math.PI * 2; return { at: [c[0] + Math.cos(t) * 2.5, c[1] + Math.sin(t) * 2.5, 57.2], c: '#e8b13c', power: .2 }; }); l.push([round(c, (b) => 1.36 + .52 * b, 57.55, 58.12, turn), 8, 2, gold], [round(c, (b) => 1.4 + .5 * b, 60.32, 60.76, turn), 8, 2, gold]); wash(s, l);
}

export function base(s) {
  lights(s);
  const o = OUT; s.solid([[U1, V0 - o], [U1, V1], [U0 - o, V1], [U0 - o, 8.5], [U0 + 1.4, 8.5], [U0 + 1.4, 5.7], [U0 - o, 5.7], [U0 - o, -31.1], [U0 + 1.4, -31.1], [U0 + 1.4, -33.9], [U0 - o, -33.9], [U0 - o, V0 - o], [-34.5, V0 - o], [-34.5, V0 + 1.4], [-31.7, V0 + 1.4], [-31.7, V0 - o]].map((q) => pt(...q)), ROOF);
  for (const [f, x] of [[H.f, 4.1], [H.f, 43.7], [G.f, 4.4]]) s.lamp(...f(x, 0, 1.4).slice(0, 2), 22.6, 5, { reach: 8, power: .55, glow: false });
  hands(s, faces(HALF).map((f) => [f, HALF, CLOCK, DIAL, .05]), ink);
}
export const part = {
  at: [...pt(-20, -14), 36], r: 34,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
