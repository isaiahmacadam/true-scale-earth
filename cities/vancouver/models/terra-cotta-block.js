// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The office block of 1911 to 1912 at 470 Granville Street, on the corner of West Pender (architects Gould and Champney of Seattle): ten
// storeys in cream glazed terra cotta, red granite piers with scrolled capitals round the shops, green window frames and a wide cornice
// on heavy blocks. One of the buildings in old-banks.js.
// Measured in the 2016 federal laser scan: the ledge over the shops, the sills of all storeys, cornice, parapet, roofs, the light court at
// the back. Outline: OpenStreetMap. From photos on Wikimedia Commons (2006 and 2015, listed in docs/OLD-BUILDINGS.md): eleven windows on Granville
// and nine on Pender Street, the places of the granite piers, capitals, carved shields, bands and frames.
// Estimated: the shops (invented names), which panes have a light on, the walls towards the lane, the rooms on the roof.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { plan } from '../../../src/world/gothic.js';
import { lathe, panel, roll, sheet } from '../../../src/world/classical.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

// u along Granville Street towards the harbour, v towards Granville Street. Depths `d` count from the wall over the shops, negative is inwards
const AT = [486, 9], { pt, wall: side, rect } = plan(...AT), U0 = -18.6, U1 = 18.4, V0 = -17.3, V1 = 13.85, FOOT = 19;
const tile = { c: '#dcd3bd', r: .42, finish: FINISH.tiles }, trim = { c: '#e0d8c4', r: .45 }, carved = { c: '#d6ccb6', r: .5 }, granite = { c: '#7a5d53', r: .3 }, rear = { c: '#b7ab95', r: .95, finish: FINISH.brick }, tar = { c: '#6d6b66', r: 1 }, box = { c: '#b3afa5', r: .85 };
const green = { c: '#39584c', r: .55 }, black = { c: '#1d2123', r: .5, m: .3 }, bronze = { c: '#8a6a3c', r: .4, m: .6 }, letter = { c: '#f0e3c4', r: .5, glow: .55 }, fascia = ['#22282b', '#4a2320', '#20352f'].map((c) => ({ c, r: .6 }));
const panes = [{ c: '#8a7a5c', r: .1, glow: .22 }, ...['#2b3236', '#363d40', '#22282b', '#566064', '#9d9a8c'].map((c, i) => ({ c, r: i === 4 ? .5 : .1, m: i === 4 ? 0 : .15 }))];

const SHOP = 28.4, SILLS = [28.65, 31.85, 35.1, 38.35, 41.6, 44.85, 48.1, 51.4, 54.8], H = 2.35, WIN = 1.56, BELT = 31.75, TOPBELT = 54.72, EAVES = 57.45, EDGE = 60.35, TOP = 61.1, ROOF = 59.1, DEEP = -.34;
const LEDGE = [[-.5, 26.98], [.3, 26.98], [.3, 27.16], [.36, 27.18], [.36, 27.36], [.42, 27.4], [.42, 27.48], [.32, 27.5], [.32, 27.95], [.4, 28], [.4, 28.14], [.55, 28.18], [.72, 28.3], [.72, 28.38], [0, 28.44]];
const STRING = [[0, 31.12], [.05, 31.16], [.05, 31.3], [.09, 31.34], [.09, 31.48], [.2, 31.54], [.28, 31.66], [.28, 31.73], [0, BELT]], HIGH = [[0, 54.28], [.08, 54.34], [.08, 54.46], [.2, 54.52], [.24, 54.62], [.24, 54.7], [0, TOPBELT]];
const CROWN = [[0, EAVES], [.08, 57.5], [.08, 57.62], [.16, 57.7], [.16, 57.78], [.04, 57.8], [.04, 58.36], [.12, 58.4], [.12, 58.62], [.24, 58.66], [.24, 58.8], [.34, 58.88], [.34, 59.42], [1.28, 59.42], [1.28, 59.66], [1.36, 59.72], [1.5, 60.05], [1.5, 60.2], [1.6, EDGE - .04], [1.6, EDGE], [.1, EDGE + .1]];
const some = (list, ...k) => list[Math.floor(rnd(...k) * list.length)];

