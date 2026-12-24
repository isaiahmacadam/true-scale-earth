// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Harbour seals: a round head that comes up, looks at you and sinks again, a body gliding by below the surface, and now and then a few of
// them lying on a boulder that has water all round. They let you look, and are gone when you come too close. Nothing drawn here, see world/sealife.js.
import { swell } from '../world/swell.js';
import { TAU, clamp, ease, smooth, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, abs } = Math;
const FAR = 170, ROCK = { 35: [1.02, .55], 36: [1.80, .85] };      // metres; boulders by object kind: height of the top above its foot, and how far a seal can lie from the middle
const DEEP = 1.5, SHALLOW = .9, FLOAT = .24;                        // m: water it swims to, water it turns away from, and how far below the surface its middle stays at least (for a seal of 1.76 m), so that its back is wet
const SHY = 7, SHY_LAND = 15;                                        // how near a slow walker may come

export class Seals {
  constructor(waters, place) { this.w = waters; this.place = place; this.list = []; this.rocks = []; this.at = [1e9, 0]; this.events = []; }

  // low boulders in the sea with water on every side
  // It looks at a few stones at a time, so that no picture has to wait for it
  survey(x, y) { this.at = [x, y]; const stones = []; for (const t of this.w.city.near(x, y, FAR)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const r = ROCK[o[i + 4]]; if (!r) continue; const top = o[i + 2] + r[0] - this.w.sea; if (top > .25 && top < 1.5 && hypot(o[i] - x, o[i + 1] - y) < FAR) stones.push([o[i], o[i + 1], this.w.sea + top, o[i + 3]]); } this.look_ = { stones, good: [] }; }
  search(n) {
    const S = this.w, { stones, good } = this.look_; for (; n-- > 0 && stones.length;) { const r = stones.pop(); let wet = 0, far = 0; for (let k = 0; k < 8; k++) { wet += S.surface(r[0] + cos(k * TAU / 8) * 3.5, r[1] + sin(k * TAU / 8) * 3.5) !== null; far += S.surface(r[0] + cos(k * TAU / 8) * 7, r[1] + sin(k * TAU / 8) * 7) !== null; } if (wet < 8 || far < 6 || good.some((q) => hypot(q[0] - r[0], q[1] - r[1]) < 1.7)) continue; r[4] = []; for (let k = 0; k < 12; k++) { const a = k * TAU / 12, c = cos(a), q = sin(a); if ([4.5, 7, 11].every((d) => S.room(r[0] + c * d, r[1] + q * d) > SHALLOW)) r[4].push(a); } if (r[4].length) good.push(r); }          // stones that touch each other are one bed
    if (!stones.length) { this.rocks = good; this.look_ = null; if (this.wide) { this.fresh = 1; this.wide = false; } }
  }
  update(dt, me, { month = 6, hour = 13 }) {
    const W = this.w; this.t = (this.t || 0) + dt; const gone = hypot(me.x - this.at[0], me.y - this.at[1]); if (gone > 40 || (this.version !== W.city.version && this.t % 2 < dt)) { this.version = W.city.version; this.wide ||= gone > 80; this.survey(me.x, me.y); this.wet = 0; for (let k = 0; k < 24; k++) { const r = 20 + k % 4 * 35, u = me.x + cos(k * 2.4) * r, v = me.y + sin(k * 2.4) * r; if (W.level(u, v) === W.sea && W.depth(u, v) > 2) this.wet++; } } if (this.look_) this.search(this.wide ? 40 : 10);
    for (const s of this.list) s.d = hypot(s.x - me.x, s.y - me.y); this.list = this.list.filter((s) => s.d < (s.stray ? 45 : FAR + 50));
    const n = this.place.months?.[month - 1] ?? 1, want = this.wet > 2 ? Math.round(this.place.often * n * min(1, this.wet / 9) + .3) : 0, beds = min(this.place.resting * n, this.rocks.length), lying = this.list.filter((s) => s.rock).length, first = this.fresh > 0; this.fresh = max(0, (this.fresh ?? 0) - dt);
    if (this.list.length - lying < want && (first || W.rnd() < dt * .3)) this.come(me, first); if (lying < beds && (first || W.rnd() < dt * .05)) this.lie(first ? 24 : 75);
    for (const s of this.list) this.step(s, dt, me, hour);
  }
  fresh_(x, y) { return { x, y, z: 0, a: this.w.rnd(TAU), v: 0, pitch: 0, nod: 0, yaw: 0, yawTo: 0, tail: 0, beat: this.w.rnd(6), deep: 2.5, land: 0, size: this.w.rnd(this.place.length[0], this.place.length[1]) / 1.76, coat: this.w.rnd(.02, .95), state: 'swim', t: this.w.rnd(3, 25), goal: null, d: 99 }; }
  come(me, first) { const W = this.w, p = W.find(me.x, me.y, first ? 14 : 45, first ? 90 : 140, (x, y) => W.level(x, y) === W.sea && W.depth(x, y) > 2.2 && W.open(x, y, 5), 14); if (!p) return; const s = this.fresh_(...p); if (first && W.rnd() < .6) { s.state = 'up'; s.pitch = 1.2; s.deep = .3; s.t = W.rnd(6, 30); } this.list.push(s); }
  // onto a boulder, out of the way of the others: the first one that is free near one already in use, so that they lie together
  lie(from) {
    const W = this.w, taken = this.list.filter((s) => s.rock), free = this.rocks.filter((r) => !taken.some((s) => s.rock === r || hypot(s.x - r[0], s.y - r[1]) < 1.7) && W.alarm(r[0], r[1], r[2], SHY_LAND) < .6 && W.threats.every((t) => hypot(t[0] - r[0], t[1] - r[1]) > from)); if (!free.length) return;
    const by = taken[0], r = by ? free.reduce((a, b) => hypot(a[0] - by.x, a[1] - by.y) < hypot(b[0] - by.x, b[1] - by.y) ? a : b) : W.pick(free), s = this.fresh_(r[0], r[1]); s.rock = r; s.state = 'rest'; s.land = 1; s.a = r[3] + W.rnd(-.3, .3) + (W.rnd() < .5 ? Math.PI : 0); s.z = r[2] + .155 * s.size - .05; s.pitch = 0; s.t = W.rnd(200, 900); this.list.push(s);
  }
  down(s, away = null) { const W = this.w; s.state = 'swim'; s.t = W.rnd(16, 48); s.dip = W.rnd(.6, 1.7) + (away === null ? 0 : 1); s.quick = away === null ? 0 : 1; s.goal = W.find(s.x, s.y, 12, away === null ? 45 : 70, this.sea_(s), 10, away); this.mark('sink', s); }
  // where it can go from here: deep, open sea all the way
  sea_(s, deep = 1.8) { const W = this.w; return (x, y) => W.level(x, y) === W.sea && W.depth(x, y) > deep && W.way(s.x, s.y, x, y, 4, SHALLOW); }
  mark(kind, s) { if (s.d < 120) this.events.push([kind, s.x, s.y, s.size]); }

