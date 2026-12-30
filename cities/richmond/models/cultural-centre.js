// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Richmond Library and Cultural Centre, 7700 Minoru Gate: the round entrance with its painted band, the brick building behind it with a
// long green metal roof, and the fountain in the plaza. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan of 2016, the same in the provincial scan of 2024: every roof and its height, the drum of 9 m radius,
// the canopy, the steps up from the plaza (2.0 m) and the four planters around the pool. Outline: OpenStreetMap by way of Overture
// Maps, release 2026-12-16.
// From photos on Wikimedia Commons, taken 2006-04-30, 2014-04-09 and 2025-02-09 (links in ../landmarks.json): tan brick with pairs of square
// windows, columns in four colours, the letters, the sliding doors, pale green rails, the green roof with its ribs, grey flat roofs.
// Guesses: all colours, the height of the floor (3.2 m), what stands under the canopy further from the doors, the rail along the raised floor, the windows to the north, east
// and west, where the painting ends. The band shows its large fields of colour only, not the drawings on them, which are an artist's work.
import { FINISH } from '../../../src/world/site.js';
import { jets } from '../../../src/world/jets.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { waterMaterial } from '../../../src/world/water.js';
import { every, mix } from '../../../src/world/station.js';
import * as THREE from 'three';

export const at = { x: -190, y: -192, radius: 65 };

const brick = { c: '#9d7a5a', r: .9, finish: FINISH.brick }, course = { c: '#85603f', r: .9 }, green = { c: '#7fa59a', r: .55, m: .15, finish: FINISH.ribs }, panels = { c: '#87a99e', r: .55, m: .15, finish: FINISH.panels }, trim = { c: '#8fb0a5', r: .5, m: .1 }, frame = { c: '#5f7a72', r: .5, m: .15 }, flat = { c: '#8f8f8b', r: .97 };
const beige = { c: '#d2bda6', r: .8 }, soffit = { c: '#a79f94', r: .9 }, cap = { c: '#bdb2a1', r: .9 }, concrete = { c: '#aaa69d', r: .92, finish: FINISH.concrete }, step = { c: '#96928a', r: .92, finish: FINISH.concrete }, floor = { c: '#8e8a83', r: .9, finish: FINISH.pavers }, dark = { c: '#2a3234', r: .3 };
const pane = { c: '#4a5c5e', r: .12, m: .1 }, lit = { c: '#4a5c5e', r: .12, glow: .3 }, grey = { c: '#45484b', r: .5, m: .2 };
const paint = (c) => ({ c, r: .7 });

// the middle of the drum, and the direction of the entrance: `at` degrees to the right of it, as one sees it from the plaza
const C = [-181.2, -207.8], MID = 232, FLOOR = 3.2, LOW = 6.3, TOP = 8.15, ROOF = 12.75;
const on = (r, a) => [C[0] + r * Math.cos((MID + a) * Math.PI / 180), C[1] + r * Math.sin((MID + a) * Math.PI / 180)], arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => on(r, mix(a, b, i / n)));
// the edge of the canopy, from the north-west all the way round to the north-east
const EDGE = [[-232.2, -212.5], ...arc(13.55, -31.5, 22, 22), [-183, -221], [-181.6, -223], [-180.2, -225.1], [-178, -227.8], [-175.1, -230.1], [-172, -232.1], [-169, -233.8], [-165.3, -235], [-161.8, -235.7], [-153.6, -235.9], [-153.4, -215.3], [-151.5, -213.6], [-150.3, -211.8], [-148.7, -208.9], [-148.4, -205.8], [-148.1, -171.7], [-149.7, -171.7], [-150.4, -168.5], [-152.1, -166.3], [-154.2, -164.5], [-157.6, -163.8], [-157.6, -161.2], [-167, -161.1]];
const MAIN = [[-232.2, -209], [-190, -209], [-167, -209], [-167, -160], [-176.8, -159.8], [-176.7, -148], [-202.2, -147.6], [-223.2, -146.9], [-231.7, -147.4]];

export function build(s) { band(s); brickwork(s); roofs(s); entrance(s); stairs(s); plaza(s); }

const front = (s, a, b, z0, z1, m, d = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / L * d, y = -(b[0] - a[0]) / L * d; s.panel([a[0] + x, a[1] + y, z0], [b[0] + x, b[1] + y, z0], [b[0] + x, b[1] + y, z1], [a[0] + x, a[1] + y, z1], m); };

