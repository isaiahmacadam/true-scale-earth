// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small encounters between people, dogs and birds: two friends who stop, two strangers who step aside the same way three times, a dog who
// won't go on, a crow that follows somebody and looks away when they turn round. Each needs no more than who happens to be there: it takes
// people and birds out of what they do, for ten seconds or so, and gives them back. Nobody is made for it, and nothing is announced.
// When one may begin is for life/director.js to say, which of them a city has is in cities/<city>/encounters.json, and the words are in
// lines.json. To add one: a function below that finds its actors, and answers with nothing or with what they do, moment by moment.
import { strideLength } from '../world/gait.js';
import { inSight } from './director.js';
import { move, wings } from './flight.js';
const { cos, sin, hypot, atan2, max, min, abs, sign, floor, PI } = Math, Q = {}, wrap = (a) => atan2(sin(a), cos(a)), clamp = (v, a, b) => min(b, max(a, v)), gap = (a, b) => hypot(a.x - b.x, a.y - b.y);
const LONG = 32;      // seconds after which everybody goes on, whatever they were about

// One encounter while it lasts. cast: people who take part. run(scene, dt): one moment, true when it is through. end: what else to give back
class Scene {
  constructor(all, cast, run, end) { Object.assign(this, { all, P: all.P, cast, run, last: end, t: 0, part: 0, at: 0, over: false, talk: null }); for (const p of cast) p.scene = this; }
  step(dt, world) { this.t += dt; this.at += dt; this.world = world; if (this.t > LONG || this.cast.some((p) => p.gone || p.flee > 0 || p.freeze > 0 || p.d > 60) || (this.bye ? this.pass(dt) : this.run(this, dt) && !(this.bye = this.cast.length > 1 && this.t))) this.finish(); }
  // then they go round each other, each to their own right, or as they have agreed
  pass(dt) { const [p, q] = this.cast, f = (q.x - p.x) * cos(p.a) + (q.y - p.y) * sin(p.a), side = this.side || 1, wide = abs((q.x - p.x) * sin(p.a) - (q.y - p.y) * cos(p.a)); for (const o of this.cast) { o.does = null; o.lookTo = 0; o.quick = 1.6; o.slow = wide > .7 || f < 0 ? .9 : .12; if (o.slow < .9) this.sidle(o, side * .5, dt, .55); } return (f < -.4 && this.t > this.bye + 1) || this.t > this.bye + 6; }
  finish() { if (this.over) return; this.over = true; for (const p of this.cast) { p.scene = p.does = null; p.slow = p.sway = undefined; } this.last?.(this); }
  next() { this.part++; this.at = 0; }
  // stands still and turns to a place, once it has come to a stop
  face(p, x, y, dt) { p.slow = 0; const to = wrap(atan2(y - p.y, x - p.x) - p.a); if (p.v < .2) p.a = wrap(p.a + clamp(to, -dt * 3, dt * 3)); p.lookTo = clamp(to, -1.1, 1.1); return abs(to) < .3; }
  // steps sideways without going on, until it stands `to` metres to its right of the middle of the walk
  sidle(p, to, dt, v = .7) { const { P } = this; p.w.line.at(p.s, 0, Q); const h = Q.a + (p.dir < 0 ? PI : 0), e = (p.x - Q.x) * sin(h) - (p.y - Q.y) * cos(h), m = clamp(P.within(p.w, p.s, to * p.dir) * p.dir - e, -v * dt, v * dt), x = p.x + sin(h) * m, y = p.y - cos(h) * m; if (P.free(x + sin(h) * sign(m) * .2, y - cos(h) * sign(m) * .2, p.z, .25)) { p.x = x; p.y = y; } p.sway = to - p.lat; return h; }
  // what they say to each other. Silent if there is nothing left that hasn't been heard lately
  say(what, by) { return this.talk = this.P.chatter?.tell(what, by, this.world.me, this.world) || null; }
  get talks() { return !!this.talk && this.P.chatter.talk === this.talk; }
  // whoever has the word moves their hands, the others listen
  gesture(...who) { const s = this.P.says?.p; for (const p of who) p.does = p.holds ? null : this.talks && s === p ? 'talk' : 'listen'; }
}

