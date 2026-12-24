// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The customs examining warehouse of 1913 at West Cordova and Howe Street (architect David Ewart), the north-west corner of Sinclair Centre:
// red brick on a base of rough granite, five bays to each street under broad arches with sandstone hoods, a wide dark cornice, a copper roof.
// One of the buildings in sinclair-centre.js.
// Measured in the 2016 federal laser scan: outline, cornice, the roof behind it. Worked out from openly licensed photos of 2007 and 2015 set
// against the scan (see docs/OLD-BUILDINGS.md): bays, windows, hoods, capitals, awnings, the way in on Howe Street.
// Estimated: the court side, the door behind its canopy, which flag flies, the size of the round dormers, everything behind the windows.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, rnd } from '../../../src/world/front.js';
import { fill, mould, ogive, plan, wall } from '../../../src/world/gothic.js';
import { brackets, console as bracket, quarry, sash, sheet } from '../../../src/world/classical.js';
import { awning, lantern } from '../../../src/world/groundfloor.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const { pt, wall: side, rect } = plan(519, 152), U0 = 5.55, U1 = 35.75, V0 = 3, V1 = 40.05, FOOT = 12.5;
const brick = { c: '#71473c', r: .92, finish: FINISH.brick }, sand = { c: '#958772', r: .9 }, sandy = { c: '#8b7d69', r: .92 }, rough = { c: '#86807b', r: .97, finish: FINISH.rough }, block = { c: '#928c87', r: .97 }, trim = { c: '#9a978f', r: .9 }, cornice = { c: '#2e3a35', r: .7 }, plain = { c: '#6c463c', r: .94, finish: FINISH.brick }, copper = { c: '#74aa97', r: .66, finish: FINISH.ribs }, zinc = { c: '#8b8d8c', r: .6, m: .2 }, tar = { c: '#6f6d68', r: 1 };
const frame = { c: '#2c4a41', r: .5, m: .1 }, cloth = { c: '#2f5b50', r: .85, glow: .02 }, green = { c: '#23503f', r: .55 }, white = { c: '#eceade', r: .6, glow: .4 }, wood = { c: '#5b3b24', r: .5, glow: .04 }, bulb = { c: '#ffe9c2', r: .3, glow: .8 }, iron = { c: '#23282a', r: .5, m: .3 };
const panes = ['#33453f', '#3b4d50', '#2a373a', '#48605a'].map((c) => ({ c, r: .11, m: .12 })), lamp = { c: '#7d7455', r: .1, glow: .24 };
const pane = (F, ...k) => F.far ? panes[Math.floor(rnd(...k) * 3)] : rnd(...k, 5) < .34 ? lamp : panes[Math.floor(rnd(...k) * panes.length)];

const BASE = 23.4, SPRING = 36.6, RISE = 1.95, BACK = -.24, TOP = 41.25, EAVE = 45.2, ROWS = [[24.35, 27.6], [29.4, 32.8]], LOW = [18.35, 21.3];
const street = (f, pitch, id) => ({ f, id, pitch, bays: [0, 1, 2, 3, 4].map((i) => f.l / 2 + (i - 2) * pitch), w: 2.17 });
const HOWE = street(side([U1, V1], [U0, V1]), 5.9, 900), CORDOVA = street(side([U1, V0], [U1, V1]), 7, 950);

