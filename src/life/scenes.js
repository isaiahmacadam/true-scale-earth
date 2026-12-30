// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small scenes that a place is known for, listed under "scenes" in cities/<city>/people.json: somebody playing the guitar with a few
// listeners. A scene starts when you come near, keeps to its hours and its weather, and its people step aside like all the others.
// The people belong to life/people.js; here is only what they do. What they hold is in `things`, for world/play.js to draw.
import { WEAR } from '../world/figures.js';
import { bones, BONES, CLIPS, JOINT } from './gait.js';
import { swell } from '../world/swell.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), { cos, sin, hypot, atan2, min, max, abs, PI } = Math;
const START = 135, END = 185, LOOSE = ['umbrella', 'phone', 'cup', 'tote', 'pack'];      // metres from you where a scene begins and ends
const HAND = { R: BONES.indexOf('handR'), L: BONES.indexOf('handL') };

export class Scenes {
  constructor(people, sites = []) { this.people = people; this.events = this.neighbours = null; this.on = []; this.heard = []; this.nets = []; this.wait = 0; this.seen = 0; this.sites = sites.map((s) => ({ ...s, on: null })); }
  // the things people hold or play with, by kind: { x, y, z, a, tilt, size }
  get things() { return [...this.nets, ...this.neighbours?.things || [], ...this.on.flatMap((s) => s.things)]; }
  clear() { for (const s of this.on) { s.site.on = null; s.leave?.(); } this.on.length = this.nets.length = 0; this.wait = this.seen = 0; this.events?.clear(); this.neighbours?.clear(); }
  // is the place there at this time of the year? needs: a model of the city it belongs to, days: the first and last day of the year
  up(s, day) { return (!s.needs || this.people.man.models.includes(s.needs)) && (!s.days || (day >= s.days[0] && day <= s.days[1])); }
  // may it happen now? hours: pairs of from and to; warm: the least warmth, in degrees; sun: only under a clear sky
  fits(s, { hour, rain, temp, day }) { return KIND[s.what] && (rain < .3 || s.indoors) && (!s.sun || this.people.sky === 'clear') && s.players !== false && this.up(s, day) && temp >= (s.warm ?? -9) && (s.hours || [[10, 21]]).some(([a, b]) => hour >= a && hour < b); }
  step(dt, me, now) {
    this.heard.length = 0; const P = this.people;
    if ((this.wait -= dt) < 0) { this.wait = .7; for (const s of this.sites) { const d = hypot(s.at[0] - me.x, s.at[1] - me.y), fits = this.fits(s, now) && !this.events?.takes(s, now); if (!s.on && fits && d < START && (d > 45 || this.seen < 4) && !me.loud && P.tileAt(...s.at) && P.near?.some((w) => w.ok)) { s.on = new KIND[s.what](this, s, me, now); this.on.push(s.on); } else if (s.on && (d > END || (!fits && d > 50))) this.end(s.on); } if (P.near?.some((w) => w.ok)) this.seen++; this.hang(me, now); }
    this.events?.step(dt, me, now); this.neighbours?.step(dt, me, now); for (const s of this.on) s.step(dt, me);          // life/events.js, life/neighbours.js
  }
  // the volleyball nets hang all summer, whether somebody plays or not
  hang(me, { day }) { const T = this.people.terrain; this.nets = this.sites.filter((s) => s.net && hypot(s.at[0] - me.x, s.at[1] - me.y) < 300 && this.up(s, day) && this.people.tileAt(...s.at)).map((s) => ({ kind: 'net', x: s.at[0], y: s.at[1], z: T.surface(...s.at, T.ground(...s.at) + 1), a: s.a + Math.PI / 2, long: s.net })); }
  end(s) { s.leave?.(); for (const p of s.cast) p.gone = true; for (const d of s.dogs || []) d.gone = true; s.site.on = null; this.on = this.on.filter((o) => o !== s); }
  say(kind, x, y, z) { this.heard.push([kind, { x, y, z }]); }