export const HOW = { people: ['friends', 'mistaken', 'dance', 'ask', 'cheer', 'photo', 'forgot', 'neighbour'], dogs: ['dogs', 'hello', 'stubborn', 'brave'], birds: ['crow', 'gull', 'ahead', 'mob'] };
export class Meetings {
  constructor(P) { this.P = P; for (const what in HOW) P.director.cast(what, (how, world) => HOW[what].includes(how) ? this[how](world) : null); }
  // somebody on their way who has time for this. Whoever is with them waits as well
  free(p) { const { w } = p; return !p.still && !p.moves && !p.with && !p.scene && !p.halt && p.run === undefined && !p.child && !p.stay && !(p.flee > 0) && !(p.wait > 0) && p.grow >= 1 && w && w.kind !== 1 && !w.area.quiet && w.roads.every((r) => p.s < r[0] - 5 || p.s > r[1] + 5) && ['walk', 'visit', 'elder', 'jog', 'dog'].includes(p.role); }
  alone(p) { return !this.P.list.some((q) => q.with === p); }
  near(me, a, b, ok) { return this.P.list.filter((p) => p.d > a && p.d < b && this.free(p) && ok(p) && inSight(me, p.x, p.y, a, b)); }
  // two who come towards each other, a to b metres apart, and will pass side by side
  pair(me, a, b, ok, ok2 = ok) {
    const l = this.near(me, 3, 18, (p) => p.role !== 'jog'); for (const p of l) if (ok(p)) for (const q of l) { if (q === p || !ok2(q) || cos(p.a - q.a) > -.85) continue; const x = q.x - p.x, y = q.y - p.y, f = x * cos(p.a) + y * sin(p.a), e = abs(x * sin(p.a) - y * cos(p.a)); if (f > a && f < b && e < 2.2 && this.P.free((p.x + q.x) / 2, (p.y + q.y) / 2, p.z, .3)) return [p, q]; } return null;
  }

