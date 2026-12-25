// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Front doors, porches, front stairs, dormers and chimneys of houses. Where the door is comes from the City's address and lot (pipeline/houses.py),
// the kind of porch is a guess that fits the year of the house. Everything is drawn with the walls of the city, in the same order, so
// it costs no order of its own. Loaded after the start, built for the houses around you: fine up to FINE, simple up to FAR. 3D made with: Claude Opus 5.6
import { shingles } from '../city/pitched.js';
import { STYLE, paintOf } from '../city/styles.js';
import { tuck } from '../city/tuck.js';

export const FINE = 110, FAR = 420, CELL = 100;
export const KINDS = ['steps', 'porch', 'half', 'balcony'];     // as PORCHES in pipeline/houses.py
const PAINT = 8, LAMP = 16;                              // flags of a painted part and of a pane, see facade() in core/materials.js
const TRIM = { 0: [[214, 211, 202]], 1: [[222, 217, 202], [230, 227, 218], [206, 196, 170], [74, 84, 72], [226, 222, 212]], 2: [[222, 220, 212], [206, 203, 196]], 3: [[232, 231, 227], [226, 225, 220], [62, 66, 69]] };
const DOORS = [[110, 42, 36], [44, 62, 78], [52, 74, 58], [92, 66, 44], [38, 40, 42], [142, 104, 54], [186, 182, 170], [70, 50, 40]], WOOD = [128, 120, 108], SKIRT = [92, 88, 80], CONCRETE = [158, 155, 148], BRICK = [[122, 86, 74], [134, 100, 84], [108, 82, 74]], DARK = [66, 64, 60];

class Shape {
  constructor(x, y) { this.x = x; this.y = y; this.pos = []; this.nor = []; this.sty = []; this.col = []; this.idx = []; }
  // corners counter-clockwise from outside, [x, y, z] on the map
  face(c, rgb, flags = PAINT, seed = 0, a = 0) {
    const [p, q, r] = c, u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1, k = this.pos.length / 3; n = n.map((e) => e / l * 127);
    for (const [x, y, z] of c) { this.pos.push(x - this.x, z, this.y - y); this.nor.push(n[0], n[2], -n[1], 0); this.sty.push(STYLE.house, flags, seed, 72); this.col.push(...rgb, a); }
    for (let i = 2; i < c.length; i++) this.idx.push(k, k + i - 1, k + i);
  }
  done() { const n = this.pos.length / 3; return { pos: new Float32Array(this.pos), nor: new Int8Array(this.nor), fac: new Uint16Array(n * 4), sty: new Uint8Array(this.sty), col: new Uint8Array(this.col), idx: new Uint32Array(this.idx) }; }
}

// house i of the file, in metres
export function read(d, i) {
  const t = (v) => v / 65535 * Math.PI * 2, [wide, deep, up, wall] = [0, 1, 2, 3].map((k) => d.size[i * 4 + k] / 10), k = d.kind[i], x = d.at[i * 2] / 50, y = d.at[i * 2 + 1] / 50, seed = d.seed[i];
  return { x, y, a: t(d.out[i]), kind: k & 3, age: k >> 2 & 3, roof: k >> 4 & 3, ends: k >> 6, wide, deep, up, wall, shift: d.shift[i] / 20, front: d.front[i] / 100 - 20, eave: d.eave[i] / 100, seed, rgb: [...d.rgb.subarray(i * 3, i * 3 + 3)], trim: d.trim?.[i] || 0, mid: [x + d.mid[i * 2] / 50, y + d.mid[i * 2 + 1] / 50], ridge: t(d.ridge[i]), rise: d.roof[i * 3] / 10, along: d.roof[i * 3 + 1] / 10, run: d.roof[i * 3 + 2] / 10 };
}