// the inner side and the top of a low parapet whose outer face stands d in front of the line a to b
const behind = (s, a, b, z0, z1, m, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = (k, z) => ([x, y]) => [x + (b[1] - a[1]) / L * k, y - (b[0] - a[0]) / L * k, z]; front(s, b, a, z0, z1, m, .1); s.panel(n(d, z1)(a), n(d, z1)(b), n(-.1, z1)(b), n(-.1, z1)(a), m); };

// The band: fields of colour whose edges lean, given by where they begin, in metres to the right of the middle: [below, above, colour]
const FIELDS = [[-60, -60, null], [-15.6, -16.4, '#bb6780'], [-13, -12.4, '#449592'], [-11.6, -10.8, '#caae39'], [-9.2, -9.9, '#2f73a1'], [-8.4, -8.8, '#c1b55c'], [-5.6, -5.1, '#1f647a'], [-4.9, -4.3, '#b64e28'], [-3, -3.7, '#d0b529'], [-.7, -1.8, '#68a5b3'], [1, 3, '#be9361'], [3.7, 3.7, '#51a277'], [5.7, 4.6, '#3e98a3'], [6.6, 7.8, '#933a5b'], [9.4, 8.9, '#bf5b23'], [11.2, 12, '#bb6780'], [14, 13.2, '#d0b529'], [16.8, 17.6, '#2f73a1'], [20, 19.2, '#51a277'], [23, 23.6, null], [200, 200, null]].map(([a, b, c]) => [a, b, c ? paint(c) : beige]);
function band(s) {
  const run = [0]; for (let i = 1; i < EDGE.length; i++) run.push(run[i - 1] + Math.hypot(EDGE[i][0] - EDGE[i - 1][0], EDGE[i][1] - EDGE[i - 1][1])); const zero = run[1] + 13.55 * 31.5 * Math.PI / 180;
  const p = (m, z, d = 0) => { const q = Math.max(0, Math.min(run.at(-1), m + zero)); let i = run.findIndex((r) => r >= q); i = Math.max(1, i); const t = (q - run[i - 1]) / (run[i] - run[i - 1]), [a, b] = [EDGE[i - 1], EDGE[i]], L = run[i] - run[i - 1]; return [mix(a[0], b[0], t) + (b[1] - a[1]) / L * d, mix(a[1], b[1], t) - (b[0] - a[0]) / L * d, z]; };
  // every field is cut where the band bends, so that it follows the curve
  const cuts = run.map((r) => r - zero), clip = (q, m, e) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length], u = (a[0] - m) * e, v = (b[0] - m) * e, x = u * v < 0 ? [[m, mix(a[1], b[1], u / (u - v))]] : []; return u >= 0 ? [a, ...x] : x; });
  for (let k = 0; k < FIELDS.length - 1; k++) { const [a, b, st] = FIELDS[k], [c, d] = FIELDS[k + 1]; for (let i = 0; i < cuts.length - 1; i++) { const q = clip(clip([[a, LOW], [c, LOW], [d, TOP], [b, TOP]], cuts[i], 1), cuts[i + 1], -1).filter((v, n, l) => Math.hypot(v[0] - l[(n + 1) % l.length][0], v[1] - l[(n + 1) % l.length][1]) > 1e-3).map(([m, z]) => p(Math.max(cuts[i] + 1e-5, Math.min(cuts[i + 1] - 1e-5, m)), z)); for (let n = 1; n < q.length - 1; n++) s.panel(q[0], q[n], q[n + 1], q[n + 1], st); } }
  for (const [z, d, h] of [[LOW, .05, .07], [TOP - .05, .09, .13]]) for (let i = 0; i < cuts.length - 1; i++) { const a = p(cuts[i] + 1e-4, 0, d), b = p(cuts[i + 1] - 1e-4, 0, d); s.panel([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + h], [a[0], a[1], z + h], z > 8 ? cap : beige); if (d > .04) { const e = p(cuts[i] + 1e-4, 0), f = p(cuts[i + 1] - 1e-4, 0); s.panel([a[0], a[1], z + h], [b[0], b[1], z + h], [f[0], f[1], z + h], [e[0], e[1], z + h], cap); } }
  const t = 'LIBRARY / CULTURAL CENTRE', h = .4; letters({ quad: (a, b, c, d, m) => s.panel(a, b, c, d, m) }, (u, v, d) => p(u, v, d), t, .05 - textWidth(t, h) / 2, LOW + .82, h, .06, grey);
  // two small pyramids on the band
  for (const [m, c] of [[-4.15, '#cf6c3f'], [4.1, '#4c9c80']]) { const q = [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(([u, v]) => p(m + u, LOW + .95 + v, .03)), tip = p(m, LOW + .95, .33); for (let i = 0; i < 4; i++) s.panel(q[i], q[(i + 1) % 4], tip, tip, paint(i % 2 ? c : i ? '#dfe6d2' : '#8c4a34')); }
  // the ceiling below the canopy and the flat roof over it
  const low = [...EDGE, [-167, -209], [-190, -209], [-232.2, -209]]; s.face(low.map((q) => [...q, LOW]), soffit, false); s.face(low.map((q) => [...q, 7.85]), flat); for (let i = 1; i < EDGE.length - 1; i++) front(s, EDGE[i + 1], EDGE[i], 7.8, TOP + .08, cap, .12);
}

