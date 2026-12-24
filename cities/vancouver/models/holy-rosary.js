// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Holy Rosary Cathedral, Dunsmuir and Richards Street (1899 to 1900, architect Thomas Ennor Julian): French Gothic, sandstone, in the
// shape of a cross, with two unequal towers and spires. Drawn as one of the churches in churches.js.
// Measured in the 2016 federal laser scan: every ridge, eave and flat roof, the towers, both spires and the tips of their crosses (93.7
// and 68.9 m above sea level), the terrace. The mapped outline (OpenStreetMap) lies up to 2 m beside the scan, so the scan decides.
// Source for the materials: Canadian Register of Historic Places. Counted and measured on openly licensed photos (Wikimedia Commons, 2009
// to 2023, listed in docs/CHURCHES.md): doors, windows, the ten petals of the rose, mouldings, buttresses, spires, terrace wall, lights at night.
// Estimated: the side towards Homer Street, taken to be like the one on Richards Street, and the colours of the glass, which are our own.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { HOOD, arc, buttress, corbels, cross, fill, foil, gablets, light, mould, octagon, ogive, orders, plan, rib, rod, taper, wall } from '../../../src/world/gothic.js';

// u towards Dunsmuir Street (the front), v towards Richards Street
const { pt, wall: side, rect } = plan(463, -303), GROUND = 32.55, FOOT = 30;
const washed = (x, y, z) => Math.max(0, .05 * (1 - (z - 33) / 9)) * ((x + y - 160) / Math.SQRT2 > 30.5 ? 1 : 0);      // the front is lit from below at night
const stone = { c: '#a09a8c', r: .95, finish: FINISH.rough, glow: washed }, smooth = { c: '#b0aa9b', r: .9 }, portal = { c: '#b0aa9b', r: .9, glow: (x, y, z) => z < 41 ? .055 * Math.max(0, 1 - (z - 33) / 9) : 0 }, mossy = { c: '#7d796b', r: .95 };
const roof = { c: '#60625a', r: .85, finish: FINISH.tiles }, tar = { c: '#77756e', r: 1 }, metal = { c: '#a3adb6', r: .5, m: .05, finish: FINISH.shingles }, trim = { c: '#c3c9cc', r: .45, m: .05 }, dark = { c: '#17181a', r: .95 }, slats = { c: '#34332f', r: .9 }, iron = { c: '#202123', r: .6 }, wood = { c: '#80502e', r: .55 }, woodDark = { c: '#3f2415', r: .7 }, bars = { c: '#e6e3d8', r: .7 };
const pale = { c: '#c2c1b6', r: .5, m: .05, glow: (x, y, z) => z > 58.3 ? .22 * Math.max(0, 1 - (z - 58.3) / 10) : z > 49.8 ? .22 * Math.max(0, 1 - (z - 49.8) / 6.5) : 0 };        // the lanterns below the spires are lit at night
const glass = ['#4b5166', '#56586a', '#43505f', '#5a5564', '#4a5a5a', '#5c5a52'].map((c) => ({ c, r: .2, m: .1, glow: .10 })), petals = ['#3f5a4c', '#66583a', '#3e566a', '#6a4c42', '#4c5f3f'].map((c) => ({ c, r: .2, m: .1, glow: .33 })), blue = { c: '#3c4678', r: .2, m: .1, glow: .3 }, over = { c: '#8a4a26', r: .3, glow: .8 }, clear = { c: '#6f757c', r: .25, glow: .08 }, gold = { c: '#b99a58', r: .8, glow: .75 }, statue = { c: '#b9b2a0', r: .9, glow: .35 };

const TALL = [25.3, -11.3, 32.7, -3.9], SMALL = [24.6, 3.7, 31.6, 10.1], RIDGE = 54.5, EAVE = 46.5, NAVE = 5.6, AISLE = 9.7, E = 31.6;

