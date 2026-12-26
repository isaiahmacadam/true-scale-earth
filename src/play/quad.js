// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How the drone flies, see drone.js: as fast between the houses as high above them, a little slower on its way up and fastest on its way down,
// and it glides to a stop. High up the wind of the city takes hold of it, and on windy days gusts push it off its way for a moment. The view leans
// with all of that. It knows the city only through `space`, as float.js does, and what else stands or drives there through space.meets, see meets.js.
import { Float } from './float.js';

export const SPEED = 12.5, BOOST = 100 / 45, UP = .1, DOWN = .15,      // m/s straight ahead, 45 km/h, how many times faster with Shift, 100 km/h, and what a climb takes off that and a descent adds to it
  FOLLOW = .55, SETTLE = .42, CLIMB = .55,                // seconds until it follows a wish and until it hovers again, and how fast it goes up a wall that is in the way, as a share of its speed
  ROOM = 1.2, CEILING = 250;                              // m: how far it stays off the walls, and how high it goes above the ground. From 260 up no cars are drawn
const LOW = 12, HIGH = 160, FULL = 90, CARRY = .2, SWAY = .11, NOD = .0005,       // m: from where on the wind is felt, from where on fully, and from where on gusts are; the shares of the wind that carry it along and rock it to and fro; and radians that the view swings with every m/s
  FRESH = [6, 11], SHOVE = .55, PUSH = 1.3, BACK = 3, REST = [4, 9];    // gusts: from which wind on, in m/s, and from which on fully; the share of the wind they push with; seconds of a push, of the way back, and until the next one
