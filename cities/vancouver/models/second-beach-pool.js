// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The heated outdoor pool at Second Beach in Stanley Park: water from 30 cm to 1.5 m deep, three lanes of 50 m, deck, slides,
// fence on its granite wall, lifeguards' chairs, light masts and the little entrance house.
// Outlines of pool, deck, fence, gate and houses: OpenStreetMap contributors through Overture Maps, December 2026. Heights, lane ropes,
// slides, masts and chairs: federal laser scan, 2016 and 2018. Depths: signs on the deck in photos. Open from May to September with ropes,
// chairs and parasols, full of water in the fall too: photos of 22 October 2013. Slides are own designs of the same kind and size.
// Guesses: how the depth changes in between, the paint of the figures, the gate that never quite closes.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { letters } from '../../../src/world/oldfront.js';
import { outset, poolWater, season } from '../../../src/world/pool.js';

export const at = { x: -2200, y: 1195, radius: 1400 };
export const OPEN = [[5, 16], [9, 7]], D = 3.62, W = 3.5;          // season of 2026; deck and water, as high as the drawn ground around them

const POOL = [[-2270.2, 1183.9], [-2223.1, 1164.5], [-2219.6, 1172.7], [-2211.1, 1169.2], [-2203.8, 1166.9], [-2197.7, 1166.6], [-2193.2, 1167.3], [-2188.8, 1168.7], [-2183.6, 1171.2], [-2184.4, 1172.9], [-2183.7, 1174.9], [-2175.7, 1183.9], [-2173.6, 1189.3], [-2182.7, 1192.5], [-2181.6, 1196.5], [-2181.5, 1199.3], [-2182.4, 1204.4], [-2184.1, 1205], [-2185.6, 1206], [-2186.7, 1207.4], [-2187.7, 1209.5], [-2187.8, 1211.8], [-2190.6, 1213.5], [-2193.2, 1214.9], [-2195.9, 1215.8], [-2199, 1216.1], [-2203, 1216.1], [-2223.8, 1213.5], [-2223.7, 1211.7], [-2224.6, 1210.2], [-2226.1, 1209.3], [-2227.9, 1209.4], [-2229.4, 1210.3], [-2230.2, 1211.9], [-2230.6, 1214.9], [-2248.7, 1212.9], [-2248.9, 1211.6], [-2249.7, 1210.5], [-2250.9, 1209.9], [-2252.4, 1210], [-2253.6, 1210.7], [-2259.8, 1203.5], [-2265.3, 1195]];
const DECK = [[-2167.4, 1177.3], [-2163.2, 1179.1], [-2157.4, 1179.4], [-2158.6, 1185.4], [-2159.7, 1187.3], [-2174.2, 1203.8], [-2171.7, 1209.6], [-2177.9, 1211.9], [-2177.2, 1213.9], [-2186.2, 1219.1], [-2191.3, 1224.5], [-2199.1, 1229.6], [-2204.2, 1226.3], [-2208.8, 1224.1], [-2220.6, 1221.1], [-2241.7, 1217.3], [-2244.9, 1217.2], [-2252.8, 1218.4], [-2256, 1220.7], [-2279.3, 1192.3], [-2283.4, 1190.4], [-2283.2, 1188.3], [-2280.2, 1185.4], [-2255.9, 1172.2], [-2247.6, 1168.6], [-2231.1, 1162.7], [-2221.7, 1160.2], [-2213.2, 1159.1], [-2204.6, 1159.6], [-2198.5, 1160.8], [-2191.8, 1163.1], [-2183.6, 1167], [-2171.9, 1174.5]];
// the fence, from the gate past the planted strip in the north-east, round the south and back to the gate
const FENCE = [[-2175, 1220.1], [-2177.1, 1220.8], [-2182.2, 1229.2], [-2185, 1232], [-2190, 1234.5], [-2192.8, 1235], [-2196, 1233.8], [-2199.1, 1229.6], [-2204.2, 1226.3], [-2208.8, 1224.1], [-2220.6, 1221.1], [-2241.7, 1217.3], [-2244.9, 1217.2], [-2252.8, 1218.4], [-2256, 1220.7], [-2279.3, 1192.3], [-2283.4, 1190.4], [-2283.2, 1188.3], [-2280.2, 1185.4], [-2255.9, 1172.2], [-2247.6, 1168.6], [-2231.1, 1162.7], [-2221.7, 1160.2], [-2213.2, 1159.1], [-2204.6, 1159.6], [-2198.5, 1160.8], [-2191.8, 1163.1], [-2183.6, 1167], [-2171.9, 1174.5], [-2167.4, 1177.3], [-2163.2, 1179.1], [-2157.4, 1179.4], [-2153.8, 1181], [-2152.2, 1182.8], [-2152.5, 1186.9], [-2154, 1190.4], [-2162.8, 1201.9], [-2167.4, 1208.1]];
const HOUSE = [[-2170.3, 1215.1], [-2176, 1217.1], [-2177.9, 1211.9], [-2172.3, 1209.8]], LANE = [[-2270.2, 1183.9], [-2223.1, 1164.5]], WIDE = 2.88;

