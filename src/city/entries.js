// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands at the sidewalk besides shops: lobbies and entrances of offices, hotels and homes, service doors and garage doors. They come
// through the same way as shop fronts (shopfronts.js), so they cost no draw call of their own. Which building has what is in
// cities/<city>/street/*.json, joined by pipeline/19_street.py. No names here: the only text is the house number and the height of a garage door.
// Source: own design, sizes after common Canadian building practice. How each one looks beyond its kind is a guess, from the house number.
// 3D made with: Claude Opus 5.6
export const SEEN = 180;                                // m, how far off they are drawn; shops are drawn from farther
export const ENTRIES = ['lobby', 'hotel', 'home', 'backdoor', 'garage'];      // must match pipeline/19_street.py; they follow the shops in TYPES
const M = { paint: 0, glass: 1, cloth: 2, wood: 3, lamp: 4, tiles: 5, paper: 6, metal: 7, stone: 10 }, STEEL = [116, 118, 120], DARK = [38, 39, 42], WARM = [255, 226, 176];
const STONE = [[158, 151, 139], [112, 110, 108], [62, 62, 66], [172, 166, 156], [134, 116, 98]], FRAME = [DARK, [92, 84, 74], STEEL, [70, 58, 46]], DOOR = [[74, 78, 82], [58, 70, 66], [104, 60, 50], [122, 120, 114], [54, 58, 74]];

// a few choices from the house number and the place, the same in the shell and in the fine parts
export function entry(f, kind, rnd) {
  const r = (k) => rnd(f.no, Math.round(f.a[0] * 10), k), of = (l, k) => l[Math.min(l.length - 1, r(k) * l.length | 0)], grand = kind === 'lobby' || kind === 'hotel';
  const door = grand ? (f.W > 5 ? 2 : 1.05) : kind === 'home' ? 1.05 : kind === 'garage' ? Math.min(f.W - .5, 6) : f.W > 3.4 ? 1.9 : 1, head = grand ? Math.min(f.top - .5, f.z + 3.9) : kind === 'garage' ? Math.min(f.top - .4, f.z + 2.9) : Math.min(f.top - .3, f.z + (kind === 'home' ? 2.75 : 2.2));
  const side = (f.W - door) / 2, reach = Math.max(0, Math.min(kind === 'hotel' ? 3.2 : 2.1, f.walk - 1.2)), roof = kind !== 'backdoor' && kind !== 'garage' && reach > .7 && head - f.high > 2.5 && (kind === 'hotel' || r(1) < .8);
  return { grand, door, head, side, stone: of(STONE, 2), frame: of(FRAME, 3), paint: of(DOOR, 4), deep: f.back ? .14 : kind === 'garage' ? .55 : kind === 'backdoor' ? .14 : f.W > 4 ? .9 : .5, canopy: roof ? { out: reach, z: head + .02, glass: r(5) < .4 } : null, foot: f.low - .5, r };
}

