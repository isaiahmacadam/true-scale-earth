// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Canada geese that stand on a path by the water and don't move for anybody. They always leave a way past, just not a wide one, and it is
// for people to find it (life/around.js). You go round them as well. Now and then one of them has had enough of somebody: head low, wings
// open, and it comes running. It never reaches anybody, nobody is hurt, and it walks back as if nothing had happened. However fast you
// come, they stay. They fly off when they feel like it, and then they belong to life/waterbirds.js. When an encounter may happen is for life/director.js to say.
// Drawn by world/sealife.js together with the ducks.
import { inSight } from './director.js';
import { BUMP } from './manners.js';
import { KIND } from './waterbirds.js';
import { TAU, clamp, ease, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, abs, round, sign } = Math, Q = {};
const NEW = [60, 135], GONE = 175, APART = 70;            // metres from you where a flock may appear, and is forgotten, and between two flocks
export const STOP = 1.05, RUN = 3.1;      // metres from somebody where a charge ends; m/s of a running goose. Both are guesses
const STAY = [150, 480], ALONE = 22;                      // seconds a flock stays before it feels like leaving, a guess; metres you must be away then, so that it can't be because of you
const WIDE = .74, SWING = 4.5, BRAKE = 28;               // metres between the middle of a bike and of a goose; m/s to the side and m/s2 when somebody comes fast

export class Geese {
  // places: the entries of wildlife.json with "where": "path". home: the birds of the shore, where they belong once they fly
  constructor(waters, places, home) { Object.assign(this, { w: waters, places, home, flocks: [], list: [], max: 9, wait: 0, fresh: 4, t: 0 }); }
  clear() { this.flocks.length = this.list.length = 0; this.fresh = 4; this.wait = 0; }
  step(dt, P, me, { hour }) {
    if (this.P !== P) { this.P = P; this.signed = null; } if (P.director && this.signed !== P.director) { this.signed = P.director; P.director.cast('goose', (how, world) => this.offer(how, world)); }
    this.t += dt; this.fresh = max(0, this.fresh - dt); const n = this.flocks.length; this.flocks = this.flocks.filter((f) => hypot(f.x - me.x, f.y - me.y) < GONE); if ((this.wait -= dt) < 0 && !P.todo.length) { this.wait = this.fresh ? .1 : 1.5; this.settle(P, me, hour); }
    const night = hour < 6 || hour > 21.5; this.close = P.list.filter((p) => p.d < 60); for (const f of [...this.flocks]) this.fancy(f, dt, me, night); for (const f of this.flocks) for (const b of f.birds) { b.d = hypot(b.x - me.x, b.y - me.y); this.bird(b, f, dt, me, night); }
    if (n || this.flocks.length) this.list = this.flocks.flatMap((f) => f.birds); this.solid(me, dt);
  }

