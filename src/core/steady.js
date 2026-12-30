// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keeps the frame rate steady by choosing how many dots the picture is drawn with. A screen shows a new frame only at fixed
// moments, so a frame that is a little too slow costs a whole step (60 a second becomes 30): it pays to stay just inside.
// Nobody can see from the frame time how much room is left once a frame fits, so after a calm while it tries a little more,
// and if that was too much it goes back and waits longer before it tries again. A computer that gets hot is followed down
// and, once it has cooled, up again.
const SMOOTH = .03, LOOK = 45, SOON = 18, CALM = 20, LONGEST = 600, HALF = 1000 / 30, AGAIN = 60;
export const GOAL = 1000 / 60;
// Pictures a second to choose from. `gap` is the least time from one to the next, a little short, so that a tick that comes early still counts: a screen
// shows a picture only at its own ticks, so 60 are every second one of a screen with 120. More than the screen shows nobody can see.
const RATES = { 30: { goal: HALF, gap: HALF }, 60: { goal: GOAL, gap: 14 }, 120: { goal: 1000 / 120, gap: 10 }, max: { goal: GOAL, gap: 0 } };
export const rates = () => [[30, '30'], [60, '60'], [120, '120'], ['auto', 'Auto'], ['max', 'Unlocked']];

// What everybody begins with until the city holds more everywhere: an even 30 pictures a second, because 45 that come unevenly feel like stop and go, and on a computer 900 lines.
// Whatever somebody picks stays. picked: which of the two that was, known since 2026-12-25. Before that both began as Auto, so of what is kept from then only a number was a choice.
export const RATE = 30, LINES = 900;
export function begin({ rate = 'auto', sharp = 0 } = {}, picked = {}, phone = false) { const own = { rate: !!picked.rate || rate !== 'auto', sharp: !!picked.sharp || !!sharp }; return { picked: own, rate: own.rate ? rate : RATE, sharp: own.sharp || phone ? sharp : LINES }; }

// The sharpness to start with: every dot the screen has, up to a number of dots the level can be expected to manage.
export const start = (w, h, screen, most) => Math.min(screen, Math.max(.8, Math.sqrt(most * 1e6 / Math.max(1, w * h))));

// The resolutions to choose from in a window of w by h points: 0 leaves it to the frame rate, 1 is every dot of the screen, any other number
// counts lines along the short side, so that an upright phone and a wide screen mean the same by it. A size is only there if the window has
// more lines than that. `chosen` is always there, also where the window has become smaller since.
const SIZES = [[720, '720p'], [LINES, `${LINES}p`], [1080, '1080p'], [1440, '1440p'], [2160, '4K']];
export const resolutions = (w, h, screen, chosen) => [[0, 'Auto'], ...SIZES.filter(([n]) => n === chosen || n < Math.min(w, h) * screen * .97), [1, 'Native']];
// Until December 2026 it was a part of the sharpest picture, .6 or .8: the size that comes closest
export const named = (v, w, h, screen, most) => { if (!(v > 0 && v < 1)) return v; const all = Math.min(w, h) * screen, at = Math.min(w, h) * Math.min(screen, most) * v, off = ([n]) => Math.abs(Math.log((n === 1 ? all : n) / at)); return resolutions(w, h, screen).slice(1).sort((a, b) => off(a) - off(b))[0][0]; };

