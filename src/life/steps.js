// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the two feet of somebody go. A foot that stands stays where it is. When the body goes somewhere else, for whatever reason, a foot is
// lifted and set down again where it will be needed. This knows nothing of bones: life/footwork.js uses it for the drawn figures of life/gait.js,
// world/person-motion.js for the people with a skeleton of their own. Map: x east, y north; a foot's own x is forward, its z to the right.
const { sin, cos, min, max, hypot, abs, atan2, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a)); export const ease = (t) => t * t * (3 - 2 * t);
const SIDE = [-1, 1];      // left, right

// how the body goes, a little smoothed. F: what is remembered of somebody. vx, vy metres a second, turn radians a second, ax, ay how that changes
export const body = (X, Y, z, a, vx = 0, vy = 0) => ({ x: X, y: Y, z, a, vx, vy, turn: 0, ax: 0, ay: 0, drop: 0, rest: 9, last: 0, legs: null });
export function follow(F, X, Y, z, a, dt) {
  const q = min(1, dt * 16), vx = (X - F.x) / dt, vy = (Y - F.y) / dt, w = wrap(a - F.a) / dt, bx = F.vx, by = F.vy; F.vx += (vx - F.vx) * q; F.vy += (vy - F.vy) * q; F.turn += (w - F.turn) * q; const s = min(1, dt * 7); F.ax += ((F.vx - bx) / dt - F.ax) * s; F.ay += ((F.vy - by) / dt - F.ay) * s; F.x = X; F.y = Y; F.a = a; F.z = z; F.speed2 = vx * vx + vy * vy;
}
const TURN = 5;      // how fast a foot on the ground tilts when a walk is disturbed, in radians a second
// long: seconds, for a step of its own; otherwise it lasts as long as the walk says. t: where in the walk it begins
export function lift(g, long, t) { g.up0 = g.on ? 0 : g.up; g.p0 = g.p; g.on = false; g.since = 0; g.long = long; g.t = 0; g.x0 = g.x; g.y0 = g.y; g.z0 = g.z; g.y1 = g.yaw; g.late = g.zt = g.tx = g.ty = g.angle = g.dp = g.du = undefined; g.sure = g.early = g.hop = g.wait = false; g.tip = 0; if (!long) g.from = t; g.ox = g.x - g.wx; g.oy = g.y - g.wy; }
// how far a foot that stands has been left behind by the body, in body heights
const left = (F, g, h) => hypot(g.wx + F.vx * .22 - g.x, g.wy + F.vy * .22 - g.y) / h + abs(wrap(g.wyaw + F.turn * .15 - g.yaw)) * .16;

// The first steps back into the walk still have to fit on the same pavement.
function footprint(F, g, person, clear) {
  for (let j = 0; j < 4 && !clear(person, g.tx - F.x, g.ty - F.y); j++) {
    if (j === 3) { g.tx = F.x; g.ty = F.y; break; }
    g.tx = F.x + (g.tx - F.x) * .5; g.ty = F.y + (g.ty - F.y) * .5;
  }
}

