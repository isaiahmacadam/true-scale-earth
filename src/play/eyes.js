// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the autopilot sees, and what a careful rider makes of it: vehicles ahead, waiting, parked, crossing or turning, traffic lights,
// people, geese and posts. It thinks a few seconds ahead: where the wheels will be, and who will be there at that moment. Then it says
// how fast to go and how far to the side. It slows down softly, waits behind whoever waits, passes only what stands and only with
// room, and after a while it gets a little bolder, so that nobody waits for ever. Loaded with the autopilot.
import { CAR_AXLES, CAR_SIZE } from '../world/cars.js'; import { maxSteer } from './vehicles.js';
const { cos, sin, hypot, min, max, abs, sqrt, atan2, tan } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
export const SOFT = 1.15;                              // m/s2: how a careful rider brakes for what they see in time
const FAR = 85, SEE = 34, STEP = .8, NEXT = .1;        // m: how far away a car is looked at, and how far ahead the way; m between two looks at the way; s between two thoughts
const HALF = { ride: .38, foot: .3 }, FRONT = { ride: .95, foot: .3 };     // m: half the handlebar, and how far the rider reaches ahead
const TIGHT = { car: .12, thing: .06, person: .22 }, ROOM = { car: .5, thing: .16, person: .5 };      // m left free on the side: never less, and as a careful rider likes it
const CREEP = 1.7, KEEP = 1.3;                         // m/s past something close; m left to what one waits behind
const LEAVE = 8, BOLD = 14;                            // s: a bus at its stop is passed after a while, and so is whoever stands there for no reason
// how fast somebody moves over to the side, m/s: hardly while standing
export const slew = (v, foot) => (foot ? .8 : min(1, .15 + abs(v) / 2.4));
const A = {}, B = {}, C = {};
// a place on the way of a car, i steps from now
const between = (path, i) => { i = clamp(i, 0, path.length - 1.001); const k = i | 0, p = path[k], n = path[k + 1], t = i - k; C.x = p.x + (n.x - p.x) * t; C.y = p.y + (n.y - p.y) * t; C.a = p.a + wrap(n.a - p.a) * t; return C; };

export class Eyes {
  // see: { cars, traffic, people, geese, clock }, read anew at every look
  constructor(rider, net, see) { this.r = rider; this.net = net; this.see = see; this.reset(); }
  reset() { this.wait = 0; this.next = 0; this.side = 0; this.stop = 1e9; this.lead = 0; this.near = this.care = 1e9; this.why = ''; this.at = [1e9, 0]; this.fixed = []; }

  // The way ahead as the rider will really take it, for a wanted distance to the side. top: the speed they would like
  trace(line, s, off, to, top) {
    const { r } = this, foot = r.walk, wb = foot ? 1 : r.spec.wheelbase, out = []; let { x, y, a } = r, v = max(foot ? .6 : 1.2, abs(r.v)), t = 0, q = 0, o = off, st = 0;
    while (q < SEE && t < 9 && s < line.L - .1) {
      const h = STEP / v, reach = foot ? 2.4 : 2.6 + v * .62; o += clamp(to - o, -h, h) * slew(v, foot); line.at(min(line.L, s + reach), o, A); const da = wrap(atan2(A.y - y, A.x - x) - a);
      if (foot) a += clamp(da, -.9 * h, .9 * h); else { const want = clamp(da * 2.3, -1, 1) * min(.95, maxSteer(r.spec, v, r.wet) * (1 - .35 * min(1, v / 14))); st += (want - st) * min(1, h * 5); a += v / wb * tan(st) * h; }
      x += cos(a) * STEP; y += sin(a) * STEP; line.at(s, o, B); s += clamp(STEP * cos(a - B.a) + .2 * ((x - B.x) * cos(B.a) + (y - B.y) * sin(B.a)), .1, 1.4); q += STEP; t += h; v = min(top, sqrt(v * v + 2 * 1.2 * STEP)); out.push({ x, y, a, q, t, s, o });
    }
    return out;
  }

  // what stands around: parked cars and street furniture, once every few metres
  stand() { const { r } = this; if (this.version === r.city?.version && hypot(r.x - this.at[0], r.y - this.at[1]) < 5) return this.fixed; this.version = r.city?.version; this.at = [r.x, r.y]; return this.fixed = r.things ? r.things(SEE + 6) : []; }

