// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Traffic. Cars follow lanes and keep a safe gap (the Intelligent Driver Model), obey signals,
// give way at junctions, and always slow down or stop for people and bikes.
import { CAR_LENGTH, CAR_AXLES, CAR_SIZE, BUS, drivenKind } from '../world/cars.js';
import { drivingShare } from './day.js';
import { VEHICLES } from '../play/vehicles.js';
import { CYCLE } from './network.js';
export { Network } from './network.js';      // both come together, see start() in world/drive.js

const ACC = 1.7, BRAKE = 2.4, GAP = 2.2, HEADWAY = 1.25, HARD = 7.5, PATIENCE = 25, OTHER = 40, JAM = 80;      // s: when others let you in, when you try another way, and when a car in a jam gives up, if nobody sees it
const WHEELBASE = CAR_AXLES.map(([f, r]) => f - r), NOSE = CAR_AXLES.map(([f], i) => CAR_LENGTH[i] / 2 - f), HALF = CAR_SIZE.map((s) => s[2] / 2);   // front axle to rear axle, front axle to bumper, half the width
const A = {}, B = {}, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Everyone takes up a circle on the street, and something as big as a plane takes up several.
const round = (m, hull) => (hull || [[0, 0, .75]]).map(([p, o, r]) => { const c = Math.cos(m.a), s = Math.sin(m.a); return { x: m.x + c * p + s * o, y: m.y + s * p - c * o, vx: c * m.v, vy: s * m.v, r, me: true }; });

