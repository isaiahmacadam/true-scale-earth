// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sitting down: on foot beside a bench or a beach log you sit, look around, and stand up again with the first step. Taking in
// the view (quiet.js) starts and ends it, so there is no key of its own. The way down and up is short, soft and level, and with
// "Steady camera" it is a single step.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (t) => t * t * t * (t * (t * 6 - 15) + 10), { cos, sin, hypot, min, max, abs } = Math;
// object kind -> height of the seat, half the length on which people sit (the boards of a bench go on past its legs), and for a bench how far ahead of the middle the seat ends, how far behind it the back begins, how much that leans and how high it goes above the seat; the others are logs that you sit across, facing the lower side.
// These are the numbers of what is drawn, and tests/person-seat.test.js compares them.
export const SEATS = { 0: [.43, .85, { front: .215, back: .16, tilt: .18, tall: .36 }], 29: [.44, .85, { back: .19, tilt: .22, tall: .41 }], 43: [.44, .85, { back: .236, tilt: .3, tall: .41 }], 31: [.63, 1.5], 32: [.60, 2.3], 33: [.56, 3.2] };
export const REACH = 2.5, EYES = 1.66, SITTING = .77;      // metres: how near a seat must be; the eyes above the ground, and above the seat
const TIME = 1.1, SIDE = 2.0, ROOM = .75;                  // seconds; how far you can look round, in radians; between two people

