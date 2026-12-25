// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Electra (1957, once the head office of the electricity company), with its low wings, and the old substation beside it on
// Burrard Street (1954). Twenty-one floors on a lozenge plan, so that every desk was near a window.
// Measured in the 2016 federal laser scan: outlines (OpenStreetMap agrees), roof 112 m, edge slab 113.8 m, the block on the roof
// 123.9 m, wings 50.3 and 40.8 m, substation 49.7 m above sea level. From the Canadian Register of Historic Places (8779, 8777):
// slender steel piers, strips of triangular panes on both ends, a cornice with lozenge openings, glass tiles in patterns of grey,
// green and blue, the open plaza under the tower; the substation's glass front in a grid with panels of blue, grey, mauve, black
// and green. From a photo of 2025: bays, panes, colours. Estimated: the lobby, the shops in the wings, the patterns, the backs, the wings' windows.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, ccw, inset, pick, rnd, walls } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';
import { openLobby } from '../../../src/world/lobby.js';

const pier = { c: '#4a4541', r: .5, m: .4 }, panel = { c: '#8b8680', r: .55, m: .25 }, span = { c: '#8b837c', r: .5, m: .2 }, upright = { c: '#d9d8d2', r: .5 }, slab = { c: '#3e3b38', r: .7 }, roof = { c: '#8d8a84', r: 1 }, line = { c: '#33363a', r: .4, m: .5 }, concrete = { c: '#a8a49b', r: .9, finish: FINISH.concrete }, soffit = { c: '#a5a49c', r: .8, glow: .07 }, paving = { c: '#4a4a4b', r: .5 }, black = { c: '#17181a', r: .8 };
const jade = [{ c: '#97b5a4', r: .12, m: .18, glow: .6 }, { c: '#8fbcae', r: .1, m: .25 }, { c: '#86b3a8', r: .1, m: .28 }, { c: '#97c2b2', r: .12, m: .22 }, { c: '#7fabaa', r: .1, m: .3 }], sash = [{ c: '#93a097', r: .09, m: .3, glow: .75 }, { c: '#8ea6a6', r: .08, m: .4 }, { c: '#7d9698', r: .08, m: .42 }, { c: '#566a6e', r: .07, m: .5 }], strip = [{ c: '#5a635f', r: .1, m: .4, glow: .35 }, { c: '#454f50', r: .1, m: .45, glow: .1 }, { c: '#66716d', r: .1, m: .4, glow: .1 }];
const SHOPS = ['', 'RADIO', 'LAMPS', '', 'CAMERA', 'SOUP', 'WATCH'], tileA = [{ c: '#2f4a4e', r: .25, m: .2 }, { c: '#24393f', r: .25, m: .2 }, { c: '#3f6063', r: .25, m: .2 }], tileB = [{ c: '#7d9490', r: .3 }, { c: '#5b7a78', r: .3 }, { c: '#93a39d', r: .3 }, { c: '#46656a', r: .3 }];

const T = [[-332.8, -367.9], [-312.3, -393.4], [-288, -412], [-283.9, -405.2], [-277, -400.7], [-295.9, -375], [-321.3, -355.9], [-326, -362.3]], ENDS = [2, 3, 6, 7];
const HOUSE = [[-318.2, -368.6], [-321, -370.9], [-308.6, -387.7], [-291.7, -400.4], [-289, -397], [-301.4, -381.1]];
const NORTH = [[-313.3, -362], [-295.9, -375], [-292.2, -380], [-278.2, -365.9], [-303.8, -340.7], [-306.1, -343.1], [-302.4, -348.1]], SOUTH = [[-288, -412], [-291.7, -409.6], [-303.9, -422.4], [-290, -435.4], [-251.7, -397.4], [-261.4, -387.8], [-266, -392.5], [-277, -400.7], [-283.9, -405.2]], DECK = [[-292.2, -380], [-277, -400.7], [-266, -392.5], [-279.3, -379.9], [-274.3, -375], [-280.8, -368.6]];
const PLANT = [[-307.3, -342], [-303.8, -340.7], [-278.2, -365.9], [-250.7, -338.7], [-275.8, -314.1], [-273.9, -312.2], [-276.1, -310.1]];
const BASE = 42.2, ROOF = 112, N = 20, H = (ROOF - BASE) / N, SLAB = [112.85, 113.8];