export class Traffic {
  constructor(net, terrain) { this.net = net; this.terrain = terrain; this.cars = []; this.level = 'none'; this.max = 110; this.reach = 320; this.time = 0; this.people = []; this.queue = new Map(); this.held = new Map(); this.at = [1e9, 0]; this.was = [1e9, 0]; this.near = []; this.seed = 1; this.fresh = true; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  set(level) { this.level = level; this.fresh = true; this.cars = []; }
  back(level, me) { this.set(level); this.fresh = false; this.was = [me.x, me.y]; }      // after a race without cars: they come from where you don't see it
  moved() { this.cars = []; this.fresh = true; }          // the player jumped somewhere else

  // clock: the seconds that the traffic lights go by, when somebody else counts them
  update(dt, me, clock) {
    this.time = clock ?? this.time + dt; if (this.level === 'none') { me.obstacles = []; return; } if (Math.hypot(me.x - this.was[0], me.y - this.was[1]) > 15) this.moved(); this.was = [me.x, me.y];      // after a jump on the map no car stands where you arrive
    if (Math.hypot(me.x - this.at[0], me.y - this.at[1]) > 40) { this.at = [me.x, me.y]; this.near = this.net.around(this.net.grid, me.x, me.y, this.reach + 30).filter((e) => e.L > 26 && !e.inner && !e.dead); this.sum = this.near.reduce((s, e) => s + this.weight(e), 0); }
    this.populate(me); this.sort(); this.block = me.ghost || (me.fl && !me.walk && me.z > this.terrain.ground(me.x, me.y) + 8) ? [...this.people] : [...round(me, me.walk ? null : me.spec?.hull), ...this.people]; if (me.walk) for (const k in me.stalls) if (me.stalls[k].left?.ground) this.block.push(...round({ ...me.stalls[k].left, v: 0 }, VEHICLES[k].hull));
    this.junctions(); for (const v of this.cars) this.plan(v, dt); for (const v of this.cars) this.move(v, dt); 
    me.obstacles = this.cars.filter((v) => Math.abs(v.x - me.x) < 14 && Math.abs(v.y - me.y) < 14).map((v) => ({ x: v.x, y: v.y, z: v.z, a: v.a, l: v.l / 2, w: HALF[v.kind] }));
  }

  weight(e) { return (e.L - 14) * e.lanes * (e.kmh > 45 ? 2.2 : e.kmh > 35 ? 1 : .45); }
  // from how far away a car may come or go without anybody noticing: ahead of you much farther than behind you, and from the air (sees) as far on every side
  unseen(me, x, y, d) { return me.sees || ((x - me.x) * Math.cos(me.a) + (y - me.y) * Math.sin(me.a)) / (d || 1) > .25 ? this.reach * .85 : 90; }
  populate(me) {
    const R = this.reach; for (const v of this.cars) { const d = Math.hypot(v.x - me.x, v.y - me.y); if (d > R + 70 || (v.lost && d > 60) || (v.wait > JAM && d > this.unseen(me, v.x, v.y, d))) v.gone = true; } this.cars = this.cars.filter((v) => !v.gone);
    const want = Math.round(Math.min(this.max, (this.sum || 0) / 62) * (this.share ?? drivingShare(this.level, 17))); let tries = this.fresh ? want * 8 : 4; const by = this.queue; if (!this.near.length) return; this.sort();
    while (this.cars.length < want && tries-- > 0) {
      let r = this.rnd() * this.sum, e = this.near[0]; for (const f of this.near) { r -= this.weight(f); if (r <= 0) { e = f; break; } } const bus = e.w > 5 && this.rnd() < (e.wired ? .14 : e.kmh > 45 ? .05 : 0), lane = bus ? e.lanes - 1 : Math.floor(this.rnd() * e.lanes), s = 8 + this.rnd() * Math.max(1, e.stop - 14); e.line.at(s, this.net.lane(e, lane), A); const dx = A.x - me.x, dy = A.y - me.y, d = Math.hypot(dx, dy); if (d > R) continue;
      if (d < (this.fresh ? 40 : this.unseen(me, A.x, A.y, d))) continue; if ((by.get(e.id * 8 + lane) || []).some((o) => Math.abs(o.s - s) < 13)) continue;
      const kind = bus ? BUS : drivenKind(this.rnd()), v = { id: this.made = (this.made || 0) + 1, kind, l: CAR_LENGTH[kind], wb: WHEELBASE[kind], nose: NOSE[kind], e, lane, lat: this.net.lane(e, lane), s, t: null, ts: 0, v: e.kmh / 3.6 * .7, acc: 0, x: 0, y: 0, z: 0, a: A.a, fx: A.x, fy: A.y, rx: A.x - Math.cos(A.a) * WHEELBASE[kind], ry: A.y - Math.sin(A.a) * WHEELBASE[kind], tilt: 0, brake: 0, wait: 0, keen: .88 + this.rnd() * .2, go: false, side: 0, trolley: bus && !!e.wired, wire: bus && !!e.wired };
      const h = this.terrain.ground(A.x, A.y); v.z = this.terrain.surface(A.x, A.y, e.deck ? 999 : h + .5); v.v = Math.min(v.v, this.within(e.stop - s - v.nose)); this.choose(v); this.pose(v, 1); this.cars.push(v); this.sort();
    }
    this.fresh = false;
  }

  choose(v, not) {                                     // pick the next street, respecting turn lanes, but not the one that turned out to be blocked
    const { e, lane } = v, all = not ? e.on.filter((t) => t.e !== not) : e.on; v.t = null; v.go = v.full = false; v.stopped = false; v.wait = 0; v.turn = OTHER; if (!all.length) { v.nt = null; return; }
    const last = e.lanes - 1; let o = all.filter((t) => t.turn < -.6 ? lane === last : t.turn > .6 ? lane === 0 : true); if (!o.length) o = all; if (v.wire) { const on = o.filter((t) => t.e.wired); if (on.length) o = on; } const w = o.map((t) => (Math.abs(t.turn) < .6 ? 5 : v.kind === BUS ? .15 : t.turn < 0 ? 1.4 : 1) * (t.e.kmh > 45 ? 1.6 : 1)); let r = this.rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < o.length - 1 && (r -= w[i]) > 0) i++;
    const f = o[i].e, m = o[i].turn < -.6 ? f.lanes - 1 : o[i].turn > .6 && !(v.wire && f.wired) ? 0 : v.kind === BUS ? f.lanes - 1 : Math.min(lane, f.lanes - 1); v.nt = this.net.turn(e, lane, f, m);
  }

  // cars by lane, front to back. A turning car also counts in the lane it is entering, at a negative distance.
  sort() {
    const q = this.queue; q.clear(); const put = (e, k, v, s) => { const id = e.id * 8 + k, l = q.get(id); if (l) l.push({ v, s }); else q.set(id, [{ v, s }]); };
    for (const v of this.cars) { if (v.t) { put(v.t.to, v.t.into, v, v.t.to.t0 - (v.t.L - v.ts)); if (v.ts < v.l) put(v.t.from, v.t.lane, v, v.t.from.L - v.t.from.t1 + v.ts); } else { put(v.e, v.lane, v, v.s); if (v.was !== undefined && v.was !== v.lane) put(v.e, v.was, v, v.s); if (v.s - v.e.t0 < v.l && v.from) put(v.from.e, v.from.lane, v, v.from.e.L - v.from.e.t1 + v.from.L + v.s - v.e.t0); } }
    for (const l of q.values()) l.sort((a, b) => a.s - b.s);
  }
  ahead(e, k, s, me) { const l = this.queue.get(e.id * 8 + k); if (l) for (const o of l) if (o.s > s + .01 && o.v !== me) return o; return null; }

