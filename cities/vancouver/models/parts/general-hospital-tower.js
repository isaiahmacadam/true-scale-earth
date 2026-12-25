// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver General Hospital, Jim Pattison Pavilion on West 12th Avenue: a stepped tower of pale concrete squares, its terraces,
// the wide block to the north and the low roofs with glass barrels to the east.
// Measured in the provincial laser scan of 2018: every square of the plan, all roof heights, the round room on the tower, roof houses, skylights.
// Worked out from openly licensed photos of 2005, 2006 and 2011 (links in docs/HOSPITALS-AND-MALLS.md): the pattern of one storey (a tall and a
// low window, three abreast), joints, folded corners, the two strips of pale blue glass at the south-east corner, louvres, concrete fins.
// Estimated: the walls of the north block, the windows of the podium to the west, planting on the terraces in detail.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { frame } from '../../../../src/world/front.js';
import { barrel, columns, mass, rows, turned, standing } from './massing.js';

const grey = { c: '#aba8a3', r: .93 }, fold = { c: '#a5a29d', r: .94 }, joint = { c: '#7d7972', r: 1 }, deck = { c: '#8f8c86', r: 1 }, dark = { c: '#6d6a64', r: 1 }, cap = { c: '#a09d98', r: .9 }, louvre = { c: '#3b3b3d', r: .7, m: .2, finish: FINISH.slats }, rail = { c: '#c8ccce', r: .4, m: .5 }, raw = { c: '#77746e', r: .97, finish: FINISH.formwork };
const panes = [{ c: '#8a815f', r: .12, glow: .2 }, ...['#3a4347', '#454e52', '#30393d', '#5a605f', '#737469'].map((c) => ({ c, r: .1, m: .12 }))], sky = [{ c: '#9dc3da', r: .06, m: .35 }, { c: '#9dc3da', r: .06, m: .35 }, { c: '#8bb4cd', r: .06, m: .35 }], hall = [{ c: '#77715a', r: .1, glow: .18 }, { c: '#2c3a3d', r: .08, m: .2 }, { c: '#34454a', r: .08, m: .2 }], barrels = { c: '#7b7a70', r: .15, m: .15 }, white = { c: '#d5d6d2', r: .5 }, bed = { c: '#4d5a35', r: 1 };

const { pt, rect } = turned(-254, -2600, -1.25);
const U = [-56.2, -45.7, -35, -24.2, -13.5, .2, 11, 21.8, 32.5], V = [33.4, 23, 12, 1.2, -12.4, -23.2, -33.9, -44.6], G = 69.8;      // the lines of the squares
// roof of every square, row by row from the north; the garden terrace on the podium is one large block
const Z = [[G, G, G, G, G, G, G, 71.5], [G, G, G, G, 124.1, 115.8, 111.5, G], [67.2, G, G, G, 131.7, 124.2, 115.8, G], [62.3, 67.2, 115.7, 121.6, 137.4, 129.9, 124.1, 62.3], [56.3, 62.3, 107.2, 115.7, 121.6, 69.5, 62.3, null], [50.3, 56.3, 103.1, 107.3, 115.8, 62.3, 54.2, null], [null, null, null, 56, 62.3, null, null, null]];
const C = 1.75, K = .5, HEAD = 101.05, STEP = 4.2;
export const at = { x: -250, y: -2560, radius: 85 };

export function build(s) { standing(s, [-250, -2560, 90], 85, draw); }

