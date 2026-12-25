// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver General Hospital, Heather Pavilion (from 1906): four wings of rough grey granite under low slate roofs with deep eaves, round a taller
// plain block, and the long brick building of the same age along Heather Street with its orange canopy.
// Measured in the provincial laser scan of 2018: every wing, the ridges and eaves, all flat roofs and stair towers.
// Worked out from openly licensed photos of 2006 and 2011 (links in docs/HOSPITALS-AND-MALLS.md): stone, white sash windows, eaves, rain pipes, the white
// outside stairs, brick, cornice, granite foot and the canopy.
// Estimated: the number of windows on each side, the plain blocks in the middle.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { frame } from '../../../../src/world/front.js';
import { columns, mass, turned, standing } from './massing.js';

const granite = { c: '#6b6b6a', r: .97, finish: FINISH.ashlar }, lintel = { c: '#8b8c8d', r: .95 }, slate = { c: '#565b60', r: .85, finish: FINISH.shingles }, soffit = { c: '#4b4238', r: .95, finish: FINISH.boards }, white = { c: '#dcdad0', r: .6 }, pipe = { c: '#c8c8c2', r: .5 }, copper = { c: '#6f9a8c', r: .8 };
const brick = { c: '#5c3a32', r: .93, finish: FINISH.brick }, stone = { c: '#c1b9a4', r: .9 }, plaster = { c: '#bdb8a8', r: .93 }, deck = { c: '#86847f', r: 1 }, cap = { c: '#a8a499', r: .9 }, orange = { c: '#cf5a2a', r: .55 }, steel = { c: '#d9dbda', r: .45, m: .3 };
const panes = [{ c: '#8b8162', r: .12, glow: .2 }, ...['#48535a', '#39444a', '#5b6466', '#303a3f'].map((c) => ({ c, r: .1, m: .12 }))], blind = { c: '#a9a798', r: .4 };
const { pt, rect } = turned(0, -2550, -1.25), EAVE = 54.6, RISE = 2.75, OUT = 1.4;
// the L-shaped wings: outer corner of the eaves, direction and length of both arms, width across the eaves
const WINGS = [[[-15.4, 9.4], [-1, 0], 27.8, [0, 1], 35, 12.8], [[20, 8.4], [1, 0], 28, [0, 1], 35.6, 12.8], [[-14.2, -5.6], [-1, 0], 41, [0, -1], 42, 13], [[20.8, -6.6], [1, 0], 27, [0, -1], 40.5, 12.6]];
export const at = { x: 3, y: -2545, radius: 68 };
export function build(s) { standing(s, [3, -2545, 45], 68, draw); }

