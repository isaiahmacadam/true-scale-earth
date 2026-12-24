// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gulls along the shore: they glide on the wind over the water's edge, beat their wings now and then, and come down on logs,
// railings, lamps and the water itself. Come close and they fly off. Nothing drawn here, see world/gulls.js.
import { swell } from '../world/swell.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), { cos, sin, hypot, max, min, abs, PI } = Math;
// object kind -> where a gull stands on it, metres above its foot: railings, granite, lamps, logs
const PERCH = { 16: 1.10, 17: 1.10, 18: 1.10, 19: 1.10, 20: .40, 21: .51, 30: .40, 22: 3.52, 23: 3.62, 31: .61, 32: .59, 33: .54 };
const AROUND = 150, CRUISE = 8.5, SHY = 5.5, FAST = 13;     // metres; metres a second; how near you may come, slowly and quickly

export class Gulls {
  constructor({ city, terrain, sky, seed = 11 }) { Object.assign(this, { city, terrain, sky, seed }); this.list = []; this.max = 16; this.at = [1e9, 0]; this.shore = []; this.perches = []; this.time = 0; }
  rnd = () => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  pick(l) { return l[Math.floor(this.rnd() * l.length)]; }

  // where is the water's edge here, and what can they stand on?
  survey(x, y) {
    this.at = [x, y]; this.shore = []; this.perches = []; const wet = (a, b) => this.sky.water(a, b) !== null; let water = 0;
    for (let i = 0; i < 160; i++) { const a = i * 2.39996, r = 12 + 135 * Math.sqrt(i / 160), px = x + cos(a) * r, py = y + sin(a) * r; if (!wet(px, py)) continue; water++; let edge = false; for (let k = 0; k < 6 && !edge; k++) edge = !wet(px + cos(k * PI / 3) * 24, py + sin(k * PI / 3) * 24); if (edge) this.shore.push([px, py]); }
    if (this.shore.length < 4) { this.shore = []; return; }
    for (const t of this.city.near(x, y, 110)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const h = PERCH[o[i + 4]]; if (!h || hypot(o[i] - x, o[i + 1] - y) > 110) continue; if (this.shore.some((s) => hypot(s[0] - o[i], s[1] - o[i + 1]) < 34)) this.perches.push([o[i], o[i + 1], o[i + 2] + h]); }
  }
  update(dt, me, { hour = 13, rain = 0 } = {}) {
    this.time += dt; if (me.z > 140) { this.list.length = 0; this.at = [1e9, 0]; return; } if (hypot(me.x - this.at[0], me.y - this.at[1]) > 35 || (this.version !== this.city.version && this.time % 2 < dt)) { this.version = this.city.version; this.survey(me.x, me.y); }
    const L = this.list; for (const g of L) g.d = hypot(g.x - me.x, g.y - me.y); this.list = L.filter((g) => g.d < AROUND + 60 && !g.gone);
    const night = hour < 6 || hour > 21, want = this.shore.length ? min(this.max, 3 + Math.round(this.shore.length / 6)) : 0;
    if (this.list.length < want && (this.fill || this.rnd() < dt * .8)) this.arrive(me, night); this.fill = this.list.length < want && this.time < 3;
    for (const g of this.list) this.step(g, dt, me, night, rain);
  }
  arrive(me, night) {
    const start = this.fill || this.time < 3, sit = start ? this.rnd() < (night ? .9 : .5) : 0, s = this.pick(this.shore), a = this.rnd() * 2 * PI, g = { x: s[0], y: s[1], z: 0, a, v: CRUISE, vz: 0, bank: 0, flap: 0, beat: this.rnd(), power: 0, state: 'glide', wait: 0, size: .92 + this.rnd() * .16, tone: this.rnd(), head: 0, headTo: 0, d: 99 };
    if (sit) { const p = this.place(); if (p) { Object.assign(g, { x: p[0], y: p[1], z: p[2], state: p[3] ? 'swim' : 'stand', spot: p, wait: 5 + this.rnd() * 40 }); this.list.push(g); return; } }
    if (!start) { g.x = me.x + cos(a) * AROUND; g.y = me.y + sin(a) * AROUND; g.a = a + PI; } g.z = max(8 + this.rnd() * 14, this.sky.top(g.x, g.y) + 5); this.route(g); this.list.push(g);
  }
  // a free place to come down on, sometimes the water: [x, y, z, is it water]
  place() {
    if (this.perches.length && this.rnd() < .7) for (let i = 0; i < 5; i++) { const p = this.pick(this.perches); if (!this.list.some((g) => g.spot && hypot(g.spot[0] - p[0], g.spot[1] - p[1]) < .7)) return [...p, false]; }
    const s = this.pick(this.shore), x = s[0] + (this.rnd() - .5) * 8, y = s[1] + (this.rnd() - .5) * 8, w = this.sky.dock(x, y) ? null : this.sky.water(x, y); return w === null ? null : [x, y, w, true];
  }
  // the way out nearest to where it looks with nothing tall in the next 30 m, else the lowest one
  open(g) { let best = g.a, low = 1e9; for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const a = g.a + k * PI / 4, h = max(...[10, 20, 30].map((d) => this.sky.broad(g.x + cos(a) * d, g.y + sin(a) * d))); if (h < low - 1) { low = h; best = a; } if (low < g.z + 4) break; } return wrap(best); }
  route(g) { const s = this.pick(this.shore) || [g.x + 60, g.y]; g.to = [s[0], s[1], 5 + this.rnd() * this.rnd() * 26]; g.spot = null; g.state = 'glide'; }
  step(g, dt, me, night, rain) {
    g.bankTo = 0;
    if (g.state === 'stand' || g.state === 'swim') {
      const near = hypot(g.d, me.z - g.z), shy = SHY + min(8, abs(me.v)) * .8; g.wait -= dt * (night ? .05 : 1); g.fold = min(1, (g.fold ?? 1) + dt * 2.5); if (g.state === 'swim') { const w = this.sky.water(g.x, g.y); g.z = (w ?? g.z) + swell(g.x, g.y) - .02; g.a += sin(this.time * .23 + g.tone * 9) * dt * .12; }
      if (this.rnd() < dt * .5) g.headTo = (this.rnd() - .5) * 2.2; g.head += clamp(g.headTo - g.head, -dt * 5, dt * 5);
      if (near < shy || g.wait < 0) { if (near < shy) g.a = wrap(Math.atan2(g.y - me.y, g.x - me.x) + (this.rnd() - .5) * .8); this.route(g); g.a = this.open(g); g.state = 'rise'; g.v = 2.5; g.vz = 1.6; g.power = 1; g.fold = 0; } return;
    }
    if (!this.shore.length) { g.gone = g.d > 90; g.to ||= [g.x + 90, g.y, 20]; }
    const dx = g.to[0] - g.x, dy = g.to[1] - g.y, d = hypot(dx, dy), down = !!g.spot; let v = CRUISE + 1.5 * sin(this.time * .3 + g.tone * 7), z = g.to[2];
    if (down) { v = clamp(d * .55, 1.1, CRUISE); z = g.to[2] + min(9, max(0, d - .8) * .24); if (d < .35 && abs(g.z - g.to[2]) < .5) { g.x = g.to[0]; g.y = g.to[1]; g.z = g.to[2]; g.state = g.spot[3] ? 'swim' : 'stand'; g.fold = 0; g.wait = 12 + this.rnd() * 45; g.bank = 0; return; } }
    else if (d < 14) { if (this.rnd() < (night ? .8 : .3 + rain * .25)) { const p = this.place(); if (p) { g.spot = p; g.to = p.slice(0, 3); g.state = 'land'; } } else this.route(g); }
    if (down && hypot(me.x - g.to[0], me.y - g.to[1]) < SHY + 2) this.route(g);
    // turn towards the goal in a wide arc, tighter when slow; a gull that circles a perch too closely goes straight for it
    const off = wrap(Math.atan2(dy, dx) - g.a), most = down && d < 9 ? 5 : .85, turn = g.state === 'rise' ? 0 : clamp(off * 1.6, -most, most); g.a = wrap(g.a + turn * dt); g.v += clamp(v - g.v, -5 * dt, 3.5 * dt); g.x += cos(g.a) * g.v * dt; g.y += sin(g.a) * g.v * dt;
    const floor = down && d < 16 ? -1e9 : max(this.sky.top(g.x, g.y), this.sky.broad(g.x + cos(g.a) * 9, g.y + sin(g.a) * 9), this.sky.broad(g.x + cos(g.a) * 20, g.y + sin(g.a) * 20), this.sky.broad(g.x + cos(g.a) * 32, g.y + sin(g.a) * 32)) + 2.2, vz = clamp((max(z, floor) - g.z) * (down || g.z < floor ? 1.6 : .5), down ? -4 : -1.3, g.z < floor ? 6 : 1.9); g.vz += clamp(vz - g.vz, -5 * dt, 6 * dt); g.z += g.vz * dt; if (d < 1.6 && down) { g.x += dx * min(1, dt * 3); g.y += dy * min(1, dt * 3); }
    // wings: beats when it climbs, slows down to land or has glided for a while
    g.glide = (g.glide || 0) + dt; if (g.glide > 5 + g.tone * 6) g.glide = -1.6; const work = g.vz > .5 || g.v < 6 || g.glide < 0 ? 1 : 0; g.power += clamp(work - g.power, -dt * 2, dt * 3); g.beat += dt * (2.7 + (g.v < 5 ? 1.2 : 0)); g.bank += (clamp(-turn * .75, -.7, .7) - g.bank) * min(1, dt * 3); if (g.state === 'rise' && g.z > max(5, floor - 1)) g.state = 'glide';
  }
}