const stone = { c: '#928c80', r: .93, finish: FINISH.concrete }, pale = { c: '#bdb9ae', r: .8 }, grate = { c: '#c3c5c1', r: .75, finish: FINISH.ribs }, tile = { c: '#8fc3c8', r: .3 }, granite = { c: '#8d8a84', r: .95, finish: FINISH.rough }, dark = { c: '#5d5e5c', r: .95, finish: FINISH.concrete }, galv = { c: '#8f9697', r: .45, m: .6 }, bars = { c: '#8f9697', r: .5, m: .5, finish: FINISH.bars }, inox = { c: '#d3d8d9', r: .22, m: .85 };
const sky = { c: '#7fb7d6', r: .3 }, navy = { c: '#1f4c94', r: .28 }, seal = { c: '#7d858a', r: .45 }, belly = { c: '#aab0b2', r: .45 }, black = { c: '#16181a', r: .5 }, white = { c: '#eef0ec', r: .6 }, red = { c: '#b8322a', r: .55 }, yellow = { c: '#e3b52c', r: .5 }, green = { c: '#3f8f52', r: .5 }, blue = { c: '#2c63ad', r: .5 }, cream = { c: '#dcd3bd', r: .9, finish: FINISH.painted }, roof = { c: '#8a9092', r: .5, m: .35, finish: FINISH.ribs }, hedge = { c: '#2c4420', r: 1 }, glass = { c: '#3a4a52', r: .1, m: .4, glow: .25 }, shut = { c: '#9aa0a1', r: .55, m: .4, finish: FINISH.slats };
const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t)), bow = (t) => t * t * (3 - 2 * t);
export const depth = (x, y) => .3 + .55 * bow(clamp((-2178 - x - (y - 1168) * .12) / 26)) + .65 * bow(clamp((-2206 - x) / 56));