// Doors: a deep portal of stepped stone under a pointed hood, two leaves of brown wood, glass and white tracery above them
function door(F, f, m, w, t, o, leaf) {
  const n = w > 1 ? 4 : 3, deep = w > 1 ? 1.15 : .95; mould(F, f, o, orders(t, deep, n), portal, { foot: GROUND }); if (F.far) { F.rect(f, m - w, GROUND, m + w, leaf, -deep, wood); fill(F, f, o, -deep, over, { from: leaf }); return; }
  mould(F, f, o, HOOD(t, .24, .24), mossy, { foot: o.spring - .15 }); for (const s of [-1, 1]) F.block(f, m + s * (o.w + t + .13) - .2, o.spring - .5, m + s * (o.w + t + .13) + .2, o.spring - .12, 0, .3, mossy);
  const d = -deep; F.rect(f, m - w, GROUND, m + w, leaf, d, wood); fill(F, f, o, d, over, { from: leaf });
  F.fine(() => { F.rect(f, m - .02, GROUND, m + .02, leaf, d + .02, woodDark); const k = w > 1 ? 7 : 5; for (const s of [0, 1]) for (let i = 1; i < k; i++) { const u = m - w + s * w + i * w / k; F.rect(f, u - .012, GROUND + .3, u + .012, leaf - .1, d + .015, woodDark); } for (const u of [m - .16, m + .16]) F.bar(f, u - .025, GROUND + 1, u + .025, GROUND + 1.5, d, d + .08, iron); F.block(f, m - w, GROUND, m + w, GROUND + .22, d, d + .04, woodDark, { under: false }); });
  // white tracery over the leaves: a pointed arch in the middle and a leaf on each side
  F.bar(f, m - w, leaf - .06, m + w, leaf + .08, d, d + .12, bars); mould(F, f, o, [[0, d + .12], [-.1, d + .12], [-.1, d]], bars, { foot: leaf }); const h = o.spring + o.h; for (const s of [-1, 1]) { const p = Array.from({ length: 7 }, (_, i) => { const k = i / 6; return [m + s * w * (.42 * Math.sin(k * Math.PI * .95) + .0), leaf + (h - leaf - .15) * k]; }); rib(F, f, p, .07, d, d + .1, bars); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const u = m + s * (o.w + t * (.3 + i * .36)); F.fine(() => F.block(f, u - .15, o.spring - .28, u + .15, o.spring - .02, -deep * (.72 - i * .36) - .1, -deep * (.72 - i * .36) + .2, smooth)); }
}
// a window with stone mullions that cross in its head
const window_ = (F, f, o, lights, { list = glass, id = 0, ...more } = {}) => light(F, f, o, { splay: smooth, pane: list[Math.floor(rnd(id, o.m, o.sill) * list.length)], bars, hood: mossy, sill: smooth, lead: iron }, { lights, ...more });
const louvres = (F, f, m, w, sill, spring, h) => { const o = ogive(m, w, sill, spring, h, 4); mould(F, f, o, [[.14, 0], [0, -.35]], smooth); fill(F, f, o, -.42, dark); if (!F.far) { const top = spring + h; for (let z = sill + .1; z < top - .3; z += .36) { const k = z < spring ? w : w * Math.sqrt(Math.max(.02, 1 - (z - spring) / h)); F.quad(f(m - k, z, -.12), f(m + k, z, -.12), f(m + k, z + .26, -.4), f(m - k, z + .26, -.4), slats); } } return [o, .14]; };
const lancets = (F, f, m, n, sill, spring, { w = .3, gap = 1.02, id = 0 } = {}) => Array.from({ length: n }, (_, i) => light(F, f, ogive(m + (i - (n - 1) / 2) * gap, w, sill, spring, w * 2.1, 4), { splay: bars, pane: glass[(i + id) % 6], hood: smooth, sill: smooth }, { t: .14, deep: .3 }));

// The rose: ten petals round a hub, a ring of small leaves, and in the point above it a flower with six leaves between two with three
const ROSE = ogive(0, 2.62, 41.75, 44.5, 3.9, 8), RZ = 44.52, RR = 2.5;
function rose(F, f) {
  const m = 0, d = -.75, go = (r, a) => [m + Math.sin(a) * r, RZ + Math.cos(a) * r]; mould(F, f, ROSE, F.far ? [[1.05, 0], [0, d]] : orders(1.05, -d, 2), smooth); fill(F, f, ROSE, d - .03, glass[0]); const step = Math.PI / 5;
  for (let i = 0; i < 10; i++) { const a = (i + .5) * step, p = [[.5, -.75], [1.3, -.72], [1.85, -.66], [2.25, -.36], [2.42, 0], [2.25, .36], [1.85, .66], [1.3, .72], [.5, .75]].map(([r, k]) => f(...go(r, a + k * step / 2), d)); for (let k = 1; k < p.length - 1; k++) F.tri(p[0], p[k + 1], p[k], petals[(i * 3) % 5]); }
  const w = .1, e = d + .16; if (F.far) { for (let i = 0; i < 10; i++) rib(F, f, [go(.5, i * step), go(2.5, i * step)], .13, d, d + .06, bars); rib(F, f, Array.from({ length: 20 }, (_, i) => go(RR, i * step / 2)), .16, d, d + .06, bars, { closed: true }); return; }
  mould(F, f, ROSE, HOOD(1.05, .24, .24), mossy, { foot: 44.3 }); for (const s of [-1, 1]) F.block(f, s * 3.79 - .2, 43.95, s * 3.79 + .2, 44.35, 0, .3, mossy); mould(F, f, ROSE, [[0, e], [-.08, e], [-.08, d]], bars);
  rib(F, f, Array.from({ length: 40 }, (_, i) => go(RR, -i * step / 4)), .13, d, e + .02, bars, { closed: true, chamfer: .03 }); foil(F, f, [m, RZ], .47, 3, .12, d, e + .02, bars);
  for (let i = 0; i < 10; i++) { const a = i * step; rib(F, f, [go(.5, a), go(1.38, a)], w, d, e, bars);
    for (const s of [-1, 1]) { rib(F, f, [[1.36, 0], [1.62, .13], [1.86, .24], [2.08, .42], [2.28, .72], [2.42, .98]].map(([r, k]) => go(r, a + s * k * step / 2)), w * .85, d, e - .01, bars); F.fine(() => { F.tri(f(...go(1.66, a + s * .12 * step / 2), e - .03), f(...go(1.98, a + s * .28 * step / 2), e - .03), f(...go(1.78, a + s * .55 * step / 2), e - .03), bars); rib(F, f, [[1.75, .04], [1.95, .16], [2.12, .16], [2.2, .3], [2.32, .22], [2.4, .02]].map(([r, k]) => go(r, a + s * k * step / 2)), .045, d, e - .05, bars); }); } }
  foil(F, f, [m, RZ + 3.02], .82, 6, .1, d, e, bars, Math.PI / 6 * 3); for (const s of [-1, 1]) { foil(F, f, [m + s * 1.2, RZ + 2.42], .46, 3, .09, d, e, bars); foil(F, f, [m + s * 1.78, RZ + 1.98], .23, 1, .08, d, e, bars); foil(F, f, [m + s * 2.13, 42.2], .34, 3, .09, d, e, bars); }
}

