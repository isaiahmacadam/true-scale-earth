// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the two feet of somebody go. A foot that stands stays where it is. When the body goes somewhere else, for whatever reason, a foot is
// lifted and set down again where it will be needed. This knows nothing of bones: life/footwork.js uses it for the drawn figures of life/gait.js,
// world/person-motion.js for the people with a skeleton of their own. Map: x east, y north; a foot's own x is forward, its z to the right.
const { sin, cos, min, max, hypot, abs, atan2, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a)); export const ease = (t) => t * t * (3 - 2 * t);
const SIDE = [-1, 1];      // left, right

// how the body goes, a little smoothed. F: what is remembered of somebody. vx, vy metres a second, turn radians a second, ax, ay how that changes
export const body = (X, Y, z, a, vx = 0, vy = 0) => ({ x: X, y: Y, z, a, vx, vy, turn: 0, ax: 0, ay: 0, drop: 0, rest: 9, last: 0, legs: null });
export function follow(F, X, Y, z, a, dt) {
  const q = min(1, dt * 16), vx = (X - F.x) / dt, vy = (Y - F.y) / dt, w = wrap(a - F.a) / dt, bx = F.vx, by = F.vy; F.vx += (vx - F.vx) * q; F.vy += (vy - F.vy) * q; F.turn += (w - F.turn) * q; const s = min(1, dt * 7); F.ax += ((F.vx - bx) / dt - F.ax) * s; F.ay += ((F.vy - by) / dt - F.ay) * s; F.x = X; F.y = Y; F.a = a; F.z = z;
}
// long: seconds, for a step of its own; otherwise it lasts as long as the walk says. t: where in the walk it begins
export function lift(g, long, t) { g.up0 = g.on ? 0 : g.up; g.p0 = g.p; g.on = false; g.since = 0; g.long = long; g.t = 0; g.x0 = g.x; g.y0 = g.y; g.z0 = g.z; g.y1 = g.yaw; g.zt = g.tx = g.ty = g.angle = g.dp = g.du = undefined; g.sure = g.early = false; if (!long) g.from = t; g.ox = g.x - g.wx; g.oy = g.y - g.wy; }
// how far a foot that stands has been left behind by the body, in body heights
const left = (F, g, h) => hypot(g.wx + F.vx * .22 - g.x, g.wy + F.vy * .22 - g.y) / h + abs(wrap(g.wyaw + F.turn * .15 - g.yaw)) * .16;