  // --- where they stand
  // a path without roads, close to water and grass. Not a street, and not a bridge
  good(w) { return w.ok && w.kind !== 1 && !w.roads.length && w.line.L > 9 && !w.area.quiet && (w.place === 'seawall' || !w.place); }
  settle(P, me, hour) {
    const p = this.w.pick(this.places), want = p.months[(P.month || 6) - 1] * (p.often ?? 1), W = this.w; if (hour < 6 || hour > 21.5 || me.high > 60 || this.flocks.length >= Math.ceil(want) || (this.flocks.length >= Math.floor(want) && W.rnd() > want % 1 * (this.fresh ? 1 : .1))) return;
    if (this.home && this.home.list.length > this.home.max - 3 && !this.fresh) return; const l = P.near.filter((w) => this.good(w)); for (let i = 0; i < 4 && l.length; i++) { const w = W.pick(l), s = W.rnd(4, w.line.L - 4); w.line.at(s, 0, Q); const { x, y } = Q, d = hypot(x - me.x, y - me.y); if (d > (this.fresh ? 11 : NEW[0]) && d < NEW[1] && !this.flocks.some((f) => hypot(f.x - x, f.y - y) < APART) && this.put(P, w, s, p)) return; }
  }
  // a flock on this walk, s metres along it, if it can stand there and leave a way past
  put(P, w, s, p = this.places[0]) {
    const W = this.w; this.P = P; w.line.at(s, 0, Q); const { x, y } = Q, z = P.height(w, s); if (abs(W.terrain.ground(x, y) - z) > .4 || !this.shore(x, y) || W.kept(x, y, 2)) return null;
    for (const side of W.rnd() < .5 ? [1, -1] : [-1, 1]) {      // the side that stays free
      const room = min(...[-5, -2.5, 0, 2.5, 5].map((k) => abs(P.within(w, clamp(s + k, 0, w.line.L), side * 9))), 1.4); if (room < 1 || ![-6, -4, -2, 0, 2, 4, 6].every((k) => { const u = clamp(s + k, 0, w.line.L); return [.6, 1].every((q) => { w.line.at(u, side * room * q, Q); return this.ground(P, Q.x, Q.y, P.height(w, u), .22); }); })) continue;
      const n = min(this.max, round(W.rnd(p.flock[0], p.flock[1]))), f = { p, kind: 'goose', K: KIND.goose, w, s, side, lane: room, long: .8 + n * .38, x, y, z, on: 'land', birds: [], rest: 0, goal: null }; for (let i = 0; i < n; i++) { const q = this.slot(f, i < 2); if (q) f.birds.push(this.goose(f, q)); } if (f.birds.length < 2) return null; this.flocks.push(f); return f;
    } return null;
  }
  ground(P, x, y, z, slack) { const W = this.w; return W.city.step(x, y) !== 0 && W.surface(x, y) === null && abs(W.terrain.surface(x, y, z + .6) - z) < slack && P.free(x, y, z, .25); }
  // is there water within a short walk, and something to graze on beside the path?
  shore(x, y) { const W = this.w, some = (r, ok) => { for (let k = 0; k < 10; k++) if (ok(x + cos(k * TAU / 10) * r, y + sin(k * TAU / 10) * r)) return true; return false; }; return [5, 9, 14].some((r) => some(r, (u, v) => W.city.soft?.(u, v))) && [10, 20, 32, 46, 68, 92].some((r) => some(r, (u, v) => W.surface(u, v) !== null)); }
  // a place of its own in the flock. middle: right on the path, so that nobody can overlook them
  slot(f, middle = false) {
    const W = this.w, P = this.P, inner = f.side * (f.lane - .92), outer = -f.side * 2.1; for (let i = 0; i < 14; i++) {
      const s = clamp(f.s + W.rnd(-f.long, f.long), .3, f.w.line.L - .3), e = middle ? inner - f.side * W.rnd(.35) : inner + (outer - inner) * W.rnd(); f.w.line.at(s, e, Q); const { x, y } = Q; if (f.birds.every((b) => hypot(b.to[0] - x, b.to[1] - y) > .85) && this.ground(P, x, y, P.height(f.w, s), .4) && !P.list.some((p) => hypot(p.x - x, p.y - y) < 1)) return [x, y];
    } return null;
  }
  goose(f, [x, y]) { const W = this.w; return { f, x, y, z: W.terrain.surface(x, y, f.z + .6), to: [x, y], a: W.rnd(TAU), v: 0, ox: 0, oy: 0, sp: 6, size: W.rnd(.95, 1.05), neck: 0, neckTo: 0, yaw: 0, yawTo: 0, pitch: 0, flap: null, step: W.rnd(6), deep: 0, state: 'idle', t: W.rnd(8), on: 'land', d: 99, tone: W.rnd(), temper: W.rnd() }; }

