// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One word for each visit on how smoothly the ride runs, so that the project knows which devices need help. After a minute or so of riding, or
// when somebody leaves before that, the ride falls into a few coarse steps, and count.js counts that one word like a visit. The word knows
// no person, no exact device and no place in the city. Nothing of it can be seen, and nothing waits for it.
export const STEPS = {
  machine: ['iphone', 'android', 'tablet', 'mac-safari', 'mac-chrome', 'windows-chrome', 'firefox', 'other'],
  speed: ['under-20', '20-35', '35-50', '50-60', 'over-60', 'held-30'],      // usual pictures a second. held-30: the game holds a calm 30 on purpose, see steady.js
  level: ['light', 'middle', 'ultra'],
  stalls: ['few-stalls', 'many-stalls'],
  busy: ['graphics', 'program'],                                             // program: its own work takes more than half of the time for a picture
};
const LEVELS = { phone: 'light', low: 'light', medium: 'middle', high: 'middle', ultra: 'ultra' };
// every word there can be: the counter only answers for words that it is asked for. Only the lightest level ever holds 30
export const words = () => STEPS.machine.flatMap((m) => STEPS.speed.flatMap((s) => STEPS.level.filter((l) => s !== 'held-30' || l === 'light').flatMap((l) => STEPS.stalls.flatMap((h) => STEPS.busy.map((b) => [m, s, l, h, b].join('_'))))));

export function machine({ userAgent: ua = '', maxTouchPoints: touch = 0 } = {}) {
  if (/iPhone|iPod/.test(ua)) return 'iphone'; if (/iPad/.test(ua) || /Macintosh/.test(ua) && touch > 1 || /Android/.test(ua) && !/Mobile/.test(ua)) return 'tablet'; if (/Android/.test(ua)) return 'android';
  if (/Firefox/.test(ua)) return 'firefox'; const chrome = /Chrome/.test(ua); if (/Macintosh/.test(ua)) return chrome ? 'mac-chrome' : 'mac-safari'; return chrome && /Windows/.test(ua) ? 'windows-chrome' : 'other';
}

const CELL = 4, SETTLE = 20000, LONG = 60000, LEAST = 10000, STALL = 40, MANY = 10;      // ms: the steps of the table, the start of a ride that says little, how long to watch, and the least that says something about a level. A stall takes 40 ms more than the usual picture, more than ten a minute are many
export class Smooth {
  constructor(tell, nav = navigator) { this.tell = tell; this.on = machine(nav); this.table = new Uint16Array(1000 / CELL); this.rode = 0; this.fresh(); }
  fresh() { this.table.fill(0); this.n = this.time = this.own = 0; }
  // one picture of the ride: it came ms after the last one, for `own` of them the game itself was at work, and it was drawn with this level
  frame(ms, own, level, held = false) {
    if (!this.tell || !(ms > 0 && ms < 1000) || (this.rode += ms) < SETTLE) return;
    const how = held ? 'held-30' : LEVELS[level]; if (how !== this.how) { this.how = how; this.level = LEVELS[level]; this.fresh(); }      // what another level did says nothing about this one
    this.table[ms / CELL | 0]++; this.n++; this.time += ms; this.own += Math.min(own, ms); if (this.rode >= SETTLE + LONG) this.end();      // a level that lasted a few seconds only is watched on until there is enough
  }
  word() {
    let i = 0, k = this.table[0]; while (k * 2 < this.n) k += this.table[++i]; const usual = (i + .5) * CELL; let late = 0; for (let j = Math.ceil((usual + STALL) / CELL); j < this.table.length; j++) late += this.table[j];
    const speed = this.how === 'held-30' ? this.how : STEPS.speed[usual > 48 ? 0 : usual > 28 ? 1 : usual > 20 ? 2 : usual > 16 ? 3 : 4];
    return [this.on, speed, this.level, STEPS.stalls[+(late > MANY * this.time / 60000)], STEPS.busy[+(this.own / this.n > usual / 2)]].join('_');
  }
  // once for each opened page, also when somebody leaves
  end() { const { tell } = this; if (!tell || this.time < LEAST) return; this.tell = null; tell(this.word()); }
}
