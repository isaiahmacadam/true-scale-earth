// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The street level of the hotel of 1927 at 801 West Georgia Street: stone piers on grey granite, shop windows with rooms behind them, the entrance, the long
// metal canopies with the raised letters on them, the flags on their slanted poles, and the tall upright sign at the corner; and its light after dark.
// Source: openly licensed photos of 2011 to 2020 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the rooms, the ground floor along Howe Street behind its trees. HOTEL GORGEOUS and the other names are our own.
// 3D made with: Claude Opus 5.6
import { frame as between } from '../../../../src/world/front.js';
import { rib } from '../../../../src/world/gothic.js';
import { lathe } from '../../../../src/world/classical.js';
import { room } from '../../../../src/world/lobby.js';
import { edge, GLYPHS, tubes } from '../../../../src/world/neon.js';
import { sheetOn, wash } from '../../../../src/world/wash.js';
import { caps, capsWidth, make, words } from './hotels-parts.js';
import { BACK, bronze, COLS, copper, dark, frame, georgia, gold, granite, H, howe, iron, joint, left, MID, NO, pane, pt, reveal, SIDE, stone, strip, W, white } from './georgia-parts.js';

const HEAD = 31.72, TOP = 32.32, SHOPS = [[2.18, 7.12], [8.76, 14.46], [15.78, 21.1], [29.68, 34.55]], DOOR = [23.06, 27.26, 31.92], cols = COLS.howe.slice(3, 9), GATE = cols[4], brassy = { c: '#86703f', r: .4, m: .4 }, ribbed = { c: '#3b3e41', r: .55 }, groove = { c: '#2a2c2f', r: .6 }, lit = { c: '#f4ead2', r: .5, glow: .55 }, under = { c: '#cfc6ae', r: .7, glow: .05 }, clay = { c: '#7b4b36', r: .85 }, soil = { c: '#3a2f26', r: 1 }, behind = { c: '#6c777a', r: .35, glow: .06 }, red = { c: '#7c2f2b', r: .8 };
const low = (s, f, a, b) => Math.min(...[a, (a + b) / 2, b].map((u) => s.height(f(u, 0, .3).slice(0, 2)))), inside = { bar: frame, d: -.32 };