  // somebody who belongs to a scene, standing at a place and looking at another. easy: not in office clothes or a skirt, as people dress for a park
  put(role, x, y, look, clip, what) {
    const P = this.people, near = P.near.find((w) => w.ok), p = P.add(role, near, 0, 1, what), T = P.terrain; P.bare(p, LOOSE); if (['umbrella', 'phone', 'cup'].includes(p.holds)) p.holds = '';
    p.stay = p.easy = true; p.x = x; p.y = y; p.z = p.foot = T.surface(x, y, T.ground(x, y) + 1); p.a = p.face = atan2(look[1] - y, look[0] - x); p.still = clip; P.clipTo(p, clip, true); P.pose(p, 0); return p;
  }
  // a movement that is played once from its start and then held
  act(p, clip) { this.people.clipTo(p, clip); p.still = clip; p.phase = 0; p.once = true; }
  idle(p, clip) { this.people.clipTo(p, clip); p.still = clip; p.once = false; }
  hand(p, side = 'R') {        // where a hand is, a few centimetres beyond the wrist
    const n = HAND[side], h = p.height, a = p.a + (p.veer || 0), c = cos(a), s = sin(a), J = JOINT[n], m = p.live, b = m ? null : bones(CLIPS[p.clip].pose(p.phase % 1))[n];      // m: the pose with feet that hold, life/footwork.js
    const [x, y, z] = [0, 1, 2].map((k) => m ? m[n * 12 + k * 4] * J[0] + m[n * 12 + k * 4 + 1] * (J[1] - .08) + m[n * 12 + k * 4 + 2] * J[2] + m[n * 12 + k * 4 + 3] : b.p[k] + b.r[k * 3 + 1] * -.08); return [p.x + p.ox + (c * x + s * z) * h, p.y + p.oy + (s * x - c * z) * h, p.z + y * h];
  }
  // room for one person, off the road, out of the places that stay free (`keep` in people.json), and never in a building: a class once stood on the lawn that the land has below a hall
  free(x, y) { const P = this.people; if (P.place?.keep?.some(([u, v, r]) => hypot(x - u, y - v) < r)) return false; const z = P.terrain.surface(x, y, P.terrain.ground(x, y) + 1); return P.free(x, y, z, .35) && P.city.step(x, y) !== 0 && !P.skyline?.roofed(x, y); }
}

// A guitar player and a few people who stopped to listen. Between two songs they clap.
class Music {
  constructor(all, site) {
    this.all = all; this.site = site; const P = all.people, [x, y] = site.at, r = P.rnd, f = atan2(site.look[1] - y, site.look[0] - x); this.player = all.put('music', x, y, site.look, 'strum'); this.player.notice = false; this.cast = [this.player]; this.things = [{ kind: 'guitar', of: this.player, a: this.player.a }]; this.clock = 0; this.playing = true; this.clap = 0; this.sound = null;
    const n = 3 + Math.floor(r() * 3), used = []; for (let i = 0; i < 24 && used.length < n; i++) { const t = f + (r() - .5) * 2.1, d = 3 + r() * 1.7, X = x + cos(t) * d, Y = y + sin(t) * d; if (used.some((u) => hypot(u[0] - X, u[1] - Y) < .75) || !all.free(X, Y)) continue; used.push([X, Y]); const p = all.put(r() < .2 ? 'elder' : 'gather', X, Y, site.at, ['listen', 'standPockets', 'listen', 'stand'][used.length % 4]); p.rest = p.clip; this.cast.push(p); }
  }
  step(dt) {
    const S = this.sound, was = this.playing; this.clock += dt; this.playing = S ? S.playing !== false : this.clock % 118 < 106; if (was && !this.playing) this.clap = 5.5; this.clap -= dt; this.all.idle(this.player, this.playing ? 'strum' : 'strumRest');
    this.cast.forEach((p, i) => { if (i) { const on = this.clap > .25 * (i % 4) && this.clap < 5.5 - .35 * (i % 5); this.all.idle(p, on ? 'clap' : p.rest); } });
  }
}