  // --- people
  // They know each other. A wave from afar, a few words, and on they go
  friends({ me }) {
    const two = this.pair(me, 4.5, 8.5, (p) => p.role !== 'dog' && !p.holds); if (!two) return null; const [p, q] = two; return () => new Scene(this, two, (s, dt) => {
      const d = gap(p, q); if (s.part === 0) { s.face(p, q.x, q.y, dt); p.does = 'wave'; if (s.at > .9) { s.face(q, p.x, p.y, dt); q.does = 'wave'; } if (s.at > 2.6) s.next(); }
      else if (s.part === 1) { s.face(p, q.x, q.y, dt); p.does = null; q.does = null; q.slow = d > 1.5 ? 1 : 0; q.sway = clamp(-p.lat, -.6, .6) - q.lat; if (d < 1.55 || s.at > 7) { s.next(); s.say('friends', two); } }
      else { s.face(p, q.x, q.y, dt); s.face(q, p.x, p.y, dt); s.gesture(p, q); return s.at > 3.5 && !s.talks; }
    });
  }
  // One of them is quite sure. The other looks over a shoulder: who, me?
  mistaken({ me }) {
    const two = this.pair(me, 4, 9, (p) => p.role !== 'dog' && !p.holds, (p) => p.role !== 'dog'); if (!two) return null; const [p, q] = two; return () => new Scene(this, two, (s, dt) => {
      if (s.part === 0) { s.face(p, q.x, q.y, dt); p.does = 'wave'; if (s.at > 1) { s.face(q, p.x, p.y, dt); if (s.at > 1.7 && s.at < 2.9) q.lookTo = 1.1; } if (s.at > 2.9) { s.next(); s.say('mistaken', two); } }
      else { s.face(p, q.x, q.y, dt); s.face(q, p.x, p.y, dt); s.gesture(p, q); return s.at > 1.6 && !s.talks; }
    }, () => { p.lookTo = 0; });
  }
  // Both make room, to the same side. Then both to the other
  dance({ me }) {
    const two = this.pair(me, 2.5, 6, (p) => p.role !== 'dog' && this.alone(p)); if (!two) return null; const [p, q] = two, side = p.n % 2 ? 1 : -1, off = (k) => { p.sway = k * .42 - p.lat; q.sway = -k * .42 - q.lat; }; off(0); return () => new Scene(this, two, (s, dt) => {
      const d = gap(p, q); if (s.part === 0) { off(0); p.slow = q.slow = d > 2.4 ? .8 : .45; if (d < 1.7) { s.next(); s.say('dance', two); } }
      else if (s.at < 3.3) { const k = floor(s.at / 1.1); const to = side * (k % 2 ? -1 : 1) * .42; if (s.at % 1.1 > .25) { s.sidle(p, to, dt, 1.1); s.sidle(q, -to, dt, 1.1); } p.slow = q.slow = d > 1.3 ? .12 : 0; p.lookTo = q.lookTo = 0; p.quick = q.quick = 1.1; }
      else { s.side = side; p.slow = q.slow = 0; return s.at > 3.7 && !s.talks; }
    });
  }
  // Somebody wants to know something
  ask({ me }) {
    const two = this.pair(me, 3, 8, (p) => p.role !== 'dog' && !p.elder, (p) => p.role !== 'dog'); if (!two) return null; const [p, q] = two; return () => new Scene(this, two, (s, dt) => {
      const d = gap(p, q); if (s.part === 0) { p.sway = clamp(-q.lat, -.6, .6) - p.lat; p.slow = d > 1.6 ? .9 : 0; if (d < 3) s.face(q, p.x, p.y, dt); if (d < 1.65 || s.at > 7) { s.next(); s.say('ask', two); } } else { s.face(p, q.x, q.y, dt); s.face(q, p.x, p.y, dt); s.gesture(p, q); return s.at > 3 && !s.talks; }
    });
  }
  // Something was still to be done at home. Or was it?
  forgot({ me }) {
    const p = this.near(me, 3, 17, (p) => p.role !== 'jog' && p.role !== 'dog')[0]; if (!p || !this.P.around) return null; const a = p.a; return () => new Scene(this, [p], (s, dt) => {
      if (s.part === 0) { p.slow = 0; p.lookTo = s.at > .8 ? .5 : 0; if (s.at > 1.2) { s.next(); s.say('forgot', [p, p]); } }
      else if (s.part === 1) { p.slow = 0; p.lookTo = -.6 * sin(s.at * 2); if (s.at > 1.6 && !s.talks) s.next(); }
      else { if (s.face(p, p.x - cos(a) * 3, p.y - sin(a) * 3, dt) && s.at > .5) { this.P.around.back(p); p.lookTo = 0; return true; } }
    });
  }
  // A wave for you, from somebody who takes you for somebody else, or simply says hello
  neighbour({ me }) {
    if (me.ghost || abs(me.v) > 2.5) return null; const p = this.near(me, 4, 11, (p) => p.role !== 'jog' && p.role !== 'dog' && !p.holds && cos(atan2(me.y - p.y, me.x - p.x) - p.a) > .5)[0]; if (!p) return null; return () => new Scene(this, [p], (s, dt) => {
      s.face(p, me.x, me.y, dt); if (s.part === 0) { p.does = s.at > .3 ? 'wave' : null; if (s.at > 1.6) { s.next(); s.say('neighbour', [p, p]); } } else { if (s.at > 1) p.does = null; return s.at > 2 && !s.talks; }
    }, () => { p.lookTo = 0; });
  }
  // Somebody cheers for a runner, who didn't ask for it
  cheer({ me }) {
    const { P } = this, c = (p) => cos(p.a), n = (p) => sin(p.a); for (const j of this.near(me, 3, 20, (p) => p.role === 'jog')) for (const p of this.near(me, 3, 16, (p) => p.role !== 'jog' && p.role !== 'dog' && !p.holds)) { const x = p.x - j.x, y = p.y - j.y, f = x * c(j) + y * n(j), e = abs(x * n(j) - y * c(j)); if (f < 5 || f > 10 || e > 2.5 || !P.free((p.x + j.x) / 2, (p.y + j.y) / 2, p.z, .3)) continue; return () => new Scene(this, [p], (s, dt) => { s.face(p, j.x, j.y, dt); p.does = s.at < 3.2 ? 'wave' : null; if (!s.told && s.at > .5) { s.told = true; s.say('cheer', [p, j]); } return s.at > 4 && !(s.talks && gap(p, j) < 14); }); } return null;
  }
  // A picture of a goose, which has other plans
  photo({ me }) {
    const { P } = this, G = P.geese; for (const f of G?.flocks || []) for (const p of this.near(me, 2.5, 16, (p) => p.role !== 'jog' && p.role !== 'dog' && !p.holds)) { const b = f.birds.find((b) => !b.act && b.state !== 'nap' && gap(b, p) > 1.7 && gap(b, p) < 4); if (!b) continue; return () => { b.state = 'idle'; b.t = 14; b.to = [b.x, b.y]; const turn = p.n % 2 ? 1 : -1; return new Scene(this, [p], (s, dt) => {
      s.face(p, b.x, b.y, dt); if (s.part === 0) { if (s.at > .8) { P.hold(p, 'phone'); p.does = 'standPhone'; s.next(); } return false; }
      const away = wrap(atan2(b.y - p.y, b.x - p.x) + turn * .5 - b.a); if (s.at > 1.2 && b.v < .03 && !b.act) { b.a = wrap(b.a + clamp(away, -dt * 1.1, dt * 1.1)); if (abs(away) > .1) b.step += dt * 4; } if (!s.told && s.at > 2.6) { s.told = true; s.say('photo', [p, p]); } return s.at > 6 && !s.talks;
    }, () => { if (p.holds === 'phone') { p.holds = ''; P.bare(p, ['phone']); } }); }; } return null;
  }

