// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rabbits of a few lawns: they graze, hop a little further, sit up to look round, wash their faces, and now and then one leaps for no
// reason at all. Whoever comes near slowly is stared at. Come closer, or come fast, and they bolt, one after the other, in zigzags, and
// stop at a safe distance to look back. Nobody can catch or hurt one. On which lawns they live, and when, is in the city's wildlife.json
// under "rabbits". Everywhere else this file isn't even loaded, see world/sealife.js. Nothing drawn here, see world/rabbits.js.
import { TAU, clamp, ease, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, abs, sign, round, PI } = Math;

// m, m/s and seconds. The speeds are guesses, on the safe side of what a rabbit can do
export const HOW = { shy: 2.2, quick: .85, wary: 2.4, run: 8.5, lope: 1.05, apart: .55, calm: 9, seen: 135, gone: 175, hidden: 45 };
export const COATS = 6;
const LONG = { lope: .34, run: 1.15 };      // m from one landing to the next

export class Rabbits {
  constructor(waters, place) { this.w = waters; this.place = place; this.homes = place.at.map(([x, y, r]) => ({ x, y, r, list: [], met: false })); this.max = 9; this.t = 0; }
  get list() { return this.homes.flatMap((h) => h.list); }
  // Lawn all round, dry, and nothing standing on it: no wall, no bench, no trunk
  lawn(x, y) { const { city, terrain, sky } = this.w; return !!city.soft?.(x, y) && !city.sand?.(x, y) && sky.top(x, y) - terrain.ground(x, y) < .5 && !sky.deck(x, y) && this.w.surface(x, y) === null; }
  room(x, y, r) { if (!this.lawn(x, y)) return false; for (let k = 0; k < 6; k++) if (!this.lawn(x + cos(k * PI / 3) * r, y + sin(k * PI / 3) * r)) return false; return true; }
  // Who else is on the lawn: people and their dogs, looked up a few times a second. crowd() gives them, once there are any
  around(me) { this.count = .25; this.others = []; const h = this.homes.find((h) => h.list.length); if (!h || !this.crowd) return; for (const p of this.crowd()) if (hypot(p.x - h.x, p.y - h.y) < h.r + 12) this.others.push(p); }
  // How alarmed is a rabbit at x, y, and by whom? A person who strolls or sits there bothers it only from close by, a dog from further away
  alarm(b) { const W = this.w; let a = W.alarm(b.x, b.y, b.z, HOW.shy, HOW.quick), by = W.by; for (const p of this.others || []) { const q = p.dog ? 3.6 + p.v * .8 : 1.25 + p.v * .7, s = q / max(.1, hypot(p.x - b.x, p.y - b.y)); if (s > a && s > 1) { a = s; by = [p.x, p.y, p.z, min(p.v, 3.9)]; } } this.by = by; return a; }
  // how many are out: most around sunrise and sunset, fewer in the middle of the day
  out(month, hour) { const dusk = min(abs(hour - 6.5), abs(hour - 20)); return this.place.months[month - 1] * (.6 + .4 * clamp(1.6 - dusk / 2.5, 0, 1)); }