// pairs of nearly square windows with a brick frame
function windows(s, a, b, list, z0, z1, id) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (m, z, d) => [mix(a[0], b[0], m / L) + (b[1] - a[1]) / L * d, mix(a[1], b[1], m / L) - (b[0] - a[0]) / L * d, z]; list.forEach(([m, w], i) => { s.panel(q(m - w / 2 - .12, z0 - .14, .04), q(m + w / 2 + .12, z0 - .14, .04), q(m + w / 2 + .12, z1 + .3, .04), q(m - w / 2 - .12, z1 + .3, .04), course); s.windows(q(m - w / 2, z0, .06), q(m + w / 2, z0, .06), q(m + w / 2, z1, .06), q(m - w / 2, z1, .06), pane, { lit, share: .35, bay: 5, id: id + i }); for (const e of [[m - w / 2, z0, m + w / 2, z0], [m + w / 2, z0, m + w / 2, z1], [m + w / 2, z1, m - w / 2, z1], [m - w / 2, z1, m - w / 2, z0]]) s.rod(q(e[0], e[1], .07), q(e[2], e[3], .07), .035, frame, 4); });
}
const pairs = (L, gap = 7.2) => every(gap / 2, L - gap / 2, gap).flatMap((m) => [[m - .85, 1.15], [m + .85, 1.15]]);
function brickwork(s) {
  s.solid(MAIN, ROOF); MAIN.forEach((a, i) => { const b = MAIN[(i + 1) % MAIN.length]; if (i === 1) return; const south = !i, z = south || i === 2 ? 7.8 : 1.2; front(s, a, b, z, ROOF - .55, brick); front(s, a, b, ROOF - .55, ROOF - .45, course, .03); front(s, a, b, ROOF - .45, ROOF - .02, brick, .03); front(s, a, b, ROOF - .06, ROOF + .08, trim, .08); behind(s, a, b, 12.55, ROOF + .08, trim, .08); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 8 && i !== 2) { windows(s, a, b, pairs(L), 9.05, 10.6, i * 20); if (!south) windows(s, a, b, pairs(L), 3.6, 5.6, i * 20 + 9); } if (i === 2) windows(s, a, b, pairs(L, 8), 9.4, 10.5, 60); });
  // the drum
  const D = arc(9, -80, 118, 44); for (let i = 0; i < D.length - 1; i++) { const [a, b] = [D[i], D[i + 1]]; front(s, a, b, 7.85, ROOF - .55, brick); front(s, a, b, ROOF - .55, ROOF - .45, course, .03); front(s, a, b, ROOF - .45, ROOF - .02, brick, .03); front(s, a, b, ROOF - .06, ROOF + .08, trim, .08); behind(s, a, b, 12.55, ROOF + .08, trim, .08); }
  s.solid(D, ROOF, false); for (const [i, a] of [-60, -25, -4.6, 4.6, 28, 37.5, 62, 71].entries()) windows(s, on(9, a - 3.2), on(9, a + 3.2), [[.5, .9]], 9.5, 10.5, 80 + i);
  // the ribbed roof that leans against the drum above the canopy
  const O = arc(12.6, -72, 100, 40), I = arc(9, -72, 100, 40); for (let i = 0; i < 40; i++) if (O[i][1] < -209) s.panel([...O[i], 8.02], [...O[i + 1], 8.02], [...I[i + 1], 8.8], [...I[i], 8.8], green);
}
function roofs(s) {
  s.face([...MAIN.slice(0, 2), ...arc(9, -80, 118, 24).slice(1, -1), ...MAIN.slice(2)].map((p) => [...p, 12.6]), flat); s.box(-208, -185, 12.6, 9, 4, 1.8, panels);
  // the long green roof: half a cone at each end, a slope to the east between them
  const top = 17.75, [x, S, N] = [-181.4, -207.8, -170.2], cone = (y, a, b, n) => { const e = Array.from({ length: n + 1 }, (_, i) => { const t = mix(a, b, i / n) * Math.PI / 180; return [Math.cos(t), Math.sin(t)]; }); for (let i = 0; i < n; i++) { const q = (k, r, z) => [x + e[k][0] * r, y + e[k][1] * r, z]; s.panel(q(i, 8.5, 12.7), q(i + 1, 8.5, 12.7), q(i + 1, 1.7, 17.1), q(i, 1.7, 17.1), green); s.panel(q(i, 1.7, 17.1), q(i + 1, 1.7, 17.1), [x, y, top + .15], [x, y, top + .15], trim); s.rod(q(i, 8.5, 12.72), q(i + 1, 8.5, 12.72), .07, trim, 4); s.rod(q(i, 1.7, 17.12), q(i, 8.45, 12.75), .025, trim, 4); } };
  cone(S, 180, 360, 24); cone(N, 0, 180, 24); s.panel([x + 8.5, S, 12.7], [x + 8.5, N, 12.7], [x + 1.7, N, 17.1], [x + 1.7, S, 17.1], green); s.panel([x + 1.7, S, 17.1], [x + 1.7, N, 17.1], [x, N, top + .15], [x, S, top + .15], trim); s.panel([x, S, top + .15], [x, N, top + .15], [x - 1.7, N, 17.1], [x - 1.7, S, 17.1], trim); for (const y of every(S, N, 1.2)) s.rod([x + 1.7, y, 17.12], [x + 8.45, y, 12.75], .025, trim, 4);
  // the metal box to the west of it, with a rounded corner
  const W = -193.4, q = Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (1 + i / 16); return [W + 4 + Math.cos(t) * 4, -199.2 + Math.sin(t) * 4]; }), box = [...q, [x - 1, -203.2], [x - 1, -168.2], [W, -168.2]]; s.prism(box, 12.6, 17.65, panels, { solid: true, top: { c: '#9aa7a1', r: .8 } });
}

