// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One key for the ways of getting around that are always with you: a tap takes the next one, and as long as it is held the row stays open and
// you choose from it. Letting go takes the marked one, or changes nothing if nobody moved the mark. The ride goes on meanwhile.
import { HOLD } from '../settings.js';
const TURN = .28;                                      // radians that the locked mouse would turn the view, for one step along the row

export class Pick {
  // on: list() of what there is, now() for the one in use, next() for a tap, take(kind), and show(list, mark) or show(null) when it closes
  constructor(on) { this.on = on; this.list = this.t = null; this.mark = this.from = this.way = 0; }
  get open() { return !!this.list; }
  press() { this.t ??= 0; }
  // down: is the key still held
  step(dt, down) {
    if (this.t === null) return; if (!down) return this.let(); if (this.list || (this.t += dt) < HOLD) return;
    this.list = this.on.list(); this.mark = this.from = this.list.indexOf(this.on.now()); this.way = 0; this.on.show(this.list, this.mark);
  }
  let() { const { list, mark, from } = this; this.drop(); if (!list) return this.on.next(); if (mark !== from && this.on.list().includes(list[mark])) this.on.take(list[mark]); }
  drop() { const was = this.list; this.list = this.t = null; if (was) this.on.show(null); }
  to(i) { if (!this.list?.[i] || i === this.mark) return; this.mark = i; this.on.show(this.list, i); }
  move(by) { const n = this.list.length; this.to(this.mark < 0 ? by > 0 ? 0 : n - 1 : (this.mark + by + n) % n); }
  // a click takes it at once, and letting go of the key afterwards does nothing more
  click(i) { this.to(i); this.let(); }
  slide(dx) { this.way += dx; if (Math.abs(this.way) > TURN) { this.move(Math.sign(this.way)); this.way = 0; } }
  // a key that means something else while the row is open. True if it was one of these
  key(c) { if (!this.list) return false; const n = /^Digit([1-9])$/.exec(c); if (c === 'ArrowLeft' || c === 'ArrowRight') this.move(c === 'ArrowLeft' ? -1 : 1); else if (n) this.to(n[1] - 1); else if (c === 'Enter') this.let(); else if (c === 'Escape') this.drop(); else return false; return true; }
}