function draw(F, s) {
  const more = { roof: deck, top: cap, rim: .5 }, plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st);
  const sashes = (f, cols, list, w, d) => F.fine(() => { for (const m of cols) for (const [lo, hi] of list) { F.bar(f, m - w / 2, (lo + hi) / 2 - .05, m + w / 2, (lo + hi) / 2 + .05, d, d + .06, white).bar(f, m - w / 2, hi - .1, m + w / 2, hi, d, d + .06, white); for (const u of [m - w / 2, m + w / 2 - .09]) F.bar(f, u, lo, u + .09, hi, d, d + .06, white); } });
  const rows = (z0, top, first, h) => { const l = []; for (let z = top - first; z - h > z0 + .6; z -= 4.1) l.unshift([z - h, z]); return l; };
  const rough = (f, u0, u1, z0, z1, b, e) => {
    const cols = columns(u0, u1, 3.1, .9), list = rows(z0, z1, .75, 2.15); if (!cols.length || !list.length) return F.rect(f, u0, z0, u1, z1, 0, granite);
    F.grid(f, u0, u1, z0, z1, cols, list, { wall: granite, panes: [...panes, blind], w: 1.25, deep: .3, lit: .22, id: b.id * 9 + e, sill: lintel }); sashes(f, cols, list, 1.25, -.3);
    F.fine(() => { for (const m of cols) for (const [lo, hi] of list) F.block(f, m - .85, lo - .25, m + .85, lo, 0, .07, lintel, { back: false }).block(f, m - .85, hi, m + .85, hi + .35, 0, .04, lintel, { back: false }); });
    if (u1 - u0 > 9 && F.part === 'main') F.block(f, u1 - .5, z0 + .5, u1 - .38, z1, 0, .13, pipe, { back: false });
  };
  const bricks = (f, u0, u1, z0, z1, b, e, land) => {
    const cols = columns(u0, u1, 2.75, .8), foot = land ? z0 + 2.2 : z0, list = rows(foot, z1, 2.3, 2); F.rect(f, u0, z0, u1, foot, 0, granite); if (!cols.length || !list.length) return F.rect(f, u0, foot, u1, z1, 0, brick);
    F.grid(f, u0, u1, foot, z1, cols, list, { wall: brick, panes, w: 1.2, deep: .22, lit: .22, id: 70 + e, sill: stone }); sashes(f, cols, list, 1.2, -.22);
    F.block(f, u0, z1 - 1.5, u1, z1 - 1.05, 0, .55, stone, { back: false }).block(f, u0, z1 - 1.85, u1, z1 - 1.5, 0, .25, stone, { back: false }); F.fine(() => { for (const m of cols) for (const [lo, hi] of list) F.block(f, m - .75, lo - .18, m + .75, lo, 0, .08, stone, { back: false }).block(f, m - .75, hi, m + .75, hi + .3, 0, .03, stone, { back: false }); });
  };
  const simple = (f, u0, u1, z0, z1, b, e) => { const cols = columns(u0, u1, 3.3, .8), list = rows(z0, z1, 1.7, 1.7); if (!cols.length || !list.length) return F.rect(f, u0, z0, u1, z1, 0, plaster); F.grid(f, u0, u1, z0, z1, cols, list, { wall: plaster, panes, w: 1.7, deep: .2, lit: .25, id: 200 + e + (z1 | 0) }); };
  const blocks = [];
  WINGS.forEach(([o, d, L, g, M, w], i) => {
    const P = (a, b) => pt(o[0] + d[0] * a + g[0] * b, o[1] + d[1] * a + g[1] * b), q = OUT; blocks.push({ id: i, p: [P(q, q), P(L - q, q), P(L - q, w - q), P(w - q, w - q), P(w - q, M - q), P(q, M - q)], z: EAVE, rim: 0, face: rough });
    if (F.part === 'fine') return; const h = w / 2, at = (a, b, z = EAVE) => [...P(a, b), z], T = EAVE + RISE, r0 = at(h, h, T), r1 = at(L - h, h, T), r2 = at(h, M - h, T);
    for (const face of [[at(0, 0), at(L, 0), r1, r0], [at(L, 0), at(L, w), r1], [at(L, w), at(w, w), r0, r1], [at(0, 0), r0, r2, at(0, M)], [at(0, M), r2, at(w, M)], [at(w, M), r2, r0, at(w, w)]]) F.flat(face, slate);
    const rim = [at(0, 0), at(L, 0), at(L, w), at(w, w), at(w, M), at(0, M)]; F.flat(rim.map((p) => [p[0], p[1], EAVE - .22]), soffit, false); rim.forEach((p, k) => { const n = rim[(k + 1) % 6]; F.quad([p[0], p[1], EAVE - .22], [n[0], n[1], EAVE - .22], n, p, copper); });
  });
  const add = (a, b, c, d, z, face, o = {}) => blocks.push({ p: rect(a, b, c, d), z, face, ...more, ...o });
  add(-22, -7, 27.6, 7.4, 61.6, simple); add(-25.4, .5, -22, 7, 64.2, simple); add(22.4, 3, 27.6, 7.2, 64.2, simple); add(27.6, -6, 33.8, 5.6, 59.6, simple); add(-29.5, -4.6, -25.4, -.8, 59.6, simple);
  add(-14, 9.4, 20, 19, 55, simple); add(-4, 19, 1, 29.4, 55, simple); add(1, 17, 10.4, 29.4, 58.9, simple); add(-3, 3, 9, 13.5, 57.8, simple);
  add(-2, -17, 8.8, -7, 58.7, simple); add(-14, -16, -2, -7, 55, simple); add(8.8, -16.5, 21, -7, 55, simple); add(-4.4, -46.6, 8, -17, 55.4, simple); add(0, -27, 4, -17, 56.6, simple);
  add(-56, -42.4, -27.6, -17.8, 47.1, simple); add(-47.6, -36, -33, -29, 50.8, simple); add(-32.6, -45.6, -26, -38.4, 58.2, simple); add(-54, -23.5, -47.2, -17.6, 58.2, simple); add(32.4, -45.4, 43, -20.5, 46.6, simple); add(31.8, -41, 37, -37, 57, simple); add(-30.6, 34, -25.4, 40, 58, simple); add(32.2, 33, 37.8, 38, 58, simple); add(42, -8.6, 47.6, -2.8, 58, simple);
  blocks.push({ p: [pt(48.4, -46), pt(62.4, -46), pt(62.8, 67), pt(48.2, 67), pt(48, 63), pt(45, 63), pt(44.8, 53), pt(47.6, 53)], z: 54.4, face: bricks, ...more, top: stone }); add(51.5, 24, 57.8, 33, 57.3, simple);
  mass(F, s, blocks);
  // the orange canopy at the south end of the brick building, on two posts
  const [a, b] = [pt(47.4, -46.1), pt(60, -46.1)], c = frame(a, b), z = s.terrain.level(...pt(54, -49)); F.block(c, 0, z + 3.3, c.l, z + 3.85, 0, 4.2, orange); if (F.part === 'main') for (const u of [1.2, c.l - 1.2]) s.rod([...c(u, 0, 3.7)], c(u, z + 3.35, 3.7), .09, steel, 8);
  // white steel stairs outside the wing by Willow Street
  F.fine(() => { const o = pt(-51.6, -7.6), g = frame([o[0] + 2, o[1] + 6], [o[0] + 1.9, o[1] - 6]), z = s.terrain.level(...o); for (let k = 0; k < 2; k++) { const lo = z + k * 3.6; for (let i = 0; i < 18; i++) { const u = k ? 10.5 - i * .5 : 1.5 + i * .5; F.block(g, u, lo + .2 * i, u + .5, lo + .2 * i + .06, .3 + k * 1.3, 1.5 + k * 1.3, steel); } F.block(g, k ? 0 : 10.5, lo + 3.54, k ? 1.5 : 12, lo + 3.6, .3, 2.8, steel); } });
}