export const BENCH = { front: .24, fall: 0 }, LOG = { front: .24, fall: .09 };      // m: how far the seat goes on in front of whoever sits there, how much lower a round log is by then
// What can stand before a seat, where the legs go: object kind -> half its depth and half its length between the ground and the knees, in metres, as it is drawn
// (tests/legroom.test.js compares them). Some benches of the map stand right behind a low wall, and some logs behind a boulder or a bench: nobody sits there
export const IN_WAY = { 0: [.21, 1.22], 1: [.2, .2], 2: [.3, .3], 3: [1.1, 1.95], 4: [.05, .4], 5: [1.15, 3.35], 6: [.25, .3], 7: [.07, .07], 8: [.12, .12], 9: [.15, .15], 10: [.15, .15], 11: [.12, .12], 12: [.55, .6], 13: [.15, .15], 14: [.5, .5], 15: [.05, .05], 16: [.1, 1.05], 17: [.05, 1.05], 18: [.05, 1.05], 19: [.05, 1], 20: [.3, 1], 21: [.21, 1.01], 22: [.17, .17], 23: [.12, .12], 24: [.07, .07], 25: [.05, .05], 26: [.25, .25], 27: [.1, 1.2], 28: [.1, .1], 29: [.28, .9], 30: [.3, 1], 34: [.6, .45], 35: [1, .8], 36: [1.75, 1.3], 37: [.85, .75], 38: [.2, .2], 39: [.65, .65], 40: [.07, .07], 41: [.3, 1.1], 42: [.05, .05], 43: [.3, .87], 44: [.5, .45], 45: [.1, .1], 46: [.1, .1] };
const LEGS = [.32, .75], RISE = .2, KNEES = .5, SOLE = .05, REAR = -.15, WALL = .23, TRUNK = .06, known = new WeakMap();      // from where to where before the middle of a seat; how much higher than the bench the ground under the shoes may be; the height of the knees; a wall higher than this is no longer under the shoes; from where on a wall runs through the body and not behind it; half the depth of a low wall by the water, the widest of the lines; and of a trunk, in radii of its crown
export const SHOES = [.4, .45, .5, .55, .6, .65, .7, .75, .8, .85, .9], ASIDE = .2;      // m: where the shoes can be before somebody who sits, from the heels to the toes of tall people on ground that rises, and how far to each side
// is there room for legs before the seat `s`, the object at `i` of the list `o`? Each seat is looked at once
function legroom(s, o, i, terrain) {
  let list = known.get(o); if (!list) known.set(o, list = new Map()); if (list.has(i)) return list.get(i);
  const c = cos(s.a), n = sin(s.a), m = (LEGS[0] + LEGS[1]) / 2, x = s.x + c * m, y = s.y + n * m, d = (LEGS[1] - LEGS[0]) / 2, w = s.half - .2; let free = [-1, -.5, 0, .5, 1].every((k) => { const v = k * (s.half - .4 + ASIDE); return SHOES.every((u) => terrain.surface(s.x + c * u - n * v, s.y + n * u + c * v, s.z + .45) < s.z + RISE); });
  for (let j = 0; free && j < o.length; j += 5) {
    const q = IN_WAY[o[j + 4]]; if (!q || j === i || abs(o[j + 2] - s.z) > .6) continue; const X = o[j] - x, Y = o[j + 1] - y; if (hypot(X, Y) > w + hypot(q[0], q[1]) + d) continue;
    const e = cos(o[j + 3]), f = sin(o[j + 3]), p = abs(c * e + n * f), r = abs(n * e - c * f);      // two boxes on the ground touch if they do so seen along each of their sides
    free = abs(X * c + Y * n) > d + q[0] * p + q[1] * r || abs(Y * c - X * n) > w + q[0] * r + q[1] * p || abs(X * e + Y * f) > q[0] + d * p + w * r || abs(Y * e - X * f) > q[1] + d * r + w * p;
  } list.set(i, free); return free;
}
// The walls of houses and landmarks, the low walls and railings that are lines of the map, and the trees. They are asked anew each time: a landmark or the tile next to it may come later than the seat. A log has such a line of its own, through its middle.
// The low wall round somebody who sits on this very seat (life/manners.js) doesn't count: the rest of their bench stays free
function open(s, city, trees = []) {
  const c = cos(s.a), n = sin(s.a), w = s.half - .2; for (let i = 0; i < trees.length; i += 6) { const X = trees[i] - s.x, Y = trees[i + 1] - s.y, u = X * c + Y * n, e = trees[i + 4] * TRUNK; if (u > REAR - e && u < LEGS[1] + e && abs(Y * c - X * n) < w + e && abs(trees[i + 2] - s.z) < .6) return false; }
  for (const q of city.wallsNear?.(s.x, s.y) || []) {
    if (q.kind === 3 || q.id?.key === s.key || q.top < s.z + SOLE || q.bot > s.z + KNEES || s.log && hypot(q.ax + q.bx - 2 * s.x, q.ay + q.by - 2 * s.y) < .2) continue; const e = q.kind === 2 ? WALL : 0, X = q.ax - s.x, Y = q.ay - s.y, dx = q.bx - q.ax, dy = q.by - q.ay; let from = 0, to = 1;      // the part of the line that lies in the box where the legs are, and the body too if it is clearly higher than the seat: a log that goes on where this one ends is not in the way
    for (const [p, d, lo, hi] of [[X * c + Y * n, dx * c + dy * n, q.top > s.z + s.high + .1 ? REAR : LEGS[0] - e, LEGS[1] + e], [Y * c - X * n, dy * c - dx * n, -w - e, w + e]]) { if (abs(d) < 1e-9) { if (p < lo || p > hi) to = -1; continue; } const a = (lo - p) / d, b = (hi - p) / d; from = max(from, min(a, b)); to = min(to, max(a, b)); }
    if (from < to) return false;
  } return true;
}
// The seats among the objects near a point, as { x, y, z, a, high, half }: on the ground, facing a, with room for legs.
export function seatsNear(city, terrain, x, y, r) {
  const out = []; for (const t of city.near(x, y, r + 4)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) {
    const s = SEATS[o[i + 4]]; if (!s || hypot(o[i] - x, o[i + 1] - y) > r + s[1]) continue; let a = o[i + 3]; const c = cos(a) * 7, d = sin(a) * 7;
    if (!s[2] && terrain.ground(o[i] - c, o[i + 1] - d) < terrain.ground(o[i] + c, o[i + 1] + d)) a = wrap(a + Math.PI); const b = { x: o[i], y: o[i + 1], z: o[i + 2], a, high: s[0], half: s[1], log: !s[2], ...(s[2] ? { ...BENCH, ...s[2] } : LOG), key: `${o[i].toFixed(1)},${o[i + 1].toFixed(1)}` }; if (legroom(b, o, i, terrain) && open(b, city, t.trees)) out.push(b);
  } return out;
}
// A point on a seat, k metres along it.
export const along = (s, k) => [s.x - sin(s.a) * k, s.y + cos(s.a) * k];