function front(F) {
  const f = side([E, 0], [E, 1]), main = ogive(0, 1.3, GROUND, 36, 2.05, 7), right = ogive(7, .74, GROUND, 36, 1.6, 6), up = ogive(6.95, .8, 42.5, 44.1, 1.45, 6), niche = ogive(0, .45, 51.1, 52.6, .8, 5);
  wall(F, f, -3.95, 10.1, FOOT, [[-3.95, 49.5], [0, 55.6], [3.68, 49.9], [10.1, 49.9]], [[main, 1.5], [right, 1.4], [ROSE, 1.05], [up, .32], [niche, .2]], stone);
  door(F, f, 0, 1.3, 1.5, main, 36.75); door(F, f, 7, .74, 1.4, right, 36.25); rose(F, f); window_(F, f, up, 2, { id: 3 });
  mould(F, f, niche, [[.2, 0], [0, -.6]], smooth); fill(F, f, niche, -.6, gold); if (F.far) return;
  mould(F, f, niche, HOOD(.2, .14, .14), mossy, { foot: 52.4 }); F.block(f, -.4, 50.75, .4, 51.1, 0, .35, smooth).block(f, -.25, 50.45, .25, 50.75, 0, .22, smooth);
  F.fine(() => { const g = (z, r) => Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return f(-Math.cos(a) * r, z, -.3 + Math.sin(a) * r * .8); }), rows = [[51.1, .24], [51.5, .2], [52.1, .23], [52.3, .2], [52.42, .08], [52.5, .11], [52.62, .12], [52.74, .06]].map((q) => g(...q)); for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < 6; i++) F.quad(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i], statue); });
  rib(F, f, [[-3.95, 49.62], [0, 55.75], [3.7, 49.98]], .34, -.4, .14, smooth); F.block(f, -.16, 55.6, .16, 56.3, -.3, .05, mossy); F.block(f, -.32, 56.3, .32, 56.55, -.45, .2, mossy); F.block(f, -.13, 56.55, .13, 57.1, -.25, .02, mossy);
  F.block(f, -3.95, 40.95, 10.1, 41.2, 0, .16, mossy); F.block(f, 3.5, 46.4, 4.4, 46.9, 0, .3, smooth); F.block(f, 3.62, 46.9, 4.35, 49.9, 0, .14, stone);
}

