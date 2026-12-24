// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Why fly? The gull may come down on whatever goes its way: the roof of a bus, a ferry, the float of a seaplane that taxis out.
// For wings.js these are perches like a lamp, only that they move. While it sits there, or comes in to land, it is carried along,
// and turned with the thing. It costs nobody anything: nothing brakes for it, and nobody on board minds.
import { BUS, CAR_TOP } from '../world/cars.js';
import { hitches, where } from '../world/hitch.js';

const { cos, sin, hypot, min, max, abs } = Math, wrap = (a) => Math.atan2(sin(a), cos(a));
const ROOFS = { [BUS]: [[4.3, 0], [0, 0]] };           // what drives on the street: metres forward and to the left on its roof
const TOO_FAST = 15;                                    // m/s: a seaplane that takes off leaves its guest behind

class Seat {
  constructor(thing, i) { this.t = thing; this.i = i; this.ride = thing.kind; this.o = {}; this.read(); }
  read() { const { b } = this.t; return this.t.off?.() || (this.ride === 'seaplane' && b.v > TOO_FAST) ? null : where(this.t, this.i, this.o); }
  at() { return this.read(); }
  get x() { return this.o.x ?? 1e9; } get y() { return this.o.y ?? 1e9; } get z() { return this.o.z ?? 1e9; }
  get v() { return abs(this.t.b.v || 0); }
}

export class Rides {
  // cars(): what drives around here, life/traffic.js. more: other things to sit on, see world/hitch.js
  constructor({ cars = () => [], more = hitches } = {}) { this.cars = cars; this.more = more; this.known = new WeakMap(); this.on = null; this.t = 0; }
  seats(thing) { const l = this.known.get(thing.b); if (l) return l; const n = thing.seats.map((_, i) => new Seat(thing, i)); this.known.set(thing.b, n); return n; }
  // the perches within reach that go somewhere
  spots(r, reach = 11) {
    const l = [], see = (thing) => { if (hypot(thing.b.x - r.x, thing.b.y - r.y) > reach + 13) return; for (const s of this.seats(thing)) if (s.read() && hypot(s.x - r.x, s.y - r.y) < reach) l.push(s); };
    for (const v of this.cars()) { const roof = ROOFS[v.kind]; if (roof && !v.gone && !v.lost) see(v.thing ||= { b: v, kind: 'bus', tip: () => v.tilt, off: () => !this.cars().includes(v), seats: roof.map(([x, y]) => [x, y, CAR_TOP[v.kind] + .01]) }); } for (const t of this.more) see(t); return l;
  }
  // before it moves by itself: along with what it sits on, or is about to
  step(dt, r) {
    const f = r.fl, p = f.perch?.ride ? f.perch : f.aim?.ride ? f.aim : null, was = this.p;
    if (was && was !== p && this.on === was && f.up) { r.v = max(r.v, min(13, was.v)); }                 // jumping off keeps the speed
    if (this.on && this.on !== f.perch) this.on.t.b.guest = false; this.on = f.perch?.ride ? p : null; this.t = this.on ? this.t + dt : 0; this.p = p; if (!p) return;
    if (this.on) this.on.t.b.guest = true; const at = p.read(); if (!at) return; if (p === was) { const x = at.x - this.x, y = at.y - this.y; if (hypot(x, y) < 3) { if (!this.on) { r.x += x; r.y += y; r.z += at.z - this.z; } r.a = wrap(r.a + wrap(at.yaw - this.yaw)); } } this.x = at.x; this.y = at.y; this.z = at.z; this.yaw = at.yaw;
  }
  // tall, chest out, and a look down to either side at everybody who has to walk
  bearing(g) { if (this.t < 1.5) return; const k = min(1, (this.t - 1.5) / 1.2), s = sin(this.t * .7), look = Math.sign(s) * min(1, abs(s) * 2.2) * .62; g.head += (look - g.head) * k; g.neck += (.12 - g.neck) * k; g.pitch += (.13 - g.pitch) * k; }
}

// what the mind can do with it (mind.js): wait for one that stands or goes slowly, sit there for a while, and get off
export const riding = (rides, FAR = 230) => ({ weight: 2.6, most: 95,
  when: (m, r, f) => { const l = rides.spots(r, 60).filter((p) => p.v < 6 && p !== f.perch && !m.lunch.quiet?.(p.x, p.y) && r.sky.top(p.x, p.y) < p.z + 1.5 && !r.sky.deck(p.x, p.y)); return l.length && { p: m.pick(l), for: m.rnd(20, 45) }; },
  step(m, r, f, dt, d) { if (f.up) { if (d.sat || d.p.v > 9) return true; m.onto(r, f, d.p); return false; } if (f.perch !== d.p) { m.off(); return true; } d.sat = (d.sat || 0) + dt; m.stay(r, f, dt, ['look', 'preen', 'look']); if (d.sat < d.for && hypot(m.here[0] - r.x, m.here[1] - r.y) < FAR) return false; m.off(); return false; } });