export const at = { x: -297, y: -378, radius: 70 };

export function build(s) { const F = new Front(s); tower(s, F); crown(F); foot(s, F); wings(s, F); substation(s, F); F.done(); s.hem(); }

function tower(s, F) {
  walls(T).forEach((f, i) => {
    if (ENDS.includes(i)) return end(F, f, i);
    const n = Math.round(f.l / 2.75), b = f.l / n; for (let j = 0; j < n; j++) for (let k = 0; k < N; k++) {
      const u = j * b, z = BASE + k * H; F.hole(f, u, z, u + b, z + H, [u + .3, z + .62, u + 1.5, z + 3.06], .14, { wall: panel, side: pier, pane: pick(sash, .22, i, j, k) });
      F.rect(f, u + .3, z + 1.08, u + 1.5, z + 1.13, -.12, line); F.rect(f, u + .72, z + 1.1, u + .77, z + 3.06, -.12, line); if (rnd(i, j, k, 3) < .07) F.rect(f, u + .8, z + .76, u + 1.5, z + 1.06, -.11, black);
    }
    for (let j = 0; j <= n; j++) F.bar(f, j * b - .17, BASE - (j % 2 ? .4 : 0), j * b + .17, SLAB[0], 0, .36, pier); for (let k = 0; k <= N; k += 1) F.rect(f, 0, BASE + k * H - .02, f.l, BASE + k * H + .02, .012, line);
  });
  F.flat(T.map((p) => [...p, ROOF]), roof); s.solid(T, SLAB[1]);
}

// An end of the tower: two panels folded inwards, seven milky green panes to a floor, and a strip of triangles in the fold
function end(F, f, i) {
  const first = i === 2 || i === 6, a = first ? .35 : .75, b = f.l - (first ? .75 : .35), w = (b - a) / 7; F.rect(f, 0, BASE, a, ROOF, 0, pier).rect(f, b, BASE, f.l, ROOF, 0, pier);
  for (let k = 0; k < N; k++) { const z = BASE + k * H; F.rect(f, a, z, b, z + 1.12, 0, span); for (let j = 0; j < 7; j++) F.rect(f, a + j * w, z + 1.12, a + j * w + w, z + H, -.03, pick(jade, .2, i, j, k)); F.bar(f, a, z + 1.08, b, z + 1.15, -.03, .03, upright).rect(f, a, z + 1.5, b, z + 1.55, -.02, upright).rect(f, a, z - .02, b, z + .02, .01, line); if (rnd(i, k, 9) < .3) { const j = Math.floor(rnd(i, k, 4) * 7); F.rect(f, a + j * w + .05, z + 1.18, a + j * w + w - .05, z + 1.48, -.015, black); } }
  for (let j = 0; j <= 7; j++) F.bar(f, a + j * w - .035, BASE, a + j * w + .035, ROOF, -.03, .07, upright); F.bar(f, first ? -.17 : f.l - .2, BASE - .4, first ? .2 : f.l + .17, SLAB[0], 0, .34, pier).bar(f, first ? b - .05 : a - .15, BASE, first ? b + .15 : a + .05, SLAB[0], 0, .3, pier);
  if (!first) return; const g = walls(T)[i + 1], P = (z, right) => right ? g(.62, z, .16) : f(f.l - .62, z, .16), step = H / 2;
  for (let k = 0; k < N * 2; k++) { const z = BASE + k * step, y = z + step; F.tri(P(z, 0), P(z, 1), P(y, 1), strip[k * 3 % 7 === 0 ? 0 : 1]).tri(P(z, 0), P(y, 1), P(y, 0), strip[k % 5 === 1 ? 0 : 2]); const o = (q, d) => { const m = q; return [m[0] + d * (i === 2 ? .7 : -.7), m[1] + d * (i === 2 ? -.7 : .7), m[2]]; }; F.quad(o(P(z - .07, 0), .03), o(P(z - .07, 1), .03), o(P(z + .07, 1), .03), o(P(z + .07, 0), .03), pier).quad(o(P(z - .06, 0), .04), o(P(y - .06, 1), .04), o(P(y + .06, 1), .04), o(P(z + .06, 0), .04), pier); }
  F.quad(P(ROOF, 0), P(ROOF, 1), P(SLAB[1] + 1.1, 1), P(SLAB[1] + 1.1, 0), pier).quad(P(SLAB[1] + 1.1, 0), P(SLAB[1] + 1.1, 1), g(.62, SLAB[1], -.6), f(f.l - .62, SLAB[1], -.6), pier);
}