  step(s, dt, me, hour) {
    const W = this.w, k = s.size, sea = W.sea, up = sea + swell(s.x, s.y); s.t -= dt; const alarm = W.alarm(s.x, s.y, max(s.z, sea), s.state === 'rest' ? SHY_LAND : SHY), by = W.by, flee = by ? atan2(s.y - by[1], s.x - by[0]) : 0, see = atan2(me.y - s.y, me.x - s.x);
    if (s.state === 'rest') {
      // asleep most of the time; a head comes up now and then, and stays up while somebody is near
      if ((s.look = (s.look ?? W.rnd(9)) - dt) < 0) { s.awake = !s.awake && W.rnd() < .55; s.look = s.awake ? W.rnd(3, 8) : W.rnd(8, 26); } const on = s.awake || alarm > .45; s.nod = ease(s.nod, on ? .55 : -.16, 2.2, dt); s.yaw = ease(s.yaw, on ? clamp(wrap(see - s.a), -1, 1) : .15, 2, dt); s.tail = ease(s.tail, on ? .12 : .04 * sin(this.t * .4 + k * 9), 1.5, dt);
      if (!s.rock) { if (alarm > 1 || s.t < 0) { s.state = 'swim'; s.stray = false; } return; }
      if (alarm > 1 || s.t < 0) { const to = by ? flee : s.a, way = s.rock[4].reduce((a, b) => abs(wrap(a - to)) < abs(wrap(b - to)) ? a : b); s.state = 'slip'; s.t = 0; s.from = [s.x, s.y, s.z]; s.goal = [s.x + cos(way) * 4.5, s.y + sin(way) * 4.5]; s.rock = null; s.way = way; } return;
    }
    if (s.state === 'slip') {           // shuffles round, over the edge and head first into the water
      s.t += dt * 2; const q = clamp(s.t / 1.7, 0, 1), to = atan2(s.goal[1] - s.from[1], s.goal[0] - s.from[0]); s.a = wrap(s.a + clamp(wrap(to - s.a), -3.2 * dt, 3.2 * dt)); const go = q * q; s.x = s.from[0] + (s.goal[0] - s.from[0]) * go; s.y = s.from[1] + (s.goal[1] - s.from[1]) * go; const was = s.z; s.z = s.from[2] + (sea - .55 - s.from[2]) * go + .22 * sin(q * Math.PI); s.pitch = -1.0 * smooth(q * 1.3 - .2); s.land = 1 - smooth(q * 1.4); s.nod = ease(s.nod, .1, 4, dt); if (was > sea && s.z <= sea) { this.mark('splash', s); }
      if (q >= 1) { s.deep = .55; s.v = 1.8; s.land = 0; s.state = 'swim'; s.t = W.rnd(18, 45); s.dip = 1.6; s.quick = 1; s.goal = W.find(s.x, s.y, 14, 50, this.sea_(s), 14, by ? flee : s.way); } return;
    }
    const here = W.depth(s.x, s.y); let v = 0, deep = s.deep, pitch = 0, nod = 0, turn = 0, rate = 1.6; if (here < SHALLOW && !W.stone(s.x, s.y)) return this.leave(s, dt, here);
    if (s.state === 'up') {             // upright in the water, only the head out, watching
      pitch = 1.2; nod = -1.14; deep = .385 * k - .055 + .012 * sin(this.t * .9 + k * 20); if ((s.look = (s.look ?? 0) - dt) < 0) { s.look = W.rnd(2, 6); s.mind = s.d < 70 && W.rnd() < .65; s.yawTo = W.rnd(-1.1, 1.1); } turn = (s.mind ? clamp(wrap(see - s.a), -1, 1) : s.yawTo * .25) * .8; s.yaw = ease(s.yaw, s.mind ? clamp(wrap(see - s.a), -.8, .8) * .6 : s.yawTo * .6, 1.8, dt); v = .05;
      if (alarm > 1) this.down(s, flee); else if (s.t < 0) { if (W.rnd() < .3) { s.state = 'cruise'; s.t = W.rnd(6, 16); s.goal = W.find(s.x, s.y, 10, 30, this.sea_(s, 1.6), 8); } else this.down(s); }
    } else if (s.state === 'cruise') {  // swims along with its head out
      pitch = .7; nod = -.58; deep = .28 * k - .05; v = .75; s.yaw = ease(s.yaw, 0, 2, dt); if (alarm > 1) this.down(s, flee); else if (s.t < 0) this.down(s);
    } else {                            // below the surface
      const rise = s.t < 1.9; v = rise ? .5 : s.quick ? 2.6 : 1.25; deep = rise ? .385 * k - .055 : min(s.dip ?? 1.2, here - .45); pitch = rise ? 1.2 : clamp((s.deep - deep) * .7, -.75, .75); nod = rise ? -1.14 : -pitch * .3; rate = rise ? 1.7 : .8; s.yaw = ease(s.yaw, 0, 3, dt);
      if (s.t < 0) { if (alarm > .8 || here < DEEP - .2 || !W.open(s.x, s.y, 2)) { s.t = 8; s.quick = alarm > .8 ? 1 : 0; s.goal = W.find(s.x, s.y, 12, 60, this.sea_(s), 12, by ? flee : null); if (!s.goal && here < DEEP - .2) { s.stray = true; s.state = 'cruise'; } } else { s.state = 'up'; s.t = W.rnd(9, 34) * (hour < 6 || hour > 21 ? 1.6 : 1); s.look = .4; this.mark('rise', s); } }
      if (s.quick && s.t < 9 && alarm < .5) s.quick = 0;
    }
    if (s.goal && s.state !== 'up') { const dx = s.goal[0] - s.x, dy = s.goal[1] - s.y; if (hypot(dx, dy) < 2.5) s.goal = s.state === 'swim' ? W.find(s.x, s.y, 10, 40, this.sea_(s), 8) : null; else turn = clamp(wrap(atan2(dy, dx) - s.a) * 1.3, -1.1, 1.1); }
    // the shore ahead: round in a wide curve, slower the closer it is, and never on into water that is too shallow
    if ((s.probe = (s.probe ?? 0) - dt) < 0 && v > .1) { s.probe = .15; const ahead = 3 + v * 2, to = W.heading(s.x, s.y, s.a, ahead, SHALLOW + .25); s.turnTo = to === null ? W.out(s.x, s.y, SHALLOW + .25) : abs(wrap(to - s.a)) > .01 ? to : null; if (s.turnTo !== null) s.goal = null; }
    if (s.turnTo != null && v > .1) { const off = wrap(s.turnTo - s.a); turn = clamp(off * 1.5, -.8, .8); v = min(v, abs(off) > 1.2 ? .7 : 1.1); }
    const least = FLOAT * k, most = max(least, min(here, W.depth(s.x + cos(s.a) * 2, s.y + sin(s.a) * 2)) - .28);
    s.land = s.land > .02 ? ease(s.land, 0, 2, dt) : 0; s.pitch = ease(s.pitch, pitch, rate, dt); s.nod = ease(s.nod, nod, rate * 1.3, dt); s.deep = ease(s.deep, max(least, deep), rate, dt); if (s.deep > most) s.deep = max(most, s.deep - 2.5 * dt);          // it follows the ground up in time
    s.v = ease(s.v, v, 1.2, dt); s.turn = ease(s.turn || 0, turn, 2, dt); s.a = wrap(s.a + s.turn * dt);
    const x = s.x + cos(s.a) * s.v * dt, y = s.y + sin(s.a) * s.v * dt, there = W.room(x, y); if (there > SHALLOW || there >= W.room(s.x, s.y) || W.stone(s.x, s.y)) { s.x = x; s.y = y; } else s.v *= 1 - min(1, 4 * dt);
    s.beat += dt * (1.6 + s.v * 3.4); s.tail = ease(s.tail, sin(s.beat) * clamp(.06 + s.v * .22, 0, .42) - s.turn * .25, 9, dt); s.z = (s.deep < 1.2 ? up : sea) - s.deep;
  }
  // In water too shallow to swim, for instance when a beach was loaded after the seal: on its belly along the ground to where it is
  // deep, or, when that is nowhere near, it lies there and rests until nobody is close.
  leave(s, dt, here) {
    const W = this.w, k = s.size, bed = W.bed(s.x, s.y), belly = bed + .155 * k - .03, wet = here > 0 ? W.sea - FLOAT * k : -1e9; if (s.state !== 'swim') { s.state = 'swim'; s.t = 12; } s.quick = 0; s.goal = null; s.t = max(s.t, 6);
    if ((s.probe = (s.probe ?? 0) - dt) < 0) { s.probe = .4; s.turnTo = W.out(s.x, s.y, SHALLOW + .1); } if (s.turnTo == null) { s.state = 'rest'; s.rock = null; s.land = 1; s.pitch = 0; s.z = belly; s.t = 60; s.stray = true; return; }
    const off = wrap(s.turnTo - s.a), v = abs(off) > 1 ? .12 : .6; s.turn = ease(s.turn || 0, clamp(off * 1.5, -.9, .9), 2, dt); s.a = wrap(s.a + s.turn * dt); s.v = ease(s.v, v, 1.5, dt); s.x += cos(s.a) * s.v * dt; s.y += sin(s.a) * s.v * dt;
    s.pitch = ease(s.pitch, 0, 2, dt); s.nod = ease(s.nod, .25, 2, dt); s.yaw = ease(s.yaw, 0, 2, dt); s.land = ease(s.land, here < .2 ? 1 : 0, 2, dt); s.beat += dt * 4; s.tail = ease(s.tail, .2 * sin(s.beat), 5, dt); const z = max(belly, wet); s.z += clamp(z - s.z, -1.2 * dt, 1.2 * dt); s.deep = max(FLOAT * k, W.sea - s.z);
  }
}