// `extra` holds the seats of an open room (world/rooms.js). They also say where you stand once you get up: `up`.
export class Seats {
  constructor(rider, city, terrain) { Object.assign(this, { rider, city, terrain }); this.on = null; this.taken = () => []; this.extra = []; this.wait = 0; this.close = null; }
  // the best free place within reach, or null. taken(seat): how far along the seat others sit
  find() {
    const r = this.rider; let best = null, least = REACH; if (this.on || r.air) return null;
    for (const s of [...seatsNear(this.city, this.terrain, r.x, r.y, REACH), ...this.extra]) {
      if (abs(s.z - r.z) > .7) continue; const own = (r.y - s.y) * cos(s.a) - (r.x - s.x) * sin(s.a), end = s.half - .4, others = this.taken(s);
      for (const k of [max(-end, min(end, own)), 0, -end, end]) { if (others.some((o) => abs(o - k) < ROOM)) continue; const [x, y] = along(s, k), d = hypot(x - r.x, y - r.y); if (d < least && this.clear(s, x, y)) { least = d; best = { ...s, x, y, k }; } break; }
    } return best;
  }
  // is there room for the feet in front of it?
  clear(s, x, y) { const [px, py] = this.rider.collide(...(s.up || [x + cos(s.a) * .95, y + sin(s.a) * .95]), .3); return hypot(px, py) < .1; }
  // looks around four times a second: is there a seat to offer?
  look(dt) { if ((this.wait -= dt) > 0) return this.close; this.wait = .25; const r = this.rider; return this.close = r.walk && abs(r.v) < 1.2 ? this.find() : null; }
  sit(s, steady) { const r = this.rider; this.on = { s, to: 1, t: steady ? 1 : 0, steady, from: [r.x, r.y, r.a], up: s.up || [s.x + cos(s.a) * .95, s.y + sin(s.a) * .95] }; r.v = r.wx = r.wy = 0; this.close = null; this.pose(); }
  rise() { const o = this.on; if (!o || !o.to) return; o.to = 0; o.t = o.steady ? 1 : 0; o.from = [this.rider.x, this.rider.y, this.rider.a]; o.low = this.rider.low; }
  // once a frame instead of rider.update
  step(dt) {
    const r = this.rider, o = this.on; if (hypot(r.x - o.x, r.y - o.y) > .5) { this.end(); return; }       // you were taken somewhere else
    if (!r.walk) { [r.x, r.y] = o.up; this.end(); return; } o.t = min(1, o.t + dt / TIME); this.pose(); if (!o.to && o.t === 1) this.end();
  }
  end() { this.rider.low = 0; this.on = null; }
  // on your feet before the seat at once: a race begins somewhere else
  stand() { if (!this.on) return; const r = this.rider; if (r.walk) [r.x, r.y] = this.on.up; this.end(); }
  pose() {
    const r = this.rider, o = this.on, s = o.s, t = soft(o.t), [x, y] = o.to ? [s.x, s.y] : o.up, low = EYES - s.high - SITTING; r.v = 0; r.x = o.x = o.from[0] + (x - o.from[0]) * t; r.y = o.y = o.from[1] + (y - o.from[1]) * t;
    r.low = o.to ? low * t : o.low * (1 - t); if (o.to) { if (!o.there) { r.a = wrap(o.from[2] + wrap(s.a - o.from[2]) * t); o.there = o.t === 1; } else { const d = wrap(r.a - s.a); if (abs(d) > SIDE) r.a = wrap(s.a + Math.sign(d) * SIDE); } }
  }
}