function towers(F) {
  // [outline, foot, top, openings for each side]
  const [a, b, c, d] = TALL, T = side([c, b], [c, d]), W = d - b;
  { const m = 3.45, dr = ogive(m, .74, GROUND, 36, 1.6, 6), win = ogive(3.75, .8, 44.05, 46.05, 1.65, 6); const l = [3.1, 4.4].map((u) => louvres(F, T, u, .37, 50.6, 54.6, .85)); wall(F, T, 0, W, FOOT, 57.1, [[dr, 1.4], [win, .32], ...l], stone); door(F, T, m, .74, 1.4, dr, 36.25); window_(F, T, win, 2, { id: 1, list: [blue] }); }
  { const f = side([a, b], [c, b]), L = c - a, low = ogive(L / 2, .8, 35, 37, 1.6, 6), win = ogive(L / 2, .8, 44.05, 46.05, 1.65, 6), l = [L / 2 - .65, L / 2 + .65].map((u) => louvres(F, f, u, .37, 50.6, 54.6, .85)); wall(F, f, 0, L, FOOT, 57.1, [[low, .32], [win, .32], ...l], stone); window_(F, f, low, 2, { id: 5 }); window_(F, f, win, 2, { id: 6 }); }
  { const f = side([a, d], [a, b]), l = [W / 2 - .65, W / 2 + .65].map((u) => louvres(F, f, u, .37, 50.6, 54.6, .85)); wall(F, f, 0, W, FOOT, 57.1, l, stone); const g = side([c, d], [a, d]), k = [3, 4.3].map((u) => louvres(F, g, u, .37, 51.6, 54.6, .85)); wall(F, g, 0, c - a, 32, 57.1, k, stone); }
  { const [a, b, c, d] = SMALL, f = side([c, d], [a, d]), L = c - a, low = ogive(L / 2 + .1, 1.35, 34.4, 37, 2.35, 7), win = ogive(L / 2, .72, 42.9, 45, 1.4, 6); wall(F, f, 0, L, FOOT, 49.9, [[low, .34], [win, .32]], stone); window_(F, f, low, 3, { id: 8 }); window_(F, f, win, 2, { id: 9 }); wall(F, side([a, d], [a, b]), 0, d - b, FOOT, 49.9, [], stone); wall(F, side([a, b], [c, b]), 0, L, 45, 49.9, [], stone); if (!F.far) F.block(f, 0, 40.95, L, 41.2, 0, .16, mossy); }
  if (!F.far) for (const [p, q] of [[[a, b], [c, b]], [[c, b], [c, d]]]) { const f = side(p, q); F.block(f, 0, 40.95, f.l, 41.2, 0, .16, mossy).block(f, 0, 49.85, f.l, 50.05, 0, .12, smooth); }
  // buttresses at the corners, stepping back three times on the way up
  const tall = [[40.6, 1.5, 1.25], [49.2, 1.35, .85], [55.6, 1.2, .45]], f = side([c, b], [c, d]), g = side([a, b], [c, b]), h = side([SMALL[2], SMALL[3]], [SMALL[0], SMALL[3]]), r = side([E, 0], [E, 1]);
  buttress(F, f, .75, FOOT, tall, stone, mossy); buttress(F, f, W - .75, FOOT, [[40.6, 1.55, 1.35], [48.6, 1.4, .95]], stone, mossy, { gable: 1.7 }); buttress(F, f, W - .7, 50.2, [[55.6, 1.1, .4]], stone, mossy);
  buttress(F, g, c - a - .75, FOOT, tall, stone, mossy); buttress(F, g, .75, FOOT, tall, stone, mossy); buttress(F, r, 9.4, FOOT, [[40.6, 1.35, 1.05], [47.6, 1.2, .55]], stone, mossy); buttress(F, h, .7, FOOT, [[40.6, 1.35, 1.05], [47.6, 1.2, .55]], stone, mossy); buttress(F, h, c - a - 1.1, FOOT, [[40.6, 1.2, .9], [47.6, 1.1, .5]], stone, mossy);
  crown(F, TALL, 57.1, 58.2, [29.5, -7.65], 3, { eave: 63.4, tip: 67.4, spring: 63.1, w: .62, up: [[63.2, 2.2], [69, 1.85], [78.2, 1.36]], next: [[78.2, 1.5], [78.7, 1.3], [92.4, .07]], top: 93.7, collar: 78.2 });
  crown(F, SMALL, 49.7, 50.8, [28.3, 6.95], 2.1, { eave: 53.4, tip: 56.3, spring: 53.1, w: .42, up: [[53.2, 1.55], [57.2, 1.25], [64.6, .42]], next: [[64.6, .56], [64.9, .4], [67.2, .07]], top: 68.86, collar: 64.6 });
}

