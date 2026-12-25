// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How the drone flies, see drone.js: as fast between the houses as high above them, a little slower on its way up and fastest on its way down,
// and it glides to a stop. High up the wind of the city takes hold of it. It knows the city only through `space`, as float.js does.
import { Float } from './float.js';

export const SPEED = 12.5, BOOST = 100 / 45, UP = .1, DOWN = .15,      // m/s straight ahead, 45 km/h, how many times faster with Shift, 100 km/h, and what a climb takes off that and a descent adds to it
  FOLLOW = .55, SETTLE = .42, CLIMB = .55,                // seconds until it follows a wish and until it hovers again, and how fast it goes up a wall that is in the way, as a share of its speed
  ROOM = 1.2, CEILING = 250;                              // m: how far it stays off the walls, and how high it goes above the ground. From 260 up no cars are drawn
const LOW = 12, HIGH = 160, CARRY = .15, SWAY = .11, NOD = .0005;      // m: from where on the wind is felt, and from where on fully; the shares of the wind that carry it along and rock it to and fro; and radians that the view swings with every m/s
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Quad extends Float {
  constructor(...from) { super(...from); this.room = ROOM; this.t = this.nod = 0; }
  // All of it along the way it goes, so that climbing and flying ahead never add up. At 45 degrees both count in full, straight down is as fast as straight ahead
  speed(w) { const all = Math.hypot(w.ahead, w.side, w.up), s = all ? w.up / all : 0, k = s > 0 ? 1 - UP * Math.min(1, s * Math.SQRT2) : 1 - 2 * DOWN * s * Math.sqrt(1 - s * s); return SPEED * (w.swift ? BOOST : 1) * k * (this.calm ? .6 : 1); }
  soft(w, faster) { return (faster ? FOLLOW : SETTLE) * (this.calm ? 1.5 : 1); }
  climbs() { return CLIMB; }
  // Real ones hold their place in the wind and only rock a little; on the way it pushes them. to: m/s towards east, north and up, as wished.
  // With the steady camera there is none of it
  air(to, dt) {
    const { wind } = this.space, h = clamp((this.high() - LOW) / (HIGH - LOW), 0, 1); if (!wind || this.calm || !h) return; this.t += dt; const { t } = this, q = wind.at(this.x, this.y, this.z, this.blown ||= {}), k = h * h * (3 - 2 * h) * q.v, c = Math.cos(wind.toward), s = Math.sin(wind.toward);
    const go = CARRY * k * Math.min(1, Math.hypot(...to) / SPEED), side = SWAY * k * (q.side + .3 * Math.sin(t * .67)), along = go + SWAY * k * .25 * Math.sin(t * .43 + 1); to[0] += along * c - side * s; to[1] += along * s + side * c; to[2] += SWAY * k * .5 * (q.up + .3 * Math.sin(t * .53 + 2));
    const nod = NOD * k * Math.sin(t * .59 + 3); this.a += nod - this.nod; this.nod = nod;
  }
  step(dt, w) { this.space.top = this.z - this.high() + CEILING; super.step(dt, w); }
}
