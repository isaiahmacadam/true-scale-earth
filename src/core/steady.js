// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keeps the frame rate steady by choosing how many dots the picture is drawn with. A screen shows a new frame only at fixed
// moments, so a frame that is a little too slow costs a whole step (60 a second becomes 30): it pays to stay just inside.
// Nobody can see from the frame time how much room is left once a frame fits, so after a calm while it tries a little more,
// and if that was too much it goes back and waits longer before it tries again. A computer that gets hot is followed down
// and, once it has cooled, up again.
const SMOOTH = .03, LOOK = 45, CALM = 20, LONGEST = 600, HALF = 1000 / 30;
export const GOAL = 1000 / 60;

// The sharpness to start with: every dot the screen has, up to a number of dots the level can be expected to manage.
export const start = (w, h, screen, most) => Math.min(screen, Math.max(.8, Math.sqrt(most * 1e6 / Math.max(1, w * h))));

export class Steady {
  // cap: the sharpest that makes sense; floor: below this it looks coarse; goal: the frame time to hold, in ms
  set({ cap, floor, at = cap, goal = GOAL }) { this.cap = cap; this.floor = Math.min(floor, cap); this.goal = goal; this.at = Math.min(cap, Math.max(this.floor, at)); this.was = null; this.rest = CALM; this.fresh(); return this.at; }
  fresh() { this.n = 0; this.calm = 0; this.avg = 0; }
  // one frame took ms. Returns a new sharpness, 'less' when even the lowest is too slow, 'more' when the highest has long been easy, or nothing
  frame(ms) {
    if (!(ms > 0 && ms < 1500)) return; ms = Math.min(ms, this.goal * 2); this.avg = this.n ? this.avg + (ms - this.avg) * Math.max(SMOOTH, 1 / (this.n + 1)) : ms; this.n++; this.calm += ms / 1000; if (this.n < LOOK) return;
    const over = this.avg / this.goal;
    if (over > 1.12) {
      if (this.was) { const back = this.was; this.was = null; this.rest = Math.min(LONGEST, this.rest * 2); return this.go(back); }      // the last try was too much
      if (this.at <= this.floor + .005) { this.n = 0; this.calm = 0; return over > (this.floor < this.cap ? 1.5 : 1.25) ? 'less' : undefined; }      // with a fixed sharpness the level is all that can give way
      return this.go(Math.max(this.floor, this.at * Math.max(.82, Math.min(.95, Math.sqrt(1 / over)))));
    }
    if (over > 1.04) { this.calm = 0; return; }
    if (this.was && this.calm > 8) { this.was = null; this.rest = Math.max(CALM, this.rest / 2); }      // the last try holds
    if (this.at < this.cap - .005 && this.calm > this.rest) { const was = this.at, to = this.go(Math.min(this.cap, was * 1.07)); this.was = was; return to; }
    if (this.at >= this.cap - .005 && this.calm > this.rest * 3) { this.calm = 0; return 'more'; }
  }
  go(to) { this.fresh(); return this.at = to; }
}

// Which level to draw with, and how sharp. `levels` lists them from the lightest up, each with `dots`, the millions of dots it
// starts with, and `dpr`, the most that makes sense. Auto moves between `from` the lightest and `top`; a level somebody chose stays,
// and only its sharpness moves. A level without `dots` starts as sharp as it can be. A resolution somebody chose stays too: `share` is
// the part of the sharpest that this screen and device can take, whatever the level, and 0 leaves it to the frame rate.
export class Pace {
  constructor(levels, { first, floor = .9, most = 9, store }) { this.levels = levels; this.names = Object.keys(levels); this.top = this.first = this.names.indexOf(first); this.floor = floor; this.most = most; this.store = store; this.steady = new Steady(); this.goal = GOAL; }
  // chosen: 'auto' or a level. Returns the sharpness to begin with
  use(chosen, w, h, screen, at, share = 0) {
    if (share !== this.share) { this.share = share; this.goal = GOAL; this.top = this.first; this.tried = -1; }      // what was too much before may fit now
    if (chosen !== this.chosen) { this.chosen = chosen; this.goal = GOAL; this.top = this.first; const last = this.names.indexOf(this.store?.get('level', '')); this.i = chosen !== 'auto' ? this.names.indexOf(chosen) : last < 0 ? this.top : Math.min(this.top, last); }
    this.name = this.names[this.i]; const most = Math.min(screen, this.most); if (share) return this.steady.set({ cap: most * share, floor: most * share, goal: this.goal }); const q = this.levels[this.name], cap = Math.min(most, q.dpr), fits = q.dots ? start(w, h, cap, q.dots) : cap, was = this.store?.get('sharp', {})[this.name];
    return this.steady.set({ cap, floor: this.floor, at: at ?? (was ? Math.min(was, fits * 1.4) : fits), goal: this.goal });
  }
  // one frame took ms: 'level' when another level is to be used, a number for a new sharpness, or nothing
  frame(ms) {
    const r = this.steady.frame(ms); if (r === undefined) return;
    if (typeof r === 'number') { this.store?.set('sharp', { ...this.store.get('sharp', {}), [this.name]: +r.toFixed(3) }); return r; }
    if (this.chosen !== 'auto') return;
    if (r === 'less') { if (this.i > 0) { this.i--; this.top = this.i + (this.tried === this.i + 1 ? 0 : 1); this.tried = -1; } else if (this.goal < HALF) this.goal = HALF; else return; }      // nothing lighter is left: a calm 30 is better than a restless 40
    else if (this.goal > GOAL) { return; } else if (this.i < this.top) this.tried = ++this.i; else return;
    this.store?.set('level', this.names[this.i]); return 'level';
  }
  // the shortest time between two pictures, in ms. Nothing moves in a pause, and nobody looks closely at a window they are not using
  gap(paused, away) { return paused || away || this.goal > GOAL ? HALF : 0; }
}
