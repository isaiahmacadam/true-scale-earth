// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sitting down: on foot beside a bench or a beach log you sit, look around, and stand up again with the first step. Taking in
// the view (quiet.js) starts and ends it, so there is no key of its own. The way down and up is short, soft and level, and with
// "Steady camera" it is a single step.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (t) => t * t * t * (t * (t * 6 - 15) + 10), { cos, sin, hypot, min, max, abs } = Math;
// object kind -> height of the seat, half its length, and whether it has a back; the others are logs that you sit across, facing the lower side.
// These are the numbers of what is drawn, and tests/person-seat.test.js compares them.
export const SEATS = { 0: [.47, .85, true], 29: [.47, .85, true], 43: [.44, .85, true], 31: [.63, 1.5], 32: [.60, 2.3], 33: [.56, 3.2] };
export const REACH = 2.5, EYES = 1.66, SITTING = .77;      // metres: how near a seat must be; the eyes above the ground, and above the seat
const TIME = 1.1, SIDE = 2.0, ROOM = .75;                  // seconds; how far you can look round, in radians; between two people

const BENCH = { front: .24, fall: 0, back: .25 }, LOG = { front: .24, fall: .09 };      // m: how far the seat goes on in front of whoever sits there, how much lower a round log is by then, and how far behind them the back begins
// The seats among the objects near a point, as { x, y, z, a, high, half }: on the ground, facing a.
export function seatsNear(city, terrain, x, y, r) {
  const out = []; for (const t of city.near(x, y, r + 4)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) {
    const s = SEATS[o[i + 4]]; if (!s || hypot(o[i] - x, o[i + 1] - y) > r + s[1]) continue; let a = o[i + 3]; const c = cos(a) * 7, d = sin(a) * 7;
    if (!s[2] && terrain.ground(o[i] - c, o[i + 1] - d) < terrain.ground(o[i] + c, o[i + 1] + d)) a = wrap(a + Math.PI); out.push({ x: o[i], y: o[i + 1], z: o[i + 2], a, high: s[0], half: s[1], log: !s[2], ...(s[2] ? BENCH : LOG), key: `${o[i].toFixed(1)},${o[i + 1].toFixed(1)}` });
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
  pose() {
    const r = this.rider, o = this.on, s = o.s, t = soft(o.t), [x, y] = o.to ? [s.x, s.y] : o.up, low = EYES - s.high - SITTING; r.v = 0; r.x = o.x = o.from[0] + (x - o.from[0]) * t; r.y = o.y = o.from[1] + (y - o.from[1]) * t;
    r.low = o.to ? low * t : o.low * (1 - t); if (o.to) { if (!o.there) { r.a = wrap(o.from[2] + wrap(s.a - o.from[2]) * t); o.there = o.t === 1; } else { const d = wrap(r.a - s.a); if (abs(d) > SIDE) r.a = wrap(s.a + Math.sign(d) * SIDE); } }
  }
}
