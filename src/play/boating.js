// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Driving the motorboat in metres and seconds: W goes, S slows down and then backs up, A and D steer, Q and E steer hard. The engine
// pushes at the stern, so the boat swings round its bow and slides outwards a little, lifts itself out of the water with speed and
// leans into its turns, and it follows the waves that you see. It bumps softly into docks, boats, walls and shores, nothing breaks,
// and it can be tied up at any dock or beach. Loads after the start and puts itself into the list of vehicles.
import { Outboard } from '../sound/outboard.js';
import { VEHICLES } from './vehicles.js'; import { stands } from './resume.js';
import { Motorboat } from './motorboat.js'; import { moving, trail } from '../world/wakes.js';
import { rise } from '../world/heave.js'; import { swell } from '../world/swell.js';
const G = 9.81, STEP = 1 / 120, { PI, abs, atan2, cos, exp, hypot, max, min, sign, sin } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const SPEC = {
  label: 'Boat',
  mass: 980,                                            // kg: an open boat of 5.5 m with its engine, fuel and one person
  push: 4300, boost: 7200, back: 3000,                  // N at the propeller: usual, with boost, and backwards or braking
  top: 80, fast: 80 / 3.6, reverse: 2.4,                // km/h with boost, about what 115 hp do for such a boat; the same in m/s; m/s backwards
  round: 8.5, tight: 6,                                 // m, the smallest circle at walking speed, and with Q or E
  turn: 4.1, hard: 6.4,                                 // m/s² to the side at speed, and with Q or E
  roam: 250,                                            // m past the edge of the map, where it turns back
  seat: [-.42, 1.5, .5], far: [8.6, 3.1], view: 'chase',        // m: the eyes at the helm, ahead, up and to the right; behind and above, from outside
};
// How the water holds it back, N: the hill of water it pushes up first, then only spray and air
export const drag = (v) => 1550 * (1 - exp(-((v / 3.6) ** 2))) + 40 * v + 3.6 * v * v;
// Where the hull can touch, ahead and to the right in metres, and half its length and width
export const HULL = [[2.9, 0], [2.3, .62], [2.3, -.62], [1.2, 1], [1.2, -1], [-.6, 1.08], [-.6, -1.08], [-2.5, .95], [-2.5, -.95]], LONG = 2.7, WIDE = 1.08;

export function launch(r) { r.fl = { boat: true, up: false, ground: false, gas: 0, helm: 0, rise: 0, sway: 0, turn: 0, slam: 0, wet: r.sky.sea, vz: 0, vp: 0, vl: 0, home: 0, look: 0, dip: 0, held: 0, hits: 0, boxes: [], sprays: [] }; r.v = r.vz = r.steer = r.slide = r.spin = r.sharp = r.lean = r.pitch = r.left = r.kx = r.ky = 0; r.air = false; return r.fl; }

