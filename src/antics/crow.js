// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Somebody else has an eye on the best of the lunches: one crow, always the same one, with a white feather in each wing. It comes
// for the big ones only, is faster than a glide and slower than a gull that means it, and can't stand being shouted at. What it
// takes it eats on the next lamp, in plain sight, and whoever goes there quickly gets it back. It keeps office hours, like all crows.
// Drawn by world/birds.js as one more bird of its sky.
import { flit } from './flit.js';

const { cos, sin, hypot, min, max, PI } = Math;
export const BIG = 9, FAST = 10.8;                      // points from which a lunch is worth its while; m/s
const PAUSE = 170, PATIENCE = 17, MEAL = 15;            // s until it comes again, until it gives up a chase, and for a meal

export class Crow {
  // birds(): life/landbirds.js. caw(at): its voice. on(what, name): 'stolen', 'back' or 'beaten'
  constructor({ lunch, birds, caw = () => {}, on = () => {}, rnd = Math.random }) { Object.assign(this, { lunch, birds, caw, on, rnd }); this.list = []; this.max = 1; this.pause = 25; this.met = 0; this.food = null; }
  update() { /* its flock is just itself, moved by step() */ }
  get b() { return this.list[0]; }
  // from after breakfast until it is time to go home
  hours({ hour = 13, sun = { rise: 7, set: 18 } }) { return hour > sun.rise + .4 && hour < sun.set - .8; }
  come(r) {
    const B = this.birds(); if (!B?.sky) return false; if (!B.sky.includes(this)) B.sky.push(this); const a = r.a + PI + (this.rnd() - .5) * 1.4; this.list = [{ sp: 0, look: 1, x: r.x + cos(a) * 34, y: r.y + sin(a) * 34, z: max(r.z + 7, r.sky.top(r.x + cos(a) * 34, r.y + sin(a) * 34) + 3), a: a + PI, v: 9, vz: 0, size: 1.1, flap: 0, bank: 0, pitch: .05, peck: 0, yaw: 0, step: 0, d: 30 }];
    this.t = 0; this.near = 0; this.shy = 0; this.shouts = 0; this.state = 'chase'; this.met++; this.caw(this.b); return true;
  }
  // it hears you like everybody else
  heard(r) { const b = this.b; if (!b || this.state !== 'chase' || hypot(b.x - r.x, b.y - r.y) > 18) return; this.shy = 2.2; if (++this.shouts > 1) { this.on('beaten'); this.go(); } }
  go() { this.state = 'home'; this.t = 0; this.pause = PAUSE; if (this.b) { this.b.peck = 0; this.b.flap ??= 0; } }
  gone() { this.list = []; this.food = null; this.pause = max(this.pause, PAUSE); const B = this.birds(); if (B?.sky) { const i = B.sky.indexOf(this); if (i >= 0) B.sky.splice(i, 1); } }
  step(dt, r, now = {}) {
    const L = this.lunch, b = this.b, C = L.carry; this.pause = max(0, this.pause - dt);
    if (!b) { if (C !== this.of) { this.of = C; this.due = C && C.points >= BIG && !this.pause && this.hours(now) && !L.quiet(r.x, r.y) && this.rnd() < (this.met ? .5 : .8) ? 2 + this.rnd() * 2.5 : null; } if (C && this.due !== null && this.due !== undefined && (this.due -= dt) < 0) { this.due = null; this.come(r); } return; }
    this.t += dt; const far = hypot(b.x - r.x, b.y - r.y), sky = r.sky; if (b.flap !== null) b.flap = (b.flap + dt * 3.7 * 2 * PI) % (2 * PI); if (far > 260) { this.gone(); return; }
    if (this.state === 'chase') {
      if (!C || this.t > PATIENCE) { this.go(); return; } this.shy = max(0, this.shy - dt); const s = this.shy > 0 ? 1 : 0, ring = r.fl.up ? 0 : max(0, 3.2 - this.t * .2), q = this.t * 1.5, x = s ? b.x + cos(b.a + .9) * 20 : r.x + cos(q) * ring, y = s ? b.y + sin(b.a + .9) * 20 : r.y + sin(q) * ring; flit(b, x, y, r.z + .5 + ring * .5 + s * 5, dt, { top: s ? 12 : FAST, turn: 3, sky });
      this.near = !s && hypot(b.x - r.x, b.y - r.y, b.z - r.z - .3) < 1.2 ? this.near + dt : 0; if (this.near < .3) return;
      this.food = C; L.drop(); this.on('stolen', C); this.caw(b); this.perch = L.perches(r, 60).filter((p) => p.lamp && hypot(p.x - r.x, p.y - r.y) > 12).sort((p, q) => hypot(p.x - b.x, p.y - b.y) - hypot(q.x - b.x, q.y - b.y))[0]; if (!this.perch) { this.go(); return; } this.state = 'off'; this.t = 0; return;
    }
    if (this.state === 'off') { const p = this.perch; if (flit(b, p.x, p.y, p.z, dt, { top: 11, turn: 3.2, sky, slow: true }) < .12) { Object.assign(b, { x: p.x, y: p.y, z: p.z, v: 0, vz: 0, bank: 0, pitch: 0, flap: null }); this.state = 'eat'; this.t = 0; } else if (this.t > 20) this.go(); return; }
    if (this.state === 'eat') {
      b.yaw = sin(this.t * 1.3) * .7; b.peck = this.t % 1.6 > 1 ? min(1, b.peck + dt * 6) : max(0, b.peck - dt * 5); b.a += Math.atan2(sin(Math.atan2(r.y - b.y, r.x - b.x) - b.a), cos(Math.atan2(r.y - b.y, r.x - b.x) - b.a)) * min(1, dt * 2);
      if (!L.carry && hypot(b.x - r.x, b.y - r.y, b.z - r.z) < 1.9) { const f = this.food; this.food = null; L.carry = this.of = { ...f, points: f.points + 4, t: 0 }; L.eating = 0; L.rival = null; r.fl.dive = null; this.on('back', f); this.caw(b); this.go(); return; }
      if (this.t > MEAL) { this.food = null; this.caw(b); this.go(); } return;
    }
    // home is in the east, a long way off
    flit(b, b.x + 60, b.y - 12, min(140, b.z + 6), dt, { top: 11.5, sky }); if (far > 200) this.gone();
  }
  // where what it stole hangs
  tip() { const b = this.b; if (!b || !this.food) return null; const c = b.a + (b.flap === null ? b.yaw : 0), d = .25 * b.size; return { x: b.x + cos(c) * d, y: b.y + sin(c) * d, z: b.z + (b.flap === null ? .2 - b.peck * .16 : -.03), a: c + PI / 2 }; }
}