// Time the feet separately from the sideways movement that clears the rider.
// Keep the outside foot loaded until the leading shoe is on its way. Only an urgent push has a flight phase.
function aside(F, { h, leap, person }, dt, ground, c, n) {
  const legs = F.legs, side = F.vx * n - F.vy * c;
  let a = F.aside;
  if (!a) {
    const lead = +((leap.vx * n - leap.vy * c || side) > 0), back = legs[1 - lead];
    const light = person.child || person.role === 'jog', careful = person.cart || person.elder || /Cane|Push/.test(person.clip);
    // A walker who comes into view after push-off must not start a second jump.
    const scale = Math.sqrt(h) * (.97 + (person.n % 5) * .015), jump = !careful && leap.jump !== false && !(leap.t > .09 * scale);
    // A sudden shove can outpace the smoothed velocity for the first step.
    const speed = hypot(leap.vx || 0, leap.vy || 0) || Math.sqrt(F.speed2 || 0);
    // A foot that is far behind already has done its pushing, and only holds the body back.
    const far = back.on ? hypot(back.x - F.x, back.y - F.y) / h : 0, loaded = 1 - clamp((far - .25) / .25, 0, 1);
    const stride = max(dt, (1 - .4 * clamp((far - .4) / .1, 0, 1)) * min((light ? .135 : .17) * scale, (jump ? .38 : .31) * h / max(1, speed)));
    // If the outside foot is still swinging, finish that step before pushing off.
    const gather = !back.on && legs[lead].on && (!jump || dt < stride * .55) ? min(.1, stride * .8) : 0;
    const push = gather + max(dt, min(.09 * scale, stride * .65) * loaded), air = jump ? (light ? .135 : .15) * scale : 0;
    const free = !person.holds && !person.cart && person.role !== 'dog' && /^(stand|walk|easy|neat|broad|slow|brisk|jog|trot)$/.test(person.clip);
    const balance = free ? SIDE[lead] * (jump ? .32 : .14) * (person.role === 'jog' ? .55 : 1) : 0;
    a = F.aside = { lead, balance, stride, gather, push, air, time: 0, next: lead, land: jump ? push + air : gather + stride, clear: leap.clear };
    if (gather) lift(back, gather);
  }
  const { lead, stride, gather, push, air } = a, was = a.time, t = a.time = was + dt;
  const swing = (i, end, start = was) => {
    const g = legs[i];
    lift(g, max(1.5 * dt, end - start));
    g.t = (was - start) / g.long;
    g.hop = true;
  };
  if (!a.started && t >= gather) {
    a.started = true;
    swing(lead, a.land);
    if (!legs[1 - lead].on && !gather) swing(1 - lead, push);
  }
  // Takeoff can fall between frames. Let the back shoe move only for the airborne part.
  if (air && !a.off && t > push) { a.off = true; swing(1 - lead, a.land + stride, push); }
  // At a low frame rate the first swing can take longer than one stride.
  // Transfer the weight only in a frame where the other shoe touches down.
  const down = legs[a.next];
  if (t >= a.land && (down.on || down.t + dt / down.long >= 1 - 1e-8)) {
    a.next = 1 - a.next;
    a.land = max(a.land, was) + stride;
    if (leap && legs[a.next].on) swing(a.next, a.land);
  }
  for (let i = 0; i < 2; i++) {
    const g = legs[i];
    if (g.on) { g.up = 0; g.p -= clamp(g.p * min(1, dt * 16), -TURN * dt, TURN * dt); continue; }
    g.t += dt / g.long;
    const u = min(1, g.t + 1e-8), arc = sin(PI * u), left = (1 - u) * g.long;
    // During flight the body leads and the trailing knee comes through early.
    const flying = air && g.long > stride && t > gather;
    const e = ease(u + (flying ? i === lead ? -.075 : .12 : 0) * arc);
    // Aim halfway through the next stance. The lateral velocity ends at the edge of the dodge.
    const ahead = left + stride * (i === lead ? .52 : .25), along = (person.v || 0) * ahead;
    const by = leap ? min(ahead, max(0, leap.long - leap.t - dt)) : 0;
    const directed = a.directed ||= !!(leap && (leap.vx || leap.vy));
    const dx = directed ? cos(person.a) * along + (by && leap.vx * by) : F.vx * ahead;
    const dy = directed ? sin(person.a) * along + (by && leap.vy * by) : F.vy * ahead;
    let x = F.x + dx + n * SIDE[i] * .11 * h, y = F.y + dy - c * SIDE[i] * .11 * h;
    // The closing shoe comes up beside the one that carries the weight.
    const other = legs[1 - i];
    if (other.on && (i === lead || !air || t > push + air + stride)) {
      const gap = ((x - other.x) * n - (y - other.y) * c) * SIDE[i], by = max(0, .12 * h - gap);
      x += n * SIDE[i] * by; y -= c * SIDE[i] * by;
    }
    const w = 1 - ease(clamp((u - .5) / .25, 0, 1));
    g.tx = (g.tx ?? x) + (x - (g.tx ?? x)) * w; g.ty = (g.ty ?? y) + (y - (g.ty ?? y)) * w;
    // Settle the direction with the footprint. The body may turn back into its walk as the shoe touches down.
    if (!g.sure) g.landYaw = F.a;
    // A safe path for the hips can still put the leading shoe over a kerb.
    if (u >= .75 && !g.sure && a.clear) footprint(F, g, person, a.clear);
    if (g.zt === undefined || u >= .75 && !g.sure) {
      g.sure = u >= .75;
      g.zt = ground(g.tx, g.ty, F.z);
    }
    g.x = g.x0 + (g.tx - g.x0) * e; g.y = g.y0 + (g.ty - g.y0) * e; g.z = g.z0 + (g.zt - g.z0) * e;
    g.up = g.up0 * (1 - e) + arc * (flying ? .095 : .065);
    g.p = g.p0 * (1 - e) - .23 * arc; g.yaw = wrap(g.y1 + wrap(g.landYaw - g.y1) * e);
    if (u >= 1) { g.on = g.hop = true; g.since = g.p = g.up = 0; F.last = i; F.rest = 0; }
  }
  // Compress on the supporting leg, extend through takeoff, then absorb the landing.
  const dip = air ? .04 * sin(PI * clamp((t - gather) / (push - gather), 0, 1)) : .025 * sin(PI * clamp(t / a.stride, 0, 1));
  const flight = air ? clamp((t - push) / air, 0, 1) : 0;
  const catchUp = sin(PI * clamp((t - push - air) / (.20 * Math.sqrt(h)), 0, 1));
  // Raise the free arms for balance on the push, then let them settle after contact.
  F.balance = a.balance * ease(min(1, t / (push + .07))) * (1 - ease(clamp((t - push - air - .06) / .33, 0, 1)));
  // A ballistic arc in metres, expressed in the same units as the pose.
  F.rise = .5 * 9.81 * air * air * flight * (1 - flight) / h - dip - (air ? .045 : .022) * catchUp;
  if (!leap && legs.every(g => g.on)) { F.aside = null; F.recover = 6; F.clear = a.clear; }
}

