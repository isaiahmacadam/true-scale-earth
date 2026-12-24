// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hotel of 1927 at 801 West Georgia Street above its ground floor: mixed brown brick between pale stone, tall windows with iron rails and fluted
// piers, vases of flowers on the ledge, carved shields over the top windows, the balustrade; and the plain sides at the back.
// Source: nineteen openly licensed photos of 2011 to 2018, two of them solved for their camera, and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the windows of the back, and of the side to the neighbour, which no photo shows.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../../src/world/front.js';
import { flat, rib, wall } from '../../../../src/world/gothic.js';
import { panel } from '../../../../src/world/classical.js';
import { make } from './hotels-parts.js';
import { around, ATTIC, BACK, basket, brick, COLS, crest, field, fold, frame, georgia, H, howe, IN, iron, joint, lace, left, LOW, marble, MID, NO, pane, pt, rear, reveal, room, ROWS, SHIELDS, shield, SIDE, sill, stone, strip, surround, vein, W, WIDE } from './georgia-parts.js';

const FOOT = 33.72, HEADS = { mid: 37.6, side: 37.17 }, DEEP = .15, SET = .34, half = .935;
const hole = (m, w, [a, b]) => [flat(m, w, a, b), 0];

// stone blocks on a corner, course by course, their edge biting into the brick. u0: the outer end, e: 1 runs to the right, -1 to the left; over: 1 where it goes on round the corner
function quoins(F, f, u0, e, z0, z1, wide, narrow, over) {
  const n = Math.round((z1 - z0) / .54), h = (z1 - z0) / n, t = .035; if (F.far) { const cut = (a, b, z0, z1) => { if (Math.abs(b - a) > .01) F.rect(f, Math.min(u0 + e * a, u0 + e * b), z0, Math.max(u0 + e * a, u0 + e * b), z1, .02, stone); }; cut(0, narrow || 0, z0, z1); if (narrow) for (let i = 0; i < n; i += 2) cut(narrow, wide, z0 + i * h, z0 + (i + 1) * h); return F; }
  for (let i = 0; i < n; i++) { const L = i % 2 ? narrow : wide, a = z0 + i * h; if (!L) continue; const cuts = wide > 1 ? i % 2 ? [0, .95, L] : [0, .48, 1.42, L] : [0, L]; F.rect(f, Math.min(u0, u0 + e * L), a, Math.max(u0, u0 + e * L), a + h, .012, joint); for (let k = 1; k < cuts.length; k++) { const p = u0 + e * cuts[k - 1], q = u0 + e * cuts[k], g = .014, first = k === 1 && over; const x0 = Math.min(p, q) + (e > 0 && first ? -t : g), x1 = Math.max(p, q) - (e < 0 && first ? -t : g); F.block(f, x0, a + g, x1, a + h - g, 0, t, stone, NO); } }
  return F;
}
// A tall window of the great rooms: a slab of dark marble behind an iron rail at its foot, small panes in black frames, curtains
function tall(F, f, m, z1, mid, d, ...k) {
  const a = m - half, b = m + half, z0 = FOOT, y = 34.52, on = rnd(...k, 4) < .4; F.rect(f, a, y, b, z1, d, on ? lace(1, 1) : F.far ? pane(0, ...k) : lace(0, ...k)).rect(f, a, z0, b, y, d + .02, marble); reveal(F, f, [a, z0, b, z1], d, stone); if (F.far) {      // seen by phones from across the street: the bars of the panes, a strip of the room between the curtains, the iron rail
    F.rect(f, m - half * .25, y, m + half * .25, z1, d + .008, pane(on ? 1 : 0, ...k)); for (const u of [a + .06, a + .46, m, b - .46, b - .06]) F.rect(f, u - .04, y, u + .04, z1, d + .02, frame); for (const z of [y + .04, y + (z1 - y) * .32, y + (z1 - y) * .62, z1 - .06]) F.rect(f, a, z - .035, b, z + .035, d + .02, frame);
    return F.rect(f, a, 34.52, b, 34.62, -.06, iron);
  }
  const g = pane(on ? 1 : 0, ...k); F.rect(f, m - half * .2, y, m + half * .2, z1, d + .006, g); F.fine(() => { for (let i = 0; i < 14; i++) { const u = a + .06 + i * .13 + rnd(...k, i, 5) * .05; if (Math.abs(u + .02 - m) > half * .22 && u < b - .08) F.rect(f, u, y, u + .035 + rnd(...k, i, 6) * .03, z1, d + .004, fold(on)); } }); const posts = mid ? [a + .05, a + .44, b - .44, b - .05] : [a + .05, b - .05], h = (y + z1) / 2 + .1;
  for (const u of posts) F.block(f, u - .05, y, u + .05, z1, d, d + .12, frame, NO); for (const z of [y + .04, h, z1 - .05]) F.block(f, a, z - .045, b, z + .045, d, d + .1, frame, NO);
  F.fine(() => { const cols = mid ? [a + .245, a + .44 + .33, b - .44 - .33, b - .245] : [1, 2, 3, 4].map((i) => a + i * (b - a) / 5); for (const u of cols) F.rect(f, u - .016, y, u + .016, z1, d + .05, frame); for (const [p, q, n] of [[y + .04, h, 3], [h, z1 - .05, 3]]) for (let i = 1; i < n; i++) { const z = p + (q - p) * i / n; F.rect(f, a, z - .016, b, z + .016, d + .052, frame); }
    for (let i = 0; i < 9; i++) { const x = a + .1 + rnd(...k, i) * (b - a - .4), z = z0 + .12 + rnd(...k, i, 2) * .5, l = .12 + rnd(...k, i, 3) * .3; F.quad(f(x, z, d + .026), f(x + l, z + .09, d + .026), f(x + l + .05, z + .13, d + .026), f(x + .03, z + .05, d + .026), vein); }
    const r = -.06, top = 34.6; for (const z of [z0 + .1, top - .08]) F.block(f, a, z - .02, b, z + .02, r - .02, r + .02, iron, NO); const n = 17; for (let i = 0; i <= n; i++) { const u = a + .02 + (b - a - .04) * i / n, w = i % n ? .009 : .02; F.block(f, u - w, z0, u + w, top, r - w, r + w, iron, { ...NO, under: false }); F.tri(f(u - .028, top, r + .012), f(u + .028, top, r + .012), f(u, top + .1, r), iron); } }); return F;
}
// a flat pier with grooves
function fluted(F, f, m, z0, z1, w = .43) { F.block(f, m - w, z0, m + w, z1, 0, .06, stone, { ...NO, under: false }).block(f, m - w - .03, z0, m + w + .03, z0 + .5, 0, .09, stone, NO); if (!F.far) F.fine(() => { const n = 7, p = w * 2 / n; for (let i = 0; i <= n; i++) { const u = m - w + i * p; F.block(f, Math.max(m - w, u - .035), z0 + .5, Math.min(m + w, u + .035), z1, .06, .095, stone, { ...NO, top: false }); } }); return F; }
// the band of loops over the tall windows
function loops(F, f, a, b, z0, z1) { panel(F, f, a, z0, b, z1, 0, stone, { w: .04, out: .05 }); if (F.far) return F; return F.fine(() => { const n = Math.round((b - a) / .3), w = (b - a - .12) / n, m = (z0 + z1) / 2, r = (z1 - z0) / 2 - .07; for (let i = 0; i < n; i++) { const u = a + .06 + (i + .5) * w; rib(F, f, Array.from({ length: 8 }, (_, j) => [u + Math.cos(j / 8 * Math.PI * 2) * w * .42, m + Math.sin(j / 8 * Math.PI * 2) * r]), .035, 0, .05, stone, { closed: true }); F.shape(f, [[u, m - r * .6], [u + w * .16, m], [u, m + r * .6], [u - w * .16, m]], 0, .045, stone); } }); }