// Everything that belongs to house h, into shape s. `ground` gives the height of the land. `solid` collects what one can't walk through.
export function build(s, h, ground, fine, solid = null) {
  const c = Math.cos(h.a), n = Math.sin(h.a), at = (u, o, z) => [h.x - n * u + c * o, h.y + c * u + n * o, z], dice = (k) => ((h.seed * (k * 2 + 7) + k * 7919) % 997) / 997, trim = paintOf(h.trim & 7) || TRIM[h.age][h.seed % TRIM[h.age].length], shingle = shingles(h.seed);
  // a box beside the wall: u along it, o out from it. `but` leaves out faces: b back, t top, u under, l and r the ends, f front
  const box = (u0, u1, o0, o1, z0, z1, rgb, but = 'b', flags) => {
    const q = (...p) => s.face(p, rgb, flags, h.seed & 255);
    if (!but.includes('f')) q(at(u0, o1, z0), at(u1, o1, z0), at(u1, o1, z1), at(u0, o1, z1)); if (!but.includes('b')) q(at(u1, o0, z0), at(u0, o0, z0), at(u0, o0, z1), at(u1, o0, z1));
    if (!but.includes('r')) q(at(u1, o1, z0), at(u1, o0, z0), at(u1, o0, z1), at(u1, o1, z1)); if (!but.includes('l')) q(at(u0, o0, z0), at(u0, o1, z0), at(u0, o1, z1), at(u0, o0, z1));
    if (!but.includes('t')) q(at(u0, o1, z1), at(u1, o1, z1), at(u1, o0, z1), at(u0, o0, z1)); if (!but.includes('u')) q(at(u0, o0, z0), at(u1, o0, z0), at(u1, o1, z0), at(u0, o1, z0));
  };
  const tile = (...p) => s.face(p, shingle, 0, h.seed & 255, 255);
  const F = h.front, foot = ground(...at(0, h.deep + h.up * 1.55, 0)), low = Math.min(foot, F, ground(...at(0, h.deep, 0))) - .3, deck = Math.max(F + h.up, foot + .12), D = h.deep, m = -h.shift, u0 = m - h.wide / 2, u1 = m + h.wide / 2, base = h.age === 1 ? WOOD : CONCRETE;
  // the door in its frame, with a pane, and a lamp beside it
  const door = DOORS[(h.seed >> 3) % DOORS.length], top = deck + 2.08; box(-.62, .62, 0, .05, deck, top + .14, trim, 'bu'); box(-.46, .46, .05, .09, deck, top, door, 'bu'); box(-.27, .27, .09, .1, deck + 1.25, top - .2, DARK, 'btulr', PAINT | LAMP); if (fine) box(.7, .8, 0, .12, deck + 1.65, deck + 1.9, [240, 214, 160], 'b', PAINT | LAMP);
  // the porch floor and what carries it
  box(u0, u1, 0, D, low, deck, h.age === 1 ? SKIRT : base, 'bt'); box(u0 - .06, u1 + .06, 0, D + .06, deck - .1, deck + .02, h.age === 1 ? trim : base, 'b');
  if (solid) { const p = [at(u0, 0), at(u0, D), at(u1, D), at(u1, 0)]; for (let i = 0; i < 3; i++) if (deck - foot > .5) solid.push(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], deck + .9); }
  // the stairs, down to the land
  const drop = deck - foot, steps = Math.max(0, Math.round(drop / .18) - 1), w = h.age === 1 ? .72 : .65, rail = drop > .55;
  for (let i = 1; i <= steps; i++) { const z = deck - drop * i / (steps + 1), o = D + (i - 1) * .28; box(-w, w, o, o + .28, z - drop / (steps + 1) - .05, z, base, 'blru'); }
  const end = D + steps * .28; if (steps) for (const e of [-1, 1]) { const u = e * w, q = [at(u, D, low), at(u, end, low), at(u, end, foot + .15), at(u, D, deck - .02)]; s.face(e > 0 ? [q[1], q[0], q[3], q[2]] : q, base); }
  const bar = (e) => { const u = e * (w + .03), z0 = deck + .92, z1 = foot + .95; for (const side of [-1, 1]) { const k = u + side * .03, q = [at(k, D, z0 - .08), at(k, end, z1 - .08), at(k, end, z1), at(k, D, z0)]; s.face(side > 0 ? [q[1], q[0], q[3], q[2]] : q, trim); } s.face([at(u - .03, D, z0), at(u - .03, end, z1), at(u + .03, end, z1), at(u + .03, D, z0)], trim); box(u - .045, u + .045, end - .09, end, foot - .1, foot + 1, trim, 'u'); };
  if (fine && rail && steps > 1) { bar(1); bar(-1); }
  // a railing from u to v at depth o, or along the depth at u; low walls of boards on some of the old porches
  const boards = h.age === 1 && dice(1) < .4, fence = (a, b, across, floor = deck) => {
    const put = (p, q, z0, z1, rgb, k = .03) => (across === null ? box(p, q, D - .1 - k, D - .1 + k, z0, z1, rgb, 'lru') : box(across - k, across + k, p, q, z0, z1, rgb, 'bfu')); if (b - a < .15) return;
    if (boards) { put(a, b, floor, floor + .8, h.rgb, .06); put(a, b, floor + .8, floor + .88, trim, .09); return; } put(a, b, floor + .84, floor + .92, trim, .04); if (!fine) return; put(a, b, floor + .1, floor + .16, trim); const c = Math.ceil((b - a) / .16); for (let i = 1; i < c; i++) { const p = a + (b - a) * i / c; put(p - .017, p + .017, floor + .16, floor + .84, trim, .017); }
  };
  const under = Math.min(deck + 2.55, F + h.eave - .15), posts = (list, to) => { for (const u of list) { const pier = h.age === 1 && fine; if (pier) box(u - .19, u + .19, D - .36, D + .02, deck, deck + (boards ? .96 : .5), h.rgb, 'u'); const k = h.age === 1 ? .1 : .07; box(u - k, u + k, D - .17 - k, D - .17 + k, deck, to, trim, 'ut'); } };
  if (h.kind === 1 || h.kind === 2) {
    const count = h.wide > 7 ? 4 : h.wide > 4.8 ? 3 : 2, list = Array.from({ length: count }, (_, i) => u0 + .2 + (h.wide - .4) * i / (count - 1)); posts(list, under);
    box(u0 + .05, u1 - .05, D - .3, D - .04, under, under + .24, trim, ''); for (const u of [u0 + .17, u1 - .17]) box(u - .12, u + .12, 0, D - .3, under, under + .24, trim, 'bft');
    fence(u0 + .1, -w - .05, null); fence(w + .05, u1 - .1, null); fence(.02, D - .1, u0 + .1); fence(.02, D - .1, u1 - .1);
    const z = under + .24, e = .32, high = h.kind === 1 ? Math.min(F + h.eave - .02, z + .75) : z; if (h.kind === 1) {      // a roof that leans on the house
      if (high > z + .1) { const a = at(u0 - e, D + e, z), b = at(u1 + e, D + e, z), p = at(u1 + e, 0, high), q = at(u0 - e, 0, high); tile(a, b, p, q); s.face([at(u0 - e, 0, z), at(u1 + e, 0, z), at(u1 + e, D + e, z - .01), at(u0 - e, D + e, z - .01)], trim); s.face([at(u0 - e, D + e, z - .12), at(u1 + e, D + e, z - .12), b, a], trim); s.face([at(u0 - e, 0, z - .12), at(u0 - e, D + e, z - .12), a, q], trim); s.face([at(u1 + e, D + e, z - .12), at(u1 + e, 0, z - .12), p, b], trim); }
      else box(u0 - e, u1 + e, 0, D + e, z, z + .12, trim);
    } else {                                              // a gable of its own to the street
      const g = Math.min(h.wide / 2 * .62, 1.7), k = z + g, l = u0 - e, r = u1 + e, v = z - e * .5; tile(at(l, 0, v), at(l, D + e, v), at(m, D + e, k + .06), at(m, 0, k + .06)); tile(at(r, D + e, v), at(r, 0, v), at(m, 0, k + .06), at(m, D + e, k + .06));
      s.face([at(u0, D - .06, z), at(u1, D - .06, z), at(m, D - .06, k)], paintOf(h.trim >> 3) || h.rgb); s.face([at(l, 0, v - .02), at(r, 0, v - .02), at(r, D + e, v - .02), at(l, D + e, v - .02)], trim);
      for (const [a, b] of [[l, m], [m, r]]) { const z0 = a === l ? v : k + .06, z1 = a === l ? k + .06 : v; s.face([at(a, D + e, z0 - .2), at(b, D + e, z1 - .2), at(b, D + e, z1), at(a, D + e, z0)], trim); }
    }
  } else if (h.kind === 3) {                              // a balcony along the front, above the door
    const z = F + Math.min(h.eave - 2.5, 3.05); box(u0, u1, 0, D, z - .2, z, trim, 'b'); posts([u0 + .1, u1 - .1], z - .2); fence(u0 + .06, u1 - .06, null, z); fence(.02, D - .1, u0 + .06, z); fence(.02, D - .1, u1 - .06, z);
    box(-1, 1, 0, .05, z, z + 2.1, trim, 'bu'); box(-.9, .9, .05, .06, z + .05, z + 2, DARK, 'btulr', PAINT | LAMP);
  } else {                                                // a small roof over the door
    const z = Math.min(top + .3, F + h.eave - .1), w = Math.min(h.wide / 2, 1.05), d = Math.min(D, 1.1); if (dice(2) < .5 && h.age !== 2 && z + .6 < F + h.eave) { const k = z + .55; tile(at(-w, 0, z), at(-w, d, z), at(0, d, k), at(0, 0, k)); tile(at(w, d, z), at(w, 0, z), at(0, 0, k), at(0, d, k)); s.face([at(-w, d - .02, z), at(w, d - .02, z), at(0, d - .02, k)], trim); s.face([at(-w, 0, z), at(w, 0, z), at(w, d, z), at(-w, d, z)], trim); }
    else box(-w, w, 0, d, z, z + .14, trim); if (fine && rail) { fence(.02, D - .1, u0 + .06); fence(.02, D - .1, u1 - .06); }
  }
  if (h.roof && h.rise) crown(s, h, dice, shingle, trim, fine);
}