export class Steady {
  // cap: the sharpest that makes sense; floor: below this it looks coarse; goal: the frame time to hold, in ms
  set({ cap, floor, at = cap, goal = GOAL }) { this.cap = cap; this.floor = Math.min(floor, cap); this.goal = goal; this.at = Math.min(cap, Math.max(this.floor, at)); this.was = null; this.rest = CALM; this.fresh(); return this.at; }
  fresh() { this.n = 0; this.calm = 0; this.avg = 0; this.long = 0; this.passed = 0; }
  // one frame took ms, and for `own` of them the page itself was at work, say on a part of the city that just arrived. Fewer dots don't help
  // against that, so such a frame says nothing about them, unless it is like that all the time. Returns a new sharpness, 'less' when even the lowest is too slow, 'more' when the highest has long been easy, or nothing.
  // `full`: known from elsewhere that no time is left for more dots, see Pace.between
  frame(ms, own = 0) {
    if (!(ms > 0 && ms < 1500)) return; if (own > this.goal * .5 && ++this.passed * 3 < this.n + 9) return; ms = Math.min(ms, this.goal * 2); this.avg = this.n ? this.avg + (ms - this.avg) * Math.max(SMOOTH, 1 / (this.n + 1)) : ms; this.n++; this.calm += ms / 1000; this.long += ms;
    let over = this.avg / this.goal; if (this.n < (over > 1.3 ? SOON : LOOK)) return;      // far too slow shows at once, a little too slow needs a longer look
    if (over <= 1.12 && this.n >= 240) { const all = this.long / this.n / this.goal; this.n = LOOK; this.passed = 0; this.long = this.avg * LOOK; if (all > 1.045) over = 1.13; }      // a picture missed now and then, for four seconds, is a judder that people see
    if (over > 1.12) {
      if (this.was) { const back = this.was; this.was = null; this.rest = Math.min(LONGEST, this.rest * 2); return this.go(back); }      // the last try was too much
      if (this.at <= this.floor + .005) { this.fresh(); return over > (this.goal >= HALF ? 1.12 : this.floor < this.cap ? 1.5 : 1.25) ? 'less' : undefined; }      // with a fixed sharpness the level is all that can give way, and at 30 nothing slower is even
      return this.go(Math.max(this.floor, this.at * Math.max(.7, Math.min(.95, Math.sqrt(1 / over)))));
    }
    if (over > 1.045) { this.calm = 0; return; }      // a screen with 144 ticks a second shows an even 30 as 28.8, which is 1.042
    if (this.was && this.calm > 8) { this.was = null; this.rest = Math.max(CALM, this.rest / 2); }      // the last try holds
    if (this.full) return; if (this.at < this.cap - .005 && this.calm > this.rest) { const was = this.at, to = this.go(Math.min(this.cap, was * 1.07)); this.was = was; return to; }
    if (this.at >= this.cap - .005 && this.calm > this.rest * 3) { this.calm = 0; return 'more'; }
  }
  go(to) { this.fresh(); return this.at = to; }
}