function front(F, s, o) {
  const { f, bays, w, id } = o, howe = o === HOWE, big = bays.map((m) => ogive(m, w, BASE, SPRING, RISE, F.far ? 6 : 14)); wall(F, f, 0, f.l, BASE, 40, big.map((q) => [q, 0]), brick);
  bays.forEach((m, i) => {
    const q = big[i], top = ogive(m, 1.72, 34.6, 36.7, 1.3, F.far ? 4 : 10), x0 = m - w, x1 = m + w, xs = [m - .84, m + .84], W = 1.36, d = BACK, e = d - .3;
    // the bay lies back between the piers: two rows of paired windows, over them one wide window with a round head
    wall(F, f, x0, x1, 33.6, 38.7, [[top, 0]], brick, d); F.grid(f, x0, x1, BASE, 33.6, xs, ROWS, { wall: brick, panes, lit: 0, w: W, d, deep: .3, id: id + i }); mould(F, f, top, [[0, d], [0, e]], brick); fill(F, f, top, e, pane(F, id, i, 9)); F.quad(f(m - 1.72, 34.6, d), f(m + 1.72, 34.6, d), f(m + 1.72, 34.6, e), f(m - 1.72, 34.6, e), sand);
    mould(F, f, q, F.far ? [[.5, 0], [.4, .2], [0, .2], [0, d]] : [[.52, 0], [.52, .1], [.42, .22], [.3, .22], [.27, .14], [.1, .14], [.06, .2], [0, .2], [0, d]], sand, { foot: null }); if (F.far) return;
    for (const [x, y, z] of [[x0, 0, d], [x1, d, 0]]) F.quad(f(x, BASE, y), f(x, BASE, z), f(x, SPRING, z), f(x, SPRING, y), brick);
    bracket(F, f, m, .62, SPRING + RISE - .35, SPRING + RISE + 1, .02, .42, sand); F.fine(() => bracket(F, f, m, .34, 37.85, 38.5, d, d + .2, sandy));
    ROWS.forEach(([lo, hi], k) => { for (const x of xs) { F.rect(f, x - W / 2, lo, x + W / 2, hi, e + .01, pane(F, id, i, k, x > m ? 1 : 0)); sash(F, f, x - W / 2, x + W / 2, lo, hi, e + .01, frame); F.fine(() => F.shape(f, [[x - .1, hi], [x + .1, hi], [x + .16, hi + .52], [x - .16, hi + .52]], d, d + .07, sandy)); } F.block(f, m - 1.62, lo - .18, m + 1.62, lo, d, d + .14, sand, { back: false }); F.fine(() => { for (const x of [-1.3, -.34, .34, 1.3]) F.block(f, m + x - .08, lo - .36, m + x + .08, lo - .18, d, d + .1, sand, { back: false, top: false }); }); });
    F.block(f, m - 1.84, 34.42, m + 1.84, 34.6, d, d + .14, sand, { back: false }); F.bar(f, m - .07, 34.6, m + .07, 37.7, e, e + .14, frame).bar(f, m - 1.72, 36.1, m + 1.72, 36.22, e, e + .12, frame); F.fine(() => { for (const x of [-.86, .8]) F.bar(f, m + x, 34.6, m + x + .06, 37.4, e, e + .08, frame); F.bar(f, m - 1.72, 34.6, m + 1.72, 34.7, e, e + .1, frame).bar(f, m - 1.72, 35.3, m + 1.72, 35.35, e, e + .06, frame); for (const x of [-1.72, 1.64]) F.bar(f, m + x, 34.6, m + x + .08, 36.8, e, e + .1, frame); });
  });
  // sandstone capitals on the piers, feet of granite below
  const edge = [0, ...bays.flatMap((m) => [m - w, m + w]), f.l]; for (let i = 0; i < edge.length; i += 2) { const a = edge[i], b = edge[i + 1], l = i ? .1 : 0, r = i < edge.length - 2 ? .1 : 0; for (const [z0, z1, d] of F.far ? [[35.4, SPRING + .02, .16]] : [[35.35, 35.5, .08], [35.5, 36.05, .03], [36.05, 36.25, .1], [36.25, 36.42, .2], [36.42, SPRING + .03, .26]]) F.block(f, a - (l && d), z0, b + (r && d), z1, BACK, d, sand, { back: false, ends: !!(l || r) }); if (!F.far) F.block(f, a - l * .6, BASE, b + r * .6, BASE + .42, BACK, .09, trim, { back: false, under: false }); }
  if (F.far) { F.rect(f, 0, FOOT, f.l, BASE, .1, rough); return; }
  // the base: rough blocks, paired windows under small green awnings, on Howe Street the way in
  const box = [], door = howe ? bays[2] : null; for (const m of bays) if (m !== door) for (const x of [m - .95, m + .95]) { box.push([x, .6, ...LOW]); if (!howe) box.push([x, .42, 15.4, 16.9]); } const land = howe ? s.height(f(door, 0, 1).slice(0, 2)) : 0, z = land + .12; if (howe) box.push([door, 1.35, z, 20.3], [door, 1, 21.05, 22.1]);
  const D = .1, x0 = howe ? -D : 0, x1 = f.l + (howe ? 0 : D); wall(F, f, x0, x1, FOOT, BASE, box.map(([m, w, lo, hi]) => [{ m, w, sill: lo, spring: hi, h: 0, n: 1, R: w, flat: true }, 0]), rough, D); quarry(F, f, x0, x1, howe ? 14.4 : 13.2, BASE - .4, D, box.map(([m, w, lo, hi]) => [m, w + .02, lo, hi, 0]), block, { row: .6, long: 1.35, out: .13, seed: id }); F.block(f, x0 * 2, BASE - .38, f.l + (howe ? 0 : D * 2), BASE + .02, 0, .2, trim, { back: false, ends: false });
  for (const [m, w, lo, hi] of box) {
    const way = m === door && lo === z, e = way ? -1.1 : -.4; for (const [x, y, q] of [[m - w, D, e], [m + w, e, D]]) F.quad(f(x, lo, y), f(x, lo, q), f(x, hi, q), f(x, hi, y), trim); F.quad(f(m - w, lo, D), f(m + w, lo, D), f(m + w, lo, e), f(m - w, lo, e), trim).quad(f(m - w, hi, e), f(m + w, hi, e), f(m + w, hi, D), f(m - w, hi, D), trim).rect(f, m - w, lo, m + w, hi, e, way ? wood : m === door ? iron : pane(F, id, m * 7 | 0, lo | 0));
    if (way) { for (const x of [-1.16, .1]) F.rect(f, m + x, z + .3, m + x + 1.06, hi - .5, e + .03, lamp); F.block(f, m - w, hi - .42, m + w, hi - .3, e, e + .1, wood, { back: false }); F.fine(() => { for (const x of [-.18, .13]) F.block(f, m + x, z + .8, m + x + .05, z + 1.55, e + .04, e + .1, bulb, { back: false }); }); } else if (m === door) F.fine(() => { for (let x = -.8; x < .9; x += .26) F.block(f, m + x - .03, lo, m + x + .03, hi, e, e + .3, trim, { back: false }); }); else { sash(F, f, m - w, m + w, lo, hi, e, frame); if (lo > 18) { awning(F, f, m - w - .06, m + w + .06, hi - .05, cloth, { out: .85, drop: .8, hem: .28 }); F.fine(() => F.rect(f, m - w - .04, hi - 1.13, m + w + .04, hi - .87, .87, white)); } }
  }
  if (howe) { const m = door, y = 20.3; F.block(f, m - 2.1, y, m + 2.1, y + .5, D, 2.2, green, { back: false }).block(f, m - 2.16, y + .46, m + 2.16, y + .56, D, 2.26, green, { back: false }); F.fine(() => { const t = 'FOOD HALL', h = .26; letters(F, f, t, m - textWidth(t, h) / 2, y + .12, h, 2.22, white, 1.2); for (const x of [-1.9, 1.9]) s.rod(f(m + x, y + .5, 2), f(m + x, y + 2.3, .1), .025, iron, 4); for (let x = -1.6; x < 1.7; x += .8) F.quad(f(m + x - .08, y - .006, 1.8), f(m + x + .08, y - .006, 1.8), f(m + x + .08, y - .006, 1.96), f(m + x - .08, y - .006, 1.96), bulb); }); if (F.part !== 'fine') { s.sparks([-1.2, 0, 1.2].map((x) => f(m + x, y - .1, 1.6)), { c: '#ffd59a', size: .7, power: .6 }); for (const x of [-2.6, 2.6]) lantern(F, s, f, m + x, y - .7, iron); } }
}