  update(dt, me, { month = 6, hour = 13 }) {
    this.t += dt; const p = this.last || { x: me.x, y: me.y, a: 0 }, dx = me.x - p.x, dy = me.y - p.y; if (dx * dx + dy * dy > 1e-4) p.a = atan2(dy, dx); p.x = me.x; p.y = me.y; this.last = p; if ((this.count = (this.count ?? 0) - dt) < 0) this.around(me); for (const h of this.homes) {
      const d = hypot(h.x - me.x, h.y - me.y) - h.r; if (d > HOW.gone) { h.list.length = 0; h.met = false; continue; }
      if (!h.met && d < HOW.seen) this.settle(h, me, month, hour); if (!h.list.length) continue;
      for (const b of h.list) this.live(b, h, dt);
    }
  }
  // A home fills once, as somebody comes near, and stays as it is until they are far away: nobody ever sees a rabbit appear.
  // A few places are tried a picture. Whoever arrives in the middle of it all, by a jump on the map, still finds them a few steps away
  settle(h, me, month, hour) {
    const W = this.w, [a, b] = this.place.group; if (h.want === undefined || !h.tries) { h.want = min(this.max, round(W.rnd(a, b) * this.out(month, hour))); h.tries = 0; }
    for (let i = 0; i < 6 && h.tries < 240 && h.list.length < h.want; i++) {
      h.tries++; const near = h.list.length && W.rnd() < .75 ? W.pick(h.list) : null, t = W.rnd(TAU), r = near ? W.rnd(.7, 5) : h.r * Math.sqrt(W.rnd()), x = (near || h).x + cos(t) * r, y = (near || h).y + sin(t) * r, d = hypot(x - me.x, y - me.y);
      if (d < (hypot(h.x - me.x, h.y - me.y) < h.r + 25 ? 9 : HOW.hidden) || hypot(x - h.x, y - h.y) > h.r || h.list.some((o) => hypot(o.x - x, o.y - y) < HOW.apart) || !this.room(x, y, .8)) continue; h.list.push(this.rabbit(x, y, month));
    }
    if (h.list.length >= h.want || h.tries >= 240) { h.met = true; h.tries = 0; }
  }
  rabbit(x, y, month) {
    const W = this.w, young = month > 3 && month < 10 && W.rnd() < .35, r = W.rnd(), coat = r < .44 ? 0 : r < .60 ? 1 : r < .76 ? 2 : r < .85 ? 3 : r < .94 ? 4 : 5;      // most look wild, the others show that their grandparents were pets. The shares are a guess
    return { x, y, z: W.terrain.surface(x, y, W.terrain.ground(x, y) + 1), a: W.rnd(TAU), v: 0, coat, size: young ? W.rnd(.56, .7) : W.rnd(.92, 1.08), young, tone: W.rnd(), state: 'graze', t: W.rnd(1, 7), pose: -1, groom: 0, ear: .2, yaw: 0, yawTo: 0, step: 0, hop: 0, up: 0, tilt: 0, fear: 0, wait: 0 };
  }