// Both fronts from left to right. n windows, the first one's middle at `from`, `step` apart. piers: after which window a granite pier stands; way: the bay with the entrance; names: the shops
const GRAN = { id: 1, f: side([U1, V1], [U0, V1]), n: 11, from: 2.3, step: 3.24, piers: [2, 4, 6, 7, 9], way: 3, names: ['TEA & TONIC', 'PAPER CRANE', 'GOOD SOLES', '', 'THREAD COUNT', 'THE TAILOR'] };
const PEND = { id: 2, f: side([U0, V1], [U0, V0]), n: 9, from: 2.3, step: 3.319, piers: [2, 4, 5, 7], way: 2, names: ['THE TAILOR', 'THREAD COUNT', '', 'WINDOW SEAT', 'FAR AWAY TRAVEL'] };
for (const o of [GRAN, PEND]) { o.mid = Array.from({ length: o.n }, (_, i) => o.from + i * o.step); o.at = [[0, 1.45], ...o.piers.map((i) => { const m = (o.mid[i - 1] + o.mid[i]) / 2; return [m - .42, m + .42]; }), [o.f.l - 1.45, o.f.l]]; o.shield = [o.way - 1, o.way].map((i) => (o.at[i + 1][0] + o.at[i + 1][1]) / 2); }

const bar = (F, f, x0, z0, x1, z1, d, out, st, o) => F.block(f, x0, z0, x1, z1, d, d + out, st, { back: false, ...o });
// an oval shield in a carved frame
function shield(F, f, m, z, w, h) { F.fine(() => { const n = 14, p = (i, a, b, d) => { const t = i / n * Math.PI * 2; return f(m + Math.cos(t) * a, z + Math.sin(t) * b, d); }; for (let i = 0; i < n; i++) F.quad(p(i, w, h, .02), p(i + 1, w, h, .02), p(i + 1, w * .82, h * .85, .12), p(i, w * .82, h * .85, .12), carved).quad(p(i, w * .82, h * .85, .12), p(i + 1, w * .82, h * .85, .12), p(i + 1, w * .66, h * .7, .04), p(i, w * .66, h * .7, .04), carved).tri(f(m, z, .08), p(i, w * .66, h * .7, .04), p(i + 1, w * .66, h * .7, .04), trim); for (const e of [-1, 1]) for (const k of [-1, 1]) roll(F, f, m + e * w * .5, z + k * h * 1.02, w * .26, 0, .1, carved, e, { turns: 1, n: 8, back: false }); bar(F, f, m - w * .2, z + h * .95, m + w * .2, z + h * 1.25, 0, .12, carved); }); }