// Somebody throws a frisbee for a dog, which runs after it, jumps for it and brings it back. Now and then it misses.
const REST = [.9, .5];                                   // where the dog waits beside its human: metres ahead, to the side
class Frisbee {
  constructor(all, site) {
    this.all = all; this.site = site; const P = all.people, r = P.rnd, [x, y] = site.at; this.reach = hypot(site.to[0] - x, site.to[1] - y); this.dir = atan2(site.to[1] - y, site.to[0] - x); const p = this.player = all.put('dog', x, y, site.to, 'stand'); p.notice = false; this.cast = [p]; this.hold(p);
    const d = this.dog = { with: p, free: true, x: x + cos(p.a) * REST[0], y: y + sin(p.a) * REST[0], z: p.z, a: p.a + PI, v: 0, phase: 0, size: .85 + r() * .35, coat: Math.floor(r() * 6), tilt: 0, up: 0 }; this.dogs = [d]; P.dogs.push(d); this.disc = { kind: 'disc', x, y, z: p.z + 1, a: 0, tilt: 0, tone: [[.85, .16, .10, 1], [.95, .62, .08, 1], [.10, .38, .75, 1]][Math.floor(r() * 3)] }; this.things = [this.disc]; this.pause = 1; this.next('wait');
    if (r() < .6) { const q = all.put('gather', x - cos(this.dir + .8) * 1.5, y - sin(this.dir + .8) * 1.5, site.to, 'standPockets'); this.cast.push(q); }
  }
  hold(p) { p.wear &= ~(WEAR.coat | WEAR.skirt); p.tone2[2] = p.wear; }
  next(state) { this.state = state; this.t = 0; }
  step(dt, me) {
    const { all, player: p, dog: d, disc: o } = this, P = all.people, T = P.terrain; this.t += dt; const ground = (x, y, z) => T.surface(x, y, z + .7), hx = p.x + p.ox, hy = p.y + p.oy;
    const run = (x, y, fast) => { const dx = x - d.x, dy = y - d.y, l = hypot(dx, dy); d.v += clamp(min(fast, l * 3.2) - d.v, -14 * dt, 9 * dt); if (l > .08) d.a = wrap(d.a + clamp(wrap(atan2(dy, dx) - d.a), -dt * 7, dt * 7)); const c = l > 2 ? cos(d.a) : dx / (l || 1), s = l > 2 ? sin(d.a) : dy / (l || 1); d.x += c * d.v * dt; d.y += s * d.v * dt; d.phase += d.v * dt / (.75 * d.size + .35); return l; };
    // it never runs into you
    const X = d.x - me.x, Y = d.y - me.y, D = hypot(X, Y) || .01; if (D < 1 && !me.loud) { d.x += X / D * (1 - D); d.y += Y / D * (1 - D); }
    const mouth = () => { const k = d.size; o.x = d.x + cos(d.a) * .56 * k; o.y = d.y + sin(d.a) * .56 * k; o.z = d.z + (.63 + d.tilt * .5) * k; o.a = d.a; o.tilt = .15; }, hand = () => { [o.x, o.y, o.z] = all.hand(p); o.a = p.a; o.tilt = .25; };
    if (this.state === 'wait') { hand(); const x = hx + cos(p.a) * REST[0] - sin(p.a) * REST[1], y = hy + sin(p.a) * REST[0] + cos(p.a) * REST[1]; if (run(x, y, 2.5) < .4) d.a = wrap(d.a + clamp(wrap(atan2(hy - d.y, hx - d.x) - d.a), -dt * 4, dt * 4)); p.face = this.dir; all.idle(p, 'stand'); if (this.t > 1.6 + this.pause) { const r = P.rnd, a = this.aim = this.dir + (r() - .5) * .24; p.face = a; this.far = this.reach * (.72 + r() * .28); this.miss = r() < .2; all.act(p, 'throwDisc'); this.next('throw'); } }
    else if (this.state === 'throw') {      // the dog is off before the disc is
      hand(); if (this.t > .3) run(hx + cos(this.aim) * this.far, hy + sin(this.aim) * this.far, 7.5); if (p.phase >= .57) { this.from = [o.x, o.y, o.z]; this.to = [hx + cos(this.aim) * this.far, hy + sin(this.aim) * this.far]; this.to.push(ground(...this.to, p.z + 2)); this.time = this.far / 9.5; this.bend = (P.rnd() - .5) * 3; all.say('frisbee-throw', o.x, o.y, o.z); this.next('fly'); }
    } else if (this.state === 'fly') {
      const t = min(1, this.t / this.time), [x0, y0, z0] = this.from, [x1, y1, z1] = this.to, end = z1 + (this.miss ? .05 : 1.12 * d.size), side = sin(t * PI) * this.bend, c = cos(this.aim), s = sin(this.aim), ease = t * (1.25 - .25 * t); o.x = x0 + (x1 - x0) * ease - s * side; o.y = y0 + (y1 - y0) * ease + c * side; o.z = z0 + (end - z0) * t + 4 * t * (1 - t) * (this.miss ? 1.3 : 2.1); o.a += dt * 22; o.tilt = -side * .06;
      const left = max(.05, this.time - this.t), bx = x1 - c * .5 * d.size, by = y1 - s * .5 * d.size; run(bx, by, this.miss ? 6 : clamp(hypot(bx - d.x, by - d.y) / left * 1.12, 2, 9.5)); if (!this.miss && left < .3) { d.up = sin((1 - left / .3) * PI / 2); }
      if (t === 1) { if (this.miss) this.next('fetch'); else { this.caught = hypot(o.x - d.x, o.y - d.y) < 1.8; if (this.caught) { all.say('frisbee-catch', o.x, o.y, o.z); this.next('back'); } else this.next('fetch'); } }
    } else if (this.state === 'fetch') { o.z += (ground(o.x, o.y, o.z) + .03 - o.z) * min(1, dt * 9); o.tilt = 0; if (run(o.x, o.y, 6) < .55 * d.size + .1 || this.t > 9) this.next('back'); }
    else if (this.state === 'back') { mouth(); const l = run(hx + cos(p.a) * .85, hy + sin(p.a) * .85, this.t < .25 ? 1 : 4.6); if (l < .25) { p.face = atan2(d.y - hy, d.x - hx); all.act(p, 'take'); this.next('give'); } }
    else if (this.state === 'give') { d.v = 0; d.a = wrap(d.a + clamp(wrap(atan2(hy - d.y, hx - d.x) - d.a), -dt * 6, dt * 6)); if (p.phase < .5) mouth(); else hand(); if (p.phase >= .99) { this.pause = P.rnd() * 3; this.next('wait'); } }
    if (this.state !== 'fly') d.up = max(0, d.up - dt * 3.2); d.tilt = d.up * .75; const z = ground(d.x, d.y, d.foot ?? d.z); d.lift = d.up * .42 * d.size; d.z = (d.foot = (d.foot ?? z) + (z - (d.foot ?? z)) * min(1, dt * 10)) + d.lift; p.a = wrap(p.a + clamp(wrap(p.face - p.a), -dt * 4, dt * 4));
  }
}

