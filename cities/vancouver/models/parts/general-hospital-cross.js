// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver General Hospital, Leon Judah Blackmore Pavilion (earlier the Centennial Pavilion): a cross of four long wings with rows of small windows.
// Measured in the provincial laser scan of 2018: wings, middle part, roof houses, stairs, the entrance hall and the low buildings between the wings; outline from Overture Maps.
// Worked out from openly licensed photos of 2006 and 2011 (links in docs/HOSPITALS-AND-MALLS.md): number and place of the windows, grey and cream bands,
// boards at the ends of the wings with their strip of glass blocks, the hall with its lettering.
// Estimated: the low buildings on the north and east side, everything behind the windows.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { frame } from '../../../../src/world/front.js';
import { letters, textWidth } from '../../../../src/world/oldfront.js';
import { columns, mass, standing } from './massing.js';

const grey = { c: '#979a9b', r: .85 }, cream = { c: '#cfccc1', r: .85 }, boards = { c: '#cfcdc2', r: .85, finish: FINISH.boards }, line = { c: '#d9d6c8', r: .8 }, deck = { c: '#8b8a86', r: 1 }, edge = { c: '#5a5d60', r: .7 }, stucco = { c: '#b3b1a9', r: .92 }, blocks = { c: '#93a29f', r: .3, finish: FINISH.tiles }, dark = { c: '#33393d', r: .5 }, sill = { c: '#c4c0b0', r: .85 };
const panes = [{ c: '#8c8361', r: .12, glow: .2 }, ...['#333d42', '#3d484c', '#2b3439', '#4d5555', '#6a6d66'].map((c) => ({ c, r: .1, m: .12 }))], teal = { c: '#4f7374', r: .1, m: .15 }, doors = [{ c: '#77755e', r: .1, glow: .2 }, { c: '#4a5a62', r: .08, m: .2 }, { c: '#55666e', r: .08, m: .2 }];

const TOP = 84.2, HEAD = 82.6, STEP = 3.5, TALL = 1.85;           // the upper seven rows; the lower three stand further apart
const ROWS = [...Array.from({ length: 7 }, (_, k) => [HEAD - k * STEP - TALL, HEAD - k * STEP]), [55.75, 57.65], [51.6, 53.3], [48.6, 50.2]].reverse();
const NE = [[-116, -2580.3], [-124.5, -2571.1]], NW = [[-186.7, -2569.4], [-197.3, -2578.7]], SW = [[-198.6, -2626.5], [-189.7, -2636]], SE = [[-126.7, -2637.5], [-117.3, -2627.8]];
const CROSS = [...NE, [-147.5, -2590.2], [-150.6, -2590.2], [-154.1, -2585.5], [-159.9, -2585.5], [-162.9, -2589.7], [-166.5, -2589.7], ...NW, [-176.3, -2599.8], [-176.4, -2606.1], ...SW, [-167.7, -2616.2], [-149.1, -2616.2], ...SE, [-137.5, -2606.3], [-137.2, -2600], [-134.2, -2597.8]];
const ENDS = { 0: 1, 8: 0, 12: 1, 16: 0 };                          // edges of CROSS that are ends of wings; 1: the boards come first
export const at = { x: -156, y: -2603, radius: 60 };

export function build(s) { standing(s, [-156, -2603, 65], 60, draw); }

