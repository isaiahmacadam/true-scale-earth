// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 400 West Georgia (2022): glass boxes four storeys high, six to a level, turned round a core like the sails of a windmill. Three
// arrangements take turns over five levels, above a base of its own. Every box has one outer face of 16.5 m, a glass side at its
// left end as seen from inside, and a metal wall with a pattern of mountain ridges at the other.
// Sources: the architects' floor plan and photos as published (looked at and measured, nothing copied): corners to about 20 cm, the order
// of the levels, a storey of 3.6 m, a base of 12.7 m; the height (91.7 m) from a list of tall buildings; place and direction from the
// City's lot. It is newer than the laser scan. Estimated: what stands in the offices, the lobby and the café, which lamps are on, the
// base towards the lane and the theatre, the roof terrace and the planters. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, inset, near, rnd } from '../../../src/world/front.js';
import { canopy, glassFront, room } from '../../../src/world/lobby.js';

const steel = { c: '#7d8589', r: .4, m: .5 }, pale = { c: '#c3c8ca', r: .36, m: .4 }, dark = { c: '#23282b', r: .6 }, black = { c: '#0f1214', r: .5 }, stone = { c: '#6f6b66', r: .75 }, paving = { c: '#a5a199', r: .85, finish: FINISH.slabs }, deck = { c: '#8f8b82', r: .95, finish: FINISH.slabs }, plant = { c: '#aab0b2', r: .5, m: .3, finish: FINISH.ribs }, white = { c: '#b4b7b6', r: .6 }, wood = { c: '#6e4a2c', r: .6, finish: FINISH.slats, glow: .07 }, earth = { c: '#3f352a', r: 1 }, leaf = { c: '#33472a', r: 1 }, bulb = { c: '#ffe9c8', r: .4, glow: .7 };
// a storey by the light in it: off, only a few lamps left on, on, on with cooler lamps. [ceiling, floor, wall, lamp]
const LIGHT = [['#565653', 0], ['#7f6a4a', .03], ['#ab8246', .085], ['#a8916a', .1]].map(([c, g]) => [{ c, r: .95, glow: g }, { c: '#5e4e3a', r: .95, glow: g * 1.5 }, { c, r: .95, glow: g * 1.9 }, g ? { c: '#ffd9a0', r: .5, glow: .5 + g * 5 } : { c: '#a7a7a2', r: .6 }]);
const TINT = ['#8a6a48', '#5f6f78', '#a29a8c'], wall = LIGHT.map(([, , w]) => TINT.map((c) => ({ ...w, c }))), blind = LIGHT.map(([, , w]) => ({ c: '#a9a69d', r: .9, glow: w.glow * .5 }));

