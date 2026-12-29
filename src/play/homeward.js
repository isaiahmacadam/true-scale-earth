// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull of English Bay always goes back to its beach, wherever it got to. If you can see it, it runs, takes off, flies there and lands like every
// other gull (life/gulls.js). Once nobody can, or after a trip across the map, it is simply there. So whoever comes to its beach finds it.
// Nothing about this is kept, so it also waits there after a reload.
const { hypot } = Math, TRIP = 40, ROOM = 2.5, LONG = 90;      // m in one step that are a trip across the map, where everything is new to the eye; m it keeps from you where it lands; s after which it doesn't fly on unseen

export class Homeward {
  // g: its entry in the flock. flock(): life/gulls.js. me: the player. home(): { x, y, a, z } of its place. reach: m around it that are its place, too. sees(x, y, z): whether you could see it there
  constructor({ g, flock, me, home, reach = 14, sees }) { Object.assign(this, { g, flock, me, home, reach, sees }); this.on = this.set = false; }

  // back to the beach, from wherever it is now. Beside its place it just stays
  start() {
    const { g, me } = this, h = this.home(), f = this.flock(); if (!this.set) return this.there(); if ((g.state === 'stand' || g.state === 'walk') && f.floor(g.x, g.y) !== null && hypot(g.x - h.x, g.y - h.y) < this.reach) return;
    this.on = true; this.t = 0; this.was = [me.x, me.y]; Object.assign(g, { off: false, stuck: false, goal: null, headTo: 0, patter: 0, glide: 0, t: 0, at: 0 }); if (this.flies) return this.aim();
    // away from you, and towards home where that is no way through you
    const to = Math.atan2(h.y - g.y, h.x - g.x), you = Math.atan2(me.y - g.y, me.x - g.x), off = Math.atan2(Math.sin(to - you), Math.cos(to - you)); g.off = true; g.spot = [g.x, g.y, g.z, g.state === 'swim' ? 'water' : f.floor(g.x, g.y) === null ? 'perch' : 'land']; g.aim = f.open({ ...g, a: Math.abs(off) > .9 || hypot(me.x - g.x, me.y - g.y) > 3 ? to : you + (off < 0 ? -.9 : .9) });
  }
  get flies() { return ['rise', 'glide', 'land'].includes(this.g.state); }
  // its place, or if that is where you stand, a few steps beside it, on the side it comes from
  place() {
    const { g, me } = this, h = this.home(), f = this.flock(), free = ([x, y]) => hypot(x - me.x, y - me.y) > ROOM, far = ([x, y]) => hypot(x - g.x, y - g.y), at = [h.x, h.y]; if (free(at)) return at;
    return [3.5, 5].flatMap((d) => Array.from({ length: 8 }, (_, k) => [h.x + Math.cos(k * Math.PI / 4) * d, h.y + Math.sin(k * Math.PI / 4) * d])).filter((p) => free(p) && f.floor(...p) !== null).sort((a, b) => far(a) - far(b))[0] || at;
  }
  aim() { const { g } = this, [x, y] = this.place(); g.spot = g.to = [x, y, this.flock().floor(x, y) ?? this.home().z, 'land']; g.tilt = null; }
  there() { const { g } = this, h = this.home(), [x, y] = this.place(); this.on = false; this.set = true; Object.assign(g, { x, y, z: this.flock().floor(x, y) ?? h.z, a: h.a, v: 0, vz: 0, state: 'stand', open: 0, legs: 1, tread: 1, power: 0, bank: 0, pitch: 0, patter: 0, firm: 1, tilt: null, spot: null, off: false }); }

  step(dt) {
    const { g, me } = this, h = this.home(), trip = hypot(me.x - this.was[0], me.y - this.was[1]) > TRIP; this.was = [me.x, me.y]; this.t += dt;
    if (trip || (!this.sees(g.x, g.y, g.z) && (this.t > LONG || !this.sees(h.x, h.y, h.z)))) return this.there();
    if (this.flies && g.spot && hypot(g.to[0] - me.x, g.to[1] - me.y) < ROOM) this.aim();      // also in the last metre
    this.flock().step(g, dt, { x: me.x, y: me.y, z: me.z, v: 0, kin: true }, false, 0);
    if (!this.flies) { if (!g.off) { this.on = false; g.spot = null; } } else if (!g.spot) this.aim();
  }
}