export function entryShell(m, f, kind, rnd) {
  const q = entry(f, kind, rnd), { W, z, top } = f, { side: s, door: w, head, deep, stone, frame, foot } = q, G = -.16, D = -deep, e = q.grand ? Math.min(.6, W * .08) : 0, clad = q.grand || kind === 'home' ? M.stone : M.paint, own = f.rgb || stone, col = q.grand ? stone : kind === 'home' ? stone.map((v, i) => v * .55 + own[i] * .3) : own;
  const wall = (a, b, lo, hi) => m.rect(a, lo, b, hi, 0, clad, col); m.on(f, f.no & 255);
  if (q.grand) {                                       // stone at both ends, glass between them, the doors set back
    wall(0, e, foot, head); wall(W - e, W, foot, head); m.quad([e, foot, 0], [e, foot, G], [e, head, G], [e, head, 0], clad, col).quad([W - e, foot, G], [W - e, foot, 0], [W - e, head, 0], [W - e, head, G], clad, col);
    for (const [a, b] of [[e, s], [s + w, W - e]]) if (b - a > .05) m.rect(a, foot, b, z + .1, 0, clad, col).quad([a, z + .1, 0], [b, z + .1, 0], [b, z + .1, G], [a, z + .1, G], M.metal, frame).rect(a, z + .1, b, head, G, M.glass, [250, 250, 250]);
  } else { wall(0, s, foot, head); wall(s + w, W, foot, head); }
  const jamb = q.grand ? [M.glass, [250, 250, 250]] : [clad, col]; m.rect(s, foot, s + w, z, 0, M.paint, [96, 94, 90]).quad([s, z, 0], [s + w, z, 0], [s + w, z, D], [s, z, D], kind === 'garage' ? M.paint : M.tiles, [92, 90, 88]);
  m.quad([s, z, 0], [s, z, D], [s, head, D], [s, head, 0], ...jamb).quad([s + w, z, D], [s + w, z, 0], [s + w, head, 0], [s + w, head, D], ...jamb).quad([s, head, D], [s + w, head, D], [s + w, head, 0], [s, head, 0], M.paint, [150, 148, 142]); wall(0, W, head, top);
  if (q.grand) m.quad([e, head, G], [W - e, head, G], [W - e, head, 0], [e, head, 0], M.paint, frame);
  if (kind === 'garage' || kind === 'backdoor') m.rect(s, z, s + w, head, D, M.metal, kind === 'garage' ? [142, 144, 144] : q.paint); else m.rect(s, z, s + w, head, D, M.glass, [250, 250, 250]);
  const c = q.canopy; if (c) { const a = Math.max(.05, s - .7), b = Math.min(W - .05, s + w + .7); m.box(a, c.z, b, c.z + (c.glass ? .06 : .24), 0, c.out, c.glass ? M.metal : M.paint, c.glass ? [168, 182, 180] : frame, 'lrtb'); }
}