// a pier of stone blocks on a foot of granite
function pier(F, s, f, a, b, ends) {
  const g = low(s, f, a, b) - .4, foot = Math.max(30.15, g + 1.1); F.block(f, a, foot, b, TOP, -.34, 0, stone, { back: false, top: false, under: false }).block(f, a, g, b, foot, -.34, .05, granite, { back: false, under: false }); if (F.far) return;
  F.fine(() => { for (let z = foot + .54; z < TOP - .1; z += .54) F.rect(f, a, z - .015, b, z + .015, .006, joint); if (b - a > 1.7) for (let z = foot, i = 0; z < TOP - .1; z += .54, i++) { const u = a + (b - a) * (i % 2 ? .62 : .38); F.rect(f, u - .012, z, u + .012, Math.min(TOP, z + .54), .006, joint); } });
}
// a shop window over a foot of granite, the name of the shop on the glass
function shop(F, s, f, a, b, id, name, kind = 'lobby') {
  const g = low(s, f, a, b), foot = g + .55; F.rect(f, a, HEAD, b, TOP, 0, stone).quad(f(a, HEAD, -.34), f(b, HEAD, -.34), f(b, HEAD, 0), f(a, HEAD, 0), stone).block(f, a, g - .4, b, foot, -.36, -.12, granite, NO); if (F.far) { const n = Math.max(1, Math.round((b - a) / 1.7)); F.rect(f, a, foot, b, HEAD, -.3, pane(.5, id, 3)).rect(f, a, foot + .5, b, foot + 1.05, -.297, behind); for (let i = 1; i < n; i++) F.rect(f, a + (b - a) * i / n - .04, foot, a + (b - a) * i / n + .04, HEAD, -.29, frame); return F; }
  if (F.part !== 'fine') room(F, s, f, a, b, Math.max(g + .12, 29.2), HEAD, { ...inside, deep: 4.2, kind, id, bay: 1.7, lamps: 2 }); F.bar(f, a, HEAD - .42, b, HEAD - .34, -.33, -.24, frame); if (name) F.fine(() => words(F, f, name, (a + b) / 2, HEAD - .26, .1, -.3, lit, 1.4));
}
// a door that lies back in the wall, lamps over it, plants in pots beside it
function entrance(F, s, f, [a, b, top], id) {
  const m = (a + b) / 2, g = s.height(f(m, 0, .4).slice(0, 2)), z = g + .03, d = -1.7; F.rect(f, a, top, b, TOP, 0, stone); if (F.far) { F.rect(f, a, z - .3, b, top, d, pane(1, id, 3)); for (const u of [a + .15, m - 1.1, m, m + 1.1, b - .15]) F.rect(f, u - .06, z, u + .06, top, d + .01, brassy); return F; }
  F.quad(f(a, z, .02), f(b, z, .02), f(b, z, d), f(a, z, d), granite).rect(f, a, z - .5, b, z, .02, granite); reveal(F, f, [a, z, b, top], d, stone, granite); if (F.part !== 'fine') room(F, s, f, a + .3, b - .3, z, top - .06, { d, deep: 6, kind: 'lobby', bar: brassy, doors: [m - 1.13], id, lamps: 1.8 }); for (const [p, q] of [[a, a + .3], [b - .3, b]]) F.block(f, p, z, q, top, d - .05, d + .12, stone, NO); F.rect(f, a + .3, top - .1, b - .3, top, d + .02, brassy);
  F.fine(() => { for (const e of [-1, 1]) { const u = m + e * (b - a) * .28; lathe(F, f(u, 0, -.8), [[.02, top - .09], [.12, top - .08], [.14, top]], lit, { sides: 10 }); } });
}
const pot = (F, f, u, z, d) => { lathe(F, f(u, 0, d), [[.24, z], [.36, z + .5], [.38, z + .52], [.38, z + .58], [.33, z + .58], [.32, z + .52], [.02, z + .53]], dark, { sides: F.far ? 6 : 14 }); };
// A canopy of metal: from a to b along the wall, `out` deep, its ornamented edge between z0 and z1, lamps underneath, rods up to the wall
function canopy(F, f, a, b, z0, z1, out, top, { rods = [], strip: line = false, ends = [true, true] } = {}) {
  F.quad(f(a, z1, out), f(b, z1, out), f(b, z1 + .1, 0), f(a, z1 + .1, 0), top).quad(f(a, z0, 0), f(b, z0, 0), f(b, z0, out - .04), f(a, z0, out - .04), under).rect(f, a, z0, b, z1, out, copper); for (const [u, e, on] of [[a, 0, ends[0]], [b, 1, ends[1]]]) if (on) { const p = [f(u, z0, 0), f(u, z0, out), f(u, z1, out), f(u, z1 + .1, 0)]; F.quad(...(e ? p.reverse() : p), copper); }
  if (F.far) return; F.block(f, a, z1 - .06, b, z1 + .03, out, out + .05, copper, { back: false }).block(f, a, z0 - .03, b, z0 + .04, out - .06, out + .03, copper, { back: false }); if (line) F.block(f, a + .2, z0 - .03, b - .2, z0, out - .5, out - .38, { c: '#fff3d8', r: .4, glow: .7 }, { back: true, top: false });
  F.fine(() => { const n = Math.round((b - a) / .16), w = (b - a) / n; for (let i = 0; i < n; i++) F.rect(f, a + (i + .3) * w, z0 + .07, a + (i + .7) * w, z1 - .1, out + .012, groove); for (let u = a + 1.2; u < b - .4; u += 2.4) lathe(F, f(u, 0, out * .5), [[.02, z0 - .035], [.09, z0 - .03], [.12, z0]], lit, { sides: 8 }); for (const u of rods) { F.s.rod(f(u, z1 + .03, out - .2), f(u, z1 + 1.02, .02), .02, iron, 6); lathe(F, f(u, 0, .02), [[.07, z1 + .95], [.07, z1 + 1.09]], iron, { sides: 6 }); } });
}
// Raised letters on a rail: bronze with a pale edge; from behind one sees their backs
function title(F, f, t, u, z, d, h, o) {
  const back = { tri: (a, b, c, st) => F.tri(a, c, b, st), quad: () => back }, w = capsWidth(t, h, o); F.block(f, u - w / 2 - .1, z - .12, u + w / 2 + .1, z - .05, d - .05, d + .02, copper, { back: true }); caps(F, f, t, u, z, h, d, bronze, { ...o, deep: .1, side: white }); if (!F.far) caps(back, f, t, u, z, h, d, bronze, { ...o, deep: 0 });
}
const outline = (f, t, u, z, h, d, { w = .66, gap = .16 } = {}, look = {}) => { const wide = (c) => c === 'I' ? .5 : c === ' ' ? .6 : 1, runs = []; let x = u - capsWidth(t, h, { w, gap }) / 2; for (const c of t) { const l = wide(c) * w * h; if (c !== ' ') runs.push(...edge(f, GLYPHS.plain[c], x + (l - w * h) / 2, z, w * h, h, d, .012, { c: '#fff0cf', r: .018, glow: .05, power: .42, ...look })); x += l + gap * h; } return runs; };
const NAME = 'HOTEL GORGEOUS', LETTERS = { w: .78, gap: .2 }, ON = [[georgia, 26.12, 2.02], [howe, GATE, 1.62]];

