// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Queen Elizabeth Theatre of 1959 with the Vancouver Playhouse behind it: a concrete hall inside a frame of pale tiles and glass.
// Measured in the 2016 federal laser scan: all outlines, the roof (36.1 m), the slopes of the hall's roof (up to 45.4 m), the stage
// tower (53.6 m), canopies, balcony and lift. Photos on Wikimedia Commons, looked at 2026-12-24: "8921 q e theatre
// vancouver 1.JPG", SamGusway, 2012, and "Queen Elizabeth Theatre 2024.JPG", Canmenwalker: seven bays to the square, three panes across and
// three rows, stairs behind the glass, balcony, bare concrete with upright ribs. Concrete, terra cotta and the grey-blue: historicplaces.ca, place 8921 (read 2026-12-23).
// Guessed: blue doors on Cambie Street, everything inside but the stairs, the north-east end, the closed bays on Hamilton Street. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, pick, rnd, walls } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { square } from './queen-elizabeth-square.js';

export const tile = { c: '#d8d3c6', r: .5, finish: FINISH.slabs }, trim = { c: '#dedacf', r: .55 }, blue = { c: '#4d6377', r: .6 }, deep = { c: '#22344b', r: .55 }, soffit = { c: '#e6e2d6', r: .8, glow: .2 }, bulb = { c: '#fff0d2', glow: 1.3 }, steel = { c: '#b4b9bb', r: .3, m: .5 }, dark = { c: '#23282b', r: .5 }, clear = { c: '#7f9699' };
const ribs = { c: '#989080', r: .92, finish: FINISH.ribs }, inside = { c: '#7d7263', r: .9, finish: FINISH.ribs, glow: .1 }, cast = { c: '#aaa495', r: .92, finish: FINISH.formwork }, roof = { c: '#a9a69e', r: .95 }, base = { c: '#a7a296', r: .9, finish: FINISH.formwork }, sage = { c: '#63857f', r: .5 }, floor = { c: '#6f6354', r: .4, finish: FINISH.slabs, glow: .05 }, carpet = { c: '#7d2f2b', r: .95, glow: .06 }, oak = { c: '#b5723b', r: .5, glow: .1 }, white = { c: '#ece8dd', r: .8, glow: .16 }, globe = { c: '#ffe9c4', r: .4, glow: 1.1 };
const strip = [{ c: '#7d7460', r: .14, m: .2, glow: .55 }, { c: '#39464c', r: .08, m: .4 }, { c: '#445259', r: .08, m: .4 }, { c: '#303c41', r: .08, m: .4 }];

// Everything is laid out along the building: u towards the north-east, away from Georgia Street, v towards Hamilton Street
const O = [528.0226, -594.0413], A = 45.35 * Math.PI / 180, [CO, SI] = [Math.cos(A), Math.sin(A)];
export const at = { x: 600, y: -485, radius: 95 }, pt = (u, v, z) => { const p = [O[0] + u * CO - v * SI, O[1] + u * SI + v * CO]; if (z !== undefined) p.push(z); return p; };
export const wall = (u0, v0, u1, v1) => frame(pt(u0, v0), pt(u1, v1)), box = (u0, v0, u1, v1) => [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)];
const U0 = 98.6, U1 = 195, V0 = -.5, V1 = 52, ROOF = 36.06, HEAD = 35.2, SECOND = 28.93, THIRD = 32.35, MID = 25.75, BAY = (U1 - U0) / 13;
export const FL = 25.88;