// ---- what is in the way ---------------------------------------------------------------------------------------------
// At a point of the hull: 0 open water, 1 land, 2 a dock or a low bridge, 3 a ship or a wall
export function shut(r, x, y) {
  const { sky, t } = r, w = sky.water(x, y); if (w === null) return 1; if (sky.ships?.over(x, y)) return 3; if (!sky.inCity(x, y)) return 0; if (t.surface(x, y, w + 2.1) > w + .2) return 2;
  for (const s of r.city.wallsNear(x, y)) { if (s.top < w + .25 || s.bot > w + 1.7) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, k = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(x - s.ax - dx * k, y - s.ay - dy * k) < .22) return 3; } return 0;
}
// Boats close by as boxes: those that lie there and those under way
let grid = null; const CELL = 24;
function others(r, reach = 14) {
  const b = r.sky.man.boats || [], out = []; if (grid?.of !== b) { grid = new Map(); grid.of = b; for (let i = 0; i < b.length; i += 6) { const k = `${Math.floor(b[i] / CELL)},${Math.floor(b[i + 1] / CELL)}`; grid.get(k)?.push(i) || grid.set(k, [i]); } }
  const n = Math.ceil((reach + 14) / CELL), i0 = Math.floor(r.x / CELL), j0 = Math.floor(r.y / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) for (const k of grid.get(`${i0 + i},${j0 + j}`) || []) if (hypot(b[k] - r.x, b[k + 1] - r.y) < b[k + 3] / 2 + reach) out.push({ x: b[k], y: b[k + 1], a: b[k + 2], l: b[k + 3] * .49, w: b[k + 4] * .46 });
  for (const { b: q, wide } of moving) if (q !== wake && hypot(q.x - r.x, q.y - r.y) < wide * 2 + reach) out.push({ x: q.x, y: q.y, a: q.a, l: wide * 1.55, w: wide * .5, go: q }); return out;
}
// how far a point is inside such a boat, whose bow is narrow, and the way out: [n east, n north, m], or null
function inside(b, x, y) {
  const q = b.go || b, c = cos(q.a), s = sin(q.a), u = c * (x - q.x) + s * (y - q.y), o = c * (y - q.y) - s * (x - q.x), w = b.w * (1 - .85 * max(0, (u / b.l - .3) / .7) ** 2); if (abs(u) > b.l || abs(o) > w) return null;
  const e = sign(o) || 1; if (b.l + u < w - abs(o)) return [-c, -s, b.l + u]; const k = u > b.l * .3 ? .5 : 0; return [(-s * e + c * k) / hypot(1, k), (c * e + s * k) / hypot(1, k), w - abs(o)];
}
const at = (r, p, o, x = r.x, y = r.y, a = r.a) => [x + cos(a) * p + sin(a) * o, y + sin(a) * p - cos(a) * o];
// room for the whole hull at a place
export const room = (r, x, y, a) => { const all = others({ sky: r.sky, x, y }, 6); return HULL.every(([p, o]) => { const [u, v] = at(r, p, o, x, y, a); return !shut(r, u, v) && !all.some((b) => inside(b, u, v)); }); };

// Everything the hull touches pushes it back at that point, softly, so it also swings away from it
function touch(r, f, dt) {
  let any = 0; const c = cos(r.a), s = sin(r.a); let vx = c * r.v + s * f.sway, vy = s * r.v - c * f.sway;
  const hit = (dx, dy, nx, ny, deep, soft, go) => {
    any = 1; const lever = dx * ny - dy * nx, into = (vx - f.turn * dy) * nx + (vy + f.turn * dx) * ny - (go ? go.v * (cos(go.a) * nx + sin(go.a) * ny) : 0); if (into < 0) {
      const J = -into * (1 + (into < -.8 ? soft : 0)) / (1 + lever * lever / 2.4); vx += nx * J; vy += ny * J; f.turn = clamp(f.turn + lever * J / 2.4, -1.6, 1.6); const rub = 1 - min(.25, J * .05); vx *= rub; vy *= rub;
      if (into < -1.2) { r.bump = min(1, max(r.bump, -into / 9)); f.slam = max(f.slam, min(.8, -into / 9)); f.vl += clamp((nx * s - ny * c) * -into * .12, -.7, .7); if (into < -3) r.note = 'bump'; f.hits++; }
    } const k = min(deep, .03); r.x += nx * k; r.y += ny * k;
  };
  for (const [p, o] of HULL) {
    const dx = c * p + s * o, dy = s * p - c * o, x = r.x + dx, y = r.y + dy, what = shut(r, x, y); if (what) {
      let nx = 0, ny = 0; for (const d of [.7, 1.6, 3.2]) for (let k = 0; k < 12; k++) { const a = k * PI / 6, u = cos(a), v = sin(a); if (!shut(r, x + u * d, y + v * d)) { nx += u / d; ny += v / d; } } let l = hypot(nx, ny); if (l < .05) { nx = -dx; ny = -dy; l = hypot(nx, ny); }
      hit(dx, dy, nx / l, ny / l, 1, what === 1 ? .04 : .28);
    } else for (const b of f.boxes) { const q = inside(b, x, y); if (q) hit(dx, dy, q[0], q[1], q[2], .28, b.go); }
  }
  // and their corners against our side
  for (const b of f.boxes) { const q = b.go || b, m = cos(q.a), n = sin(q.a); for (const [p, o] of [[1, 0], [.35, 1], [.35, -1], [-1, 1], [-1, -1], [-.4, 1], [-.4, -1]]) { const x = q.x + m * p * b.l - n * o * b.w, y = q.y + n * p * b.l + m * o * b.w, dx = x - r.x, dy = y - r.y, u = c * dx + s * dy, v = s * dx - c * dy, w = WIDE * (1 - .9 * max(0, (u - .9) / 1.9) ** 2); if (abs(u) > LONG || abs(v) > w) continue; const e = -sign(v) || 1; hit(dx, dy, s * e, -c * e, w - abs(v), .28, b.go); } }
  if (any) { r.v = vx * c + vy * s; f.sway = vx * s - vy * c; } f.held = any ? min(1, f.held + dt * 4) : max(0, f.held - dt * 2);
}