// The upright sign: a tall plate that points out of the corner, to be read from both streets
const out = (k) => pt(W + k * Math.SQRT1_2, -k * Math.SQRT1_2), LO = 38.1, HI = 51.6, MIDDLE = 1.725, HALF = .925, SIGN = [between(out(0), out(4)), between(out(4), out(0))], mid = (i) => i ? 4 - MIDDLE : MIDDLE, bend = (g, m) => (u, z, d = 0) => g(u, z, d + .3 * Math.max(0, 1 - ((u - m) / 1.6) ** 2)), WORD = [...'GORGEOUS'].map((c, i) => [c, 48.62 - .9 - i * 1.14]), pill = (m, w, n = 10) => [...Array.from({ length: n + 1 }, (_, i) => [m + Math.cos(i / n * Math.PI) * w, HI - HALF + Math.sin(i / n * Math.PI) * w]), ...Array.from({ length: n + 1 }, (_, i) => [m - Math.cos(i / n * Math.PI) * w, LO + HALF - Math.sin(i / n * Math.PI) * w])];
function sign(F) {
  SIGN.forEach((g, i) => {
    const m = mid(i), b = bend(g, m); F.shape(g, pill(m, HALF, F.far ? 4 : 10), 0, .15, gold); F.shape(g, pill(m, HALF - .15, F.far ? 4 : 10), .15, .155, ribbed); for (const [c, z] of WORD) caps(F, g, c, m, z, .9, .155, bronze, { w: .8, deep: .07, side: white });
    // the bowed band with HOTEL on it
    const n = F.far ? 2 : 10, a = m - 1.55, l = 3.1; for (let k = 0; k < n; k++) { const [p, q] = [a + l * k / n, a + l * (k + 1) / n]; F.quad(b(p, 49, .1), b(q, 49, .1), b(q, 50.2, .1), b(p, 50.2, .1), gold).quad(b(p, 50.2, .1), b(q, 50.2, .1), g(q, 50.2, 0), g(p, 50.2, 0), gold).quad(g(p, 49, 0), g(q, 49, 0), b(q, 49, .1), b(p, 49, .1), gold); } for (const [u, e] of [[a, 0], [a + l, 1]]) { const v = [g(u, 49, 0), b(u, 49, .1), b(u, 50.2, .1), g(u, 50.2, 0)]; F.quad(...(e ? v.reverse() : v), gold); }
    if (F.far) return; for (const z of [49.06, 50.1]) for (let k = 0; k < n; k++) { const [p, q] = [a + l * k / n, a + l * (k + 1) / n]; F.quad(b(p, z, .13), b(q, z, .13), b(q, z + .05, .13), b(p, z + .05, .13), brassy); } caps(F, b, 'HOTEL', m, 49.36, .5, .105, lit, { w: .74, gap: .24, deep: .02 });
    F.fine(() => { rib(F, g, pill(m, HALF - .1, 12), .07, .15, .2, brassy, { closed: true }); for (let k = -4; k <= 4; k++) { const u = m + k * .16, y = Math.sqrt(Math.max(0, (HALF - .2) ** 2 - (k * .16) ** 2)); F.rect(g, u - .012, LO + HALF - y, u + .012, 49, .157, groove).rect(g, u - .012, 50.2, u + .012, HI - HALF + y, .157, groove); } });
  });
  // two arms into the corner, each on a plate
  for (const z of [40.4, 49.5]) { F.s.rod([...out(-.1), z], [...out(.85), z], .06, iron, 8); if (!F.far) for (const g of [georgia, howe]) { const u = g === georgia ? W - .5 : 0; F.block(g, u, z - .45, u + .5, z + .45, 0, .04, { c: '#d9d5c8', r: .6 }, NO); } }
}