export function entryDetail(m, f, kind, rnd) {
  const q = entry(f, kind, rnd), { W, z } = f, { side: s, door: w, head, deep, frame, r } = q, G = -.16, D = -deep, e = q.grand ? Math.min(.6, W * .08) : 0, bar = (u0, z0, u1, z1, d0, d1, c = frame) => m.box(u0, z0, u1, z1, d0, d1, M.metal, c, u1 - u0 > z1 - z0 ? 'tb' : 'lr'); m.on(f, f.no & 255);
  if (kind === 'garage') {                             // slats, a yellow and black guard on both sides, and how high a car may be
    for (let y = z + .3; y < head - .05; y += .3) m.box(s, y, s + w, y + .025, D, D + .03, M.metal, [96, 98, 98], 'tb'); for (const u of [s, s + w - .12]) for (let i = 0; i < 4; i++) m.box(u, z + i * .25, u + .12, z + i * .25 + .25, -.02, .1, M.paint, i % 2 ? [34, 34, 34] : [214, 168, 30], 'lrt');
    const a = s + w / 2 - .95; m.box(a, head + .04, a + 1.9, head + .26, 0, .05, M.paint, [214, 168, 30]).write([[a + .1, head + .08, .056], [a + 1.8, head + .08, .056], [a + 1.8, head + .22, .056], [a + .1, head + .22, .056]], 'CLEARANCE 2.0 m', [24, 24, 24], 0, 2);
  } else if (kind === 'backdoor') {                     // steel doors with a frame, a plate and a handle, a lamp above, a grille beside
    const n = w > 1.5 ? 2 : 1, lw = w / n; for (let i = 0; i <= n; i++) bar(Math.max(s, s + i * lw - .035), z, Math.min(s + w, s + i * lw + .035), head, D, D + .04, [60, 62, 64]); bar(s, head - .06, s + w, head, D, D + .05, [60, 62, 64]);
    for (let i = 0; i < n; i++) { const h = i ? s + i * lw + .12 : s + lw - .2; m.box(s + i * lw + .06, z + .04, s + (i + 1) * lw - .06, z + .28, D, D + .012, M.metal, STEEL).box(h, z + 1, h + .1, z + 1.03, D, D + .08, M.metal, [190, 190, 190]); }
    if (s > 1.1) for (let y = z + .6; y < z + 1.7; y += .09) m.box(s * .5 - .38, y, s * .5 + .38, y + .05, 0, .035, M.metal, [128, 130, 130], 'tb'); m.box(s + w / 2 - .14, head + .22, s + w / 2 + .14, head + .36, 0, .16, M.metal, DARK, 'lrt').quad([s + w / 2 - .12, head + .215, .15], [s + w / 2 - .12, head + .215, .01], [s + w / 2 + .12, head + .215, .01], [s + w / 2 + .12, head + .215, .15], M.lamp, WARM);
  } else {
    const panes = (a, b) => { const L = b - a; if (L < .3) return; const n = Math.max(1, Math.round(L / 1.7)); for (let i = 0; i <= n; i++) { const u = a + L * i / n; bar(Math.max(a, u - .025), z + .1, Math.min(b, u + .025), head, G, G + .07); } bar(a, z + .1, b, z + .16, G, G + .08); bar(a, head - .07, b, head, G, G + .08); bar(a, z + 2.32, b, z + 2.38, G, G + .06); };
    if (q.grand) { panes(e, s); panes(s + w, W - e); }
    const n = w > 1.5 ? 2 : 1, lw = w / n; for (let i = 0; i < n; i++) { const a = s + i * lw, b = a + lw, h = n > 1 ? (i ? a + .14 : b - .14) : b - .16; bar(a, z, a + .07, z + 2.3, D, D + .05); bar(b - .07, z, b, z + 2.3, D, D + .05); bar(a, z + .01, b, z + .16, D, D + .05); m.box(h - .015, z + .7, h + .015, z + 1.65, D + .08, D + .11, M.metal, [200, 198, 190], 'lrtb'); } bar(s, z + 2.3, s + w, z + 2.38, D, D + .07);
    const c = q.canopy, no = String(f.no || ''), y = c ? c.z + .02 : head + .12, d = c ? c.out + .006 : .02, tall = c && !c.glass ? .2 : .26, lift = c?.glass ? .08 : 0, half = no.length * tall * .33, mid = s + w / 2; if (no) m.write([[mid - half, y + lift, d], [mid + half, y + lift, d], [mid + half, y + lift + tall, d], [mid - half, y + lift + tall, d]], no, c && !c.glass ? [240, 236, 226] : [44, 42, 40], 1, 1);
    if (c) for (let i = 0, k = Math.max(2, Math.round(w / .9)); i < k; i++) for (const o of [.35, .75]) { const u = s + w * (i + .5) / k, v = c.out * o; m.quad([u - .06, c.z - .004, v + .06], [u - .06, c.z - .004, v - .06], [u + .06, c.z - .004, v - .06], [u + .06, c.z - .004, v + .06], M.lamp, WARM); }
    if (c?.glass) for (const u of [s - .4, s + w + .4]) if (u > 0 && u < W) m.quad([u - .02, c.z + .06, c.out * .8], [u + .02, c.z + .06, c.out * .8], [u + .02, c.z + .95, 0], [u - .02, c.z + .95, 0], M.metal, STEEL, true);
    if (q.grand && f.walk > 3.4 && r(6) < .5) for (const u of [s - .55, s + w + .55]) { const g = f.ground(f.a[0] + f.t[0] * u + f.o[0] * .45, f.a[1] + f.t[1] * u + f.o[1] * .45); m.box(u - .24, g, u + .24, g + .55, .21, .69, M.paint, DARK, 'lrtb').drum(u, .45, g + .55, g + 1.25, .3, .1, 7, M.paint, [40, 66, 38]); }      // a clipped shrub on both sides of the door
    if (kind === 'home') m.box(s + w + .16, z + 1.15, s + w + .38, z + 1.55, 0, .03, M.metal, STEEL).rect(s + w + .19, z + 1.36, s + w + .35, z + 1.5, .032, M.paint, [30, 36, 40]);      // the panel with the bells
  }
}