// ---- how it moves ---------------------------------------------------------------------------------------------------
export function sail(r, dt, inp) {
  const f = r.fl?.boat ? r.fl : launch(r); r.lost = null; r.want = 0; r.note = null; r.left = min(r.left + dt, .1); f.look -= dt; if (f.look <= 0) { f.look = .1; edge(r, f); f.boxes = others(r); f.wet = r.sky.water(r.x, r.y) ?? f.wet; }
  while (r.left >= STEP) { step(r, f, STEP, inp); r.left -= STEP; } if (![r.x, r.y, r.z, r.a, r.v, f.sway].every(Number.isFinite)) free(r);
}
// past the end of the map it turns round by itself until it is on its way in again
function edge(r, f) { const e = r.sky.e, x = r.x + cos(r.a) * r.v * 2, y = r.y + sin(r.a) * r.v * 2, out = max(e[0] - x, x - e[2], e[1] - y, y - e[3]), home = wrap(atan2((e[1] + e[3]) / 2 - r.y, (e[0] + e[2]) / 2 - r.x) - r.a); f.home = (f.home ? out > -20 || abs(home) > .5 : out > r.spec.roam) ? home || .01 : 0; }

function step(r, f, dt, inp) {
  const S = r.spec; let go = clamp(inp.go || 0, -1, 1), turn = clamp(inp.turn || 0, -1, 1), sharp = !!inp.sharp, boost = !!inp.fast && go > 0; if (f.home) { r.note = 'edge'; go = max(go, .6); turn = -clamp(f.home * 1.5, -1, 1); sharp = boost = false; }
  const v = r.v, fast = abs(v), most = min(r.limit || 30, S.top) / 3.6, push = boost ? S.boost : S.push;
  // ---- the lever: enough gas to hold the speed of the mode, all of it below that. It moves a moment after the key, as a hand does
  const gas = go > 0 ? go * clamp(drag(max(v, 0)) / push + (most - v) / 1.3, 0, 1) : go < 0 ? go * (v > .3 ? 1 : .45 * clamp((S.reverse + v) / .6, 0, 1)) : 0; f.gas += (gas - f.gas) * min(1, dt * 4); r.drive = max(0, f.gas);
  r.v += (f.gas > 0 ? f.gas * push : f.gas * S.back) / S.mass * dt; { const d = drag(abs(r.v)) / S.mass * dt; r.v -= sign(r.v) * min(abs(r.v), d); }
  // ---- the wheel: a circle of a few metres when slow, and at speed as tight as the water holds the hull. At a standstill the engine alone turns it
  f.helm += (turn - f.helm) * min(1, dt * (turn ? 3.4 : 4.6)); f.tight = (f.tight || 0) + ((sharp ? 1 : 0) - (f.tight || 0)) * min(1, dt * 5); const mix = (a, b) => a + (b - a) * f.tight, rate = min(fast / mix(S.round, S.tight), mix(S.turn, S.hard) / max(fast, 1)) * sign(v || 1), spot = .42 * (1 - smooth(0, 3, fast)) * (go < 0 ? -1 : 1);
  f.turn += (-f.helm * (rate + spot) - f.turn) * min(1, dt * mix(2.6, 3.6)); r.a = wrap(r.a + f.turn * dt); const c = cos(r.a), s = sin(r.a);
  f.sway += (f.turn * r.v - f.sway * (1.3 + .24 * fast + .5 * abs(f.sway)) * mix(1, .7)) * dt; r.v -= f.turn * f.sway * dt; r.x += (c * r.v + s * f.sway) * dt; r.y += (s * r.v - c * f.sway) * dt; r.dist += abs(r.v) * dt; r.steer = -f.helm; r.bump *= 1 - min(1, dt * 4); r.scrape = 0;
  if (fast > .01 || f.held || abs(f.sway) > .01 || abs(f.turn) > .01) touch(r, f, dt);
  float(r, f, dt, (r.v - v) / dt);
}
let stirred = () => 0;                                 // the wakes of others around it, see ripples.js. Only those ahead: behind and below, it is its own
// It rides on the waves that you see: the water at bow, stern and both sides carries it, and the hull is too heavy to follow every ripple
function float(r, f, dt, more) {
  const { sky } = r, v = r.v, c = cos(r.a), s = sin(r.a), h = (p, o) => { const x = r.x + c * p + s * o, y = r.y + s * p - c * o; return swell(x, y) + (sky.surf ? rise(sky.surf, x, y) : 0); };
  const ahead = stirred(r.x + c * 4.4, r.y + s * 4.4) * .7, bow = h(2, 0) + ahead, stern = h(-2, 0), right = h(0, 1), left = h(0, -1), soft = 1 - .45 * f.rise; f.rise += (smooth(4.4, 9, v) - f.rise) * min(1, dt * 1.3);
  const lift = f.wet + (bow + stern + right + left) / 4 * soft + .03 * f.rise, trim = .012 + .046 * f.rise + .075 * exp(-(((v - 4.8) / 1.9) ** 2)) * clamp(f.gas * 1.6, 0, 1) + clamp(more, -4, 4) * .007, tip = atan2(bow - stern, 4) * .85 * soft + trim, bank = clamp(-f.turn * v / G * .66, -.33, .33) * smooth(2, 7, abs(v)) + atan2(left - right, 2) * .8 * soft;
  f.vz += ((lift - r.z) * 42 - f.vz * 9.8) * dt; r.z += f.vz * dt; f.vp += ((tip - r.pitch) * 30 - f.vp * 8.8) * dt; r.pitch += f.vp * dt; f.vl += ((bank - r.lean) * 19 - f.vl * 7) * dt; r.lean += f.vl * dt;
  const deep = bow - (r.z - f.wet + sin(r.pitch) * 2), falls = (deep - f.dip) / dt; f.dip = deep; if (falls > .7 && v > 5) f.slam = max(f.slam, min(.7, falls * .4));      // the bow comes down on a wave
}