  live(b, h, dt) {
    const W = this.w; b.fear = this.alarm(b); const by = this.by; b.t -= dt;
    if (b.state !== 'bolt' && b.fear > 1 && !b.wait) this.warn(b, h); if (b.wait && (b.wait -= dt) <= 0) { b.wait = 0; this.bolt(b, by); }
    if (b.state === 'bolt') this.run(b, h, dt, by); else if (b.fear > 1 / HOW.wary && by && !b.wait) { b.state = 'stare'; b.t = W.rnd(1, 2.5); b.yawTo = clamp(wrap(atan2(by[1] - b.y, by[0] - b.x) - b.a), -1.15, 1.15); }
    else if (b.t < 0) this.next(b, h);
    if (b.state === 'lope' || b.state === 'joy') this.lope(b, h, dt); else if (b.state !== 'bolt') b.v = ease(b.v, 0, 12, dt); this.body(b, dt);
  }
  // one of them bolts and thumps, and whoever sits near takes its word for it a moment later
  warn(b, h) { for (const o of h.list) if (o.state !== 'bolt' && !o.wait) { const d = hypot(o.x - b.x, o.y - b.y); if (o === b) o.wait = .02; else if (d < 7) o.wait = .1 + d * .06 + this.w.rnd(.18); } }
  bolt(b, by) { b.state = 'bolt'; b.t = this.w.rnd(1.3, 2.2); b.way = by ? this.aside(b, by) : b.a + this.w.rnd(-1, 1); b.zig = this.w.rnd(TAU); b.think = 0; }
  // away from whoever comes: from a slow one straight away, from a fast one out of its way to the side
  aside(b, by) {
    const away = atan2(b.y - by[1], b.x - by[0]), was = this.last, v = by[3]; if (v < 4 || !was) return away;
    const side = sin(wrap(away - was.a)) >= 0 ? 1 : -1; return was.a + side * (PI / 2 - .35);
  }
  // what comes next, once nobody is near
  next(b, h) {
    const W = this.w, r = W.rnd(), go = (s, a, c) => { b.state = s; b.t = W.rnd(a, c); }; b.yawTo = 0; const far = hypot(b.x - h.x, b.y - h.y) > h.r;
    if (far || (b.state !== 'lope' && r < .34)) { const a = far ? atan2(h.y - b.y, h.x - b.x) + W.rnd(-.4, .4) : b.a + W.rnd(-1.3, 1.3), l = far ? W.rnd(3, 6) : W.rnd(.35, 2.6); b.to = [b.x + cos(a) * l, b.y + sin(a) * l]; go('lope', 4, 6); }
    else if (r < .72) go('graze', 4, 13); else if (r < .80) go('up', 1.8, 4.5); else if (r < .88) go('wash', 3, 6); else if (r < (b.young ? .92 : .895)) { b.leaps = 1 + round(W.rnd(1.4)); b.to = null; go('joy', 3, 4); } else go('rest', 6, 18);
  }
  // Is there lawn all the way for the next `far` metres, and no other rabbit?
  free(b, a, far) { for (let s = .3; s <= far; s += .45) if (!this.lawn(b.x + cos(a) * s, b.y + sin(a) * s)) return false; return true; }
  move(b, h, dt) {
    const x = b.x + cos(b.a) * b.v * dt, y = b.y + sin(b.a) * b.v * dt; if (!this.lawn(x, y) || (b.state !== 'bolt' && this.others?.some((p) => hypot(p.x - x, p.y - y) < 1.3 && hypot(p.x - x, p.y - y) < hypot(p.x - b.x, p.y - b.y)))) return false;
    for (const o of h.list) if (o !== b) { const d = hypot(o.x - x, o.y - y); if (d < .32 && d < hypot(o.x - b.x, o.y - b.y)) return false; } b.x = x; b.y = y; return true;
  }
  lope(b, h, dt) {
    if (b.state === 'joy') {      // up it goes, with a twist in the air
      b.v = ease(b.v, 1.5, 8, dt); const was = b.step; b.step += b.v * dt / .75; if (b.step % 1 < .5) { b.a = wrap(b.a + sin(b.step % 1 * TAU) * dt * 5 * (b.tone < .5 ? 1 : -1)); b.tilt = sin(b.step % 1 * TAU) * .35; } else b.tilt = 0;
      if (!this.move(b, h, dt) || (Math.floor(b.step) > Math.floor(was) && --b.leaps < 0) || b.t < 0) { b.tilt = 0; this.halt(b, 'stare', 1); } return;
    }
    const dx = b.to[0] - b.x, dy = b.to[1] - b.y, d = hypot(dx, dy); if (d < .12 || b.t < 0) return this.halt(b, this.w.rnd() < .7 ? 'graze' : 'look', this.w.rnd(3, 9));
    const off = wrap(atan2(dy, dx) - b.a); b.a = wrap(b.a + clamp(off * 6, -4, 4) * dt); const p = b.step % 1; b.v = HOW.lope * (b.young ? .85 : 1) * max(.15, cos(off)) * (p < .55 ? 1.45 : .35); b.step += dt * (b.v + .25) / LONG.lope / 1.05; if (!this.move(b, h, dt)) this.halt(b, 'look', 1.5);      // it goes forward in the air and hardly on the ground
  }
  halt(b, state, t) { b.v = 0; b.state = state; b.t = t; }
  run(b, h, dt, by) {
    const W = this.w, near = by ? hypot(by[0] - b.x, by[1] - b.y) : 99; if ((b.t < 0 && near > HOW.calm + (by?.[3] || 0) * 1.1) || b.t < -9) { b.v = ease(b.v, 0, 5, dt); if (b.v < 1.2) { this.halt(b, 'stare', W.rnd(2, 4.5)); return; } } else b.v = min(HOW.run * (b.young ? .85 : 1) * (.93 + b.tone * .14), b.v + 24 * dt);
    if ((b.think -= dt) < 0) {      // looks ahead ten times a second: the best open way, rather away than back, and rather home than out of the park
      b.think = .1; b.zig += .62; const back = atan2(h.y - b.y, h.x - b.x), out = clamp((hypot(b.x - h.x, b.y - h.y) - h.r * .8) / 12, 0, 1.4), away = near < 14 && by ? atan2(b.y - by[1], b.x - by[0]) : b.way; if (near < 4) b.way = away; let best = -1e9, to = b.a;
      for (let k = -6; k <= 6; k++) { const a = b.a + k * .42; let s = cos(a - b.way - sign(sin(b.zig)) * .5) * 1.2 + cos(a - away) * (near < 14 ? .9 : .2) + cos(a - back) * out - abs(k) * .035; if (!this.free(b, a, 1.4)) s -= 6; else if (!this.free(b, a, 3.6)) s -= 1.1; if (s > best) { best = s; to = a; } } b.dir = to; b.shut = best < -3;
    }
    const off = wrap(b.dir - b.a); b.a = wrap(b.a + clamp(off * 12, -11, 11) * dt); b.tilt = ease(b.tilt, 0, 9, dt); if (abs(off) > .9 || b.shut) b.v = min(b.v, 3.2); b.step += dt * b.v / LONG.run; if (!this.move(b, h, dt)) { b.v = min(b.v, 1); b.a = wrap(b.a + (b.tone < .5 ? 1 : -1) * 7 * dt); }
    if (by && by[3] > 4 && near < by[3] * .45 + 1.5) this.spring(b, by, dt);
  }
  // somebody fast is almost there: a jump aside, out of the line of the wheels, whichever way the rabbit was running
  spring(b, by, dt) {
    const a = this.last.a, x = b.x - by[0], y = b.y - by[1], on = x * cos(a) + y * sin(a), side = y * cos(a) - x * sin(a); if (on < -.5 || abs(side) > 1.3) return;
    for (const k of side < 0 ? [-1, 1] : [1, -1]) { const u = b.x - sin(a) * k * 7 * dt, v = b.y + cos(a) * k * 7 * dt; if (this.lawn(u, v)) { b.x = u; b.y = v; return; } }
  }
  // how it holds itself: pose -1 nose in the grass, 0 sitting, 1 upright on its hind legs; ear 0 up, 1 flat on the back
  body(b, dt) {
    const s = b.state, W = this.w, still = s === 'graze' || s === 'rest' || s === 'look' || s === 'up'; if (still && (b.see = (b.see ?? 0) - dt) < 0) { b.see = W.rnd(.8, 4); b.yawTo = s === 'graze' ? W.rnd(-.3, .3) : W.rnd(-.9, .9); b.earTo = W.rnd(0, .3); }
    const pose = s === 'graze' ? -1 : s === 'up' ? 1 : s === 'stare' ? (b.tone > .6 && b.fear < .75 ? .8 : .16) : s === 'look' ? .12 : 0, ear = s === 'bolt' ? .85 : s === 'rest' ? .75 : s === 'stare' || s === 'up' ? 0 : s === 'wash' ? .5 : b.earTo ?? .2, go = s === 'bolt' ? .55 + .45 * min(1, b.v / 7) : s === 'joy' ? .8 : s === 'lope' ? .34 : 0;
    b.pose = ease(b.pose, pose, s === 'bolt' ? 20 : 5.5, dt); b.groom = ease(b.groom, s === 'wash' ? 1 : 0, 5, dt); b.ear = ease(b.ear, ear, 8, dt); b.yaw = ease(b.yaw, s === 'bolt' || s === 'lope' ? 0 : b.yawTo, s === 'stare' ? 12 : 5, dt); b.hop = ease(b.hop, go, go > b.hop ? 22 : 12, dt); if (!go && b.hop < .04) { b.hop = 0; b.step = Math.floor(b.step) + .75; } if (s !== 'joy' && s !== 'bolt') b.tilt = ease(b.tilt, 0, 9, dt);
    b.up = s === 'joy' ? .20 * max(0, sin(b.step % 1 * TAU)) * b.size : 0; const z = W.terrain.surface(b.x, b.y, b.z + .4); b.z = abs(z - b.z) > .5 ? z : ease(b.z, z, 18, dt);
  }
}