function draw(F, s) {
  const more = { roof: deck, top: edge, rim: .3, t: .3 }, plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st);
  const wing = (f, u0, u1, z0, z1, b, e, land) => {
    if (e in ENDS) return end(f, z0, z1, ENDS[e]);
    if (e === 13) return middle(f, u0, u1, z0, z1);
    const L = u1 - u0; if (f.l < 9) return banded(f, u0, u1, z0, z1, columns(u0, u1, 2, .6), true, e);
    // along a wing: a wide grey piece at its end, then windows as far as the bend
    const last = e === 1 || e === 9 || e === 17 ? 1 : 0, cols = columns(0, f.l - 2.6, 1.95, .2).map((m) => last ? m + .1 + 2.4 : m + .1).filter((m) => m > u0 + .7 && m < u1 - .7); banded(f, u0, u1, z0, z1, cols, false, e);
  };
  // rows of windows on cream between grey bands; below the lowest band boards all the way
  function banded(f, u0, u1, z0, z1, cols, whole, id) {
    const w = 1.1, a = cols.length && !whole ? cols[0] - .75 : u0, b = cols.length && !whole ? cols.at(-1) + .75 : u1; let z = z0;
    const list = ROWS.filter(([lo]) => lo > z0 + .4); if (z0 > 54.7 && list.length === 0) return F.rect(f, u0, z0, u1, z1, 0, grey);
    for (const [lo, hi] of list) {
      const low = hi < 55, A = low ? u0 : a, B = low ? u1 : b, wall = low ? boards : cream, z9 = low ? Math.min(hi + .3, 54.6) : hi + .12, l0 = low ? z : lo - .12; if (!low && l0 > z) F.rect(f, u0, z, u1, l0, 0, z < 54.5 ? boards : grey);
      F.grid(f, A, B, l0, z9, cols, [[lo, hi]], { wall, panes, w, deep: .2, lit: .22, id: id * 11 + (hi | 0), sill }); if (A > u0) F.rect(f, u0, l0, A, z9, 0, grey); if (B < u1) F.rect(f, B, l0, u1, z9, 0, grey); z = z9;
      if (!low) F.fine(() => F.block(f, u0, lo - .2, u1, lo - .12, 0, .05, line, { back: false, ends: false }).block(f, u0, hi + .12, u1, hi + .2, 0, .05, line, { back: false, ends: false }).bars(f, [cols[0] - .5, lo, cols[0] - .5, lo], 1, 1, 0, 0, line));
    }
    F.rect(f, u0, z, u1, z1, 0, z < 54 ? boards : grey);
  }
  function middle(f, u0, u1, z0, z1) { banded(f, u0, u1, z0, z1, columns(u0, u1, 2.15, 2.4), true, 13); }
  // The end of a wing: boards standing a little forward and higher, with a tall strip of glass blocks and a small pane on every floor; the rest is grey with one window
  function end(f, z0, z1, first) {
    const L = f.l, m = L * .68, X = (u) => first ? u : L - u, r = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], [a, b] = r(0, m), [c, d] = r(m, L), out = .35, T = 86.1, [g0, g1] = r(m - 4.2, m - 2.8);
    F.block(f, a, 81.9, b, T, 0, out, boards, { back: false, top: false, under: false }).rect(f, a, z0, g0, 81.9, out, boards).rect(f, g1, z0, b, 81.9, out, boards).rect(f, g0, z0, g1, 49.5, out, boards).rect(f, g0, 49.5, g1, 81.9, .1, blocks);
    for (const u of [g0, g1]) F.quad(f(u, 49.5, u === g0 ? .1 : out), f(u, 49.5, u === g0 ? out : .1), f(u, 81.9, u === g0 ? out : .1), f(u, 81.9, u === g0 ? .1 : out), line); for (const [u, k] of [[a, 0], [b, 1]]) F.quad(f(u, z0, k ? out : 0), f(u, z0, k ? 0 : out), f(u, 81.9, k ? 0 : out), f(u, 81.9, k ? out : 0), boards);
    F.block(f, a, z1 - .2, b, T, -4.4, 0, boards, { top: false, under: false }).quad(f(a, T, out), f(b, T, out), f(b, T, -4.4), f(a, T, -4.4), edge); const mid = (g0 + g1) / 2, big = (c + d) / 2;
    ROWS.forEach(([lo, hi], k) => { if (k > 1 && hi < 81.9) F.rect(f, mid - .32, lo + .5, mid + .32, hi - .35, .16, dark); });
    let z = z0; for (const [lo, hi] of ROWS) { if (lo < z0 + .3) continue; const low = hi < 55; F.grid(f, c, d, z, low ? 54.6 : hi + .12, [big], [[lo, hi]], { wall: low ? boards : grey, panes: [teal, teal], w: 1.25, deep: .2, lit: 0, sill }); z = low ? 54.6 : hi + .12; if (hi < 51) z = hi + .12; if (!low) F.fine(() => F.block(f, c, lo - .2, d, lo - .12, 0, .05, line, { back: false, ends: false }).block(f, c, hi + .12, d, hi + .2, 0, .05, line, { back: false, ends: false })); }
    F.rect(f, c, z, d, z1, 0, grey);
  }
  const crown = (f, u0, u1, z0, z1) => { const c = columns(u0, u1, 3.6, 2); if (f.l < 8 || !c.length || f.a > 1 || f.a < -1) return F.rect(f, u0, z0, u1, z1, 0, grey); F.grid(f, u0, u1, z0, z1, c, [[85.2, 86.4]], { wall: grey, panes, w: 1.1, deep: .15, lit: .2, id: 77 }); };
  const hall = (f, u0, u1, z0, z1, b, e, land) => {
    if (!land || u1 - u0 < 3) return F.rect(f, u0, z0, u1, z1, 0, boards);
    if (f.l > 14.3 && f.l < 15.4 && Math.abs(f.a) < .2) {        // the entrance under its lettering
      F.hole(f, u0, z0, u1, z1, [2.7, z0 + .5, 12.1, 53.6], 1.6, { wall: stucco }).glazing(f, 2.7, 12.1, z0 + .5, 53.6, { bay: 1.55, floor: 2.6, list: doors, lit: .5, id: 3, line: dark, w: .06, d: -1.6, out: -1.52 });
      const t = 'BLACKMORE PAVILION', h = .52, w = textWidth(t, h); return F.fine(() => letters(F, f, t, 7.4 - w / 2, 54.5, h, .06, dark));
    }
    const l = columns(u0, u1, 2.1, .5); F.grid(f, u0, u1, z0, z1, l, [[52.6, 54.3]], { wall: boards, panes, w: 1.1, deep: .2, lit: .4, id: 90 + e, sill });
  };
  const low = (f, u0, u1, z0, z1, b, e) => { if (z1 - z0 < 3 || u1 - u0 < 3) return F.rect(f, u0, z0, u1, z1, 0, stucco); const l = []; for (let z = z1 - 1.4; z - 1.6 > z0 + .7; z -= 4) l.push([z - 1.6, z]); F.grid(f, u0, u1, z0, z1, columns(u0, u1, 2.4, .8), l.reverse(), { wall: stucco, panes, w: 1.5, deep: .2, lit: .25, id: 120 + e }); };
  mass(F, s, [
    { p: CROSS, z: TOP, face: wing, whole: true, ...more },
    { p: [[-167.7, -2616.2], [-149.1, -2616.2], [-144.7, -2612], [-144.6, -2594], [-148.4, -2590.2], [-150.6, -2590.2], [-154.1, -2585.5], [-159.9, -2585.5], [-162.9, -2589.7], [-165.8, -2589.7], [-169.6, -2593.8], [-169.7, -2612]], z: 88.2, face: crown, ...more },
    { p: [[-165, -2610.6], [-149.4, -2610.9], [-149.2, -2592.9], [-164.6, -2592.6]], z: 92, face: plain(cream), ...more },
    { p: [[-145, -2597], [-141.4, -2599], [-135.4, -2592], [-138.3, -2589.4], [-145, -2596]], z: 86.4, face: plain(cream), ...more },
    { p: [[-174.8, -2622.6], [-165.1, -2632.6], [-150.3, -2633], [-140.9, -2624], [-149.1, -2616.2], [-167.7, -2616.2]], z: 56.3, face: hall, ...more },
    { p: [[-165, -2625], [-162, -2627.8], [-152.5, -2628], [-149.8, -2625], [-152.5, -2622], [-162.2, -2621.8]], z: 58.2, face: plain(cream), ...more },
    { p: [[-134.2, -2597.8], [-130.4, -2601], [-111.9, -2601.3], [-111.7, -2611.8], [-123.1, -2621.7], [-137.5, -2606.3], [-137.2, -2600]], z: 48.8, face: low, ...more },
    { p: [[-155.2, -2563], [-174.4, -2581.3], [-166.5, -2589.7], [-162.9, -2589.7], [-159.9, -2585.5], [-154.1, -2585.5], [-150.6, -2590.2], [-147.5, -2590.2], [-137.6, -2582]], z: 60.4, face: low, ...more },
    ...[[-161.3, -2574], [-151.6, -2574]].map(([x, y]) => ({ p: [[x - 2.8, y], [x, y - 2.8], [x + 2.8, y], [x, y + 2.8]], z: 62.5, face: plain(stucco), ...more })),
  ]);
  F.fine(() => { s.railing([[-167.5, -2616.6, 88.5], [-149.3, -2616.6, 88.5]].map(([x, y, z]) => [x, y + .7, z]), .8, line, 2.6); for (const [x, y, h] of [[-166, -2611, 6], [-150, -2611.5, 7], [-163, -2593.5, 5]]) s.rod([x, y, 88.2], [x, y, 88.2 + h], .05, line, 5); });
}