const C = [374.47, -454.17], A = 45.2 * Math.PI / 180, at_ = (x, y) => [C[0] + x * Math.cos(A) - y * Math.sin(A), C[1] + x * Math.sin(A) + y * Math.cos(A)];      // x runs north-east to Georgia Street, y north-west to the lane, -y is Homer Street
const LOW = 43, STEP = 14.41, H = 14.36, FLOOR = H / 4, TOP = LOW + 4 * STEP + H, CROWN = 120.4, PANE = 1.5;
// The outer faces of the three arrangements, anticlockwise: the metal wall is at the first corner, the glass side at the second
const FACES = [
  [[-20.36, 17.68, -26.65, 2.46], [-26.65, -1.76, -20.27, -17.03], [-8.56, -16.45, 7.92, -16.45], [20.36, -17.68, 26.65, -2.46], [26.65, 1.76, 20.27, 17.03], [8.56, 18.26, -7.92, 18.26]],
  [[-15.64, 18.24, -23.51, 3.72], [-26.65, 1.08, -21.93, -14.82], [-11.48, -15.37, 4.77, -18.23], [15.64, -18.24, 23.51, -3.72], [26.65, -1.08, 21.93, 14.82], [11.48, 15.37, -4.77, 18.23]],
  [[-22.38, 14.87, -26.65, -1.09], [-24, -4.02, -15.72, -18.3], [-6.22, -18.23, 10.11, -16.09], [22.38, -14.87, 26.65, 1.09], [24, 4.02, 15.72, 18.3], [6.22, 18.23, -10.11, 16.09]],
], ORDER = [0, 1, 2, 0, 1];
// a level as one closed outline of 18 corners: first corner, second corner and the inner corner behind it, where the glass side meets the next box's metal wall
const star = (faces) => faces.flatMap(([ax, ay, bx, by], i) => {
  const [cx, cy, dx, dy] = faces[(i + 1) % 6], l = Math.hypot(bx - ax, by - ay), m = Math.hypot(dx - cx, dy - cy), n = [(ay - by) / l, (bx - ax) / l], o = [(cy - dy) / m, (dx - cx) / m], t = ((cx - bx) * o[1] - (cy - by) * o[0]) / (n[0] * o[1] - n[1] * o[0]); return [at_(ax, ay), at_(bx, by), at_(bx + n[0] * t, by + n[1] * t)];
});
const STARS = FACES.map(star), CORE = [[-6.6, -4.5], [6.6, -4.5], [6.6, 4.5], [-6.6, 4.5]].map((p) => at_(...p)), COLUMNS = [[19.75, 0], [-19.75, 0], [6.1, 10], [-6.1, 10], [6.1, -10], [-6.1, -10]].map((p) => at_(...p));
// The base: it ends at the lane and at the theatre, and opens in a high lobby towards Homer Street
const BASE = [[26.2, -3.8], [22.2, 12.1], [15.9, 12.75], [12.7, 15.4], [-3, 18.55], [-3, 19.45], [-26.35, 19.45], [-26.35, -13.6], [-17.4, -14.6], [-12.6, -15.5], [3.2, -18.4], [3.93, -14.36], [21.26, -12.36], [21.4, -4.9]].map((p) => at_(...p)), CAFE = 30.3, HALL = 29.6, UPPER = LOW - 2 * FLOOR;

// Sheets of glass and metal with their joints in the right places: `run` says where the first joint is, `glow` how far up between the
// foot z0 and four storeys higher (both finishes read it that way and give no light)
const ON = new Map(), sheet = (f, u, z0, metal) => { const [x, y] = f(u, 0), w = metal ? 3 : PANE, p = (x * Math.cos(f.a) + y * Math.sin(f.a)) / w * (metal ? 1 : -1), run = Math.round((p - Math.floor(p)) * 500) / 500 * Math.PI, k = `${run},${z0},${metal}`; let st = ON.get(k); if (!st) ON.set(k, st = { ...metal ? { c: '#adb3b6', r: .5, m: .3, finish: FINISH.ridges } : { c: '#8fa6ad', r: .04, finish: FINISH.sheets }, run, glow: (x, y, z) => (z - z0) / (4 * FLOOR) }); return st; };
const below = [{ c: '#59666b', r: .04, finish: FINISH.sheets, run: A }];
const pane = (s, f, u0, u1, z0, z1, from = z0, end = u1) => s.panel(f(u0, z0), f(u1, z0), f(u1, z1), f(u0, z1), sheet(f, end, from, false), s.glass), metal = (F, f, u0, u1, z0, z1, from = z0) => F.rect(f, u0, z0, u1, z1, 0, sheet(f, u1, from, true));
const lightOf = (...k) => { const r = rnd(...k); return r < .27 ? 0 : r < .46 ? 1 : r < .8 ? 2 : 3; };

export const at = { x: C[0], y: C[1], radius: 32 };

export function build(s) {
  ON.clear(); const F = new Front(s); ORDER.forEach((k, i) => level(F, s, STARS[k], LOW + i * STEP, i)); base(F, s); crown(F, s); plaza(s); F.done();
  for (const [x, y] of COLUMNS) s.kit.cyl(.6, .6, TOP - 28, 14, white, x, (TOP + 28) / 2 - .5, -y); s.solid(BASE, LOW); near(s, C, 130, (d) => { const E = new Front(d); ORDER.forEach((k, i) => desks(E, d, STARS[k], LOW + i * STEP, i)); E.done(); });
}

