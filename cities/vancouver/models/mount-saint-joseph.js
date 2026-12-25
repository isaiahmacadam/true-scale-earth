// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Mount Saint Joseph Hospital on Prince Edward Street: the red brick house with its white middle, and the concrete wings of the 1970s behind it.
// Measured in the provincial laser scan of 2018: every wing, all roofs and low buildings; outline from Overture Maps.
// Worked out from two openly licensed photos (links in docs/HOSPITALS-AND-MALLS.md): the brick front with each of its windows, the white band and middle,
// the stepped top with a cross and a flag, the long concrete canopy; on the Kingsway side concrete walls with piers and square windows over a low hall.
// Estimated: the sides no photo shows, which wing is brick and which concrete beyond the front.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { columns, mass, standing } from './parts/massing.js';

const brick = { c: '#6f4237', r: .92, finish: FINISH.brick }, white = { c: '#cfcbbd', r: .85 }, sill = { c: '#c2bcac', r: .9 }, grey = { c: '#8f8d88', r: .95 }, pier = { c: '#85837e', r: .95 }, deck = { c: '#83817c', r: 1 }, cap = { c: '#a5a197', r: .9 }, dark = { c: '#2f3133', r: .8 }, frame = { c: '#39474d', r: .5, m: .2 }, blue = { c: '#1f86c4', r: .5, glow: .1 }, paper = { c: '#f0efe8', r: .5, glow: .15 }, steel = { c: '#b9bdbd', r: .4, m: .5 };
const panes = [{ c: '#8b8264', r: .1, glow: .2 }, ...['#3d6068', '#4a6d74', '#335058', '#8b8f86'].map((c) => ({ c, r: .08, m: .15 }))], hall = [{ c: '#8f845c', r: .1, glow: .3 }, { c: '#3e4a4c', r: .08, m: .15 }, { c: '#4b5859', r: .08, m: .15 }];
const HEADS = [64.7, 61.15, 57.6, 54], ROOF = 66.5;
export const at = { x: 1862, y: -2968, radius: 78 };
export function build(s) { standing(s, [1862, -2968, 60], 78, draw); }