  // --- dogs
  dog(p) { return this.P.dogs.find((d) => d.with === p && !d.free && !(d.heed > 0) && !d.goal); }
  // Two dogs have a lot to find out. So the people at the other end have to talk
  dogs({ me }) {
    const two = this.pair(me, 4, 10, (p) => !!this.dog(p)); if (!two) return null; const [p, q] = two, a = this.dog(p), b = this.dog(q); return () => new Scene(this, two, (s, dt) => {
      const d = gap(p, q); if (s.part === 0) { p.slow = q.slow = d > 2.8 ? .8 : 0; if (d < 2.9 || s.at > 7) { s.next(); s.mid = [(p.x + q.x) / 2, (p.y + q.y) / 2]; } } else { s.face(p, q.x, q.y, dt); s.face(q, p.x, p.y, dt); s.gesture(p, q); const [x, y] = s.mid, w = s.at * 1.5; for (const [o, k] of [[a, 0], [b, PI]]) o.goal = [x + cos(w + k) * .48, y + sin(w + k) * .48, w + k + PI / 2 + .5]; if (!s.told && s.at > 1.4) { s.told = true; s.say('dogs meet', two); } return s.at > 7 && !s.talks; }
    }, () => { a.goal = b.goal = null; });
  }
  // Somebody would like to say hello, to the dog
  hello({ me }) {
    const two = this.pair(me, 3, 7, (p) => p.role !== 'dog' && !p.holds, (p) => !!this.dog(p)); if (!two) return null; const [p, q] = two, d = this.dog(q); return () => new Scene(this, two, (s, dt) => {
      const far = gap(p, q); if (s.part === 0) { p.sway = clamp(-q.lat, -.6, .6) - p.lat; p.slow = far > 2.3 ? .9 : 0; if (far < 3) s.face(q, p.x, p.y, dt); if (far < 2.4 || s.at > 7) { s.next(); s.say('hello', two); } } else { s.face(p, d.x, d.y, dt); s.face(q, p.x, p.y, dt); s.gesture(p, q); if (s.at > .8) { const w = atan2(q.y - p.y, q.x - p.x); d.goal = [p.x + cos(w) * .85, p.y + sin(w) * .85, w + PI]; } return s.at > 5 && !s.talks; }
    }, () => { d.goal = null; });
  }
  // This far and no further
  stubborn({ me }) {
    const p = this.near(me, 3, 15, (p) => !!this.dog(p))[0]; if (!p) return null; const d = this.dog(p); return () => { const stay = [d.x, d.y, d.a]; return new Scene(this, [p], (s, dt) => {
      if (s.part === 0) { d.goal = stay; if (gap(p, d) > 1.9 || s.at > 4) s.next(); } else if (s.part === 1) { s.face(p, d.x, d.y, dt); p.does = s.talks ? 'talk' : null; if (!s.told && s.at > 1) { s.told = true; s.say('stubborn', [p, p]); } if (s.at > 5.5 && !s.talks) { s.next(); d.goal = null; } } else return s.at > 1;
    }, () => { d.goal = null; }); };
  }
  // Very brave, until the goose has a look at it
  brave({ me }) {
    const { P } = this, G = P.geese; for (const p of this.near(me, 3, 16, (p) => !!this.dog(p))) { const d = this.dog(p), f = G?.flocks.find((f) => gap(f, p) < 9), b = f && G.next(f, d.x, d.y, 1.6, 4.5); if (!b) continue; return () => { const own = G.begin('glare', [b], d, me); own.told = true; b.act.long = 4.2; d.freeze = 0; const at = [d.x, d.y]; return new Scene(this, [p], (s, dt) => {
      const w = atan2(b.y - d.y, b.x - d.x); if (s.part === 0) { s.face(p, b.x, b.y, dt); d.goal = [...at, w]; d.tilt = s.at < 2 ? .2 * max(0, sin(P.time * 15)) : 0; if (s.at > 2.7) s.next(); } else { s.face(p, b.x, b.y, dt); const a = atan2(p.y - b.y, p.x - b.x); d.goal = [p.x + cos(a) * .9, p.y + sin(a) * .9, a + PI]; if (!s.told && s.at > 1.2) { s.told = true; s.say('brave', [p, p]); } return s.at > 4.5 && !s.talks && !b.act; }
    }, () => { d.goal = null; }); }; } return null;
  }