// what stands on the roof: dormers on a slope that looks at the street, a window in a gable that does, and a chimney
function crown(s, h, dice, shingle, trim, fine) {
  const c = Math.cos(h.ridge), n = Math.sin(h.ridge), F = h.front + h.eave, k = h.rise / (h.roof === 2 ? Math.min(h.run, h.along) : h.run), at = (p, t, z) => [h.mid[0] + c * p - n * t, h.mid[1] + n * p + c * t, z], ox = Math.cos(h.a), oy = Math.sin(h.a), side = -n * ox + c * oy;
  const quad = (rgb, ...p) => s.face(p, rgb, PAINT, h.seed & 255), tile = (...p) => s.face(p, shingle, 0, h.seed & 255, 255), top = F + h.rise + .12;
  if (h.age === 1 && Math.abs(side) > .8 && h.rise > 1.9 && h.run > 2.6 && h.along > 2.6) {
    const e = Math.sign(side), two = h.along > 5.2 && dice(3) < .5, w = two ? .8 : 1.05 + dice(4) * .5, t1 = h.run * .72, z0 = top - k * t1, tall = Math.min(1.55, h.rise * .72 - .25), z1 = z0 + tall, gable = dice(5) < .6, peak = gable ? Math.min(z1 + w * .55, top - .06) : z1 + .22;
    for (const p of two ? [-h.along * .42, h.along * .42] : [0]) {
      const q = (u, t, z) => at(p + u * e, t * e, z), back = (z) => Math.max(0, (top - z) / k), v = .22, rgb = paintOf(h.trim >> 3) || h.rgb; if (tall < .8) continue;      // u to the left as seen from the street, t down the slope
      quad(rgb, q(w, t1, z0 - .1), q(-w, t1, z0 - .1), q(-w, t1, z1), q(w, t1, z1)); quad(rgb, q(-w, t1, z0), q(-w, back(z1), z1), q(-w, t1, z1)); quad(rgb, q(w, back(z1), z1), q(w, t1, z0), q(w, t1, z1));
      const a = w * .72, y0 = z0 + .3, y1 = z1 - .12; quad(trim, q(a, t1 + .03, y0), q(-a, t1 + .03, y0), q(-a, t1 + .03, y1), q(a, t1 + .03, y1)); for (const [l, r] of [[a - .09, .05], [-.05, -a + .09]]) s.face([q(l, t1 + .05, y0 + .09), q(r, t1 + .05, y0 + .09), q(r, t1 + .05, y1 - .09), q(l, t1 + .05, y1 - .09)], DARK, PAINT | LAMP, h.seed & 255);
      const W = w + v, T = t1 + v; if (gable) { quad(rgb, q(w, t1, z1), q(-w, t1, z1), q(0, t1, peak)); tile(q(W, back(z1), z1 - .04), q(W, T, z1 - .04), q(0, T, peak + .05), q(0, back(peak), peak + .05)); tile(q(-W, T, z1 - .04), q(-W, back(z1), z1 - .04), q(0, back(peak), peak + .05), q(0, T, peak + .05)); for (const f of [1, -1]) { const l = [q(W * f, T, z1 - .16), q(0, T, peak - .1), q(0, T, peak + .05), q(W * f, T, z1 - .04)]; quad(trim, ...(f > 0 ? l : l.reverse())); } }
      else { const up = Math.min(peak + .3, top - .05); tile(q(W, T, z1), q(-W, T, z1), q(-W, back(up), up), q(W, back(up), up)); quad(trim, q(W, T, z1 - .16), q(-W, T, z1 - .16), q(-W, T, z1), q(W, T, z1)); for (const f of [1, -1]) { const l = [q(w * f, back(z1), z1), q(w * f, t1, z1), q(w * f, back(up), up)]; quad(rgb, ...(f > 0 ? l : l.reverse())); } }
    }
  }
  if (h.roof === 1 && h.rise > 1.7) for (const e of [1, -1]) {      // windows under the gables, where the wall is flat
    if (!(h.ends & (e > 0 ? 1 : 2))) continue;
    const a = h.rise > 2.6 ? .75 : .45, z = F + h.rise * .2, y = z + Math.min(1.25, h.rise * .5); if (y > F + h.rise * (1 - (a + .2) / h.run)) continue;
    const f = (l, r, b, t, d, rgb, g) => { const o = (h.along + d) * e, q = [at(o, l * e, b), at(o, r * e, b), at(o, r * e, t), at(o, l * e, t)]; s.face(q, rgb, g, h.seed & 255); };
    f(-a - .11, a + .11, z - .11, y + .13, .04, trim, PAINT); if (a > .5) { f(-a, -.05, z, y, .06, DARK, PAINT | LAMP); f(.05, a, z, y, .06, DARK, PAINT | LAMP); } else f(-a, a, z, y, .06, DARK, PAINT | LAMP);
  }
  if (h.age !== 3 && dice(6) < (h.age === 1 ? .75 : .4) && h.along > 2) {
    const p = (h.roof === 2 ? Math.max(0, h.along - h.run) : h.along - .8) * (dice(7) < .5 ? -.75 : .75), t = h.run * (dice(8) - .5) * .5, z0 = top - k * (Math.abs(t) + .5), z1 = top + .55 + dice(9) * .5, b = BRICK[h.seed % 3], w = .32, d = .46;
    const r = [[-w, -d], [w, -d], [w, d], [-w, d]]; r.forEach((a, i) => { const b_ = r[(i + 1) % 4]; quad(b, at(p + a[0], t + a[1], z0), at(p + b_[0], t + b_[1], z0), at(p + b_[0], t + b_[1], z1), at(p + a[0], t + a[1], z1)); }); quad(CONCRETE, ...r.map(([a, q]) => at(p + a, t + q, z1)));
  }
}