const LEAN = .008, FIGHT = .005, HOLD = .0013, SIDE = .8, MOST = .09, PAST = .9, BEAT = 3;      // radians the view leans for every m/s it is faster than a moment ago, for every m/s the wind pushes it, and for every m/s it flies through the air; how much of that sideways; at most, 5 degrees; how long the moment is, in seconds; and how quick the lean follows, in radians a second
const THICK = .55, QUICK = .22, SHAPE = .75, FEET = .3, GIVES = 9;        // how much slower it is between leaves; seconds until it follows when something drives towards it; m that it stays off the thin parts of landmarks, and above and below it; and m/s with which it gives way to what runs into it all the same
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wave = (t) => Math.sin(Math.PI * t) ** 2, any = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export class Quad extends Float {
  constructor(...from) { super(...from); this.room = ROOM; this.t = this.nod = this.gusts = 0; this.since = PUSH + BACK; this.pushed = [0, 0]; this.breeze = [0, 0]; this.shove = 0; this.was = [0, 0]; this.rate = [0, 0]; this.leaf = this.rises = this.one = this.way = 0; }
  // All of it along the way it goes, so that climbing and flying ahead never add up. At 45 degrees both count in full, straight down is as fast as straight ahead
  speed(w) { const all = Math.hypot(w.ahead, w.side, w.up), s = all ? w.up / all : 0, k = s > 0 ? 1 - UP * Math.min(1, s * Math.SQRT2) : 1 - 2 * DOWN * s * Math.sqrt(1 - s * s); return SPEED * (w.swift ? BOOST : 1) * k * (this.calm ? .6 : 1) * (1 - THICK * this.leaf); }
  soft(w, faster) { return this.rises ? QUICK : (faster ? FOLLOW : SETTLE) * (this.calm ? 1.5 : 1); }
  climbs(w) { return w.ahead || w.side ? CLIMB : 0; }      // not when only the wind presses it against a wall
  // Real ones hold their place in the wind and only rock a little; on the way it pushes them. to: m/s towards east, north and up, as wished.
  // With the steady camera there is none of it
  air(to, dt) {
    if (this.rises) to[2] = Math.max(to[2], this.rises); if (this.calm) return; const { wind } = this.space, x = to[0], y = to[1], h = smooth(LOW, HIGH, this.high()), soft = 1 - Math.exp(-dt / FOLLOW); this.breeze.fill(0); this.shove = 0;
    if (wind && h) {
      this.t += dt; const { t } = this, q = wind.at(this.x, this.y, this.z, this.blown ||= {}), k = h * q.v, c = Math.cos(wind.toward), s = Math.sin(wind.toward), blast = q.v * smooth(...FRESH, q.v) * smooth(LOW, FULL, this.high());
      const go = CARRY * k * Math.min(1, Math.hypot(...to) / SPEED), side = SWAY * k * (q.side + .3 * Math.sin(t * .67)), along = go + SWAY * k * .25 * Math.sin(t * .43 + 1); to[0] += along * c - side * s; to[1] += along * s + side * c; to[2] += SWAY * k * .5 * (q.up + .3 * Math.sin(t * .53 + 2));
      const nod = NOD * k * Math.sin(t * .59 + 3); this.a += nod - this.nod; this.nod = nod;
      const g = this.shove = SHOVE * blast * this.gust(dt), way = wind.toward + 1.6 * (any(this.gusts) - .5); to[0] += g * Math.cos(way); to[1] += g * Math.sin(way); to[2] += g * .8 * (any(this.gusts + .5) - .5); this.breeze[0] = blast * c; this.breeze[1] = blast * s;
    }
    this.pushed[0] += (to[0] - x - this.pushed[0]) * soft; this.pushed[1] += (to[1] - y - this.pushed[1]) * soft;
  }
  // One gust after the other, each from a little elsewhere and as strong as it likes: 0 to 1 while it wins, then below 0 until the drone is back where it was
  gust(dt) { this.since += dt; const { since: t, gusts: n } = this; if (t > PUSH + BACK + REST[0] + (REST[1] - REST[0]) * any(n + .25)) { this.since = 0; this.gusts++; } return t < PUSH ? this.force() * wave(t / PUSH) : t < PUSH + BACK ? -this.force() * PUSH / BACK * wave((t - PUSH) / BACK) : 0; }
  force() { return .45 + .55 * any(this.gusts + .75); }
  // the steady camera, switched on or off on the way: no more wind and gusts, and the view goes back to level softly
  steady(on) { if (on === this.calm) return; this.calm = on; this.pushed.fill(0); this.breeze.fill(0); this.shove = 0; this.was = [this.v[0], this.v[1]]; }
  step(dt, w) {
    const { meets } = this.space; if (meets) { meets.look(this, dt); this.rises = meets.rise(this, FEET); this.leaf += (meets.leaf(this.x, this.y, this.z) - this.leaf) * (1 - Math.exp(-dt / .3)); }
    this.space.top = this.z - this.high() + CEILING; super.step(dt, w); if (meets) this.yields(meets, dt); if (!this.calm || this.lean || this.bank) this.tilt(dt);
  }
  // ---- what stands and drives in the city, see meets.js. Whatever it is, the drone may always move out of it, never further in
  go(dx, dy, dz) {
    const { meets } = this.space; this.one = Math.hypot(dx, dy); this.way = Math.hypot(dx, dy, dz); super.go(dx, dy, dz); if (!meets) return; const o = [this.x, this.y, this.z]; if (!meets.shell(o, SHAPE)) return;
    const x = o[0] - this.x, y = o[1] - this.y, z = o[2] - this.z, far = Math.hypot(x, y, z), k = Math.min(1, 1.5 * Math.hypot(this.one, dz) / (far || 1)); this.shift(x * k, y * k, z * k); const into = (this.v[0] * x + this.v[1] * y + this.v[2] * z) / (far * far || 1); if (into < 0) { this.v[0] -= into * x; this.v[1] -= into * y; this.v[2] -= into * z; }
  }
  // aside or up, as far as walls, floors and other things let it: true if it went anywhere
  shift(dx, dy, dz) {
    const { one, way } = this; this.one = Math.hypot(dx, dy); this.way = Math.hypot(dx, dy, dz); let q = dx || dy ? this.clear(this.x + dx, this.y + dy, this.z) : null, u = q && this.fits(q[0], q[1], this.z, this.z + dz); if (!u) { q = [this.x, this.y]; u = dz ? this.fits(this.x, this.y, this.z, this.z + dz) : null; } this.one = one; this.way = way; if (!u) return false;
    const far = Math.hypot(q[0] - this.x, q[1] - this.y, u[0] - this.z); [this.x, this.y] = q; [this.z, this.floor] = u; return far > 1e-3;
  }
  // where it suddenly is too close to a wall, because an upper floor sticks out, it moves away from it softly, without a jump
  aside(x, y, z) { const q = super.clear(x, y, z); if (!q) return q; const u = q[0] - x, v = q[1] - y, d = Math.hypot(u, v), most = this.way * 1.5; return d > most ? [x + u / d * most, y + v / d * most] : q; }
  clear(x, y, z) { const { meets } = this.space, q = this.aside(x, y, z); if (!q || !meets) return q; const p = meets.push(q[0], q[1], z, FEET, this.one * 1.5, [this.x, this.y]); return p && (p[0] !== q[0] || p[1] !== q[1]) ? this.aside(p[0], p[1], z) : p; }
  levels(x, y, z) { const l = super.levels(x, y, z), t = this.space.meets?.floor(x, y, z - FEET + .05); if (t > -1e6) l.push(t); return l; }
  open() { const { meets } = this.space; return (!meets || meets.open(this.x, this.y, this.z - 2)) && super.open(); }
  // Hit from the side it goes up over the thing, and where there is no room above, aside. Where there is none at all, the thing passes: it never takes the drone along
  yields(meets, dt) { const hit = meets.struck(this.x, this.y, this.z, FEET); if (!hit) return; const [b, [d, x, y]] = hit, most = GIVES * dt; if (this.shift(0, 0, Math.min(most, b.z + b.h + (b.lift || 0) + FEET + .05 - this.z))) return; const go = Math.hypot(b.vx, b.vy), k = Math.min(d, most + go * dt); if (Math.abs(x * b.vx + y * b.vy) < .7 * go || go < .3) this.shift(x * k, y * k, 0); }
  // A real one leans to where its motors pull it: the view tips down a little as it sets off, less at an even speed, up as it brakes, and the other way round
  // backwards. To the side it does the same, in turns too, and it leans against the wind. All of it lies on top of where the player looks, and nearly nothing is
  // left straight down. Nothing swings: the lean follows softly and comes to rest
  tilt(dt) {
    const { v, was, pushed, breeze, rate } = this, c = Math.cos(this.a), s = Math.sin(this.a), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, past = 1 - Math.exp(-dt / PAST), pull = [0, 1].map((i) => { const own = v[i] - pushed[i]; was[i] += (own - was[i]) * past; return LEAN * (own - was[i]) - FIGHT * pushed[i] + HOLD * (own - breeze[i]); });
    const near = (l) => MOST * Math.tanh(l / MOST) * Math.cos(this.tip), on = +!this.calm, lean = -near(pull[0] * c + pull[1] * s) * on, bank = SIDE * near(pull[0] * s - pull[1] * c) * on;
    for (let i = 0; i < n; i++) { rate[0] += BEAT * (BEAT * (lean - this.lean) - 2 * rate[0]) * h; rate[1] += BEAT * (BEAT * (bank - this.bank) - 2 * rate[1]) * h; this.lean += rate[0] * h; this.bank += rate[1] * h; }
    if (this.calm && Math.hypot(this.lean, this.bank, ...rate) < 1e-4) { this.lean = this.bank = 0; rate.fill(0); }
  }
}