// The pierced band round the top of a tower, the lantern with a gable on each of its eight sides, and the spire
function crown(F, [a, b, c, d], z0, z1, mid, half, o) {
  const poly = rect(a, b, c, d), at = pt(...mid); F.flat(poly.map((p) => [...p, z0 + .35]), tar);
  poly.forEach((p, i) => { const f = side(...[[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]][i]), L = f.l; if (F.far) { F.block(f, -.2, z0, L + .2, z1, -.2, .2, trim, { ends: false }); return; }
    F.block(f, -.12, z0 - .3, L + .12, z0 - .05, -.1, .12, smooth, { ends: false }).block(f, -.25, z0 - .05, L + .25, z0 + .2, -.1, .25, trim, { ends: false }).block(f, -.12, z0 + .2, L + .12, z1 - .14, -.1, .12, trim, { ends: false, top: false, under: false }).block(f, -.24, z1 - .14, L + .24, z1, -.22, .24, trim, { ends: false, back: true });
    F.fine(() => { const n = Math.round(L / .95), w = (L - 1) / n; for (let k = 0; k < n; k++) { const u = .5 + (k + .5) * w, z = (z0 + z1) / 2 + .03, r = .24; for (let q = 0; q < 3; q++) { const x = u + Math.cos(q * 2.094 + Math.PI / 2) * .13, y = z + Math.sin(q * 2.094 + Math.PI / 2) * .13, e = .14; F.quad(f(x - .1, y - .1, .135), f(x + .1, y - .1, .135), f(x + .1, y + .1, .135), f(x - .1, y + .1, .135), slats); } rib(F, f, Array.from({ length: 10 }, (_, q) => [u + Math.cos(q * .6283) * .33, z + Math.sin(q * .6283) * .33]), .05, .12, .17, trim, { closed: true }); F.bar(f, u + w / 2 - .04, z0 + .2, u + w / 2 + .04, z1 - .14, .12, .18, trim); } });
    // small white gables where the corner buttresses end
    for (const u of [.42, L - .42]) { const w = .55, y = z0 - .75; F.block(f, u - w, y - .3, u + w, y, 0, .5, trim); F.tri(f(u - w, y, .5), f(u + w, y, .5), f(u, y + 1.45, .5), trim).quad(f(u - w, y, .5), f(u, y + 1.45, .5), f(u, y + 1.45, 0), f(u - w, y, 0), trim).quad(f(u, y + 1.45, .5), f(u + w, y, .5), f(u + w, y, 0), f(u, y + 1.45, 0), trim); F.fine(() => F.tri(f(u - .2, y + .2, .515), f(u + .2, y + .2, .515), f(u, y + .75, .515), slats)); }
  });
  const ring = octagon(at, half), n = 8, base = z1 - .15; for (let i = 0; i < n; i++) {
    const f = sideOf(ring[i], ring[(i + 1) % n]), L = f.l, m = L / 2, w = o.w, win = ogive(m, w, base + (half > 2.5 ? .55 : .4), o.spring, w * 1.9, 5), top = [[0, o.eave], [m, o.tip], [L, o.eave]];
    wall(F, f, 0, L, z0, top, [[win, .1]], pale); mould(F, f, win, [[.1, 0], [0, -.3]], pale); fill(F, f, win, F.far ? -.3 : -.7, dark); if (F.far) continue;
    // two lights with a round opening above them, and another pair in the head
    const h = o.spring - win.sill, b = .09, d0 = -.3, d1 = -.12, r = w * .78, zc = win.sill + h * .62; F.bar(f, m - b / 2, win.sill, m + b / 2, zc - r, d0, d1, pale); rib(F, f, Array.from({ length: 14 }, (_, k) => [m + Math.cos(k * Math.PI / 7) * r, zc + Math.sin(k * Math.PI / 7) * r]), b, d0, d1, pale, { closed: true });
    F.fine(() => { for (const s of [-1, 1]) { rib(F, f, arc(ogive(m + s * w / 2, w / 2, win.sill, win.sill + h * .2, w * .8, 3)), b * .8, d0, d1 - .02, pale); rib(F, f, arc(ogive(m + s * w / 2, w / 2, win.sill, zc + r * .9, w * .7, 3)), b * .8, d0, d1 - .02, pale); } foil(F, f, [m, o.spring + w * .95], w * .36, 4, b * .7, d0, d1, pale); });
    for (const u of [.13, L - .13]) F.block(f, u - .13, base, u + .13, o.eave - .55, 0, .12, pale).block(f, u - .19, o.eave - .55, u + .19, o.eave - .25, 0, .2, pale); mould(F, f, win, HOOD(.12, .12, .1), pale, { foot: o.spring - .2 }); rib(F, f, [[-.05, o.eave - .1], [m, o.tip + .05], [L + .05, o.eave - .1]], .2, -.05, .13, trim); F.fine(() => foil(F, f, [m, mix(o.spring + w * 1.9, o.tip, .45)], .16 * half / 2.5, 3, .06, 0, .08, pale));
  }
  const inner = mixAt(o.up, o.tip); gablets(F, at, half, o.eave, o.tip, inner, metal); for (const l of [o.up, o.next]) for (let i = 0; i < l.length - 1; i++) taper(F, at, [l[i], l[i + 1]], metal);
  const s = half / 3; if (!F.far) for (let i = 0; i < 8; i++) { const k = 1 / Math.cos(Math.PI / 8), a = (i + .5) * Math.PI / 4, e = ([z, r]) => [at[0] + Math.cos(a) * r * k, at[1] + Math.sin(a) * r * k, z], l = [o.up[1], o.up[2]], n = o.next.slice(-2); for (const [p, q] of [l, n]) rod(F, e(p), e(q), .055 * s + .02, trim, 4); }      // seams along the edges of the spire
  // the collar with its row of little gables, only on the tall one
  if (half > 2.5) { const r = octagon(at, 1.5); for (let i = 0; i < 8; i++) { const f = sideOf(r[i], r[(i + 1) % 8]), L = f.l; F.tri(f(L * .1, 78.65, -.05), f(L * .9, 78.65, -.05), f(L / 2, 80.9, -.22), trim).tri(f(L * .1, 78.65, -.05), f(L / 2, 80.9, -.22), f(L / 2, 80.6, -.75), metal).tri(f(L * .9, 78.65, -.05), f(L / 2, 80.6, -.75), f(L / 2, 80.9, -.22), metal); F.fine(() => F.tri(f(L * .38, 79.1, -.05), f(L * .62, 79.1, -.05), f(L / 2, 79.8, -.1), dark)); F.rect(f, -.03, 78.2, L + .03, 78.65, .03, trim); } } else { taper(F, at, [[o.collar - .05, .62], [o.collar + .22, .62]], trim); }
  const z = o.next.at(-1)[0], f = side([mid[0], mid[1]], [mid[0], mid[1] + 1]); taper(F, at, [[z - .5, .2], [z - .15, .24]], trim); cross(F, f, 0, z - .1, o.top - z + .1, trim, { arm: half > 2.5 ? .62 : .52, t: half > 2.5 ? .085 : .07 });
}
const mix = (a, b, t) => a + (b - a) * t, mixAt = (l, z) => { for (let i = 1; i < l.length; i++) if (z <= l[i][0]) return mix(l[i - 1][1], l[i][1], (z - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return l.at(-1)[1]; };
const sideOf = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, f = (u, z, d = 0) => [a[0] + x * u + y * d, a[1] + y * u - x * d, z]; f.l = l; return f; };

function body(F) {
  const X = [-5.9, 6.3], M = .2, TV = 15.5, TOP = 54.35, TE = 46.1;
  for (const s of [1, -1]) {
    const S = (a, b) => s > 0 ? side([a[0], a[1]], [b[0], b[1]]) : side([b[0], -b[1]], [a[0], -a[1]]);      // the same wall on either side of the nave
    // aisle: four windows between buttresses; behind it the clerestory with groups of three
    const [u1, u0] = [s > 0 ? SMALL[0] : TALL[0], X[1]], f = S([u1, AISLE], [u0, AISLE]), n = 4, w = f.l / n, W = Array.from({ length: n }, (_, i) => ogive((i + .5) * w, 1.05, 34.5, 37.1, 1.95, 6)); wall(F, f, 0, f.l, FOOT, 40.3, W.map((o) => [o, .32]), stone); W.forEach((o, i) => window_(F, f, o, 3, { id: 20 + i + s })); for (let i = 0; i <= n; i++) buttress(F, f, Math.min(f.l - .4, Math.max(.4, i * w)), FOOT, [[35.2, .8, .85], [38.6, .72, .5]], stone, mossy); corbels(F, f, 0, f.l, 40.1, smooth); F.block(f, 0, 40.1, f.l, 40.36, 0, .28, smooth);
    const c = S([u1, NAVE], [u0, NAVE]), L = Array.from({ length: n }, (_, i) => lancets(F, c, (i + .5) * w, i === (s > 0 ? 0 : n - 1) ? 2 : 3, 42.9, 44.6, { id: i })).flat(); wall(F, c, 0, c.l, 41, EAVE, L, stone); if (!F.far) { corbels(F, c, 0, c.l, EAVE - .25, smooth); for (let i = 1; i < n; i++) buttress(F, c, i * w, 41, [[45, .5, .3]], stone, mossy); } F.block(c, 0, EAVE - .25, c.l, EAVE, 0, .24, smooth);
    const q = [[u1, s * (AISLE + .25), 40.36], [u0, s * (AISLE + .25), 40.36], [u0, s * NAVE, 41.75], [u1, s * NAVE, 41.75]].map((p) => pt(...p)); F.quad(...(s > 0 ? q : q.reverse()), roof);
    // transept: a great window in the gable, triple lancets on its sides
    const g = S([X[1], TV], [X[0], TV]), m = X[1] - M, big = ogive(m, 2.15, 37.2, 45.2, 4.9, 9); wall(F, g, 0, g.l, FOOT, [[0, TE], [m, TOP + .5], [g.l, TE]], [[big, .5]], stone); window_(F, g, big, 5, { t: .5, deep: .7, list: [clear], bar: .13 }); if (!F.far) { F.fine(() => { for (const z of [39.3, 41.4, 43.4]) F.bar(g, m - 2.15, z - .05, m + 2.15, z + .05, -.7, -.58, bars); }); const v = ogive(m, .26, 51.4, 52.2, .6, 3); fill(F, g, v, .02, dark); mould(F, g, v, HOOD(.02, .12, .1), smooth); }
    rib(F, g, [[-.1, TE + .1], [m, TOP + .75], [g.l + .1, TE + .1]], .42, -.55, .16, trim); if (!F.far) { F.block(g, m - .14, TOP + .8, m + .14, TOP + 1.5, -.3, 0, mossy); for (const u of [0, g.l]) F.block(g, u - .35, TE - .5, u + .35, TE + .35, -.55, .22, trim); }
    for (const [u, k] of [[.55, 1.2], [g.l - .55, 1.2]]) buttress(F, g, u, FOOT, [[36.6, k, 1.15], [41.8, k * .92, .8], [45.2, k * .85, .4]], stone, mossy);
    const e = S([X[1], AISLE], [X[1], TV]), l = e.l, k = ogive(l / 2 + .1, 1.35, 34.5, 37.2, 2.3, 7), up = lancets(F, e, l / 2 + .1, 3, 42.7, 44.4, { w: .34, gap: 1.2, id: 2 }); const E1 = S([X[1], NAVE], [X[1], AISLE]); if (s > 0) { wall(F, e, 0, l, FOOT, TE, [[k, .34], ...up], stone); window_(F, e, k, 4, { id: 50 }); } else { wall(F, e, 0, l, FOOT, TE, [[k, .34], ...up], stone); window_(F, e, k, 4, { id: 51 }); }
    wall(F, E1, 0, E1.l, 40.3, TE, lancets(F, E1, E1.l / 2, 3, 42.7, 44.4, { w: .32, id: 1 }), stone); const b = S([X[0], TV], [X[0], NAVE - .1]); wall(F, b, 0, b.l, FOOT, TE, lancets(F, b, b.l / 2 - 1.5, 3, 42.7, 44.4, { w: .34, gap: 1.2, id: 3 }), stone); for (const h of [e, E1, b]) { corbels(F, h, 0, h.l, TE - .22, smooth); F.block(h, 0, TE - .22, h.l, TE, 0, .24, smooth, { ends: false }); }
    // roofs: the transept's two slopes end where they meet the nave's
    const y = s * TV, v = s * NAVE, o = .3, qd = (...p) => F.quad(...(s > 0 ? p : p.reverse()).map((r) => pt(...r)), roof), low = TE - .1, hit = NAVE * (RIDGE - TE) / (RIDGE - EAVE);
    qd([X[1] + o, y, low], [M, y, TOP], [M, 0, TOP], [X[1] + o, s * hit, low]); qd([M, y, TOP], [X[0] - o, y, low], [X[0] - o, s * hit, low], [M, 0, TOP]);
    // nave roof over the front, chancel roof behind, which ends in five sides round the altar
    const R = (u0, u1, z = EAVE - .2) => qd([u0, v + s * .35, z], [u0, 0, RIDGE], [u1, 0, RIDGE], [u1, v + s * .35, z]); R(E - .3, X[1] - 6); qd([X[0] + 6, v + s * .35, EAVE - .2], [X[0] + 6, 0, RIDGE], [-10.4, 0, RIDGE], [-11.3, v + s * .35, EAVE - .2]);
    const wl = S([X[0], NAVE - .1], [-11, NAVE - .1]); wall(F, wl, 0, wl.l, 40.6, EAVE, lancets(F, wl, wl.l / 2, 3, 42.8, 44.6, { id: 4 }), stone); F.block(wl, 0, EAVE - .25, wl.l, EAVE, 0, .24, smooth, { ends: false });
  }
  const A = [[-11, 5.5], [-14.4, 3.4], [-15.7, 0], [-14.4, -3.4], [-11, -5.5]]; for (let i = 0; i < 4; i++) { const f = side(A[i], A[i + 1]); wall(F, f, 0, f.l, 40.6, EAVE, [...lancets(F, f, f.l / 2, 1, 42.8, 44.8, { w: .45 })], stone); F.block(f, -.1, EAVE - .25, f.l + .1, EAVE, 0, .24, smooth, { ends: false }); const eave = (j) => j % 4 ? pt(...A[j].map((q) => q * 1.025), EAVE - .15) : pt(-11.3, j ? -NAVE - .35 : NAVE + .35, EAVE - .2); F.tri(eave(i), eave(i + 1), pt(-10.4, 0, RIDGE), roof); }
  if (!F.far) { rod(F, pt(E - .5, 0, RIDGE + .05), pt(-10.4, 0, RIDGE + .05), .12, trim, 5); rod(F, pt(M, TV, TOP + .05), pt(M, -TV, TOP + .05), .12, trim, 5); cross(F, side([M, 0], [M, 1]), 0, RIDGE, 1.9, trim, { t: .05 }); for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) rod(F, pt(M, 0, TOP + .05), pt(x > 0 ? X[1] : X[0], y * 5.9, TE + .1), .1, trim, 4); }
}