// under the canopy: a curved front of glass with three pairs of sliding doors, brick and notice boards beside it
function entrance(s) {
  const r = 9.6, G = arc(r, -36, 45, 9); for (let i = 0; i < 9; i++) { const a = G[i], b = G[i + 1], door = i > 1 && i < 6; front(s, a, b, .8, FLOOR + .12, frame); front(s, b, a, .8, FLOOR + .12, frame); s.windows([...a, FLOOR + .1], [...b, FLOOR + .1], [...b, LOW], [...a, LOW], pane, { lit, share: .55, bay: 9, id: 120 + i }); s.rod([...a, FLOOR], [...a, LOW], .09, frame, 4); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; s.rod([...m, FLOOR], [...m, LOW], door ? .05 : .06, frame, 4); for (const z of [FLOOR + .08, FLOOR + 2.35, FLOOR + 2.55]) s.rod([...a, z], [...b, z], .055, frame, 4); if (door) { for (const z of [.95, 1.05, 1.15]) s.rod([...a, FLOOR + z], [...b, FLOOR + z], .012, cap, 4); front(s, b, a, FLOOR + 2.35, FLOOR + 2.55, dark, -.05); } }
  s.rod([...G[9], FLOOR], [...G[9], LOW], .09, frame, 4); s.solid(G, LOW, false);
  // brick to the left as far as the end of the building, glass to the right and all along the low part to the east
  const L = [[-232.2, -209], [-189, -209]]; front(s, L[0], L[1], 1.2, LOW, brick); front(s, [-190.4, -209], arc(9.6, -36, 45, 9)[0], 1.2, LOW, brick); s.solid(L, LOW, false); front(s, [-197.5, -209], [-193.8, -209], 3.9, 5.3, { c: '#c9cdc6', r: .5 }, .05); front(s, [-192.4, -209], [-190.7, -209], FLOOR, 5.5, frame, .05); windows(s, L[0], L[1], every(5, 30, 6.2).map((m) => [m, 2.6]), 3.5, 5.6, 140);
  const R = [G[9], [-172, -224.6], [-165, -231.4], [-156.6, -232.6], [-156.4, -213.6], [-151.6, -207], [-151.3, -172.6], [-157.4, -166.6], [-157.6, -164], [-167, -164]]; for (let i = 0; i < R.length - 1; i++) { const [a, b] = [R[i], R[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9)); front(s, a, b, 1, FLOOR + .5, concrete); s.windows([...a, FLOOR + .5], [...b, FLOOR + .5], [...b, LOW], [...a, LOW], pane, { lit, share: .4, bay: 3.8, id: 160 + i }); for (let k = 0; k <= n; k++) { const p = [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]; s.rod([...p, FLOOR + .5], [...p, LOW], .05, frame, 4); } s.rod([...a, FLOOR + 2.4], [...b, FLOOR + 2.4], .05, frame, 4); } s.solid(R, LOW, false);
  // the columns, each in a colour of its own near the doors, beige further along
  const column = ([x, y], c, a) => { s.box(x, y, 1.6, .85, .85, FLOOR + .32 - 1.6, cap, a); s.rod([x, y, FLOOR + .3], [x, y, LOW - .42], .27, paint(c), 14); s.rod([x, y, LOW - .44], [x, y, LOW - .3], .36, cap, 14); s.box(x, y, LOW - .3, 1.02, 1.02, .32, cap, a); };
  for (const [a, c] of [[-32, '#dfc04a'], [-16.8, '#cc7850'], [16.8, '#dfc04a'], [31.5, '#45a385']]) column(on(12.75, a), c, (MID + a) * Math.PI / 180); for (const [x, y] of [[-201.5, -211.7], [-209.5, -211.7], [-217.5, -211.7], [-225.5, -211.7], [-177.4, -226.9], [-170.4, -231.8], [-159.6, -234.7], [-154.7, -234.7], [-154.3, -225], [-149.7, -204], [-149.4, -195], [-149.2, -186], [-149.2, -177]]) column([x, y], '#cdb79f', 0);
  for (const a of [-20, 0, 20]) s.lamp(...on(11.4, a), FLOOR, 3, { reach: 9, power: .7, glow: false });
}