// rows of points as one round surface, light running over it without edges
function smoothed(s, rows, style) {
  const n = rows[0].length, closed = Math.hypot(...rows[0][0].map((v, k) => v - rows[0][n - 1][k])) < 1e-6 && n > 3, idx = [], at = (i, k) => i * n + (closed && k === n - 1 ? 0 : k), g = new THREE.BufferGeometry(); for (let i = 1; i < rows.length; i++) for (let k = 1; k < n; k++) idx.push(at(i - 1, k - 1), at(i - 1, k), at(i, k), at(i - 1, k - 1), at(i, k), at(i, k - 1));
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat().flatMap(([x, y, z]) => [x, z, -y]), 3)); g.setIndex(idx); g.computeVertexNormals(); s.kit.add(g, style);
}
// a tube or a trough along a line of [x, y, z, r]: `from` and `to` are the angles it covers, 0 to the right, a quarter turn straight up
function shell(s, line, style, { n = 10, from = 0, to = Math.PI * 2, flat = 1 } = {}) {
  const ring = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, rx = (b[1] - a[1]) / l, ry = -(b[0] - a[0]) / l; return Array.from({ length: n + 1 }, (_, k) => { const t = mix(from, to, k / n), c = Math.cos(t) * p[3], h = Math.sin(t) * p[3] * flat; return [p[0] + rx * c, p[1] + ry * c, p[2] + h]; }); });
  smoothed(s, to - from > 6 ? ring.map((r) => [...r].reverse()) : ring, style); return ring;
}
const smooth = (p, n) => { const o = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]; o.push(b.map((v, j) => .5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t))); } o.push(p.at(-1)); return o; };
function flume(s, line, style) { const ring = shell(s, line, style, { n: 9, from: -Math.PI, to: 0 }); for (const k of [0, 9]) for (let i = 1; i < ring.length; i++) s.rod(ring[i - 1][k], ring[i][k], .045, style, 5); return ring; }
const dome = (s, x, y, z, r, h, style) => smoothed(s, Array.from({ length: 7 }, (_, k) => Array.from({ length: 19 }, (_, i) => { const a = i / 18 * 2 * Math.PI, b = Math.min(k / 6, .999) * Math.PI / 2; return [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(a) * Math.cos(b) * r, z + Math.sin(b) * h]; })), style);
export function parasol(s, x, y, z, h, r, colours) { s.rod([x, y, z], [x, y, z + h], .025, white, 6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z + h - r * .32], q = [x + Math.cos(b) * r, y + Math.sin(b) * r, z + h - r * .32]; s.raw([p, q, [x, y, z + h]].flatMap(([u, v, w]) => [u, w, -v]), colours[i % colours.length]).panel([p[0], p[1], p[2] - .16], [q[0], q[1], q[2] - .16], q, p, colours[i % colours.length]); } }
// grey bars between two rails, drawn on one plane; `h` above the line [x, y, z]
export function fence(s, line, h, { every = 2.4, solid = true } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / every)), up = (p, d) => [p[0], p[1], p[2] + d]; s.panel(up(a, .12), up(b, .12), up(b, h - .03), up(a, h - .03), bars, s.lace).rod(up(a, h), up(b, h), .035, galv, 6).rod(up(a, .1), up(b, .1), .03, galv, 4);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, p = [0, 1, 2].map((d) => mix(a[d], b[d], t)); s.rod(p, up(p, h), .035, galv, 6); } if (solid) s.walls.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + h);
  }
}
// steps with a bar railing on both sides, from a up to b, w wide; open below like a metal stair
function stair(s, a, b, w, style) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = Math.max(2, Math.round((b[2] - a[2]) / .2)), at = (t, v, z = 0) => [mix(a[0], b[0], t) - uy * v, mix(a[1], b[1], t) + ux * v, mix(a[2], b[2], t) + z], dir = Math.atan2(uy, ux);
  for (let i = 0; i < n; i++) { const p = at((i + .5) / n, 0); s.box(p[0], p[1], a[2] + (b[2] - a[2]) * (i + 1) / n - .04, L / n + .03, w, .04, style, dir); }
  for (const v of [-w / 2, w / 2]) { s.panel(at(0, v, -.18), at(1, v, -.18), at(1, v, .06), at(0, v, .06), style); fence(s, [at(0, v), at(1, v)], .95, { every: 1.2, solid: false }); }
}

