// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// "The" seagull while nobody is it: it hangs out in its place beside the path with a fry. It strolls, stops to look, puts the fry down and
// picks it up again, and now and then runs a little for no reason. It never walks further than `reach` from its place. Go up to it and it greets you: it stays where it is, turns to
// you with small steps and patters its feet, the fry in its bill, and then it settles. Only a bicycle that comes at it fast makes it trot
// aside, and soon it can't be bothered to do that either. It never flies off and never follows you.
// It only moves its entry in the flock: one step of its feet for every bit of way, see world/gait.js. How it is drawn: world/gullview.js.
import { strideLength } from '../world/gait.js';

const { cos, sin, hypot, min, max, abs, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a)), toward = (v, to, most) => v + clamp(to - v, -most, most), ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
export const PACE = { stroll: .42, off: 1.9, dash: 2.5 };       // m/s
const RUSH = 4.6, SOON = 7, SEES = 18;                     // m/s towards it that make it trot off, m within which it does, and m from which it watches you
export const GREETS = 5.5, PARTS = 11;                     // m from which it greets you, and how far you go before it would do so again
const RUNS = 2, CALM = 12;                                 // how often in a row it trots off, and s until it would again

export class Hangout {
  // floor(x, y): the height it can walk on, or null. tip(g): where its bill is
  constructor({ floor, tip, seed = 5 }) { Object.assign(this, { floor, tip, seed }); this.reset(); }
  rnd = () => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  reset() { this.act = 'look'; this.t = 1; this.goal = null; this.fry = null; this.dip = 0; this.tired = 0; this.me = null; this.near = 0; this.face = null; this.idle = this.up = 0; this.glance = 0; this.hello = null; this.spin = 0; }

  // held: you stand so near that you could be it, so it stays where it is, like for everybody who comes near. home: { x, y }, reach: m around it
  step(g, dt, me, home, reach, held) {
    const dx = me.x - g.x, dy = me.y - g.y, d = hypot(dx, dy), you = Math.atan2(dy, dx), out = hypot(g.x - home.x, g.y - home.y), was = this.me || me, mx = me.x - was.x, my = me.y - was.y, went = hypot(mx, my); this.me = { x: me.x, y: me.y };
    this.near = went > 5 ? 0 : ease(this.near, -(mx * dx + my * dy) / (d || 1) / (dt || 1), 6, dt); this.tired = max(0, this.tired - dt / CALM); this.t -= dt;
    if (d > PARTS) this.hello = null; const by = held || d < GREETS + (this.act === 'greet' ? 1.5 : 0);
    if (!held && d < SOON && this.near > RUSH && this.act !== 'off' && this.tired < RUNS - 1) { const side = (this.rnd() - .5) * 1.6; this.tired++; this.go('off', 3.5, this.free(g, you + PI + side, 3 + this.rnd() * 2) || this.free(g, you + PI - side, 3)); }
    else if (by && this.act !== 'off' && !(this.act === 'play' && this.hello && this.t > 0)) { if (this.act !== 'greet') this.go('greet', 9 + this.rnd() * 14); else if (this.t < 0) this.hello?.n < 0 && !this.hello.left ? this.go('play', 3.4) : this.t = 2; }
    else if (d < SOON + 2 && PACE[this.act] && this.act !== 'off') this.go('look', 1);      // somebody is coming
    else if (this.act === 'greet' || this.t < 0) this.next(g, home, reach, out, d < SOON + 2);
    this.play(g, dt); this.walk(g, dt); this.greet(g, dt, you); this.look(g, dt, d, you);
  }
  go(act, t, goal = null) { const way = !PACE[act] || goal; this.act = way ? act : 'look'; this.t = way ? t : .6; this.goal = goal; }
  next(g, home, reach, out, near) {
    const at = { ...home, most: max(reach, out - .5) }, r = this.rnd(), any = () => this.free(g, out > reach * .7 ? Math.atan2(home.y - g.y, home.x - g.x) + (this.rnd() - .5) : g.a + (this.rnd() - .5) * 3, 1.5 + this.rnd() * 4.5, at);
    if (this.act !== 'look') return this.go('look', .8 + this.rnd() * 2.2);
    if (near) return this.go(r < .3 ? 'play' : 'look', r < .3 ? 3.4 : 1 + this.rnd() * 3);
    if (out > reach) return this.go('stroll', 14, any());
    if (r < .42) this.go('stroll', 14, any()); else if (r < .56) this.go('dash', 5, this.free(g, out > reach * .5 ? Math.atan2(home.y - g.y, home.x - g.x) : this.rnd() * 6.3, 5 + this.rnd() * 5, at)); else if (r < .85) this.go('play', 3.4); else this.go('look', 1 + this.rnd() * 4);
  }
  // a place in that direction, and nothing in the way there. at: { x, y, most }, it has to be within `most` metres of that
  free(g, a, d, at) { for (let k = d; k > .8; k -= 1.2) { const x = g.x + cos(a) * k, y = g.y + sin(a) * k; let ok = !at || hypot(x - at.x, y - at.y) <= at.most; for (let s = .4; s < k + .4 && ok; s += .5) ok = this.floor(g.x + cos(a) * s, g.y + sin(a) * s) !== null; if (ok) return [x, y]; } return null; }