  // the speed from which a car still stops comfortably within d metres
  within(d) { return Math.sqrt(2 * BRAKE * Math.max(0, d)); }

  // who may enter each junction
  junctions() {
    // one after the other: who stands behind somebody still waiting is not let in, or both would wait for ever
    const behind = (v) => { const o = this.ahead(v.e, v.lane, v.s, v)?.v; return o && !o.t && !o.go && o.e === v.e; }; for (const v of this.cars) if (v.go && !v.t && behind(v)) v.go = false;
    // a light that changed before the car reached the line takes the permission back
    for (const v of this.cars) if (v.go && !v.t && v.e.sig >= 0 && v.nt.angle > -.6) { const d = v.e.stop - v.s - v.nose; if (d > -.5 && d > v.v * v.v / 9 && this.net.light(v.e.sig, v.e.phase, this.time)[0]) v.go = false; }
    // who is using each junction now: cars let in, cars turning, and cars whose tail is still inside
    const held = this.held; held.clear(); const hold = (n, v, t) => (held.get(n) || held.set(n, []).get(n)).push([v, t]);
    for (const v of this.cars) { if (v.t) hold(v.t.from.z, v, v.t); else { if (v.go) hold(v.e.z, v, v.nt); if (v.last && v.s < v.e.t0 + v.l - v.nose) hold(v.last.from.z, v, v.last); } }
    const ask = new Map(); for (const v of this.cars) { if (v.t || v.go || !v.nt) continue; const e = v.e, d = e.stop - v.s - v.nose; if (d > v.v * v.v / 3.4 + 16 || behind(v)) continue; const n = e.z; (ask.get(n) || ask.set(n, []).get(n)).push([v, d, this.rank(v)]); }
    for (const [n, list] of ask) { list.sort((a, b) => b[2] - a[2] || b[0].wait - a[0].wait); for (const q of list) { const v = q[0]; if (this.may(q, list, n)) { v.go = true; hold(n, v, v.nt); } else if (v.full && v.wait > v.turn && v.e.on.length > 1) { const { wait, stopped } = v; this.choose(v, v.nt.to); Object.assign(v, { wait, stopped, turn: wait + 10 }); } } }
  }
  rank(v) { const e = v.e, left = v.nt.angle > .6 ? 1 : 0; return e.alone ? 9 : e.sig >= 0 ? 4 - left : (e.kmh > 45 ? 4 : e.kmh > 35 ? 3 : 2) - left * .5; }
  may([v, d, r], list, n) {
    const e = v.e, t = v.nt, stuck = v.wait > 18; v.full = false;
    // a light counts everywhere, also where only one street leads on, such as at a crossing for people
    if (e.sig >= 0) { const [c, left] = this.net.light(e.sig, e.phase, this.time); const right = t.angle < -.6; if (c === 2 && !(right && v.stopped && v.wait > 1.5)) return false; if (c === 1 && d > v.v * v.v / (2 * 3.2) && !(r < 4 && d < 3)) return false; if (left < 0) return false; }
    else if (e.sig < 0 && !v.stopped && e.arms.some((f) => f.kmh > e.kmh)) return false;       // the smaller street stops first
    if (e.alone && e.sig < 0) return true;
    // never enter without room to leave again
    const f = this.queue.get(t.to.id * 8 + t.into)?.[0], slow = f && f.v !== v && f.v.v < 3; let need = v.l + 1, all = need; for (const [o, u] of this.held.get(n) || []) if (o.go && !o.t && u.to === t.to && u.into === t.into) { need += o.l + GAP; all += o.l + GAP; }
    for (const { v: o } of this.queue.get(t.to.id * 8 + t.into) || []) if (o !== v && (o.t ? o.t.to === t.to : o.e === t.to && !o.go)) all += o.l + GAP;       // a street between two junctions may be so short that it holds one car
    v.full = (slow && f.s - f.v.l + f.v.nose < t.to.t0 + need) || (all > v.l + 1 && all > t.to.stop - t.to.t0); if (v.full) return false;
    // whoever has waited long is let in by those who still come
    for (const [o] of list) if (o.stopped && o.wait > (e.sig < 0 ? PATIENCE : CYCLE) && o.wait > v.wait && !(e.sig >= 0 && this.net.light(o.e.sig, o.e.phase, this.time)[0]) && (!o.full || (o.nt.to === t.to && o.nt.into === t.into)) && this.net.conflict(t, o.nt)) return false;
    for (const [o, u] of this.held.get(n) || []) if (this.net.conflict(t, u) > Math.max(0, (o.t ? o.ts : o.go ? 0 : u.L + o.s - o.e.t0) + o.nose - o.l) && !(stuck && !o.t && o.v < .3)) return false;
    if (!stuck) for (const [o, od, or] of list) if (o !== v && !o.go && or > r && o.nt && this.net.conflict(t, o.nt) && !(o.wait > 6) && (o.v > 1 || e.sig >= 0) && od / Math.max(o.v, 3) < 4.5 - Math.min(2.2, v.wait * .15)) { if (e.sig >= 0) { const [c] = this.net.light(o.e.sig, o.e.phase, this.time); if (c) continue; } return false; }
    // people, and you: for a bike that comes at speed one looks farther ahead, nobody turns right before its wheel
    for (const b of this.block) for (const T of b.me && Math.hypot(b.vx, b.vy) > 2 ? [.9, 1.7, 2.5] : [.9]) { const x = b.x + b.vx * T, y = b.y + b.vy * T; for (let i = 0, p = t.line.p; i < p.length; i += 4) if ((p[i] - x) ** 2 + (p[i + 1] - y) ** 2 < 6 || (p[i] - b.x) ** 2 + (p[i + 1] - b.y) ** 2 < 5) return false; } return true;
  }