// eight steps from the plaza, straight in front of the doors, between low walls with rails
const D = [Math.cos((MID + 90) * Math.PI / 180), Math.sin((MID + 90) * Math.PI / 180)], N = [Math.cos(MID * Math.PI / 180), Math.sin(MID * Math.PI / 180)], pt = (m, n, z) => { const p = [C[0] + D[0] * m + N[0] * n, C[1] + D[1] * m + N[1] * n]; return z === undefined ? p : [...p, z]; };
// a rail along the edge of the floor, with a gap where the narrow flight comes up
function guard(s, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (m, h) => [mix(a[0], b[0], m / L), mix(a[1], b[1], m / L), FLOOR + h], cut = a[0] < -163.9 && b[0] > -161.9 ? [(-163.9 - a[0]) / (b[0] - a[0]) * L, (-161.9 - a[0]) / (b[0] - a[0]) * L] : null;
  for (const [m, n] of cut ? [[0, cut[0]], [cut[1], L]] : [[0, L]]) { for (const h of [.35, .65, .98]) s.rod(q(m, h), q(n, h), h > .9 ? .03 : .018, trim, 5); for (const t of every(m, n, 1.8)) s.rod(q(t, 0), q(t, .98), .025, trim, 5); s.rails.push(...q(m, 0).slice(0, 2), ...q(n, 0).slice(0, 2), FLOOR + .98, FLOOR); }
}
function stairs(s) {
  const w = 5.9, W = 6.7, near = 13.1, foot = 16.2, G = 2.02, inner = [...arc(9.6, 45, -36, 9)], STEPS = inner.length + 4, yard = [...inner, [-190, -209], [-232.2, -209], [-232.2, -212.4], [-194.3, -212.4], pt(-W, near), pt(-w, near), pt(w, near), pt(W, near), [-183, -221], [-180.2, -225.1], [-175.1, -230.1], [-165.3, -235], [-153.6, -235.8], [-156.6, -232.6], [-165, -231.4], [-172, -224.6]];
  s.clear([...yard.slice(0, STEPS + 1), pt(-W, foot), pt(W, foot), ...yard.slice(STEPS + 3)]);
  // the edge of the floor towards the plaza: a low wall down into the ground, except where the steps are
  for (let i = STEPS - 3; i < yard.length - 3; i++) if (i !== STEPS + 1) { const [a, b] = [yard[i], yard[i + 1]]; s.panel([...a, .8], [...b, .8], [...b, FLOOR], [...a, FLOOR], concrete); s.panel([...b, .8], [...a, .8], [...a, FLOOR], [...b, FLOOR], concrete); if (i > STEPS - 3 && i !== STEPS && i !== STEPS + 2) guard(s, a, b); }
  s.ground(yard.map((p) => [...p, FLOOR]), floor); s.steps(pt(-w, foot, G), pt(w, foot, G), pt(-w, near, FLOOR), pt(w, near, FLOOR), step, { rise: .148 });
  // a narrow flight further to the right, from the map
  const u = [-163.85, -161.95], up = (x) => -235 - (x + 165.3) * .8 / 11.7, low = -237.8, g = s.height([-162.9, low]); s.steps([u[0], low, g], [u[1], low, g], [u[0], up(u[0]), FLOOR], [u[1], up(u[1]), FLOOR], step, { rise: .148 }); for (const x of u) { s.panel([x, low, .8], [x, up(x), .8], [x, up(x), FLOOR], [x, low, g], concrete); s.panel([x, up(x), .8], [x, low, .8], [x, low, g], [x, up(x), FLOOR], concrete); s.rod([x, low, g + .92], [x, up(x), FLOOR + .92], .03, trim, 6); for (const [y, z] of [[low, g], [up(x), FLOOR]]) s.rod([x, y, z], [x, y, z + .92], .03, trim, 6); }
  for (const e of [-1, 1]) { const a = pt(e * w, near - .3, 0), b = pt(e * w, foot, 0), c = pt(e * W, foot, 0), d = pt(e * W, near - .3, 0), at = (p, z) => [p[0], p[1], z], top = [at(a, FLOOR + .22), at(b, G + .42), at(c, G + .42), at(d, FLOOR + .22)]; s.slab(e < 0 ? top : [...top].reverse(), 1.6, { top: concrete }); s.solid([a, b, c, d], FLOOR + .3); s.ground([pt(e * w, near, G - .3), pt(e * W, near, G - .3), pt(e * W, foot, G - .3), pt(e * w, foot, G - .3)], concrete); }
  for (const m of [-5.6, -3.1, 3.1, 5.6]) { const z = (n) => n < near ? FLOOR : mix(FLOOR, G, (n - near) / (foot - near)), P = [12.5, 13.1, 14.6, 16.2]; for (const h of [.5, .92]) for (let i = 0; i < 3; i++) s.rod(pt(m, P[i], z(P[i]) + h), pt(m, P[i + 1], z(P[i + 1]) + h), h > .6 ? .035 : .022, trim, 6); for (const n of P) s.rod(pt(m, n, z(n)), pt(m, n, z(n) + .92), .03, trim, 6); s.solid([pt(m, 12.5), pt(m, 16.2)], FLOOR + .9, false); }
}

