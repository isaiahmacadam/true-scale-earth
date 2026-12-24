// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The bathhouse at English Bay, 1931: a long low house in the slope below Beach Avenue. Its roof is a terrace level with the
// sidewalk, its white front with the arched windows looks at the sand, and two flights of stairs lead down through it.
// Outline, stairs, rails, benches and trees: OpenStreetMap contributors through Overture Maps, December 2026. Heights: federal laser
// scan, 2016. Looks of the front: an open photo of 2017. Of the stone wall and the planting beside the bike path: open street photos
// of 2019. Guesses: the front south of the middle mirrors the photographed half, the rail and lamps of the terrace, which plants are
// palms (by their shape in the scan), the rooms behind.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

export const at = { x: -1586, y: 163, radius: 900 };

// u runs from the front towards the street, v along the front from south to north, both in metres
const A = [-1594.5, 117.6], N = [.1367, .9906], L = 91.5, W = 9.5, TOP = 7.76, FOOT = 3.66, LAND = 5.2, SKIN = -.02, p = (u, v, z) => [A[0] + u * N[1] + v * N[0], A[1] - u * N[0] + v * N[1], z];
const plaster = { c: '#e9e7df', r: .82, finish: FINISH.concrete }, band = { c: '#b3b1a9', r: .85 }, teal = { c: '#4f8e93', r: .55 }, drop = { c: '#74b9ab', r: .6 }, stone = { c: '#8f8a80', r: .95, finish: FINISH.rough }, cap = { c: '#a9a59a', r: .9 }, weathered = { c: '#969b9c', r: .9, finish: FINISH.concrete }, rail = { c: '#56727a', r: .5, m: .3 }, pave = { c: '#a7a49c', r: .92, finish: FINISH.slabs }, step = { c: '#75736d', r: .92, finish: FINISH.concrete }, tar = { c: '#5b5b59', r: .95, finish: FINISH.concrete }, soil = { c: '#4a3b2c', r: 1 }, glass = { c: '#2f4a50', r: .1, m: .4, glow: .28 }, dark = { c: '#2c3438', r: .7 }, inside = { c: '#b9b8b0', r: .85 }, globe = { c: '#f4f1e6', r: .35, glow: .9 }, wood = { c: '#7a4a2c', r: .7 }, iron = { c: '#33383a', r: .5, m: .5 }, leaf = [{ c: '#3e5c2f', r: .9 }, { c: '#54703a', r: .9 }, { c: '#6d7a45', r: .9 }], bark = { c: '#6b5a45', r: 1 };
// the two stairwells: from and to along the front, how deep the way under the terrace is, and where the outer flights start and end
const WELLS = [{ a: 8.7, b: 11.7, u: 4.9, out: [4.8, 8.2, 12.2, 15.1] }, { a: 78.6, b: 81.2, u: 5.3, out: [75, 78, 82, 85.8] }], GATE = [43.5, 45.9], ARCH = 1.3, SPRING = 2.62, SILL = 1.94, PITCH = 2.9;
// what is in the front, from the middle to both ends: bays 4.5 m from the middle and then every 2.9 m, one of them a door
const BAYS = [-1, 1].flatMap((e) => Array.from({ length: 9 }, (_, k) => ({ v: 44.7 + e * (4.5 + k * PITCH), door: k === 2 }))).concat([{ v: 2.3 }, { v: 88.7 }]);
// planters between the terrace and the stone wall at the bike path; between them people walk in
const BEDS = [[4.3, 7.9], [12.5, 42.6], [46.8, 77.8], [82, 88.2]], GAPS = [[0, 4.3], [7.9, 12.5], [42.6, 46.8], [77.8, 82], [88.2, L]], PALMS = [[-1584.8, 130.4], [-1580.5, 163.2], [-1581, 157.6], [-1579.9, 169.5], [-1575.8, 198.5], [-1575.1, 203.5]], SHRUBS = [[-1583.7, 138.3], [-1583, 144.5], [-1581.9, 149.7], [-1581.7, 153], [-1578.4, 176], [-1578.1, 179], [-1577.2, 184.9], [-1576.7, 188.9], [-1576.3, 191.9]];

// half the outline of a tall arch, as [across, height above the foot of the front]
const curve = (w, top, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [w / 2 * Math.cos(t * Math.PI / 2) ** .8, SPRING + (top - SPRING) * Math.sin(t * Math.PI / 2)]; });

