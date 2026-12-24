// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How people make room for you. They notice you, look over, and then, each in their own way: veer to the side as they walk, stop and let
// you pass, take a step or two aside or back, or hop when you come very fast or all of a sudden. Afterwards they go on. Nobody is ever
// hit, and nobody glides: here is only where the body goes, and life/footwork.js sets the feet for it. Loaded after the start.
const { sin, cos, min, max, hypot, abs, atan2, sign } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
const SITS = /^(sit|floor|chair|sand|sun|book|dig|crawl|breast|tread)/, BENCH = /^(sit|floor)/, ROOM = 1.0;      // metres kept free on each side of your way

export class Manners {
  constructor(people) { this.people = people; this.seats = new Map(); }
  // p.ox, p.oy: how far somebody is from where they would be without you. Walkers keep walking meanwhile.
  react(p, dt, me) {
    const M = p.mind ||= { vx: 0, vy: 0, act: null, late: .15 + (p.n * .618 % 1) * .5, calm: 0, way: 0 }, speed = abs(me.v), ux = cos(me.a) * (me.v < 0 ? -1 : 1), uy = sin(me.a) * (me.v < 0 ? -1 : 1), x = p.x + p.ox, y = p.y + p.oy, dx = x - me.x, dy = y - me.y, D = hypot(dx, dy) || .01, sits = SITS.test(p.still || p.clip) && !(p.v > .3 && !p.still), here = !me.ghost && abs(me.z - p.z) < 2.2;
    p.aside = false; if (p.leap && (p.leap.t += dt) >= p.leap.long) p.leap = null;
    // where the two of you will be closest, if both go on like this: when, and how far to which side of your way
    const own = p.still ? 0 : p.v, ox = cos(p.a) * own, oy = sin(p.a) * own, wx = ox - ux * speed, wy = oy - uy * speed, ww = wx * wx + wy * wy, f = dx * ux + dy * uy, t = speed > .6 && ww > .1 ? max(0, -(dx * wx + dy * wy) / ww) : 99, cx = dx + wx * min(t, 9), cy = dy + wy * min(t, 9), e = cy * ux - cx * uy, now = dy * ux - dx * uy, drift = oy * ux - ox * uy, room = ROOM + min(.5, speed * .03) + this.crowd(p, M, ux, uy);
    const soon = here && t < 1.7 + M.late * 1.6 && f > -.4 && (f > .3 || D < 1.6), inWay = soon && abs(e) < room; let ax = 0, ay = 0, quick = 5;
    if (inWay && !sits) {
      if (!M.act) this.choose(p, M, { t, e, now, drift, room, ux, uy, own });
      p.aside = true; p.asked = speed < 6 && D < 5; M.calm = .35 + M.late * 1.6;
      // sideways to your way, as fast as it takes to be out of it in time
      const need = room + .14 - M.way * e, left = max(.12, t - .22), go = need / left; p.halt = M.act === 'wait' || (M.act === 'let' && M.way * now > room - .15); p.hurry = M.act === 'on' ? 1.45 : 1;
      if (M.act !== 'wait' || t < .7) { const v = go > (own > .3 ? 1.25 : 1.5) || need > .5 && t < .42 ? this.hop(p, M, need, left) : clamp(go, own > .3 ? .45 : .7, own > .3 ? 1.1 : 1.4); ax = -uy * M.way * v; ay = ux * M.way * v; if (p.leap && !p.leap.vx && !p.leap.vy) { p.leap.vx = ax; p.leap.vy = ay; } }
    } else {
      // you are past, or were never coming: wait a moment, then back to where they were going
      if (M.act && (!soon || abs(e) > room + .1)) M.calm -= dt; if (M.calm <= 0 || !M.act) { M.act = null; M.turned = p.halt = false; p.hurry = 1; const l = hypot(p.ox, p.oy); if (l > .015) { const v = min(own > .3 ? .42 : .62, l * 2.2), nx = x - p.ox / l * .3, ny = y - p.oy / l * .3, back = dx * -p.ox + dy * -p.oy < 0; if (!here || !back || hypot(nx - me.x, ny - me.y) > 1.35 + speed * .5) { ax = -p.ox / l * v; ay = -p.oy / l * v; } } else if (l) { p.ox = p.oy = M.vx = M.vy = 0; } }
      else if (M.act === 'let') p.halt = true;
    }
    // a body has weight: it gets going and stops within a step
    if (p.leap) { ax = p.leap.vx; ay = p.leap.vy; quick = 60; } const gx = ax - M.vx, gy = ay - M.vy, g = hypot(gx, gy), k = g > quick * dt ? quick * dt / g : 1; M.vx += gx * k; M.vy += gy * k;
    if ((M.vx || M.vy) && !sits) this.shift(p, M, M.vx * dt, M.vy * dt);
    // the last word: never closer than an arm's length
    if (here && !this.seats.has(p)) { const X = p.x + p.ox - me.x, Y = p.y + p.oy - me.y, d = hypot(X, Y) || .01, least = me.walk ? .62 : .85; if (d < least) { const k = (least - d) / d; if (!this.shift(p, null, X * k, Y * k)) { p.ox += X * k; p.oy += Y * k; } if (!sits && !p.leap && speed > 2.5) this.hop(p, M, .3, .2, X / d, Y / d); } }
    // up and down the steps they are on now
    if (p.still && !sits && !p.moves && (p.ox || p.oy)) { const T = this.people.terrain, z = T.surface(p.x + p.ox, p.y + p.oy, p.z + .6); if (abs(z - p.z) < 1.2) p.z += clamp(z - p.z, -dt * 1.6, dt * 1.6); }
    // walking sideways, people turn a little to where they go
    const v = own > .3 ? clamp(wrap(atan2(sin(p.a) * own + M.vy, cos(p.a) * own + M.vx) - p.a), -.75, .75) * .85 : 0; p.veer = (p.veer || 0) + clamp(v - (p.veer || 0), -dt * 3.4, dt * 3.4);
    // whoever has to move looks first, and some others look up as you pass
    const turn = wrap(atan2(me.y - y, me.x - x) - p.a - p.veer), far = p.aside || M.act ? 14 + speed * 1.2 : 6.5, back = abs(turn) > 2.5; p.lookTo = here && (p.notice || p.aside || M.act) && D < far && (speed < 9 || p.aside) && (abs(turn) < 1.7 || p.aside && (!back || p.n % 4)) && p.still !== 'floor' ? (back ? p.n % 2 ? .95 : -.95 : clamp(turn, -1.05, 1.05)) : 0;      // with their back to you: a glance over the shoulder
  }
  // You go round people who sit: they can't step aside, and nobody pushes them along their bench. A low wall round their knees, while they are near.
  sit(list) {
    const { city } = this.people; if (!city?.addWalls) return; for (const [p, keys] of this.seats) if (p.d > 45 || !BENCH.test(p.still) || !list.includes(p)) { city.dropWalls(keys, p); this.seats.delete(p); }
    for (const p of list) { if (p.d > 40) break; if (p.d < 1.7 || !BENCH.test(p.still) || p.firm || this.seats.has(p)) continue; const c = cos(p.a), s = sin(p.a), at = [[.62, .28], [.62, -.28], [-.2, -.28], [-.2, .28]].map(([f, e]) => [p.x + p.ox + c * f - s * e, p.y + p.oy + s * f + c * e]); this.seats.set(p, city.addWalls(new Float32Array(at.flatMap((q, i) => [...q, ...at[(i + 1) % 4], p.z + .9])), p, 0)); }
  }
  // what somebody does about it. e: to which side of your way they will be, now: where they are, drift: how fast they cross it by themselves
  choose(p, M, { t, e, now, drift, room, ux, uy, own }) {
    const free = (s) => { const a = clamp(room - s * e, .3, 2.2), P = this.people; let k = 0, z = p.z; for (const g of [.25, .5, .75, 1]) { const x = p.x + p.ox - uy * s * a * g, y = p.y + p.oy + ux * s * a * g; if (!P.free(x, y, p.z, .24)) return k; k = g; const h = P.terrain.surface(x, y, p.z + .6); if (abs(h - z) > .14) return k - .4; z = h; } return k + (P.city.step(p.x + p.ox - uy * s * a, p.y + p.oy + ux * s * a) === 0 && P.city.step(p.x, p.y) !== 0 ? -.45 : 0); };
    const cross = own > .5 && abs(drift) > own * .5;
    if (cross && now * drift < 0 && abs(now) > room + .05 && t > .5) { M.act = 'wait'; M.way = sign(now); return; }      // about to walk across: stops and lets you by
    if (cross) { M.act = 'on'; M.way = sign(drift); if (free(M.way) > .7) return; }                                      // in the middle of it: quickly on
    M.way = abs(e) > .12 ? sign(e) : p.n % 2 ? 1 : -1; const a = free(M.way), b = free(-M.way); if (b > a + .3 + abs(e) * .3) M.way *= -1; M.act = own > .3 ? (p.n % 3 === 0 && t > 1.2 ? 'let' : 'veer') : 'step';
  }
  // Several people beside each other go to the same side in order, so that nobody walks into the next one
  crowd(p, M, ux, uy) { if (!M.act || p.d > 30) return 0; let n = 0; for (const q of this.people.list) { if (q === p || !q.mind?.act || q.mind.way !== M.way) continue; const x = q.x + q.ox - p.x - p.ox, y = q.y + q.oy - p.y - p.oy; if (abs(x) + abs(y) < 1.9 && (y * ux - x * uy) * M.way < -.05 && abs(x * ux + y * uy) < .8) n++; } return min(2, n) * .55; }
  // both feet off the ground, once
  hop(p, M, need, left, x, y) { if (p.leap) return hypot(p.leap.vx, p.leap.vy); const far = clamp(need + .05, .3, 1.7), long = clamp(min(left, .30 + far * .10), .20, .44), v = far / long; p.leap = x === undefined ? { t: 0, long, vx: 0, vy: 0 } : { t: 0, long, vx: x * v * .5, vy: y * v * .5 }; return v; }
  shift(p, M, x, y) {
    const P = this.people, ok = (a, b) => P.free(p.x + p.ox + a, p.y + p.oy + b, p.z, .2); if (ok(x, y)) { p.ox += x; p.oy += y; return true; } if (!M) return false;
    if (ok(x, 0) && abs(x) > 1e-4) { p.ox += x; M.vy = 0; return true; } if (ok(0, y) && abs(y) > 1e-4) { p.oy += y; M.vx = 0; return true; } M.vx = M.vy = 0; if (p.aside && !M.turned) { M.way *= -1; M.turned = true; } return false;
  }
}
