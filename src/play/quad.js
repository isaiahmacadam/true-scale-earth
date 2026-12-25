// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How the drone flies, see drone.js: calm between the houses and quicker the higher it is, and it glides to a stop. It knows the city only through
// `space`, as float.js does.
import { Float } from './float.js';

export const SPEED = 9, MORE = .11, MOST = 25, BOOST = 2.2,      // m/s between the houses, more with every metre of height, the most it gets, and how many times faster with Shift
  FOLLOW = .55, SETTLE = .42, CLIMB = .55,                // seconds until it follows a wish and until it hovers again, and how fast it goes up a wall that is in the way, as a share of its speed
  ROOM = 1.2, CEILING = 250;                              // m: how far it stays off the walls, and how high it goes above the ground. From 260 up no cars are drawn

export class Quad extends Float {
  constructor(...from) { super(...from); this.room = ROOM; }
  speed(w, high) { const go = Math.min(MOST, SPEED + high * MORE) * (this.calm ? .6 : 1); return go * (w.swift ? BOOST : 1); }
  soft(w, faster) { return (faster ? FOLLOW : SETTLE) * (this.calm ? 1.5 : 1); }
  climbs() { return CLIMB; }
  step(dt, w) { this.space.top = this.z - this.high() + CEILING; super.step(dt, w); }
}