// The front between two places along it, with its bays cut out. Every bay is a hole with a reveal of its own depth.
function front(s, v0, v1, bays) {
  const q = (v, z, u = SKIN) => p(u, v, FOOT + z), H = TOP - FOOT - .3, flat = (a, b, z0, z1, st = plaster) => b - a > .01 && s.panel(q(b, z0), q(a, z0), q(a, z1), q(b, z1), st); let v = v0;
  for (const { v: m, door } of bays) {
    const a = m - ARCH / 2, b = m + ARCH / 2, low = door ? 0 : SILL, c = curve(ARCH, 3.7), line = [...c.map(([x, z]) => [m - x, z]), ...[...c].reverse().map(([x, z]) => [m + x, z])]; flat(v, a, -.4, H); flat(a, b, -.4, low);
    for (let i = 0; i < line.length - 1; i++) { const [x, z] = line[i], [y, w] = line[i + 1]; if (y - x > 1e-4) s.panel(q(y, w), q(x, z), q(x, H), q(y, H), plaster); }
    const deep = door ? .55 : .24, rim = [[a, low], ...line, [b, low]]; for (let i = 0; i < rim.length - 1; i++) { const [x, z] = rim[i], [y, w] = rim[i + 1]; if (Math.hypot(y - x, w - z) > .001) s.panel(q(x, z), q(x, z, deep), q(y, w, deep), q(y, w), band); }
    if (!door) s.panel(q(b, low), q(a, low), q(a, low, deep), q(b, low, deep), band);
    const back = [...line].map(([x, z]) => [x, Math.min(z, 3.68)]); for (let i = 0; i < back.length - 1; i++) { const [x, z] = back[i], [y, w] = back[i + 1]; if (y - x > 1e-4) s.panel(q(y, low, deep), q(x, low, deep), q(x, z, deep), q(y, w, deep), door ? dark : glass); }
    v = b;
  }
  flat(v, v1, -.4, H);
}
// frames of the windows, a row of drops along the cornice, small vents: only near enough to see them
function details(s) {
  const q = (v, z, u = SKIN) => p(u, v, FOOT + z), bar = (v0, z0, v1, z1, r = .028, u = .2) => s.rod(q(v0, z0, u), q(v1, z1, u), r, teal, 4);
  for (const { v, door } of BAYS) {
    if (door) { bar(v, 0, v, 2.5, .02, .5); bar(v - ARCH / 2 + .05, 2.5, v + ARCH / 2 - .05, 2.5, .04, .5); continue; }
    const c = curve(ARCH - .06, 3.66), top = (x) => { for (let i = 0; i < c.length - 1; i++) if (Math.abs(x) <= c[i][0] && Math.abs(x) >= c[i + 1][0] - 1e-6) return c[i][1] + (c[i + 1][1] - c[i][1]) * (c[i][0] - Math.abs(x)) / Math.max(1e-6, c[i][0] - c[i + 1][0]); return 2.6; };
    for (const x of [-.59, -.3, 0, .3, .59]) bar(v + x, SILL + .03, v + x, top(x), x ? .022 : .034); for (const z of [SILL + .04, 2.4, 2.86]) bar(v - .6, z, v + .6, z, z < 2 ? .045 : .022); for (let i = 0; i < c.length - 1; i++) for (const e of [-1, 1]) bar(v + e * c[i][0], c[i][1], v + e * c[i + 1][0], c[i + 1][1], .035);
    s.panel(q(v + .16, .62, -.035), q(v - .16, .62, -.035), q(v - .16, .98, -.035), q(v + .16, .98, -.035), rail);
  }
  for (const v of [...Array.from({ length: 9 }, (_, k) => 3.05 + k * PITCH).flatMap((d) => [44.7 - d, 44.7 + d]), 44.7 - 1.95, 44.7 + 1.95, .85, 3.75, 87.25, 90.15]) { const f = [[.16, 3.78], [.17, 3.45], [.13, 3.1], [.05, 2.82], [0, 2.76]]; for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const [x, z] = f[i], [y, w] = f[i + 1], c = (t) => q(v, t, -.13), a = q(v + e * x, z, -.03), b = q(v + e * y, w, -.03); if (e > 0) s.panel(b, c(w), c(z), a, drop); else s.panel(c(w), b, a, c(z), drop); } }
  for (const e of [-1, 1]) { const v = 44.7 + e * 2.45; s.panel(q(v + .17, SILL, -.03), q(v - .17, SILL, -.03), q(v - .17, 3.5, -.03), q(v + .17, 3.5, -.03), teal); for (const z of [2.4, 2.9]) s.panel(q(v + .12, z, -.04), q(v - .12, z, -.04), q(v - .12, z + .4, -.04), q(v + .12, z + .4, -.04), glass); }
  const say = (text, v, z, h) => { const w = textWidth(text, h); letters({ quad: (a, b, c, d, st) => s.panel(a, b, c, d, st) }, (u, z, d) => q(v + w / 2 - u, z, SKIN - .01 - d), text, 0, z, h, .012, dark, 1.2); }; say('WOMEN', 42.6, 1.55, .15); say('MEN', 46.8, 1.55, .15);
}
// bands and cornice run along the wall, interrupted by whatever opens in it
function trims(s) {
  const holes = [...WELLS.map((w) => [w.a, w.b]), GATE], arch = BAYS.map(({ v }) => [v - ARCH / 2 - .02, v + ARCH / 2 + .02]), doors = BAYS.filter((b) => b.door).map(({ v }) => [v - ARCH / 2, v + ARCH / 2]);
  const run = (z, h, d, st, cut) => { const list = [...cut].sort((a, b) => a[0] - b[0]); let v = 0; for (const [a, b] of [...list, [L, L]]) { if (a - v > .05) { const c = [p(SKIN - d, v), p(SKIN - d, a), p(SKIN + .01, a), p(SKIN + .01, v)].map((q) => q.slice(0, 2)); s.prism(c, FOOT + z, FOOT + z + h, st); } v = b; } };
  run(SILL - .16, .16, .07, band, [...holes, ...doors]); run(SPRING, .22, .03, band, [...holes, ...arch]); run(TOP - FOOT - .32, .3, .2, band, []);
}
// a globe on a short post, lit after dark
const lamp = (s, u, v, z) => { const q = p(u, v, z); s.rod(q, [q[0], q[1], z + .22], .05, rail, 6); s.kit.ball(.2, globe, q[0], z + .4, -q[1], 10); s.lamp(q[0], q[1], z + .4, z + .4 - TOP + .1, { reach: 9, power: .6 }); };