// The next moment of both feet, F.legs: on, x, y, z, yaw, up (above the ground), p (toes up). o says what the movement wants:
// h: height. t: where in the movement they are, 0 to 1. gait: do they walk? period: seconds for two steps, k: how long the strides are, 1 as in the movement.
// soles: per foot x, z, up, p, yaw and `stand`. land, down, share: when and where each foot comes down, and how much of the time it stands. secs, spot, quiet, leap: see footwork.js. path: a foot in the air goes the way it goes in the movement
export function plan(F, o, dt, ground) {
  const { h, t, gait, period, k, leap, soles, land, down, share, secs, spot, quiet, path } = o, { x: X, y: Y, z: Z, a } = F, c = cos(a), n = sin(a), go = F.vx * c + F.vy * n, fresh = !F.legs; F.legs ||= SIDE.map(() => ({ on: false, x: 0, y: 0, z: Z, yaw: 0, t: 1, long: 0, wx: 0, wy: 0, up: 0, p: 0, tip: 0, since: 0 })); F.rest += dt;
  // A step of its own can land a fraction before the walking footfall. Keep that
  // landing instead of fitting another whole stride into the last frame.
  const landing = i => gait && ((land[i] - t) % 1 + 1) % 1 < .12;
  const dx = gait ? F.vx - c * go : 0, dy = gait ? F.vy - n * go : 0;
  F.legs.forEach((g, i) => {
    // a foot that has just come down stays there, also when a walk turns into a run and the movement would now have it land a moment later
    const s = soles[i], x = s.x * (gait ? k : 1); g.px = g.wx; g.py = g.wy; g.wx = X + h * (c * x + n * s.z); g.wy = Y + h * (n * x - c * s.z); g.wyaw = a + s.yaw; const roll = abs(s.p - (g.cp ?? s.p)); g.cp = s.p; g.cup = max(0, s.up); if (s.stand) g.wait = false; else g.early = false; g.stand = (s.stand || path && F.gait && g.on && (g.wait || landing(i))) && !g.early; g.since += dt;
    if (g.long && g.on && landing(i)) g.stand = true;
    // strides that get longer or shorter while a foot is on its way don't draw it over the ground
    if (path && gait && F.gait) { const by = h * (k - F.k) * s.x; g.px += c * by; g.py += n * by; if (!g.on && !g.long) { g.ox -= c * by; g.oy -= n * by; } }
    // a foot on the ground rolls as the movement has it. However it stood when that began, it gets there softly, unless it is the one that sets off
    if (!leap && !F.aside && path && gait && g.on && (g.stand || F.gait)) {
      // While it has to wait, the movement already swings it. It takes nothing of that but a raised heel.
      const held = g.stand && !s.stand, cp = held ? clamp(g.cp, -.5, 0) : g.cp, cup = held ? 0 : g.cup;
      // Right after a dodge the movement can roll the foot fast by itself. The catching up then slows to half, or the two together would snap it
      if (!F.gait || !(g.since > dt) || held !== g.held) { g.hp = g.p - cp; g.hu = g.up - cup; } g.held = held; const q = max(Math.exp(-dt * 12), 1 - TURN * dt * (g.hop ? clamp(2 - roll / (TURN * dt + 1e-9), .5, 1) : 1) / (abs(g.hp) + 1e-9)); g.p = cp + (g.hp *= q); g.up = max(0, cup + (g.hu *= q));
      // and its heel comes up early, but no higher, when it has been left farther behind than a steady walk has it at this moment
      const on = ((g.x - X) * c + (g.y - Y) * n) / h, back = down[i].off + go * (((down[i].left - t) % 1 + 1) % 1) * period / h - on, tip = F.gait && g.stand && on < 0 ? clamp((back - .09) * 2, 0, .5) : 0; g.tip = F.gait ? g.tip + clamp(tip - g.tip, -TURN * dt, TURN * dt) : 0; g.p = min(g.p, max(0, g.p) - g.tip);
      // After a flat landing the heel can rise, but the foot cannot rock back onto it for a second heel strike.
      if (g.hop) g.p = min(0, g.p);
    }
    if (fresh) { g.x = g.wx; g.y = g.wy; g.z = ground(g.x, g.y, Z); g.yaw = g.wyaw; g.p = g.cp; g.up = g.cup; g.hp = g.hu = g.since = 0; g.on = g.stand; if (!g.on) lift(g, 0, t); }
  });
  if (leap || F.aside) {
    F.gait = false; F.k = k;
    return aside(F, o, dt, ground, c, n);
  }
  // At a distance keep the feet working while the walker returns to the path.
  // Give up the extra work if the way back stays blocked.
  let settling = false;
  if (F.recover && !o.person.mind?.act) {
    F.recover = max(0, F.recover - dt);
    if (!o.person.ox && !o.person.oy) {
      if (gait || spot) {
        if (F.legs.some(g => g.on && g.since <= dt)) F.recover = 0;
      } else if (o.distant) settling = true;
      else F.recover = 0;
    }
  }
  if (F.balance) F.balance += clamp(-F.balance, -dt * 1.3, dt * 1.3);
  if (F.rise) F.rise += clamp(-F.rise, -dt * .45, dt * .45);
  // which foot has to go: in a walk as the walk says, standing when it has been left behind. A foot that is on a step of its own when a walk or a run begins goes on in it, and doesn't come down first
  const went = F.gait; if (path && gait && !went && !fresh) for (const g of F.legs) if (!g.on && g.long && !g.stand) lift(g, 0, t); F.gait = gait; F.k = k; const [l, r] = F.legs, speed = hypot(F.vx, F.vy);
  // After closing the feet, rejoin the walk from that footprint. The captured
  // swing can already be halfway through a stride, moving fast at ground level.
  if (path && gait && !went) F.legs.forEach((g, i) => {
    if (g.hop && g.on && !g.stand) {
      // no longer than the other leg can wait for it
      const o = F.legs[1 - i], room = o.on ? .5 * h + (o.x - X) * c + (o.y - Y) * n : h;
      lift(g, clamp(((land[i] - t + 1) % 1) * period, .12, clamp(room / max(.5, go), .14, .34)));
      g.hop = g.wait = true;      // this last timed step must hold until its walking footfall, too
    }
  });
  // after a dodge the clock can call the foot in front. The one behind goes first then, with a short step, and the other holds the body meanwhile
  if (path && gait && share > .5 && went && l.on && r.on) F.legs.forEach((g, i) => {
    const o = F.legs[1 - i], x = (o.x - X) * c + (o.y - Y) * n; if (g.stand || !o.stand || x > -.25 * h || x > (g.x - X) * c + (g.y - Y) * n - .15 * h) return;
    lift(o, .16 * min(1, Math.sqrt(h))); g.wait = g.stand = true;
  });
  if (gait || spot) { F.legs.forEach((g, i) => { if (g.on && !g.stand) { const late = path && gait && went ? ((t - down[i].left) % 1 + 1) % 1 : 1; lift(g, 0, late < .15 ? t - late : t); if (late < .15) { g.ox = g.x - g.px; g.oy = g.y - g.py; } } }); }      // it left between two pictures, and from where it was then
  else if (!l.stand && !r.stand) F.legs.forEach((g) => { if (g.on) lift(g, 0, t); });          // a jump that belongs to the movement
  else if (l.on && r.on) {
    const a = left(F, l, h), b = left(F, r, h), side = (F.vx * n - F.vy * c);
    if (settling && max(a, b) <= .02) F.recover = 0;
    if (max(a, b) > (speed > .15 || abs(F.turn) > .4 ? .10 : settling ? .02 : .055) && (quiet || speed > .15)) { let i = settling || abs(a - b) > .05 ? +(b > a) : abs(side) > .1 ? +(side > 0) : 1 - F.last; if (!settling && (i ? b : a) < .05) i = 1 - i; lift(i ? r : l, clamp(.30 - speed * .055 - min(.06, abs(F.turn) * .02), .17, .30) * (path ? clamp(1.25 - (i ? b : a), .7, 1) * min(1, Math.sqrt(h)) : 1)); }
  }
  for (const g of F.legs) if (g.on && abs(g.z - Z) > .36 * h) lift(g, .16);          // the body went down or up a step
  // a foot that stands far out to the side, after a push or a sudden stop, doesn't wait for its turn: it comes back under the body as soon as the other one stands
  if (gait && path && l.on && r.on) { const a = abs((l.x - l.wx) * n - (l.y - l.wy) * c), b = abs((r.x - r.wx) * n - (r.y - r.wy) * c); if (max(a, b) > .24 * h) lift(a > b ? l : r, .18 * min(1, Math.sqrt(h))); }
  // it should stand by now, but is still on its way, as when somebody drops from a run to a walk: down with it, but not at once
  if (gait && path) F.legs.forEach((g) => { if (!g.on && !g.long && g.stand && g.since > .06 && (t - g.from + 1) % 1 < ((land[+(g === r)] - g.from + 1) % 1) - .06) lift(g, .14); });
  // a foot that the body has left farther behind than the walk ever does, or turned away from, goes as soon as the other one carries. In a run it doesn't wait for that
  if (gait && path && went) {
    const ahead = (g) => (g.x - X) * c + (g.y - Y) * n, i = +(ahead(r) < ahead(l)), g = F.legs[i], o = F.legs[1 - i];
    const x = ahead(g), z = max(0, abs((g.x - X) * n - (g.y - Y) * c) - .1 * h), far = x < 0 && hypot(x, z) > ((o.on ? .02 : .14) - down[i].off) * h;
    if (g.on && g.stand && (o.on ? o.since > 0 : share < .5) && (far || o.on && abs(wrap(g.yaw - g.wyaw)) > .8)) {
      // where the walk has it land about now, a short step of its own takes it there. Otherwise it swings until its next footfall
      const since = (t - land[i] + 1) % 1; if (since < share * .5 || since > .7) { lift(g, .16 * min(1, Math.sqrt(h))); g.wait = since > .7; } else { lift(g, 0, t); g.early = true; }
    }
  }
  // how far x, y is out of a step's reach from the other foot. A step gets shorter when it goes to the side as well
  const reach = path ? clamp(o.step + .05, .78, .9) * h : 0, beyond = (x, y, other, more) => { x -= other.x; y -= other.y; const side = abs(x * n - y * c), far = reach + more - .35 * max(0, side - .2 * h); return max(0, x * c + y * n - Math.sqrt(max(.1 * h * h, far * far - side * side))); };
  F.legs.forEach((g, i) => {
    if (g.on) { if (!path || !gait) { g.up = path ? g.up * max(0, 1 - dt * 10) : 0; g.p = gait ? g.cp : g.p * max(0, 1 - dt * 10); } return; }
    // in the air: from where it stood to where it will be needed, a little ahead of a body that moves sideways or turns
    const x0 = g.x, y0 = g.y; let u; let left; if (g.long) { g.t += dt / g.long; u = g.t; } else { const all = ((land[i] - g.from + 1) % 1) || 1, done = (t - g.from + 1) % 1; u = done > all + .2 && all < .8 ? (done > .9 ? 0 : 1) : done / all; if (g.stand && g.since > .06) u = 1; left = (1 - min(1, u)) * all * (period || secs); if (path && gait && u >= 1 && done > all && done < all + .2) left = (all - done) * period; }      // it came down between two pictures: the body has gone on since
    u = clamp(u, 0, 1); const e = ease(min(1, u / .9)), other = F.legs[1 - i]; let X1 = g.wx, Y1 = g.wy, X0 = X1, Y0 = Y1;
    if (gait) { const T = share * period / 2, d = down[i], b = left ?? (1 - u) * g.long, C = cos(a + F.turn * b), S = sin(a + F.turn * b), bz = d.z * h, late = g.long && path ? (t + b / period - land[i] + 2) % 1 : 0; g.late = g.late === undefined ? late - (late < (g.stand ? .75 : share * .8) ? 0 : 1) : g.late + ((late - g.late + 9.5) % 1) - .5; const bx = d.x * k * h - max(0, g.late) * period * go; if (!g.long || path || g.stand === false) { X1 = X + F.vx * b + C * bx + S * bz; Y1 = Y + F.vy * b + S * bx - C * bz; } X0 = X1; Y0 = Y1; X1 += clamp(dx * T, -.34, .34); Y1 += clamp(dy * T, -.34, .34); }
    else { const T = (1 - u) * g.long + .20; const most = path ? (.42 + .1 * clamp(speed - 1.5, 0, 1)) * min(1, h) : .42; X1 += clamp(F.vx * T, -most, most); Y1 += clamp(F.vy * T, -most, most); }
    // never across the other leg. A whole stride ahead of it there is nothing to run into, and a foot that keeps clear all the same lands far out to the side
    const s = SIDE[i], z = ((X1 - other.x) * n - (Y1 - other.y) * c) * s, clear = (.11 - (path && gait ? .12 * clamp(abs((X1 - other.x) * c + (Y1 - other.y) * n) / (.3 * h), 0, 1) : 0)) * h; // going aside fast, the foot that is left behind crosses over in front of the one that stands, as people do, and doesn't come down behind it
    const over = path && !gait && z < 0 && (F.vx * n - F.vy * c) * s < -.45 * h; if (over) { const f = (X1 - other.x) * c + (Y1 - other.y) * n, far = max(0, .2 * h - f), back = max(0, -.2 * h - z); X1 += c * far + n * s * back; Y1 += n * far - c * s * back; }
    else if (other.on && z < clear) { const by = min(clear - z, path ? .16 * h : 9); X1 += n * s * by; Y1 -= c * s * by; }
    // nobody walks with steps longer than their legs: from a foot that has been left behind, the next one comes down sooner
    if (path && gait && share > .5 && other.on) { const by = beyond(X1, Y1, other, 0); X1 -= c * by; Y1 -= n * by; }
    // shortly before it lands, the place is settled, and the foot comes to rest there
    const w = F.recover && g.sure ? 0 : 1 - ease(clamp((u - .55) / .35, 0, 1)); g.tx = X1 = (g.tx ?? X1) + (X1 - (g.tx ?? X1)) * w; g.ty = Y1 = (g.ty ?? Y1) + (Y1 - (g.ty ?? Y1)) * w;
    if (F.recover && F.clear && u >= .75) {
      if (!g.sure) footprint(F, g, o.person, F.clear);
      X1 = g.tx; Y1 = g.ty;
    }
    if (path && gait && !g.long) { g.x = g.wx + g.ox * (1 - e) + (X1 - X0) * e; g.y = g.wy + g.oy * (1 - e) + (Y1 - Y0) * e; const q = ease(clamp((u - .8) / .2, 0, 1)) * .5; g.x += (X1 - g.x) * q; g.y += (Y1 - g.y) * q;
      // where it left from never draws it farther behind the body than a leg reaches, unless the movement itself does
      const back = (g.x - X) * c + (g.y - Y) * n, most = min(-.72 * h, (g.wx - X) * c + (g.wy - Y) * n - .03 * h), by = max(0, most - back); g.x += c * by; g.y += n * by;
      // and it doesn't swing out much farther than it will land
      if (share > .5 && other.on) { const by = beyond(g.x, g.y, other, .03 * h); g.x -= c * by; g.y -= n * by; }
      g.dp ??= g.p - g.cp; g.du ??= g.up - g.cup; const f = 1 - ease(min(1, u / (.18 + .27 * min(1, abs(g.dp) * 2)))); g.p = g.cp + g.dp * f; g.up = max(0, g.cup + g.du * f); }
    else if ((gait || spot) && !g.long) { g.x = g.x0 + (X1 - g.x0) * e; g.y = g.y0 + (Y1 - g.y0) * e; g.p = g.cp; g.up = g.cup; }
    else { g.x = g.x0 + (X1 - g.x0) * e; g.y = g.y0 + (Y1 - g.y0) * e; const tilt = g.p, far = hypot(X1 - g.x0, Y1 - g.y0); g.up = sin(u * PI) * (.035 + .07 * min(1, far / .5)); g.p = -.42 * sin(min(1, u * 1.5) * PI) * min(1, far / .3) * (1 - u) * (1 - min(1, abs(g.p0))) + (gait && !g.hop && u > .8 ? g.cp * (u - .8) * 5 : 0) + g.p0 * (1 - e); g.p = tilt + clamp(g.p - tilt, -2 * TURN * dt, 2 * TURN * dt); g.up = max(g.up, g.up0 * (1 - u) * (1 + u)); }
    // Settle the direction with the landing point. A late change of
    // heading would otherwise swivel the heel about a stationary ankle.
    const yaw = g.wyaw + F.turn * (gait ? share * period / 2 : .12);
    g.angle = g.angle === undefined ? yaw : g.angle + wrap(yaw - g.angle) * w;
    g.yaw = wrap(g.y1 + wrap(g.angle - g.y1) * e); if (g.zt === undefined || u > .75 && !g.sure || abs(g.zt - Z) > .36 * h) { g.zt = ground(X1, Y1, Z); g.sure = u > .75; } g.z = g.z0 + (g.zt - g.z0) * e;
    // it never brushes the ground while it still has a way to go, or while it moves: whoever goes faster and faster comes down farther ahead than it seemed a moment ago. Toes that point down need more room, and all of it is over when the foot lands
    g.up = max(g.up, min(path && gait && !g.long ? .026 : .05, hypot(X1 - g.x, Y1 - g.y) * (path && share > .5 && gait && !g.long ? .4 : .5)) * ease(min(1, u / .12)), path && gait && !g.long && dt ? min(.026, hypot(g.x - x0, g.y - y0) / dt * .06) * (1 - 1.2 * clamp(g.p, -.5, 0)) * ease(min(1, u / .12)) * ease(min(1, (1 - u) / .05)) : 0);
    if (u >= 1 && (!gait || g.stand || g.long)) { g.on = true; g.since = 0; g.z = ground(g.x, g.y, Z); F.last = i; F.rest = 0; if (gait && !g.stand && !(g.long && (g.wait || landing(i)))) lift(g, 0, t); }
  });
}
