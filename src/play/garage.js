// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every way of getting around, taken from the vehicle list, with walking first. Switching brings the next one to you at once:
// it appears under you and keeps your speed, up to what it can do. Stepping off leaves it standing where you stopped.
import { VEHICLES } from './vehicles.js';
import { FOOT } from '../settings.js';

const AWAY = 240;                                      // s, how long a vehicle waits where you left it
const ROUND = 10;                                      // s, how long after a press the next one goes on with the same round
const RUN = FOOT.run.boost / 3.6;                      // m/s, the fastest a runner carries over
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Why the drone can't take off here, in a few words, or nothing
export function grounded({ rider: r, rooms, garage }) {
  if (rooms?.inside || rooms?.whole?.here) return 'Go outside first, then the drone can take off';
  if (!r.walk && r.spec.move) return `Leave the ${garage.label(garage.last).toLowerCase()} first, then the drone can take off`;
  if (r.swims) return 'Get out of the water first, then the drone can take off';
  return r.lift?.b ? 'Go ashore first, then the drone can take off' : '';
}

export class Garage {
  // rides: a model with pose(rider, dt) and display(...) for each entry of the vehicle list
  constructor(rides, rider, kind) { this.rides = rides; this.rider = rider; this.list = ['walk', ...Object.keys(VEHICLES).filter((k) => rides[k])]; this.last = this.land = this.list.includes(kind) && kind !== 'walk' && !VEHICLES[kind].fits ? kind : this.list[1]; this.show(this.last); rider.spec = VEHICLES[this.last]; this.passed = new Set(); this.until = 0; }

  // one that comes later
  join(kind, ride) { this.rides[kind] = ride; this.list = ['walk', ...Object.keys(VEHICLES).filter((k) => this.rides[k])]; }

  get now() { return this.rider.walk ? 'walk' : this.last; }
  get ride() { return this.rides[this.last]; }
  label(k) { return k === 'walk' ? 'Walk' : k === 'drone' ? 'Drone' : VEHICLES[k].label; }
  show(kind) { for (const k in this.rides) this.rides[k].g.visible = k === kind || !!this.rides[k].stays; }

  // What can be used right here. The drone comes last: it is no ride, so `now` stays what you come back to. flies: whether it can take off here,
  // up: whether it is in the air, flown: whether it was the last thing picked
  fitting() { const l = this.list.filter((k) => k === 'walk' || k === this.now || !VEHICLES[k].fits || VEHICLES[k].fits(this.rider)); return this.flies?.() ? [...l, 'drone'] : l; }
  // Something that is only offered here, for as long as you stand beside it. F is there for the bike.
  offer() { if (!this.rider.walk && this.rider.spec.fits) return null; const k = this.list.find((k) => VEHICLES[k]?.fits?.(this.rider)); if (!k) this.passed.clear(); return k || null; }
  clock() { return performance.now() / 1000; }
  // The next one: what is offered here comes first. Back from the drone you are where you were before, and the round goes on from there, not up again. waits: while the drone
  // charges it is passed over. passed: what this round has been in. A press would board the same one again and again, and nothing behind it in the row would ever come, so the
  // round leaves it out until it is over, nobody has pressed for a while, or you have walked away from it
  coming() {
    if (this.clock() > this.until) this.passed.clear(); const here = this.offer(), l = this.fitting().filter((k) => k === 'drone' ? !this.flown && !this.waits?.() : !this.passed.has(k));
    return here && l.find((k) => VEHICLES[k]?.fits) || l[(l.indexOf(this.now) + 1) % l.length];
  }
  next() { const from = this.now, k = this.use(this.coming()); if (k !== from && VEHICLES[from]?.fits) this.passed.add(from); else if (k === 'walk') this.passed.clear(); this.until = this.clock() + ROUND; return k; }

  use(kind) {
    const r = this.rider; this.flown = false; if (kind !== 'walk' && VEHICLES[kind].fits && !VEHICLES[kind].fits(r)) kind = this.land; if (kind === this.now) return kind;
    const from = r.walk ? null : r.spec; if (from?.leave) { if (!from.leave(r)) return this.now; this.settle(this.last); }      // it can't be left just anywhere
    if (kind !== 'walk' && VEHICLES[kind].board) { if (!from) r.wx = r.wy = 0; r.spec = VEHICLES[this.last = kind]; r.spec.board(r); this.show(kind); return kind; }
    if (kind !== 'walk') this.land = kind;
    if (kind === 'walk') {
      const v = clamp(r.v, -RUN, RUN); if (from.leave) { this.last = this.land; r.spec = VEHICLES[this.land]; } else { this.park(); this.aside(); } r.walk = true; r.wx = Math.cos(r.a) * v; r.wy = Math.sin(r.a) * v; r.lean = r.steer = 0;
    } else {
      const v = r.walk ? (r.wx || 0) * Math.cos(r.a) + (r.wy || 0) * Math.sin(r.a) : r.v; r.walk = false; r.spec = VEHICLES[kind]; r.v = clamp(v, -r.spec.reverse, r.limit / 3.6); r.steer = 0; this.last = kind; this.show(kind);
    }
    return kind;
  }

  // the places of what stands in the city: at home, or where it was left
  settle(kind) { const q = this.rider.stall(kind), at = q.left || q.home, ride = this.rides[kind]; if (at && ride?.moor) ride.moor(at, at.z ?? this.rider.sky.sea); }
  settleAll() { for (const k of this.list) if (this.rides[k]?.moor && (this.rider.walk || this.last !== k)) this.settle(k); }

  // What was left at another shore goes back to its own place after a while, once nobody is near.
  tidy(dt) {
    const r = this.rider; this.idle ||= {}; for (const k of this.list) {
      if (!this.rides[k]?.moor) continue; const q = r.stall(k), m = q.left; if (!m || (!r.walk && this.last === k)) { this.idle[k] = 0; continue; } this.idle[k] = (this.idle[k] || 0) + dt; if (!m.gone && (this.idle[k] < AWAY || Math.hypot(m.x - r.x, m.y - r.y) < 250)) continue; this.idle[k] = 0; q.left = null; this.settle(k);
    }
  }
  // out of something that was left behind, for a trip across the map
  quit() { const r = this.rider; if (r.walk || !r.spec.leave) return; const k = this.last; r.stall(k).left = null; this.last = this.land; r.spec = VEHICLES[this.land]; r.lean = r.pitch = 0; this.settle(k); this.show(this.land); }

  // on its kickstand, leaning a little, on whatever slope is there
  park() {
    const { x, y, a, t, floor } = this.rider, c = Math.cos(a) * .5, s = Math.sin(a) * .5, up = (k) => t.surface(x + c * k, y + s * k, floor + .6);
    this.ride.pose({ x, y, z: up(0), a, lean: -.1, pitch: Math.atan2(up(1) - up(-1), 1), steer: .35, v: 0, parked: true }, 0);
  }
  // the walker stands to the left of the ride, or to its right if something is in the way there
  aside() {
    const r = this.rider, c = Math.cos(r.a), s = Math.sin(r.a);
    for (const o of [.75, -.75]) { const x = r.x - s * o, y = r.y + c * o, z = r.t.surface(x, y, r.floor + .6); if (Math.abs(z - r.floor) < .5 && !r.city.atWall?.(x, y, Math.max(r.feet(), z)) && Math.hypot(...r.collide(x, y, .34)) < .05) { r.x = x; r.y = y; return; } }
  }
}
