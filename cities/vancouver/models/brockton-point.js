// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Brockton Point in Stanley Park: the lighthouse on its four arches, the lookout with its two curved stairs, the paved apron above, and
// the terrace that follows the shore on both sides on top of its retaining wall. Three levels: 4.07 m by the water, 7.71 m and 9.39 m.
// Levels, walls, posts, stairs and the tower's size: federal laser scan 2018, heights checked against Metro Vancouver's scan of 2022. The older
// scan lies 1 m west and 0.2 m north of the newer one and of the map here, so its places are moved. Paths, benches, fountain: OpenStreetMap, December 2026.
// Looks: written descriptions of nine photos on Wikimedia Commons, 2008 to 2024, above all "Stairs (54219711739).jpg" and "Brockton Point Lighthouse
// (54212684562).jpg", Enoch Leung, 2024, "Vancouver (BC, Canada), Brockton Point Lighthouse -- 2022 -- 2050.jpg", Dietmar Rabich, and "Brockton Point
// Lighthouse and North Vancouver.jpg", Ymblanter, 2019. The photos themselves were not looked at for this model.
// Estimates: how many steps a stair has and how deep they are, the width and crown of the arches, the paved width of the terrace, all sizes below a
// hand's breadth, the colours, benches and fountain in detail, and that the three thin tall things on the lawn are flagpoles.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import data from './brockton-point.json' with { type: 'json' };

const wall = { c: '#9d998d', r: .93, finish: FINISH.stained }, cap = { c: '#b1ada1', r: .9, finish: FINISH.concrete }, floor = { c: '#a3a095', r: .92, finish: FINISH.slabs }, tread = { c: '#aaa69a', r: .92, finish: FINISH.concrete }, tar = { c: '#5b5c5a', r: .95 }, lawn = { c: '#5b7239', r: 1, finish: FINISH.meadow }, stone = { c: '#7d7b72', r: .95, finish: FINISH.rubble };
const white = { c: '#e9e8e2', r: .62, finish: FINISH.concrete }, red = { c: '#b3271f', r: .45 }, black = { c: '#26282a', r: .75, finish: FINISH.concrete }, iron = { c: '#22272a', r: .5, m: .4 }, veil = { c: '#22272a', r: .55, m: .2, finish: FINISH.bars }, pipe = { c: '#9aa0a2', r: .4, m: .6 }, wood = { c: '#6d5238', r: .8 }, dark = { c: '#2b2f31', r: .4 }, pane = { c: '#b9cfd4', r: .08, m: .2 }, glow = { c: '#ffe9c4', r: .3, glow: 1 };
const LOW = 4.07, LAND = 5.83, MID = 7.71, TOP = 9.39, { cos, sin, PI, hypot, min, max, ceil, round } = Math, mix = (a, b, t) => a + (b - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));

export const at = { x: 278, y: 1772, radius: 72 };

// Around the lighthouse everything mirrors about its axis: u runs along the shore to the east, v out to the water, from the middle of the tower
const C = [294.9, 1811.25], A = -PI / 12, P = (u, v, z) => { const p = [C[0] + u * cos(A) - v * sin(A), C[1] + u * sin(A) + v * cos(A)]; return z === undefined ? p : [...p, z]; };
const INNER = [[5.49, -10.31], [5.15, -8.4], [4.59, -6.53], [3.91, -5.36], [2.65, -4.62], [1.25, -4.15]], OUTER = [[7.17, -10.39], [7.08, -8.15], [6.73, -5.97], [5.4, -4.32], [3.85, -3.15], [2.25, -2.2]];      // the curved stair: both flights and the landing between corners 2 and 3
const CREST = { 1: [[9.7, -5.25], [9, -3.8], [8.1, -2.7], [7.27, -1.52], [6.39, -.89], [5, .2], [3.11, .92], [2.3, 1.75]], [-1]: [[-10.14, -5.11], [-9.1, -3.28], [-8.48, -2.39], [-7.79, -1.5], [-6.12, -.14], [-4.93, .49], [-3.16, .98], [-2.3, 1.75]] };      // where the lower floor ends and the slope of stones begins, between what both scans say
const APRON = [[-7.95, -16.9], [-5.3, -16.8], [-2.65, -16.65], [0, -16.55], [2.65, -16.4], [5.3, -16.35], [7.95, -16.5]], WIDE = 2.3;      // the edge of the apron along the cycle path; the lower walk from the wall to its outer edge: 2.35 and 2.25 m in the two scans west of the tower, 2.28 and 2.38 m east of it