  // The fry goes down on the ground, is looked at, and comes up again: before it does anything else, too
  play(g, dt) {
    const wants = this.act === 'play' ? this.t > 2.9 && !this.fry || this.t < .9 && this.t > 0 && this.fry : this.fry; if (wants && !this.dip && g.v < .05) this.dip = .8; if (!this.dip) { g.peck = toward(g.peck, 0, dt * 6); return; }
    const was = this.dip; this.dip = max(0, this.dip - dt); g.peck = toward(g.peck, this.dip > .36 ? 1 : 0, dt * 5); if (was > .36 && this.dip <= .36) { if (this.fry) this.fry = null; else { const p = this.tip(g), z = this.floor(p.x, p.y); this.fry = { ...p, z: (z ?? g.z) + .012 }; } }
  }
  walk(g, dt) {
    let want = 0, aim = g.a; const held = this.fry || this.dip || g.peck > .1; if (this.goal && !held) { const x = this.goal[0] - g.x, y = this.goal[1] - g.y, d = hypot(x, y); if (d < .15 || this.t < 0) { this.goal = null; this.t = min(this.t, 0); } else { aim = Math.atan2(y, x); want = min(PACE[this.act] || PACE.stroll, .25 + d * 1.6); } }
    else if (!held && this.face !== null) { aim = this.face; if (abs(wrap(aim - g.a)) > .5) want = .16; }      // turning round takes a few small steps
    const off = wrap(aim - g.a), fast = g.v > 1; if (want) { g.a = wrap(g.a + clamp(off * 4, -1, 1) * dt * (fast ? 4.5 : 3)); want *= max(want > .2 ? .15 : 1, cos(off)); } g.v = toward(g.v, want, dt * (want > g.v ? this.act === 'off' ? 6 : 3 : 4));
    if (g.v > .001) { const c = cos(g.a), s = sin(g.a), x = g.x + c * g.v * dt, y = g.y + s * g.v * dt, z = this.floor(x + c * .2, y + s * .2) === null ? null : this.floor(x, y); if (z !== null && abs(z - g.z) < .4) { g.x = x; g.y = y; g.z = ease(g.z, z, 18, dt); g.stride = (g.stride + g.v * dt / strideLength(g.v) / g.size) % 1; } else { g.v = 0; this.goal = null; this.face = null; this.t = min(this.t, .3); } }
    g.state = g.v > .02 ? 'walk' : 'stand'; g.legs = g.tread = 1; g.open = toward(g.open, this.act === 'dash' && g.v > 1.6 ? .55 : this.act === 'off' && g.v > 1.2 ? .22 : 0, dt * 2.2); g.vz = g.power = g.bank = 0; g.pitch = ease(g.pitch, 0, 6, dt);
  }
  // On the spot: one foot, the other foot, while it comes round to you. A few rounds of it, each a little different and with a pause
  // in between, then it has said hello and only now and then does it once more
  greet(g, dt, you) {
    const on = this.act === 'greet' && !this.fry && !this.dip && g.peck < .1 && g.v < .03; let to = 0, spin = 0;
    if (on) {
      const H = this.hello ||= { wait: .5 + this.rnd() * .4, left: 0, turn: false, n: 2 + Math.floor(this.rnd() * 3), rate: 2.4, lean: 0 }, off = wrap(you - g.a); H.turn = abs(off) > (H.turn ? .14 : .5);
      if (H.left) { H.left = max(0, H.left - dt); if (!H.left) { H.wait = H.n > 0 ? .6 + this.rnd() * 1.5 : 7 + this.rnd() * 13; H.lean = 0; } }
      else if (!H.turn && (H.wait -= dt) < 0) { H.left = H.n > 0 ? 1.4 + this.rnd() * 1.7 : .8 + this.rnd() * .9; H.n--; H.rate = 2.3 + this.rnd() * .8; H.lean = (this.rnd() - .5) * .55; }
      to = H.left ? 1 : H.turn ? .85 : 0; spin = H.left || H.turn ? clamp(wrap(you + (H.turn ? 0 : H.lean) - g.a) * 3, -1.8, 1.8) : 0; if (to) g.stride = (g.stride + dt * (H.left ? H.rate : 1.9)) % 1;
    }
    this.spin = toward(this.spin, spin, dt * 9); g.patter = toward(g.patter || 0, to, dt * 6); g.a = wrap(g.a + this.spin * dt * min(1, g.patter * 2)); g.bank = .035 * g.patter * sin(g.stride * 2 * PI);
  }
  // Its eye is on you. While it greets you it stands tall
  look(g, dt, d, you) {
    const sees = d < SEES && this.act !== 'dash' && this.act !== 'off', to = wrap(you - g.a); if ((this.glance -= dt) < 0) { this.glance = 1 + this.rnd() * 2.5; this.idle = (this.rnd() - .5) * 2; this.up = this.rnd(); }
    this.face = sees && this.act !== 'play' && this.act !== 'greet' && abs(to) > (this.face === null ? .9 : .4) ? you : null; g.head = toward(g.head, g.peck > .1 || g.v > 1 ? 0 : sees ? clamp(to, -1.1, 1.1) : g.v > .1 ? 0 : this.idle, dt * 4);
    g.neck = ease(g.neck, g.peck > .1 ? .3 : this.act === 'greet' ? g.patter > .5 ? .13 + .13 * sin(g.stride * 2 * PI) : .08 + .3 * this.up * (this.hello?.n < 0) : g.v > 1.6 ? .1 : g.v > .1 ? .35 : d < 9 ? .1 : .2 + .5 * this.up, 4, dt);      // 0 stretched up, 1 drawn in
  }
}