// The dark slab around the roof stands free on the piers and has slanted holes that let the sky through; behind it the patterned block
function crown(F) {
  const inner = inset(T, .7), outer = inset(T, -1.75), n = T.length, V = ([x, y]) => new THREE.Vector2(x, y);
  walls(T).forEach((f, i) => {
    const j = (i + 1) % n, ring = [inner[i], outer[i], outer[j], inner[j]], isEnd = ENDS.includes(i), m = isEnd ? 6 : Math.round(f.l / 2.75), a = isEnd ? .9 : 1.2, b = f.l - a, holes = [];
    for (let k = 0; k < m; k++) { const u = a + (b - a) * (k + .5) / m; holes.push([[-.36, .1], [-.3, .85], [.08, 1.35], [.36, 1.3], [.3, .55], [-.08, .05]].map(([x, d]) => f(u + x * (isEnd ? .85 : 1.1), 0, d).slice(0, 2))); }
    const all = [ring, ...holes].flat(); for (const t of THREE.ShapeUtils.triangulateShape(ring.map(V), holes.map((h) => h.map(V)))) { const [p, q, r] = t.map((k) => all[k]), up = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) > 0, [x, y] = up ? [q, r] : [r, q]; F.tri([...p, SLAB[1]], [...x, SLAB[1]], [...y, SLAB[1]], slab).tri([...p, SLAB[0]], [...y, SLAB[0]], [...x, SLAB[0]], slab); }
    for (const h of holes) h.forEach((p, k) => { const q = h[(k + 1) % 6], c = ccw(h)[0] === h[0] && ccw(h)[1] === h[1], [x, y] = c ? [q, p] : [p, q]; F.quad([...x, SLAB[0]], [...y, SLAB[0]], [...y, SLAB[1]], [...x, SLAB[1]], slab); });
    F.quad([...outer[i], SLAB[0] + .25], [...outer[j], SLAB[0] + .25], [...outer[j], SLAB[1]], [...outer[i], SLAB[1]], slab).quad([...inner[j], SLAB[0]], [...inner[i], SLAB[0]], [...inner[i], SLAB[1]], [...inner[j], SLAB[1]], slab).quad([...outer[i], SLAB[0]], [...outer[j], SLAB[0]], [...outer[j], SLAB[0] + .25], [...outer[i], SLAB[0] + .25], slab);
  });
  for (const f of walls(HOUSE)) {        // rows of lozenges in dark glass tile
    F.rect(f, 0, ROOF, f.l, 123.9, 0, tileA[0]); const m = Math.max(2, Math.round(f.l / 1.25)), w = f.l / m, h = 11.9 / 6; for (let i = 0; i < m; i++) for (let k = 0; k < 6; k++) { const u = (i + .5) * w, z = ROOF + (k + .5) * h; F.quad(f(u - w * .42, z, .05), f(u, z - h * .5, .05), f(u + w * .42, z, .05), f(u, z + h * .5, .05), tileA[1 + (i % 2)]); }
  }
  F.flat(HOUSE.map((p) => [...p, 123.9]), roof); F.cornice(HOUSE, [[0, 123.7], [.1, 123.75], [.1, 124.05], [-.2, 124.05], [-.2, 123.85]], slab);
}