// a smooth line through corners, k counts the corners
function curve(c, k) { const i = min(max(Math.floor(k), 0), c.length - 2), t = k - i, g = (j) => c[j] || lerp(c[j < 0 ? 0 : c.length - 1], c[j < 0 ? 1 : c.length - 2], -1), [a, b, d, e] = [g(i - 1), c[i], c[i + 1], g(i + 2)]; return [0, 1].map((n) => .5 * (2 * b[n] + (d[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * d[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * d[n] + e[n]) * t ** 3)); }

// the curved stair on side e: a point d metres outside its outer line, or of another one, k as above
function beside(e, k, d, line = OUTER) { const a = curve(line, max(k - .1, 0)), b = curve(line, min(k + .1, 5)), l = hypot(b[0] - a[0], b[1] - a[1]), p = curve(line, k); return P((p[0] + (b[1] - a[1]) / l * d) * e, p[1] - (b[0] - a[0]) / l * d); }

// a square post with a cap: z is the top of the wall below it
function post(s, [x, y, z], a, top, w = .34) { s.box(x, y, z - .02, w, w, top - z - .06, wall, a); s.box(x, y, top - .08, w + .1, w + .1, .08, cap, a); }
// Posts at every corner of a line and dark upright bars between them. The line lies on top of the wall, `top` is that of the posts above it
function fence(s, line, top = 1.2, { posts = true, w = .34 } = {}) {
  line.forEach((p, i) => { const q = line[i + 1], o = line[i - 1] || p, r = q || p; if (posts === true || posts.includes(i)) post(s, p, Math.atan2(r[1] - o[1], r[0] - o[0]), p[2] + top, w); if (!q) return;
    const up = ([x, y, z], h) => [x, y, z + h], h = top - .22; s.rod(up(p, h), up(q, h), .028, iron, 5).rod(up(p, .1), up(q, .1), .018, iron, 4); s.panel(up(p, .1), up(q, .1), up(q, h), up(p, h), veil, s.lace); s.rails.push(p[0], p[1], q[0], q[1], max(p[2], q[2]) + top, min(p[2], q[2]) - .4); });
}
// two round pipes on slim posts
function pipes(s, line) {
  for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / 2.2)), up = (t, h) => { const p = lerp(a, b, t); return [p[0], p[1], p[2] + h]; }; for (const h of [.52, 1]) s.rod(up(0, h), up(1, h), .03, pipe, 7); for (let k = i ? 1 : 0; k <= n; k++) s.rod(up(k / n, -.05), up(k / n, 1.02), .032, pipe, 6); s.rails.push(a[0], a[1], b[0], b[1], max(a[2], b[2]) + 1.05, min(a[2], b[2]) - .4); }
}
const flight = (s, a0, a1, b0, b1, n) => s.steps(a0, a1, b0, b1, tread, { rise: (b0[2] - a0[2]) / n });      // n steps from the edge a up to the edge b
function handrail(s, line) { const up = ([x, y, z], h) => [x, y, z + h]; for (let i = 0; i < line.length - 1; i++) s.rod(up(line[i], .92), up(line[i + 1], .92), .024, iron, 6); line.forEach((p, i) => { if (i % 3 === 0 || i === line.length - 1) s.rod(p, up(p, .92), .02, iron, 5); }); }

// --- the terrace ---------------------------------------------------------------------------------------------------------
// Height of the bank behind the wall, 2.4 m and more from its face: near the lighthouse, half way and at the far end. Both scans agree on it
const BANK = { 1: [[7.8, 8.16, 8.74, 9.13, 9.35, 9.4], [7.78, 8.01, 8.31, 8.67, 8.86, 8.9], [7.72, 7.8, 8.03, 8.27, 8.43, 8.5]], [-1]: [[7.75, 8.1, 8.51, 8.93, 9.28, 9.4, 9.44], [7.71, 7.77, 8.03, 8.43, 8.81, 9.16, 9.39, 9.55, 9.6], [7.72, 7.95, 8.3, 8.65, 9.05, 9.4, 9.72, 9.8, 9.9]] };
const bank = (e, far, d) => { const read = (l) => { const k = min(max(d - 2.5, 0), l.length - 1.001), i = Math.floor(k); return mix(l[i], l[i + 1], k - i); }, t = far * 2, i = min(Math.floor(t), 1); return d <= 2.4 ? MID : mix(read(BANK[e][i]), read(BANK[e][i + 1]), t - i); };