// the pool with its jet, and the four planters at its corners
let still;
function plaza(s) {
  const x0 = -217.4, x1 = -206, y0 = -230.2, y1 = -221.2, g = 1.95, blue = { c: '#4f9db0', r: .5, finish: FINISH.tiles }; for (const [a, b, c, d] of [[x0, x1, y0, y0 + .45], [x0, x1, y1 - .45, y1], [x0, x0 + .45, y0, y1], [x1 - .45, x1, y0, y1]]) { s.box((a + b) / 2, (c + d) / 2, g - .5, b - a, d - c, 1.0, concrete); s.solid([[a, c], [b, c], [b, d], [a, d]], g + .5); }
  const pool = [[x0 + .4, y0 + .4], [x1 - .4, y0 + .4], [x1 - .4, y1 - .4], [x0 + .4, y1 - .4]], m = new THREE.ShapeGeometry(new THREE.Shape(pool.map(([x, y]) => new THREE.Vector2(x, y)))); s.clear(pool); s.ground(pool.map((p) => [...p, g + .1]), blue); m.rotateX(-Math.PI / 2).translate(0, g + .28, 0); s.extra.push(new THREE.Mesh(m, still ||= waterMaterial('lake')));
  for (const [x, y] of [[-218.6, -221.2], [-207.4, -221], [-218.6, -230.2], [-207.2, -230.4]]) { s.box(x, y, g - .5, 2.6, 2.6, 1.15, concrete); s.box(x, y, g + .65, 2.3, 2.3, .03, { c: '#4a3b2c', r: 1 }); s.solid([[x - 1.3, y - 1.3], [x + 1.3, y - 1.3], [x + 1.3, y + 1.3], [x - 1.3, y + 1.3]], g + .65); s.tree(x, y, 3.5, 2.1, 0, g + .6); }
  jets(s, [[-211.7, -225.7, g + .28, 2.9, .75]], { drops: 420, reach: 160 });
}