  // where a car will be in t seconds, on the lane or the turn that it is on. Until it may enter a junction it stops at the line
  later(v, t, out) {
    const T = this.see.traffic, go = min(v.v * t + .5 * clamp(v.acc, -2, 1.2) * (v.acc < 0 ? min(t, v.v / max(.1, -v.acc)) ** 2 : t * t), 60); let d = max(0, v.t || v.go ? go : min(go, v.e.stop - v.s - v.nose)), p = d > .05 && T ? T.path(v, d, out) : null;
    while (!p && d > 1) { d *= .7; p = T?.path(v, d, out); } if (!p) { out.x = v.x; out.y = v.y; out.a = v.a; return out; } const m = CAR_AXLES[v.kind][0]; out.x -= cos(out.a) * m; out.y -= sin(out.a) * m; return out;
  }

  // everybody who could get in the way, as they are now
  gather() {
    this.by = false; const { r, see } = this, c = cos(r.a), s = sin(r.a), out = [], level = (z, d) => abs(z - r.z) < 2.2 + d * .12;
    for (const b of this.stand()) { const dx = b.x - r.x, dy = b.y - r.y, d = hypot(dx, dy); if (d < SEE + 6 && dx * c + dy * s > -4 && level(b.z, d)) out.push({ x: b.x, y: b.y, a: b.a, l: b.round ? 0 : b.l, w: b.round ? 0 : b.w, sort: b.car ? 'car' : 'thing', v: 0, r: b.round ? b.w : 0 }); }
    for (const v of see.cars || []) {
      const dx = v.x - r.x, dy = v.y - r.y, d = hypot(dx, dy); if (d > FAR || !level(v.z, d)) continue; const ahead = dx * c + dy * s, beside = abs(dx * s - dy * c), turn = abs(wrap(v.a - r.a));
      if (ahead < 0 && turn < .9 && beside < 1.7) continue;      // behind us: they look out themselves
      const o = { x: v.x, y: v.y, a: v.a, l: v.l / 2, w: CAR_SIZE[v.kind][2] / 2, sort: 'car', v: v.v, turn, car: v, r: 0 }; o.moves = v.v > .3 || ((v.t || v.go) && v.wait < 3 && !this.mine(v)); if (o.moves) { o.path = []; for (let i = 0; i < 13; i++) { const e = this.later(v, i * .75, {}); o.path.push(e); } } out.push(o);
    }
    for (const list of [see.people, see.geese]) for (const p of list || []) { const x = p.x + (p.ox || 0), y = p.y + (p.oy || 0), dx = x - r.x, dy = y - r.y, d = hypot(dx, dy); if (d < .95 && !p.still && dx * c + dy * s > -.6) this.by = true; if (d > SEE || dx * c + dy * s < -.4 || !level(p.z, d)) continue; const v = p.still || p.halt ? 0 : p.v || 0; out.push({ x, y, a: p.a, l: 0, w: 0, r: list === see.geese ? .22 : .28, sort: 'person', v, steps: p.halt && p.w?.kind === 1, turn: abs(wrap(p.a - r.a)), vx: cos(p.a) * v, vy: sin(p.a) * v }); }
    return out;
  }
  // the cars around as boxes, like the things
  cars(R) { const { r } = this; return (this.see.cars || []).filter((v) => hypot(v.x - r.x, v.y - r.y) < R).map((v) => ({ x: v.x, y: v.y, z: v.z, a: v.a, l: v.l / 2, w: CAR_SIZE[v.kind][2] / 2 })); }
  mine(v) { return v.block > .3; }                     // it stands there because of us

