// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How people make room for you. They notice you, look over, and then, each in their own way: veer to the side as they walk, stop and let
// you pass, take a step or two aside or back, or hop when you come very fast or all of a sudden. Afterwards they go on. Who has no time
// for that is bumped: a small push to the side, a step to catch themselves, a look, and on they go. Nobody falls and nobody is hurt, at
// any speed. Children, elders and a few others (spared) are always out of the way in time. Whoever sits or lies stays where they are, you
// go round them. Nobody glides: here is only where the body goes, and life/footwork.js sets the feet for it. Loaded after the start.
import { WEAR } from '../world/figures.js';
import { CLIPS } from './gait.js';
import { Around } from './around.js';
const { sin, cos, min, max, hypot, abs, atan2, sign } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
const ROOM = 1.0, HOP = 3;      // metres kept free on each side of your way, top speed of a hop in m/s
const ACCEL = 60;      // sideways acceleration at takeoff in m/s²
export const BUMP = { foot: .44, ride: .5, front: .85, back: .7, sore: 3 };      // how near your middle, or the line of your bike, touches somebody; how far the bike reaches; seconds until the same person can be bumped again
// Does somebody sit or lie, in whatever way? Read from the movement itself, so that a new way of sitting counts too
const down = new Map(); export const low = (clip) => { let v = down.get(clip); if (v === undefined) down.set(clip, v = !!CLIPS[clip] && CLIPS[clip].pose(0).at[1] < -.35); return v; };
export const seated = (p) => low(p.clip) || (p.blend > .05 && low(p.was)) || low(p.still);