function lower(F, f, key) {
  const [c0, c1, w0, w1] = MID[key], L = f.l, at = SIDE[key], cols = COLS[key], bays = Array.from({ length: 6 }, (_, i) => w0 + (w1 - w0) * i / 5), p = (w1 - w0) / 5;
  // plain base course, then brick with tall windows left and right, stone in the middle
  F.rect(f, 0, 32.3, L, 32.82, .0, stone).rect(f, 0, 32.9, L, 33.66, .0, field);
  for (const [a, b] of [[0, c0], [c1, L]]) wall(F, f, a, b, FOOT, 38.62, at.filter((m) => m > a && m < b).map((m) => hole(m, half, [FOOT, HEADS.side])), brick);
  wall(F, f, c0, c1, FOOT, 38.62, bays.map((m) => hole(m, half, [FOOT, HEADS.mid])), stone);
  for (const m of bays) { tall(F, f, m, HEADS.mid, true, -SET, L, Math.round(m * 9)); if (!F.far) { F.fine(() => { const t = .14, a = m - half, b = m + half; for (const q of [[a - t, FOOT, a - t + .04, HEADS.mid + t], [b + t - .04, FOOT, b + t, HEADS.mid + t], [a - t, HEADS.mid + t - .04, b + t, HEADS.mid + t]]) F.block(f, ...q, 0, .035, stone, NO); }); loops(F, f, m - p / 2 + .5, m + p / 2 - .5, 38.04, 38.58); } }
  for (let i = 0; i <= 6; i++) fluted(F, f, w0 + (i - .5) * p, 32.94, 38.64);
  for (const m of at) { tall(F, f, m, HEADS.side, false, -SET, L, Math.round(m * 9)); surround(F, f, m, half, FOOT, HEADS.side, .27, stone, .05, .62); strip(F, f, m - 1.36, m + 1.36, [[0, 37.62], [.1, 37.66], [.13, 37.74], [.2, 37.77], [.2, 37.83], [0, 37.88]], stone); if (!F.far) F.fine(() => { panel(F, f, m - .42, 37.24, m + .42, 37.6, .05, stone, { w: .03, out: .035 }); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * 2 - 1; F.block(f, m + t * .27 - .045, 37.36 + t * t * .1, m + t * .27 + .045, 37.43 + t * t * .12, .05, .09, sill, NO); } }); }
  for (const m of SHIELDS[key]) shield(F, f, m); quoins(F, f, key === 'howe' ? 0 : L, key === 'howe' ? 1 : -1, FOOT, 38.62, 2.1, 1.82, true); quoins(F, f, key === 'howe' ? L : 0, key === 'howe' ? -1 : 1, FOOT, 38.62, 2.1, 1.82, key !== 'howe');
  quoins(F, f, c0, -1, FOOT, 38.62, .0, .42, false); quoins(F, f, c1, 1, FOOT, 38.62, .0, .42, false);
  // the low storey between the two ledges: windows in stone frames, brick between them only near the ends
  const b0 = c0 + .36, b1 = c1 - .15; for (const [a, b] of [[0, b0], [b1, L]]) wall(F, f, a, b, 39.3, 41.8, cols.filter((m) => m > a && m < b).map((m) => hole(m, WIDE, LOW)), brick); wall(F, f, b0, b1, 39.3, 41.8, cols.filter((m) => m > b0 && m < b1).map((m) => hole(m, WIDE, LOW)), field);
  for (const m of cols) { reveal(F, f, [m - WIDE, LOW[0], m + WIDE, LOW[1]], -DEEP, stone); room(F, f, m, WIDE, LOW, -DEEP, .3, L, Math.round(m * 9), 1); surround(F, f, m, WIDE, LOW[0] - .04, LOW[1], .25, stone, .05); }
  for (let i = 0; i <= 6; i++) F.block(f, w0 + (i - .5) * p - .42, 39.3, w0 + (i - .5) * p + .42, 41.8, 0, .05, stone, { ...NO, under: false }); for (let i = 0; i <= 6; i++) basket(F, f, w0 + (i - .5) * p, 42.04);
  for (const [u, e] of [[0, 1], [L, -1]]) if (F.far) F.rect(f, Math.min(u, u + e * 1.7), 39.3, Math.max(u, u + e * 1.7), 41.8, .02, stone); else for (let i = 0; i < 5; i++) { const w = i % 2 ? 1.5 : 1.78, over = (key === 'howe') === (u === 0) || key !== 'howe' ? .03 : 0; F.block(f, e > 0 ? -over : L - w, 39.3 + i * .5, e > 0 ? w : L + over, 39.8 + i * .5, 0, .03, stone, NO); }
}
// eight storeys of rooms in brick, and the top floor with its carved shields
function rooms(F, f, key, z0 = 42.0) {
  const L = f.l, cols = COLS[key]; wall(F, f, 0, L, z0, 64.1, cols.flatMap((m) => ROWS.map((r) => hole(m, WIDE, r))), brick); wall(F, f, 0, L, 64.6, 68.9, cols.map((m) => hole(m, WIDE, ATTIC)), brick);
  for (const m of cols) {
    ROWS.forEach((r, i) => { const o = [m - WIDE, r[0], m + WIDE, r[1]]; reveal(F, f, o, -DEEP, brick, sill); room(F, f, m, WIDE, r, -DEEP, .3, L, Math.round(m * 9), i); if (!F.far && i) F.block(f, o[0] - .04, r[0] - .13, o[2] + .04, r[0], 0, .03, sill, NO); });
    reveal(F, f, [m - WIDE, ATTIC[0], m + WIDE, ATTIC[1]], -DEEP, stone); room(F, f, m, WIDE, ATTIC, -DEEP, .3, L, Math.round(m * 9), 9); surround(F, f, m, WIDE, 64.68, ATTIC[1], .3, stone, .06); F.block(f, m - WIDE, 64.68, m + WIDE, ATTIC[0], 0, .03, stone, NO); crest(F, f, m);
  }
  // smooth stone with level joints at both ends of the top floor
  for (const [u, e] of [[0, 1], [L, -1]]) { const over = key === 'howe' && u ? 0 : .04, a = e > 0 ? -over : L - 1.32, b = e > 0 ? 1.32 : L + over; if (F.far) F.rect(f, a, 64.7, b, 68.8, .04, stone); else for (let i = 0; i < 6; i++) { const z = 64.7 + i * .68; F.block(f, a, z + (i ? .025 : 0), b, z + .655, 0, .04, stone, NO).rect(f, a + over, z + .65, b - (e < 0 ? over : 0), z + .71, .008, joint); } }
}
// the ledges that run round three sides
function ledges(F) {
  const P = F.far ? [[[0, 32.8], [.1, 32.9], [0, 32.92]], [[0, 38.6], [.4, 39.2], [0, 39.36]], [[0, 41.75], [.2, 42], [0, 42.06]], [[.03, 64.02], [.33, 64.6], [0, 64.72]], [[0, 68.74], [.31, 68.95], [0, 69.04]]]
    : [[[0, 32.8], [.07, 32.82], [.1, 32.87], [.1, 32.92], [0, 32.96]], [[0, 33.64], [.03, 33.65], [.03, 33.71], [0, 33.73]], [[0, 38.6], [.05, 38.61], [.05, 38.67], [.09, 38.7], [.09, 38.88], [.22, 38.93], [.25, 39.02], [.35, 39.05], [.4, 39.16], [.4, 39.25], [.36, 39.3], [0, 39.38]], [[0, 41.5], [.04, 41.52], [.04, 41.72], [.09, 41.78], [.12, 41.84], [.2, 41.88], [.2, 41.98], [0, 42.06]], [[0, 64.02], [.03, 64.03], [.03, 64.34], [.08, 64.38], [.12, 64.45], [.26, 64.5], [.33, 64.55], [.33, 64.63], [.28, 64.67], [0, 64.73]], [[0, 68.72], [.05, 68.74], [.1, 68.82], [.24, 68.86], [.31, 68.92], [.31, 68.98], [0, 69.05]]];
  for (const p of P) around(F, p, stone);
  F.fine(() => { for (const [f, a, b] of [[georgia, -.08, W + .08], [howe, -.08, H]]) { const n = Math.round((b - a) / .165); for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + .5) / n; F.block(f, u - .048, 38.72, u + .048, 38.87, .09, .15, stone, { ...NO, top: false }); } } });
}
// Brick sides nobody looks at from the street: windows without carving. wells: f, from, to, foot, columns
function plainSide(F, f, u0, u1, foot, cols, id, low = false) {
  const rows = [...(low ? [LOW] : []), ...ROWS, ATTIC].filter(([z]) => z > foot + .4); if (F.far) { F.rect(f, u0, foot, u1, 69.0, 0, brick); for (const m of cols) rows.forEach(([z0, z1], i) => F.rect(f, m - WIDE, z0, m + WIDE, z1, .02, pane(.3, id, Math.round(m * 9), i))); return; } wall(F, f, u0, u1, foot, 69.0, cols.flatMap((m) => rows.map((r) => hole(m, WIDE, r))), brick);
  for (const m of cols) rows.forEach((r, i) => { reveal(F, f, [m - WIDE, r[0], m + WIDE, r[1]], -DEEP, brick, sill); room(F, f, m, WIDE, r, -DEEP, .3, id, Math.round(m * 9), i); F.block(f, m - WIDE - .04, r[0] - .13, m + WIDE + .04, r[0], 0, .03, sill, NO); });
}
function backs(F) {
  const l = left(), w = left(IN); plainSide(F, l, -BACK, 0, 29, [-14.4, -10.3, -6.4, -2.6], 71, true); quoins(F, l, 0, -1, FOOT, 38.62, 2.1, 1.82, true); if (!F.far) for (let i = 0; i < 6; i++) { const z = 64.7 + i * .68; F.block(l, -1.32, z + (i ? .025 : 0), .04, z + .655, 0, .04, stone, NO); } else F.rect(l, -1.3, 64.7, 0, 68.8, .04, stone);
  plainSide(F, rear(BACK), -IN, 0, 41.6, [-16.4, -12.4, -8.4, -4.4], 72); plainSide(F, w, -H, -BACK, 41.6, [-43.2, -39.4, -35.6, -31.8, -28, -24.2, -20.4], 73); plainSide(F, rear(H), -W, -IN, 28, [-34, -30, -26, -22], 74, true);
}
export function base(s) { s.solid([[0, 0], [W, 0], [W, H], [IN, H], [IN, BACK], [0, BACK]].map((p) => pt(...p)), 69.25); }
// what throws the shadow on a phone
const inset = (l) => l.map((p) => pt(...p)), E = .45; export const blocks = [[inset([[E, E], [W - E, E], [W - E, H - E], [IN + E, H - E], [IN + E, BACK - E], [E, BACK - E]]), 28, 70.3], [inset([[E, BACK - E], [IN + E, BACK - E], [IN + E, H - E], [E, H - E]]), 28, 44]];
const z = 50; export const parts = [
  make([...pt(W / 2, 0), 37], 19, (F) => lower(F, georgia, 'georgia')), make([...pt(W, H / 2), 37], 24, (F) => lower(F, howe, 'howe')), make([...pt(W / 2, 0), 56], 20, (F) => rooms(F, georgia, 'georgia')), make([...pt(W, H / 2), 56], 25, (F) => rooms(F, howe, 'howe')),
  make([...pt(W / 2, H / 2), z], 30, (F) => { ledges(F); backs(F); }),
];