  // --- birds
  // a bird on the ground, a to b metres from somebody, on the side where want is: 1 ahead of them, -1 behind, 0 anywhere. It leaves its flock for this
  bird(me, a, b, want, kinds) {
    const { P } = this, B = P.birds; if (!B) return null; for (const p of this.near(me, 6, 20, (p) => p.role !== 'jog' && p.role !== 'dog')) for (const f of B.flocks) { if (!kinds.includes(f.kind) || f.on === 'lamp' || hypot(f.x - p.x, f.y - p.y) > b + 6) continue; for (const o of f.birds) { const d = gap(o, p), k = ((o.x - p.x) * cos(p.a) + (o.y - p.y) * sin(p.a)) / d; if (o.path || o.act || d < a || d > b || (want && k * want < .75) || !P.free((o.x + p.x) / 2, (o.y + p.y) / 2, p.z, .25)) continue; return [o, p, () => { f.birds.splice(f.birds.indexOf(o), 1); if (!f.birds.length) B.flocks.splice(B.flocks.indexOf(f), 1); o.f = { ...f, x: o.x, y: o.y, rest: 60, scares: 0, tried: 0, birds: [o] }; B.flocks.push(o.f); }]; } } return null;
  }
  // a step towards a place, as fast as v. False if it can't get there on foot
  hop(b, x, y, v, dt) {
    const { P } = this, W = P.birds?.w, d = hypot(x - b.x, y - b.y), to = atan2(y - b.y, x - b.x), go = d > .12 ? min(v, d * 2.5) : 0; b.v += clamp(go - b.v, -dt * 6, dt * 5); if (d > .12) b.a = wrap(b.a + clamp(wrap(to - b.a) * 7, -8, 8) * dt); if (b.v < .02) return true; const u = b.x + cos(b.a) * b.v * dt, n = b.y + sin(b.a) * b.v * dt, z = P.terrain.surface(u, n, b.z + .4); if (P.city.step(u, n) === 0 || abs(z - b.z) > .35 || !P.free(u, n, z, .1) || (W || this.P.geese.w).surface(u, n) !== null) { b.v = 0; return false; } b.x = u; b.y = n; b.z = z; return true;
  }
  // It walks behind somebody. When they turn round, it is only a bird that happens to stand there
  behind(b, p, v, step, over) { const back = 1.5; return new Scene(this, [p], (s, dt) => { const c = cos(p.a), n = sin(p.a); if (b.path || b.gone || over(b)) return true;
    if (s.part % 2 === 0) { p.slow = .85; const ok = step(b, p.x - c * back, p.y - n * back, v, dt); s.stuck = ok ? 0 : (s.stuck || 0) + dt; if (s.stuck > 1.2) return true; const near = gap(b, p) < back + .7; s.close = near ? (s.close || 0) + dt : 0; if (s.close > (s.part ? 1.8 : 1.2) || s.at > 9) { if (!near) return true; s.next(); } }
    else { const seen = s.face(p, b.x, b.y, dt); step(b, b.x, b.y, 0, dt); b.sly = true; b.yawTo = 1.2; if (seen && s.part === 3 && !s.told) { s.told = true; s.say('followed', [p, p]); } if (s.at > (s.part === 3 ? 2.6 : 1.9) && !s.talks) { b.sly = false; if (s.part === 3) return true; s.next(); s.close = 0; } } }, () => { b.act = null; b.sly = false; b.shoo?.(); }); }
  crow({ me }) {
    const l = this.bird(me, 2, 9, 0, ['crow', 'pigeon']); if (!l) return null; const [b, p, take] = l, B = this.P.birds; return () => { take(); b.state = 'stand'; b.act = (dt) => { b.step += dt * (b.v > .05 ? 3 + b.v * 9 : 0); b.hop = b.v > .6 ? abs(sin(b.step)) * .05 : 0; b.peck += clamp((b.sly ? .55 + .45 * sin(B.t * 7) : 0) - b.peck, -dt * 5, dt * 5); b.yaw += clamp((b.sly ? b.yawTo : 0) - b.yaw, -dt * 6, dt * 6); }; b.shoo = () => { b.shoo = null; b.f.x = b.x; b.f.y = b.y; b.f.rest = 2 + b.tone * 3; b.hop = 0; b.state = 'stand'; }; return this.behind(b, p, p.v * 1.25 + .3, (...a) => this.hop(...a), () => false); };
  }
  gull({ me }) {
    const { P } = this, F = P.gulls; if (!F) return null; for (const p of this.near(me, 5, 20, (p) => p.role !== 'jog' && p.role !== 'dog')) { const g = F.list.find((g) => !g.act && !g.off && g.spot?.[3] === 'land' && (g.state === 'walk' || g.state === 'stand') && gap(g, p) > 2.5 && gap(g, p) < 10 && P.free((g.x + p.x) / 2, (g.y + p.y) / 2, p.z, .25)); if (!g) continue; return () => {
      g.goal = null; g.act = (_, dt) => { g.d = hypot(g.x - me.x, g.y - me.y); g.stride = (g.stride + g.v * dt / strideLength(max(.05, g.v)) / g.size) % 1; g.state = g.v > .02 ? 'walk' : 'stand'; g.neck += clamp((g.v > .1 ? .3 : .8) - g.neck, -dt * 3, dt * 3); g.head += clamp((g.sly ? 1.3 : 0) - g.head, -dt * 5, dt * 5); g.peck += clamp(-g.peck, -dt * 5, dt * 5); }; g.shoo = () => { g.shoo = null; g.act = null; g.off = true; g.aim = g.a; g.wait = 0; }; return this.behind(g, p, min(2.4, p.v * 1.3 + .3), (...a) => this.hop(...a), (g) => g.d < 2.2); }; } return null;
  }
  // The same way, right in front of somebody, and in no hurry
  ahead({ me }) {
    const l = this.bird(me, 1.3, 5, 1, ['pigeon', 'crow']); if (!l) return null; const [b, p, take] = l; return () => { take(); b.act = (dt) => { b.step += dt * (b.v > .05 ? 3 + b.v * 12 : 0); b.hop = 0; b.peck *= 1 - min(1, dt * 6); b.yaw *= 1 - min(1, dt * 5); }; return new Scene(this, [p], (s, dt) => {
      if (b.path || b.gone) return true; const c = cos(p.a), n = sin(p.a), d = gap(b, p); if (s.part === 0) { p.slow = d < 1.25 ? .3 : .6; const w = .22 * sin(s.t * 2.1), r = d < 2.6 ? 1.5 : .2; if (d < 3 || s.at < 4) this.hop(b, b.x + c * r - n * w, b.y + n * r + c * w, d < 3 ? .75 : 0, dt); if (!s.told && s.at > 2.4 && d < 2.4) { s.told = true; s.say('ahead', [p, p]); } if (s.at > 6.5 && !s.talks) { s.next(); s.side = p.n % 2 ? 1 : -1; s.off = [b.x - n * s.side * 1.3, b.y + c * s.side * 1.3]; } } else { this.hop(b, ...s.off, .8, dt); p.slow = .8; return s.at > 2; }
    }, () => { b.act = null; b.f.x = b.x; b.f.y = b.y; b.f.rest = 1 + b.tone * 4; b.state = 'stand'; }); };
  }
  // A crow has seen a gull that has no business here
  mob({ me }) {
    const { P } = this, B = P.birds, F = P.gulls; if (!B || !F) return null; const W = B.w, g = F.list.find((g) => g.state === 'glide' && !g.act && !g.spot && g.z > 6 && inSight(me, g.x, g.y, 14, 75)); if (!g) return null; const crows = B.flocks.filter((f) => f.kind === 'crow').flatMap((f) => f.birds.filter((b) => !b.path && !b.act && gap(b, g) < 70).map((b) => [b, f])).slice(0, 2); if (!crows.length) return null; return () => {
      const birds = crows.map(([b, f], i) => { f.birds.splice(f.birds.indexOf(b), 1); if (!f.birds.length) B.flocks.splice(B.flocks.indexOf(f), 1); b.f = { ...f, birds: [b], rest: 90, up: true }; B.flocks.push(b.f); b.flap ??= 0; b.peck = 0; b.hop = 0; b.v = max(b.v, 2); let late = i * .7; b.act = (dt) => { if ((late -= dt) > 0) return; const t = B.t * 1.9 + i * PI, k = .5 + .5 * sin(t), x = g.x - cos(g.a) * (1.2 + 3.4 * k) - sin(g.a) * (i ? -1.2 : 1), y = g.y - sin(g.a) * (1.2 + 3.4 * k) + cos(g.a) * (i ? -1.2 : 1), z = g.z + .25 + 1.7 * k, d = hypot(x - b.x, y - b.y) || .01; b.v += clamp(clamp(8.5 + (d - 1) * 1.4, 4, 13.5) - b.v, -dt * 8, dt * 9); const u = min(d, b.v * dt) / d, X = b.x + (x - b.x) * u, Y = b.y + (y - b.y) * u; move(b, X, Y, max(b.z + clamp(z - b.z, -4 * dt, 5 * dt), min(W.sky.top(X, Y) + 1.5, b.z + 7 * dt)), dt); b.pitch = clamp((b.vz || 0) / 12, -.4, .6); wings(b, b.f.K, dt, true); }; return b; });
      const s = new Scene(this, [], (s) => { const close = birds.some((b) => gap(b, g) < 7); if (close) { s.near = (s.near || 0) + 1; g.glide = min(g.glide || 0, -.5); if (!s.told && s.near > 40) { s.told = true; const p = P.list.find((p) => p.d > 2 && p.d < 12 && P.chatter?.talks(p) && inSight(me, p.x, p.y, 2, 12)); if (p) s.say('mob', [p, P.chatter.other(p) || p]); } } return s.t > 13 || !F.list.includes(g) || g.state !== 'glide' || (s.near > 0 && !close && s.t > 9); }, () => { for (const b of birds) this.away(b); }); return s;
    };
  }
  // from the air to wherever crows go. Until there is a free way it keeps circling
  away(b) { const B = this.P.birds; b.act = (dt) => { b.f.x = b.x; b.f.y = b.y; b.f.z = b.z; if (B.leave(b.f, null, true)) { b.act = null; b.wait = 0; b.s = .01; } else { const a = b.a + dt * .8; move(b, b.x + cos(a) * 8 * dt, b.y + sin(a) * 8 * dt, b.z + 1.5 * dt, dt); wings(b, b.f.K, dt, true); } }; }
}