  // How far can the rider go on this way? -> { q, v }: where they would have to stop or follow at speed v, near: where it gets close
  test(way, all, gate, boldness) {
    let q = 1e9, v = 0, who = null, near = 1e9, care = 1e9; const wide = boldness ? .45 : .7, foot = this.r.walk;
    for (const o of all) {
      const c = cos(o.a), s = sin(o.a), X0 = this.r.x - o.x, Y0 = this.r.y - o.y, now = o.moves ? 9 : hypot(max(0, abs(c * X0 + s * Y0) - o.l), max(0, abs(c * Y0 - s * X0) - o.w)) - .03,      // already closer than that? Then only what brings us closer still counts
        half = foot ? HALF.foot : HALF.ride, tight = min(now, half + (foot && boldness && !o.moves && o.sort !== 'person' ? .04 : TIGHT[o.sort]) + o.r), room = half + (o.sort === 'person' && !foot && o.turn > .8 && o.v > .1 ? .85 : ROOM[o.sort]) + o.r, size = hypot(o.l, o.w), along = o.moves && o.turn < .9;
      for (let i = 0; i < way.length; i++) {
        const p = way[i]; if (p.q > q) break; let d = 1e9, lead = 0;
        if (o.sort === 'person') { if (o.v > .1 && o.turn < .8) { d = hypot(p.x - o.x, p.y - o.y); lead = o.v * cos(o.turn); if (d > tight) { const e = hypot(p.x - o.x - o.vx * p.t, p.y - o.y - o.vy * p.t); if (e < room) near = min(near, p.q); d = min(d, e + .1); } } else for (const h of [-.5, 0, .5]) d = min(d, hypot(p.x - o.x - (o.vx || 0) * max(0, p.t + h), p.y - o.y - (o.vy || 0) * max(0, p.t + h))); if (o.turn > 2.2 && p.q < 2.6) d = min(d, hypot(p.x - o.x, p.y - o.y)); }
        else {
          if (!o.moves || along) { const X = p.x - o.x, Y = p.y - o.y; if (abs(X) < size + 1.2 && abs(Y) < size + 1.2) d = hypot(max(0, abs(c * X + s * Y) - o.l), max(0, abs(c * Y - s * X) - o.w)); lead = along ? o.v * cos(o.turn) : 0; }
          if (o.moves && !along) for (const h of [-wide, 0, wide]) { const e = between(o.path, (p.t + h) / .75), X = p.x - e.x, Y = p.y - e.y; if (p.t > 1.6 && !o.car.t && abs(wrap(e.a - o.a)) > .5) continue;      // it still has to slow down for its turn, and lets us go first
            if (p.t + h < -.2 || abs(X) > size + 1 || abs(Y) > size + 1) continue; const u = cos(e.a), w = sin(e.a), g = hypot(max(0, abs(u * X + w * Y) - o.l), max(0, abs(u * Y - w * X) - o.w)); if (g < tight + .25) { d = 0; break; } d = min(d, g); }
          else if (along && o.car.t) for (const h of [0]) { const e = between(o.path, (p.t + h) / .75), X = p.x - e.x, Y = p.y - e.y, u = cos(e.a), w = sin(e.a); if (abs(X) < size && abs(Y) < size) d = min(d, hypot(max(0, abs(u * X + w * Y) - o.l), max(0, abs(u * Y - w * X) - o.w))); }
        }
        if (d < room) near = min(near, p.q); if (o.sort === 'person' && o.turn > .5 && o.turn < 2.6 && p.q < care) { const X = p.x - o.x, Y = p.y - o.y; if (hypot(X, Y) < 2.6 && (o.v > .1 || o.steps) && X * c + Y * s > .3) care = p.q; } if (d >= tight) continue;
        // what crosses beyond a junction's line is waited for at the line, and so is a queue that leaves no room behind the junction
        let at = p.q; if (gate && gate.d > gate.least && at > gate.d && at < gate.end + 5 && o.car && (!along || o.v < 1)) { at = gate.d + KEEP + .2; lead = 0; }
        if (at < q) { q = at; v = lead; who = o; } break;
      }
    }
    return { q, v, who, near, care };
  }

  // may the rider go on beyond this line? gate: { d, end, sig, phase, small, w }, d: metres to it
  shut(gate, v) {
    const { net, see, r } = this, t = see.clock ?? 0; if (gate.d < (r.walk ? -.6 : -.8)) return '';
    if (gate.w) {      // on foot, a road to cross
      const w = gate.w; if (w.ctrl >= 0) return net.mayWalk(w, t) ? '' : 'light'; const sure = this.wait > BOLD ? 1.6 : this.wait > LEAVE ? 2.6 : 4;
      for (const c of see.cars || []) { const dx = gate.x - c.x, dy = gate.y - c.y, along = dx * cos(c.a) + dy * sin(c.a), off = abs(-dx * sin(c.a) + dy * cos(c.a)); if (c.v > .8 && along > -2 && along < c.v * sure + 3 && off < 9 && abs(c.z - r.z) < 4) return 'car'; } return '';
    }
    if (gate.sig < 0) return ''; const [c, left] = net.light(gate.sig, gate.phase, t); return c === 2 || (c === 1 && gate.d > v * v / (2 * 1.9)) || (c === 0 && v < 1 && left < 1.5) ? 'light' : '';
  }