function draw(F, s) {
  front(F, s, HOWE); front(F, s, CORDOVA); const line = [pt(U1, V0), pt(U1, V1), pt(U0, V1)], run = (p, st) => F.cornice(line, p, st, { closed: false });
  run(F.far ? [[0, 39.7], [.15, 40.4], [1.4, 40.75], [1.45, TOP], [0, TOP + .05]] : [[0, 39.62], [.1, 39.66], [.1, 39.82], [.05, 39.84], [.05, 40.2], [.16, 40.26], [.16, 40.66], [.24, 40.7], [1.2, 40.72], [1.22, 40.86], [1.36, 40.95], [1.45, TOP - .1], [1.45, TOP], [0, TOP + .05]], cornice);
  for (const { f } of [HOWE, CORDOVA]) { brackets(F, f, .1, f.l - .1, 40.36, 40.7, .16, .95, cornice, { every: .98, w: .3 }); brackets(F, f, 0, f.l, 40.08, 40.2, .05, .15, cornice, { every: .3, w: .16 }); }
  // behind the cornice: a gutter, a low wall with round metal dormers, the copper roof
  const k = 2.3, a = [U0 + k, V0 + k, U1 - k, V1 - k], ring = rect(...a), top = rect(13.3, 12.5, 27, 31.5); F.flat([[U0, V0], [U1, V0], [U1, V1], [U0, V1]].map((p) => [...pt(...p), TOP + .02]), tar); const P = (p, z) => [...p, z], low = rect(U0 + .9, V0 + .9, U1 - .9, V1 - .9); ring.forEach((p, i) => { const j = (i + 1) % 4; F.quad(P(low[i], TOP), P(low[j], TOP), P(ring[j], EAVE), P(p, EAVE), copper); }); ring.forEach((p, i) => { const j = (i + 1) % 4; F.quad(P(p, EAVE), P(ring[j], EAVE), P(top[j], 49.3), P(top[i], 49.3), copper); }); F.flat(top.map((p) => P(p, 49.3)), copper);
  for (const { f } of [HOWE, CORDOVA]) for (let i = 0; i < 4; i++) { const m = f.l * (i + 1) / 5, r = 1.35, z = 44.4, d = -k + 1, n = F.far ? 4 : 10, p = (j, y) => { const t = j / n * Math.PI; return f(m + Math.cos(t) * r, z + Math.sin(t) * r, y); }; for (let j = 0; j < n; j++) F.quad(p(j + 1, d), p(j, d), p(j, -7), p(j + 1, -7), zinc); sheet(F, f, [[m - r, TOP], [m + r, TOP], ...Array.from({ length: n + 1 }, (_, j) => { const t = j / n * Math.PI; return [m + Math.cos(t) * r, z + Math.sin(t) * r]; })], d, zinc); for (const [x, y0, y1] of [[m - r, -k, d], [m + r, d, -k]]) F.quad(f(x, TOP, y0), f(x, TOP, y1), f(x, z, y1), f(x, z, y0), zinc);  }
  // the sides towards the court and the federal building
  for (const [p, q] of [[[U0, V1], [U0, V0]], [[U0, V0], [U1, V0]]]) { const f = side(p, q); F.grid(f, 0, f.l, FOOT, TOP, Array.from({ length: 7 }, (_, i) => 2.4 + i * (f.l - 4.8) / 6), [...ROWS, [34.6, 37.4]], { wall: plain, panes, lit: .2, w: 1.5, deep: .25, id: 91, rail: F.far ? null : frame }).block(f, 0, TOP, f.l, TOP + .3, -.4, .06, trim, { back: true }); }
}

export function base(s) { s.solid(rect(U0, V0, U1, V1), TOP); const p = pt(U1 - .7, V1 - .7); s.rod([...p, TOP], [...p, 50.5], .06, trim, 6); s.flag('canada', ...p, 50.4, 2.7); s.lamp(...HOWE.f(HOWE.bays[2], 0, 1.8).slice(0, 2), 20, 4, { reach: 7, power: .5, glow: false }); }
export const part = {
  at: [...pt(20.6, 21.5), 30], r: 25,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
};
