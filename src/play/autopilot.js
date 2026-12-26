// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// When nobody touches the controls for a while, the rider goes for a calm ride alone: along real streets and the seawall, from
// one sight to the next, on the right-hand side, one-way streets the right way round. Any input gives control back at once.
// Everything comes from the city's own data (street network, seawall, places to find), so it works for every city.
import { Line } from '../life/network.js'; import { Eyes, slew } from './eyes.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const WAIT = 90;                                // seconds without input
const RIDE = 5.2, STROLL = 1.35, SEEN = 95;            // m/s on wheels and on foot; metres from a sight at which the next one is chosen
// On foot: how far ahead the eyes are on the way, m; how fast somebody turns, rad/s; how softly that ends, 1/s, and begins,
// rad/s2; and how far from the middle of the way a post is passed, m
const AHEAD = 2.4, TURN = .9, SOFT = 3.2, GAIN = 3, ASIDE = 1.1;
const BRAKES = 4;                                      // m/s2 with the brakes pulled all the way
const LINGER = { light: 100, other: 40, foot: 9 };              // s: how long it waits before it tries another street
const EARLY = 4, ASTRAY = 6;                           // m: on wheels, how much further ahead a corner is seen than steered for; how far off its way it looks for a new one
const q = {};

export class Autopilot {
  // net: a Network, or a function that fetches one when it is first needed
  // see: what is around, { cars, traffic, people, geese, clock }, or nothing in an empty city
  constructor(rider, man, net, see = null) { this.look_ = see; this.r = rider; this.man = man; this.net = net; this.on = false; this.idle = 0; this.seen = new Set(); this.goal = null; this.seed = 7; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  // somebody is there: true if the autopilot was riding
  touch() { this.idle = 0; if (!this.on) return false; this.on = false; this.way = null; return true; }
  // time without input, only counted while the game is really being played
  rest(dt) { if (this.on) return false; if (this.r.fl?.up && this.r.fl.gas < .4) { this.idle = 0; return false; }       // slowed down on purpose: the pilot's own business
    this.idle += dt; if (this.idle < WAIT || this.loading) return false; if (typeof this.net === 'function') { this.loading = true; this.net().then((n) => { this.net = n; }, () => { this.idle = -1e9; }).finally(() => { this.loading = false; }); return false; } this.start(); return true; }
  start() { this.on = true; this.eyes = this.look_ && new Eyes(this.r, this.net, this.look_); this.gate = null; this.way = null; this.stuck = 0; this.tries = 0; this.look = 4; this.glance = 0; this.ban = this.face = null; this.turning = this.off = this.beside = 0; this.px = this.py = undefined; this.choose(); }

  choose() {                                           // the nearest sight that has not been visited, or a fresh round
    const r = this.r, f = this.man.finds; if (!f?.length) { this.goal = null; return; } if (this.seen.size >= f.length) this.seen.clear();
    let best = null, d = 1e9; f.forEach((o, i) => { const e = Math.hypot(o[1] - r.x, o[2] - r.y); if (!this.seen.has(i) && e > SEEN && e < d) { d = e; best = i; } }); if (best === null) { this.seen.clear(); this.goal = null; return; } this.goal = { i: best, x: f[best][1], y: f[best][2] };
  }

  // ---- the way ahead, as a line that is made one street at a time ---------------------------------------------------
  begin() {
    const r = this.r, n = this.net, face = this.face ?? r.a; this.face = null; this.s = 0; this.next = null; let best = null, d = 1e9; const near = [];
    for (const w of this.man.quays || []) for (const back of [false, true]) { const p = back ? [...w.line].reverse() : w.line, l = new Line(new Float32Array(p.flat())), c = close(l, r.x, r.y); if (c.d < 14 && c.d + Math.abs(wrap(c.a - face)) * 3 < d && l.L - c.s > 25) { d = c.d + Math.abs(wrap(c.a - face)) * 3; best = { l, s: c.s, quay: w }; } }
    if (best) { this.way = this.road = best.l; this.gate = null; this.s = best.s; this.last = { quay: best.quay }; return true; }
    d = 1e9; for (const e of r.walk ? n.around(n.wgrid, r.x, r.y, 160) : n.around(n.grid, r.x, r.y, 160)) {
      if (e.inner || e.line.L < 8 || e === this.ban) continue; const c = close(e.line, r.x, r.y), v = c.d + (r.walk ? 0 : Math.abs(wrap(c.a - face)) * 6) + (e.deck ? 30 : 0) + (r.walk && e.kind === 1 ? 6 : 0); near.push({ e, c, v }); if (v < d) { d = v; best = { e, c }; }
    }
    if (!best) return false; const last = (b) => { this.last = { e: b.e, k: b.e.lanes ? b.e.lanes - 1 : 0, back: r.walk && Math.abs(wrap(b.c.a - face)) > Math.PI / 2 }; }; last(best); if (!r.walk || !r.things || best.c.d < 1) { this.lay(best.c.s); return true; }
    // from the street back to the sidewalk: between the parked cars, not through them
    const all = r.things(30); near.sort((a, b) => a.v - b.v); for (const b of near.slice(0, 8)) { last(b); const way = this.last.back ? -1 : 1; for (let k = 0; k < 40; k++) { const s = b.c.s + (k >> 1) * (k & 1 ? -way : way); if (s < 0 || s > b.e.line.L) continue; b.e.line.at(s, 0, q); if (this.free(all, q.x, q.y)) { this.lay(s, [r.x, r.y]); return true; } } }
    last(best); this.lay(best.c.s, [r.x, r.y]); return true;
  }
  // nose to nose with a car in the middle of a junction, each waits for the other: into whichever street there is a free way to
  round() {
    const r = this.r, n = this.net, { e } = this.last, g = this.gate, o = this.eyes.who; if (r.walk || !g || this.s < g.s + 1 || !o?.car || o.v > .3 || !r.things) return false;
    const all = [...r.things(30), ...this.eyes.cars(30)]; for (const t of [...e.next].sort((a, b) => (b.e === this.next?.e) - (a.e === this.next?.e))) { if (t.e.dead || t.e.link || !t.e.next.length) continue; const k = t.e.lanes - 1; for (const m of [2, 7]) { t.e.line.at(t.e.t0 + m, n.lane(t.e, k), q); if (this.free(all, q.x, q.y)) { this.last = { e: t.e, k }; this.lay(t.e.t0 + m, [r.x, r.y]); return true; } } } return false;
  }
  // can one walk straight there?
  free(all, x, y) { const r = this.r, d = Math.hypot(x - r.x, y - r.y); for (let t = .3; t < d; t += .4) { const X = r.x + (x - r.x) * t / d, Y = r.y + (y - r.y) * t / d; for (const b of all) { const u = X - b.x, w = Y - b.y, c = Math.cos(b.a), s = Math.sin(b.a); if (Math.abs(b.z - r.z) < 1.5 && Math.hypot(Math.max(0, Math.abs(c * u + s * w) - b.l), Math.max(0, Math.abs(c * w - s * u) - b.w)) < .47) return false; } } return true; }
  // the points of the street the rider is on, from s to where the next turn begins, and the turn itself
  // kept: what is left of the way before it, so that on foot the eyes go round the corner before the feet do
  lay(s = 0, kept = []) {
    const n = this.net, { e, k, back } = this.last, p = kept, kerb = e.kind !== 1 ? -1 : p.length > 3 ? new Line(new Float32Array(p)).L : (back ? e.line.L - s : s) < 1.5 ? 0 : -1, on = [];
    if (this.r.walk) { const l = e.line, to = back ? 0 : l.L; let a = back ? l.L - s : s; for (; a < l.L; a += 4) { l.at(back ? l.L - a : a, 0, q); p.push(q.x, q.y); } l.at(to, 0, q); p.push(q.x, q.y); const node = back ? e.a : e.b, o = n.wout[node].filter((w) => w !== e); const f = this.pick(o.map((w) => { const b = w.a !== node; w.line.at(b ? 0 : w.line.L, 0, q); return { w, back: b, x: q.x, y: q.y }; })); this.next = f ? { e: f.w, back: f.back } : { e, back: !back }; if (f) for (let a = 1; a < Math.min(f.w.line.L, 20); a += 2) { f.w.line.at(f.back ? f.w.line.L - a : a, 0, q); on.push(q.x, q.y); } }
    else {
      const off = n.lane(e, k), end = e.L - e.t1; for (let a = Math.max(s, e.t0); a < end; a += 4) { e.line.at(a, off, q); p.push(q.x, q.y); } e.line.at(end, off, q); p.push(q.x, q.y);
      const open = e.next.filter((t) => t.e.next.length && !t.e.link), f = this.pick((open.some((t) => !t.e.dead) ? open.filter((t) => !t.e.dead) : open).map((t) => { t.e.line.at(t.e.L, 0, q); return { t, x: q.x, y: q.y, turn: t.turn, across: t.turn > .6 && e.lanes > 1 }; }));
      if (f) { const m = f.t.e.lanes - 1, t = n.turn(e, k, f.t.e, m); p.push(...t.line.p); this.next = { e: f.t.e, k: m }; for (let a = f.t.e.t0 + 2; a < Math.min(f.t.e.L - f.t.e.t1, f.t.e.t0 + 40); a += 4) { f.t.e.line.at(a, n.lane(f.t.e, m), q); on.push(q.x, q.y); } } else if (e.rev) { this.next = { e: e.rev, k: e.rev.lanes - 1 }; e.rev.line.at(e.rev.t0 + 2, n.lane(e.rev, this.next.k), q); p.push(q.x, q.y); } else this.next = null;
    }
    this.way = new Line(new Float32Array(p.length > 3 ? p : [this.r.x, this.r.y, p[0], p[1]])); this.s = 0; this.road = on.length ? new Line(new Float32Array([...this.way.p, ...on])) : this.way; this.gate = null;
    // the line to stop at, if there is one: on foot the kerb before a crossing, on wheels the one before the junction
    if (kerb >= 0) { this.way.at(kerb, 0, q); this.gate = { s: kerb, end: this.way.L, w: e, x: q.x, y: q.y }; }
    else if (!this.r.walk && this.next && this.next.e !== e.rev && e.stop > s) { e.line.at(e.stop, n.lane(e, k), q); this.gate = { s: close(this.way, q.x, q.y).s, end: this.way.L, sig: e.sig, phase: e.phase, small: e.sig < 0 && e.arms.some((f) => f.kmh > e.kmh) }; }
  }
  // of the ways on, the one that leads towards the sight, with a little curiosity
  pick(o) { if (!o.length) return null; const g = this.goal; let best = null, d = 1e9; for (const t of o) { const v = (g ? Math.hypot(t.x - g.x, t.y - g.y) : 0) * (.9 + this.rnd() * .25) + Math.abs(t.turn || 0) * 12 + (t.across ? 3000 : 0); if (v < d) { d = v; best = t; } } return best; }

  // Writes what a rider would do into the controls. Returns 'lost' when it needs to be put back on a street.
  // What the eyes say: how fast at most, and how far to the side. Out on the street there is room up to the curb and, if nobody comes, over the middle line
  watch(dt) {
    const r = this.r, { quay, e, k } = this.last, g = this.gate; if (!this.eyes) return null; let left = 1.7, right = 1.7; if (g) g.d = g.s - this.s;
    if (!quay && r.walk) { if (e.kind === 1) left = right = .9; } else if (!quay) { const lane = this.net.lane(e, k), turning = this.s > (g ? g.s : this.way.L - 8); left = turning ? .6 : k > 0 ? k * e.lw + .8 : e.oneway ? .6 : 3.4; right = turning ? .4 : Math.max(0, e.w - lane - .55); }
    return this.eyes.look(dt, this.road, this.s, this.off, { top: r.walk ? STROLL : RIDE, gate: g && { ...g, end: g.end - this.s }, left, right, walls: r.walk || !!quay });
  }
  drive(dt, inp) {
    const r = this.r; inp.fast = false; inp.sharp = 0; inp.pitch = 0; inp.hop = false; inp.glance[0] = inp.glance[1] = 0; if (!r.walk && r.spec.move) return this.fly(inp);
    if (this.goal && Math.hypot(this.goal.x - r.x, this.goal.y - r.y) < SEEN) { this.seen.add(this.goal.i); this.choose(); }
    if (!this.way && !this.begin()) { inp.go = inp.turn = 0; return 'lost'; }
    let c = close(this.way, r.x, r.y, this.s - 3, this.s + 14); if (c.d > ASTRAY && this.begin()) c = close(this.way, r.x, r.y, this.s - 3, this.s + 14);      // carried past two corners in a row: go on along the street that is here
    this.s = Math.max(this.s, c.s); const v = Math.abs(r.v), reach = r.walk ? AHEAD : 2.6 + v * .62;
    if (this.way.L - this.s < (r.walk && !this.last.quay ? reach : Math.max(1, reach * .5))) { if (this.last.quay || !this.next) { this.way = null; this.r.a = wrap(this.r.a); if (this.last.quay && !this.further()) this.ban = null; } else { this.last = this.next; this.lay(r.walk && this.last.back ? this.last.e.line.L : 0, r.walk ? this.left() : []); } if (!this.way && !this.begin()) return 'lost'; }
    const e = this.watch(dt), most = e ? e.v : 99, waits = most < .35; this.beside = Math.max(0, this.beside - dt); this.off += clamp((this.beside ? this.step : e?.side || 0) - this.off, -dt, dt) * (e ? slew(v, r.walk) : 1); this.way.at(Math.min(this.way.L, this.s + reach), this.off, q); const da = wrap(Math.atan2(q.y - r.y, q.x - r.x) - r.a);
    const turns = Math.abs(da) > .9; if (r.walk) { this.veer(da, dt); inp.turn = 0; inp.go = Math.min(clamp(1.6 - Math.abs(da) * 1.6, 0, 1), waits ? 0 : most / STROLL); r.pace = STROLL * 3.6; }
    else if (waits && v < .4) { this.turning = inp.turn = 0; inp.go = !r.walk && r.v > .06 ? -.25 : 0; }
    else if (turns && v < 1.2) { this.veer(da, dt); inp.turn = 0; inp.go = v > .3 ? -.4 : 0; this.stuck = Math.max(0, this.stuck - dt); }                   // facing the wrong way: turn on the spot first
    else {                                             // slow before the corner and not in it: brake and handlebar together swing the wheel round, and the view with it (Rider.stepRide)
      this.turning = 0; this.way.at(Math.min(this.way.L, this.s + reach + EARLY), this.off, q); const corner = Math.max(Math.abs(da), Math.abs(wrap(Math.atan2(q.y - r.y, q.x - r.x) - r.a)));
      inp.turn = clamp(-da * 2.3, -1, 1); const want = Math.min(most, Math.max(1.9, RIDE * (1 - Math.min(.7, corner * .95)))); inp.go = clamp((want - r.v) * .8, -.6 * (1 - Math.abs(inp.turn)), Math.min(.7, .25 + (want - r.v) * .3));
      if (most < r.v - .3) { inp.go = -Math.min(.9, Math.max(e.need * 1.1 / BRAKES, most ? Math.min(.4, (r.v - most) * .4) : .4)); inp.turn *= 1 + inp.go * .5; }      // somebody is there: braking comes first
    }
    // held up by something: try another street, then ask for help
    const got = Math.hypot(r.x - (this.px ?? r.x), r.y - (this.py ?? r.y)) / dt; this.px = r.x; this.py = r.y; if (waits) { this.stuck = 0; if (this.eyes.wait > 10 && this.round()) this.eyes.wait = 0; else if (this.eyes.wait > (e.why === 'light' ? LINGER.light : r.walk && this.eyes.who && !this.eyes.who.v ? LINGER.foot : LINGER.other)) { this.eyes.wait = 0; this.stuck = 9; } } else this.stuck = got < .3 && !(r.walk && turns) ? this.stuck + dt : Math.max(0, this.stuck - dt * .4); if (this.stuck > .7 && !this.beside) { this.beside = 3; this.step = this.step === ASIDE ? -ASIDE : ASIDE; }          // a post in the way: step round it
    if (this.stuck > 3.5) { this.stuck = 0; this.ban = this.last?.e; this.way = null; this.face = wrap(r.a + 2.4); if (++this.tries > 2) { this.tries = 0; return 'lost'; } }
    this.around(dt, inp); return null;
  }
  // turns on the spot or while walking, as somebody does: it begins softly, ends softly and is never quick
  veer(da, dt) { const n = Math.ceil(dt * 60), h = dt / n; for (let i = 0, d = da; i < n; i++) { this.turning = clamp(this.turning + clamp(SOFT * SOFT * d - 2 * SOFT * this.turning, -GAIN, GAIN) * h, -TURN, TURN); d -= this.turning * h; this.r.a = wrap(this.r.a + this.turning * h); } }
  // the points of the way that are still ahead
  left() { const l = this.way, p = []; l.at(this.s, 0, q); p.push(q.x, q.y); for (let i = 0; i < l.n; i++) if (l.c[i] > this.s + .05) p.push(l.p[i * 2], l.p[i * 2 + 1]); return p; }
  // at the end of one stretch of seawall, the next one if it begins close by; else the same one back
  further() { const r = this.r, here = this.last.quay; for (const w of this.man.quays) for (const p of [w.line, [...w.line].reverse()]) if (w !== here && Math.hypot(p[0][0] - r.x, p[0][1] - r.y) < 30) { this.way = this.road = new Line(new Float32Array(p.flat())); this.gate = null; this.s = 0; this.last = { quay: w }; return true; } return false; }

  // now and then the head turns to a sight nearby, or to one side
  around(dt, inp) {
    const r = this.r; this.look -= dt; if (this.look > 0) return; if (this.look < -3.2 || (r.walk && Math.abs(this.turning) > .3)) {      // round a corner on foot, the eyes go where the feet go
      this.look = 5 + this.rnd() * 7; this.glance = 0; return; }
    if (!this.glance) { let to = this.rnd() < .5 ? -.5 : .5, d = 160; for (const f of this.man.finds || []) { const e = Math.hypot(f[1] - r.x, f[2] - r.y), a = wrap(Math.atan2(f[2] - r.y, f[1] - r.x) - r.a); if (e < d && Math.abs(a) > .25 && Math.abs(a) < 1.5) { d = e; to = clamp(-a / 1.05, -.9, .9); } } this.glance = to; } inp.glance[0] = this.glance;
  }

  // between docks and boats: the free way that comes closest to where it wants to go
  lane(want) { const r = this.r; let best = r.a, least = 1e9; for (let k = 0; k < 24; k++) { const h = r.a + k * Math.PI / 12, cost = Math.abs(wrap(h - want)) + 5 * (1 - r.sky.run(r.x, r.y, h, 72, 6, 2.5) / 72) + .15 * Math.abs(wrap(h - r.a)); if (cost < least) { least = cost; best = h; } } return best; }
  // in the seaplane: off the water, then one wide calm loop over the city, high above every roof
  fly(inp) {
    if (this.r.fl?.heli) return this.glide(inp);
    const r = this.r, f = r.fl, e = this.man.extent, cx = (e[0] + e[2]) / 2, cy = (e[1] + e[3]) / 2, R = Math.min(e[2] - e[0], e[3] - e[1]) * .32; inp.go = 0; inp.turn = 0; if (!f) return null;
    if (!f.up) { if (!this.run || Math.hypot(this.run.x - r.x, this.run.y - r.y) > 1500) this.run = r.sky.open(r.x, r.y); const w = this.run; if (!w) return null; const here = Math.hypot(w.x - r.x, w.y - r.y) < 60 && r.sky.run(r.x, r.y, w.a, 420) > 400 || r.v > 9, da = wrap((here ? w.a : this.lane(Math.atan2(w.y - r.y, w.x - r.x))) - r.a); inp.turn = clamp(-da * 1.6, -1, 1); inp.go = here && Math.abs(da) < .25 ? 1 : r.v < 3.5 ? .3 : 0; if (r.v > r.spec.off * .97) inp.pitch = 1; return null; }
    const dx = r.x - cx, dy = r.y - cy, d = Math.hypot(dx, dy), out = clamp((d - R) / 500, -1, 1), want = Math.atan2(dy, dx) + Math.PI / 2 + out * 1.2, da = wrap(want - r.a), high = Math.min(r.spec.ceiling - 300, 330); inp.turn = clamp(-da * 1.1, -.7, .7); inp.pitch = clamp((high - r.z) * .012, -.35, .6); if (Math.abs(inp.pitch) < .06) inp.pitch = 0; inp.go = inp.pitch > 0 || f.gas < .49 ? 1 : 0; return null;                 // a climb needs the throttle
  }
  // the helicopter: straight up, clear of everything, and then slowly round the city at a height to look from
  glide(inp) {
    const r = this.r, f = r.fl, e = this.man.extent, cx = (e[0] + e[2]) / 2, cy = (e[1] + e[3]) / 2, R = Math.min(e[2] - e[0], e[3] - e[1]) * .28, dx = r.x - cx, dy = r.y - cy, da = wrap(Math.atan2(dy, dx) + Math.PI / 2 + clamp((Math.hypot(dx, dy) - R) / 500, -1, 1) * 1.2 - r.a), high = 190;
    inp.lever = undefined; inp.side = 0; inp.go = f.up && r.z > high - 8 ? r.z > high + 25 ? -.5 : 0 : 1; const free = f.up && r.z > high - 30; inp.turn = free ? clamp(-da * 1.1, -.7, .7) : 0; inp.pitch = (free ? (r.v < 32 ? .55 : .2) : 0) * (inp.flip ? -1 : 1); return null;
  }
}

// the closest point of a line, between two distances along it: { s, d, a }
export function close(l, x, y, from = 0, to = l.L) {
  let best = { d: 1e9, s: 0, a: 0 }; const p = l.p; for (let i = 0; i < l.n - 1; i++) { if (l.c[i + 1] < from || l.c[i] > to) continue; const ax = p[i * 2], ay = p[i * 2 + 1], dx = p[i * 2 + 2] - ax, dy = p[i * 2 + 3] - ay, m = dx * dx + dy * dy || 1e-9, t = clamp(((x - ax) * dx + (y - ay) * dy) / m, 0, 1), d = Math.hypot(ax + dx * t - x, ay + dy * t - y); if (d < best.d) best = { d, s: l.c[i] + Math.sqrt(m) * t, a: Math.atan2(dy, dx) }; } return best;
}