// ---- getting in and out ---------------------------------------------------------------------------------------------
const stall = (r) => r.stall('motorboat'), where = (r) => { const q = stall(r); return q.left || q.home; };
// Put down at a place, or at the nearest one with room for it
export function settle(r, x, y, a) {
  const f = launch(r); let best = null; if (r.sky.water(x, y) !== null && room(r, x, y, a)) best = [x, y, a]; else for (let d = 2; d < 700 && !best; d += d < 30 ? 2 : 10) for (let k = 0, n = Math.ceil(d < 30 ? 12 : d * .4); k < n && !best; k++) { const u = x + cos(k / n * 2 * PI) * d, v = y + sin(k / n * 2 * PI) * d; if (r.sky.inCity(u, v) && r.sky.water(u, v) !== null) for (const e of [a, a + PI / 2, a + PI, a - PI / 2]) if (room(r, u, v, e)) { best = [u, v, wrap(e)]; break; } }
  if (!best) { const h = stall(r).home; best = h ? [h.x, h.y, h.a] : [x, y, a]; } [r.x, r.y, r.a] = best; f.wet = r.sky.water(r.x, r.y) ?? r.sky.sea; r.z = f.wet; return f;
}
// its side is close enough to step over: from a dock, or with wet feet from a beach
export const beside = (r) => { const p = r.sky && where(r); if (!p || r.air) return false; const c = cos(p.a), s = sin(p.a), u = clamp(c * (r.x - p.x) + s * (r.y - p.y), -2.4, 2.6); return hypot(p.x + c * u - r.x, p.y + s * u - r.y) < 4.6 && abs(r.z - (p.z ?? r.sky.sea)) < 3.4; };
export function board(r) { const p = where(r); r.walk = false; stall(r).left = null; const f = launch(r); r.x = p.x; r.y = p.y; r.a = p.a; f.wet = r.z = r.sky.water(p.x, p.y) ?? r.sky.sea; if (!room(r, r.x, r.y, r.a)) settle(r, p.x, p.y, p.a); }
// Out onto a dock or a shore beside it, the place that is nearest to the helm
export function ashore(r) {
  const f = r.fl; if (!f?.boat || hypot(r.v, f.sway) > 2.2) return false; let best = null; const q = stall(r), h = q.home;
  for (const d of [.7, 1.2, 1.8, 2.5, 3.3, 4.2]) { for (const [p, o] of HULL.concat([[.3, 1.08], [.3, -1.08], [-1.6, 1.05], [-1.6, -1.05], [-2.6, 0]])) { const e = p > 2.5 ? 0 : p < -2.55 ? PI : -sign(o) * PI / 2, [x0, y0] = at(r, p, o), x = x0 + cos(r.a + e) * d, y = y0 + sin(r.a + e) * d; if (!r.sky.inCity(x, y)) continue; const z = r.t.surface(x, y, f.wet + 3.2); if (z < f.wet + .15 || z > f.wet + 3.3 || !stands(r, x, y, z)) continue; const far = hypot(p + .4, o - .5) + d * 2; if (!best || far < best.far) best = { x, y, z, far }; } if (best) break; }
  if (!best) return false; const { x, y, z } = best; q.left = h && hypot(h.x - r.x, h.y - r.y) < 2.5 ? null : { x: r.x, y: r.y, a: r.a, z: f.wet }; const from = [r.x, r.y]; r.walk = true; r.place(x, y, [2 * x - from[0], 2 * y - from[1]], z); return true;
}
// Out of trouble: on open water close by
export function free(r) { if (!Number.isFinite(r.x + r.y)) { const h = stall(r).home; r.x = h?.x || 0; r.y = h?.y || 0; } const s = { ...r }; Object.setPrototypeOf(s, Object.getPrototypeOf(r)); settle(s, r.x + cos(r.a || 0) * -6, r.y + sin(r.a || 0) * -6, r.a || 0); r.lost = { x: s.x, y: s.y, a: s.a, wet: false, say: 'Back on open water' }; }
// after a reload: at the same place and speed, if there is room
export function again(r, s) { const f = settle(r, s.x, s.y, wrap(s.a)), same = hypot(r.x - s.x, r.y - s.y) < .5; if (same) { r.v = clamp(s.v || 0, -r.spec.reverse, r.spec.fast); f.rise = smooth(4.4, 9, r.v); r.z += .03 * f.rise; r.pitch = .012 + .046 * f.rise; } return same ? 'same' : 'moved'; }

