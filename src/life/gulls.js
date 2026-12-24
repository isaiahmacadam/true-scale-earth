// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gulls along the shore: they glide on the wind over the water's edge, beat their wings now and then, and come down on logs,
// railings, lamps, the water, sand and lawns. There they walk a few steps, look around and peck. A slow walker may come closer
// to them than to one on a railing; then they run, open their wings and fly off. Nothing drawn here, see world/gullview.js.
//
// A gull is { x, y, z, a, v } and the numbers its shape follows. state: 'walk' and 'stand' with z at its feet, 'swim' with z at the
// surface, and 'rise', 'glide' and 'land' in the air with z in the middle of the body. open: wings 0 to 1. legs: 0 drawn in, 1 down.
// stride: 0 to 1 for two steps. power, beat: how hard and where in the beat. An entry with a function of its own, act(g, dt), is
// left alone by the flock: that is how the film and other shows lead one. Whoever comes as a gull (`kin`) frightens none of them.
import { STAND, strideLength } from '../world/gait.js';
import { swell } from '../world/swell.js';
const smooth = (t) => { const u = min(1, max(0, t)); return u * u * (3 - 2 * u); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), { cos, sin, hypot, max, min, abs, PI } = Math;
// object kind -> where a gull stands on it, metres above its foot: railings, granite, lamps, logs
export const PERCH = { 16: 1.12, 17: 1.11, 18: 1.11, 19: 1.11, 20: .36, 21: .51, 30: .34, 22: 3.96, 23: 4.11, 31: .65, 32: .60, 33: .57 };
const AROUND = 150, CRUISE = 8.5, SHY = 5.5, TAME = 2.3;     // metres; metres a second; how near you may come to one on a perch or on the water, and to one that walks
const WALK = .42, RUN = 2.7, LIFT = 2.1;                      // metres a second, guesses: no source found for the steps of a gull
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), toward = (v, to, most) => v + clamp(to - v, -most, most);

export class Gulls {
  constructor({ city, terrain, sky, seed = 11 }) { Object.assign(this, { city, terrain, sky, seed }); this.list = []; this.max = 16; this.at = [1e9, 0]; this.shore = []; this.perches = []; this.lands = []; this.time = 0; }
  rnd = () => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  pick(l) { return l[Math.floor(this.rnd() * l.length)]; }

  // Height of the sand or grass a gull can walk on here, or null: dry, with nothing standing on it
  floor(x, y) {
    const c = this.city, t = this.terrain; if (!c.soft?.(x, y) && !c.sand?.(x, y)) return null; const g = max(t.ground(x, y), c.shore?.(x, y) ?? -1e9), z = t.surface(x, y, g + 1.2), w = this.sky.water(x, y); return (w !== null && z < w + .35) || abs(z - g) > .6 || this.sky.top(x, y) > z + .5 || this.sky.deck(x, y) ? null : z;
  }
  roomy(x, y, r) { for (let k = 0; k < 6; k++) if (this.floor(x + cos(k * PI / 3) * r, y + sin(k * PI / 3) * r) === null) return false; return this.floor(x, y) !== null; }