function georgiaSide(F, s) {
  const f = georgia; let u = 0; for (const [a, b] of [...SHOPS.slice(0, 3), DOOR, SHOPS[3]]) { pier(F, s, f, u, a); u = b; } pier(F, s, f, u, W);
  SHOPS.forEach(([a, b], i) => shop(F, s, f, a, b, 810 + i, ['LEFT AT THE LOBBY', 'LEFT AT THE LOBBY', '', 'THE LAST CROISSANT'][i], 'lobby')); entrance(F, s, f, DOOR, 801); F.fine(() => words(F, f, '801', 25.16, 32.0, .17, .02, bronze, 1.5));
  canopy(F, f, .2, 6.0, 31.95, 32.2, 1.5, dark); canopy(F, f, 6.0, 30.7, 32.2, 32.5, 2.3, copper, { rods: [7.35, 11.77, 15.1, 18.48, 21.9, 25.3, 29.35], strip: true }); title(F, f, NAME, 26.12, 32.9, 2.02, .62, LETTERS);
  for (const [a, b] of [[23.0, 0], [27.35, 0]]) { const z = s.height(f(a, 0, .75).slice(0, 2)); pot(F, f, a, z, .75); }
  // the café puts tables out in front of its window
  F.fine(() => { for (const u of [30.6, 32.2, 33.8]) { const p = f(u, 0, 1.0), z = s.height(p.slice(0, 2)); lathe(F, p, [[.2, z], [.2, z + .02], [.03, z + .04], [.03, z + .7], [.32, z + .71], [.32, z + .74], [.01, z + .745]], iron, { sides: 14 }); for (const e of [-1, 1]) { const q = u + e * .58; F.block(f, q - .2, z + .42, q + .2, z + .46, .8, 1.2, clay, { back: true }); F.block(f, q + e * .18 - .02, z + .46, q + e * .18 + .02, z + .86, .82, 1.18, clay, { back: true }); for (const [i, j] of [[-.18, .82], [.18, .82], [-.18, 1.18], [.18, 1.18]]) F.s.rod(f(q + i, z, j), f(q + i, z + .43, j), .013, iron, 4); } } });
}
function howeSide(F, s) {
  const f = howe, wide = 1.22, open = cols.map((m, i) => [m - wide - (i === 4 ? .3 : 0), m + wide + (i === 4 ? .3 : 0), DOOR[2]]); let u = 0;
  // two barred windows in the stone near the corner, two at the far end
  const small = [SIDE.howe[0], SIDE.howe[1], SIDE.howe[2], SIDE.howe[3]], holes = [...small.slice(0, 2).map((m) => [m - .8, m + .8, 0]), ...open, ...small.slice(2).map((m) => [m - .8, m + .8, 0])];
  holes.forEach(([a, b, d], i) => { pier(F, s, f, u, a); u = b; const m = (a + b) / 2; if (d && i === 6) return entrance(F, s, f, [a, b, d], 802); if (d) return shop(F, s, f, a, b, 820 + i, ['', '', 'BARELY A WORD', '', 'QUITE A FEW WORDS', '', '', 'HOWE NICE'][i] || '', 'lobby');
    const g = low(s, f, a, b), lo = 30.25; F.rect(f, a, g - .4, b, lo, 0, granite).rect(f, a, HEAD, b, TOP, 0, stone).rect(f, a, lo, b, HEAD, -.3, pane(.6, i, 9)); reveal(F, f, [a, lo, b, HEAD], -.3, stone, granite); if (!F.far) F.fine(() => { for (let k = 0; k <= 8; k++) F.s.rod(f(a + (b - a) * k / 8, lo, -.08), f(a + (b - a) * k / 8, HEAD, -.08), .016, iron, 5); for (const z of [lo + .1, HEAD - .12]) F.block(f, a, z - .02, b, z + .02, -.1, -.06, iron, NO); }); });
  pier(F, s, f, u, H); canopy(F, f, .4, 34.6, 32.0, 32.3, 1.9, copper, { rods: [12.4, ...cols.slice(0, 5).map((m) => m + 1.69), 34.3], strip: true }); title(F, f, NAME, GATE, 32.72, 1.62, .56, LETTERS);
  F.fine(() => { for (const [f2, u2] of [[howe, 1.2], [georgia, W - 1.1]]) { F.block(f2, u2 - .42, 30.6, u2 + .42, 31.5, 0, .035, dark, NO); F.block(f2, u2 - .45, 30.57, u2 + .45, 31.53, 0, .02, brassy, NO); words(F, f2, 'HOTEL', u2, 31.18, .15, .04, lit, 1.6); words(F, f2, 'GORGEOUS', u2, 30.95, .13, .04, lit, 1.6); words(F, f2, 'SINCE 1927', u2, 30.73, .08, .04, lit, 1.4); } });
  for (const u of [GATE - 1.75, GATE + 1.75]) pot(F, f, u, s.height(f(u, 0, .75).slice(0, 2)), .75);
}
// The flags lean out from the piers between the tall windows
const HANG = [[georgia, [11.65, 15.04, 18.48, 21.9, 25.3], ['canada', 'bc', 'vancouver', 'bc', 'canada']], [howe, [16.67, 20.05, 23.43, 26.81, 30.18], ['canada', 'vancouver', 'bc', 'vancouver', 'canada']]];
function poles(F) { for (const [f, l] of HANG) for (const u of l) { F.block(f, u - .12, 34.5, u + .12, 34.8, .06, .22, iron, NO); F.s.rod(f(u, 34.65, .15), f(u, 36.75, 1.75), .028, { c: '#d9d6cc', r: .4 }, 6); if (!F.far) lathe(F, f(u, 0, 1.77), [[.01, 36.73], [.055, 36.78], [.01, 36.84]], gold, { sides: 8 }); } }

