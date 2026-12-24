// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The square in front of the Queen Elizabeth Theatre: concrete slabs between dark bands, a round fountain, steps, a glass-roofed
// walk along Hamilton Street, a low restaurant with a bridge to the theatre. Its name since 2018 is šxʷƛ̓exən Xwtl'a7shn.
// Measured in the 2016 federal laser scan: levels (25.8 to 25.9 m), steps, plant beds, fountain (rim 4.25 m from its middle, top 30.4 m),
// the seven lamps, the walk (29.15 m) and the restaurant (30 m). Photos on Wikimedia Commons, looked at 2026-12-24:
// "8921 q e theater vancouver fountain.JPG", SamGusway, 2012 (fountain), and "Queen Elizabeth Theatre 2024.JPG", Canmenwalker (dark bands, walk,
// restaurant). The artist of the fountain wasn't found, so hoops and pod are our own simple version. Guessed: the low apron round the fountain, distance of the bands, frames of
// the walk, the brick end, the restaurant towards Cambie Street, plants. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { room } from '../../../src/world/lobby.js';
import { rnd, walls } from '../../../src/world/front.js';
import { shrubBody } from '../../../src/world/vines.js';
import { FL, pt, wall, box, trim, blue, deep, soffit, bulb, steel, dark, clear } from './queen-elizabeth-theatre.js';

const slabs = { c: '#908d86', r: .9, finish: FINISH.concrete }, band = { c: '#434448', r: .9, finish: FINISH.pavers, run: .7915 }, joint = { c: '#5d5b56', r: 1 }, stair = { c: '#918e86', r: .9 }, curb = { c: '#a19d92', r: .9, finish: FINISH.formwork }, soil = { c: '#4a3b2c', r: 1 }, brick = { c: '#c2a878', r: .85, finish: FINISH.brick }, frame = { c: '#7d8285', r: .45, m: .5 }, bronze = { c: '#7c776a', r: .38, m: .7 }, stone = { c: '#777064', r: .85, finish: FINISH.formwork }, water = { c: '#33504f', r: .08 }, falling = { c: '#ffffff', r: .5, glow: .1 }, roofing = { c: '#b3b0a8', r: .95 }, board = { c: '#e4e0d4', r: .6, finish: FINISH.panels }, glassroof = { c: '#b9cdd0' };
const G = 49.6, E = 98.35, H = 61.4, pave = (u) => 25.8 + (u - G) * .0018;

export function square(s, F) {
  levels(s); fountain(s); walk(s, F); restaurant(s, F);
  // seven tall lamps with a cone that opens upwards
  for (const [u, v] of [[57.3, 44], [67.6, 44], [57.3, 29.3], [57.2, 14.7], [67.4, 14.9], [78, 14.7], [88.3, 14.6]]) { const [x, y] = pt(u, v), z = pave(u); s.kit.cyl(.17, .17, .12, 12, frame, x, z + .06, -y).cyl(.075, .06, 4.2, 10, frame, x, z + 2.1, -y).cyl(.09, .42, .62, 14, steel, x, z + 4.5, -y).cyl(.4, .4, .05, 14, bulb, x, z + 4.82, -y); s.lamp(x, y, z, 4.9, { reach: 12 }); s.solid(box(u - .12, v - .12, u + .12, v + .12), z + 4.9); }
}