// Below the first floor the tower stands on its piers over an open plaza, around a glass lobby
function foot(s, F) {
  F.flat(T.map((p) => [...p, BASE]), soffit, false); const L = inset(T, 3.4), G = 36.25; const g = walls(L), long = g.map((f, i) => i).filter((i) => g[i].l > 14); openLobby(F, s, L, G, BASE, { core: inset(T, 7.6), doors: g.map((f, i) => long.includes(i) ? [f.l / 2 - 2.4, f.l / 2 + .1] : []), bay: 1.9, bar: line, rail: 3, id: 1, seats: long.map((i) => [...g[i](g[i].l / 2 + 5.4, 0, -2).slice(0, 2), g[i].a]) });
  walls(T).forEach((f, i) => { if (ENDS.includes(i)) return; const n = Math.round(f.l / 2.75), b = f.l / n; for (let j = 0; j <= n; j += 2) F.block(f, j * b - .2, 34.5, j * b + .2, BASE, -.45, .36, pier, { top: false }); });
  s.ground([[-333.5, -368.6], [-312.6, -394.6], [-303, -402], [-291.8, -409.4], [-288, -404], [-277.4, -400.6], [-295.9, -375], [-313.3, -362], [-320.8, -355.4], [-327, -361.6]].map((p) => [...p, G]), paving);
  for (const [x, y] of [[-326, -370], [-316, -383], [-305, -394]]) s.lamp(x, y, G, 5, { reach: 10, power: .5, glow: false });
}

function box(s, F, poly, top, wall, skip = () => false) { const p = ccw(poly); walls(p).forEach((f, i) => { if (!skip(f, i)) F.rect(f, 0, Math.min(s.terrain.ground(...f(0, 0).slice(0, 2)), s.terrain.ground(...f(f.l, 0).slice(0, 2))) - 1, f.l, top, 0, wall); }); F.flat(p.map((q) => [...q, top - .02]), roof); F.cornice(p, [[0, top], [.06, top], [.06, top + .4], [-.25, top + .4], [-.25, top - .02]], pier); s.solid(p, top + .4); }

// Two low wings: rows of windows between slender piers over bands of small glass tiles in lozenges
function wings(s, F) {
  const face = (f, top, floors, id) => {
    const hi = Math.max(s.terrain.ground(...f(.5, 0, .3).slice(0, 2)), s.terrain.ground(...f(f.l - .5, 0, .3).slice(0, 2))) + .1, n = Math.max(1, Math.round(f.l / 2.4)), b = f.l / n, m = Math.min(floors, Math.max(1, Math.round((top - hi) / 3.9))), h = (top - hi) / m;
    row(F, s, f, hi + h, Array.from({ length: Math.max(1, Math.round(f.l / 6.5)) }, (_, i) => SHOPS[(id * 3 + i) % SHOPS.length]), { wall: tileB[0], bar: line, sign: black, ends: 2.9, high: 3, deep: 2.5, id: id * 7 }); for (let k = 1; k < m; k++) for (let j = 0; j < n; j++) {
      const u = j * b, z = hi + k * h, y = z + 1.15; F.rect(f, u, z, u + b, y, 0, tileB[0]); for (let q = 0; q < 3; q++) { const c = u + (q + .5) * b / 3, w = b / 6.6; F.quad(f(c - w, z + .58, .05), f(c, z + .08, .05), f(c + w, z + .58, .05), f(c, z + 1.08, .05), tileB[1 + (q + j + k) % 3]); }
      F.rect(f, u, y, u + b, z + h, -.02, pick(sash, .3, id, j, k)); F.rect(f, u, z + h - .06, u + b, z + h, .01, line).rect(f, u, y, u + b, y + .06, .01, line);
    }
    for (let j = 0; j <= n; j++) F.bar(f, j * b - .08, hi + h, j * b + .08, top, 0, .2, pier);
  };
  const inner = (f) => { const m = f(f.l / 2, 0, 1); return Math.hypot(m[0] + 304, m[1] + 384) < 12 || f.l < 5; };
  for (const [poly, top, n, id] of [[NORTH, 50.3, 3, 1], [SOUTH, 40.8, 2, 2]]) { box(s, F, poly, top, concrete, (f) => f.l > 5); walls(poly).forEach((f, i) => { if (f.l > 5) inner(f) ? F.rect(f, 0, 35, f.l, top, 0, concrete) : face(f, top, n, id * 10 + i); }); }
  box(s, F, DECK, 40.3, concrete); const up = [[-294.8, -349.6], [-297.9, -352.8], [-287.8, -362.8], [-284.6, -359.6]]; F.prism(up, 50.2, 53.1, concrete, roof);
}