export class Porches {
  constructor(city, terrain, d) {
    this.city = city; this.terrain = terrain; this.d = d; this.reach = 1; this.cells = new Map(); this.at = [1e9, 0, 0];
    for (let i = 2; i < d.at.length; i++) d.at[i] += d.at[i - 2];   // the file gives each door from the one before it
    for (let i = 0; i < d.kind.length; i++) { const x = Math.floor(d.at[i * 2] / 50 / CELL), y = Math.floor(d.at[i * 2 + 1] / 50 / CELL), k = `${x},${y}`; let c = this.cells.get(k); if (!c) this.cells.set(k, c = { x: x * CELL, y: y * CELL, list: [], level: 0, id: `porch${k}` }); c.list.push(i); }
  }
  // one cell a frame at most, the nearest first
  update(x, y, up) {
    if (Math.hypot(x - this.at[0], y - this.at[1], up - this.at[2]) < 4 && !this.left) return; this.at = [x, y, up]; let next = null, near = 1e9; this.left = 0;
    for (const c of this.cells.values()) {
      const h = CELL / 2, d = Math.hypot(Math.max(0, Math.abs(x - c.x - h) - h), Math.max(0, Math.abs(y - c.y - h) - h), up - this.floor(c)), far = FAR * this.reach, fine = FINE * this.reach, want = d < fine + (c.level === 2 ? 25 : 0) ? 2 : d < far + (c.level ? 40 : 0) ? 1 : 0;
      if (want === c.level) continue; if (!want) { this.drop(c); c.level = 0; continue; } this.left++; if (d < near) { near = d; next = [c, want]; }
    }
    if (next) this.fill(...next);
  }
  all(x, y, up) { do this.update(x, y, up); while (this.left); }      // at once, for pictures and checks
  floor(c) { return c.z ??= this.terrain.ground(c.x + CELL / 2, c.y + CELL / 2); }
  fill(c, level) {
    const s = new Shape(c.x, c.y), walls = [], ground = (x, y) => this.terrain.ground(x, y); for (const i of c.list) build(s, read(this.d, i), ground, level === 2, c.keys ? null : walls);
    const was = c.piece; c.piece = this.city.facades.add(tuck(s.done()), c.x, c.y); was?.remove(); c.level = level; if (walls.length) c.keys = this.city.addWalls(new Float32Array(walls), c.id, 0);
  }
  drop(c) { c.piece?.remove(); c.piece = null; if (c.keys) this.city.dropWalls(c.keys, c.id); c.keys = null; }
}
export { Shape };