function terrace(s, e, list, end, mouth) {
  // face: the wall's outer edge with the direction to the water at every post
  const face = [end.at, ...list, mouth].map((p) => [...p]), n = face.length, out = face.map((_, i) => { const a = face[max(i - 1, 0)], b = face[min(i + 1, n - 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * e, -(b[0] - a[0]) / l * e]; }); out[0] = end.out; out[n - 1] = [-sin(A), cos(A)];
  const go = (i, d, z) => { const p = [face[i][0] - out[i][0] * d, face[i][1] - out[i][1] * d]; return z === undefined ? p : [...p, z]; }, far = (i) => 1 - i / (n - 1);
  s.run(face.map(([, , reach], i) => [...[0, 1.5, 2.4].map((d) => go(i, d, MID)), ...[.25, .5, .75].map((t) => { const d = mix(2.4, reach, t); return go(i, d, bank(e, far(i), d)); }), [...go(i, reach), null]]), [floor, lawn, lawn, lawn, lawn, lawn]);
  // the wall down to the lower walk, and the railing on it. The last post before the lighthouse stands where the stair's outer wall begins
  const line = [[...end.corner, MID], ...face.map((_, i) => go(i, .17, MID)), [...beside(e, 0, .2), MID]]; s.coping(line, .1, .34, wall, { sink: 4.8 }); fence(s, line.map(([x, y, z]) => [x, y, z + .1]), 1.2, { posts: line.map((_, i) => i).filter((i) => i !== n) });
  return { face, out, go };
}

// The short stair at the far end of the terrace, between the bank and the wall that ends it
function endStair(s, { at: a, corner, foot, head, n, out }, z) {
  s.ground([[...corner, MID], [a[0], a[1], MID], [...foot[0], MID], [...foot[1], MID]], floor); flight(s, [...foot[0], MID], [...foot[1], MID], [...head[0], z], [...head[1], z], n); s.ground([[...head[0], z], [...head[1], z], [...out[1], null], [...out[0], null]], floor);
  s.coping([[...corner, MID], [...foot[1], MID], [...head[1], z]], .7, .3, wall, { sink: 3 }); handrail(s, Array.from({ length: 4 }, (_, k) => { const [p, q] = [lerp(foot[0], head[0], k / 3), lerp(foot[1], head[1], k / 3)]; return [...lerp(p, q, .06), mix(MID, z, k / 3)]; }));
}
const EAST = { at: [321.6, 1730.4, 5.9], out: [.979, -.203], corner: [321.3, 1728.75], foot: [[318.78, 1730.98], [318.45, 1729.2]], head: [[316.66, 1731.42], [316.3, 1729.6]], n: 4 }, WEST = { at: [231.35, 1754.8, 8.9], out: [-.966, .258], corner: [230.98, 1753], foot: [[234.93, 1753.84], [234.47, 1752.1]], head: [[239.38, 1752.65], [238.92, 1750.91]], n: 14 };

function bench(s, [x, y], a) {                         // wooden slats on dark feet, it looks along a
  const z = s.land.at(x, y), c = cos(a), n = sin(a), q = (u, v, h) => [x + u * c - v * n, y + u * n + v * c, z + h]; for (const u of [.2, .04, -.12]) s.box(...q(u, 0, .42), .13, 1.75, .04, wood, a); for (const [u, h] of [[-.25, .56], [-.29, .72]]) s.box(...q(u, 0, h), .04, 1.75, .12, wood, a);
  for (const v of [-.7, .7]) { s.box(...q(.02, v, .37), .5, .06, .05, iron, a); s.box(...q(.2, v, 0), .05, .06, .4, iron, a); s.box(...q(-.24, v, 0), .06, .06, .82, iron, a); } s.solid([q(-.3, -.9), q(.28, -.9), q(.28, .9), q(-.3, .9)], z + .45);
}

// --- the lookout ---------------------------------------------------------------------------------------------------------
function lookout(s, faces) {
  const m = (c, e, z) => c.map(([u, v]) => P(u * e, v, z)), back = (l) => [...l].reverse(), rim = (e) => [...[0, 1, 2, 3, 4].map((k) => [...beside(e, k, -.16, INNER), MID]), P(1.12 * e, -4.4, MID)];      // the wall that carries the lookout, right behind the stair
  const edge = (e) => [P(OUTER[0][0] * e, OUTER[0][1], MID), P(INNER[0][0] * e, INNER[0][1], MID), ...rim(e), P(.95 * e, -4.3, MID)];
  // the apron above, the stair in its middle, the lookout floor, the bridge to the tower's door
  s.ground([...APRON.map(([u, v]) => [...P(u, v), null]), P(7.95, -12.05, TOP), P(2.57, -12.05, TOP), P(2.57, -14.95, TOP), P(-2.57, -14.95, TOP), P(-2.57, -12.05, TOP), P(-7.95, -12.05, TOP)], floor);
  flight(s, P(-2.57, -12, MID), P(2.57, -12, MID), P(-2.57, -14.95, TOP), P(2.57, -14.95, TOP), 10);
  s.ground([P(-2.57, -12, MID), P(2.57, -12, MID), [...faces[1].go(faces[1].face.length - 1, 2, MID)], [...faces[1].face.at(-1).slice(0, 2), MID], ...edge(1), ...back(edge(-1)), [...faces[-1].face.at(-1).slice(0, 2), MID], [...faces[-1].go(faces[-1].face.length - 1, 2, MID)]], floor);
  s.ground([P(-.95, -4.3, MID), P(.95, -4.3, MID), P(.95, -2.02, MID), P(-.95, -2.02, MID)], floor, { under: .3 });
  for (const e of [-1, 1]) {
    // two flights of eleven steps with a landing
    const I = (k) => { const [u, v] = curve(INNER, k); return P(u * e, v); }, O = (k) => { const [u, v] = curve(OUTER, k); return P(u * e, v); }, step = (k0, k1, z0, z1) => { for (let i = 0; i < 11; i++) { const [a, b] = [i, i + 1].map((j) => mix(k0, k1, j / 11)), [l, h] = [i, i + 1].map((j) => mix(z0, z1, j / 11)); flight(s, [...I(a), l], [...O(a), l], [...I(b), h], [...O(b), h], 1); } };
    step(5, 3, LOW, LAND); step(2, 0, LAND, MID); s.run([0, 1, 2, 3].map((i) => [[...I(2 + i / 3), LAND], [...O(2 + i / 3), LAND]]), [tread]);
    const climb = (k) => (k < 2 ? mix(MID, LAND, k / 2) : k < 3 ? LAND : mix(LAND, LOW, (k - 3) / 2)); handrail(s, Array.from({ length: 13 }, (_, i) => { const k = mix(.15, 4.9, i / 12); return [...lerp(I(k), O(k), .05), climb(k)]; }));
    // its outer wall goes down in level pieces, each with a cap: [from, to, top]
    for (const [k0, k1, top] of [[0, .67, 8.95], [.67, 1.33, 8.35], [1.33, 2, 7.75], [2, 3, 7], [3, 4, 6.5], [4, 5, 5.8]]) { const ks = [0, 1, 2, 3].map((i) => mix(k0, k1, i / 3)), ring = (a, b) => [...ks.map((k) => beside(e, k, a)), ...back(ks).map((k) => beside(e, k, b))]; s.prism(ring(-.02, .37), 3.5, top - .1, wall, { solid: true }); s.prism(ring(-.06, .42), top - .1, top, cap); }
    // the lookout's wall is open where the bridge leaves it
    s.coping(rim(e), .1, .34, wall, { sink: 3.8 }); fence(s, rim(e).map(([x, y, z]) => [x, y, z + .1]), 1.15);
    fence(s, [P(1.12 * e, -4.4, MID + .1), P(1.02 * e, -4.2, MID + .1), P(1.02 * e, -2.1, MID + .1)], 1.15, { posts: [] });
    // the wall below the apron: along the lookout, back beside the stair, and inland where the bank is still low
    const low = m([[2.75, -14.7], [2.75, -12.05], [5.35, -12.05], [7.95, -12.05], [7.95, -13.7], [7.95, -15.4]], e, TOP); s.coping(low, .1, .34, wall, { sink: 1.95 }); fence(s, low.map(([x, y, z]) => [x, y, z + .1]), 1.1);
    handrail(s, Array.from({ length: 4 }, (_, k) => P(2.45 * e, mix(-12.1, -14.8, k / 3), mix(MID + .1, TOP, k / 3))));
  }
  const a = P(-1.2, -4.36), b = P(1.2, -4.36); s.panel([...a, LOW - .3], [...b, LOW - .3], [...b, MID - .02], [...a, MID - .02], wall); s.walls.push(...a, ...b, MID - .35);
  // the bridge is a flat arch
  const arch = (t) => [mix(-4.35, -2.05, t), 6.85 + sin(PI * t) * .52]; for (let i = 0; i < 8; i++) { const [[v0, z0], [v1, z1]] = [arch(i / 8), arch((i + 1) / 8)]; for (const u of [-1.08, 1.08]) s.panel(P(u, v0, z0), P(u, v1, z1), P(u, v1, MID + .1), P(u, v0, MID + .1), wall); s.panel(P(-1.08, v0, z0), P(1.08, v0, z0), P(1.08, v1, z1), P(-1.08, v1, z1), wall); }
  for (const u of [-1.02, 1.02]) s.coping([P(u, -4.3, MID), P(u, -2.1, MID)], .1, .13, wall, { sink: .1, solid: false });
  const [fx, fy] = P(-5.16, -15.1); s.rod([fx, fy, TOP], [fx, fy, TOP + .84], .13, pipe, 10); s.rod([fx, fy, TOP + .84], [fx, fy, TOP + .95], .19, pipe, 14);
}

// --- by the water --------------------------------------------------------------------------------------------------------
// The lower floor under the tower and around it, eight metres of the lower walk on both sides that come level with the walk beyond, and the
// pipe rail along the edge. The slope of stones outside belongs to the shore: cities/vancouver/seawall.json
function lower(s, faces) {
  const root = {}, beyond = {}; for (const e of [-1, 1]) {
    const { face, out } = faces[e], n = face.length, at = (i, d) => [face[i][0] + out[i][0] * d, face[i][1] + out[i][1] * d], rows = [0, 1, 2, 3].map((k) => { const z = (p) => (k === 3 ? null : mix(LOW, s.height(p), k / 3)); return [0, WIDE / 2, WIDE].map((d) => { const p = at(n - 2 - k, d); return [...p, z(p)]; }); });
    s.run(rows, [tar, tar], { step: 2 }); root[e] = rows[0]; beyond[e] = face.map((_, i) => { const p = at(i, WIDE - .18), k = n - 2 - i; return [...p, k < 3 ? mix(LOW, s.height(p), max(k, 0) / 3) : s.height(p)]; }).slice(0, n - 1);
  }
  const crest = (e) => CREST[e].map(([u, v]) => P(u, v, LOW)), mouth = (e) => [...Array.from({ length: 16 }, (_, i) => [...beside(e, i / 3, .2), LOW]), ...[[2.25, -2.2], [1.25, -4.15], [.95, -4.36]].map(([u, v]) => P(u * e, v, LOW))];
  s.ground([...root[-1], ...crest(-1), ...crest(1).reverse(), ...[...root[1]].reverse(), P(8.05, -10.05, LOW), ...mouth(1), ...mouth(-1).reverse(), P(-8.05, -10.05, LOW)], tar);
  // the side of this floor, seen only where the stones outside begin a little lower than it
  const line = [...crest(-1), ...crest(1).reverse()]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i], line[i - 1]], down = ([x, y]) => [x, y, LOW - .6]; s.panel(down(a), down(b), b, a, stone); }
  // Two pipes along the edge, up to the tower on both sides and across the arch that looks out to sea. They follow the slope of stones: photos show them west
  // of the tower (2019) and right east of it (2024). Further along the east side no photo was found, and where exactly they end on either side is an estimate
  const inset = (l) => { const n = l.map((_, i) => { const a = l[max(i - 1, 0)], b = l[min(i + 1, l.length - 1)], k = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / k, (b[0] - a[0]) / k]; }); return l.map((p, i) => [p[0] - n[i][0] * .18, p[1] - n[i][1] * .18, p[2]]); };
  const k = beyond[1].findIndex(([, y]) => y > 1742), [p, q] = [beyond[1][k - 1], beyond[1][k]], east = [lerp(p, q, (1742 - p[1]) / (q[1] - p[1])), ...beyond[1].slice(k)];      // from where the steps to the shore begin
  pipes(s, [...beyond[-1].filter(([, y]) => y > 1768), ...inset(crest(-1)).slice(0, -1), P(-2.13, 1.6, LOW)]); pipes(s, [P(2.13, 1.6, LOW), ...inset(crest(1).reverse()).slice(1), ...east.reverse()]); pipes(s, [P(-1.2, 1.9, LOW), P(1.2, 1.9, LOW)]);
}

