// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury at the entrance: the wide flat arch, the regiment's stag over it, the doors behind it, the two hedges, and the light after dark.
// Source: two openly licensed photos and the laser scan of 2016, see seaforth-parts.js. The stag's head with a crown on blue is our own simplified drawing, without the motto.
// Estimated: the wood of the great door, the lamps under the arch, and the light on the stag at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { FOOT, GROUND, NO, R, blue, dark, east, face, flat, frame, from, iron, lathe, leaf, ledge, make, mould, north, pane, parapet, pt, rib, rnd, segment, sheet, south, tar, thick, west, white, wall, worn } from './seaforth-parts.js';

// the entrance wall stands between the block with the turret and the lower box beside the southern tower
export const WALL = -20.95, BOX = { u: -21.3, v: 1.95 }, MIDDLE = 6.45, DOOR = [-9.0, 9.7, -3.92, 13.27]; const f = west(WALL), m = -MIDDLE, o = segment(m, 4.05, FOOT, 14.0, .5, 9), lamp = { c: '#ffd9a0', r: .5, glow: 1.5 };
const azure = { c: '#2f5f9c', r: .6, glow: .02 }, clean = { c: '#dcdad3', r: .8, glow: .018 }, gold = { c: '#b5854a', r: .5, m: .2, glow: .018 }, bronze = { c: '#6f4a2c', r: .5, m: .2, glow: .018 }, horn = { c: '#8b6238', r: .55, glow: .018 }, crimson = { c: '#9a3a34', r: .6, glow: .018 };
const lawn = { c: '#4d5a32', r: 1, finish: FINISH.meadow }, green = { c: '#22331a', r: .95 }, TONE = [.045, .085, .028, 1];
const dome = (w, z, h, n) => Array.from({ length: 2 * n + 1 }, (_, i) => { const t = Math.PI * (1 - i / 2 / n); return [m + Math.cos(t) * w, z + Math.sin(t) * h]; });
function arch(F) {
  const n = F.far ? 3 : 8, line = [[-10.85, 17], ...dome(1.42, 17.0, .92, n), [-BOX.v, 17]]; wall(F, f, -10.85, -BOX.v, FOOT, line, [[o, 0]], white); mould(F, f, o, [[0, 0], [0, -.5]], white, { foot: FOOT }); const back = east(WALL + .5), q = segment(MIDDLE, 4.05, FOOT, 14.0, .5, 9); wall(F, back, BOX.v, 10.85, FOOT, 14.9, [[q, 0]], white);
  thick(F, f, line, .4, worn, { low: .8 }); F.flat(R(WALL, BOX.v, -17.75, 10.85).map((p) => [...p, 16.25]), tar); F.rect(south(BOX.v), WALL, 14.9, -17.75, 16.25, 0, white); F.flat(R(WALL + .5, BOX.v, -17.75, 10.85).map((p) => [...p, 14.9]), white, false);
  if (F.far) return; for (const [a, b] of [[-10.85, m - 1.42], [m + 1.42, -BOX.v]]) { F.block(f, a, 16.62, b, 16.76, 0, .07, ledge, { back: false }); F.block(f, a, 16.88, b, 17.02, -.4, .07, ledge, { back: true }); F.fine(() => { for (let x = a + .35; x < b - .3; x += .62) F.block(f, x, 16.76, x + .3, 16.88, 0, .05, ledge, { back: false, under: false }); }); }
}
// a stag's head on a blue oval, a crown between its antlers, a ribbon below
function badge(F) {
  const n = F.far ? 3 : 9, lo = 14.62, ring = (w, h, k) => Array.from({ length: k }, (_, i) => [m + Math.cos(i / k * Math.PI * 2) * w, 16.0 + Math.sin(i / k * Math.PI * 2) * h]); sheet(F, f, [[m - 1.12, lo], ...dome(1.12, 16.72, .92, n), [m + 1.12, lo]], .04, clean); sheet(F, f, ring(.84, 1.45, F.far ? 8 : 26), .1, azure); if (F.far) { sheet(F, f, [[m - .16, 15.35], [m + .16, 15.35], [m + .3, 16.0], [m, 16.2], [m - .3, 16.0]], .16, bronze); sheet(F, f, [[m - .22, 16.85], [m + .22, 16.85], [m + .24, 17.15], [m - .24, 17.15]], .16, crimson); sheet(F, f, [[m - .6, 15.2], [m, 14.75], [m + .6, 15.2], [m, 14.95]], .16, gold); return; }
  const rim = [[m - 1.2, lo - .05], ...dome(1.2, 16.72, 1.0, n), [m + 1.2, lo - .05]]; rib(F, f, rim, .18, 0, .16, clean, { chamfer: .03 }); rib(F, f, ring(.84, 1.45, 26), .07, .04, .14, clean, { closed: true });
  // the head: a long skull with brows and muzzle, half of it out of the shield
  const h = (x, z, d, l, n = 9) => lathe(F, f(m + x, 0, d), l.map(([r, y]) => [r, z + y]), bronze, { sides: n }); h(0, 15.2, .13, [[.02, -.06], [.08, -.02], [.1, .1], [.1, .24], [.13, .42], [.19, .66], [.22, .84], [.17, 1.0], [.08, 1.08], [.02, 1.1]], 14); h(0, 15.2, .2, [[.02, -.02], [.07, .02], [.08, .14], [.06, .4], [.02, .6]]); lathe(F, f(m, 0, .24), [[.01, 15.17], [.05, 15.2], [.05, 15.27], [.01, 15.3]], dark, { sides: 8 });
  for (const e of [-1, 1]) {
    const x = (k) => m + e * k, limb = (l, w) => rib(F, f, l.map(([k, z]) => [x(k), z]), w, .11, .11 + w * 1.1, horn, { chamfer: w * .3 }); leaf(F, f, x(.17), 16.06, e > 0 ? .3 : Math.PI - .3, .36, .085, .13, .07, bronze); F.fine(() => lathe(F, f(x(.15), 0, .27), [[.01, 15.86], [.035, 15.9], [.01, 15.94]], dark, { sides: 6 }));
    // each antler swings out and up again in one bow, with four points
    limb([[.09, 16.24], [.17, 16.33], [.3, 16.42], [.44, 16.52], [.55, 16.66], [.6, 16.82], [.58, 16.98], [.5, 17.13]], .07); limb([[.2, 16.36], [.2, 16.47], [.15, 16.58]], .05); limb([[.36, 16.46], [.38, 16.6], [.34, 16.72]], .05); limb([[.52, 16.6], [.63, 16.63], [.7, 16.72]], .05); limb([[.6, 16.84], [.5, 16.9], [.42, 17.0]], .045);
    // the ribbon hangs in a bow under the head and ends in curls
    const bow = Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 * i / 8 * .92; return [x(Math.sin(t) * .66), 15.32 - Math.cos(t) * .56]; }); rib(F, f, bow, .17, .11, .17, gold, { chamfer: .02 }); F.fine(() => { for (let i = 1; i < 8; i += 2) { const [a, z] = bow[i], [c, y] = bow[i + 1]; rib(F, f, [[a, z], [(a + c) / 2, (z + y) / 2]], .19, .15, .185, gold, { chamfer: .02 }); } });
    const curl = (u, z, r, k, w) => rib(F, f, Array.from({ length: 9 }, (_, i) => { const t = k + i * .62, q = r * (1 - i * .075); return [x(u + Math.cos(t) * q), z + Math.sin(t) * q]; }), w, .1, .17, gold, { chamfer: .02 }); curl(.62, 15.36, .11, -1.2, .06); curl(.72, 14.82, .16, -2.4, .08); curl(.5, 14.72, .1, -.6, .06);
  }
  F.shape(f, [[m - .2, 16.78], [m + .2, 16.78], [m + .2, 16.87], [m - .2, 16.87]], .1, .24, gold); F.shape(f, [[m - .19, 16.87], [m + .19, 16.87], [m + .25, 17.0], [m + .16, 17.12], [m, 17.05], [m - .16, 17.12], [m - .25, 17.0]], .1, .22, crimson); F.fine(() => { for (const x of [-.18, -.09, 0, .09, .18]) lathe(F, f(m + x, 0, .22), [[.01, 16.85], [.03, 16.89], [.01, 16.94]], gold, { sides: 5 }); lathe(F, f(m, 0, .18), [[.02, 17.06], [.05, 17.12], [.02, 17.18]], gold, { sides: 6 }); });
}
function doors(F) {
  // the great door for vehicles, in four leaves with small panes above
  const g = west(-17.79), [a, z0, b, z1] = DOOR; F.rect(g, a, z0, b, z1, .06, blue); F.block(g, a - .16, z0, a, z1 + .16, 0, .14, ledge, { back: false }).block(g, b, z0, b + .16, z1 + .16, 0, .14, ledge, { back: false }).block(g, a, z1, b, z1 + .16, 0, .14, ledge, { back: false });
  const w = (b - a) / 4; for (let i = 0; i < 4; i++) { const x = a + w * i; F.rect(g, x + .16, 12.3, x + w - .16, 13.0, .075, pane(.5, 8, i)); if (F.far) continue; F.block(g, x + .02, z0, x + .1, z1, .06, .1, blue, NO).block(g, x + w - .1, z0, x + w - .02, z1, .06, .1, blue, NO); for (const z of [10.0, 11.05, 12.12, 13.05]) F.block(g, x + .1, z, x + w - .1, z + .12, .06, .1, blue, NO); F.fine(() => { for (let k = 1; k < 4; k++) F.block(g, x + .16 + (w - .32) * k / 4 - .012, 12.3, x + .16 + (w - .32) * k / 4 + .012, 13.0, .075, .095, frame, NO); }); }
  // the small door in the side of the box
  const h = north(BOX.v), D = [17.68, FOOT, 18.86, 12.05]; F.rect(h, ...D, .03, blue); if (F.far) return; for (const q of [[D[0] - .1, FOOT, D[0], 12.15], [D[2], FOOT, D[2] + .1, 12.15], [D[0], 12.05, D[2], 12.15]]) F.block(h, ...q, 0, .07, ledge, { back: false }); F.rect(h, 17.86, 11.1, 18.68, 11.85, .045, pane(1, 3)); F.fine(() => { for (let x = 17.92; x < 18.7; x += .12) F.block(h, x - .008, 11.05, x + .008, 11.9, .05, .066, iron, { back: false }); F.block(h, 17.8, 10.9, 17.86, 11.02, .03, .1, iron, NO); });
  // two lamps on brackets under the arch
  for (const v of [2.75, 10.05]) F.fine(() => { const q = pt(-18.2, v); lathe(F, q, [[.05, 14.05], [.16, 14.1], [.17, 14.4]], lamp, { sides: 8 }); lathe(F, q, [[.2, 14.4], [.12, 14.55], [.03, 14.6], [.02, 14.9]], iron, { sides: 8 }); });
}
function box(F) {
  const { u, v } = BOX, w = west(u), z = 15.7; face(F, w, -v, v, FOOT, z, [[-.55, 11.1, .55, 12.6, { cols: 4, rows: 3, bars: true }]], 171); face(F, north(v), 17.75, -u, FOOT, z, [], 172); face(F, south(-v), u, -17.75, FOOT, z, [], 173); F.flat(R(u, -v, -17.75, v).map((p) => [...p, 15]), tar); parapet(F, w, -v, v, z, 15, [-1.1, 1.1], { deep: .55 }); parapet(F, north(v), 17.75, -u, z, 15, [], { ends: false });
}
// The lawn between the sidewalk and the walls, with the ways to the doors left free: strips of [v, from u, to u] from north to south
const LAWN = [[[37.4, -31.2, -23.05], [29.1, -31.2, -23.05]], [[26.6, -31.2, -24.95], [21.5, -31.2, -24.95], [21.3, -31.2, -22.05], [9.9, -31.2, -22.05]], [[3.0, -31.2, -21.35], [-1.9, -31.2, -21.35], [-2.2, -31.2, -22.4], [-6.3, -31.2, -22.4], [-6.6, -31.2, -18.9], [-39.6, -31.2, -18.9]]];
// two clipped hedges and two slim cypresses
export const HEDGES = [[-28.4, 14.4, -26.1, 18.0], [-28.2, -11.6, -25.8, -8.5]], TREES = [[-21.2, -28.9, 12.4, 1.5], [-21.0, -22.9, 7.7, 1.15]];
function garden(F) {
  const h = (u, v) => { const p = pt(u, v); return [p[0], p[1], F.s.height(p) + .04]; };
  for (const strip of LAWN) strip.slice(1).forEach(([v1, a1, b1], i) => { const [v0, a0, b0] = strip[i], k = Math.max(1, Math.round((v0 - v1) / (F.far ? 9 : 3))), n = F.far ? 2 : 4, at = (j, x) => { const t = j / k; return h(a0 + (a1 - a0) * t + ((b0 - a0) + (b1 - b0 - a1 + a0) * t) * x / n, v0 + (v1 - v0) * t); }; for (let j = 0; j < k; j++) for (let x = 0; x < n; x++) F.quad(at(j, x), at(j + 1, x), at(j + 1, x + 1), at(j, x + 1), lawn); });
  for (const [u0, v0, u1, v1] of HEDGES) { const p = R(u0 + .16, v0 + .16, u1 - .16, v1 - .16), z = GROUND + .95; F.prism(p, GROUND - .5, z, green); F.cornice(p, [[0, z], [-.25, z + .1]], green); }
}
export function base(s) {
  s.solid(R(BOX.u, -BOX.v, -17.75, BOX.v), 15); s.solid(R(WALL, 10.45, WALL + .5, 10.85), 14); s.solid(R(WALL, BOX.v, WALL + .5, 2.4), 14); s.lamp(...pt(-20, MIDDLE), GROUND, 4.2, { reach: 9, power: .7 }); s.lamp(...pt(-13.9, 39.25), GROUND, 2.6, { reach: 6, power: .5 });
  // leaves on all sides of the hedges
  HEDGES.forEach(([u0, v0, u1, v1], k) => { s.solid(R(u0, v0, u1, v1), 11); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { if (i % 8 && j % 5 && (i + j) % 2) continue; const p = pt(u0 + .3 + (u1 - u0 - .6) * j / 5, v0 + .3 + (v1 - v0 - .6) * i / 8); s.shrub(...p, s.height(p.slice(0, 2)), .34 + .04 * rnd(k, i, j), 1.1 + .05 * rnd(k, i, j, 2), TONE); } });
  for (const [u, v, h, r] of TREES) s.tree(...pt(u, v), h, r, 21);
}
export const parts = [make([...pt(WALL, MIDDLE), 14], 6, (F) => { arch(F); badge(F); }), make([...pt(-19.5, 4), 13], 6, (F) => { doors(F); box(F); }), make([...pt(-26, -2), 10], 38, garden)];