function ground(s) {
  const o = [0, .32, .9].map((d) => outset(POOL, d)), row = (i) => o.map((p) => [...p[i % POOL.length], D]), rows = Array.from({ length: POOL.length + 1 }, (_, i) => row(i)); s.run(rows, [pale, grate], { step: 200 });
  // the deck around it, joined to the ring by a cut without width
  const ring = o[2].map((p) => [...p, D]), out = DECK.map((p) => [...p, D]), k = 0, near = out.reduce((m, p, i) => Math.hypot(p[0] - ring[k][0], p[1] - ring[k][1]) < Math.hypot(out[m][0] - ring[k][0], out[m][1] - ring[k][1]) ? i : m, 0), turn = [...out.slice(near), ...out.slice(0, near + 1)], hole = [ring[k], ...ring.slice(0, k).reverse(), ...ring.slice(k).reverse()];
  s.ground([...turn, ...hole], stone);
  s.ground([...POOL.map(([x, y]) => [x, y, W - depth(x, y)])], null);
  for (let i = 0; i < POOL.length; i++) { const a = POOL[i], b = POOL[(i + 1) % POOL.length]; s.panel([...a, W - 1.5], [...b, W - 1.5], [...b, D], [...a, D], tile); }
  s.ledges(granite);
  // the wall below the fence: rough granite beside the walkers' path, dark concrete towards the lawn and the trees
  const G = (p) => [p[0], p[1], D]; for (const [from, to, st] of [[7, 16, dark], [16, 32, granite]]) s.coping(FENCE.slice(from, to + 1).map(G), .1, .34, st, { sink: 1.3 });
  for (const e of [FENCE.slice(0, 8), FENCE.slice(32)]) s.coping(e.map(([x, y]) => [x, y, null]), .1, .3, dark, { sink: .5 });
}
function around(s) {
  const z = (p) => p[2] ?? s.height(p) + .1; fence(s, FENCE.slice(7, 33).map(([x, y]) => [x, y, D + .1]), 1.9); fence(s, FENCE.slice(0, 8).map((p, i) => [...p, i === 7 ? D + .1 : z(p)]), 1.9); fence(s, FENCE.slice(32).map((p, i) => [...p, i ? z(p) : D + .1]), 1.9);
  // the gate beside the house: one leaf always stands ajar here, so that one can look around in winter too
  const a = FENCE.at(-1), b = [-2171.6, 1211.2], g = s.height(b); for (const p of [a, b]) s.rod([...p, g - .2], [...p, g + 2.3], .06, galv, 8); fence(s, [[...a, g + .05], [a[0] - 2.1, a[1] - .75, g + .05]], 1.9);
  // full-height turnstile on the other side of the house: two hoops of bars round a post
  const q = [-2175.4, 1218.7], h = s.height(q); s.rod([...q, h], [...q, h + 2.25], .05, galv, 8); for (let k = 0; k < 3; k++) { const c = Math.cos(k * 2.094 + .4) * .62, t = Math.sin(k * 2.094 + .4) * .62; for (let i = 0; i < 9; i++) s.rod([...q, h + .25 + i * .21], [q[0] + c, q[1] + t, h + .25 + i * .21], .018, galv, 4, true); } s.rod([...q, h + 2.25], [...q, h + 2.33], .8, galv, 14); s.walls.push(q[0] - .8, q[1], q[0] + .8, q[1], h + 2.3);
  s.coping([[-2172.6, 1203.4], [-2160.6, 1189.6]].map((p) => [...p, D]), .45, .3, stone);
  for (const [x0, y0, x1, y1] of [[-2171.2, 1203.4, -2166.4, 1197.8], [-2165.4, 1196.6, -2160.4, 1190.8], [-2158.4, 1188.6, -2155.2, 1184.4]]) { const l = Math.hypot(x1 - x0, y1 - y0), g = s.height([(x0 + x1) / 2, (y0 + y1) / 2]); s.box((x0 + x1) / 2, (y0 + y1) / 2, g - .1, l, 1, .95, hedge, Math.atan2(y1 - y0, x1 - x0)); }
  // two masts, eleven metres high: one lamp cold white, one like a street lamp
  for (const [x, y, top, a] of [[-2257.7, 1217.9, 13.8, -1], [-2182.2, 1212, 14.6, -2.4]]) { const g = x < -2200 ? D : s.height([x, y]); s.rod([x, y, g - .1], [x, y, top], .11, galv, 8); s.rod([x + Math.sin(a) * 1.1, y - Math.cos(a) * 1.1, top - .1], [x - Math.sin(a) * 1.1, y + Math.cos(a) * 1.1, top - .1], .05, galv, 6); for (const d of [-1, -.35, .35, 1]) { const u = x - Math.sin(a) * d + Math.cos(a) * .25, v = y + Math.cos(a) * d + Math.sin(a) * .25; s.box(u, v, top - .32, .28, .42, .36, galv, a).box(u + Math.cos(a) * .15, v + Math.sin(a) * .15, top - .3, .02, .36, .3, { c: d < 0 ? '#ffd9a0' : '#eaf2ff', r: .3, glow: 1 }, a); } s.lamp(x + Math.cos(a) * 6, y + Math.sin(a) * 6, top, top - D, { reach: 34, power: 1.7 }); s.solid([[x - .12, y - .12], [x + .12, y - .12], [x + .12, y + .12], [x - .12, y + .12]], top); }
}
function house(s) {
  const g = s.height([-2174, 1213.4]) - .1, e = g + 2.62, H = HOUSE, m = [0, 1].map((k) => H.reduce((n, p) => n + p[k], 0) / 4), eave = outset(H, .95).map((p) => [...p, e]), A = [mix(m[0], mix(H[0][0], H[3][0], .5), .12), mix(m[1], mix(H[0][1], H[3][1], .5), .12), g + 3.75], B = [mix(m[0], mix(H[1][0], H[2][0], .5), .12), mix(m[1], mix(H[1][1], H[2][1], .5), .12), g + 3.75];
  s.prism(H, g - .3, e + .1, cream, { solid: true }); for (const f of [[eave[0], eave[1], B, A], [eave[2], eave[3], A, B]]) s.panel(...f, roof); for (const [a, b, c] of [[eave[1], eave[2], B], [eave[3], eave[0], A]]) s.raw([a, b, c].flatMap(([x, y, z]) => [x, z, -y]), roof);
  s.face(eave, { c: '#c9c4b4', r: .9 }, false); for (let i = 0; i < 4; i++) { const a = eave[i], b = eave[(i + 1) % 4]; s.panel([a[0], a[1], e - .16], [b[0], b[1], e - .16], [b[0], b[1], e + .03], [a[0], a[1], e + .03], { c: '#6d7476', r: .6 }); }
  // the ticket window faces the plaza, doors face the deck; its shutter is down outside the season
  const u = [(H[0][0] - H[3][0]) / 5.66, (H[0][1] - H[3][1]) / 5.66], n = [u[1], -u[0]], f = (t, z, d) => [H[3][0] + u[0] * t + n[0] * d, H[3][1] + u[1] * t + n[1] * d, z], p = (t0, t1, z0, z1, d, st, q = s) => q.panel(f(t0, z0, d), f(t1, z0, d), f(t1, z1, d), f(t0, z1, d), st);
  p(1.2, 3.6, g + .95, g + 2.15, .03, glass); p(1.1, 3.7, g + 2.15, g + 2.23, .06, white); s.slab([f(1.1, g + .95, 0), f(3.7, g + .95, 0), f(3.7, g + .95, .35), f(1.1, g + .95, .35)], .06, { top: inox }); p(4.2, 5.2, g, g + 2.1, .03, blue);
  season(s, ...OPEN, (q) => { p(1.2, 1.24, g + .95, g + 2.15, .07, white, q); }, (q) => p(1.2, 3.6, g + .95, g + 2.15, .07, shut, q)); s.lamp(...f(2.4, e - .1, .7).slice(0, 2), e - .1, 2.5, { reach: 7, power: .8 });
}