// The terrace in front of the doors: a stone wall with blind arches, posts with little gables, an iron railing, and stairs at the left corner
const TERRACE = [[30.3, -11], [36.4, -11], [36.4, 10.9], [30.3, 10.9]], LANDING = [[31, 10.9], [36.2, 10.9], [36.2, 16.6], [31, 16.6]], STAIR = { from: [36.9, -16.4], to: [32.2, -11] };
function terrace(F) {
  const f = side([36.4, -11], [36.4, 10.9]), L = f.l, n = 7, w = L / n, paving = { c: '#8f8c84', r: .95, finish: FINISH.slabs }; F.flat(TERRACE.map((p) => pt(...p, GROUND + .01)), paving);
  const O = Array.from({ length: n }, (_, i) => ogive((i + .5) * w, .95, 30.95, 31.25, .75, 5)); wall(F, f, 0, L, 29.8, 32.75, F.far ? [] : O.map((o) => [o, .12]), stone); F.block(f, 0, 32.75, L, 32.95, -.35, .08, smooth, { back: true, ends: false }); if (F.far) return;
  for (const o of O) { mould(F, f, o, [[.12, 0], [0, -.16]], smooth); fill(F, f, o, -.16, stone); }
  // the sides of the two flights and of the landing, down into the ground
  const flank = (...p) => { const q = p.map((r) => pt(...r)); for (let i = 1; i < q.length - 1; i++) F.tri(q[0], q[i], q[i + 1], stone); };
  flank([29.8, -16.4, 30], [36.6, -16.4, 30], [36.6, -16.4, 30.75], [33, -16.4, GROUND], [29.8, -16.4, GROUND]); flank([29.8, -11, 30], [29.8, -16.4, 30], [29.8, -16.4, GROUND], [29.8, -11, GROUND]);
  flank([36.2, 16.6, 30], [31, 16.6, 30], [31, 16.6, 31.8], [36.2, 16.6, 31.8]); flank([36.2, 10.9, 30], [36.2, 16.6, 30], [36.2, 16.6, 31.8], [36.2, 10.9, 31.8]); flank([31, 16.6, 30], [31, 10.9, 30], [31, 10.9, 31.8], [31, 16.6, 31.8]);
  flank([38, 16, 30], [36.2, 16, 30], [36.2, 16, 31.8], [38, 16, 30.9]); flank([36.2, 12, 30], [38, 12, 30], [38, 12, 30.9], [36.2, 12, 31.8]);
  F.quad(f(L, GROUND, -.35), f(0, GROUND, -.35), f(0, 32.75, -.35), f(L, 32.75, -.35), stone);
  for (let i = 0; i <= n; i++) { const u = i * w, a = .32; F.block(f, u - a, 29.8, u + a, 34, -.52, .2, smooth, { back: true, top: false }); F.block(f, u - a - .06, 33.55, u + a + .06, 33.7, -.58, .26, smooth, { back: true }); for (const d of [.2, -.52]) F.tri(f(u - a, 34, d), f(u + a, 34, d), f(u, 34.42, d), smooth); F.quad(f(u - a - .05, 33.97, .25), f(u, 34.46, .25), f(u, 34.46, -.57), f(u - a - .05, 33.97, -.57), smooth).quad(f(u, 34.46, .25), f(u + a + .05, 33.97, .25), f(u + a + .05, 33.97, -.57), f(u, 34.46, -.57), smooth); }
  F.fine(() => { for (let i = 0; i < n; i++) { const a = i * w + .32, b = i * w + w - .32, k = Math.round((b - a) / .5); for (let j = 0; j < k; j += 2) F.block(f, a + j * (b - a) / k, 32.95, a + (j + 1) * (b - a) / k, 33.1, -.3, .02, smooth); for (const z of [33.2, 33.85]) F.bar(f, a, z - .02, b, z + .02, -.18, -.14, iron); const q = Math.round((b - a) / .16); for (let j = 1; j < q; j++) { const u = a + j * (b - a) / q; F.bar(f, u - .01, 32.95, u + .01, 33.95, -.17, -.15, iron); } } });
}
function outside(s, draw) {        // ground, stairs and landing: `draw` false lays only what feet and wheels feel
  const paving = { c: '#8f8c84', r: .95, finish: FINISH.slabs }, k = draw ? paving : null, p = (l, z) => l.map((q) => pt(...q, z)); s.ground(p(TERRACE, GROUND), null).ground(p(LANDING, 31.8), k);
  if (draw) { s.steps(pt(36.6, -16.4, null), pt(36.6, -11.2, null), pt(33, -16.4, GROUND), pt(33, -11.2, GROUND), smooth); s.steps(pt(35.4, 10.9, 31.8), pt(33.6, 10.9, 31.8), pt(35.4, 9.8, GROUND), pt(33.6, 9.8, GROUND), smooth); s.steps(pt(38, 12, null), pt(38, 16, null), pt(36.2, 12, 31.8), pt(36.2, 16, 31.8), smooth); s.ground([pt(33, -16.4, GROUND), pt(33, -11, GROUND), pt(29.8, -11, GROUND), pt(29.8, -16.4, GROUND)], paving); }
  else { const g = (l) => s.ground(l, null); g([pt(36.6, -16.4, null), pt(36.6, -11, null), pt(33, -11, GROUND), pt(33, -16.4, GROUND)]); g([pt(33, -16.4, GROUND), pt(33, -11, GROUND), pt(29.8, -11, GROUND), pt(29.8, -16.4, GROUND)]); g([pt(36.2, 12, 31.8), pt(36.2, 16, 31.8), pt(38, 16, null), pt(38, 12, null)]); }
}

const all = (F) => { front(F); towers(F); body(F); terrace(F); F.done(); };
export const part = {
  at: pt(9, 0, 45), r: 34,
  far(s) { const F = new Front(s); F.far = true; all(F); }, near(s) { all(new Front(s, 'main')); outside(s, true); }, fine(s) { all(new Front(s, 'fine')); },
};
// what has to be there from the start: walls to run into, ground and lamps
export function base(s) {
  outside(s, false); s.solid(rect(...TALL), 57).solid(rect(...SMALL), 50).solid(rect(-5.9, -15.5, 6.3, 15.5), 47).solid(rect(-15, -5.6, 31.4, 5.6), 47).solid(rect(6.3, -9.7, 25, 9.7), 40.3); const l = [pt(36.4, -11), pt(36.4, 10.9)]; s.rails.push(...l[0], ...l[1], 34, 30);
  for (const [v, p] of [[-7.85, .5], [0, .75], [7, .5]]) s.lamp(...pt(33.6, v), 36.5, 4, { reach: 7, power: p }); for (const v of [-13.4]) s.lamp(...pt(31.6, v), 35.6, 3.1, { reach: 9, power: .5 });
}