  follow(v, gap, dv, s0 = GAP) { const s = s0 + Math.max(0, v.v * HEADWAY + v.v * dv / (2 * Math.sqrt(ACC * BRAKE))); return (s / Math.max(gap, .3)) ** 2; }
  plan(v, dt) {
    const e = v.e; let top = e.kmh / 3.6 * v.keen, press = 0; const face = (gap, speed, s0) => { const p = this.follow(v, gap, v.v - speed, s0); if (p > press) { press = p; v.why = who; } }; let who = '';
    // slow down for the coming turn
    if (v.t) top = Math.min(top, v.t.v); else if (v.nt && v.nt.v < 90) { const d = Math.max(0, e.L - e.t1 - v.s); top = Math.min(top, Math.sqrt(v.nt.v ** 2 + 2 * 1.7 * d)); }
    // The next junction can follow within a few metres. Look past this one, so that there is always room to stop at the line after it.
    const on = v.t || (v.go && v.nt); if (on) { const n = on.to, d = n.stop - n.t0 + (v.t ? on.L - v.ts : e.L - e.t1 - v.s + on.L) - v.nose; if (n.next.length && (n.sig < 0 || this.net.light(n.sig, n.phase, this.time)[0] === 2 || d > v.v * v.v / 6.4)) top = Math.min(top, Math.max(1.5, this.within(d))); }
    // bends
    if (!v.t && v.s < e.L - 14) { e.line.at(v.s + 3, 0, A); e.line.at(Math.min(e.L, v.s + 3 + Math.max(10, v.v)), 0, B); const g = Math.abs(wrap(B.a - A.a)); if (g > .12) top = Math.min(top, Math.sqrt(2.4 * Math.max(10, v.v) / g)); }
    // the car in front, on this street or the next
    const mine = v.t ? this.ahead(v.t.to, v.t.into, v.t.to.t0 - (v.t.L - v.ts), v) : this.ahead(e, v.lane, v.s, v); who = mine ? 'car' + mine.v.id : ''; if (mine) face(mine.s - (v.t ? v.t.to.t0 - (v.t.L - v.ts) : v.s) - mine.v.l + mine.v.nose - v.nose, mine.v.v);
    else if (!v.t && v.nt && v.go) { const o = this.ahead(v.nt.to, v.nt.into, -99, v), gap = e.L - e.t1 - v.s + v.nt.L - v.nt.to.t0; who = 'next' + o?.v.id; if (o && gap < 60) face(gap + o.s - o.v.l + o.v.nose - v.nose, o.v.v); }
    // the stop line
    if (!v.t && !v.go && v.nt) { const d = e.stop - v.s - v.nose; if (d < v.v * v.v / 3.4 + 14 && d > -4) { who = 'line'; face(Math.max(d + .6, .3), 0, .6); if (v.v < .4 && d < 4) v.stopped = true; } }
    // the end of the road
    if (!v.t && !v.nt) { const d = e.L - 3 - v.s; if (d < v.v * v.v / 3.4 + 14) { who = 'end'; face(Math.max(d + .6, .3), 0, .6); } }
    // a bus waits a while at every stop on its street
    if (v.kind === BUS && !v.t && e.stops) { const at = e.stops.find((s) => s > v.s + v.nose - 1.5 && v.served !== e.id + s / 1e4), d = at - v.s - v.nose; if (d < v.v * v.v / 3.4 + 14) { who = 'stop'; face(Math.max(d + .6, .3), 0, .6); v.halt = true; if (v.v < .4 && d < 2.5 && (v.dwell = (v.dwell || 0) + dt) > 5 + v.keen * 5) { v.served = e.id + at / 1e4; v.dwell = 0; v.halt = false; v.left = 3; } } } v.left = Math.max(0, (v.left || 0) - dt);
    v.wait = v.v < .6 ? v.wait + dt : v.go ? 0 : v.wait; let stuckOn = false;
    // people and bikes on or about to cross the path
    for (const b of this.block) {
      const dx = b.x - v.fx, dy = b.y - v.fy; if (dx * dx + dy * dy > 1600) continue; const look = Math.min(36, v.v * v.v / 4 + 9); let best = 1e9; const w = HALF[v.kind] + .04 + b.r + .25;
      for (let q = v.nose - .4; q < look; q += 1.5) { if (!this.path(v, q, A)) break; const tt = Math.min(1.8, q / Math.max(v.v, 2)), ex = b.x + b.vx * tt - A.x, ey = b.y + b.vy * tt - A.y, fx = b.x - A.x, fy = b.y - A.y, along = Math.abs(fx * Math.cos(A.a) + fy * Math.sin(A.a)); if ((Math.abs(-fx * Math.sin(A.a) + fy * Math.cos(A.a)) < w && along < 1.2) || (ex * ex + ey * ey < w * w && tt > .2)) { best = q; break; } }
      if (best < 1e9) { const sp = Math.max(0, b.vx * Math.cos(A.a) + b.vy * Math.sin(A.a)); face(best - v.nose - b.r - .4, sp, 1.6); if (sp < .6 && b.me) stuckOn = true; }
    }
    // steer around somebody who has stopped in the lane, when the way is free
    v.block = stuckOn && v.v < .5 ? (v.block || 0) + dt : Math.max(0, (v.block || 0) - dt * .4); if (!v.t && v.block > 3 && !v.side && v.s < e.stop - 16) { const opp = e.rev && this.queue.get(e.rev.id * 8), clear = v.lane > 0 ? !(this.queue.get(e.id * 8 + v.lane - 1) || []).some((o) => o.v !== v && Math.abs(o.s - v.s) < 14) : e.oneway ? false : !(opp || []).some((o) => { const g = e.L - o.s - v.s; return g > -8 && g < 45; }); if (clear) { v.side = -2.7; v.passing = 0; } }
    if (v.side) { v.passing += v.v * dt; if (v.passing > 15 || v.t) { v.side = 0; v.block = 0; } }
    // change lane behind something slow
    if (!v.t && v.kind !== BUS && e.lanes > 1 && mine && mine.v.v < v.v * .7 && mine.s - v.s < 30 && v.s < e.stop - 45 && v.s > e.t0 + 15 && !(v.cool > 0)) for (const k of [v.lane - 1, v.lane + 1]) { if (k < 0 || k >= e.lanes || (this.queue.get(e.id * 8 + k) || []).some((o) => o.s > v.s - 14 && o.s < v.s + 22)) continue; v.was = v.lane; v.lane = k; v.cool = 7; const s = v.stopped; this.choose(v); v.stopped = s; break; }
    v.cool = (v.cool || 0) - dt; if (v.cool < 5) v.was = undefined;
    const want = ACC * (1 - (v.v / Math.max(top, .5)) ** 4 - press); v.acc = Math.max(-HARD, Math.min(ACC, want));
  }
  // the point q metres ahead of the front axle along the route
  path(v, q, out) {
    let s, l, right = 0; if (v.t) { s = v.ts + q; if (s <= v.t.L) { v.t.line.at(s, 0, out); return out; } s = v.t.to.t0 + s - v.t.L; l = v.t.to; right = this.net.lane(l, v.t.into); } else { s = v.s + q; l = v.e; right = v.lat; const end = l.L - l.t1; if (s > end) { if (!v.nt || !v.go) return null; s -= end; if (s <= v.nt.L) { v.nt.line.at(s, 0, out); return out; } s = v.nt.to.t0 + s - v.nt.L; l = v.nt.to; right = this.net.lane(l, v.nt.into); } } if (s > l.L) return null; return l.line.at(s, right, out);
  }