// Two against two on the sand: serve, pass, set and spike, until somebody doesn't reach the ball. The ball flies by itself between two
// touches, and whoever is to touch it next is already running there. Nobody keeps score.
const G = 9.81, NET = 2.43, LONG = 8, WIDE = 4;          // metres: the net, and half the court along and across
class Volleyball {
  constructor(all, site) {
    this.all = all; this.site = site; this.c = cos(site.a); this.s = sin(site.a); const P = all.people; this.floor = P.terrain.surface(...site.at, P.terrain.ground(...site.at) + 1);
    this.cast = [[-1, -1.7], [-1, 1.7], [1, -1.7], [1, 1.7]].map(([side, across]) => { const at = this.map(side * 5, across), p = all.put('jog', ...at, site.at, 'ready', 'volleyball'); p.side = side; p.home = [side * 5, across]; p.goal = p.home; p.moves = true; p.fast = 0; p.tone2[0] = p.tone[0];           // barefoot in the sand
      return p; });
    this.ball = { kind: 'ball', x: 0, y: 0, z: 0, a: 0, tilt: 0 }; this.things = [this.ball]; this.server = this.cast[0]; this.dead(P.rnd() * 2);
  }
  // court to map: along (over the net) and across
  map(u, v) { return [this.site.at[0] + this.c * u - this.s * v, this.site.at[1] + this.s * u + this.c * v]; }
  court(x, y) { const X = x - this.site.at[0], Y = y - this.site.at[1]; return [this.c * X + this.s * Y, this.c * Y - this.s * X]; }
  mate(p) { return this.cast.find((q) => q !== p && q.side === p.side); }
  dead(wait = 0) { this.state = 'serve'; this.t = -2.2 - wait; const p = this.server; for (const q of this.cast) q.goal = q.home; p.goal = [p.side * (LONG + .4), p.home[1] * .6]; this.holder = p; }
  // sends the ball from where it is to a point of the court, over a given top; returns how long it flies
  send(u, v, z, top) { const [x, y] = this.map(u, v), b = this.ball, up = Math.sqrt(2 * G * max(.05, top - b.z)), T = (up + Math.sqrt(2 * G * max(.02, top - z))) / G; this.fly = { x: b.x, y: b.y, z: b.z, vx: (x - b.x) / T, vy: (y - b.y) / T, vz: up, T, t: 0 }; this.end = [u, v, z]; return T; }
  // the top a ball needs to clear the net by a hand on its way to u
  over(u, z, least) { const [u0] = this.court(this.ball.x, this.ball.y), z0 = this.ball.z, k = clamp(-u0 / (u - u0), .02, .98), need = this.floor + NET + .3; let top = max(least, z0 + .05, z + .05); for (let i = 0; i < 40; i++, top += .15) { const up = Math.sqrt(2 * G * (top - z0)), T = (up + Math.sqrt(2 * G * (top - z))) / G, t = T * k; if (z0 + up * t - G / 2 * t * t > need) break; } return top; }
  // who touches it next, how, and where they have to stand for it
  give(p, clip, u, v, back) { this.next = { p, clip }; const f = p.side * back; p.goal = [u + f, v]; }
  step(dt, me) {
    const { all, ball: b } = this, P = all.people, r = P.rnd; this.t += dt;
    if (this.state === 'serve') {
      const p = this.holder; [b.x, b.y, b.z] = all.hand(p, 'L'); b.z += .10; if (this.t > 0 && p.fast < .2) { all.act(p, 'spike'); this.state = 'toss'; this.fly = { x: b.x, y: b.y, z: b.z, vx: -p.side * this.c * .35, vy: -p.side * this.s * .35, vz: 4.6, t: 0, T: 9 }; }
    } else {
      const f = this.fly; f.t += dt; const t = f.t; b.x = f.x + f.vx * t; b.y = f.y + f.vy * t; b.z = f.z + f.vz * t - G / 2 * t * t; b.a += dt * 3;
      if (this.state === 'toss') { if (this.holder.clip === 'spike' && this.holder.phase >= .46) { const p = this.holder; b.z = max(b.z, this.floor + 2.25 * p.height); all.say('ball-hit', b.x, b.y, b.z); p.goal = p.home; this.cross(p, 1.2); this.state = 'rally'; this.touches = 0; } }
      else if (this.state === 'rally') { const n = this.next, left = f.T - t; if (n && !n.on && left < CLIPS[n.clip].secs * (n.clip === 'spike' ? .46 : .45)) { n.on = true; all.act(n.p, n.clip); } if (left <= 0) this.touch(); }
      else if (b.z < this.floor + .11) { f.x = b.x; f.y = b.y; f.z = this.floor + .11; f.t = 0; f.vx *= .3; f.vy *= .3; f.vz = abs(f.vz - G * t) * .22; if (f.vz < .5) { f.vz = 0; f.vx = f.vy = 0; b.z = this.floor + .105; } if (this.t > 1.8) { this.server = this.cast[(this.cast.indexOf(this.server) + 1 + Math.floor(r() * 2)) % 4]; this.dead(r() * 2.5); } }
    }
    for (const p of this.cast) this.run(p, dt, me);
  }
  // over the net: into the other half, where the nearer of the two gets it, or nobody
  cross(p, least = 0) {
    const r = this.all.people.rnd, side = -p.side, u = side * (3 + r() * 3.6), v = (r() - .5) * 6.4, two = this.cast.filter((q) => q.side === side).sort((a, b) => this.away(a, u, v) - this.away(b, u, v)), q = two[0], T = this.send(u, v, this.floor + .86, this.over(u, this.floor + .86, this.ball.z + least)), can = this.away(q, u, v) < T * 4.6 + .3 && r() > .13; this.touches = 0;
    if (can) this.give(q, 'bump', u, v, .45); else { this.next = null; q.goal = [u + side * .5, v]; }
  }
  away(p, u, v) { const [a, b] = this.court(p.x, p.y); return hypot(a - u, b - v); }
  touch() {
    const n = this.next, b = this.ball, r = this.all.people.rnd; if (!n || this.away(n.p, ...this.court(b.x, b.y)) > 1.25) { this.state = 'down'; this.t = 0; this.fly = { ...this.fly, x: b.x, y: b.y, z: b.z, vz: this.fly.vz - G * this.fly.t, t: 0 }; this.next = null; this.all.say('ball-sand', b.x, b.y, this.floor); return; }
    const p = n.p, q = this.mate(p), side = p.side; this.all.say('ball-hit', b.x, b.y, b.z); this.touches++; p.goal = p.home;
    if (n.clip === 'bump') { const u = side * (1.4 + r() * .8), v = q.home[1] * .5 + (r() - .5); this.send(u, v, this.floor + 1.95, this.floor + 4.6 + r() * .8); this.give(q, 'set', u, v, .18); }
    else if (n.clip === 'set') { const u = side * (.9 + r() * .4), v = clamp(q.home[1] + (r() - .5) * 1.5, -3.4, 3.4); this.send(u, v, this.floor + 2.5, this.floor + 4.4 + r() * .7); this.give(q, 'spike', u, v, .35); }
    else this.cross(p);
  }
  run(p, dt, me) {
    const [x, y] = this.map(...p.goal), dx = x - p.x, dy = y - p.y, l = hypot(dx, dy), busy = p.once && p.phase < .97; p.fast += clamp(min(4.8, l * 4.5) - p.fast, -16 * dt, 13 * dt); if (l > .01) { const k = min(1, p.fast * dt / l); p.x += dx * k; p.y += dy * k; }
    const far = p.fast > 1 && l > .35; p.v = far ? p.fast : 0; p.want = far && l > 1.6 ? atan2(dy, dx) : atan2(this.ball.y - p.y, this.ball.x - p.x); if (hypot(this.ball.x - p.x, this.ball.y - p.y) < .5 || p === this.holder && this.state === 'serve') p.want = atan2(-p.side * this.s, -p.side * this.c); p.a = wrap(p.a + clamp(wrap(p.want - p.a), -dt * 9, dt * 9));
    const mx = p.x - me.x, my = p.y - me.y, m = hypot(mx, my); if (m < .8 && m > .01) { p.x += mx / m * (.8 - m); p.y += my / m * (.8 - m); }       // round you, never through you
    const T = this.all.people.terrain; p.z += (T.surface(p.x, p.y, p.z + .6) - p.z) * min(1, dt * 8); if (!busy) this.all.idle(p, far ? 'jog' : p === this.holder && this.state === 'serve' ? 'standCup' : 'ready');
  }
}