// the windows from the first storey over the shops to the roof
function wall(F, o) {
  const { f, n, mid, id, at } = o, L = f.l; F.grid(f, 0, L, SHOP, EAVES, mid, SILLS.map((z) => [z, z + H]), { wall: tile, panes: F.far ? [panes[0], panes[1], panes[2]] : panes, w: WIN, deep: -DEEP, lit: .13, id: 700 + id, sill: trim, rail: F.far ? null : green }); if (F.far) return;
  const w = WIN / 2; SILLS.forEach((z, k) => mid.forEach((m, i) => {
    if (k > 1 && k < 8) bar(F, f, m - w - .2, z - .16, m + w + .2, z, 0, .17, trim);
    F.fine(() => {
      for (const [a, b, c, e] of [[m - w, z, m - w + .07, z + H], [m + w - .07, z, m + w, z + H], [m - w, z, m + w, z + .08], [m - w, z + H - .08, m + w, z + H]]) bar(F, f, a, b, c, e, DEEP, .1, green);
      for (const [a, b, c, e] of [[m - w - .16, z, m - w - .03, z + H + .16], [m + w + .03, z, m + w + .16, z + H + .16], [m - w - .03, z + H + .03, m + w + .03, z + H + .16]]) bar(F, f, a, b, c, e, 0, .05, trim);
      if (k > 1 && k < 8) for (const x of [m - w - .06, m + w - .06]) bar(F, f, x, z - .32, x + .14, z - .16, 0, .12, trim, { top: false });
      if (k < 8) F.shape(f, [[m - .1, z + H - .02], [m + .1, z + H - .02], [m + .16, z + H + .3], [m - .16, z + H + .3]], 0, .1, trim);
      if (k === 1) { bar(F, f, m - w - .3, z + H + .42, m + w + .3, z + H + .52, 0, .24, trim); bar(F, f, m - w - .22, z + H + .3, m + w + .22, z + H + .42, 0, .13, trim); }
      if ((k === 0 || k === 8) && i < n - 1) { const x = (m + mid[i + 1]) / 2; if (o.shield.some((q) => Math.abs(q - x) < .3)) shield(F, f, x, z + H / 2, .48, .92); else panel(F, f, x - .52, z + .1, x + .52, z + H - .06, 0, trim, { w: .06, out: .04 }); }
    });
  }));
  for (const z of [SILLS[0], SILLS[8]]) for (const m of [.68, L - .68]) { shield(F, f, m, z + H / 2, .42, .86); }
  // teeth and heavy blocks of the cornices
  F.fine(() => { const row = (a, b, step, w, z0, z1, d0, d1, st = trim) => { const k = Math.round((b - a) / step); for (let i = 0; i < k; i++) { const u = a + (i + .5) * (b - a) / k; F.block(f, u - w / 2, z0, u + w / 2, z1, d0, d1, st, { top: false, back: false }); } }; row(0, L, .3, .15, 58.42, 58.6, .12, .22); row(-.2, L + .2, .26, .13, 28.02, 28.13, .4, .5); row(0, L, .26, .13, 31.36, 31.47, .09, .17); row(-.3, L + .3, 1.02, .42, 58.98, 59.42, .34, 1.18); row(-.3, L + .3, 1.02, .3, 58.8, 58.98, .24, .8); });
}
// The shops: granite piers with scrolled capitals, glass between them up to the ledge, one bay with the way to the offices
function shops(F, s, o) {
  const { f, at, id, names, way } = o, land = (x, y) => s.height([x, y]), g = (u) => land(...f(u, 0, .9).slice(0, 2)), low = (a, b) => Math.min(g(a), g(b)) - .8, back = -.5, face = .28;
  at.forEach(([a, b], i) => {
    const end = i === 0 ? -1 : i === at.length - 1 ? 1 : 0, corner = end && (o === GRAN ? end > 0 : end < 0), x0 = end < 0 && corner ? a - face : a, x1 = end > 0 && corner ? b + face : b, z = Math.max(g(a), g(b)); F.rect(f, x0, z + .62, x1, 26.98, face, granite); for (const [u, p, q] of [[a, back, face], [b, face, back]]) if (!(corner && (end < 0 ? u === a : u === b))) F.quad(f(u, FOOT, p), f(u, FOOT, q), f(u, 26.98, q), f(u, 26.98, p), granite);
    F.block(f, x0 - (corner && end < 0 ? .1 : end < 0 ? 0 : .08), low(a, b), x1 + (corner && end > 0 ? .1 : end > 0 ? 0 : .08), z + .5, face, face + .1, granite, { back: false }).block(f, x0 - (end ? 0 : .04), z + .5, x1 + (end ? 0 : .04), z + .62, face, face + .06, granite, { back: false }); if (F.far) return;
    // the capital: two rolls, a plate, drops of leaves, and a rose in the band above
    const m = (a + b) / 2, w = (b - a) / 2; for (const e of [-1, 1]) roll(F, f, m + e * (w - .04), 26.62, .27, 0, face + .16, trim, e, { waist: .85, back: false }); bar(F, f, m - w + .1, 26.36, m + w - .1, 26.84, face, .09, trim); bar(F, f, m - w - .22, 26.86, m + w + .22, 26.98, 0, face + .2, trim);
    F.fine(() => { for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const c = f(m + e * (w - .16), 0, face + .06); lathe(F, c, [[.03, 26.38 - k * .15], [.085, 26.31 - k * .15], [.03, 26.23 - k * .15]].reverse(), carved, { sides: 6 }); } roll(F, f, m, 26.86, .11, face + .2, face + .28, carved, 1, { turns: 1, n: 8, back: false }); });
    bar(F, f, m - .36, 27.42, m + .36, 28.06, .32, .13, trim); F.fine(() => { roll(F, f, m, 27.74, .22, .45, .53, carved, 1, { turns: 1, n: 14, back: false }); for (let k = 0; k < 4; k++) bar(F, f, m - .32 + k * .17, 27.32, m - .19 + k * .17, 27.42, .36, .1, trim); });
  });
  for (let i = 0; i < at.length - 1; i++) {
    const a = at[i][1], b = at[i + 1][0], m = (a + b) / 2, z = Math.max(g(a), g(b)) + .02, name = names[i], top = 26.98, head = 24.1; F.quad(f(a, top, back), f(b, top, back), f(b, top, .3), f(a, top, .3), trim); if (F.far) { F.rect(f, a, FOOT, b, top, back, panes[1]); continue; }
    const q = o === GRAN && i === at.length - 2 || o === PEND && i === 0; if (i === way) {      // a frame of bronze round the doors of the offices, a lamp over them
      F.rect(f, a, FOOT, b, z, back, granite).rect(f, a, 24.6, b, top, back, panes[2]).quad(f(a, z, back), f(b, z, back), f(b, z, .3), f(a, z, .3), granite); if (F.part !== 'fine') room(F, s, f, a, b, z, head, { kind: 'lobby', deep: 3.4, id: 760 + id, d: back, doors: [m - 1.13], land, bar: bronze }); F.block(f, a, head, b, 24.6, back - .1, .12, bronze, { back: false }); F.bars(f, [a, 24.6, b, top], 3, 2, back, .08, bronze); const t = '470'; letters(F, f, t, m - textWidth(t, .32) / 2, head + .1, .32, .17, letter, 1.2); continue;
    }
    // shop windows with a light band over the doors for the name, and high panes above it
    const doors = b - a > 4.4 ? [i % 2 ? a + .5 : b - 2.8] : [m - 1.13]; if (F.part !== 'fine') room(F, s, f, a, b, z, head, { kind: 'shop', deep: q ? 2.4 : 3.2, id: 770 + id * 10 + i, d: back, doors, land, bar: black }); const sign = fascia[(i + id) % 3], h = .36; F.block(f, a, head, b, 24.85, back - .1, back + .25, sign, { back: false }); letters(F, f, name, m - textWidth(name, h) / 2, head + .2, h, back + .3, letter, 1.25);
    F.rect(f, a, 24.85, b, top, back, some(panes.slice(1, 5), id, i)); F.bars(f, [a, 24.85, b, top], Math.max(2, Math.round((b - a) / 1.15)), 3, back, .06, black);
  }
}

