// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplanes that lie at the docks. Any of them can be boarded: you walk up to it, get in, and it is the one you fly, in its
// own colour. Its place stays empty until you bring it back to a dock, or leave it somewhere for long enough. Meanwhile another
// plane lies ready at the berth, so there is always one to come back to.
const REACH = 9.5, HOME = 45, WING = 8.6, RUN = 170, GONE = 150;      // m: how near you stand to board, how near its place counts as back, half a wing, free water ahead, how far away the berth fills again
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Planes {
  // `ride` is the plane that flies; `paint` gives it a colour. Planes come in with add(), each { x, y, a, r, h, tone, show(on) }.
  // After a reload `rider.took` says whose place is empty.
  constructor(rider, ride) { this.r = rider; this.ride = ride; this.list = []; this.spare = null; this.own = ride?.tone; rider.planes = this; }
  // the one that flies, when it comes later than the others
  fly(ride) { this.ride = ride; this.own = ride.tone; this.sync(); }
  add(planes, spare) { for (const p of planes) { this.list.push(p); p.on = true; p.mark = this.r.sky.stamp(p.x, p.y, p.r, p.h); if (this.r.took && dist({ x: this.r.took[0], y: this.r.took[1] }, p) < 1) this.r.tail = p; } if (spare) { this.spare = spare; spare.on = true; this.show(spare, false); } this.sync(); return this; }
  show(p, on) { if (p.on === on) return; p.on = on; p.show(on); if (on) p.mark = this.r.sky.stamp(p.x, p.y, p.r, p.h); else if (p.mark) p.mark = this.r.sky.unstamp(p.mark); }

  // the parked plane you stand beside, on the dock and not on the quay above it
  near(r = this.r) { let best = null, d = REACH; for (const p of this.list) if (p.on && this.reach(p, r) && dist(p, r) < d) { d = dist(p, r); best = p; } return best; }
  // is somebody at a place near enough to get into it?
  reach(p, at) { return at.z <= this.r.sky.sea + 2.5 && dist(p, at) < REACH; }
  // is the one being flown back at its own place, and nearer to it than to the berth?
  home(r = this.r) { const p = r.tail; return p && dist(p, r) < HOME && !(r.berth && dist(r.berth, r) < dist(p, r)) ? p : null; }

  // Where a plane is pushed off to: beside its place, clear of the row, with open water ahead of it. As close as that is possible.
  cast(p) {
    const { sky } = this.r, clear = (x, y, wing) => { const w = sky.water(x, y); return w !== null && sky.top(x, y) < w + (wing ? 2.4 : .5) && (wing || !sky.dock(x, y)); }; let best = null;
    this.show(p, false); for (let d = 0; d <= 44; d += 2) for (const a of [p.a, p.a + Math.PI]) for (const s of d ? [1, -1] : [1]) {
      const c = Math.cos(a), n = Math.sin(a), x = p.x - n * d * s, y = p.y + c * d * s; let run = -6; for (; run < RUN; run += 2) { let ok = true; for (let o = -WING; ok && o <= WING; o += WING / 5) ok = clear(x + c * run - n * o, y + n * run + c * o, Math.abs(o) > 3); if (!ok) break; }
      if (run >= RUN) return { x, y, a }; if (run > 6 && (!best || run > best.run + 25)) best = { x, y, a, run };
    }
    return best || p;
  }

  // Everything where it belongs: called when something changed and a few times a second. Whatever nobody uses is at its place.
  sync() {
    const r = this.r, away = !r.walk && !!r.spec?.leave, b = r.berth; if (!away && !r.moored) r.tail = null; for (const p of this.list) this.show(p, p !== r.tail);
    const at = away ? r : r.moored; if (this.spare && b) { if (r.tail) this.show(this.spare, true); else if (!at || at === b) this.show(this.spare, false); else if (dist(at, b) > GONE) this.show(this.spare, true); }
    const tone = r.tail?.tone || this.own; if (this.ride?.paint && tone !== this.tone) this.ride.paint(this.tone = tone);
  }
}