export function base(s) {
  for (const [f, l, k] of HANG) l.forEach((u, i) => { const p = f(u, 36.65, 1.68); s.flag(k[i], p[0], p[1], p[2], 1.5); });
  for (const [f, u] of [[georgia, 23.0], [georgia, 27.35], [howe, GATE - 1.75], [howe, GATE + 1.75]]) { const p = f(u, 0, .75), z = s.height(p.slice(0, 2)); s.shrub(p[0], p[1], z + .55, .34, 1.15); s.solid([[-.35, .45], [.35, .45], [.35, 1.05], [-.35, 1.05]].map(([a, d]) => f(u + a, 0, d).slice(0, 2)), z + .6); }
  // light: warm lamps on the ledge under the carved shields, others at the foot of the piers, letters edged in white
  const lampsAt = (key) => COLS[key].map((m) => m), sheets = [], sparks = [], around = (f, L, at, w, z0, z1, d, n, lamps) => { for (let i = 0; i <= at.length; i++) { const p = i ? at[i - 1] + w : .05, q = i < at.length ? at[i] - w : L - .05; sheets.push([sheetOn(f, p, z0, q, z1, d), Math.max(2, Math.round((q - p) * 2.4)), n, lamps]); } };
  for (const [f, key, L] of [[georgia, 'georgia', W], [howe, 'howe', H]]) { const c = lampsAt(key), g = c.slice(1).map((m, i) => (m + c[i]) / 2); const l = [...g, c[0] - 1.7, c.at(-1) + 1.7].map((u) => ({ at: f(u, 65.3, .6), c: '#ffb765', power: .9 })).concat(c.map((u) => ({ at: f(u, 67.5, .95), c: '#ffc27a', power: .42 }))); around(f, L, c, .63, 64.8, 67.12, .1, 8, l); for (const [z0, z1, d, n] of [[67.12, 68.72, .215, 6], [69.06, 70.28, .07, 4]]) sheets.push([sheetOn(f, .05, z0, L - .05, z1, d), Math.round(L * 2.2), n, l]); for (const { at } of l.slice(0, g.length + 2)) sparks.push(at);
    const a = MID[key], step = (a[3] - a[2]) / 5, low = [...Array.from({ length: 7 }, (_, i) => a[2] + (i - .5) * step).map((u) => [u, .07]), ...SIDE[key].flatMap((m) => [[m - 1.5, .28], [m + 1.5, .28]])].map(([u, power]) => ({ at: f(u, 33.3, .4), c: '#ffc27a', power })); sheets.push([sheetOn(f, .05, 32.98, L - .05, 33.7, .11), Math.round(L * 2), 3, low]); around(f, L, [...SIDE[key], ...Array.from({ length: 6 }, (_, i) => a[2] + i * step)].sort((p, q) => p - q), .94, 33.7, 37.6, .11, 10, low); sheets.push([sheetOn(f, .05, 37.6, L - .05, 38.55, .11), Math.round(L * 2), 3, low]); }
  wash(s, sheets, { veil: .35 }); s.sparks(sparks, { c: '#ffc27a', size: .45, power: .5 });
  tubes(s, [...ON.flatMap(([f, u, d], i) => outline(f, NAME, u, i ? 32.72 : 32.9, i ? .56 : .62, d + .115, LETTERS)), ...SIGN.flatMap((g, i) => [...WORD.flatMap(([c, z]) => outline(g, c, mid(i), z, .9, .235, { w: .8 }, { r: .03, glow: .2 })), ...outline(bend(g, mid(i)), 'HOTEL', mid(i), 49.36, .5, .135, { w: .74, gap: .24 }, { r: .016, glow: .1 })])]);
  for (const [f, u, d, z, reach, power] of [[georgia, 9, 1.2, 32.1, 9, .25], [georgia, 14.5, 1.2, 32.1, 9, .25], [georgia, 20, 1.2, 32.1, 9, .25], [georgia, 25.2, 1.2, 32.1, 11, .4], [georgia, 32, 1, 31.9, 8, .2], [howe, 6, 1.1, 31.9, 8, .2], [howe, 15, 1.1, 31.9, 9, .25], [howe, 22, 1.1, 31.9, 9, .25], [howe, GATE, 1.1, 31.9, 11, .4]]) { const p = f(u, z, d); s.lamp(...p, z - s.height(p.slice(0, 2)), { reach, power, glow: false }); }
}
export const parts = [make([...pt(W / 2, -1), 31], 19, georgiaSide), make([...pt(W + 1, H / 2), 31], 24, howeSide)], above = [make([...out(1.7), 45], 7, sign), make([...pt(W, 0), 36], 30, poles)];