// ---- the view: from the helm, or from behind. The horizon stays level and the camera glides over the waves: it is the boat that moves ----
export function eyes(chase, C, head, r, dt, base) {
  const k = (s) => 1 - exp(-dt / s), f = r.fl, E = chase.boat ||= {}, lively = head.motion !== 'off', yaw = clamp(head.yaw + head.side, -PI / 3, PI / 3), tip = clamp(head.pitch + head.tip, -1.15, 1.2), a0 = r.a; r.landed = 0;
  if (chase.a === null || E.z === undefined || hypot(E.x - r.x, E.y - r.y) > 30) { chase.a = a0; E.z = r.z; E.wet = f.wet; E.lean = r.lean; E.tip = r.pitch; E.fov = 0; E.pull = 1; } E.x = r.x; E.y = r.y; chase.a = wrap(chase.a + wrap(a0 - chase.a) * k(chase.first ? .10 : .42)); E.z += (r.z - E.z) * k(.22); E.lean += (r.lean - E.lean) * k(.2); E.tip += (r.pitch - E.tip) * k(.5);
  if (chase.first) {                                    // the neck keeps the head upright: it takes part of the lean of a turn, and nothing of the waves
    const [p, up, o] = r.spec.seat, c = cos(r.a), s = sin(r.a), sl = sin(E.lean), side = o * cos(E.lean) + up * sl, high = E.z + up * cos(E.lean) - o * sl + sin(E.tip) * p; C.position.set(r.x + c * p + s * side, high, -(r.y + s * p - c * side)); C.rotation.set(clamp(tip - .085 + E.tip * .35, -1.3, 1.25), chase.a + yaw - PI / 2, lively ? -clamp(E.lean, -.35, .35) * .16 * cos(yaw) : 0, 'YXZ');
  } else {
    const a = chase.a + yaw, [back, up] = r.spec.far, lift = up - clamp(tip, -.6, .28) * 5; let want = 1; for (let t = 1; t > .3; t -= .1) { const x = r.x - cos(a) * back * t, y = r.y - sin(a) * back * t; if (r.sky.top(x, y) + .4 > f.wet + lift * t || (r.sky.inCity(x, y) && r.t.surface(x, y, f.wet + 6) + .4 > f.wet + lift * t)) want = t - .1; } E.pull += (want - E.pull) * k(want < E.pull ? .12 : .7);
    const d = back * E.pull; C.position.set(r.x - cos(a) * d, f.wet + max(1.5, lift * E.pull), -(r.y - sin(a) * d)); C.rotation.set(clamp(-.14 + tip * .8, -1.3, 1.25), a - PI / 2, 0, 'YXZ');
  }
  E.fov += ((lively ? 7 * smooth(6, 22, r.v) : 0) - E.fov) * k(.6); const w = base + E.fov - (chase.first ? 0 : 6); if (abs(C.fov - w) > .02) { C.fov = w; C.updateProjectionMatrix(); }
}