  // where is the water's edge here, and what can they stand on?
  survey(x, y) {
    this.at = [x, y]; this.shore = []; this.perches = []; this.lands = []; const wet = (a, b) => this.sky.water(a, b) !== null; let water = 0;
    for (let i = 0; i < 160; i++) { const a = i * 2.39996, r = 12 + 135 * Math.sqrt(i / 160), px = x + cos(a) * r, py = y + sin(a) * r; if (!wet(px, py)) continue; water++; let edge = false; for (let k = 0; k < 6 && !edge; k++) edge = !wet(px + cos(k * PI / 3) * 24, py + sin(k * PI / 3) * 24); if (edge) this.shore.push([px, py]); }
    if (this.shore.length < 4) { this.shore = []; return; }
    for (const [i, s] of this.shore.entries()) for (let k = 0; k < 3; k++) { const a = i + k * 2.1, r = 7 + (i * 7 + k * 11) % 23, u = s[0] + cos(a) * r, v = s[1] + sin(a) * r; if (this.roomy(u, v, 1.6)) this.lands.push([u, v, this.floor(u, v)]); }
    for (const t of this.city.near(x, y, 110)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const h = PERCH[o[i + 4]]; if (!h || hypot(o[i] - x, o[i + 1] - y) > 110) continue; if (this.shore.some((s) => hypot(s[0] - o[i], s[1] - o[i + 1]) < 34)) this.perches.push([o[i], o[i + 1], o[i + 2] + h]); }
  }
  update(dt, me, { hour = 13, rain = 0 } = {}) {
    this.time += dt; if (me.z > 140) { this.list = this.list.filter((g) => g.act); for (const g of this.list) g.act(g, dt); this.at = [1e9, 0]; return; } if (hypot(me.x - this.at[0], me.y - this.at[1]) > 35 || (this.version !== this.city.version && this.time % 2 < dt)) { this.version = this.city.version; this.survey(me.x, me.y); }
    const L = this.list; for (const g of L) g.d = hypot(g.x - me.x, g.y - me.y); this.list = L.filter((g) => g.act || (g.d < AROUND + 60 && !g.gone));
    const night = hour < 6 || hour > 21, want = this.shore.length ? min(this.max, 3 + Math.round(this.shore.length / 6)) : 0;
    if (this.list.length < want && (this.fill || this.rnd() < dt * .8)) this.arrive(me, night); this.fill = this.list.length < want && this.time < 3;
    for (const g of this.list) if (g.act) g.act(g, dt); else this.step(g, dt, me, night, rain);
  }
  arrive(me, night) {
    const start = this.fill || this.time < 3, sit = start ? this.rnd() < (night ? .9 : .5) : 0, s = this.pick(this.shore), a = this.rnd() * 2 * PI, g = { x: s[0], y: s[1], z: 0, a, v: CRUISE, vz: 0, bank: 0, flap: 0, beat: this.rnd(), power: 0, state: 'glide', wait: 0, size: .92 + this.rnd() * .16, tone: this.rnd(), head: 0, headTo: 0, open: 1, legs: 0, stride: 0, neck: 0, pitch: 0, peck: 0, tread: 0, d: 99 };
    if (sit) { const p = this.place(me); if (p) { Object.assign(g, { x: p[0], y: p[1], z: p[2], v: 0, open: 0, legs: 1, tread: 1, neck: .5, state: p[3] === 'water' ? 'swim' : 'stand', firm: p[3] === 'perch' ? 0 : 1, spot: p, wait: 5 + this.rnd() * 40 }); this.list.push(g); return; } }
    if (!start) { g.x = me.x + cos(a) * AROUND; g.y = me.y + sin(a) * AROUND; g.a = a + PI; } g.z = max(8 + this.rnd() * 14, this.sky.top(g.x, g.y) + 5); this.route(g); this.list.push(g);
  }
  // a free place to come down on: [x, y, z, 'land', 'perch' or 'water']. On the ground not too near to anybody
  place(me) {
    const free = (p, r) => !this.list.some((g) => g.spot && hypot(g.spot[0] - p[0], g.spot[1] - p[1]) < r);
    if (this.lands.length && this.rnd() < .5) for (let i = 0; i < 6; i++) { const p = this.pick(this.lands); if (free(p, 1.6) && (!me || hypot(p[0] - me.x, p[1] - me.y) > SHY + 1)) return [...p, 'land']; }
    if (this.perches.length && this.rnd() < .7) for (let i = 0; i < 5; i++) { const p = this.pick(this.perches); if (free(p, .7)) return [...p, 'perch']; }
    if (!this.shore.length) return null;      // inland, on its way out
    const s = this.pick(this.shore), x = s[0] + (this.rnd() - .5) * 8, y = s[1] + (this.rnd() - .5) * 8, w = this.sky.dock(x, y) ? null : this.sky.water(x, y); return w === null || this.floor(x, y) !== null ? null : [x, y, w, 'water'];
  }
  // the way out nearest to where it looks with nothing tall in the next 30 m, else the lowest one
  open(g) { let best = g.a, low = 1e9; for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) { const a = g.a + k * PI / 4, h = max(...[10, 20, 30].map((d) => this.sky.broad(g.x + cos(a) * d, g.y + sin(a) * d))); if (h < low - 1) { low = h; best = a; } if (low < g.z + 4) break; } return wrap(best); }
  route(g) { const s = this.pick(this.shore) || [g.x + 60, g.y]; g.to = [s[0], s[1], 5 + this.rnd() * this.rnd() * 26]; g.spot = null; g.state = 'glide'; }
  step(g, dt, me, night, rain) { g.state === 'stand' || g.state === 'swim' || g.state === 'walk' ? this.rest(g, dt, me, night) : this.fly(g, dt, me, night, rain); }

  // down on something: sleep, look, walk, peck, and off again
  rest(g, dt, me, night) {
    const swim = g.state === 'swim', land = g.spot?.[3] === 'land', near = me.kin ? 1e9 : hypot(g.d, me.z - g.z), shy = (land ? TAME : SHY) + min(8, abs(me.v)) * .8, wary = near < shy * 1.7 + 1; g.wait -= dt * (night ? .05 : 1); g.vz = 0; g.power = toward(g.power, g.off ? 1 : 0, dt * 4); if (g.power > 0) g.beat += dt * 3.4;
    g.legs = toward(g.legs, 1, dt * 6); g.tread = toward(g.tread, 1, dt * 7); g.bank = ease(g.bank, 0, 10, dt); g.pitch = ease(g.pitch, 0, 7, dt); g.open = toward(g.open, g.off ? 1 : 0, dt * (g.off ? land ? 1.9 : 4.5 : 1.7)); g.neck = ease(g.neck, g.off || wary ? 0 : g.v > .05 ? .3 : g.tone > .5 || night ? .95 : .55, 3, dt);
    if (this.rnd() < dt * .5) g.headTo = (this.rnd() - .5) * 2.2; g.head += clamp((g.v > .1 || g.peck > .1 ? 0 : g.headTo) - g.head, -dt * 5, dt * 5);
    if (swim) { const w = this.sky.water(g.x, g.y); g.v = 0; g.z = (w ?? g.z) + swell(g.x, g.y) - .02; g.a += sin(this.time * .23 + g.tone * 9) * dt * .12; }
    if (!g.off && (near < shy || g.wait < 0)) { const to = near < shy ? Math.atan2(g.y - me.y, g.x - me.x) + (this.rnd() - .5) * .8 : g.a; g.off = true; g.scared = near < shy; g.aim = this.open({ ...g, a: wrap(to) }); g.peck = 0; }
    if (land) this.walk(g, dt, me, near, wary); else if (g.off) { g.a = wrap(g.a + clamp(wrap(g.aim - g.a), -9 * dt, 9 * dt)); if (g.open >= .98) this.lift(g, 1.4, 1.5); }
  }
  // on sand or grass. To fly off it runs into the open and spreads its wings on the way
  walk(g, dt, me, near, wary) {
    let go = 0, turn = 3; if (g.off) { go = RUN; g.goal = null; turn = 7; } else {
      g.t = (g.t ?? this.rnd() * 3) - dt; if (wary && !g.shy) { const a = Math.atan2(g.y - me.y, g.x - me.x) + (this.rnd() - .5); g.goal = [g.x + cos(a) * 3, g.y + sin(a) * 3]; g.t = 2 + this.rnd() * 2; g.shy = true; }
      else if (g.t < 0) { const r = this.rnd(); g.shy = false; g.pecks = 0; if (!g.goal && r < .55) { const a = g.a + (this.rnd() - .5) * 3, d = 1 + this.rnd() * 5; g.goal = [g.x + cos(a) * d, g.y + sin(a) * d]; g.t = 14; } else { g.goal = null; g.pecks = r > .8 ? 1 + Math.floor(this.rnd() * 3) : 0; g.t = 1.5 + this.rnd() * 6; g.at = this.time; } }
      if (g.goal) { const dx = g.goal[0] - g.x, dy = g.goal[1] - g.y; if (hypot(dx, dy) < .15) { g.goal = null; g.t = min(g.t, .1); } else { g.aim = Math.atan2(dy, dx); go = WALK * (.85 + g.tone * .3) * (g.shy ? 1.7 : 1); } }
    }
    const k = (this.time - (g.at || 0)) / .9; g.peck = toward(g.peck, !g.goal && !g.off && k < (g.pecks || 0) && k % 1 > .35 ? 1 : 0, dt * 6);
    const off = go ? wrap(g.aim - g.a) : 0; g.a = wrap(g.a + clamp(off * 4, -turn, turn) * dt); go *= max(0, cos(off)); g.v = toward(g.v, go, dt * (g.off ? 3.1 : g.v > .8 ? 2.6 : 1.4));
    if (g.v > .001) {
      const c = cos(g.a), s = sin(g.a), x = g.x + c * g.v * dt, y = g.y + s * g.v * dt, ahead = g.off ? .5 : .15, z = this.floor(x + c * ahead, y + s * ahead) === null ? null : this.floor(x, y), taken = !g.off && this.list.some((o) => o !== g && hypot(o.x - x, o.y - y) < .5 && abs(o.z - g.z) < 1 && hypot(o.x - x, o.y - y) < hypot(o.x - g.x, o.y - g.y));
      if (z !== null && abs(z - g.z) < .4 && !taken) { g.x = x; g.y = y; g.z = ease(g.z, z, 18, dt); g.stride = (g.stride + g.v * dt / strideLength(g.v) / g.size) % 1; } else { g.v = 0; g.goal = null; if (g.off) g.stuck = true; else g.t = min(g.t, .5); }
    }
    g.state = g.v > .02 ? 'walk' : 'stand'; if (g.off && g.open >= .98 && (g.v > LIFT || g.stuck)) this.lift(g, max(g.v, 1.4), 1.1);
  }
  // from here on it is in the air: `z` is the middle of its body now, which stays where it was
  lift(g, v, vz) { const from = g.state; this.route(g); g.z += (from === 'swim' ? .035 : STAND) * g.size; g.state = 'rise'; g.v = v; g.vz = vz; g.power = 1; g.off = g.stuck = false; g.goal = null; g.head = 0; }
  land(g) {
    const kind = g.spot[3]; g.z -= (kind === 'water' ? .035 : STAND) * g.size; g.state = kind === 'water' ? 'swim' : 'stand'; g.firm = kind === 'perch' ? 0 : 1; g.glide = 0; g.wait = (kind === 'land' ? 25 : 12) + this.rnd() * 45; g.t = 1 + this.rnd() * 2; g.goal = null; g.off = false; if (kind !== 'land') g.v = 0; else g.state = 'walk';
  }

  fly(g, dt, me, night, rain) {
    if (!this.shore.length) { g.gone = g.d > 90; g.to ||= [g.x + 90, g.y, 20]; } g.t = 0; g.neck = ease(g.neck ?? 0, 0, 3, dt); g.head = ease(g.head, 0, 4, dt); g.peck = 0; g.open = toward(g.open ?? 1, 1, dt * 4);
    const down = !!g.spot, high = down ? (g.spot[3] === 'water' ? .035 : STAND) * g.size : 0, dx = g.to[0] - g.x, dy = g.to[1] - g.y, d = hypot(dx, dy), goal = g.to[2] + high; let v = CRUISE + 1.5 * sin(this.time * .3 + g.tone * 7), z = goal;
    // legs forward and body up in front to land; drawn in soon after the start
    g.legs = toward(g.legs ?? 0, down && d < 6 ? 1 : g.state === 'rise' && g.vz > 0 && g.legs > .97 && (g.up = (g.up || 0) + dt) < .22 ? 1 : 0, dt * (down ? 2 : 1.7)); if (g.state !== 'rise') { g.up = 0; g.tread = toward(g.tread ?? 0, 0, dt * 6); } else g.tread = min(g.tread, smooth(g.legs * 2 - 1));
    if (down) { v = clamp(d * .62, .9, CRUISE); z = goal + min(9, max(0, d - .5) * .24); if (d < .06 && abs(g.z - goal) < .05) return this.land(g); if (g.spot[3] === 'land' && d < .8 && g.z - goal < .02 && this.floor(g.x, g.y) !== null) return this.land(g); }
    else if (d < 14) { if (this.shore.length && this.rnd() < (night ? .8 : .3 + rain * .25)) { const p = this.place(me); if (p) { g.spot = p; g.to = p.slice(0, 3); g.state = 'land'; } } else this.route(g); }
    if (down && !me.kin && hypot(me.x - g.to[0], me.y - g.to[1]) < (g.spot[3] === 'land' ? TAME : SHY) + 2) this.route(g);
    // turn towards the goal in a wide arc, tighter when slow; a gull that circles a perch too closely goes straight for it
    if (g.vz > 3) v -= (g.vz - 3) * .75;      // whoever climbs steeply over a house gets on more slowly
    const close = down && d < 1.3, off = wrap(Math.atan2(dy, dx) - g.a), most = down && d < 9 ? 5 : .85, turn = g.state === 'rise' ? 0 : clamp(off * 1.6, -most, most) * (close ? min(1, d) : 1); g.a = wrap(g.a + turn * dt); g.v += clamp(v - g.v, -5 * dt, 3.5 * dt); if (close) { const s = min(d, max(.35, min(g.v, d * 2.4)) * dt); g.v = max(.35, min(g.v, d * 2.4)); g.x += dx / (d || 1) * s; g.y += dy / (d || 1) * s; } else { g.x += cos(g.a) * g.v * dt; g.y += sin(g.a) * g.v * dt; }
    const floor = down && d < 16 ? -1e9 : max(this.sky.top(g.x, g.y), this.sky.broad(g.x + cos(g.a) * 9, g.y + sin(g.a) * 9), this.sky.broad(g.x + cos(g.a) * 20, g.y + sin(g.a) * 20), this.sky.broad(g.x + cos(g.a) * 32, g.y + sin(g.a) * 32)) + 2.2, vz = clamp((max(z, floor) - g.z) * (close ? 3 : down || g.z < floor ? 1.6 : .5), down ? -4 : -1.3, g.z < floor ? 6 : 1.9); g.vz += clamp(vz - g.vz, -5 * dt, 6 * dt); g.z += g.vz * dt; if (down && d < 3 && g.z < goal) { g.z = goal; g.vz = max(0, g.vz); }
    // wings: beats when it climbs, slows down to land or has glided for a while
    g.glide = (g.glide || 0) + dt; if (g.glide > 5 + g.tone * 6) g.glide = -1.6; const work = g.vz > .5 || g.v < 6 || g.glide < 0 ? 1 : 0; g.power += clamp(work - g.power, -dt * 2, dt * 3); g.beat += dt * (2.7 + (g.v < 5 ? 1.2 : 0)); g.bank += (clamp(-turn * .75, -.7, .7) * min(1, g.v / 4) - g.bank) * min(1, dt * 3); if (g.state === 'rise' && g.z > max(5, floor - 1)) g.state = 'glide';
    g.pitch = ease(g.pitch ?? 0, clamp(g.vz / max(4, g.v) * .7 + (down ? .45 : .22) * smooth((5.5 - g.v) / 3), -.35, .55), g.state === 'rise' ? 4 : 5, dt);
  }
}