// Which level to draw with, and how sharp. `levels` lists them from the lightest up, each with `dots`, the millions of dots it
// starts with, and `dpr`, the most that makes sense. Most people have no powerful computer, so Auto begins at `first`, not a heavy one, and moves
// between the lightest and `top`. It goes up only where the next level was tried unseen and holds FINE lines with a quarter of the time to
// spare: before the first picture, and later in a pause or on the map. Down it goes at once. A level somebody chose stays, and only its
// sharpness moves. A level without `dots` starts as sharp as it can be. A resolution somebody chose (`lines`, see above) stays too, whatever the level.
// At 30 more of the time stays free: a ride costs more than the picture that is tried, and a computer without a fan that never rests gets hot, and then slow.
const FINE = 1080, SPARE = .75, COOL = .6, HOPELESS = 400;          // ms
const CLEAR = .75;                                       // where the picture that is tried at the start takes more of the time than this, fewer lines are drawn, then a lighter level: other places take up to twice as long
// Lines that nobody picked and the level give way by one rule, in Pace.settle and Pace.frame: what players notice least goes first. Before the first picture
// nobody sees a change, so there it is the lines. During the ride a softer picture is seen at once and a shorter view hardly, so there the lines go last: only when
// the lightest level was too slow in each of LATE seconds in a row. Whether fewer lines help can't be known beforehand: the processor, the browser or the screen may be
// what holds the pictures back. So it is tried, and the real pictures of TRY seconds are compared with those before: they have to take less than BETTER of the time, more
// than an uneven ride makes of it by chance. Without that proof, or after ENDS ms of riding, the lines are back and stay for the visit.
// A street that is lighter than the one before, or a slow spell that just ended, looks like a gain too: no rule can tell them apart here. Lines that were given up
// come back at most once in a visit, in a pause after a calm minute, unseen like a better level.
const LATE = 5, DRAG = 1.06, TRY = 5, BETTER = .92, ENDS = 15000;
const PROOF = 10, SURE = .85, TICKS = 40;                // seconds of a calm 30 before room for 60 is believed, how many of the pictures have to show it, and how many are looked at
export class Pace {
  // floor: the least dots for a point of the screen. Where a window has lines enough it may be less, down to `least`, but not below 720 lines
  constructor(levels, { first, top = first, floor = .9, least = floor, most = 9, weak = false, store }) { this.weak = weak; this.levels = levels; this.names = Object.keys(levels); this.first = this.names.indexOf(first); this.last = this.top = this.names.indexOf(top); this.floor = floor; this.least = least; this.most = most; this.store = store; this.steady = new Steady(); this.goal = this.best = GOAL; this.wish = false; this.wait = AGAIN; this.held = this.ruled = 0; this.clock = this.attempt = null; this.vain = false; this.proof = PROOF; this.look(); }
  look() { this.seen = this.quick = this.ticks = this.shown = 0; }
  // rate: 'auto', or one of RATES. Only Auto holds a calm 30 by itself or saves power in a window that nobody uses: a number somebody chose stays
  choose(rate) { this.rate = RATES[rate]; this.goal = this.best = this.rate?.goal ?? GOAL; this.back = this.held = 0; this.wait = AGAIN; this.top = this.last; this.tried = -1; }
  get calm() { return this.goal > this.best; }
  // where the sharpness and the level that were found are kept: at 30 a device holds more
  get key() { return this.half ? 'sharp30' : 'sharp'; }
  get kept() { return this.half ? 'level30' : 'level'; }
  get half() { return this.goal === HALF; }      // 30 a second, picked or held
  size(w, h, screen) { this.short = Math.min(w, h); this.screen = screen; return this.lines === 1 ? screen : Math.min(screen, this.lines / this.short); }
  // chosen: 'auto' or a level. Returns the sharpness to begin with
  use(chosen, w, h, screen, at, lines = 0) {
    if (lines !== this.lines) { this.lines = lines; this.goal = this.best; this.top = this.last; this.tried = -1; }      // what was too much before may fit now
    if (chosen !== this.chosen) { this.chosen = chosen; this.goal = this.best; this.top = this.last; const was = this.names.indexOf(this.store?.get(this.kept, '')); this.i = chosen !== 'auto' ? this.names.indexOf(chosen) : was < 0 ? this.first : Math.min(this.top, was); }
    if (this.back && this.calm) { at = this.back; this.back = 0; }
    this.wish = false; this.name = this.names[this.i]; const all = this.size(w, h, screen); if (lines) return this.steady.set({ cap: all, floor: all, goal: this.goal }); const q = this.levels[this.name], cap = Math.min(screen, this.most, q.dpr), fits = q.dots ? start(w, h, cap, q.dots) : cap, was = this.store?.get(this.key, {})[this.name];
    return this.steady.set({ cap, floor: Math.min(this.floor, Math.max(this.least, 720 / this.short)), at: at ?? (was ? Math.min(was, fits * 1.4) : fits), goal: this.goal });
  }
  // another number of lines, that nobody picked. fewer(lines) is told, so that the settings show it. given: how many there were, 0 once they have been tried again
  turn(lines, fewer) { if (lines < this.lines) this.given ??= this.lines; this.clock = this.attempt = null; fewer(lines); return this.use(this.chosen, this.short, this.short, this.screen, undefined, lines); }
  // `time(sharpness)` draws a picture that nobody sees and says how many ms it took. Two sizes tell the fixed part from the part for every
  // dot, and with it how sharp this device can be. A quarter of the time stays free: it gets hot, and other places are heavier.
  // A picture that takes far too long, as without a graphics card, says enough: nobody waits for more of them. `weak`: it is
  // known to have none, otherwise a second one makes sure that nothing else was in the way.
  fits(time) {
    const s = this.steady, was = s.at, best = (at) => { let t = time(at); if (t < 80) t = Math.min(t, time(at), time(at)); return t; }, small = Math.max(s.floor, was * .7); let a = best(was); if (a > HOPELESS && !this.weak) a = Math.min(a, time(was)); if (a > HOPELESS) { this.slow = a; return 0; }
    const b = small < was * .95 ? best(small) : a, dot = Math.max((a - b) / (was * was - small * small || 1), a * .2 / (was * was)), left = this.goal * (this.half ? COOL : SPARE) - Math.max(0, a - dot * was * was);
    this.slow = a - dot * (was * was - s.floor * s.floor); return left > 0 ? Math.sqrt(left / dot) : 0;      // slow: what the coarsest picture takes
  }
  trial(time) { const s = this.steady; if (this.lines || s.cap <= s.floor || !this.levels[this.name].dots) return s.at; const last = this.store?.get(this.key, {})[this.name]; s.at = Math.min(s.cap, last ? last * 1.07 : 9, Math.max(s.floor, this.fits(time))); s.fresh(); return s.at; }
  // While nobody sees it: finds the sharpness, and with Auto the level too. `apply` puts the level of the moment to work. On a phone with a
  // chosen resolution there is no better level and nothing to try. fewer: the resolution is one that nobody picked, see turn().
  settle(time, apply, fewer) {
    if (this.vain) fewer = null;      // tried on the ride, and it did not help
    const s = this.steady, least = SIZES[0][0]; if (this.lines && this.i >= this.top && !fewer) { this.wish = false; return s.at; } this.slow = 0;
    if (fewer && (this.attempt || this.wish && this.given)) { const lines = this.attempt?.lines || this.given; this.given = 0; this.turn(lines, fewer); }      // and now the same question as at the start: are they too many?
    if (fewer && this.lines > least) { this.fits(time); if (this.slow > this.goal * CLEAR) { this.wish = false; this.turn(least, fewer); if (this.slow <= HOPELESS) this.slow = 0; } else if (this.chosen !== 'auto' || this.i >= this.top) return s.at; }
    let at = this.wish ? s.at : this.trial(time); this.wish = false; if (this.chosen !== 'auto') return at; const holds = () => this.lines ? this.fits(time) >= s.cap : at >= Math.min(s.cap, FINE / this.short) - .005, from = this.i;
    if (this.lines && !this.slow) this.fits(time); if (this.i > 0 && this.slow > HOPELESS) { this.top = this.i = 0; apply(); this.store?.set(this.kept, this.names[0]); s.fresh(); return s.at = s.floor; }
    while (this.i > 0 && this.slow > this.goal * (this.half ? CLEAR : 1.5)) { this.top = --this.i; apply(); at = this.trial(time); if (this.lines) this.fits(time); }
    while (this.i < this.top && this.slow <= HOPELESS && holds()) { const was = at; this.i++; apply(); at = this.trial(time); if (holds()) { this.tried = this.i; continue; } this.top = --this.i; apply(); at = s.at = was; }
    if (this.i !== from) this.store?.set(this.kept, this.names[this.i]); s.fresh(); return at;
  }
  // the window has k times as many dots as before, and is w by h now: the same number of them is drawn, so the sharpness changes. A chosen number of lines stays
  view(k, w, h) { const s = this.steady, all = this.size(w, h, this.screen); if (this.lines) s.at = s.cap = s.floor = all; else if (this.levels[this.name].dots) { s.at = Math.min(s.cap, Math.max(s.floor, s.at / Math.sqrt(k))); s.fresh(); } return s.at; }
  // one frame took ms, `own` of them the page's own work: 'level' when a lighter level is to be used, a number for a new sharpness, or nothing.
  // `wish` says that there may be time for a better level: it waits for a moment in which nobody sees it being tried, see settle()
  // Slow pictures may be the fault of another program that needs the graphics card for a while. So a calm 30 is left again after a minute, and
  // if that was too early it waits twice as long before the next try. In the same way a level that was too much may be tried again after ten calm minutes.
  // play: only while somebody really plays and nobody picked the lines, see drag()
  frame(ms, own = 0, play) {
    if (this.calm && ms < 1500) {
      this.held += ms / 1000; const { room } = this;
      if (room || this.held > this.wait && !this.slowScreen) { this.held = 0; if (room) this.proof = Math.min(LONGEST, this.proof * 3); else this.wait = Math.min(LONGEST, this.wait * 2); this.goal = this.best; this.back = this.steady.at; this.look(); return 'level'; }
    }
    this.steady.full = this.half && this.steady.at > FINE / this.short - .005 && !this.slowScreen && !(this.seen >= TICKS / 2 && this.quick > this.seen * SURE); const r = this.steady.frame(ms, own); const lines = this.drag(ms, own, play); if (lines) return lines;
    if (r === undefined) return;
    if (typeof r === 'number') { this.store?.set(this.key, { ...this.store.get(this.key, {}), [this.name]: +r.toFixed(3) }); return r; }
    const fixed = this.chosen !== 'auto'; if (r === 'more') { if (this.calm) return; this.wait = AGAIN; this.proof = PROOF; if (fixed) { this.wish = !!this.given; return; } if (this.i >= this.top && this.top < this.last && (this.held += AGAIN) >= LONGEST) { this.held = 0; this.top++; } this.wish = this.i < this.top || !!this.given; return; }
    if (this.i > 0 && !fixed) { this.i--; this.top = this.i + (this.tried === this.i + 1 ? 0 : 1); this.tried = -1; } else if (!this.rate && this.goal < HALF) { this.goal = HALF; this.held = 0; this.look(); } else return;      // nothing lighter is left: a calm 30 is better than a restless 40
    if (!fixed) this.store?.set(this.kept, this.names[this.i]); return 'level';
  }
  // Gives lines up, looks whether that helped, and if not takes them back: returns the new sharpness, or nothing. play: { fewer } as in settle(), and now in ms.
  // Counted in whole seconds. Hangs, and pictures that waited mostly for the page's own work, are left out. A smooth second, a pause, the map or another tab starts the
  // count before a try anew. A try goes on through all of them, and always ends.
  drag(ms, own, play) {
    const { attempt } = this, least = SIZES[0][0], on = play && (attempt || !this.i && !this.vain && (this.rate || this.half) && this.lines > least && this.short * this.screen > least);      // with Auto a calm 30 comes first
    if (!attempt && (!on || play.now - this.ruled > ms + 250)) this.clock = null; if (play) this.ruled = play.now; if (!on || !(ms > 0)) return;
    const c = this.clock ??= { ms: 0, n: 0, seconds: attempt ? -1 : 0, all: 0, shown: 0 }, over = attempt && (attempt.left -= ms) <= 0; if (ms <= HOPELESS && own <= ms * .5) { c.ms += ms; c.n++; }
    if (!over) {
      if (c.ms < 1000) return; if (!attempt && c.ms / c.n <= this.goal * DRAG) { this.clock = null; return; }
      if (c.seconds++ >= 0) { c.all += c.ms; c.shown += c.n; } c.ms = c.n = 0; if (c.seconds < (attempt ? TRY : LATE)) return;      // the first second of a try belongs to the change itself
    }
    const each = c.all / c.shown; this.clock = null;
    if (!attempt) { const { lines } = this, at = this.turn(least, play.fewer); this.attempt = { each, lines, left: ENDS }; return at; }
    this.attempt = null; if (!over && each < attempt.each * BETTER) return; this.vain = true; return this.turn(attempt.lines, play.fewer);
  }
  // While 30 are shown the screen still ticks 60 times a second, and at the tick between two pictures the card says whether it has already drawn
  // the last one. ready: true or false. If it nearly always has, there is room for 60, and nobody waits a minute for it. Where 30 were picked,
  // it is room for more dots than FINE lines have. null: there was no tick between them, the device itself shows no more than 30, as an iPhone does to save its battery, and trying 60 would only be a stutter.
  between(ready) { if (!this.half) return; this.shown++; if (ready !== null) { this.ticks++; this.seen++; this.quick += ready; } if (this.shown > TICKS) { this.shown /= 2; this.ticks /= 2; } if (this.seen > TICKS) { this.seen /= 2; this.quick /= 2; } }
  get room() { return this.held > this.proof && this.seen >= TICKS / 2 && this.quick > this.seen * SURE; }
  get slowScreen() { return this.shown >= TICKS / 2 && this.ticks < this.shown * .2; }
  // the shortest time between two pictures, in ms. Nothing moves in a pause, and nobody looks closely at a window they are not using
  gap(paused, away) { return paused || this.calm || away && !this.rate ? HALF : this.rate?.gap ?? 0; }
}