// from the terrace down or up to the sidewalk: as long as the step in height needs, so that wheels manage it
function ramp(s, a, b) { const off = Math.max(...[a, b].map((v) => Math.abs(TOP - s.height(p(W + 2, v).slice(0, 2))))), l = Math.min(3.8, Math.max(.8, off * 9)); s.run([a, b].map((v) => [p(W, v, TOP), [...p(W + l, v).slice(0, 2), null]]), pave); }
function terrace(s) {
  const deck = { under: .34 }, us = [0, 6.6, W], rows = (v0, v1, u0) => s.run([v0, v1].map((v) => us.map((u) => p(Math.max(u, u0), v, TOP))), pave, { step: 6, ...deck }); const [S, M] = WELLS;
  rows(0, S.a, 0); rows(S.b, M.a, 0); rows(M.b, L, 0); for (const w of WELLS) s.run([w.a, w.b].map((v) => [p(0, v, TOP), p(w.u, v, TOP)]), pave, { step: 6, ...deck });
  for (const [a, b] of GAPS) for (const [c, d] of WELLS.some((w) => w.a > a && w.b < b) ? [[a, WELLS.find((w) => w.a > a && w.b < b).a], [WELLS.find((w) => w.a > a && w.b < b).b, b]] : [[a, b]]) ramp(s, c, d);
  for (const w of WELLS) {      // steps down from the street, the way through under the terrace, the landing and the two flights along the front
    const m = [w.a, w.b]; ramp(s, w.a, w.b); s.steps(p(w.u, w.a, LAND), p(w.u, w.b, LAND), p(W, w.a, TOP), p(W, w.b, TOP), step); s.run(m.map((v) => [p(0, v, LAND), p(w.u, v, LAND)]), step);
    const [f0, l0, l1, f1] = w.out, O = -3.4; s.run([l0, w.a, w.b, l1].map((v) => [p(O, v, LAND), p(0, v, LAND)]), step); s.steps(p(O, f0, FOOT + .02), p(0, f0, FOOT + .02), p(O, l0, LAND), p(0, l0, LAND), step); s.steps(p(O, f1, FOOT + .02), p(0, f1, FOOT + .02), p(O, l1, LAND), p(0, l1, LAND), step);
    // walls of the stairwell and its ceiling
    for (const [v, e] of [[w.a, 1], [w.b, -1]]) { const a = p(0, v + e * .02, 0), b = p(W, v + e * .02, 0), face = (z0, z1, u0, u1) => { const k = [p(u0, v + e * .02, z0), p(u1, v + e * .02, z0), p(u1, v + e * .02, z1), p(u0, v + e * .02, z1)]; s.panel(...(e > 0 ? k.reverse() : k), inside); }; face(LAND - .1, TOP - .34, 0, w.u); face(LAND - .1, TOP, w.u, W); s.rails.push(a[0], a[1], b[0], b[1], TOP - .4, LAND - .3); const c = p(w.u, v - e * .06, 0), d = p(W, v - e * .06, 0); s.railing([p(w.u, v - e * .06, TOP), p(W, v - e * .06, TOP)], 1.05, rail, 1.6); s.rails.push(c[0], c[1], d[0], d[1], TOP + 1.05, TOP - .3); s.rod(p(w.u, v + e * .1, LAND + .9), p(W, v + e * .1, TOP + .9), .025, rail, 6); }
    s.panel(p(0, w.a, TOP - .34), p(0, w.b, TOP - .34), p(w.u, w.b, TOP - .34), p(w.u, w.a, TOP - .34), inside); s.railing([p(w.u - .08, w.a, TOP), p(w.u - .08, w.b, TOP)], 1.05, rail, 1.6); s.panel(p(w.u, w.a, TOP - .34), p(w.u, w.b, TOP - .34), p(w.u, w.b, TOP), p(w.u, w.a, TOP), band);
    const lo = p(SKIN, w.a, 0), hi = p(SKIN, w.b, 0); s.panel(p(SKIN, w.b, TOP - .34), p(SKIN, w.a, TOP - .34), p(SKIN, w.a, TOP - .02), p(SKIN, w.b, TOP - .02), plaster); s.rails.push(lo[0], lo[1], hi[0], hi[1], TOP + 1, TOP - .3); s.lamp(...p(2, (w.a + w.b) / 2), TOP - .45, 2, { reach: 6, power: .5, glow: false });
    // the outer side: a thick rounded cheek that swings down with the steps
    const line = [], n = 8; for (let i = 0; i <= n; i++) { const t = i / n; line.push([f0 - .5 + (l0 + .3 - f0 + .5) * t, FOOT + .55 + (LAND + 1 - FOOT - .55) * Math.sin(t * Math.PI / 2)]); } for (let i = 0; i <= n; i++) { const t = 1 - i / n; line.push([f1 + .5 + (l1 - .3 - f1 - .5) * t, FOOT + .55 + (LAND + 1 - FOOT - .55) * Math.sin(t * Math.PI / 2)]); }
    for (let i = 0; i < line.length - 1; i++) { const [a, z] = line[i], [b, y] = line[i + 1], o = O - .42, k = O; s.panel(p(o, b, FOOT - .4), p(o, a, FOOT - .4), p(o, a, z), p(o, b, y), plaster); s.panel(p(k, a, FOOT - .4), p(k, b, FOOT - .4), p(k, b, y), p(k, a, z), plaster); s.panel(p(o, a, z), p(k, a, z), p(k, b, y), p(o, b, y), band); }
    for (const [v, e] of [[line[0][0], -1], [line.at(-1)[0], 1]]) { const k = [p(O - .42, v, FOOT - .4), p(O, v, FOOT - .4), p(O, v, FOOT + .55), p(O - .42, v, FOOT + .55)]; s.panel(...(e < 0 ? k : k.reverse()), plaster); } const c = p(O - .2, line[0][0], 0), d = p(O - .2, line.at(-1)[0], 0); s.walls.push(c[0], c[1], d[0], d[1], LAND + 1);
  }
}
// solid blocks with rails between them along the edge above the front, and round both ends
function parapet(s) {
  const side = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 5.8)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, TOP]; for (let i = 0; i <= n; i++) { const t = i / n, h = .7 / l, c = [Math.max(0, t - h), Math.min(1, t + h)]; const [q, r] = c.map(at); s.coping([q, r], .98, .3, weathered, { sink: .04, solid: false }); s.rails.push(q[0], q[1], r[0], r[1], TOP + .98, TOP - .3); if (i < n) s.railing([at(t + h), at((i + 1) / n - h)], .98, rail, 1.45); } return Array.from({ length: n + 1 }, (_, i) => at(i / n)); };
  const f = side([...p(.2, .2).slice(0, 2)], [...p(.2, L - .2).slice(0, 2)]); f.forEach((q, i) => { if (i % 2) lamp(s, .2, .2 + (L - .4) * i / (f.length - 1), TOP + .98); }); side(p(.2, .2), p(W, .2)); side(p(.2, L - .2), p(W, L - .2));
}
// the rest of the walls: both ends, the stone wall at the bike path, planters
function sides(s) {
  for (const [v, e] of [[0, -1], [L, 1]]) { const k = [p(0, v, FOOT - .6), p(W, v, FOOT - .6), p(W, v, TOP - .02), p(0, v, TOP - .02)]; s.panel(...(e < 0 ? k : k.reverse()), plaster); const a = p(0, v), b = p(W, v); s.walls.push(a[0], a[1], b[0], b[1], TOP + 1); }
  for (const [a, b] of [[0, WELLS[0].a], [WELLS[0].b, GATE[0]], [GATE[1], WELLS[1].a], [WELLS[1].b, L]]) { const c = p(0, a), d = p(0, b); s.walls.push(c[0], c[1], d[0], d[1], TOP + 1); }
  for (const [a, b] of BEDS) {
    const n = Math.ceil((b - a) / 4), q = (i) => a + (b - a) * i / n; for (let i = 0; i < n; i++) { const c = p(W - .02, q(i)), d = p(W - .02, q(i + 1)); s.panel([...p(W + .03, q(i)).slice(0, 2), s.height(c) - .4], [...p(W + .03, q(i + 1)).slice(0, 2), s.height(d) - .4], p(W + .03, q(i + 1), TOP + .56), p(W + .03, q(i), TOP + .56), stone); }
    s.coping([p(W - .22, a, TOP), p(W - .22, b, TOP)], .55, .5, stone, { sink: .02 }); s.coping([p(W - .22, a, TOP + .55), p(W - .22, b, TOP + .55)], .07, .58, cap, { sink: 0, solid: false }); s.coping([p(6.75, a, TOP), p(6.75, b, TOP)], .45, .3, weathered, { sink: .02 }); for (const v of [a + .1, b - .1]) s.coping([p(6.9, v, TOP), p(W - .47, v, TOP)], .45, .2, weathered, { sink: .02 });
    s.panel(p(6.9, a + .2, TOP + .36), p(W - .47, a + .2, TOP + .36), p(W - .47, b - .2, TOP + .36), p(6.9, b - .2, TOP + .36), soil);
  }
  // the wide opening in the middle: a porch with the doors at its back
  const [a, b] = GATE, d = 1.9, H = 3.3, q = (u, v, z) => p(u, v, FOOT + z); s.panel(q(SKIN, a, 0), q(d, a, 0), q(d, a, H), q(SKIN, a, H), band); s.panel(q(d, b, 0), q(SKIN, b, 0), q(SKIN, b, H), q(d, b, H), band); s.panel(q(d, b, 0), q(d, a, 0), q(d, a, H), q(d, b, H), dark); s.panel(q(SKIN, a, H), q(d, a, H), q(d, b, H), q(SKIN, b, H), inside); s.panel(q(SKIN, b, H), q(SKIN, a, H), q(SKIN, a, TOP - FOOT - .3), q(SKIN, b, TOP - FOOT - .3), plaster);
  s.run([a, b].map((v) => [p(0, v, FOOT), p(d, v, FOOT)]), tar); const A0 = p(0, a), A1 = p(d, a), B1 = p(d, b), B0 = p(0, b); for (const [m, n] of [[A0, A1], [A1, B1], [B1, B0]]) s.rails.push(m[0], m[1], n[0], n[1], TOP - .4, FOOT - .3); s.rails.push(A0[0], A0[1], B0[0], B0[1], TOP + 1, TOP - .3); s.lamp(...p(.9, 44.7), FOOT + 3.1, 3, { reach: 7, power: .7, glow: false });
}
// the asphalt between the front and the path along the beach; its outer edge follows the mapped ground
function apron(s) { const rows = [0, 3, 14, 30, 44.7, 60, 76, 88, L].map((v) => { const end = v === 0 || v === L; return [[...p(-6.4, v).slice(0, 2), null], end ? [...p(0, v).slice(0, 2), null] : p(0, v, FOOT)]; }); s.run(rows, tar); }