  // --- one goose
  bird(b, f, dt, me, night) {
    const W = this.w; b.t -= dt; b.step += dt * (b.v > .04 ? 2.5 + b.v * 9 : 0); if (b.act) return this.charge(b, dt, me);
    const dx = b.to[0] - b.x, dy = b.to[1] - b.y, d = hypot(dx, dy), walks = d > (b.v > .02 ? .06 : .3), eats = b.state === 'feed' || b.state === 'nap'; let who = null, least = 3.2; for (const p of this.close) { const q = hypot(p.x + p.ox - b.x, p.y + p.oy - b.y); if (q < least) { least = q; who = p; } } if (!me.ghost && b.d < least) { least = b.d; who = me; }
    // somebody comes fast: up with the head, and a long low neck towards them
    const dare = !me.ghost && !me.walk && abs(me.v) > 3 && b.d < 2 + abs(me.v) * .7 && b.temper > .25; if (dare) { who = me; least = 1; if (eats) { b.state = 'idle'; b.t = W.rnd(2, 5); } }
    // it walks when it likes to, not because somebody comes. Only it doesn't walk into anybody either
    let go = walks && !eats ? b.back ? .6 : .3 : 0; if (go && (least < .9 || this.blocked(b, atan2(dy, dx), .7, null))) go = 0; b.v = ease(b.v, go, 3, dt); if (go) b.a = wrap(b.a + clamp(wrap(atan2(dy, dx) - b.a) * 3, -2.4, 2.4) * dt); if (b.v > .02) { const k = min(d, b.v * dt) / (d || 1); if (abs(wrap(atan2(dy, dx) - b.a)) < .9) { b.x += dx * k; b.y += dy * k; } } else b.back = false;
    if (b.t < 0) { const r = W.rnd(); if (eats) { b.state = 'idle'; b.t = W.rnd(4, 15); } else if (night || r < .05) { b.state = 'nap'; b.t = W.rnd(15, 50) * (night ? 3 : 1); } else if (r < (W.city.soft?.(b.x, b.y) ? .6 : .22)) { b.state = 'feed'; b.t = W.rnd(4, 14); } else if (r < .72) { b.to = this.slot(f) || b.to; b.t = W.rnd(8, 30); } else b.t = W.rnd(5, 20); }
    // the look it gives whoever is close. The grumpy ones put their head down as well
    if (who && b.state === 'idle') b.yawTo = clamp(wrap(atan2((who.y + (who.oy || 0)) - b.y, (who.x + (who.ox || 0)) - b.x) - b.a), -1.5, 1.5); else if ((b.see = (b.see ?? 0) - dt) < 0) { b.see = W.rnd(1.5, 6); b.yawTo = W.rnd(-.9, .9); }
    b.neck = ease(b.neck, b.state === 'nap' ? -1 : b.state === 'feed' ? 1 + .06 * sin(this.t * 5 + b.tone * 30) : who ? dare || (least < 1.5 && b.temper > .55) ? .34 : 0 : b.v > .05 ? .03 : -.1, 2.6, dt); b.yaw = ease(b.yaw, b.state === 'feed' ? b.yawTo * .4 : b.yawTo, 5, dt); b.pitch = ease(b.pitch, 0, 4, dt); b.z = W.terrain.surface(b.x, b.y, b.z + .6);
  }
  // is somebody in front of it, apart from the one it is after?
  blocked(b, a, far, but, me = this.me) { const c = cos(a), s = sin(a), hit = (x, y) => { const f = (x - b.x) * c + (y - b.y) * s; return f > 0 && f < far && abs((x - b.x) * s - (y - b.y) * c) < .5; }; return this.close.some((p) => p !== but && p.with !== but && hit(p.x + p.ox, p.y + p.oy)) || (me && but !== me && !me.ghost && hit(me.x, me.y)); }