export class Manners {
  constructor(people) {
    this.people = people; this.seats = new Map(); this.footing = this.clear.bind(this);
    // A dodge needs a way past the whole group. Don't let a queue form
    // against people talking while the street's other modules load.
    people.around ??= new Around(people);
  }
  // Who is never bumped, but out of your way in time: children and whoever is with one, elders, people with a cane, a cart or a stroller, officers, and everybody in a neighbourhood where the city keeps quiet
  spared(p) { return p.child || p.elder || p.spared || p.role === 'police' || /Push|Cane|^slow/.test(p.clip) || !!p.w?.area?.quiet || !!p.with?.child || (p.kid ??= this.people.list.some((q) => q.child && q.with === p)); }
  // A change of street at speed skips the approach. Only out of view,
  // allow the part of a dodge that no longer fits before the rider arrives.
  arrive(p, me) {
    const speed = abs(me.v), r = me.wide || .85;
    if (!speed || p.seen || seated(p)) return;
    const q = this.people.companions.get(p);
    if (q?.seen) return;
    const c = cos(me.a), s = sin(me.a);
    let left = 0, right = 0;
    for (const o of q ? [p, q] : [p]) {
      const x = o.x + o.ox - me.x, y = o.y + o.oy - me.y;
      const f = (x * c + y * s) * sign(me.v), e = y * c - x * s;
      if (f <= 0) continue;
      // Account for the time spent accelerating to the top speed of a hop.
      const reach = HOP * max(0, f / (speed + o.v) - HOP / (2 * ACCEL));
      left = max(left, r - e - reach);
      right = max(right, r + e - reach);
    }
    if (!left || !right || !(me.wide || this.spared(p) || q && this.spared(q))) return;
    // If the rider lands between them, even the shorter way can exceed
    // the clearance for one person by half the width of the pair.
    const limit = r + (q ? abs((q.y - p.y) * c - (q.x - p.x) * s) / 2 : 0);
    // Try the shorter way first. Check intermediate steps for both people.
    for (const step of left < right ? [left, -right] : [-right, left]) {
      if (abs(step) > limit) continue;
      const x = -s * step, y = c * step, n = Math.ceil(abs(step) / .2);
      let clear = true;
      for (let i = 1; i < n; i++) {
        if (!this.clear(p, x * i / n, y * i / n) || q && !this.clear(q, x * i / n, y * i / n)) { clear = false; break; }
      }
      if (clear && this.shift(p, null, x, y)) {
        if (q) { q.ox = p.ox; q.oy = p.oy; }
        break;
      }
    }
  }
  // p.ox, p.oy: how far somebody is from where they would be without you. Walkers keep walking meanwhile.
  react(p, dt, me) {
    // Predict from the middle of a pair and allow for their width across your path.
    const partner = this.people.companions?.get(p);
    const M = p.mind ||= { vx: 0, vy: 0, act: null, late: .15 + (p.n * .618 % 1) * .5, calm: 0, way: 0, saw: 0, sore: 0 }, speed = abs(me.v), ux = cos(me.a) * (me.v < 0 ? -1 : 1), uy = sin(me.a) * (me.v < 0 ? -1 : 1), x = p.x + p.ox, y = p.y + p.oy, dx = x - me.x + (partner ? (partner.x - p.x) / 2 : 0), dy = y - me.y + (partner ? (partner.y - p.y) / 2 : 0), D = hypot(dx, dy) || .01, sits = seated(p), mild = !!me.wide || this.spared(p) || !!partner && this.spared(partner), lost = !mild && !!me.walk && speed < 3.5 && /Phone/.test(p.clip), here = !me.ghost && abs(me.z - p.z) < 2.2;
    if (sits) { M.vx = M.vy = 0; p.leap = p.jolt = null; }
    p.aside = false; M.mild = mild;
    if (M.sore > 0 && (M.sore -= dt) <= 0) {
      if (p.asked === 'bumped') p.asked = false;
      if (partner?.asked === 'bumped') partner.asked = false;
    }
    // The pair moves together, but only the person who was hit stumbles.
    const struck = p.jolt ? p : partner?.jolt ? partner : null;
    if (struck && (struck.jolt.t += dt) >= struck.jolt.long) struck.jolt = null;
    if (p.leap && (p.leap.t += dt) >= p.leap.long) { p.leap = null; M.vx = M.vy = 0; M.land = .3; }
    if (M.land > 0) M.land -= dt;
    // where the two of you will be closest, if both go on like this: when, and how far to which side of your way
    const own = p.still ? 0 : p.v, ox = cos(p.a) * own, oy = sin(p.a) * own, wx = ox - ux * speed, wy = oy - uy * speed, ww = wx * wx + wy * wy, f = dx * ux + dy * uy, t = speed > .6 && ww > .1 ? max(0, -(dx * wx + dy * wy) / ww) : 99, cx = dx + wx * min(t, 9), cy = dy + wy * min(t, 9), e = cy * ux - cx * uy, now = dy * ux - dx * uy, drift = oy * ux - ox * uy, half = partner ? abs((partner.y - p.y) * ux - (partner.x - p.x) * uy) * .5 : 0, room = (me.wide || ROOM) + min(.5, speed * .03) + half;
    const soon = here && t < (lost ? .5 : mild || partner ? 3.2 : 1.7 + M.late * 1.6) && f > -.4 && (f > .3 || D < 1.6), inWay = soon && abs(e) < room; let ax = 0, ay = 0, quick = 5;
    // nobody is quicker than a person: it takes a moment to see you, longer for whoever looks at a phone
    M.saw = inWay ? M.saw + dt : max(0, M.saw - dt * 2); const awake = mild || M.act || M.saw > .1 + M.late * .3;
    if (struck?.jolt) { const j = struck.jolt, v = j.v * Math.exp(-j.t / .2); ax = j.x * v; ay = j.y * v; quick = 60; p.halt = true; M.act = 'step'; M.calm = .7; }
    else if (inWay && !sits && awake) {
      // If a blocked pair straddles the rider’s path, look again while
      // there is time. Once both are on one side, keep that side.
      if (!M.act || (mild && M.blocked && abs(now) < half && t > 1.2 && !p.leap)) this.choose(p, M, { t, e, now, drift, room, ux, uy, own });
      p.aside = true; if (p.asked !== 'bumped') p.asked = speed < 6 && D < 5; M.calm = .35 + M.late * 1.6;
      // sideways to your way, as fast as it takes to be out of it in time
      const need = room + .14 - M.way * e, left = max(.12, t - .22), go = need / left; p.halt = M.act === 'wait' || (M.act === 'let' && M.way * now > room - .15); if (M.act === 'on') p.hurry = max(p.hurry || 1, this.haste(p, need, left, abs(drift))); else p.hurry = 1;
      if (M.act !== 'wait' || t < .7) { const v = (go > (own > .3 ? 1.25 : 1.5) || need > .5 && t < .42) && !lost && !(M.land > 0) ? this.hop(p, need, left, mild, t, speed) : clamp(go, own > .3 ? .45 : .7, own > .3 ? 1.1 : 1.4); ax = -uy * M.way * v; ay = ux * M.way * v; if (p.leap && !p.leap.vx && !p.leap.vy) { p.leap.vx = ax; p.leap.vy = ay; } }
    } else {
      // you are past, or were never coming: wait a moment, then back to where they were going
      if (M.act && (!soon || abs(e) > room + .1)) M.calm -= dt; if (M.calm <= 0 || !M.act) { M.act = null; M.turned = p.halt = false; p.hurry = 1; const l = hypot(p.ox, p.oy); if (l > .015) { const v = min(own > .3 ? .42 : .62, l * 2.2), nx = x - p.ox / l * .3, ny = y - p.oy / l * .3, back = dx * -p.ox + dy * -p.oy < 0; if (!here || !back || hypot(nx - me.x, ny - me.y) > 1.35 + speed * .5) { ax = -p.ox / l * v; ay = -p.oy / l * v; } } else if (l) { p.ox = p.oy = M.vx = M.vy = 0; } }
      else if (M.act === 'let') p.halt = true;
    }
    if (p.edge || partner?.edge) {
      // A narrowing path takes priority over the preferred passing side.
      const k = min(1 / dt, .62 / (hypot(p.ox, p.oy) || 1));
      ax = -p.ox * k; ay = -p.oy * k; p.leap = null; quick = 60;
    }
    // a body has weight: it gets going and stops within a step
    if (p.leap) { ax = p.leap.vx; ay = p.leap.vy; quick = ACCEL; } const gx = ax - M.vx, gy = ay - M.vy, g = hypot(gx, gy), k = g > quick * dt ? quick * dt / g : 1; M.vx += gx * k; M.vy += gy * k;
    if ((M.vx || M.vy) && !sits) this.shift(p, M, M.vx * dt, M.vy * dt, now);
    if (here) this.meet(p, M, dt, me, { sits, mild, speed, ux, uy });
    if (partner) {
      // One decision and one displacement, even if the closer person changes.
      partner.ox = p.ox; partner.oy = p.oy; partner.mind = M; partner.aside = p.aside;
      if (partner.asked !== 'bumped') partner.asked = p.asked === 'bumped' ? false : p.asked;
      partner.leap = p.leap;
      if (here) this.meet(partner, M, dt, me, { sits: false, mild, speed, ux, uy });
      if (partner.jolt) p.leap = null;
      this.face(partner, M, me, dt, here);
    }
    // up and down the steps they are on now
    if (p.still && !sits && !p.moves && (p.ox || p.oy)) { const T = this.people.terrain, z = T.surface(p.x + p.ox, p.y + p.oy, p.z + .6); if (abs(z - p.z) < 1.2) p.z += clamp(z - p.z, -dt * 1.6, dt * 1.6); }
    this.face(p, M, me, dt, here);
  }
  face(p, M, me, dt, here) {
    const own = p.still ? 0 : p.v, x = p.x + p.ox, y = p.y + p.oy, D = hypot(x - me.x, y - me.y), speed = abs(me.v);
    // Steering and turning toward a side step share one turn rate.
    const v = own > .3 ? clamp(wrap(atan2(sin(p.a) * own + M.vy, cos(p.a) * own + M.vx) - p.a), -.75, .75) * .85 : 0; const was = wrap(p.draw[0][3] - p.a); p.veer = was + clamp(v - was, -dt * 3.4, dt * 3.4);
    // whoever has to move looks first, and some others look up as you pass
    const turn = wrap(atan2(me.y - y, me.x - x) - p.a - p.veer), far = p.aside || M.act ? 14 + speed * 1.7 : 6.5, back = abs(turn) > 2.5; p.lookTo = here && (p.notice || p.aside || M.act) && D < far && (speed < 9 || p.aside) && (abs(turn) < 1.7 || p.aside && (p.leap || !back || p.n % 4)) && p.still !== 'floor' ? (back ? p.n % 2 ? .95 : -.95 : clamp(turn, -1.05, 1.05)) : 0;      // with their back to you: a glance over the shoulder
  }
  // A second bump can undo the space you just gave somebody else.
  // Check the combined displacement once, after all the walkers have moved.
  yieldRoom(me) {
    const r = me.walk ? .62 : me.wide || .85;
    for (const p of this.people.list) {
      if (!p.mind?.mild || p.firm || p.stay || abs(p.z - me.z) >= 2.2 || seated(p)) continue;
      const x = me.x + me.push.x - p.x - p.ox, y = me.y + me.push.y - p.y - p.oy;
      if (abs(x) >= r || abs(y) >= r) continue;
      const d = hypot(x, y);
      if (d < r && d) { me.push.x += x * (r - d) / d; me.push.y += y * (r - d) / d; }
    }
  }
  // The two of you are at the same place. me.push says what that does to you: moved by x, y, and `keep` is the share of your speed that is left
  meet(p, M, dt, me, { sits, mild, speed, ux, uy }) {
    const X = p.x + p.ox - me.x - (me.push?.x || 0), Y = p.y + p.oy - me.y - (me.push?.y || 0), back = (x, y, keep = 1) => { const q = me.push ||= { x: 0, y: 0, keep: 1 }; q.x += x; q.y += y; q.keep = min(q.keep, keep); };
    if (sits || mild) {      // never closer than an arm's length. Whoever sits doesn't move, so you do
      const d = hypot(X, Y), least = sits ? .6 : me.walk ? .62 : me.wide || .85;
      if (d >= least || (sits && (this.seats.has(p) || p.firm))) return;
      const dx = d ? X / d : ux, dy = d ? Y / d : uy;
      // If there is too little time or space, the rider gives way instead.
      back(-dx * (least - d), -dy * (least - d), sits ? .8 : 1);
      return;
    }
    // your outline: a point on foot, a line from wheel to wheel on a bike, a little longer the faster it goes
    const s = me.walk ? 0 : clamp(X * ux + Y * uy, -BUMP.back, BUMP.front + max(0, speed - 4) * .16), R = me.walk ? BUMP.foot : BUMP.ride, nx = X - ux * s, ny = Y - uy * s, d = hypot(nx, ny), over = R - d; if (over <= 0 || abs(me.z - p.z) > 1.3) return;
    const off = Y * ux - X * uy, side = abs(off) > .04 ? sign(off) : M.way || (p.n % 2 ? 1 : -1), P = this.people;
    if (speed > .8 && !(M.sore > 0)) {
      // to the side and a little along with you, however fast you are: about half a metre, less if there is a wall
      const k = clamp((speed - 1) / 11, 0, 1), to = [side, -side].map((w) => { const x = -uy * w * .92 + ux * .4, y = ux * w * .92 + uy * .4; return P.free(p.x + p.ox + x * .4, p.y + p.oy + y * .4, p.z, .2) && [x, y]; }), [x, y] = to[0] || (abs(off) < .2 && to[1]) || [ux * .5, uy * .5];
      p.jolt = { t: 0, long: .95 + .25 * k, x, y, v: 1.2 + .9 * k, k: .6 + .4 * k }; p.leap = null; M.sore = BUMP.sore; M.from = [p.ox, p.oy]; M.way = side; p.asked = 'bumped'; back(0, 0, .7 + .2 * k);
    }
    const [a, b] = M.from || [p.ox, p.oy], gone = hypot(p.ox - a, p.oy - b) > .8;      // never far: after that, you are the one who gives way
    const l = d > .03 && speed < 3 ? [nx / d, ny / d] : [-uy * side, ux * side], go = M.sore > 0 && gone ? 0 : min(over, max(0, HOP - hypot(M.vx, M.vy)) * dt), moved = !go || !p.with && this.shift(p, null, l[0] * go, l[1] * go), left = over - (moved ? go : 0); if (left > 0) { const k = moved && !gone ? min(left, 3 * dt) : left; back(-l[0] * k, -l[1] * k); }
  }
  // You go round people who sit. A low wall round their knees, while they are near; the people of a scene (firm) have one from there.
  sit(list) {
    const { city } = this.people; if (!city?.addWalls) return; for (const [p, keys] of this.seats) if (p.d > 45 || !seated(p) || !list.includes(p)) { city.dropWalls(keys, p); this.seats.delete(p); }
    for (const p of list) { if (p.d > 40) break; if (p.d < 1.7 || !seated(p) || p.firm || this.seats.has(p)) continue; const c = cos(p.a), s = sin(p.a), at = [[.62, .28], [.62, -.28], [-.2, -.28], [-.2, .28]].map(([f, e]) => [p.x + p.ox + c * f - s * e, p.y + p.oy + s * f + c * e]); this.seats.set(p, city.addWalls(new Float32Array(at.flatMap((q, i) => [...q, ...at[(i + 1) % 4], p.z + .9])), p, 0)); }
  }
  // what somebody does about it. e: to which side of your way they will be, now: where they are, drift: how fast they cross it by themselves
  choose(p, M, { t, e, now, drift, room, ux, uy, own }) {
    const q = this.people.companions?.get(p);
    const free = (s) => { const a = clamp(room - s * e, .3, 2.2), P = this.people; let k = 0, z = p.z; for (const g of [.25, .5, .75, 1]) { const x = p.x + p.ox - uy * s * a * g, y = p.y + p.oy + ux * s * a * g; if (!this.clear(p, -uy * s * a * g, ux * s * a * g) || (q && !this.clear(q, -uy * s * a * g, ux * s * a * g))) return k; k = g; const h = P.terrain.surface(x, y, p.z + .6); if (abs(h - z) > .14) return k - .4; z = h; } return k + (P.city.step(p.x + p.ox - uy * s * a, p.y + p.oy + ux * s * a) === 0 && P.city.step(p.x, p.y) !== 0 ? -.45 : 0); };
    const cross = own > .5 && abs(drift) > own * .5;
    if (cross && now * drift < 0 && abs(now) > room + .05 && t > .5) { M.act = 'wait'; M.way = sign(now); return; }      // about to walk across: stops and lets you by
    if (cross) { M.act = 'on'; M.way = sign(drift); if (free(M.way) > .7) return; }                                      // in the middle of it: quickly on
    M.way = abs(e) > .12 ? sign(e) : p.n % 2 ? 1 : -1;
    const a = free(M.way), b = free(-M.way);
    // Don't send a protected walker across the rider's line for a
    // half-open gap. They could end up trapped against a wall there.
    if (b > a + .3 + abs(e) * .3 && !(M.mild && M.way * now > 0 && b < 1)) M.way *= -1;
    M.act = own > .3 ? (p.n % 3 === 0 && t > 1.2 ? 'let' : 'veer') : 'step';
  }
  // How much quicker somebody goes to be across in time: as much as it takes, so that one walks a little faster and another jogs a few steps.
  // Nobody runs with a cup in their hand, a phone at their nose, a shopping bag or a dog on a leash.
  haste(p, need, left, drift) { const pace = max(.6, p.pace || 1.3), top = (/cup|phone/.test(p.holds) || p.wear & WEAR.tote || p.role === 'dog' ? 1.8 : 2.7) / pace; return clamp(1 + need / left / max(.5, drift) * .6, 1.12, max(1.12, min(2, top))); }
  // Keep the same clearance deadline for quick steps and a jump. A pair shares the path.
  hop(p, need, left, mild, t, speed) {
    if (p.leap) return hypot(p.leap.vx, p.leap.vy);
    // Keep the safety margin before a rider arrives when there is time.
    // Otherwise a short hop at the speed limit can land in the rider's way.
    const far = clamp(need + .05, .3, 1.7), time = mild ? max(left, far / HOP) : left;
    const long = clamp(min(time, .30 + far * .10), .20, .44);
    const loaded = p.role === 'dog' || p.wear & WEAR.tote || this.people.companions?.has(p);
    p.leap = { t: 0, long, vx: 0, vy: 0, jump: t < (speed < 2 ? .35 : loaded ? .48 : .70), clear: this.footing };
    return min(HOP, far / long);
  }
  // Both members need room. Do not move either of them closer to a body
  // already inside the clearance, or onto a new road or over an edge.
  clear(p, a, b) {
    const P = this.people, x = p.x + p.ox, y = p.y + p.oy;
    for (const q of P.list) {
      if (q === p || q.with === p || p.with === q || abs(p.z - q.z) > .8) continue;
      const u = q.x + q.ox - x, v = q.y + q.oy - y;
      if (abs(u - a) < .52 && abs(v - b) < .52 && hypot(u - a, v - b) < min(.52, hypot(u, v))) return false;
    }
    return P.safeStep(p, x + a, y + b, null);
  }
  shift(p, M, x, y, side) {
    const q = this.people.companions?.get(p), ok = (a, b) => this.clear(p, a, b) && (!q || this.clear(q, a, b));
    const open = ok(x, y); if (M) M.blocked = !open;
    if (open) { p.ox += x; p.oy += y; return true; }
    if (!M) return false;
    if (abs(x) > 1e-4 && ok(x, 0)) { p.ox += x; M.vy = 0; return true; }
    if (abs(y) > 1e-4 && ok(0, y)) { p.oy += y; M.vx = 0; return true; }
    M.vx = M.vy = 0;
    // If a protected pair is already on the chosen side, a blocked
    // step must not send them back across the rider's line.
    if (p.aside && !M.turned && !(M.mild && M.way * side > 0)) { M.way *= -1; M.turned = true; }
    return false;
  }
}