// the big light blue slide that winds round a steel post, on the round piece of deck that reaches into the water
function winding(s) {
  const P = [-2230.9, 1212.4], z1 = D + 1.75, r = 1.75, on = (a, z) => [P[0] + Math.cos(a) * r, P[1] + Math.sin(a) * r, z, .47], line = [[-2228.4, 1213.9, z1 + .42, .47], [-2229.2, 1214.2, z1 + .38, .47]]; for (let i = 0; i <= 26; i++) { const t = i / 26; line.push(on(1.45 + t * 5.6, mix(z1 + .32, W + .62, t))); }
  const e = line.at(-1), d = [-Math.sin(7.05), Math.cos(7.05)]; line.push([e[0] + d[0] * .9, e[1] + d[1] * .9, W + .5, .47], [e[0] + d[0] * 1.8, e[1] + d[1] * 1.8, W + .47, .47]); flume(s, line, sky);
  s.rod([...P, W - 1.2], [...P, z1 + 1.2], .13, galv, 12); for (const i of [6, 11, 16, 21, 25]) { const q = line[i + 2]; s.rod([...P, q[2] - .75], [q[0], q[1], q[2] - .47], .05, galv, 6); }
  const c = [-2227.2, 1213.3]; s.box(...c, z1 - .1, 2.1, 1.9, .1, galv); for (const [x, y] of [[-.95, -.85], [.95, -.85], [.95, .85], [-.95, .85]]) s.rod([c[0] + x, c[1] + y, D], [c[0] + x, c[1] + y, z1 + 1.1], .05, galv, 8); fence(s, [[c[0] - 1, c[1] - .9, z1], [c[0] + 1, c[1] - .9, z1], [c[0] + 1, c[1] + .9, z1], [c[0] + .1, c[1] + .9, z1]], 1.1, { every: 9, solid: false }); s.solid([[c[0] - 1, c[1] - .9], [c[0] + 1, c[1] - .9], [c[0] + 1, c[1] + .9], [c[0] - 1, c[1] + .9]], z1);
  stair(s, [c[0] - .5, c[1] + 3.6, D], [c[0] - .5, c[1] + .95, z1], .8, galv);
}
// dark blue slide with a hump over a heap of coloured domes, on the corner of deck beside the lanes
function humped(s) {
  const top = D + 1.95, line = smooth([[-2219.7, 1165.8, top + .3, .52], [-2218.9, 1167.2, top + .22, .52], [-2217.9, 1169, top - .45, .52], [-2217.2, 1170.4, top - .72, .52], [-2216.3, 1172, W + .62, .52], [-2215.4, 1173.7, W + .5, .52]], 5); flume(s, line, navy);
  dome(s, -2219.3, 1168.7, D, 1.15, 1.35, red); dome(s, -2217.2, 1167.6, D, 1.05, 1.5, yellow); dome(s, -2216.1, 1169.6, D, .85, .95, green); dome(s, -2220.4, 1167, D, .85, .95, blue); dome(s, -2218.4, 1166, D, .9, 1.7, green); dome(s, -2215.6, 1168.1, D, .55, .6, red);
  for (const [x, y] of [[-2215.25, 1167.85], [-2215.35, 1168.35]]) dome(s, x + .12, y, D + .32, .1, .1, white); s.box(-2220.2, 1164.9, top - .12, 1.1, 1, .1, galv, 1.03); for (const [x, y] of [[-2220.7, 1165.2], [-2219.7, 1164.6]]) s.rod([x, y, D], [x, y, top + 1], .045, galv, 8);
  stair(s, [-2221.6, 1162.5, D], [-2220.4, 1164.5, top - .02], .8, galv); s.solid([[-2220.5, 1165.5], [-2216.5, 1167], [-2216, 1170], [-2219.5, 1170]], D + 1.2);
}
// a grey seal that lies in the shallow end, with a small slide down its side, and the ramp for wheelchairs beside it
function animal(s) {
  const z = W, body = smooth([[-2178.9, 1187.2, z - .1, .08], [-2179.6, 1187.6, z + .05, .42], [-2180.8, 1188.2, z + .15, .85], [-2182.2, 1188.7, z + .22, 1.02], [-2183.4, 1189, z + .5, .85], [-2184.2, 1189.15, z + 1.05, .58], [-2184.8, 1189.25, z + 1.32, .5], [-2185.35, 1189.3, z + 1.3, .3], [-2185.6, 1189.32, z + 1.26, .05]], 4); shell(s, body, seal, { n: 18 });
  for (const k of [-1, 1]) { dome(s, -2185.12, 1189.28 + k * .3, z + 1.4, .07, .08, black); s.raw([[-2183.2, 1189 + k * .7, z + .35], [-2183.6, 1189.1 + k * 1.75, z - .1], [-2182.6, 1188.9 + k * 1.5, z - .1]].flatMap(([x, y, h]) => [x, h, -y]), seal); s.raw([[-2179.1, 1187.3, z], [-2178.3, 1187.1 + k * .55, z - .02], [-2178.7, 1187.2 + k * .1, z + .12]].flatMap(([x, y, h]) => [x, h, -y]), seal); }
  dome(s, -2185.6, 1189.32, z + 1.22, .08, .08, black); flume(s, smooth([[-2182, 1188.5, z + 1.42, .34], [-2182.3, 1187.6, z + 1.2, .34], [-2182.8, 1186.4, z + .6, .34], [-2183.3, 1185.2, z + .36, .34]], 4), belly); for (const v of [-.3, .3]) s.rod([-2181.7 + v, 1190.4, z - .5], [-2181.9 + v, 1189.3, z + 1.9], .025, inox, 6); for (let i = 0; i < 5; i++) s.rod([-2182.04 - i * .03, 1190.25 - i * .19, z - .1 + i * .3], [-2181.44 - i * .03, 1190.25 - i * .19, z - .1 + i * .3], .02, inox, 5);
  for (const d of [0, 1.15]) for (const h of [.55, .9]) { const a = [-2174.6 + d * .3, 1189.1 - d], b = [-2180.4 + d * .3, 1186.9 - d * 1.05]; s.rod([...a, D + h], [...b, D + h - .45], .022, inox, 6); if (h > .6) for (const t of [0, .33, .66, 1]) { const x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), q = D + h - .45 * t; s.rod([x, y, W - depth(x, y)], [x, y, q], .022, inox, 6); } }
}