// --- the lighthouse ------------------------------------------------------------------------------------------------------
const sq = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => P(u, v)), eight = (r) => Array.from({ length: 8 }, (_, k) => P(cos((k + .5) * PI / 4) * r, sin((k + .5) * PI / 4) * r));
function skin(s, p, z0, q, z1, style) { p.forEach((a, i) => { const j = (i + 1) % p.length; s.panel([...a, z0], [...p[j], z0], [...q[j], z1], [...q[i], z1], style); }); }

function tower(s) {
  const B = 2.125, H = 1.2, SPRING = 5.9, N = 12, turn = (k, a, o) => { const [c, n] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; return [a * c + o * n, a * -n + o * c]; }, on = (k, a, o, z) => P(...turn(k, a, o), z);      // side k: 0 sea, 1 east, 2 land, 3 west; a along it, o outwards
  // the dark foot: a pier at every corner, a round arch on every side, a flat ceiling between them. One walks through both ways
  for (const u of [-1, 1]) for (const v of [-1, 1]) s.prism([[H, H], [B, H], [B, B], [H, B]].map(([a, b]) => P(a * u, b * v)), v > 0 ? 1 : 3.4, 7.45, black, { solid: true });
  const curve = (i) => [-cos(PI * i / N) * H, SPRING + sin(PI * i / N) * H];
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { const [[a0, z0], [a1, z1]] = [curve(i), curve(i + 1)]; for (const o of [H, B]) s.panel(on(k, a0, o, z0), on(k, a1, o, z1), on(k, a1, o, 7.45), on(k, a0, o, 7.45), black); s.panel(on(k, a0, H, z0), on(k, a1, H, z1), on(k, a1, B, z1), on(k, a0, B, z0), black); }
  s.face(sq(H).map((p) => [...p, 7.3]), black, false); s.prism(sq(B + .06), 7.45, MID, white);
  // the shaft gets a little narrower towards the top. On the land side it is open for the door. It begins inside the slab: from far away the slab is left out, and the shaft still stands on its foot
  const h = (z) => 2.05 - .175 * (z - MID) / 4.79, z0 = 9.81, low = 7.45, part = (a, b, style) => skin(s, sq(h(a)), a, sq(h(b)), b, style); part(z0, 10.9, red); part(10.9, 12.5, white); for (const k of [0, 1, 3]) s.panel(on(k, -h(low), h(low), low), on(k, h(low), h(low), low), on(k, h(z0), h(z0), z0), on(k, -h(z0), h(z0), z0), white);
  for (const e of [-1, 1]) { s.panel(on(2, e * h(low), h(low), low), on(2, e * .5, h(low), low), on(2, e * .5, h(z0), z0), on(2, e * h(z0), h(z0), z0), white); s.panel(on(2, e * .5, h(MID), MID), on(2, e * .5, 1.75, MID), on(2, e * .5, 1.75, z0), on(2, e * .5, h(z0), z0), white); }
  s.panel(on(2, -.5, 1.75, z0), on(2, .5, 1.75, z0), on(2, .5, h(z0), z0), on(2, -.5, h(z0), z0), white); s.panel(on(2, -.5, 1.75, MID), on(2, .5, 1.75, MID), on(2, .5, 1.75, z0), on(2, -.5, 1.75, z0), red); s.panel(on(2, -.5, 1.75, MID + .01), on(2, .5, 1.75, MID + .01), on(2, .5, 2.05, MID + .01), on(2, -.5, 2.05, MID + .01), floor); s.rod(on(2, .36, 1.8, MID + 1), on(2, .36, 1.8, MID + 1.14), .02, iron, 5);
  // a narrow window through the red band on both sides along the shore
  for (const k of [1, 3]) { const f = (a, z, o) => on(k, a, h(z) + o, z), box = (w, a, b, o, st) => s.panel(f(-w, a, o), f(w, a, o), f(w, b, o), f(-w, b, o), st); box(.23, 9.91, 11.14, .02, white); box(.16, 10, 11.05, .035, dark); }
  // the gallery on its blocks, with a slotted balustrade
  s.prism(sq(1.95), 12.3, 12.5, white); for (let k = 0; k < 4; k++) { for (let i = 0; i < 6; i++) { const a = -1.75 + i * .7; s.prism([[a - .11, 1.86], [a + .11, 1.86], [a + .11, 2.17], [a - .11, 2.17]].map(([p, o]) => on(k, p, o)), 12.42, 12.68, white); } for (let i = 0; i < 13; i++) { const a = -1.86 + i * .31; s.prism([[a - .08, 2.06], [a + .08, 2.06], [a + .08, 2.18], [a - .08, 2.18]].map(([p, o]) => on(k, p, o)), 13, 13.62, white); }
    for (const [lo, hi, w] of [[12.88, 13, 2.2], [13.62, 13.78, 2.24]]) s.prism([[-w, 2.0], [w, 2.0], [w, w], [-w, w]].map(([p, o]) => on(k, p, o)), lo, hi, white); s.prism([[1.98, 1.98], [2.24, 1.98], [2.24, 2.24], [1.98, 2.24]].map(([p, o]) => on(k, p, o)), 12.9, 13.8, white); }
  s.prism(sq(2.25), 12.66, 12.9, white);
  for (const u of [-1, 1]) for (const v of [-1, 1]) s.rod(P(2.2 * u, 2.2 * v, 12.8), P(2.46 * u, 2.46 * v, 12.74), .045, white, 6);      // a spout at every corner
  // the red lantern behind its mesh
  const p = eight(1.2), t = eight(1.36); s.prism(eight(1.22), 12.9, 13.65, red); s.prism(eight(.42), 13.65, 14.6, glow); skin(s, p, 13.65, p, 15.15, pane); p.forEach((a, i) => { const b = p[(i + 1) % 8]; s.rod([...a, 13.6], [...a, 15.2], .045, red, 5); s.rod([...a, 14.4], [...b, 14.4], .02, red, 4); for (const [x, y] of [[a, b], [b, a]]) s.rod([...x, 13.65], [...y, 15.15], .011, red, 3); });
  s.prism(t, 15.15, 15.3, red); skin(s, t, 15.3, eight(.16), 16.1, red); s.prism(eight(.17), 16.05, 16.35, red); s.lamp(...P(0, 0, 14.1), 6, { reach: 4, power: 0 });
  // solid from the foot up: a roof to land on, and sides that leave the arches open
  s.roofs.push(12.9, 1, 4, ...sq(2.25).flat(), 0); const o = sq(2.1); o.forEach((a, i) => s.rails.push(...a, ...o[(i + 1) % 4], 13.8, 7.3));
}