function levels(s) {
  const p = (u, v, z = pave(u)) => pt(u, v, z), bands = []; for (let v = 14.5; v < 60; v += 7.5) bands.push({ line: [pt(G, v), pt(E, v)], width: v === 37 ? 1.1 : .55, style: band, on: slabs }); for (let u = 53.5; u < 97; u += 7.5) bands.push({ line: [pt(u, 0), pt(u, H)], width: .55, style: band, on: slabs });
  for (let v = 10.75; v < 62; v += 7.5) bands.push({ line: [pt(G, v), pt(E, v)], width: .035, style: joint, on: slabs }); for (let u = 57.25; u < 97; u += 7.5) bands.push({ line: [pt(u, 0), pt(u, H)], width: .035, style: joint, on: slabs });
  // the square, with a hole for the way down to Cambie Street beside the theatre
  const street = [[E, H], [90, H], [78, H], [66, H], [G, H]].map(([u, v]) => pt(u, v, null));
  s.inlay(bands, () => { s.ground([p(G, .2), p(55.9, .2), p(55.9, 8), p(94.2, 8), p(E, 8), p(E, H - 1.5), p(G, H - 1.5)], slabs); s.ground([p(G, H - 1.5), p(E, H - 1.5), ...street], slabs); });
  // steps up from Georgia Street, a plant bed beside them, and steps at the corner of Cambie Street
  s.steps(pt(46.5, H, null), pt(46.5, 37.6, null), p(G, H), p(G, 37.6), stair, { rise: .16 }); s.steps(pt(47, -5.4, null), pt(55.9, -5.4, null), p(47, .2), p(55.9, .2), stair, { rise: .165 }); s.ground([p(47, .2), p(55.9, .2), p(G, .2)].slice(0, 2).concat([p(G, .2)]), slabs);
  // steps down beside the theatre, under the bridge
  const [lo, hi] = [23.3, pave(96)]; s.steps(pt(95.4, 3.2, lo), pt(E, 3.2, lo), pt(95.4, 8, hi), pt(E, 8, hi), stair, { rise: .165 }); s.ground([pt(95.4, -3, null), pt(E, -3, null), pt(E, 3.2, lo), pt(95.4, 3.2, lo)], slabs); s.ground([pt(94, 8, hi), pt(94, -3, 24.4), pt(95.4, -3, 24.4), pt(95.4, 8, hi)], soil);
  s.ledges(curb); for (const u of [95.5, E - .1]) s.railing([pt(u, 8, hi), pt(u, 3.2, lo), pt(u, -.4, lo - .15)], .95, dark, 1.6);
  const bed = box(45.6, 1, G, 37.4), z = 26.28; for (const f of walls(bed)) { const w = (u, h, d) => f(u, h, d); s.panel(w(0, 22.6, 0), w(f.l, 22.6, 0), w(f.l, z, 0), w(0, z, 0), curb); } s.slab(bed.map((q) => [...q, z]), .1, { top: curb }); s.face(box(46, 1.4, G - .4, 37).map((q) => [...q, z + .03]), soil); s.solid(bed, z);
  const body = shrubBody(.6); for (let i = 0; i < 34; i++) for (const o of [46.8, 48.3]) { const [x, y] = pt(o + (rnd(i, o) - .5) * .5, 2 + i * 1.03 + rnd(i, 3) * .3), r = .5 + rnd(i, o, 2) * .22; s.kit.add(body.clone(), { c: '#3d5230', r: 1 }, x, z, -y); s.shrub(x, y, z, r, .55 + rnd(i, 9) * .3); }
  for (const q of [[48, 20], [48, 9], [47.4, 30]]) { const [x, y] = pt(...q); s.lamp(x, y, z, .6, { reach: 5, power: .3, glow: false }); }
}

