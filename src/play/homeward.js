// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull of English Bay always goes back to its place, wherever it got to. If you can see it, it runs, takes off, flies there and lands like every
// other gull (life/gulls.js). Once nobody can, or after a trip across the map, it is simply there. So it is always in the same place.
// Nothing about this is kept, so it also waits there after a reload.
const { hypot, max, min } = Math, TRIP = 40, ROOM = 2.5, WAIT = 30, STEPS = 14, LOW = 10, LONG = 90;      // m in one step that are a trip across the map, where everything is new to the eye; m it keeps from you where it lands, and as far again as you get in a second; s after which it would rather sit on the water for a while; m from its place from where it walks home; m before it lands where it is low; s after which it doesn't fly on unseen

export class Homeward {
  // g: its entry in the flock. flock(): life/gulls.js. me: the player. home(): { x, y, a, z } of its place. sees(x, y, z): whether you could see it there. floor(x, y): the height it can walk on, or null
  constructor({ g, flock, me, home, sees, floor }) { Object.assign(this, { g, flock, me, home, sees, floor }); this.on = this.set = false; this.t = this.look = this.pace = 0; }

  // home, from wherever it is now. If that is only a few steps it walks, see hangout.js
  start() {
    const { g, me } = this, h = this.home(), f = this.flock(); if (!this.set) return this.there(); if ((g.state === 'stand' || g.state === 'walk') && hypot(g.x - h.x, g.y - h.y) < STEPS && this.walks(g.x, g.y)) return;
    this.on = true; this.t = this.look = this.pace = 0; this.was = [me.x, me.y]; Object.assign(g, { off: false, stuck: false, goal: null, headTo: 0, patter: 0, glide: 0, t: 0, at: 0 }); if (this.flies) return this.aim();
    // away from you, and towards home where that is no way through you
    const to = Math.atan2(h.y - g.y, h.x - g.x), you = Math.atan2(me.y - g.y, me.x - g.x), off = Math.atan2(Math.sin(to - you), Math.cos(to - you)); g.off = true; g.spot = [g.x, g.y, g.z, g.state === 'swim' ? 'water' : f.floor(g.x, g.y) === null ? 'perch' : 'land']; g.aim = f.open({ ...g, a: Math.abs(off) > .9 || hypot(me.x - g.x, me.y - g.y) > 3 ? to : you + (off < 0 ? -.9 : .9) });
  }
  get flies() { return ['rise', 'glide', 'land'].includes(this.g.state); }
  // is the way to p clear of you, where it is low? With you on the move it takes more room
  clear([x, y], room = 0) { const { g, me } = this, dx = g.x - x, dy = g.y - y, d = hypot(dx, dy) || 1, k = max(0, min(d, LOW, ((me.x - x) * dx + (me.y - y) * dy) / d)) / d; return hypot(x + dx * k - me.x, y + dy * k - me.y) > ROOM + room + this.pace; }
  // what lies around its place, the nearest to it first
  around(R, n) { const { g } = this, h = this.home(), far = ([x, y]) => hypot(x - g.x, y - g.y); return R.flatMap((d) => Array.from({ length: n }, (_, k) => [h.x + Math.cos(k * Math.PI * 2 / n) * d, h.y + Math.sin(k * Math.PI * 2 / n) * d])).sort((a, b) => far(a) - far(b)); }
  spots() { const h = this.home(); return [[h.x, h.y], ...[[3.5, 5, 9], [13]].flatMap((R) => this.around(R, 16))]; }
  // can it walk home from there, straight on? So it never comes down behind a log, or on the other side of the path
  walks(x, y) { const h = this.home(), n = Math.ceil(hypot(h.x - x, h.y - y) / .5) || 1; for (let i = 0; i <= n; i++) if (this.floor(x + (h.x - x) * i / n, y + (h.y - y) * i / n) === null) return false; return true; }
  // where it can come down now, or null. If nothing came of it for WAIT seconds, on the water off the beach
  place() {
    const f = this.flock(), wet = (x, y) => f.sky.water(x, y) !== null && !f.sky.dock(x, y); if (this.t > WAIT) for (const [x, y] of this.around([40, 55, 70, 85, 100], 16)) if (this.clear([x, y], ROOM) && [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].every(([a, b]) => wet(x + a, y + b))) return [x, y, f.sky.water(x, y), 'water'];
    for (const p of this.spots()) if (this.clear(p, ROOM) && this.walks(...p)) { const z = f.floor(...p); if (z !== null) return [...p, z, 'land']; } return null;
  }
  // down to such a spot, or once more round its place in the air
  aim() {
    const { g } = this, h = this.home(), p = this.t >= this.look && this.place(); g.tilt = null; if (p) { g.spot = g.to = p; return; } if (this.t >= this.look) this.look = this.t + .5;
    const a = Math.atan2(g.y - h.y, g.x - h.x) + .9; g.spot = null; g.to = [h.x + Math.cos(a) * 26, h.y + Math.sin(a) * 26, h.z + 9];
  }
  there() { const { g, me } = this, h = this.home(), f = this.flock(), all = this.spots(), free = all.filter(([x, y]) => hypot(x - me.x, y - me.y) > ROOM), [x, y] = free[0] === all[0] ? all[0] : free.find((p) => this.walks(...p)) || free[0]; this.on = false; this.set = true; Object.assign(g, { x, y, z: f.floor(x, y) ?? h.z, a: h.a, v: 0, vz: 0, state: 'stand', open: 0, legs: 1, tread: 1, power: 0, bank: 0, pitch: 0, patter: 0, firm: 1, tilt: null, spot: null, off: false }); }

  step(dt) {
    const { g, me } = this, h = this.home(), far = hypot(me.x - this.was[0], me.y - this.was[1]); this.was = [me.x, me.y]; this.t += dt;
    if (far > TRIP || (!this.sees(g.x, g.y, g.z) && (this.t > LONG || !this.sees(h.x, h.y, h.z)))) return this.there();
    this.pace = far / max(dt, .001); if (this.flies && !(g.spot && this.clear(g.spot))) this.aim();
    const by = Math.atan2(g.y - me.y, g.x - me.x) - g.a; if (this.flies && hypot(g.x - me.x, g.y - me.y) < 4 && g.z < me.z + 4) g.a += max(-6 * dt, min(6 * dt, Math.atan2(Math.sin(by), Math.cos(by))));      // you came in its way: aside, not over you
    this.flock().step(g, dt, { x: me.x, y: me.y, z: me.z, v: this.pace, kin: g.state !== 'swim' }, false, 0);      // on the water it is as shy as the others
    if (g.state === 'swim') this.t = this.look = 0; else if (!this.flies && !g.off) { this.on = false; g.spot = null; }      // from the water it tries again by itself
  }
}