function level(F, s, p, z0, id) {
  const z1 = z0 + H, q = inset(p, .2), up = [0, 1, 2, 3].map((k) => [z0 + k * FLOOR + (k ? .02 : .28), z0 + (k + 1) * FLOOR - .5]), mid = [C[0], C[1]];
  for (const f of [...frames(CORE)]) up.forEach(([a, b], k) => F.rect(f, 0, a, f.l, b, 0, wall[lightOf(id, k, 90)][k % 3]));
  for (let i = 0; i < 6; i++) {
    const [a, b, c] = p.slice(i * 3), o = p[(i * 3 + 17) % 18], f = frame(a, b), g = frame(b, c), m = frame(o, a), closed = id === 4 && i === 0 ? 2 : 4, zg = z0 + closed * FLOOR, CAP = .35;
    // glass, with the closed upper half of one box where the machines stand, and the metal wall with its long low window
    pane(s, f, CAP, f.l, z0, zg); pane(s, g, 0, g.l, z0, zg, z0, 0); if (closed < 4) F.rect(f, CAP, zg, f.l, z1, 0, plant).rect(g, 0, zg, g.l, z1, 0, plant);
    const u0 = m.l * .42, u1 = m.l - .5, st = sheet(m, m.l, z0, true); F.hole(m, 0, z0, m.l, z1, [u0, z0 + 1.25, u1, z0 + 1.75], .22, { wall: st, side: dark, pane: black }).rect(m, 0, z0, m.l, z1, -CAP, white).rect(f, 0, z0, CAP, z1, 0, pale);
    for (const w of [f, g, m]) { F.block(w, 0, z0, w.l, z0 + .14, -.06, .05, steel).block(w, 0, z1 - .1, w.l, z1 + .16, -.2, .05, steel, { back: true }); s.rails.push(...w(0, 0).slice(0, 2), ...w(w.l, 0).slice(0, 2), z1, z0); }
    // the storeys: floor, ceiling with lamps, the dark edge of the slab, a wall some way in
    const zone = [mid, q[(i * 3 + 17) % 18], q[i * 3], q[i * 3 + 1], q[i * 3 + 2]], rim = [[1, 2], [2, 3], [3, 4]].map(([j, k]) => frame(zone[j], zone[k]));
    for (let k = 0; k < closed; k++) {
      const [lo, hi] = up[k], on = lightOf(id, i, k), L = LIGHT[on]; F.flat(zone.map((v) => [...v, hi]), L[0], false).flat(zone.map((v) => [...v, lo]), L[1]); for (const r of rim) F.rect(r, 0, hi, r.l, k < 3 ? up[k + 1][0] : z1, 0, dark);
      for (let e = 0; e < 5; e++) for (let d = 0; d < 3; d++) { const u = 1.6 + e * 3.2, v = -1.5 - d * 2.7; if (on !== 1 || rnd(id, i, k, e, d) < .3) F.quad(f(u + .14, hi - .05, v), f(u - .14, hi - .05, v), f(u - .14, hi - .05, v - 1.4), f(u + .14, hi - .05, v - 1.4), L[3]); }
      const u = 1.5 + rnd(id, i, k, 1) * 5, w = 4 + rnd(id, i, k, 2) * 6, d = -5.2 - rnd(id, i, k, 3) * 2; if (rnd(id, i, k, 4) < .75) F.rect(f, u, lo, u + w, hi, d, wall[on][Math.floor(rnd(id, i, k, 5) * 3)]);
      const drop = rnd(id, i, k, 6) < .5 ? Math.floor(rnd(id, i, k, 7) * 7) : -9; for (let e = 0; e < 4; e++) if (rnd(id, i, k, e, 8) < .7 && drop >= 0) F.rect(f, CAP + (drop + e) * PANE + .06, hi - .5 - rnd(id, i, k, drop) * 1.9, CAP + (drop + e + 1) * PANE - .06, hi, -.12, blind[on]);
    }
    if (closed === 4) s.rod(f(i & 1 ? 1.6 : 15, z0 + .3, -1.5), f(8.3, z1 - .5, -1.5), .15, steel, 6, true);
  }
  // dark mirrors below, a deck on top where the next level leaves it open
  s.raw(tris(p, z0), below[0], s.glass); F.flat(p.map((v) => [...v, z0 + .06]), black, false).flat(p.map((v) => [...v, z1]), deck); s.roofs.push(z1, 1, 18, ...p.flat(), 0);
}
const frames = (p) => p.map((a, i) => frame(a, p[(i + 1) % p.length])), tris = (p, z) => { const F = new Front({ raw: (pos) => { F.pos = pos; } }); F.flat(p.map((v) => [...v, z]), below, false).done(); return F.pos; };