function fountain(s) {
  const [x, y] = pt(83, 44), z = pave(83), ring = (r, h, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, h]; }), T = z + .44, foot = ring(3.5, z - .05), outer = ring(4.25, T), inner = ring(3.55, T);
  for (let i = 0; i < 40; i++) { const j = (i + 1) % 40, a = outer[i], b = outer[j], c = inner[j], d = inner[i], low = (q, h) => [q[0], q[1], h], e = low(a, T - .12), f = low(b, T - .12); s.panel(foot[i], foot[j], f, e, stone).panel(e, f, b, a, stone).panel(a, b, c, d, stone).panel(low(c, z), low(d, z), d, c, stone); } s.face(ring(3.56, z + .26), water);
  // a low stone apron round it, 5 cm high: the map has a pond of its own here, a little wider than the basin
  const [hem, top, under] = [ring(5.65, z - .02), ring(5.5, z + .05), ring(3.4, z + .05)]; for (let i = 0; i < 40; i++) { const j = (i + 1) % 40; s.panel(hem[i], hem[j], top[j], top[i], stone).panel(top[i], top[j], under[j], under[i], stone); }
  s.solid(ring(4.25, 0).map((q) => q.slice(0, 2)), T);
  // the cage of hoops round a stem, with leaves that open round a ball
  const m = 28.55, R = 1.72, K = 1.86, P3 = (a, r, h) => [x + Math.cos(a) * r, h, -(y + Math.sin(a) * r)]; s.kit.cyl(.17, .13, 2.2, 14, bronze, x, z + 1.1, -y).cyl(.075, .075, 2.9, 10, bronze, x, 30.15, -y).ball(.36, bronze, x, m + .05, -y, 14); for (const h of [m - K, m + K]) s.kit.cyl(.16, .16, .09, 14, bronze, x, h, -y);
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; s.kit.tube(Array.from({ length: 9 }, (_, k) => { const t = -Math.PI / 2 + k / 8 * Math.PI; return P3(a, Math.cos(t) * R * (1 + .16 * Math.sin(t)) + .06, m + Math.sin(t) * K); }), .032, bronze, 16, 5); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, leaf = (t) => { const c = Math.sin(t * Math.PI), h = m - .85 + t * 1.75, r = .28 + c * .5, w = c * .62; return [-1, -.5, 0, .5, 1].map((e) => P3(a + e * w, r - e * e * .06, h)); }; for (let k = 0; k < 10; k++) { const p = leaf(k / 10), q = leaf((k + 1) / 10); for (let e = 0; e < 4; e++) { s.raw([...p[e], ...p[e + 1], ...q[e + 1], ...p[e], ...q[e + 1], ...q[e]], bronze); const d = (o) => { const l = 1 - .05 / Math.max(.2, Math.hypot(o[0] - x, o[2] + y)); return [x + (o[0] - x) * l, o[1], -y + (o[2] + y) * l]; }; s.raw([...d(p[e]), ...d(q[e + 1]), ...d(p[e + 1]), ...d(p[e]), ...d(q[e]), ...d(q[e + 1])], bronze); } } }
  // two thick gushes that pour out of the pod on either side, each of seven strands
  for (let i = 0; i < 14; i++) { const a = (i < 7 ? .5 : .5 + Math.PI) + (i % 7 - 3) * .14, far = 1.75 - Math.abs(i % 7 - 3) * .12, at = (t, e) => P3(a + e * (.05 + .06 * t), .42 + t * far, m - .1 + .35 * t - 2.35 * t * t); for (let k = 0; k < 6; k++) { const [t, u] = [k / 6, (k + 1) / 6]; s.raw([...at(t, -1), ...at(u, -1), ...at(u, 1), ...at(t, -1), ...at(u, 1), ...at(t, 1)], falling, s.thin); } }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; s.lamp(x + Math.cos(a) * 3, y + Math.sin(a) * 3, z + .3, .5, { reach: 5, power: .5, glow: false }); }
}

// the covered walk along Hamilton Street: steel frames with a round pipe beside each post, and a roof of glass
function walk(s, F) {
  const Z = 29.15, n = 7; for (let i = 0; i <= n; i++) { const u = 57.2 + i * (93.8 - 57.2) / n, [x, y] = pt(u, 57.8), z = pave(u); s.box(x, y, z, .2, .16, Z - .3 - z, frame, Math.PI / 4); s.box(...pt(u, 57.8), z, .42, .42, .06, frame, Math.PI / 4); s.rod(pt(u + .3, 57.8, z), pt(u + .3, 57.8, Z - .1), .06, steel, 8); F.block(wall(u - .09, 61, u - .09, 57), 0, Z - .3, 4, Z - .06, -.18, 0, frame, { back: true }); s.solid(box(u - .15, 57.7, u + .15, 57.9), Z); }
  for (const v of [57.05, 60.85]) F.block(wall(57, v, 94, v), 0, Z - .24, 37, Z - .04, -.06, .06, frame, { back: true }); s.rod(pt(57, 57.4, Z - .4), pt(94, 57.4, Z - .4), .07, steel, 8); F.flat(box(56.9, 56.9, 94, 61.05).map((q) => [...q, Z]), clear);
  const lit = []; for (let i = 0; i < n; i++) { const [x, y] = pt(59.8 + i * 5.23, 59); s.box(x, y, Z - .16, 1.2, .1, .07, bulb, Math.PI / 4); lit.push([x, y, Z - .2]); if (i % 2) s.lamp(x, y, pave(60), 3, { reach: 9, power: .8, glow: false }); } s.sparks(lit, { c: '#ffe3b8', size: .6, power: .6 });
}