function draw(F, s) {
  const blocks = [], z = (r, c) => Z[r]?.[c] ?? 0;
  // tower and stepped podium: squares with folded corners. Where four of them meet the folds leave a small shaft, closed at the lowest roof.
  Z.forEach((row, r) => row.forEach((h, c) => {
    if (h === null || h === G && r < 3) return; const [a, b, lo, hi] = [U[c], U[c + 1], V[r + 1], V[r]];
    const p = [[a + C, lo], [b - C, lo], [b - K, lo + K], [b, lo + C], [b, hi - C], [b - K, hi - K], [b - C, hi], [a + C, hi], [a + K, hi - K], [a, hi - C], [a, lo + C], [a + K, lo + K]].map((q) => pt(...q));
    blocks.push({ p, z: h, r, c, roof: deck, top: cap, rim: .35, t: .3, face: h > 75 ? tower : foot });
    for (const [u, v, l] of [[a, lo, [z(r, c - 1), z(r + 1, c), z(r + 1, c - 1)]], [b, lo, [z(r, c + 1), z(r + 1, c), z(r + 1, c + 1)]], [a, hi, [z(r, c - 1), z(r - 1, c), z(r - 1, c - 1)]], [b, hi, [z(r, c + 1), z(r - 1, c), z(r - 1, c + 1)]]]) {
      const low = Math.min(h, ...l); if (low < 40 || blocks.some((q) => q.key === `${u},${v}`)) continue; blocks.push({ key: `${u},${v}`, p: [[u - C, v], [u - K, v - K], [u, v - C], [u + K, v - K], [u + C, v], [u + K, v + K], [u, v + C], [u - K, v + K]].map((q) => pt(...q)), z: low - .02, rim: 0, roof: deck, face: () => {}, soft: true });
    }
  }));
  const add = (p, h, face = foot, more = {}) => blocks.push({ p, z: h, face, roof: deck, top: cap, rim: .4, ...more }), R = rect;
  add([pt(U[0], V[2]), pt(U[1], V[2]), pt(U[1], V[3]), pt(U[4], V[3]), pt(U[4], V[1]), pt(U[7], V[1]), pt(U[7], V[3] - 3), [-221.5, -2602], [-221.3, -2592], [-212, -2591.8], [-207.5, -2586.5], [-200.3, -2580], [-200, -2568.6], pt(U[8], V[0]), pt(U[0], V[0])], G, foot, { rim: .9 });
  add([[-230, -2568.2], [-230.2, -2577], [-210, -2577.4], [-209.8, -2568.8]], 71.6, plain);
  // the block to the north with its stairs and roof houses
  add(R(-54.9, V[0], 31, 110), 68.3, north, { rim: .8 }); add(R(31, V[0], 53, 40), 68.2, north); add(R(-60, 34, -54.9, 45), 71.7, plain); add(R(31, 40, 34.6, 67), 66.5, north); add(R(34.6, 40, 57, 59), 58, north); add(R(31, 67, 37.5, 77), 72.2, plain); add(R(31, 78, 35.6, 91), 67, stairs, { rim: .1 });
  add(R(-12, 63.5, 16, 91), 71.5, plain); add(R(-20, 63.5, -12, 69.5), 71.5, plain); add(R(-31.5, 59, -20, 85), 73.7, machine); add(R(-30, 62.5, -23, 74), 80.1, machine); add(R(-45, 56, -40, 63), 74.5, machine); add(R(14.7, 47, 21.7, 57), 74, machine);
  // on the tower: louvred boxes and the round room
  add(R(1.4, 13.2, 9.8, 18.5), 119.1, machine, { rim: .1 }); const N = 16, o = pt(-29.6, -4.6); add(Array.from({ length: N }, (_, i) => [o[0] + Math.cos(i / N * Math.PI * 2) * 4.4, o[1] + Math.sin(i / N * Math.PI * 2) * 4.4]), 118.3, plain, { rim: 0, soft: true });
  for (let i = 0; i < N; i++) { const q = (k) => [o[0] + Math.cos(k / N * Math.PI * 2) * 4.9, o[1] + Math.sin(k / N * Math.PI * 2) * 4.9, 118.2]; F.tri(q(i), q(i + 1), [...o, 120.9], cap); }
  // low roofs between the tower and the cross-shaped pavilion
  add([[-221.5, -2602.4], [-221.3, -2592], [-212, -2591.8], [-207.5, -2586.5], [-200.3, -2580], [-196.4, -2579.6], [-176.5, -2599.8], [-176.5, -2603]], 62.2, plain);
  add([[-221.5, -2602.4], [-176.5, -2603], [-176.6, -2606.1], [-181.4, -2610.6], [-221.6, -2610.4]], 60, plain); add([[-232, -2613], [-221.6, -2612.8], [-221.6, -2610.4], [-181.4, -2610.6], [-194, -2622.2], [-232.3, -2621.8]], 56.3, under);
  add([[-232.3, -2621.8], [-194, -2622.2], [-198.6, -2626.5], [-198.4, -2636.4], [-243, -2635.6], [-242.7, -2623.9], [-232.3, -2624.1]], 54.2, under);
  mass(F, s, blocks);
  for (const y of [-2617, -2620]) barrel(F, [-221, y], [-202, y - .4], 56.3, 1.25, 1.1, barrels, white); for (const y of [-2627.2, -2630.2, -2633.2]) barrel(F, [-228, y], [-199.4, y - .6], 54.2, 1.35, 1.2, barrels, white);
  for (let x = -231; x < -199; x += 3.55) { if (x > -221) block(F, x, -2612.6, 4.2, 58.6, 56.3); block(F, x, -2623.6, 2.6, 55.9, 54.2); }
  F.block(frame([-243, -2637.6], [-198.4, -2638.6]), 0, 51.6, 44.6, 53.6, -2.2, .3, raw);                      // the concrete edge along the drive
  F.fine(() => { for (const [p, h] of [[[[-56, 33.2], [-56, 1.4]], G + .9], [[[-34.8, -33.7], [-24.4, -33.7]], 103.45], [[[-13.3, -33.7], [0, -33.7], [0, -23.4]], 116.15], [[[11.2, -12.2], [21.6, -12.2], [21.6, 1]], 124.45]]) s.railing(p.map((q) => [...pt(...q), h]), .7, rail, 2.7); });
  if (F.part === 'main') {      // the garden on the podium
    for (const [x, y, h] of [[-297, -2572, 5], [-296, -2583, 4.4], [-303, -2577, 3.6], [-224, -2598, 3.2]]) s.tree(x, y, h, h * .42, 3 << 8 | 16, G);
    for (let i = 0; i < 26; i++) { const t = i / 25; s.shrub(...pt(-54.6, 32 - t * 20), G, 1, 1.1, .5); if (i < 18) s.shrub(-296 + i * 1.6, -2594.6 - (i % 3) * .8, G, 1.1, 1.3, .4); }
    for (let i = 0; i < 9; i++) s.shrub(...pt(-23 + i, -42.6), 56, .8, 1, .5);
  }

  function plain(f, u0, u1, z0, z1) { F.rect(f, u0, z0, u1, z1, 0, grey); }
  function under(f, u0, u1, z0, z1) { F.rect(f, u0, z0, u1, z1, 0, raw); }
  function machine(f, u0, u1, z0, z1) { if (u1 - u0 < 3) return plain(f, u0, u1, z0, z1); F.hole(f, u0, z0, u1, z1, [u0 + .7, z0 + .6, u1 - .7, z1 - .8], .25, { wall: grey, pane: louvre }); }
  // One face of a square of the tower. `f.l` is about 7.2 between the folds (10.2 in the wide row), 13 storeys and more.
  function tower(f, u0, u1, z0, z1, b, e) {
    const L = u1 - u0, side = e % 3 === 0 ? e / 3 : -1; if (side < 0 || L < 5) return F.rect(f, u0, z0, u1, z1, 0, side < 0 ? fold : grey);     // side: 0 south, 1 east, 2 north, 3 west
    if (b.r === 4 && b.c === 4 && side === 1) return joints(f, [u0 + L / 3, u0 + L * 2 / 3], z0, z1) || F.rect(f, u0, z0, u1, z1, 0, grey);         // no windows into the notch
    const all = rows(z0 + 1, Math.min(z1, 118.4), HEAD, [[-1.75, 0], [-3.6, -2.4]], STEP), strip = b.r === 5 && b.c === 4 && side < 2; let cols = columns(u0, u1, 2.36), a = u0, c = u1;
    if (strip) { const w = 1.35, x = side ? u0 + .15 : u1 - w - .15; F.glazing(f, x, x + w, z0, 112.4, { bay: w, floor: 2.1, list: sky, lit: 0, id: 4, line: rail, w: .06, d: -.1 }).rect(f, x, 112.4, x + w, z1, 0, grey).quad(f(x, 112.4, -.1), f(x + w, 112.4, -.1), f(x + w, 112.4, 0), f(x, 112.4, 0), grey); if (side) { F.rect(f, u0, z0, x, z1, 0, grey); a = x + w; } else { F.rect(f, x + w, z0, u1, z1, 0, grey); c = x; } cols = columns(a, c, 2.36); }
    const id = b.r * 40 + b.c * 5 + side, low = z0 < 68 && !strip && b.r > 3; let base = z0;
    if (low) { base = 67.75; F.grid(f, a, c, z0, base, cols, [[63.2, 67.4]].filter(([q]) => q > z0), { wall: grey, panes: [louvre, louvre], lit: 0, w: 1.45, id }); }
    F.grid(f, a, c, base, z1, cols, all.filter(([q]) => q > base + .2), { wall: grey, panes, w: 1.45, lit: .2, id }); joints(f, cols.slice(1).map((m) => m - 1.18), base, z1);
  }
  function joints(f, l, z0, z1) { F.fine(() => { for (const u of l) F.rect(f, u - .025, z0, u + .025, z1, .03, joint); for (let z = HEAD + STEP * 9 + .33; z > z0; z -= STEP / 2) if (z < z1 && l.length) { const a = l[0] - 2.36, b = l.at(-1) + 2.36; F.rect(f, Math.max(0, a), z, Math.min(f.l, b), z + .035, .028, joint); } }); }
  function foot(f, u0, u1, z0, z1, b, e, land) {
    if (u1 - u0 < 5) return F.rect(f, u0, z0, u1, z1, 0, u1 - u0 < 2 ? fold : grey); const h = z1 - z0, cols = columns(u0, u1, 2.36, .6);
    if (b.r === 6 && b.c === 4 && e === 0) return F.hole(f, u0, z0, u1, z1, [u0 + .7, z0 + .7, u1 - .7, z1 - 2.6], .5, { wall: grey }).glazing(f, u0 + .7, u1 - .7, z0 + .7, z1 - 2.6, { bay: 1.7, floor: 3.3, list: hall, lit: .3, line: louvre, w: .07, d: -.5, out: -.4 });
    if (b.r === 4 && b.c === 5 && e === 0) return F.hole(f, u0, z0, u1, z1, [u0 + .4, z0 + 2.2, u1 - 1.2, z1 - 1.8], .5, { wall: grey, pane: louvre });
    const wide = cols.filter((_, i) => i % 4 !== 3 || cols.length < 5), l = [[-3.6, -2.5], [-7.3, -5.7], [-11.6, -10], [-15.6, -13.8]].map((q) => q.map((v) => z1 + v)).filter(([q]) => q > z0 + 1); if (!l.length || h < 4) return F.rect(f, u0, z0, u1, z1, 0, grey);
    F.grid(f, u0, u1, z0, z1, wide, l, { wall: grey, panes, w: 1.6, lit: .3, id: 300 + (b.r || 0) * 9 + (b.c || 0) });
  }
  function north(f, u0, u1, z0, z1, b, e) { if (u1 - u0 < 4 || z1 - z0 < 3.5) return F.rect(f, u0, z0, u1, z1, 0, grey); const l = rows(z0, z1, 66.2, [[-1.9, 0]], STEP), n = Math.max(1, Math.round((u1 - u0) / 10.7)), w = (u1 - u0) / n, cols = []; for (let i = 0; i < n; i++) cols.push(...columns(u0 + i * w, u0 + (i + 1) * w, 2.36, 1.6)); F.grid(f, u0, u1, z0, z1, cols, l, { wall: grey, panes, w: 1.5, lit: .25, id: 500 + e }); F.fine(() => { for (let i = 1; i < n; i++) F.rect(f, u0 + i * w - .04, z0, u0 + i * w + .04, z1, .03, joint); }); }
  function stairs(f, u0, u1, z0, z1) { if (u1 - u0 < 2) return plain(f, u0, u1, z0, z1); F.glazing(f, u0, u1, z0, z1, { bay: 1.8, floor: 4.2, list: hall, lit: .4, id: 9, line: rail, w: .06 }); }
}
function block(F, x, y, l, z1, z0) { const f = frame([x, y + l / 2], [x + .001, y - l / 2]); F.block(f, 0, z0, l, z1, -.2, .2, raw, { back: true, under: false }); }