// a windmill palm: a hairy trunk and a round head of folded fans
function palm(s, x, y, z, h, id) {
  const lean = .12 * Math.sin(id * 2.4), c = [x + lean, y - lean, z + h]; s.rod([x, y, z - .1], c, .13, bark, 7); s.walls.push(x - .1, y, x + .1, y, z + h);
  for (let i = 0; i < 26; i++) { const a = i * 2.39996 + id, t = i / 25, up = 1.15 - t * 1.75, l = .75, d = [Math.cos(a) * Math.cos(up), Math.sin(a) * Math.cos(up), Math.sin(up)], m = [c[0] + d[0] * l, c[1] + d[1] * l, c[2] + d[2] * l], w = [-Math.sin(a), Math.cos(a), 0], g = leaf[i % 3 === 0 ? 1 : 0]; s.rod(c, m, .012, g, 3, true);
    for (let k = 0; k < 9; k++) { const b = (k - 4) * .3, e = (o, r, y) => [0, 1, 2].map((j) => m[j] + (d[j] * Math.cos(o) + w[j] * Math.sin(o)) * r + (j === 2 ? y : 0)); s.raw([m, e(b - .15, .5, .03), e(b, .78, -.16), m, e(b, .78, -.16), e(b + .15, .5, .03)].flatMap(([x, y, z]) => [x, z, -y]), g); } }
}
function bush(s, x, y, z, r, id) { for (let i = 0; i < 4; i++) { const k = Math.abs(Math.sin(id * 7.3 + i * 3.1)), a = i * 1.7 + id, d = i ? r * .5 : 0, q = i ? .5 + k * .2 : .75; s.kit.add(new THREE.IcosahedronGeometry(1, 1).scale(r * q, r * q * (.7 + k * .5), r * q), leaf[(id + i) % 3], x + Math.cos(a) * d, z + r * (.3 + k * .25), -y + Math.sin(a) * d, k, k * 6, 0); } }
function planting(s) {
  PALMS.forEach(([x, y], i) => palm(s, x, y, TOP + .36, 3 + (i % 3) * .6, i)); SHRUBS.forEach(([x, y], i) => bush(s, x, y, TOP + .36, 1.05 + (i % 3) * .2, i));
}
function lowPlants(s) { for (const [a, b] of BEDS) for (let v = a + .8, i = 0; v < b - .6; v += .95, i++) { const [x, y] = p(7.5 + (i * .618 % 1) * 1.1, v); bush(s, x, y, TOP + .3, .32 + (i * .37 % 1) * .24, i); } }
// benches of wooden slats on iron feet: against the front, and on the terrace with a view of the bay
function bench(s, u, v, z, look) { for (const k of [0, 1, 2]) s.box(...p(u + look * (.08 + k * .15), v, z + .43), .12, 1.7, .04, wood, Math.atan2(-N[0], N[1])); for (const k of [0, 1, 2]) s.box(...p(u - look * (.06 + k * .03), v, z + .55 + k * .13), .03, 1.7, .1, wood, Math.atan2(-N[0], N[1])); for (const e of [-.65, .65]) { s.rod(p(u, v + e, z), p(u, v + e, z + .9), .025, iron, 5); s.rod(p(u + look * .4, v + e, z), p(u + look * .4, v + e, z + .43), .025, iron, 5); } }
const OUT = [[-.35, 49.8], [-.35, 51.6], [-.35, 37.7], [-.35, 27], [-.35, 64], [-.35, 70.5]], UP = [[5.9, 18], [5.9, 25], [5.9, 32], [5.9, 39], [5.9, 50.5], [5.9, 57], [5.9, 64], [5.9, 71]];

export function build(site) {
  const s = site; apron(s); terrace(s); sides(s); parapet(s); trims(s); planting(s); const bays = [...BAYS].sort((a, b) => a.v - b.v), between = (a, b) => front(s, a, b, bays.filter((k) => k.v > a && k.v < b)); between(0, WELLS[0].a); between(WELLS[0].b, GATE[0]); between(GATE[1], WELLS[1].a); between(WELLS[1].b, L);
  for (const [u, v] of OUT) bench(s, u, v, FOOT, -1); for (const [u, v] of UP) bench(s, u, v, TOP, -1); s.ledges(band, 2.5);
  visited(s, p(-2, 45), 120, [details, lowPlants]);
}