function draw(F, s) {
  const more = { roof: deck, top: cap, rim: .8 }, list = (z0, z1, h = 1.75) => HEADS.map((z) => [z - h, z]).filter(([lo, hi]) => lo > z0 + .3 && hi < z1 - .4).reverse();
  const bars = (f, cols, l, w, d) => F.fine(() => { for (const m of cols) for (const [lo, hi] of l) { F.bar(f, m - .04, lo, m + .04, hi, d, d + .06, frame).bar(f, m - w / 2, lo + .55, m + w / 2, lo + .62, d, d + .06, frame).block(f, m - w / 2 - .12, lo - .16, m + w / 2 + .12, lo, 0, .09, sill, { back: false }); } });
  const bricks = (f, u0, u1, z0, z1, b, e, land) => {
    const L = u1 - u0, front = b.main && f.a < -1 && f.a > -2.2 && L > 30, l = list(z0, z1); if (L < 4 || !l.length) return F.rect(f, u0, z0, u1, z1, 0, brick);
    if (!front) { const c = columns(u0, u1, 3.4, .9); F.grid(f, u0, u1, z0, z1, c, l, { wall: brick, panes, w: 1.45, deep: .2, lit: .25, id: 9 + e, sill }); bars(f, c, l, 1.45, -.2); return F.block(f, u0, 65.1, u1, 65.4, 0, .06, white, { back: false }); }
    // the front on Prince Edward Street, north on the left
    const m = f.l * .555, left = [2.1, 5, 7.8, 11, 12.7, 18.6].map((u) => u * m / 26), right = left.map((u) => f.l - (u * (f.l - m) / m)).reverse(), A = m - 5.8, B = m + 5.8, side = [m - 4.2, m + 4.2];
    const L1 = left.filter((u) => u < A - .8), R1 = right.filter((u) => u > B + .8); F.grid(f, u0, A, z0, z1, L1, l, { wall: brick, panes, w: 1.4, deep: .2, lit: .25, id: 3, sill }).grid(f, B, u1, z0, z1, R1, l, { wall: brick, panes, w: 1.4, deep: .2, lit: .25, id: 4, sill }); bars(f, [...L1, ...R1], l, 1.4, -.2);
    for (const [a, c] of [[u0, A], [B, u1]]) F.block(f, a, 65.1, c, 65.4, 0, .07, white, { back: false }); F.fine(() => { for (const h of [63, 59.4, 55.9]) F.rect(f, 14.6 * m / 26 - .5, h - .2, 14.6 * m / 26 + .5, h + 1.9, .05, dark); });
    F.block(f, A, z0, B, 68.2, -.3, .35, brick, { back: false, under: false }).block(f, m - 3, 68.2, m + 3, 68.6, -.3, .4, brick).block(f, A - .1, 68.1, B + .1, 68.25, -.3, .45, sill);
    F.rect(f, m - 2.35, 55.6, m + 2.35, 65, .4, white); F.block(f, A, 65.1, B, 65.35, .35, .42, white, { back: false }); for (const [lo, hi] of l) { for (const k of [-1.45, 0, 1.45]) { F.rect(f, m + k - .58, lo, m + k + .58, hi, .42, panes[1 + Math.abs(Math.round(k * 3 + lo)) % 3]); F.fine(() => F.bar(f, m + k - .04, lo, m + k + .04, hi, .42, .48, frame)); } for (const u of side) F.rect(f, u - .7, lo, u + .7, hi, .37, panes[1 + Math.round(u + lo) % 3]).block(f, u - .8, lo - .16, u + .8, lo, .35, .45, sill, { back: false }); }
    F.fine(() => { for (let k = 0; k < 9; k++) if (k % 3) for (const z of [62.95 - .9, 59.4 - .9]) F.bar(f, m - 2.2 + k * .55, z - .5, m - 2.16 + k * .55, z + .4, .4, .44, sill); F.block(f, m - .09, 66.3, m + .09, 68, .35, .45, white, { back: false }).block(f, m - .5, 67.3, m + .5, 67.48, .35, .45, white, { back: false }); });
    if (F.part === 'main') { const p = f(m, 0, -.6); s.rod([p[0], p[1], 68], [p[0], p[1], 73.4], .05, steel, 6).flag('canada', p[0], p[1], 73.2, 1.9); }
  };
  // concrete with flat piers every bay and nearly square windows
  const concrete = (f, u0, u1, z0, z1, b, e, land) => {
    const L = u1 - u0, h = b.z - 1; if (L < 4 || z1 - z0 < 3) return F.rect(f, u0, z0, u1, z1, 0, grey); const l = b.z > 58 ? list(z0, z1, 1.9) : [[b.z - 2.6, b.z - .9]].filter(([lo]) => lo > z0 + .3), c = columns(u0, u1, 3.6, .5); if (!l.length) return F.rect(f, u0, z0, u1, z1, 0, grey);
    F.grid(f, u0, u1, z0, z1, c, l, { wall: grey, panes, w: 1.9, deep: .4, lit: .25, id: 60 + e + (b.z | 0), sill: pier }); for (let i = 0; i <= c.length; i += 2) { const u = i < c.length ? c[i] - 1.8 : c.at(-1) + 1.8; F.block(f, Math.max(u0, u - .22), z0, Math.min(u1, u + .22), z1 - .5, 0, .25, pier, { back: false, under: false }); }
  };
  const p = (...a) => a.map(([x, y]) => [x, y]);
  mass(F, s, [
    { main: true, p: p([1806.4, -2950.4], [1820.4, -2951.2], [1817.8, -2998.2], [1803.6, -2997]), z: ROOF, face: bricks, whole: true, ...more }, { p: p([1812, -2947.6], [1819.4, -2948], [1819.2, -2951.2], [1811.8, -2950.8]), z: 65, face: bricks, ...more, rim: .3 }, { p: p([1808.2, -2997.4], [1816, -2998], [1815.8, -3001.6], [1808, -3001.2]), z: 64.9, face: bricks, ...more, rim: .3 },
    { p: p([1819.4, -2967.6], [1856, -2969.8], [1855.4, -2983.8], [1818.6, -2981.6]), z: ROOF, face: bricks, whole: true, ...more }, { p: p([1812.6, -2975], [1817.8, -2975.2], [1817.4, -2980.4], [1812.4, -2980]), z: 69.4, face: (f, a, c, z0, z1) => F.rect(f, a, z0, c, z1, 0, brick), ...more, rim: .3 }, { p: p([1846, -2969.6], [1850, -2969.8], [1849.8, -2975], [1845.8, -2974.8]), z: 69.6, face: (f, a, c, z0, z1) => F.rect(f, a, z0, c, z1, 0, grey), ...more, rim: .3 },
    { p: p([1856, -2962.6], [1869, -2963.4], [1868.8, -2967.4], [1887.6, -2968.6], [1887.4, -2971.4], [1922, -2973.6], [1922.2, -2970.8], [1926, -2971], [1925.2, -2984], [1922, -2984], [1921.8, -2991], [1886.6, -2989], [1885.4, -3010.4], [1865.4, -3008.8], [1867.4, -2983.8], [1855.4, -2983.8]), z: ROOF, face: concrete, whole: true, ...more },
    { p: p([1868.6, -2941.6], [1880, -2942.4], [1880, -2945.2], [1889, -2945.8], [1887.6, -2968.6], [1868.8, -2967.4]), z: 62.3, face: concrete, ...more }, { p: p([1869, -2955.4], [1877.4, -2956], [1877, -2964.6], [1882.6, -2965], [1882.4, -2968.2], [1868.8, -2967.4]), z: 65.3, face: concrete, ...more, rim: .4 }, { p: p([1836.6, -2956.4], [1849.2, -2957.2], [1848.4, -2969.4], [1836, -2968.6]), z: 59.5, face: concrete, ...more },
    { p: p([1802.2, -2922.5], [1840, -2925.3], [1840, -2927.2], [1865.6, -2928.8], [1865.6, -2930.3], [1870.6, -2930.6], [1870, -2941.6], [1868.6, -2941.6], [1868.8, -2963.4], [1856, -2962.6], [1856, -2969.8], [1819.4, -2967.6], [1820.4, -2951.2], [1806.4, -2950.4], [1806.2, -2954], [1800, -2953.6]), z: 52.7, face: concrete, ...more },
    { p: p([1818.6, -2981.6], [1855.4, -2983.8], [1867.4, -2983.8], [1866.4, -2993.6], [1848.4, -2992.6], [1848.5, -2991.9], [1841.6, -2991.4], [1841.3, -2995.5], [1817.8, -2994]), z: 53, face: concrete, ...more }, { p: p([1796.5, -2987.5], [1804, -2988], [1803.6, -2997], [1808.1, -2997.4], [1808, -3001.4], [1810.6, -3001.4], [1810.2, -3006], [1796, -3005.2]), z: 52.5, face: concrete, ...more },
  ]);
  // the long concrete canopy before the brick front, on brick piers, with a dark glass hall under it
  const line = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), x = (c[0] - a[0]) / l, y = (c[1] - a[1]) / l; return Object.assign((u, z, d = 0) => [a[0] + x * u + y * d, a[1] + y * u - x * d, z], { l, a: Math.atan2(y, x) }); }, f = line([1799.8, -2953.6], [1797.4, -2985.4]), g = s.terrain.level(1799, -2970);
  F.block(f, 0, 51.1, f.l, 52.7, -6.6, 0, white).rect(f, 0, g - .5, f.l, 51.1, -5.6, dark); for (let k = 0; k < 7; k++) { const u = .4 + k * 5; F.block(f, u, g - .5, u + 1.1, 51.1, -1.2, -.1, brick, { back: true }); if (k < 6) F.rect(f, u + 1.6, g + .1, u + 4.6, 50.6, -5.5, hall[k % 3]); }
  F.block(f, 9.6, 51.2, 17.4, 52.5, 0, .12, blue, { back: false }); F.fine(() => letters(F, f, 'MAIN ENTRANCE', 13.5 - textWidth('MAIN ENTRANCE', .5) / 2, 51.6, .5, .17, paper)); if (F.part === 'main') { s.solid([f(0, 0), f(0, 0, -6)], 52.7, false); for (let k = 0; k < 4; k++) s.lamp(...f(4 + k * 8, 0, -3).slice(0, 2), g, 2.3, { reach: 9, power: .7 }); }
  // the entrance on the Kingsway side: glass doors below a concrete canopy
  const e = line([1887.8, -2964.6], [1888.6, -2951.4]), h = Math.max(s.terrain.level(...e(2, 0, 2).slice(0, 2)), s.terrain.level(...e(11, 0, 2).slice(0, 2))); F.block(e, 1.6, h - .6, 11.6, h, .05, .3, pier).glazing(e, 2, 11.2, h, h + 2.9, { bay: 1.15, floor: 9, list: hall, lit: .6, id: 5, d: .28, line: frame, w: .07 }).block(e, 1, h + 2.9, 12.2, h + 3.7, .05, 4.2, white);
  F.fine(() => { for (const u of [6, 7.15]) F.bar(e, u + .1, h + .9, u + .14, h + 1.4, .3, .36, steel); letters(F, e, 'KINGSWAY ENTRANCE', 6.6 - textWidth('KINGSWAY ENTRANCE', .42) / 2, h + 3.1, .42, 4.22, frame); }); if (F.part === 'main') { for (const u of [1.6, 11.6]) { const p = e(u, 0, 3.9); s.rod([p[0], p[1], h - .6], [p[0], p[1], h + 2.9], .14, white, 10); } s.lamp(...e(6.6, 0, 2.4).slice(0, 2), h, 2.8, { reach: 9, power: .8 }); }
}