export function build(s) {
  const mouth = { [-1]: [...P(-8.05, -9.8), 7.1], 1: [...P(8.05, -10.05), 6.45] }, faces = { [-1]: terrace(s, -1, data.west, WEST, mouth[-1]), 1: terrace(s, 1, data.east, EAST, mouth[1]) };
  endStair(s, { ...EAST, out: [[315.75, 1731.55], [315.4, 1729.8]] }, 8.3); endStair(s, { ...WEST, out: [[239.95, 1752.5], [239.5, 1750.75]] }, 10.04);
  lookout(s, faces); lower(s, faces); tower(s);
  for (const b of data.benches) { let best = [1e9]; for (const e of [-1, 1]) { const f = faces[e].face; for (let i = 0; i < f.length - 1; i++) { const [a, c] = [f[i], f[i + 1]], d = [c[0] - a[0], c[1] - a[1]], t = min(max(((b[0] - a[0]) * d[0] + (b[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2), 0), 1), q = [a[0] + d[0] * t - b[0], a[1] + d[1] * t - b[1]], l = hypot(...q); if (l < best[0]) best = [l, Math.atan2(q[1], q[0])]; } } bench(s, b, best[1]); }
  for (const [x, y] of [[290.3, 1775.8], [285, 1777.6], [280, 1778.5]]) { const z = s.terrain.level(x, y); s.rod([x, y, z - .2], [x, y, z + 5], .065, pipe, 8).rod([x, y, z + 5], [x, y, z + 10], .045, pipe, 8).rod([x, y, z + 9.98], [x, y, z + 10.12], .08, pipe, 8); s.solid([[x - .1, y - .1], [x + .1, y - .1], [x + .1, y + .1], [x - .1, y + .1]], z + 10); }
  s.cubes = 1;      // m: larger ones would tear the lawn, the walls and the tower open for whoever looks over from two kilometres away, see aside() in afar.js
  s.ledges(wall, .3).hem();
}