function restaurant(s, F) {
  const [a, b, c, d] = [55.9, 94, -3, 8], Z = 29.92, q = box(a, c, b, d), z = pave(80), low = 22; F.flat(q.map((p) => [...p, Z]), roofing).cornice(q, [[0, Z - .62], [.35, Z - .55], [.35, Z + .08], [-.3, Z + .08], [-.3, Z - .02]], trim); s.solid(q, Z);
  // to the square: five glass bays between white posts, then a brick wall
  const f = wall(b, d, a, d), bay = 5.15; for (let i = 0; i < 5; i++) room(F, s, f, i * bay + .2, (i + 1) * bay - .05, z, Z - .6, { deep: 5, kind: i < 2 ? 'lobby' : 'shop', id: 700 + i, d: -.15, bar: i % 2 ? dark : steel, doors: i === 1 || i === 3 ? [i * bay + 1.6] : [], rail: 2.5 }); for (let i = 0; i <= 5; i++) F.block(f, i * bay - .07 + (i ? 0 : .07), z - .6, i * bay + .22, Z - .6, -.2, .1, trim, { top: false, under: false }); F.rect(f, 5 * bay + .2, z - .6, f.l, Z - .6, 0, brick);
  const g = wall(a, d, a, c); F.rect(g, 0, low, g.l, Z - .6, 0, brick);
  // towards Cambie Street one storey more, as the ground lies lower
  const k = wall(a, c, b, c); F.rect(k, 0, low, k.l, 25.4, 0, curb).rect(k, 0, 25.4, k.l, 26.6, 0, board).rect(k, 0, 28.7, k.l, Z - .6, 0, board); F.glazing(k, 0, k.l, 26.6, 28.7, { bay: 1.9, floor: 2.1, list: [{ c: '#7a6c55', r: .14, glow: .5 }, { c: '#36434a', r: .08, m: .4 }, { c: '#41505a', r: .08, m: .4 }], lit: .5, id: 740, line: trim, w: .06, d: -.12, out: .03 });
  for (const u of [6, 20, 33]) F.rect(k, u, low, u + 1.1, 25.2, .04, deep); const e = wall(b, c, b, d); F.rect(e, 0, low, e.l, z, 0, curb).glazing(e, 0, e.l, z, Z - .6, { bay: 1.8, floor: 3.4, list: [{ c: '#6d624f', r: .14, glow: .5 }, { c: '#36434a', r: .08, m: .4 }], lit: .5, id: 760, line: steel, w: .05, d: -.12, out: .03 });
  for (const [u, v, l, w, h] of [[62.3, 2.6, 3.6, 5.6, 1.3], [80, .6, 3, 2.2, 1], [88, 3.2, 1.6, 1.6, .8]]) F.prism(box(u - l / 2, v - w / 2, u + l / 2, v + w / 2), Z, Z + h, steel, steel);
  // the bridge to the theatre's lobby
  const p = box(b, .1, 98.6, 2.4), B = 26.1, T = 28.54; F.flat(p.map((o) => [...o, T]), roofing).flat(p.map((o) => [...o, B]), deep, false).flat(p.map((o) => [...o, B + .25]), slabs); for (const w of [wall(b, .1, 98.6, .1), wall(98.6, 2.4, b, 2.4)]) { F.block(w, 0, B, w.l, B + .95, -.08, 0, deep, { back: true }).block(w, 0, T - .55, w.l, T, -.08, .03, blue, { back: true }).rect(w, 0, B + .95, w.l, T - .55, -.04, clear); for (let i = 0; i <= 2; i++) F.bar(w, Math.max(0, i * w.l / 2 - .04), B, Math.min(w.l, i * w.l / 2 + .04), T, -.09, .02, steel); }
}
