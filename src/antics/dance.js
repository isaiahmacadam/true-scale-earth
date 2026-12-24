// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// On wet grass a gull patters on the spot, which sounds like rain to whoever lives below, and worms come up to have a look. Real
// gulls do this. It begins by itself when it stands still there, and stops as soon as there is anything better to do.
const { cos, sin, min, max, hypot } = Math, ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const WET = .45, STILL = 2.2, MOST = 6, AWAY = 7;       // how wet; s it stands before it begins; worms in one place; m to the next place

export class Dance {
  // soft(x, y): grass. got(): a worm eaten
  constructor({ soft, got = () => {}, rnd = Math.random }) { Object.assign(this, { soft, got, rnd }); this.k = 0; this.worm = null; this.here = null; this.n = 0; }
  can(r, wet, busy) { const f = r.fl; return wet > WET && !busy && !f.up && !f.perch && f.wet === null && f.still > STILL && !!this.soft(r.x, r.y); }
  step(dt, r, wet, busy) {
    const on = this.on = this.can(r, wet, busy); this.k = ease(this.k, on ? 1 : 0, on ? 3 : 8, dt); if (!on) { this.worm = null; this.wait = 3.5; return; }
    if (!this.here || hypot(r.x - this.here[0], r.y - this.here[1]) > AWAY) { this.here = [r.x, r.y]; this.n = 0; this.wait = 3.5 + this.rnd() * 2; }
    const w = this.worm; if (!w) { if (this.n >= MOST || (this.wait -= dt) > 0) return; const a = (this.rnd() - .5) * .5; this.worm = { x: r.x + cos(r.a + a) * .30, y: r.y + sin(r.a + a) * .30, z: r.z, a: this.rnd() * 6, t: 0 }; return; }
    w.t += dt; if (w.t > 3) { this.worm = null; this.n++; this.wait = 2.5 + this.rnd() * 4; this.got(); }
  }
  // where it is to be drawn: comes up, has a look round, and is gone. tip: the gull's bill
  where(tip) { const w = this.worm; if (!w) return null; if (w.t > 1.75) return { ...tip, a: tip.a + sin(w.t * 16) * .3, tilt: sin(w.t * 13) * .35 }; return { x: w.x, y: w.y, z: w.z - .035 + .05 * min(1, w.t / .8) + .004 * sin(w.t * 11), a: w.a + sin(w.t * 5) * .35, tilt: .5 * min(1, w.t / .5) }; }
  // feet that go like rain, eyes on the grass
  bearing(g, dt) {
    g.patter = 0; if (this.k < .02) return; const w = this.worm, k = this.k, t = this.t = (this.t || 0) + dt, still = w && w.t > .9; this.feet = ease(this.feet || 0, this.on && !still ? 1 : 0, 9, dt); g.patter = k * this.feet; if (this.on && !still) g.stride = (g.stride + dt * 2.7) % 1;
    const dip = w ? w.t > 1.45 && w.t < 1.85 ? 1 : w.t > .7 && w.t <= 1.45 ? .3 : 0 : .16 + .06 * sin(t * 2.1); g.peck = max(g.peck * (1 - k), dip * k); g.head += ((w ? 0 : sin(t * 1.1) * .4) - g.head) * k; g.neck += (.55 - g.neck) * k;
  }
}

// what the mind (mind.js) makes of it: rain on its back and a lawn below, that's an invitation. wet(): how wet the ground is
export const pattering = (soft, wet) => ({ weight: 2, most: 75, when: (m, r) => { if (!(wet() > WET + .1) || m.lunch.carry) return null; for (let i = 0; i < 14; i++) { const a = m.rnd(Math.PI * 2), d = m.rnd(6, 70), x = m.here[0] + cos(a) * d, y = m.here[1] + sin(a) * d, z = r.t.ground(x, y); if (soft(x, y) && !m.lunch.quiet?.(x, y) && r.sky.top(x, y) < z + .4) return { p: { x, y, z }, for: m.rnd(18, 32) }; } return null; },
  step(m, r, f, dt, d) { if (f.up) { if (d.sat) return true; m.down(r, f, d.p); return false; } d.sat = (d.sat || 0) + dt; m.stay(r, f, dt, ['look', 'glance']); if (d.sat < d.for) return false; m.off(); return false; } });