// The substation shows its machines to the street through a glass front in a grid, with panels in the colours of a modern painting
function substation(s, F) {
  const top = 49.7, isFront = (f) => f.l > 40; box(s, F, PLANT, top, concrete, isFront); const f = walls(PLANT).find(isFront), G = (u) => s.terrain.ground(...f(u, 0, .4).slice(0, 2)), lo = Math.min(G(0), G(f.l)) - .6, n = 12, a = 1, b = f.l - 1, w = (b - a) / n;
  const tints = ['#3f6f97', '#8a8f92', '#8b7b98', '#202225', '#4f7f63'].map((c) => ({ c, r: .25, glow: .16 })), glass = [{ c: '#8d9a98', r: .1, m: .15, glow: .6 }, { c: '#9fb0ae', r: .1, m: .2, glow: .18 }, { c: '#8b9ea0', r: .1, m: .2, glow: .14 }, { c: '#a9b5b1', r: .12, m: .18, glow: .2 }];
  F.rect(f, 0, lo, a, top, 0, concrete).rect(f, b, lo, f.l, top, 0, concrete).rect(f, a, top - .8, b, top, 0, concrete);
  const deep = .5; F.quad(f(a, lo, 0), f(a, lo, -deep), f(a, top - .8, -deep), f(a, top - .8, 0), concrete).quad(f(b, lo, -deep), f(b, lo, 0), f(b, top - .8, 0), f(b, top - .8, -deep), concrete).quad(f(a, top - .8, -deep), f(b, top - .8, -deep), f(b, top - .8, 0), f(a, top - .8, 0), concrete);
  for (let j = 0; j < n; j++) { const u = a + j * w, g = Math.max(G(u), G(u + w)) + .25, rows = 4, h = (top - .8 - g) / rows; F.rect(f, u, lo, u + w, g, -deep, black); for (let k = 0; k < rows; k++) { const z = g + k * h, r = rnd(j, k, 77), split = r < .55; F.rect(f, u, z, u + w * (split ? .68 : 1), z + h, -deep, pick(glass, .4, j, k)); if (split) F.rect(f, u + w * .68, z, u + w, z + h * .5, -deep, tints[Math.floor(rnd(j, k, 5) * 5)]).rect(f, u + w * .68, z + h * .5, u + w, z + h, -deep, pick(glass, .3, j, k, 2)).bar(f, u + w * .68 - .04, z, u + w * .68 + .04, z + h, -deep, -deep + .08, line); F.bar(f, u, z - .06, u + w, z + .06, -deep, -deep + .12, line); } F.bar(f, u - .09, lo, u + .09, top - .8, -deep, -deep + .3, upright); }
  for (const p of [[[-292.4, -346.5], [-286.2, -340.2], [-290.4, -336.1], [-296.6, -342.5]], [[-269, -327.9], [-265.2, -331.6], [-263.6, -329.9], [-260.7, -332.7], [-258.8, -330.8], [-265.5, -324.3]], [[-273.5, -323.5], [-279, -329.1], [-274.4, -333.5], [-269, -327.9]]]) F.prism(p, 49.6, 52.5, concrete, roof);
}
