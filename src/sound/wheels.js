// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The wheels of the bike and scooter on asphalt and smooth paths: a real recording made on board a bike by Joseph Sardin, CC0, see
// CREDITS.md. It is fetched the first time that ground is ridden on. Until it is there, and where it can't be had, the wheels are silent.
// Another ground gets its recording by a line in WHEELS and a file public/sounds/bike-<ground>.bin, and then loses its line in recipes.js.
import { EXT, bytes } from '../city/format.js';
import { RATE } from './kitchen.js';
import { spare } from './record.js';

const SLOW = 20000, { min, sin } = Math;             // milliseconds a file may take
// how loud the recording is, the brightest it gets, and how loud it is at walking pace and at full speed
export const WHEELS = {
  asphalt: { level: -35, cut: 2600, low: .1, high: .8 },
};

export class Wheels {
  asked = new Set();
  constructor(sound, get = (g) => (spare() ? bytes(`sounds/bike-${g}.${EXT}`, AbortSignal.timeout(SLOW)) : null)) { this.s = sound; this.get = get; }
  async fetch(g) {
    this.asked.add(g);
    try {
      const data = await this.get(g); if (!data) return;
      const d = (await new OfflineAudioContext(1, 1, RATE).decodeAudioData(data)).getChannelData(0), edge = RATE * .1 | 0;      // the ends of an MP3 are not clean, so they go, and the rest is blended into a circle
      this.s.learn(`tyre-${g}`, { bus: 'ride', loop: true, level: WHEELS[g].level, blend: .6, make: () => d.slice(edge, -edge) });
    } catch { /* silence is fine */ }
  }
  // ground: a name in WHEELS or anything else for silence; v: metres a second
  step(ground, v) {
    const s = this.s, k = min(1, v / 14), t = s.c?.currentTime || 0, breath = 1 + .09 * sin(t * .9) + .07 * sin(t * .37 + 2);      // never quite the same twice
    for (const g in WHEELS) {
      const w = WHEELS[g], on = g === ground && v > .3; if (on && !this.asked.has(g)) this.fetch(g);
      s.bed(`tyre-${g}`, on ? min(1, v / 1.5) * (w.low + (w.high - w.low) * k) * breath : 0, { slow: .25, cut: w.cut * (.45 + .55 * k), rate: .88 + .2 * k });
    }
  }
}