// the roof of the hall: it climbs from the front to a ridge and falls again, and a little to both sides
const RIDGE = [[104.8, 43.35], [107.2, 43.95], [121, 45.5], [141, 43], [148, 43.8]], ridge = (u) => { const i = Math.max(1, RIDGE.findIndex(([a]) => a >= u)), [a, b] = [RIDGE[i - 1], RIDGE[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
const half = (u) => u <= 107.2 ? 12.8 + (u - 104.8) / 2.4 * 6.6 : u <= 122 ? 19.4 : 19.4 - (u - 122) / 26 * 3.9, up = (u, v) => ridge(u) - Math.abs(v - MID) * .036;

export function build(s) {
  const F = new Front(s).glass(clear);
  hall(s, F); front(s, F); sides(s, F); lobby(s, F); canopies(s, F); square(s, F); F.done();
}

function hall(s, F) {
  const us = [104.8, 107.2, 114, 121, 128, 134.5, 141, 148], z0 = FL - .1;
  for (let i = 0; i < us.length - 1; i++) for (const e of [1, -1]) {
    const [a, b] = [us[i], us[i + 1]].map((u) => [u, MID + e * half(u)]), [p, q] = e > 0 ? [b, a] : [a, b], w = (st, lo, hi) => F.quad(pt(...p, lo), pt(...q, lo), pt(...q, hi ?? up(...q)), pt(...p, hi ?? up(...p)), st);
    w(inside, z0, ROOF - .5); w(ribs, ROOF - .5); const m = [us[i], us[i + 1]].map((u) => pt(u, MID, ridge(u))), top = [pt(...a, up(...a)), pt(...b, up(...b))]; F.quad(...(e > 0 ? [m[0], m[1], top[1], top[0]] : [top[0], top[1], m[1], m[0]]), roof);
  }
  const f = wall(104.8, MID + 12.8, 104.8, MID - 12.8), h = up(104.8, MID + 12.8); F.rect(f, 0, z0, f.l, ROOF - .5, 0, inside).rect(f, 0, ROOF - .5, f.l, h, 0, ribs).tri(f(0, h), f(f.l, h), f(f.l / 2, ridge(104.8)), ribs);
  s.solid(box(104.8, 7, 192.9, 44.4), ROOF);
  // the stage tower, and the playhouse behind it with a roof that lies lower in the middle
  const T = box(148, 7.2, 168.2, 44.3), P = box(168.2, 7.2, 192.9, 44.3), D = box(168.2, 14, 192.2, 35.4); F.prism(T, ROOF - .5, 53.4, cast, roof); F.cornice(T, [[0, 53], [.06, 53], [.06, 53.6], [-.35, 53.6], [-.35, 53.4]], trim); F.prism(box(154, 14, 162.3, 38.5), 53.4, 56.45, cast, roof);
  for (const f of walls(P)) F.rect(f, 0, ROOF - .5, f.l, 41.5, 0, ribs); F.flat(box(168.2, 35.4, 192.9, 44.3).map((p) => [...p, 41.5]), roof).flat(box(168.2, 7.2, 192.9, 14).map((p) => [...p, 41.5]), roof).flat(box(192.2, 14, 192.9, 35.4).map((p) => [...p, 41.5]), roof).flat(D.map((p) => [...p, 38.4]), roof);
  for (const f of [wall(168.2, 35.4, 192.2, 35.4), wall(192.2, 35.4, 192.2, 14), wall(192.2, 14, 168.2, 14)]) F.rect(f, 0, 38.4, f.l, 41.5, 0, ribs); for (const v of [18, 23.5, 29]) F.prism(box(171.5, v, 174, v + 2.4), 38.4, 40.2, steel, steel);
  // the flat roof round it, with a low edge
  const all = box(U0, V0, U1, V1); F.flat(all.map((p) => [...p, ROOF - .12]), roof).parapet(all, ROOF - .12, ROOF + .08, trim, trim, { t: .45 }); for (const [u, v, l, w, h] of [[136, 47, 10, 4.5, 1.7], [136, 3.2, 9, 4, 1.6], [164.5, 2.6, 3, 2.6, 1.2], [191, 1.8, 2.2, 2.6, 1.4], [152, 2.4, 3.5, 2, .8]]) F.prism(box(u - l / 2, v - w / 2, u + l / 2, v + w / 2), ROOF - .12, ROOF + h, steel, steel);
  s.solid(all, ROOF);
}

// One bay of the frame: a pier at its start, a beam above. Glass with three panes across and rows at the given heights
const pier = (F, f, u, z0, w = .5, d = .16) => F.block(f, u - w / 2, z0, u + w / 2, HEAD, -.3, d, tile, { top: false, under: false });
function glazed(F, f, u0, u1, z0, rows, { sill = 0, n = 3 } = {}) {
  F.rect(f, u0, z0 + sill, u1, HEAD, -.22, clear); if (sill) F.block(f, u0, z0, u1, z0 + sill, -.26, -.12, deep);
  for (let i = 1; i < n; i++) F.bar(f, u0 + (u1 - u0) * i / n - .035, z0 + sill, u0 + (u1 - u0) * i / n + .035, HEAD, -.28, -.12, steel); for (const z of rows) F.bar(f, u0, z - .04, u1, z + .04, -.28, -.11, steel);
}
const ROWS = [28.72, 31, 33.15], doors = (F, s, f, m, z, n = 2) => { for (let i = 0; i < n; i++) { const u = m - n * .95 + i * 1.9; F.block(f, u, z + 2.45, u + 1.9, z + 2.6, -.3, -.06, steel); for (const x of [u, u + .95, u + 1.9]) F.bar(f, x - .05, z, x + .05, z + 2.5, -.3, -.06, steel); F.rect(f, u, z, u + 1.9, z + .2, -.1, steel); for (const x of [u + .82, u + 1.08]) s.rod(f(x, z + .85, -.02), f(x, z + 1.5, -.02), .02, trim, 5); } };

function front(s, F) {
  const f = wall(U0, V1, U0, V0), b = f.l / 7; F.block(f, 0, HEAD, f.l, ROOF + .08, -.3, .16, tile, { under: true });
  for (let i = 0; i < 7; i++) { const [a, c] = [i * b + (i ? .25 : .5), (i + 1) * b - (i < 6 ? .25 : .5)], open = i > 1 && i < 6; glazed(F, f, a, c, FL, ROWS, { sill: open ? 0 : .55 }); if (open) doors(F, s, f, (a + c) / 2, FL); F.rect(f, a, SECOND - .42, c, SECOND, -.3, blue); if (open) { const m = (a + c) / 2; F.block(f, m - .95, SECOND + 2.1, m + .95, SECOND + 2.22, -.28, -.08, steel); for (const x of [m - .95, m, m + .95]) F.bar(f, x - .045, SECOND, x + .045, SECOND + 2.15, -.28, -.08, steel); } }
  for (let i = 0; i <= 7; i++) pier(F, f, i === 0 ? .17 : i === 7 ? f.l - .17 : i * b, FL - 3, i % 7 ? .5 : .66); F.rect(f, 0, 22.5, f.l, FL, -.2, base);
  // white curtains in the second bay
  for (let i = 0; i < 16; i++) { const u = b + .5 + i * .41; F.block(f, u, FL + .55, u + .3, SECOND - .5, -.62, -.5 + (i % 2) * .05, white, { top: false, under: false }); }
  // the balcony over the doors
  const [x0, x1, out] = [12.7, 39.5, 2.6]; F.block(f, x0, SECOND - .42, x1, SECOND - .06, .1, out, blue, { top: false }).block(f, x0 - .04, SECOND - .06, x1 + .04, SECOND, .1, out + .05, trim).rect(f, x0, SECOND - .44, x1, SECOND - .43, out - .02, blue); F.quad(f(x0, SECOND - .425, .1), f(x1, SECOND - .425, .1), f(x1, SECOND - .425, out), f(x0, SECOND - .425, out), soffit);
  const top = SECOND + 1.02, d = out - .1, L = x1 - x0; for (const [p, q] of [[[x0 + .06, .12], [x0 + .06, d]], [[x0 + .06, d], [x1 - .06, d]], [[x1 - .06, d], [x1 - .06, .12]]]) { for (const z of [top, SECOND + .12]) s.rod(f(p[0], z, p[1]), f(q[0], z, q[1]), z === top ? .035 : .02, steel, 5); const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / .34); for (let i = 0; i < n; i++) { const g = (t, z) => f(p[0] + (q[0] - p[0]) * t / n, z, p[1] + (q[1] - p[1]) * t / n); s.lace.rod(...[g(i + .15, SECOND + .12), g(i + .5, top)].map(([x, y, z]) => [x, z, -y]), .012, steel, 3).rod(...[g(i + .85, SECOND + .12), g(i + .5, top)].map(([x, y, z]) => [x, z, -y]), .012, steel, 3); } }
  const lit = []; for (let u = x0 + 1.6; u < x1; u += 2.9) { const [x, y] = f(u, 0, out * .55); s.kit.cyl(.09, .09, .04, 8, bulb, x, SECOND - .45, -y); lit.push([x, y, SECOND - .5]); } s.sparks(lit, { c: '#ffe3b8', size: .7, power: .7 }); for (const u of [18, 26, 34]) s.lamp(...f(u, 0, 1.6).slice(0, 2), FL, 2.6, { reach: 9, power: .8, glow: false });
}

function sides(s, F) {
  const foot = (f, u) => { const [x, y] = f(u, 0, 1); return s.terrain.ground(x, y); };
  // closed bays: in every row a sage panel below and a strip of windows above
  const office = (f, a, c, id) => { for (const [z0, z1] of [[SECOND - .1, 32.05], [32.05, HEAD]]) { const m = z0 + (z1 - z0) * .56, w = (c - a) / 3; F.rect(f, a, z0, c, m, -.2, sage); for (let i = 0; i < 3; i++) F.rect(f, a + i * w, m, a + i * w + w, z1, -.2, pick(strip, .3, id, i, z0 * 9 | 0)); for (const z of [z0, m, z1]) F.bar(f, a, z - .05, c, z + .05, -.2, -.08, steel); F.bar(f, a, (m + z1) / 2 + .2, c, (m + z1) / 2 + .27, -.2, -.1, steel); for (let i = 1; i < 3; i++) F.bar(f, a + i * w - .035, z0, a + i * w + .035, z1, -.2, -.08, steel); } };

  // Cambie Street: the lobby stands on a concrete base, then blue doors under a thin canopy
  const c = wall(U0, V0, U1, V0), low = 22; F.block(c, 0, HEAD, c.l, ROOF + .08, -.3, .16, tile);
  for (let k = 0; k < 13; k++) {
    const a = k * BAY + (k ? .22 : .5), e = (k + 1) * BAY - (k < 12 ? .22 : .5), g = foot(c, (a + e) / 2) + .15;
    if (k < 2) { glazed(F, c, a, e, FL, ROWS, { sill: .55 }); F.rect(c, a, low, e, FL, -.1, base); F.rect(c, a, SECOND - .42, e, SECOND, -.3, blue); continue; }
    office(c, a, e, 20 + k); F.rect(c, a, 28.2, e, SECOND - .1, -.2, blue); const garage = k > 2 && k < 6 || k === 9;
    F.rect(c, a, low, e, 28.2, garage ? -.35 : -.2, deep); if (garage) { for (let z = g + .35; z < 28; z += .32) F.bar(c, a + .15, z, e - .15, z + .035, -.35, -.31, blue); for (const u of [a, e]) F.bar(c, u - .08, low, u + .08, 28.2, -.35, -.1, blue); }
    else { const n = k === 2 ? 4 : 2, m = k === 2 ? (a + e) / 2 : a + 1.6; for (let i = 0; i < n; i++) { const u = m - n / 2 + i; F.rect(c, u + .06, g, u + .94, g + 2.2, -.14, k === 2 ? strip[1 + i % 3] : blue); F.bar(c, u - .03, g, u + .05, g + 2.3, -.2, -.1, steel); s.rod(c(u + (i % 2 ? .16 : .84), g + .9, -.08), c(u + (i % 2 ? .16 : .84), g + 1.2, -.08), .018, trim, 4); } F.bar(c, m - n / 2, g + 2.2, m + n / 2, g + 2.32, -.2, -.08, steel); }
  }
  for (let k = 0; k <= 13; k++) pier(F, c, k === 0 ? .17 : k === 13 ? c.l - .17 : k * BAY, low, k % 13 ? .44 : .66); F.block(c, 2 * BAY - .4, 28.2, 8 * BAY, 28.42, .16, 1.7, blue); const lit = []; for (let k = 2; k < 8; k++) { const [x, y] = c((k + .5) * BAY, 0, 1); s.kit.cyl(.08, .08, .04, 8, bulb, x, 28.17, -y); lit.push([x, y, 28.12]); } s.sparks(lit, { c: '#ffe3b8', size: .7, power: .7 });

  // Hamilton Street: both lobbies behind glass, closed bays between them
  const h = wall(U1, V1, U0, V1); F.block(h, 0, HEAD, h.l, ROOF + .08, -.3, .16, tile);
  for (let k = 0; k < 13; k++) { const a = k * BAY + (k ? .22 : .5), e = (k + 1) * BAY - (k < 12 ? .22 : .5), z = k < 4 ? 26.4 : FL; if (k < 4 || k > 7) { glazed(F, h, a, e, z, ROWS, { sill: k === 2 || k === 11 || k === 10 ? 0 : .5 }); if (k === 2 || k === 10 || k === 11) doors(F, s, h, (a + e) / 2, z, 3); F.rect(h, a, SECOND - .42, e, SECOND, -.3, blue); } else { office(h, a, e, 50 + k); F.rect(h, a, 25, e, SECOND - .1, -.2, tile); } }
  for (let k = 0; k <= 13; k++) pier(F, h, k === 0 ? .17 : k === 13 ? h.l - .17 : k * BAY, 24, k % 13 ? .44 : .66);
  // the north-east end
  const n = wall(U1, V0, U1, V1), b = n.l / 7; F.block(n, 0, HEAD, n.l, ROOF + .08, -.3, .16, tile);
  for (let k = 0; k < 7; k++) { const a = k * b + (k ? .22 : .5), e = (k + 1) * b - (k < 6 ? .22 : .5); if (k === 6) { glazed(F, n, a, e, 26.4, ROWS, { sill: .5 }); F.rect(n, a, 24, e, 26.4, -.1, base); F.rect(n, a, SECOND - .42, e, SECOND, -.3, blue); } else { office(n, a, e, 80 + k); F.rect(n, a, low, e, SECOND - .1, -.2, k === 0 ? deep : tile); } }
  for (let k = 0; k <= 7; k++) pier(F, n, k === 0 ? .17 : k === 7 ? n.l - .17 : k * b, low, k % 7 ? .44 : .66);
}

// What one sees through the glass: floors, white stairs with wooden rails, round lamps
function lobby(s, F) {
  const plate = (q, z, t, st = carpet) => { F.flat(q.map((p) => [...p, z]), st).flat(q.map((p) => [...p, z - t]), white, false); }, glow = [], hang = (u, v, z, top, r = .3) => { const [x, y] = pt(u, v); s.kit.rod([x, top, -y], [x, z + r, -y], .012, dark, 3); s.kit.ball(r, globe, x, z, -y, 9); glow.push([x, y, z]); };
  const rail = (a, b, z) => { s.rod(pt(...a, z + 1), pt(...b, z + 1), .04, oak, 5); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.1); for (let i = 0; i <= n; i++) { const p = pt(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); s.rod([...p, z], [...p, z + 1], .014, dark, 3); } };
  const E = U0 + 5.5 * BAY, edge = (u0, v0, u1, v1, z, t) => F.rect(wall(u0, v0, u1, v1), 0, z - t, Math.hypot(u1 - u0, v1 - v0), z, 0, white);
  F.flat(box(U0 + .25, V0 + .25, E, V1 - .25).map((p) => [...p, FL]), floor).flat(box(U0 + .25, V0 + .25, E, V1 - .25).map((p) => [...p, HEAD]), soffit, false).rect(wall(E, V1 - .2, E, 44), 0, FL, 8, HEAD, 0, inside).rect(wall(113.2, 7, 113.2, V0 + .2), 0, FL, 7.3, HEAD, 0, inside); s.floor(box(U0, V0, E, V1), FL);
  // the two upper floors, set back from the glass where the stairs are, and the uppermost one everywhere
  const back = 6.4; plate(box(U0 + .3, 13, U0 + back, 39), SECOND, .38); plate(box(U0 + back - 1.6, 39, E, 45.4), SECOND, .38); plate(box(U0 + back - 1.6, 6.2, 113.2, 13), SECOND, .38); edge(U0 + back - 1.6, 45.4, U0 + back - 1.6, 39, SECOND, .38); edge(U0 + back - 1.6, 13, U0 + back - 1.6, 6.2, SECOND, .38); edge(E, 45.4, U0 + back - 1.6, 45.4, SECOND, .38); edge(U0 + back - 1.6, 6.2, 113.2, 6.2, SECOND, .38);
  rail([U0 + back - 1.6, 45.4], [U0 + back - 1.6, 39], SECOND); rail([U0 + back - 1.6, 45.4], [E, 45.4], SECOND); rail([U0 + back - 1.6, 13], [U0 + back - 1.6, 6.2], SECOND); rail([U0 + back - 1.6, 6.2], [113, 6.2], SECOND);
  plate(box(U0 + 3.4, 6.2, U0 + back, 45.4), THIRD, .35); plate(box(U0 + back, 44, E, 46.6), THIRD, .35); edge(U0 + 3.4, 45.4, U0 + 3.4, 6.2, THIRD, .35); edge(E, 46.6, U0 + back, 46.6, THIRD, .35); rail([U0 + 3.4, 45.4], [U0 + 3.4, 6.2], THIRD); rail([U0 + back, 46.6], [E, 46.6], THIRD);
  // two flights for each floor, at both ends of the front: up along the glass, round, and back
  for (const [v0, v1] of [[39.6, 50.4], [11.8, .9]]) { const e = Math.sign(v1 - v0), flight = (u, a, b, z0, z1) => { const g = (o, v, z) => pt(u + o, v, z), q = [g(0, a, z0), g(1.5, a, z0), g(1.5, b, z1), g(0, b, z1)], dn = q.map(([x, y, z]) => [x, y, z - .3]), top = b > a ? [q[0], q[1], q[2], q[3]] : [q[3], q[2], q[1], q[0]], bot = b > a ? [dn[3], dn[2], dn[1], dn[0]] : dn; F.quad(...top, carpet).quad(...bot, white); for (const [i, j] of [[0, 3], [2, 1]]) { const [k, l] = b > a ? [i, j] : [j, i]; F.quad(dn[l], dn[k], q[k], q[l], white); } for (const o of [.04, 1.46]) { s.rod(g(o, a, z0 + .95), g(o, b, z1 + .95), .04, oak, 5); for (let i = 0; i <= 8; i++) { const v = a + (b - a) * i / 8, z = z0 + (z1 - z0) * i / 8; s.rod(g(o, v, z), g(o, v, z + .95), .013, dark, 3); } } };
    for (const [z0, z1] of [[FL, SECOND], [SECOND, THIRD]]) { const m = (z0 + z1) / 2, far = v1 - e * 2; flight(U0 + 1, v0 + e * (z0 === FL ? 1.2 : 0), far, z0, m); flight(U0 + 2.9, far, v0, m, z1); const q = [pt(U0 + 1, far), pt(U0 + 4.4, far), pt(U0 + 4.4, v1), pt(U0 + 1, v1)]; plate(q, m, .3); edge(U0 + 1, Math.max(far, v1), U0 + 1, Math.min(far, v1), m, .3); rail([U0 + 1, far], [U0 + 1, v1], m); }
  }
  for (let i = 0; i < 26; i++) hang(U0 + 1.2 + rnd(i, 1) * 1.8, 7 + i * 1.5 + rnd(i, 2), 30.4 + rnd(i, 3) * 3.6, HEAD, .24 + rnd(i, 4) * .14); for (let u = 107; u < E; u += 3.2) hang(u, 49.2, 30.6 + rnd(u, 5) * 3, HEAD, .3);
  for (let v = 9; v < 45; v += 3.6) for (const z of [SECOND - .5, THIRD - .47]) { const [x, y] = pt(U0 + 4.6, v); s.kit.cyl(.1, .1, .05, 7, bulb, x, z + .08, -y); glow.push([x, y, z]); }
  // the playhouse, a smaller lobby on two floors
  const p0 = U0 + 9 * BAY; F.flat(box(p0, 44.3, U1 - .25, V1 - .25).map((p) => [...p, 26.4]), floor).flat(box(p0, 44.3, U1 - .25, V1 - .25).map((p) => [...p, HEAD]), soffit, false).rect(wall(U1 - .25, 44.4, p0, 44.4), 0, 26.4, U1 - .25 - p0, HEAD, 0, inside).rect(wall(p0, 44.4, p0, V1 - .2), 0, 26.4, 7.4, HEAD, 0, inside); F.quad(pt(p0 + .01, V1 - .2, 26.4), pt(p0 + .01, 44.4, 26.4), pt(p0 + .01, 44.4, HEAD), pt(p0 + .01, V1 - .2, HEAD), inside); F.rect(wall(U1 - .3, 44.4, U1 - .3, 44.3), 0, 26.4, .1, HEAD, 0, inside);
  plate(box(p0, 44.4, U1 - .3, 48.6), 30.6, .35); edge(U1 - .3, 48.6, p0, 48.6, 30.6, .35); rail([p0, 48.6], [U1 - .3, 48.6], 30.6); for (let u = p0 + 2; u < U1 - 1; u += 2.7) hang(u, 50, 31.6 + rnd(u, 7) * 2.4, HEAD, .28); s.sparks(glow, { c: '#ffd9a0', size: .7, power: .75 });
}

function canopies(s, F) {
  const lit = [], plate = (u0, v0, u1, v1, z0, z1) => { const q = box(u0, v0, u1, v1); for (const f of walls(q)) F.rect(f, 0, z0 + .06, f.l, z1 - .16, 0, blue); F.cornice(q, [[0, z1 - .16], [.05, z1 - .16], [.05, z1], [-.4, z1]], trim); F.flat(q.map((p) => [...p, z1 - .01]), roof).flat(q.map((p) => [...p, z0 + .06]), soffit, false); }, post = (u, v, z) => { const [x, y] = pt(u, v), g = s.terrain.ground(x, y); s.box(x, y, g, .5, .5, z - g, trim, A); s.solid(box(u - .25, v - .25, u + .25, v + .25), z); };
  const name = (f, text, m, z, d) => letters(F, f, text, m - textWidth(text, .3) / 2, z, .3, d, { c: '#f1ead9', r: .4, glow: .35 }, 1);
  plate(97.7, V1 + .17, 139.2, 61.1, 28.75, 29.42); plate(139.2, 58.9, 176.2, 61.1, 28.75, 29.42); plate(176.2, V1 + .17, 190.6, 61.1, 29.3, 29.98);
  for (let u = 99.5; u < 176; u += 6.35) post(u, 60.4, 28.8); for (const u of [177.4, 183.4, 189.6]) post(u, 60.4, 29.35);
  // low rooms between the two entrances, and the lift
  F.prism(box(139.2, V1 - .1, 166.1, 58.8), 25, 31.41, tile, roof); F.prism(box(166.1, V1 - .1, 176.2, 58.8), 25, 30.48, blue, roof); s.solid(box(139.2, V1, 176.2, 58.8), 31); const r = wall(166, 58.8, 139.3, 58.8); for (let i = 0; i < 5; i++) { F.rect(r, 1 + i * 5.2, 26.3, 4.6 + i * 5.2, 28.5, .06, i % 2 ? strip[1] : deep); }
  const L = box(115.4, V1 - .1, 119.4, 55.3); F.prism(L, 25, 33.5, blue, roof); F.prism(L, 37.2, 37.42, trim, roof, true); s.solid(L, 37); for (const f of [wall(119.4, V1 + .1, 119.4, 55.3), wall(119.4, 55.3, 115.4, 55.3), wall(115.4, 55.3, 115.4, V1 + .1)]) { F.rect(f, .05, 33.5, f.l - .05, 37.2, -.08, clear); for (const u of [.08, f.l / 2, f.l - .08]) F.bar(f, u - .07, 33.5, u + .07, 37.2, -.12, .03, trim); for (const z of [33.55, 35.3]) F.bar(f, 0, z - .06, f.l, z + .06, -.12, .03, trim); }
  const h = wall(U1, V1, U0, V1); for (const k of [2, 10]) { const a = k * BAY + .3, w = (k === 2 ? 1 : 2) * BAY - .6, z = (k === 2 ? 26.4 : FL) + 2.62; F.block(h, a, z, a + w, z + .62, -.1, .06, trim); }
  name(wall(190.6, 61.1, 176.2, 61.1), 'VANCOUVER PLAYHOUSE', 7.2, 29.44, .03); name(wall(139.2, 61.1, 97.7, 61.1), 'THE QUEEN ELIZABETH THEATRE', 20, 28.89, .03);      // on the canopies' edges: over the doors the canopies would hide them
  for (const [u0, u1, z] of [[100, 138, 28.75], [178, 189, 29.3]]) for (let u = u0 + 1; u < u1; u += 3.4) for (const v of [54.4, 58]) { if (u > 114.5 && u < 120.3 && v < 56) continue; const [x, y] = pt(u, v); s.kit.cyl(.1, .1, .04, 8, bulb, x, z + .03, -y); lit.push([x, y, z - .03]); }
  s.sparks(lit, { c: '#ffe3b8', size: .7, power: .7 }); for (const u of [105, 125, 183]) s.lamp(...pt(u, 57), 26, 2.7, { reach: 10, power: .8, glow: false });
}
