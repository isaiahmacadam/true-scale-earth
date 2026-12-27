// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// While nobody has pressed start: the camera glides slowly past places near the start that look their best, each in its own season
// and at its own hour, and the picture dips to dark in between. The places are the shots of a city that say "title": true (see
// shots.js). A place is shown only once everything around it is there, and nothing is loaded for it: the start comes first.
// Pressing start ends it at once.
import { Shot } from './shots.js';

export const NEAR = 900, FIRST = 5, DIP = .45, SLOW = 2.4, LEAST = 13;      // metres from the start; seconds before the first; to dark or back; how much longer a path takes; seconds a place stays at least
const REST = 2;                                         // seconds until it looks again when no place is ready

export class Tour {
  // shots: the list of the city; from: where the player will start; still: the camera doesn't move; chance: for tests
  constructor(shots, { x, y }, { still = false, chance = Math.random } = {}) {
    this.still = still; this.shot = null; this.left = FIRST; this.t = 0; this.dark = false; this.light = false;
    const all = shots.filter((s) => s.title && s.path).map((s) => new Shot(s)).filter((s) => s.from(x, y) < NEAR); this.next = []; while (all.length) this.next.push(all.splice(Math.floor(chance() * all.length), 1)[0]);
  }
  get stays() { return Math.max(LEAST, this.shot.seconds * SLOW); }
  // Once per step. ready(x, y): whether everything around that place is there. True when another place has come up.
  step(dt, ready) {
    if (!this.next.length) return false; this.left -= dt; this.t += dt; this.dark = this.left < DIP && !!(this.shot || this.up); if (this.left > 0) return false;
    if (!this.up) { this.up = this.next.find((s) => s !== this.shot && ready(...s.points[0])); if (!this.up) { this.left = this.shot && ready(...this.shot.points[0]) ? this.stays : REST; return false; } this.left = DIP; this.dark = true; return false; }
    this.shot = this.up; this.up = null; this.next.push(...this.next.splice(this.next.indexOf(this.shot), 1)); this.t = 0; this.left = this.stays; this.dark = false; return true;
  }
  // the day, the hour and the weather there, or nothing while the start itself is shown
  get when() { const s = this.shot; if (!s) return null; const h = s.hours, k = this.still ? .5 : Math.min(1, this.t / this.stays); return { day: s.days ? s.days[0][1] : s.day, hour: h ? h[0] + (h.at(-1) - h[0]) * k : s.hour, weather: s.weather || 'clear' }; }
  // where the camera is: { at, to, fov }, x east, y north, z up
  get view() { return this.shot && this.shot.view(this.shot.seconds * (this.still ? .5 : this.t / this.stays), this.shot.soft ?? .3); }
}