// desks with screens along the glass, only there for somebody close by or in the building opposite
function desks(F, s, p, z0, id) {
  for (let i = 0; i < 6; i++) { const f = frame(p[i * 3], p[i * 3 + 1]); for (let k = 0; k < (id === 4 && i === 0 ? 2 : 4); k++) for (let e = 0; e < 5; e++) { if (rnd(id, i, k, e, 11) < .35) continue; const u = 1.9 + e * 3.1, z = z0 + k * FLOOR + (k ? .02 : .28); F.block(f, u, z + .7, u + 1.7, z + .75, -2.6, -1.8, white).block(f, u + .5, z + .85, u + 1.15, z + 1.25, -2.3, -2.26, black, { back: true }).block(f, u + .1, z, u + 1.6, z + .7, -2.55, -2.5, steel, { back: true }); } }
}

function crown(F, s) {
  const p = inset(STARS[1], 1.1), line = [...p, p[0]].map((q) => [...q, TOP + .02]); s.railing(line, 1.1, pale, 2.6);
  const box = (x, y, l, w) => [[x - l / 2, y - w / 2], [x + l / 2, y - w / 2], [x + l / 2, y + w / 2], [x - l / 2, y + w / 2]].map((q) => at_(...q)); F.prism(box(0, 0, 14.4, 10.6), TOP, CROWN - 1.6, plant, deck).prism(box(-1, 0, 8.4, 6), CROWN - 1.6, CROWN, plant, deck); s.roofs.push(CROWN, 1, 4, ...box(0, 0, 14.4, 10.6).flat(), 0);
  // the cradle for cleaning the windows: a rail round the machines and two arms that reach over the edge
  for (const [x, y, a] of [[11, 7.5, .5], [-11.5, -7, 3.6]]) { const [u, v] = at_(x, y), t = A + a, tip = [u + Math.cos(t) * 7, v + Math.sin(t) * 7, TOP + 4.2]; s.box(u, v, TOP + .02, 2.2, 1.6, 1.5, white, t).rod([u, v, TOP + 1.4], [u, v, TOP + 3.4], .22, white, 8).rod([u - Math.cos(t) * 1.6, v - Math.sin(t) * 1.6, TOP + 3.2], tip, .15, white, 6); }
  for (const [x, y, l, w] of [[17, 8, 6, 1.3], [20, 1, 1.3, 5], [-15, -8, 6, 1.3], [-3, 13.4, 7, 1.3], [4, -13, 7, 1.3], [-18, 7, 1.3, 5]]) { const [u, v] = at_(x, y); s.box(u, v, TOP + .02, l, w, .6, stone, A).box(u, v, TOP + .62, l - .2, w - .2, .3, leaf, A); }
}