  // --- when one has had enough
  // how: bluff, a few quick steps and that's it; chase, somebody turns back and runs; pair, two geese at once; glare, it only stands there with open wings and nobody dares to move; club, for a whole run club; you
  offer(how, { me, P }) {
    const w = this.P, who = (p) => p.grow >= 1 && !(w.feet ? w.feet.manners.spared(p) : p.child || p.elder); let best = null; for (const f of this.flocks) {
      if (how === 'you') { if (me.ghost || abs(me.v) > 3) continue; const b = this.next(f, me.x, me.y, 1.2, 3.4); if (b && inSight(me, b.x, b.y, 1.1, 4)) best = [b, me]; continue; }
      for (const p of this.close) { if (p.still || p.with || (how === 'club') !== (p.run !== undefined) || (p.moves && p.run === undefined) || p.v < .5 || p.role === 'dog' || p.flee > 0 || !who(p) || !inSight(me, p.x, p.y, 3.5, 24)) continue; const b = this.next(f, p.x + p.ox, p.y + p.oy, how === 'chase' ? 2.2 : how === 'glare' ? 1.3 : 1.6, how === 'chase' ? 4.6 : 3.4); if (!b || (how !== 'glare' && this.blocked(b, atan2(p.y + p.oy - b.y, p.x + p.ox - b.x), 2.6, p, me))) continue; const ahead = (b.x - p.x) * cos(p.a) + (b.y - p.y) * sin(p.a); if ((how === 'chase' || how === 'glare') && ahead < .8) continue; best = [b, p]; break; }
    }
    if (!best) return null; const [b, p] = best, also = how === 'pair' ? b.f.birds.find((o) => o !== b && this.ready(o) && hypot(o.x - p.x, o.y - p.y) < 5) : null; if (how === 'pair' && !also) return null; return () => this.begin(how, [b, also].filter(Boolean), p, me);
  }
  // the grumpiest one that is near enough
  ready(b) { return !b.act && b.state !== 'nap' && !b.back; }
  next(f, x, y, near, far) { let best = null, most = -1e9; for (const b of f.birds) { const d = hypot(b.x - x, b.y - y), k = b.temper * 2.5 - d; if (d > near && d < far && k > most && this.ready(b)) { most = k; best = b; } } return best; }
  begin(how, geese, p, me) {
    const scene = { how, who: p, over: false, geese }; geese.forEach((b, i) => { b.state = 'idle'; b.act = { how, who: p, scene, part: 'warn', t: -i * .25, x: b.x, y: b.y, long: how === 'glare' ? 2.6 : .55 + this.w.rnd(.3), reach: { bluff: 1.8, chase: 5, pair: 4, club: 4.5, you: 3.5, glare: 0 }[how] * (.75 + b.temper * .5) }; });
    if (p !== me && how !== 'club') p.freeze = how === 'glare' ? 2.9 : .45;          // startled for a moment
    return scene;
  }
  charge(b, dt, me) {
    const W = this.w, k = b.act, p = k.who, X = p.x + (p.ox || 0), Y = p.y + (p.oy || 0), to = atan2(Y - b.y, X - b.x), d = hypot(X - b.x, Y - b.y), turn = (fast) => { b.a = wrap(b.a + clamp(wrap(to - b.a) * 6, -fast, fast) * dt); }; k.t += dt; b.yaw = ease(b.yaw, 0, 8, dt);
    if (k.part === 'warn') {          // head low, a long look, and the wings go up
      turn(5); b.v = ease(b.v, 0, 6, dt); b.neck = ease(b.neck, .5, 6, dt); if (k.t > k.long * (k.how === 'glare' ? .12 : .6)) b.flap = (b.flap ?? 1.2) + dt * (k.how === 'glare' ? 1.5 + 9 * max(0, sin(k.t * 3)) : 12);
      if (k.t > k.long) { if (k.how === 'glare') this.calm(b, k); else { k.part = 'run'; k.t = 0; } this.told(k, p, me); }
    } else if (k.part === 'run') {
      turn(4.5); b.v = min(RUN, b.v + 8 * dt); b.flap += dt * 21; const go = hypot(b.x - k.x, b.y - k.y), x = b.x + cos(b.a) * .35, y = b.y + sin(b.a) * .35; if (d < STOP + b.v * .08 || go > k.reach || k.t > 2.4 || d > 6 || !this.ground(this.P, x, y, b.z, .3) || this.blocked(b, b.a, .9, p, me)) this.calm(b, k); else { b.x += cos(b.a) * b.v * dt; b.y += sin(b.a) * b.v * dt; }
    } else {                          // it stays where it is for a moment, very tall, shakes its wings and walks home
      b.v = 0; if (b.flap !== null) { b.flap += dt * 15; if (k.t > .55) b.flap = null; } b.neck = ease(b.neck, -.05, 5, dt); b.pitch = ease(b.pitch, k.t < 1.5 ? .16 : 0, 5, dt); if (k.t > k.stay) { b.act = null; b.back = true; b.t = W.rnd(8, 20); b.state = 'idle'; if (k.scene.geese.every((g) => !g.act)) k.scene.over = true; }
    } b.z = W.terrain.surface(b.x, b.y, b.z + .6);
  }
  calm(b, k) { k.part = 'proud'; k.t = 0; k.stay = 1.6 + this.w.rnd(1.2); }
  // what it does to whoever it is after: once for each encounter, however many geese take part
  told(k, p, me) {
    if (k.scene.told) return; k.scene.told = true; const P = this.P, b = k.scene.geese[0]; P.scare = { p, how: k.how, t: 0 }; if (p === me || k.how === 'glare') return;
    if (k.how === 'club') { for (const q of this.close) if (q.run !== undefined && hypot(q.x - b.x, q.y - b.y) < 7) q.flee = 2.2 + this.w.rnd(.8); return; }
    // some run as fast as they can, others only walk on quicker and act as if nothing was the matter
    const nerve = p.n * .618 % 1, ahead = (b.x - p.x) * cos(p.a) + (b.y - p.y) * sin(p.a), all = [p, ...P.list.filter((q) => q.with === p)]; if (k.how === 'chase' && ahead > 0) P.around?.back(p); for (const q of all) { q.flee = (k.how === 'chase' ? 3.6 : 2.2) + this.w.rnd(.8); q.rush = k.how === 'chase' ? 2.6 + nerve * .8 : nerve < .4 ? 1.8 : 2.4 + nerve * .8; }
  }