// ---- words, as [keys, thumbs, controller] ----------------------------------------------------------------------------
const CARD = [
  [[['W', 'S'], 'go, and slow down or back up'], [['A', 'D'], 'steer'], [['Q', 'E'], 'steer hard'], [['←', '→'], 'look around'], [['Shift'], 'much faster'], [['C'], 'change the view'], [['V'], 'get out at a dock or a beach']],
  [[['Left thumb'], 'go and steer'], [['Right thumb'], 'look around'], [['Boost'], 'much faster']],
  [[['Left stick'], 'go and steer'], [['Right stick'], 'look around'], [['RB'], 'much faster'], [['press right stick'], 'change the view'], [['Y'], 'get out at a dock or a beach']]];
const wake = { x: 0, y: 0, a: 0, v: 0 };                // what the water draws the long wake of

Object.assign(VEHICLES, { motorboat: Object.assign(SPEC, {
  move: sail, put: settle, fits: beside, board, leave: ashore, again, free, eyes, card: CARD, found: 'Anyone can take it out. Its places are on your map now.', views: ['At the helm', 'From behind'],
  hello: ['Hold W to go, A and D to steer. V gets you out at any dock or beach.', 'Push your left thumb up to go. The vehicle button gets you out at any dock or beach.', 'Push the left stick up to go. Y gets you out at any dock or beach.'],
  stay: (r) => (abs(r.v) > 2.2 ? 'Slow down first, then step out' : 'Come closer to a dock or a beach to get out'),
}) });

// Puts the boat into the game. berths: [[east, north, heading, name], ...], each a point on the edge of a dock that lies to its left.
// There is one boat, and it waits where you left it; from 600 m on, at the berth that is nearest to you. It only changes its place while you can't see it.
export function moorings({ scene, garage, rider: r, ripples, moving: each, sound }, berths) {
  const ride = new Motorboat(scene), q = stall(r); ride.wake.ripples = ripples; stirred = (x, y) => ripples.height(x, y); ride.sky = r.sky; q.all = berths.map(([x, y, a, name]) => ({ x: x + sin(a) * 1.2, y: y - cos(a) * 1.2, a, name, z: r.sky.sea })); trail([wake], 5, 2.1); const motor = new Outboard(sound); let t = 0, was = [1e9, 0];
  const tend = () => {
    const driving = !r.walk && garage.last === 'motorboat'; if (driving) return; if (q.left && hypot(q.left.x - r.x, q.left.y - r.y) > 600) q.left = null; const near = q.all.reduce((a, b) => (hypot(b.x - r.x, b.y - r.y) < hypot(a.x - r.x, a.y - r.y) ? b : a)), out = (p) => hypot(p.x - r.x, p.y - r.y) > 170, trip = hypot(r.x - was[0], r.y - was[1]) > 80; was = [r.x, r.y];      // after a trip across the map everything is new
    if (near !== q.home && (!q.home || q.left || (out(q.home) && (trip || out(near))))) { q.home = near; if (!q.left) garage.settle('motorboat'); }
  };
  each.push((dt) => { if ((t -= dt) <= 0) { t = .5; tend(); } const on = !r.walk && garage.last === 'motorboat', p = on ? r : ride.at || r; wake.x = p.x; wake.y = p.y; wake.a = p.a; wake.v = on ? r.v : 0; motor.update(dt, on ? r : null, ride.first); });
  garage.join('motorboat', ride); tend(); garage.settle('motorboat'); return ride;
}