function base(F, s) {
  const w = frames(BASE), h = (f, u) => s.height(f(u, 0, .4).slice(0, 2)), roof = LOW - .07, foot = 27;
  // two office floors behind the same glass as above
  const offices = (f, id, u0 = 0, u1 = f.l) => {
    pane(s, f, u0, u1, UPPER - .5, roof, UPPER - 2 * FLOOR, u1); F.rect(f, u0, UPPER - .5, u1, UPPER + .02, -.2, dark);
    for (let k = 0; k < 2; k++) { const lo = UPPER + k * FLOOR + .03, hi = lo + FLOOR - .55, L = LIGHT[2 + (id + k) % 2], D = -5.4, q = (u, z, d) => f(u, z, d); F.quad(q(u0, hi, D), q(u1, hi, D), q(u1, hi, -.2), q(u0, hi, -.2), L[0]).quad(q(u0, lo, -.2), q(u1, lo, -.2), q(u1, lo, D), q(u0, lo, D), L[1]).rect(f, u0, lo, u1, hi, D, wall[2][(id + k) % 3]).rect(f, u0, hi, u1, Math.min(hi + .52, roof), -.2, dark); for (const u of [u0 + .4, u1 - .4]) F.quad(q(u, lo, -.2), q(u, lo, D), q(u, hi, D), q(u, hi, -.2), L[2]); for (let u = u0 + 1.6; u < u1 - .5; u += 2.9) for (const d of [-1.4, -3.6]) F.quad(q(u + .14, hi - .05, d), q(u - .14, hi - .05, d), q(u - .14, hi - .05, d - 1.4), q(u + .14, hi - .05, d - 1.4), L[3]); }
  };
  const [north, side, fin, lane, , load, back, back2, back3, south, turn, hall, door, end] = w;
  offices(north, 1); room(F, s, north, .3, north.l - .3, CAFE, UPPER - .5, { kind: 'shop', deep: 4.6, id: 6, doors: [6.9], land: (x, y) => s.height([x, y]) + .07, bar: dark }); offices(lane, 2, 0, lane.l); room(F, s, lane, .3, lane.l - .3, 30.05, UPPER - .5, { deep: 4.6, id: 3, doors: [10], land: (x, y) => s.height([x, y]) + .07, bar: dark }); offices(south, 3); room(F, s, south, .3, south.l - .3, 28.6, UPPER - .5, { deep: 4.6, id: 8, bar: dark });
  for (const f of [north, lane, south]) for (const u of [.06, f.l - .36]) F.block(f, u, foot, u + .3, UPPER - .5, -.3, .04, steel);
  for (const f of [side, turn]) { pane(s, f, 0, f.l, 30.4, roof, UPPER - 2 * FLOOR, 0); F.rect(f, 0, foot, f.l, roof, -.25, black).rect(f, 0, foot, f.l, 30.4, .02, stone); }
  for (const f of [fin, w[4], back, back2, back3, end]) metal(F, f, 0, f.l, foot, roof, UPPER - 2 * FLOOR);
  // the way in for trucks and cars, under the closed wall at the lane
  const [a, b, t] = [2.4, 15.6, 34.2]; F.hole(load, 0, foot, load.l, roof, [a, foot, b, t], 6, { wall: sheet(load, load.l, UPPER - 2 * FLOOR, true), side: stone, pane: dark }); for (const u of [a + .6, a + 4.9, a + 9.2]) F.rect(load, u, foot, u + 3.6, t - .9, -5.92, plant); const lamps = [a + 3, a + 9.6].map((u) => load(u, t - .08, -2.5)); for (const [x, y, z] of lamps) { s.box(x, y, z - .02, 1.4, .16, .06, bulb, load.a); s.lamp(x, y, z, z - s.height([x, y]), { reach: 7, power: .5, glow: false }); }
  // the lobby: 13 m of clear glass towards Homer Street, a dark wall at the back with lamps high up that wash down it, the entrance in a tall frame of pale steel at the side
  const land = (x, y) => s.height([x, y]) + .07, top = LOW - .4, room_ = [[4.3, -14.1], [21.1, -12.2], [21.2, -5], [5.4, -5.2]].map((q) => at_(...q)), rear = frame(at_(21.42, -4.97), at_(5.4, -5.2)), left = frame(at_(5.4, -5.2), at_(3.75, -14.5)), glow = [];
  glassFront(F, s, hall, 0, hall.l, HALL, top + .33, { bay: 1.58, bar: steel, rail: 3.2 }); glassFront(F, s, door, 0, door.l, HALL, top + .33, { bay: 1.5, bar: steel, rail: 3.2, doors: [2.5], land }); for (const f of [hall, door]) { F.rect(f, 0, foot, f.l, HALL - .1, .03, stone); for (let z = HALL + 6.4; z < top; z += 3.2) F.bar(f, 0, z - .04, f.l, z + .04, -.05, .07, steel); }
  F.block(hall, 0, foot, .3, LOW - .1, -.3, .05, steel, { back: true }); F.flat(room_.map((q) => [...q, HALL]), { c: '#8b8175', r: .25, finish: FINISH.slabs }).flat(room_.map((q) => [...q, top]), { c: '#4a4744', r: .9 }, false);
  const lit = { c: '#6b4a2b', r: .7, finish: FINISH.panels, glow: (x, y, z) => .34 * Math.exp((z - top) / 4.2) }; for (const f of [rear, left]) for (let z = HALL; z < top - .1; z += 1.6) F.rect(f, 0, z, f.l, Math.min(top, z + 1.6), 0, lit);
  for (let u = 1.2; u < rear.l; u += 2.3) for (const d of [-1.1, -4.2]) { const [x, y] = rear(u, 0, -d); glow.push([x, y, top - .1]); s.kit.cyl(.13, .13, .06, 10, bulb, x, top - .06, -y); } s.sparks(glow, { c: '#ffdca8', size: .6, power: .6 });
  const put = (x, y, z, l, b, k, st, r = 0) => { const [u, v] = at_(x, y); s.box(u, v, HALL + z, l, b, k, st, A + r); }; put(12.6, -6.9, 0, 5.4, .9, 1.08, wood); put(12.6, -6.9, 1.08, 5.6, 1.06, .06, white); for (const [x, y, r] of [[8, -10.6, 0], [8, -12.4, Math.PI], [16.6, -10.4, 0]]) { put(x, y, .16, 2.3, .85, .28, dark, r); put(x - Math.sin(r) * .34, y + Math.cos(r) * .34, .44, 2.3, .16, .4, dark, r); } put(8, -11.5, 0, 1, .6, .36, wood);
  for (const [u0, u1, z0, z1] of [[1.7, 2.05, foot, 37.6], [5.4, 5.75, foot, 37.6], [1.7, 5.75, 37.6, 38.05]]) F.block(door, u0, z0, u1, z1, .1, 1.5, pale, { back: true }); canopy(F, s, door, 2.05, 5.4, HALL + 2.9, 1.4, pale, { thick: .16, hung: false, lamps: 1.6 });
  F.flat(BASE.map((q) => [...q, roof]), deck);
  for (const f of [door, north, hall, lane, south]) { const n = Math.max(1, Math.round(f.l / 8)); for (let i = 0; i < n; i++) { const [x, y] = f((i + .5) * f.l / n, 0, 1.4), z = f === door || f === hall ? 38 : UPPER - 1; s.lamp(x, y, z, z - s.height([x, y]), { reach: 9, power: .55, glow: false }); } }
}