// A warm day at the beach: people on towels, somebody swimming along the shore, children who build a castle in the wet sand and
// others who run from the waves. Everything is placed from the water's edge, u metres towards the land (minus) or out to sea (plus),
// v metres along it. Swimmers stay within OUT of where it gets deep, inside where the City's lifeguards watch, and come out before a seaplane does.
const OUT = 24, SWIM = [136, 250], TOWELS = [[.70, .10, .07, 1], [.06, .24, .42, 1], [.88, .60, .10, 1], [.10, .38, .30, 1], [.80, .76, .62, 1], [.45, .10, .30, 1]];      // the days with lifeguards, 16 May to 7 September
const SHADE = { sunbathe: [1.0, .05, .34], sunbatheKnee: [.95, .0, .34], book: [1.0, .05, .34], sandSit: [.72, .32, .32], sandKnees: [.52, .2, .32], dig: [.42, .02, .28] };          // the shade under each: half length, how far ahead, half width
// Whoever sits or lies on the ground: with the shade below them, and a low wall so that you walk round them
// How a towel or a mat lies on ground that slopes: its height in the middle and how far it rises per metre, forward and to the left. It touches
// the highest spot below it, as cloth on a hump does. Whoever lies on it slopes with it (p.tip, life/footwork.js).
export function bed(T, x, y, a, city) {
  const c = cos(a), s = sin(a), h = (f, e) => { const X = x + c * f - s * e, Y = y + s * f + c * e; return T.surface(X, Y, T.ground(X, Y) + 1) + (city?.sward?.(X, Y) ?? 0); }, F = [-.9, -.45, 0, .45, .9], E = [-.44, 0, .44]; let sum = 0, up = 0, side = 0, ff = 0, ee = 0; for (const f of F) for (const e of E) { const z = h(f, e); sum += z; up += f * z; side += e * z; ff += f * f; ee += e * e; }
  up /= ff; side /= ee; let z = sum / 15, lift = 0; for (const f of F) for (const e of E) lift = max(lift, h(f, e) - z - up * f - side * e); z += min(lift, .08) + .012; return { z, up, side, at: (f, e = 0) => ({ x: x + c * f - s * e, y: y + s * f + c * e, z: z + up * f + side * e }), lie: { x, y, z, a, tilt: atan2(up, 1), rise: side } };
}
export class Low {
  constructor(all, site) { Object.assign(this, { all, site, cast: [], things: [], walls: [] }); }
  lay(role, x, y, a, clip) { const p = this.all.put(role, x, y, [x + cos(a), y + sin(a)], clip); p.moves = p.firm = true; p.notice = false; p.phase = this.all.people.rnd(); p.v = 0; this.cast.push(p); const long = SHADE[clip]; if (long) { const T = this.all.people.terrain, c = cos(p.a), n = sin(p.a), at = (f) => { const X = x + c * f, Y = y + n * f; return T.surface(X, Y, T.ground(X, Y) + 1); }; this.things.push({ kind: 'under', x: x + c * long[1], y: y + n * long[1], z: at(long[1]) + (clip === 'dig' ? .012 : .035), a: p.a, long: long[0], wide: long[2], tilt: atan2(at(.5) - at(-.5), 1) }); } return p; }
  // you walk round people who lie on the sand, not over them
  fence([ax, ay], [bx, by], z) { this.walls.push(...this.all.people.city.addWalls(new Float32Array([ax, ay, bx, by, z + .8]), this, 0)); }
  leave() { this.all.people.city.dropWalls(this.walls, this); this.walls = []; }
  turn(p, a, dt, fast = 5) { p.a = wrap(p.a + clamp(wrap(a - p.a), -dt * fast, dt * fast)); }
}
export class Coast extends Low {
  constructor(all, site) {
    super(all, site); const P = all.people, T = P.terrain; this.c = cos(site.a); this.s = sin(site.a); this.sea = P.skyline.sea; const W = this.W = site.wide; this.time = 0; this.swimmers = [];
    // where the water begins, every two metres along the beach, smoothed a little
    const raw = Array.from({ length: W + 5 }, (_, i) => { const v = (i - 2) * 2 - W; for (let u = -12; u < 90; u += .5) { const [x, y] = this.raw(u, v); if ((T.shore?.(x, y) ?? T.ground(x, y)) < this.sea) return u; } return 90; }); this.line = raw.slice(2, -2).map((_, i) => (raw[i] + raw[i + 1] + raw[i + 2] + raw[i + 3] + raw[i + 4]) / 5);
    this.height = (u, v) => { const [x, y] = this.map(u, v); return T.surface(x, y, T.ground(x, y) + 1); };
  }
  raw(u, v) { return [this.site.at[0] + this.c * u - this.s * v, this.site.at[1] + this.s * u + this.c * v]; }
  edge(v) { const l = this.line, i = clamp((v + this.W) / 2, 0, l.length - 1.001), k = Math.floor(i); return l[k] + (l[k + 1] - l[k]) * (i - k); }
  map(u, v) { return this.raw(this.edge(v) + u, v); }
}
class Beach extends Coast {
  constructor(all, site, me, { day }) {
    super(all, site); const { height, W } = this, P = all.people, r = P.rnd, T = P.terrain, groups = [], far = (x, y) => hypot(x - me.x, y - me.y) > 3.5; this.kids = [];
    // towels, on the sand that is level enough to lie on and clear of the logs
    for (let i = 0; i < 160 && groups.length < (site.towels ?? 5); i++) {
      const v = (r() * 2 - 1) * (W - 3), u = -9 - r() * (site.deep ?? 28), n = r() < .45 ? 2 : r() < .3 ? 3 : 1, turn = (r() - .5) * .8, [x, y] = this.map(u, v), a = site.a + turn, at = (f, e) => [x + cos(a) * f - sin(a) * e, y + sin(a) * f + cos(a) * e];
      if (!far(x, y) || groups.some((g) => hypot(g.x - x, g.y - y) < 4.6) || [-1.2, 0, 1.2].some((f) => Array.from({ length: n }, (_, k) => at(f, (k - (n - 1) / 2) * 1.25)).some(([X, Y]) => !all.free(X, Y) || abs(T.surface(X, Y, T.ground(X, Y) + 1) - height(u, v)) > .13))) continue;
      groups.push({ x, y }); const tone = TOWELS[Math.floor(r() * TOWELS.length)];
      for (let k = 0; k < n; k++) {
        const e = (k - (n - 1) / 2) * 1.25, clip = ['sandSit', 'sunbathe', 'sandKnees', 'book', 'sunbatheKnee', 'sandSit'][Math.floor(r() * 6)], sits = clip.startsWith('sand'), from = sits ? -.35 : 0, [X, Y] = at(from, e), towel = bed(T, ...at(0, e), a), turned = clip === 'book' ? -1 : 1, p = this.lay('beach', X, Y, turned < 0 ? a + PI : a, clip); p.z = towel.at(from).z + .008; p.tip = [towel.up * turned, towel.side * turned]; Object.assign(this.things.at(-1), { z: towel.at(from + SHADE[clip][1] * turned).z + .022, tilt: atan2(p.tip[0], 1), rise: p.tip[1] });
        this.things.push({ kind: 'towel', ...towel.lie, tone: k ? TOWELS[Math.floor(r() * TOWELS.length)] : tone }); this.fence(at(-.8, e), at(.8, e), p.z);
        if (clip === 'book') this.things.push({ kind: 'book', ...towel.lie, ...towel.at(-.86), z: towel.at(-.86).z + .009, tone: TOWELS[(p.n + k) % TOWELS.length] });
      }
      if (r() < .45) { const [px, py] = at(-.75, (n / 2) * 1.25 + .1); this.things.push({ kind: 'parasol', x: px, y: py, z: height(u, v), a: a + PI / 2, tilt: .16, tone: TOWELS[Math.floor(r() * TOWELS.length)] }); this.fence([px, py], [px + .05, py], height(u, v)); }
    }
    // a castle just above the waves, two children who work on it and somebody who watches them
    for (let i = 0; i < 30 && !this.castle; i++) {
      const v = (r() * 2 - 1) * (W - 6), u = -3.6 - r() * 1.2, [x, y] = this.map(u, v); if (!far(x, y) || height(u, v) < this.sea + .12 || groups.some((g) => hypot(g.x - x, g.y - y) < 5) || !all.free(x, y)) continue; this.castle = { x, y, u, v }; this.things.push({ kind: 'castle', x, y, z: height(u, v), a: r() * 6 }); this.fence([x - .3, y], [x + .3, y], height(u, v));
      for (const t of [.5, 2.5]) { const b = site.a + t * 1.1 + PI / 2, X = x + cos(b) * .85, Y = y + sin(b) * .85; this.lay('play', X, Y, atan2(y - Y, x - X), 'dig'); } const [X, Y] = this.map(u - 2.2, v + .8); if (all.free(X, Y)) this.lay('beach', X, Y, atan2(y - Y, x - X), 'sandKnees');
    }
    // two who run up and down with the waves, and a grown-up who stands by
    const v0 = this.castle ? clamp(this.castle.v + (this.castle.v > 0 ? -11 : 11), -W + 6, W - 6) : 0; this.v0 = v0; for (let k = 0; k < 2; k++) { const [x, y] = this.map(-2 - k, v0 + k * 2); if (!far(x, y)) continue; const p = this.lay('play', x, y, site.a, 'stand'); p.fast = 0; p.quick = 2.1 + r() * .7; p.wait = r() * 2; p.goal = [-2 - k, v0 + k * 2]; this.kids.push(p); }
    if (this.kids.length) { const [x, y] = this.map(-5.5, v0 + 1); if (far(x, y) && all.free(x, y)) this.lay('beach', x, y, site.a, 'stand'); }
    let deep = 7; const shoal = (u) => this.line.some((_, i) => { const [x, y] = this.map(u, i * 2 - W); return (T.shore?.(x, y) ?? T.ground(x, y)) > this.sea - 1; }); while (deep < 13 && shoal(deep)) deep++;          // where it is deep enough to swim
    if (day >= SWIM[0] && day <= SWIM[1] && !me.loud) for (let k = 0, n = 3 + Math.floor(r() * 3); k < n; k++) { const v = (r() * 2 - 1) * (W - 2), out = deep + (k + r() * .6) / n * (OUT - 8), p = this.lay('swim', ...this.map(out, v), site.a, 'tread'); Object.assign(p, { v, along: v, out, dir: r() < .5 ? 1 : -1, stroke: r() < .5 ? 'crawl' : 'breast', wait: k % 2 ? r() * 8 : 0, fast: 0 }); this.swimmers.push(p); }
    this.step(0, me);
  }
  step(dt, me) {
    const { all } = this, P = all.people, r = P.rnd, T = P.terrain; this.time += dt;
    if (me.loud && this.swimmers.length && hypot(me.x - this.site.at[0], me.y - this.site.at[1]) < 400) { for (const p of this.swimmers) p.gone = true; this.cast = this.cast.filter((p) => !p.gone); this.swimmers = []; }
    for (const p of this.swimmers) {
      p.wait -= dt; const go = p.wait <= 0, want = go ? p.stroke === 'crawl' ? .85 : .55 : 0; p.fast += clamp(want - p.fast, -dt * .6, dt * .6); if (go && p.along * p.dir > this.W - 3) { p.dir *= -1; p.wait = 3 + r() * 9; }
      p.along += p.dir * p.fast * dt; const [x, y] = this.map(p.out, p.along), dx = x - p.x, dy = y - p.y; if (go && hypot(dx, dy) > 1e-4) this.turn(p, atan2(dy, dx), dt, 1.4); else if (!go) this.turn(p, this.site.a + PI + sin(this.time * .2 + p.n), dt, .8); p.x = x; p.y = y; p.v = p.fast; p.z = this.sea + swell(x, y); all.idle(p, p.fast > .12 ? p.stroke : 'tread');
    }
    for (const p of this.kids) {
      const [x, y] = this.map(...p.goal), dx = x - p.x, dy = y - p.y, l = hypot(dx, dy); p.wait -= dt; const go = p.wait <= 0 && l > .25; p.fast += clamp((go ? min(p.quick, l * 2.5) : 0) - p.fast, -9 * dt, 6 * dt); if (go) { this.turn(p, atan2(dy, dx), dt, 7); p.x += dx / l * p.fast * dt; p.y += dy / l * p.fast * dt; }
      else if (p.wait <= 0) { const wet = p.goal[0] > -.6; p.goal = [wet ? -4.5 - r() * 1.5 : -.4 + r() * .7, clamp(p.goal[1] + (r() - .5) * 7, this.v0 - 5, this.v0 + 5)]; p.wait = wet || r() < .4 ? 1.2 + r() * 2.2 : .2; p.play = wet ? 'splash' : 'hop'; }
      const mx = p.x - me.x, my = p.y - me.y, m = hypot(mx, my); if (m < 1 && m > .01 && !me.loud) { p.x += mx / m * (1 - m); p.y += my / m * (1 - m); }
      p.v = p.fast; const z = max(T.surface(p.x, p.y, T.ground(p.x, p.y) + 1), this.sea - .45); p.z += (z - p.z) * min(1, dt * 9 || 1); all.idle(p, p.fast > .5 ? 'jog' : p.wait > 0 && p.play ? p.play : 'stand');
    }
  }
}
// People who belong to a place and stay there, such as behind the counters of a market. who: [x, y, the way they look, what they do] for each
class Crew {
  constructor(all, site) { Object.assign(this, { all, site, things: [] }); this.cast = site.who.map(([x, y, a, clip = 'stand']) => { const p = all.put('gather', x, y, [x + cos(a), y + sin(a)], clip); p.phase = all.people.rnd(); p.grow = 1; p.easy = false; if (site.indoors) p.tone2[3] += 4; return p; }); }      // indoors: lit by the lamps of the building, see world/figures.js
  step() {}
}
// what: its class. A later part of the program may add its own, such as life/picnic.js
export const KIND = { crew: Crew, music: Music, frisbee: Frisbee, volleyball: Volleyball, beach: Beach };