  // who stands there for a good reason is not passed: a queue, a light, a turn, somebody crossing
  reason(o) { const v = o.car; if (!v) return false; if (o.moves) return true; if (v.halt) return v.wait < 2 && this.wait < LEAVE; return this.wait < (/^(car|next|line)/.test(v.why || '') ? 45 : BOLD); }

  // -> { v, side, why, need }: how fast at most, how far to the right of the way, what for, and how hard the brakes have to work for it, m/s2
  look(dt, line, s, off, { top, gate, left, right, walls }) {
    const { r } = this, v = abs(r.v), foot = r.walk, moved = v * dt; this.stop -= moved; this.near -= moved; this.care -= moved; this.next -= dt; const front = foot ? FRONT.foot : FRONT.ride;
    if (this.next <= 0) {
      this.next = NEXT; if (gate) gate.least = v < 1 ? -.4 : front + v * v / (2 * 1.8); const all = this.gather(), bold = this.wait > 25 ? 2 : this.wait > LEAVE ? 1 : 0, score = (o, e) => min(e.q, 22) * (e.v > .5 ? 1.02 : 1) + min(e.near, 22) * .12 - abs(o) * .9 - (o < 0 && !foot ? abs(o) * .25 : 0) - abs(o - this.side) * .5;
      let side = 0, best = this.test(this.trace(line, s, off, 0, top), all, gate, bold); const held = best.who && this.reason(best.who), clear = SEE - 2;
      if ((best.q < clear || best.near < 14) && !(held && abs(off) < .5)) { let b = score(0, best); for (const k of foot ? [.5, .9, 1.3, 1.7] : [.4, .8, 1.2, 1.7, 2.2, 2.8, 3.4]) for (const o of [k, -k]) { if (o > right || -o > left) continue; const way = this.trace(line, s, off, o, top); if (walls && this.walled(way)) continue; const e = this.test(way, all, gate, bold), g = score(o, e); if (g > b + .3) { b = g; best = e; side = o; } } }
      this.side = side; this.stop = best.q; this.lead = best.v; this.near = best.near; this.care = best.care; this.who = best.who;
    }
    let most = top, why = '', need = 0; const slow = (d, u, w, left = d, top_ = 9) => { const k = d < .15 && u < .4 ? 0 : sqrt(max(0, u * u + 2 * SOFT * max(0, d))); if (k < most) { most = k; why = w; } need = max(need, min(top_, (v * v - u * u) / (2 * max(.3, left)))); };
    if (this.stop < 1e8) { const d = this.stop - front - (this.who?.sort === 'car' ? KEEP : .55) - min(this.lead, v) * .7; slow(d, this.lead * clamp(1 + min(0, d) * (this.lead > v + 1 ? .1 : .3), 0, 1), this.who?.sort === 'person' ? 'people' : 'behind', this.stop - front - .6); }
    if (this.near < 1e8 && !foot) slow(max(0, this.near - 2), CREEP + (this.who ? 0 : .6), 'close', this.near + 1, 2);
    if (this.care < 1e8 && !foot) slow(max(0, this.care - 3), 2.8, 'people', this.care, 2);      // somebody walks towards our way: slowly, they may step out
    if (gate) { const no = this.shut(gate, v), d = gate.d - front - .55; if (no) slow(d, 0, no, d + .15, 3);  else if (gate.small && gate.d > -1) slow(max(0, d), 2.4, 'junction', d + 3, 2); }
    if (this.by && v < .4 && this.wait < 3) { most = 0; why ||= 'people'; }      // somebody squeezes past right now: let them, then set off
    this.why = why; this.wait = most < .35 && v < .5 ? this.wait + dt : max(0, this.wait - dt * 2); this.last = most; return { v: most, side: this.side, why, need };
  }
  // on foot: is there a wall on this way?
  walled(way) { const { r } = this; for (let i = 0; i < min(way.length, 10); i++) { const p = way[i]; for (const w of r.city.wallsNear(p.x, p.y)) { if (w.top < r.z + .35 || w.bot > r.z + 1.6) continue; const dx = w.bx - w.ax, dy = w.by - w.ay, t = clamp(((p.x - w.ax) * dx + (p.y - w.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(p.x - w.ax - dx * t, p.y - w.ay - dy * t) < .42) return true; } } return false; }
}