// Pale granite from sidewalk to sidewalk: the mapped ground dips under the building, so a surface is laid that joins its four edges. Planters with benches towards Homer Street
function plaza(s) {
  const X0 = -26.4, X1 = 29, Y0 = -21.4, Y1 = 20.2, h = (x, y) => s.height(at_(x, y)), mix = (a, b, t) => a + (b - a) * t;
  const lift = (x, y) => { const a = (x - X0) / (X1 - X0), b = (y - Y0) / (Y1 - Y0), z = mix(h(X0, y), h(X1, y), a) + mix(h(x, Y0), h(x, Y1), b) - mix(mix(h(X0, Y0), h(X1, Y0), a), mix(h(X0, Y1), h(X1, Y1), a), b); return Math.max(z, h(x, y)) + (a * (1 - a) * b * (1 - b) < 1e-6 ? .02 : .07); };
  s.run(Array.from({ length: 28 }, (_, i) => Array.from({ length: 22 }, (_, j) => { const x = mix(X0, X1, i / 27), y = mix(Y1, Y0, j / 21); return [...at_(x, y), lift(x, y)]; })), paving, { step: 4 });
  for (const [x, y, l] of [[8, -18, 6], [16.5, -17.4, 6], [-8, -19.6, 7]]) { const z = Math.max(lift(x - l / 2, y), lift(x + l / 2, y)), [u, v] = at_(x, y); s.box(u, v, z - .6, l, 1.6, 1.1, stone, A).box(u, v, z + .47, l - .3, 1.3, .08, earth, A); for (let i = 0; i < l * 3; i++) { const r = .3 + rnd(i, l, x) * .16, [p, q] = at_(x + (i / (l * 3 - 1) - .5) * (l - 1), y + (rnd(i, x) - .5) * .7); s.shrub(p, q, z + .5, r, r * 1.7); s.kit.ball(r * .55, leaf, p, z + .5 + r * .5, -q, 6); } const [m, n] = at_(x, y - 1.15); s.box(m, n, z + .32, l * .6, .5, .08, wood, A); for (const e of [-.24, .24]) { const [o, k] = at_(x + e * l, y - 1.15); s.box(o, k, z - .3, .12, .42, .62, stone, A); } }
}