function draw(F, s) {
  const all = [[U1, V0 + 4], [U1, V1], [U0, V1], [U0, V0]].map((q) => pt(...q)), two = [[U1, V1], [U0, V1], [U0, V0]].map((q) => pt(...q)), cut = (p) => F.far ? [p[0], ...p.slice(1, -1).filter((q, i, l) => i % 4 === 0 || i === l.length - 1), p.at(-1)] : p;
  for (const p of [LEDGE, STRING, HIGH, CROWN]) F.cornice(two, cut(p), trim, { closed: false }); for (const o of [GRAN, PEND]) { wall(F, o); shops(F, s, o); }
  // the wall towards the lane beside the temple bank: the bands turn the corner and end, the rest is brick with plain windows; and the back with its light court
  const L = LEDGE.slice(1), section = [[0, FOOT], [0, 26.98], ...L.slice(0, -1), [0, 28.44], ...STRING, ...HIGH, ...CROWN.slice(0, -1), [.1, EDGE + .1], [.1, TOP], [0, TOP]], back = (f, id, cols) => F.grid(f, 0, f.l, FOOT, EDGE, cols, SILLS.map((z) => [z, z + 2]), { wall: rear, panes: F.far ? [panes[0], panes[1]] : panes, w: 1.25, deep: .25, lit: .1, id, sill: trim, rail: F.far ? null : green }), spread = (l, n) => Array.from({ length: n }, (_, i) => (i + .5) * l / n);
  { const f = side([U1, V0], [U1, V1]); back(f, 730, spread(f.l, 9)); sheet(F, f, [...section.map(([d, z]) => [f.l + d, z]), [f.l - .4, TOP], [f.l - .4, EDGE], [f.l - .01, EDGE], [f.l - .01, FOOT]], .06, trim); }
  const N0 = -2.84, N1 = 2.77, NV = -1.68; { const f = side([U0, V0], [N0, V0]); back(f, 731, spread(f.l, 4)); sheet(F, f, [[.01, FOOT], [.01, EDGE], [.4, EDGE], [.4, TOP], ...[...section].reverse().map(([d, z]) => [-d, z])], .06, trim); } { const f = side([N1, V0], [U1, V0]); back(f, 732, spread(f.l, 4)); } { const f = side([N0, V0], [N0, NV]); back(f, 733, spread(f.l, 4)); } { const f = side([N0, NV], [N1, NV]); back(f, 734, [1.6, 4]); } { const f = side([N1, NV], [N1, V0]); back(f, 735, spread(f.l, 4)); }
  F.flat([[N0, V0], [N1, V0], [N1, NV], [N0, NV]].map((q) => pt(...q, 26)), tar);
  // roof, parapet, the storey set back on top and the lift house
  const poly = [[U0, V0], [N0, V0], [N0, NV], [N1, NV], [N1, V0], [U1, V0], [U1, V1], [U0, V1]]; F.flat(poly.map((q) => pt(...q, ROOF)), tar);
  poly.forEach((p, i) => { const q = poly[(i + 1) % 8], front = i === 6 || i === 7, f = side(p, q), g = side(q, p), o = front ? .1 : 0, z = front ? TOP : EDGE + .25; F.rect(f, front ? -.1 : 0, EDGE - (front ? -.05 : 0), f.l + (front ? .1 : 0), z, o, front ? trim : rear).rect(g, 0, ROOF - .1, g.l, z, .35, box).quad(f(0, z, o), f(f.l, z, o), f(f.l, z, -.35), f(0, z, -.35), trim); });
  F.prism(rect(4.6, -13.6, 17, 8.4), ROOF - .1, 62, box, tar); F.prism(rect(-16.6, 2.4, 4.6, 8.4), ROOF - .1, 62, box, tar); F.prism(rect(-7, 1, 4.4, 6.8), 61.9, 65.2, box, tar); if (!F.far) { F.prism(rect(-12, -9, -9, -5), ROOF - .1, 61.2, box, box); lathe(F, pt(-4, 4), [[.1, 65.1], [.05, 72]], box, { sides: 6 }); }
}

export function base(s) { s.solid([[U0 - .28, V0], [U1, V0], [U1, V1 + .28], [U0 - .28, V1 + .28]].map((q) => pt(...q)), ROOF); }
export const part = {
  at: [...AT, 40], r: 30,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