  // the point q metres behind the front axle on the way it came
  behind(v, q, out) {
    if (v.t) { if (v.ts >= q) return v.t.line.at(v.ts - q, 0, out); const e = v.t.from; return e.line.at(Math.max(0, e.L - e.t1 - (q - v.ts)), this.net.lane(e, v.t.lane), out); }
    const s = v.s - q; if (s >= v.e.t0 || !v.last || v.last.to !== v.e) return v.e.line.at(Math.max(0, s), v.lat, out); const l = v.last, back = l.L - (v.e.t0 - s); return back >= 0 ? l.line.at(back, 0, out) : l.from.line.at(Math.max(0, l.from.L - l.from.t1 + back), this.net.lane(l.from, l.lane), out);
  }

  move(v, dt) {
    v.v = Math.max(0, v.v + v.acc * dt); const d = v.v * dt; v.rolled = (v.rolled || 0) + d; v.brake += ((v.acc < -.7 || v.v < .25 ? 1 : 0) - v.brake) * Math.min(1, dt * 14);
    if (v.t) { v.ts += d; if (v.ts >= v.t.L) { const t = v.t; v.e = t.to; v.lane = t.into; v.lat = this.net.lane(v.e, v.lane); v.s = v.e.t0 + v.ts - t.L; v.from = { e: t.from, lane: t.lane, L: t.L }; v.was = undefined; v.last = t; this.choose(v); if (v.wire && !v.e.wired) v.wire = false; v.halt = false; } }
    else { v.s += d; const end = v.nt ? v.e.L - v.e.t1 : v.e.L - 3; if (v.s >= end) { if (!v.nt) { v.v = 0; v.s = end; v.lost = true; } else if (v.go) { v.t = v.nt; v.ts = v.s - end; v.go = false; v.side = 0; } else { v.s = end; v.v = 0; } } const goal = this.net.lane(v.e, v.lane) + v.side; v.lat += Math.max(-1, Math.min(1, goal - v.lat)) * Math.min(1, v.v * .22 * dt * 2); }
    const t = v.t || (v.nt && v.e.stop - v.s < 45 ? v.nt : null), g = t ? t.angle : 0; v.signal = v.halt ? 2 : v.left ? 1 : g > .5 ? 1 : g < -.5 ? 2 : v.side ? 1 : v.was !== undefined && v.was !== v.lane ? (v.lane < v.was ? 1 : 2) : 0;      // 1 left, 2 right
    this.pose(v, dt);
  }
  pose(v, dt) {                                        // the front axle is on the path, the rear axle trails behind it
    if (v.t) v.t.line.at(v.ts, 0, A); else v.e.line.at(v.s, v.lat, A); v.fx = A.x; v.fy = A.y; let dx = v.fx - v.rx, dy = v.fy - v.ry, l = Math.hypot(dx, dy) || 1; if (Math.abs(l - v.wb) > 6) { dx = Math.cos(A.a); dy = Math.sin(A.a); l = 1; } dx /= l; dy /= l; v.rx = v.fx - dx * v.wb; v.ry = v.fy - dy * v.wb; v.a = Math.atan2(dy, dx); const T = this.terrain, m = CAR_AXLES[v.kind][0]; v.steer = Math.max(-.6, Math.min(.6, wrap(A.a - v.a))); v.x = v.fx - dx * m; v.y = v.fy - dy * m;
    const f = T.surface(v.fx, v.fy, v.z + 1), r = T.surface(v.rx, v.ry, v.z + 1), k = Math.min(1, dt * 10); v.z += ((f + r) / 2 - v.z) * (Math.abs((f + r) / 2 - v.z) > 2 ? 1 : k); v.tilt += (Math.atan2(f - r, v.wb) - v.tilt) * k;
  }
}