  // --- and you
  // They leave when they feel like it, and not because somebody comes: only while you and everybody else are too far away to have been the reason.
  // A machine that comes down right on top of them is the one exception
  fancy(f, dt, me, night) {
    f.stay ??= this.w.rnd(...STAY); if (me.ghost && me.loud && me.high < 5 && hypot(f.x - me.x, f.y - me.y) < f.long + 5) return this.leave(f); if ((f.stay -= dt) > 0 || night || hypot(f.x - me.x, f.y - me.y) < ALONE || f.birds.some((b) => b.act) || this.close.some((p) => hypot(p.x - f.x, p.y - f.y) < f.long + 4)) return; if (!this.leave(f)) f.stay = this.w.rnd(...STAY);
  }
  // off to the water, one after the other. From there on they belong to life/waterbirds.js
  leave(f) {
    const H = this.home; if (!H?.part(f)) return false; this.flocks.splice(this.flocks.indexOf(f), 1); for (const b of f.birds) { if (b.act) b.act.scene.over = true; b.act = null; b.flap = null; b.ox = b.x - f.x; b.oy = b.y - f.y; b.state = 'idle'; } f.rest = 20; f.scare = 0; H.flocks.push(f); return true;
  }
  // You go round them, as round somebody who sits: on foot a point, on a bike a line from wheel to wheel. Those on the lawns count too
  solid(me, dt) {
    if (me.ghost || me.x === undefined) return; this.me = me; const v = me.walk ? 0 : abs(me.v), way = me.v < 0 ? -1 : 1, c = cos(me.a), n = sin(me.a), far = 1.5 + v, ahead = [], test = (b) => {
      const X = b.x - me.x, Y = b.y - me.y; if (abs(X) + abs(Y) > 3 + far * 1.5 || b.on !== 'land' || b.state === 'fly' || abs(b.z - me.z) > 1.2) return; const f = X * c + Y * n, e = X * n - Y * c; if (v > 2 && f * way > 0 && f * way < far && abs(e) < 3.4) ahead.push([f * way, e]);
      const s = me.walk ? 0 : clamp(f, -BUMP.back, BUMP.front), x = X - c * s, y = Y - n * s, d = hypot(x, y) || .01, over = .52 - d; if (over > 0) this.push(me, -x / d * over, -y / d * over, .8);
    };
    for (const b of this.list) test(b); for (const f of this.home?.flocks || []) if (f.on === 'land' && hypot(f.x - me.x, f.y - me.y) < 12 + far) for (const b of f.birds) test(b); if (ahead.length) this.swerve(me, dt, v, way, c, n, ahead); else this.side = 0;
  }
  push(me, x, y, keep) { const q = me.push ||= { x: 0, y: 0, keep: 1 }; q.x += x; q.y += y; q.keep = min(q.keep, keep); }
  // However fast you come, they stay. So your bike swings round them by itself, to the nearest side with solid ground, and brakes as hard as that takes
  swerve(me, dt, v, way, c, n, ahead) {
    const near = min(...ahead.filter(([, e]) => abs(e) < WIDE).map(([f]) => f)); if (near === Infinity) return; const W = this.w, free = (o) => ahead.every(([, e]) => abs(e - o) >= WIDE - .01) && [near * .5, near].every((f) => { const x = me.x + c * f * way + n * o, y = me.y + n * f * way - c * o; return W.surface(x, y) === null && abs(W.terrain.surface(x, y, me.z + .6) - me.z) < .4 + f * .12; });
    let best = null, least = 1e9; for (const [, e] of ahead) for (const o of [e - WIDE, e + WIDE]) { const k = abs(o) + (this.side && sign(o) !== this.side ? .6 : 0); if (abs(o) < 3 && k < least && free(o)) { least = k; best = o; } }
    const time = max(0, near - 1) / v, most = best === null ? max(0, near - 1.2) * 2 : max(2.2, max(0, near - 1) / (abs(best) / SWING)); if (best !== null) { this.side = sign(best); const go = min(abs(best), clamp(abs(best) / max(time * .6, .05), 0, SWING) * dt) * this.side; this.push(me, n * go, -c * go, 1); } if (most < v) this.push(me, 0, 0, max(most / v, 1 - BRAKE * dt / v));
  }
}