const chair = (s, x, y, a) => { const c = Math.cos(a), t = Math.sin(a), P = (u, v, z) => [x + u * c - v * t, y + u * t + v * c, D + z]; for (const u of [-.5, .45]) for (const v of [-.42, .42]) s.rod(P(u, v, 0), P(u * .6, v * .8, 1.75), .028, inox, 6); for (const z of [.35, .75, 1.15]) s.rod(P(.45 - z * .1, -.4, z), P(.45 - z * .1, .4, z), .022, inox, 5); s.box(...P(-.02, 0, 1.45), .55, .68, .06, white, a).box(...P(-.3, 0, 1.5), .06, .68, .62, white, a); s.rod(P(.2, -.4, 1.72), P(-.3, -.4, 1.72), .025, inox, 5).rod(P(.2, .4, 1.72), P(-.3, .4, 1.72), .025, inox, 5); };
const GUARDS = [[-2265.6, 1197.8, -.5], [-2218.9, 1171.3, .9], [-2240, 1215.4, -1.6], [-2186.6, 1167.5, 1.9]];
function summer(s) {
  const L = Math.hypot(LANE[1][0] - LANE[0][0], LANE[1][1] - LANE[0][1]), u = [(LANE[1][0] - LANE[0][0]) / L, (LANE[1][1] - LANE[0][1]) / L], P = (a, b) => [LANE[0][0] + u[0] * a - u[1] * b, LANE[0][1] + u[1] * a + u[0] * b, W + .015];
  for (let k = 1; k <= 3; k++) { const a0 = .4 + k * .5, n = 30; for (let i = 0; i < n; i++) { const p = P(mix(a0, L - .5, (i + .06) / n), k * WIDE), q = P(mix(a0, L - .5, (i + .94) / n), k * WIDE); s.rod(p, q, .055, [blue, white, blue, yellow][i % 4], 5, true); } s.rod(P(a0 - .5, k * WIDE), P(L - .3, k * WIDE), .012, white, 3, true); }
  for (const [x, y, a] of GUARDS) { chair(s, x, y, a); parasol(s, x - Math.cos(a) * .55, y - Math.sin(a) * .55, D, 2.75, 1.1, [blue, white]); } parasol(s, -2226.6, 1213.9, D + 1.75, 2.3, .95, [blue, white]);
  for (const [x, y] of [[-2262, 1201.4], [-2212, 1167.2], [-2200, 1218.2]]) { s.rod([x, y, D], [x, y, D + 1.1], .03, white, 5); const pos = []; for (let i = 0; i < 16; i++) for (let k = 0; k < 6; k++) { const f = (i, k) => { const a = i / 16 * 2 * Math.PI, b = k / 6 * 2 * Math.PI, r = .31 + Math.cos(b) * .06; return [x + .07 + Math.sin(b) * .05, D + 1 + Math.sin(a) * r, -y - Math.cos(a) * r]; }, [a, b, c, d] = [f(i, k), f(i + 1, k), f(i + 1, k + 1), f(i, k + 1)]; pos.push(...a, ...b, ...c, ...a, ...c, ...d); } s.raw(pos, red); }      // life rings
}
// seen from a few steps away: numbers for the depth, signs against diving, ladders, a white line round the deck
function small(s) {
  const mark = outset(POOL, 1.35); s.overlay([...mark, mark[0]], .08, white, .014);
  const N = POOL.length, spot = (i, t, d) => { const a = POOL[i], b = POOL[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { x: mix(a[0], b[0], t) + u[1] * d, y: mix(a[1], b[1], t) - u[0] * d, u }; };
  for (let i = 0; i < N; i++) { const a = POOL[i], b = POOL[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2.4) continue; const n = Math.max(1, Math.round(l / 9)); for (let k = 0; k < n; k++) {
    const t = (k + .5) / n, { x, y, u } = spot(i, t, 1.75), out = [u[1], -u[0]], f = (q, h, d) => [x + u[0] * (q - .45) - out[0] * (h - .15), y + u[1] * (q - .45) - out[1] * (h - .15), D + .012 + d]; letters({ quad: (p, q, r, t, st) => s.panel(p, q, r, t, st) }, (q, h, d) => f(q, h, 0), depth(x - out[0] * 2, y - out[1] * 2).toFixed(1).replace('.', ' ') + ' M', 0, 0, .26, 0, black, 1.1); s.panel(f(.17, 0, 0), f(.21, 0, 0), f(.21, .04, 0), f(.17, .04, 0), black);
    const c = [x + u[0] * 1.3, y + u[1] * 1.3], ring = (r, st, z, n = 8) => s.raw(Array.from({ length: n }, (_, j) => [[...c, z], ...[j, j + 1].map((w) => [c[0] + Math.cos((w + .5) / n * 2 * Math.PI) * r, c[1] + Math.sin((w + .5) / n * 2 * Math.PI) * r, z])]).flat().flatMap(([p, q, z]) => [p, z, -q]), st); if (k % 2) ring(.16, yellow, D + .013, 14); else { ring(.24, red, D + .012); ring(.17, white, D + .018); s.panel([c[0] - .15, c[1] - .02, D + .023], [c[0] + .15, c[1] - .02, D + .023], [c[0] + .15, c[1] + .02, D + .023], [c[0] - .15, c[1] + .02, D + .023], red); }
  } }
  for (const [i, t] of [[0, .12], [0, .5], [0, .9], [N - 1, .4], [27, .6]]) { const { u } = spot(i, t, 0), o = [u[1], -u[0]], q = spot(i, t, 0); for (const v of [-.27, .27]) { const x = q.x + u[0] * v, y = q.y + u[1] * v, line = [[.62, 0], [.6, .62], [.42, .82], [.1, .82], [-.1, .6], [-.1, -1.2]].map(([d, h]) => [x + o[0] * d, y + o[1] * d, D + h]); for (let k = 1; k < 6; k++) s.rod(line[k - 1], line[k], .02, inox, 6); } for (const h of [-.3, -.6, -.9]) s.rod([q.x - u[0] * .27 - o[0] * .1, q.y - u[1] * .27 - o[1] * .1, D + h], [q.x + u[0] * .27 - o[0] * .1, q.y + u[1] * .27 - o[1] * .1, D + h], .02, inox, 5); }
  // black and white where the edge turns a corner
  for (const i of [0, 1, 2, 12, 27, 34]) for (const e of [i, (i + N - 1) % N]) { const a = POOL[i], b = e === i ? POOL[(i + 1) % N] : POOL[e], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], sgn = e === i ? 1 : -1, o = [u[1] * sgn, -u[0] * sgn]; for (let k = 0; k < 5; k++) { const p = (d, w) => [a[0] + u[0] * d + o[0] * w, a[1] + u[1] * d + o[1] * w, D + .013]; s.panel(p(.1 + k * .16, .03), p(.18 + k * .16, .03), p(.18 + k * .16, .3), p(.1 + k * .16, .3), black); } }
}

export function build(site) {
  const s = site; ground(s); s.extra.push(poolWater(POOL, W, depth, { from: LANE[0], to: LANE[1], width: WIDE, n: 3 })); around(s); house(s); winding(s); humped(s); animal(s);
  season(s, ...OPEN, summer); visited(s, [-2222, 1190], 130, [small]);
}