// The next moment of both feet, F.legs: on, x, y, z, yaw, up (above the ground), p (toes up). o says what the movement wants:
// h: height. t: where in the movement they are, 0 to 1. gait: do they walk? period: seconds for two steps, k: how long the strides are, 1 as in the movement.
// soles: per foot x, z, up, p, yaw and `stand`. land, down, share: when and where each foot comes down, and how much of the time it stands. secs, spot, quiet, leap: see footwork.js. path: a foot in the air goes the way it goes in the movement
export function plan(F, o, dt, ground) {
  const { h, t, gait, period, k, leap, soles, land, down, share, secs, spot, quiet, path } = o, { x: X, y: Y, z: Z, a } = F, c = cos(a), n = sin(a), go = F.vx * c + F.vy * n, fresh = !F.legs; F.legs ||= SIDE.map(() => ({ on: false, x: 0, y: 0, z: Z, yaw: 0, t: 1, long: 0, wx: 0, wy: 0, up: 0, p: 0, since: 0 })); F.rest += dt;
  // A step of its own can land a fraction before the walking footfall. Keep that
  // landing instead of fitting another whole stride into the last frame.
  const landing = i => gait && ((land[i] - t) % 1 + 1) % 1 < .12;
  const dx = gait ? F.vx - c * go : 0, dy = gait ? F.vy - n * go : 0;
  F.legs.forEach((g, i) => {
    // a foot that has just come down stays there, also when a walk turns into a run and the movement would now have it land a moment later
    const s = soles[i], x = s.x * (gait ? k : 1); g.px = g.wx; g.py = g.wy; g.wx = X + h * (c * x + n * s.z); g.wy = Y + h * (n * x - c * s.z); g.wyaw = a + s.yaw; g.cp = s.p; g.cup = max(0, s.up); if (!s.stand) g.early = false; g.stand = (s.stand || path && F.gait && g.on && landing(i)) && !g.early; g.since += dt;
    if (g.long && g.on && landing(i)) g.stand = true;
    // strides that get longer or shorter while a foot is on its way don't draw it over the ground
    if (path && gait && F.gait) { const by = h * (k - F.k) * s.x; g.px += c * by; g.py += n * by; if (!g.on && !g.long) { g.ox -= c * by; g.oy -= n * by; } }
    // a foot on the ground rolls as the movement has it. However it stood when that began, it gets there softly, unless it is the one that sets off
    if (path && gait && g.on && (g.stand || F.gait)) { if (!F.gait || !(g.since > dt)) { g.hp = g.p - g.cp; g.hu = g.up - g.cup; } const q = Math.exp(-dt * 12); g.p = g.cp + (g.hp *= q); g.up = max(0, g.cup + (g.hu *= q)); }
    if (fresh) { g.x = g.wx; g.y = g.wy; g.z = ground(g.x, g.y, Z); g.yaw = g.wyaw; g.p = g.cp; g.up = g.cup; g.hp = g.hu = g.since = 0; g.on = g.stand; if (!g.on) lift(g, 0, t); }
  });
  if (leap && !F.leap) { F.leap = true; for (const g of F.legs) lift(g, max(.12, leap.long - leap.t)); } else if (!leap) F.leap = false;
  // which foot has to go: in a walk as the walk says, standing when it has been left behind. A foot that is on a step of its own when a walk or a run begins goes on in it, and doesn't come down first
  const went = F.gait; if (path && gait && !went && !fresh && !leap) for (const g of F.legs) if (!g.on && g.long && !g.stand) lift(g, 0, t); F.gait = gait; F.k = k; const [l, r] = F.legs, speed = hypot(F.vx, F.vy);
  if (gait || spot) { F.legs.forEach((g, i) => { if (g.on && !g.stand) { const late = path && gait && went ? ((t - down[i].left) % 1 + 1) % 1 : 1; lift(g, 0, late < .15 ? t - late : t); if (late < .15) { g.ox = g.x - g.px; g.oy = g.y - g.py; } } }); }      // it left between two pictures, and from where it was then
  else if (!l.stand && !r.stand) F.legs.forEach((g) => { if (g.on) lift(g, 0, t); });          // a jump that belongs to the movement
  else if (l.on && r.on && !leap) {
    const a = left(F, l, h), b = left(F, r, h), side = (F.vx * n - F.vy * c);
    if (max(a, b) > (speed > .15 || abs(F.turn) > .4 ? .10 : .055) && (quiet || speed > .15)) { let i = abs(a - b) > .05 ? +(b > a) : abs(side) > .1 ? +(side > 0) : 1 - F.last; if ((i ? b : a) < .05) i = 1 - i; lift(i ? r : l, clamp(.30 - speed * .055 - min(.06, abs(F.turn) * .02), .17, .30) * (path ? clamp(1.25 - (i ? b : a), .7, 1) * min(1, Math.sqrt(h)) : 1)); }
  }
  for (const g of F.legs) if (g.on && abs(g.z - Z) > .36 * h) lift(g, .16);          // the body went down or up a step
  // a foot that stands far out to the side, after a push or a sudden stop, doesn't wait for its turn: it comes back under the body as soon as the other one stands
  if (gait && path && l.on && r.on) { const a = abs((l.x - l.wx) * n - (l.y - l.wy) * c), b = abs((r.x - r.wx) * n - (r.y - r.wy) * c); if (max(a, b) > .24 * h) lift(a > b ? l : r, .18 * min(1, Math.sqrt(h))); }
  // it should stand by now, but is still on its way, as when somebody drops from a run to a walk: down with it, but not at once
  if (gait && path) F.legs.forEach((g) => { if (!g.on && !g.long && g.stand && g.since > .06 && (t - g.from + 1) % 1 < ((land[+(g === r)] - g.from + 1) % 1) - .06) lift(g, .14); });
  F.legs.forEach((g, i) => {
    if (g.on) { if (!path || !gait) { g.up = path ? g.up * max(0, 1 - dt * 10) : 0; g.p = gait ? g.cp : g.p * max(0, 1 - dt * 10); } return; }
    // in the air: from where it stood to where it will be needed, a little ahead of a body that moves sideways or turns
    const x0 = g.x, y0 = g.y; let u; let left; if (g.long) { g.t += dt / g.long; u = g.t; } else { const all = ((land[i] - g.from + 1) % 1) || 1, done = (t - g.from + 1) % 1; u = done > all + .2 && all < .8 ? (done > .9 ? 0 : 1) : done / all; if (g.stand && g.since > .06) u = 1; left = (1 - min(1, u)) * all * (period || secs); if (path && gait && u >= 1 && done > all && done < all + .2) left = (all - done) * period; }      // it came down between two pictures: the body has gone on since
    u = clamp(u, 0, 1); const e = ease(min(1, u / .9)), other = F.legs[1 - i]; let X1 = g.wx, Y1 = g.wy, X0 = X1, Y0 = Y1;
    if (gait) { const T = share * period / 2, d = down[i], b = left ?? (1 - u) * g.long, C = cos(a + F.turn * b), S = sin(a + F.turn * b), bz = d.z * h, late = g.long && path ? (t + b / period - land[i] + 2) % 1 : 0, bx = d.x * k * h - (late < share * .8 ? late * period * go : 0); if (!g.long || path || g.stand === false) { X1 = X + F.vx * b + C * bx + S * bz; Y1 = Y + F.vy * b + S * bx - C * bz; } X0 = X1; Y0 = Y1; X1 += clamp(dx * T, -.34, .34); Y1 += clamp(dy * T, -.34, .34); }
    else { const T = leap ? (path ? (1 - u) * g.long + .10 : 0) : (1 - u) * g.long + .20; const most = path ? (leap ? .42 : .42 + .1 * clamp(speed - 1.5, 0, 1)) * min(1, h) : .42; X1 += clamp(F.vx * T, -most, most); Y1 += clamp(F.vy * T, -most, most); }
    // never across the other leg. A whole stride ahead of it there is nothing to run into, and a foot that keeps clear all the same lands far out to the side
    const s = SIDE[i], z = ((X1 - other.x) * n - (Y1 - other.y) * c) * s, clear = (.11 - (path && gait ? .12 * clamp(abs((X1 - other.x) * c + (Y1 - other.y) * n) / (.3 * h), 0, 1) : 0)) * h; // going aside fast, the foot that is left behind crosses over in front of the one that stands, as people do, and doesn't come down behind it
    const over = path && !gait && !leap && z < 0 && (F.vx * n - F.vy * c) * s < -.45 * h; if (over) { const f = (X1 - other.x) * c + (Y1 - other.y) * n, far = max(0, .2 * h - f), back = max(0, -.2 * h - z); X1 += c * far + n * s * back; Y1 += n * far - c * s * back; }
    else if (other.on && z < clear) { const by = min(clear - z, path ? .16 * h : 9); X1 += n * s * by; Y1 -= c * s * by; }
    // shortly before it lands, the place is settled, and the foot comes to rest there
    const w = 1 - ease(clamp((u - .55) / .35, 0, 1)); g.tx = X1 = (g.tx ?? X1) + (X1 - (g.tx ?? X1)) * w; g.ty = Y1 = (g.ty ?? Y1) + (Y1 - (g.ty ?? Y1)) * w;
    if (path && gait && !g.long) { g.x = g.wx + g.ox * (1 - e) + (X1 - X0) * e; g.y = g.wy + g.oy * (1 - e) + (Y1 - Y0) * e; const q = ease(clamp((u - .8) / .2, 0, 1)) * .5; g.x += (X1 - g.x) * q; g.y += (Y1 - g.y) * q; g.dp ??= g.p - g.cp; g.du ??= g.up - g.cup; const f = 1 - ease(min(1, u / (.18 + .27 * min(1, abs(g.dp) * 2)))); g.p = g.cp + g.dp * f; g.up = max(0, g.cup + g.du * f); }
    else if ((gait || spot) && !g.long) { g.x = g.x0 + (X1 - g.x0) * e; g.y = g.y0 + (Y1 - g.y0) * e; g.p = g.cp; g.up = g.cup; }
    else { g.x = g.x0 + (X1 - g.x0) * e; g.y = g.y0 + (Y1 - g.y0) * e; const far = hypot(X1 - g.x0, Y1 - g.y0); g.up = sin(u * PI) * (leap ? .10 : .035 + .07 * min(1, far / .5)); g.p = -.42 * sin(min(1, u * 1.5) * PI) * min(1, far / .3) * (1 - u) * (1 - min(1, abs(g.p0))) + (gait && u > .8 ? g.cp * (u - .8) * 5 : 0) + g.p0 * (1 - e); g.up = max(g.up, g.up0 * (1 - u) * (1 + u)); }
    // Settle the direction with the landing point. A late change of
    // heading would otherwise swivel the heel about a stationary ankle.
    const yaw = g.wyaw + F.turn * (gait ? share * period / 2 : .12);
    g.angle = g.angle === undefined ? yaw : g.angle + wrap(yaw - g.angle) * w;
    g.yaw = wrap(g.y1 + wrap(g.angle - g.y1) * e); if (g.zt === undefined || u > .75 && !g.sure || abs(g.zt - Z) > .36 * h) { g.zt = ground(X1, Y1, Z); g.sure = u > .75; } g.z = g.z0 + (g.zt - g.z0) * e;
    // it never brushes the ground while it still has a way to go, or while it moves: whoever goes faster and faster comes down farther ahead than it seemed a moment ago. Toes that point down need more room, and all of it is over when the foot lands
    g.up = max(g.up, min(path && gait && !g.long ? .026 : .05, hypot(X1 - g.x, Y1 - g.y) * (path && share > .5 && gait && !g.long ? .4 : .5)) * ease(min(1, u / .12)), path && gait && !g.long && dt ? min(.026, hypot(g.x - x0, g.y - y0) / dt * .06) * (1 - 1.2 * clamp(g.p, -.5, 0)) * ease(min(1, u / .12)) * ease(min(1, (1 - u) / .05)) : 0);
    if (u >= 1 && (!gait || g.stand || g.long)) { g.on = true; g.since = 0; g.z = ground(g.x, g.y, Z); F.last = i; F.rest = 0; if (gait && !g.stand && !(g.long && landing(i))) lift(g, 0, t); }
  });
}
