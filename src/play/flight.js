// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Flying a seaplane in metres, seconds and newtons. Lift, drag, thrust and water drag are worked out as they really act. The
// pilot has the nose, the bank and the throttle, and nothing moves the throttle but the pilot. With no key held the plane flies
// level. Too slow, the wing lets go: the nose drops, and speed brings it back. Only the end of the map turns the plane round.
// In the air, on the water and sliding over the ground it follows the plain rules here. As soon as something is touched in any
// other way, contact.js takes over until it is in good order again. Nothing breaks and nobody is hurt.
//   pitch 1 nose up, -1 nose down or stay down   turn  bank to that side           sharp a steeper bank
//   go    1 faster, take off    -1 slower, brake on the water, settle             fast  much faster
//   hop   Space: as long as it is held, the nose goes on to almost straight up or down
import { KEEL, afloat, body, carried, floor, loosen, rudder, slide, strikes, swerve } from './contact.js'; import { Springs } from './springs.js'; import { good, out, pond } from './way-out.js'; import { summit, thin } from './height.js'; import { VEHICLES } from './vehicles.js';
const G = 9.81, AIR = 1.2, DEG = Math.PI / 180, STEP = 1 / 120;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// speed at which the wing can only just carry the plane, flaps out, m/s
export const stall = (s) => Math.sqrt(2 * s.mass * G / (AIR * s.wing * s.lift));
const drag = (s, v, n) => { const q = .5 * AIR * v * v * s.wing, cl = n * s.mass * G / Math.max(q, 1); return q * (s.cd0 + s.cdi * Math.min(cl, s.lift) ** 2); };

export function launch(r) { r.fl = { up: false, vz: 0, bank: 0, bankV: 0, power: 0, hold: null, hits: 0, calm: 9, look: 0, tilt: 0, warn: 0, wet: 1, ask: 0, stick: 0, bold: 0, steep: 0, loop: 0, gain: 0, brake: 0, rise: -1e9, home: 0, gas: .5, stall: 0, fell: 0, shake: 0, side: -1, drop: 0, pull: 0, tug: 0, own: 1, yaw: 0, gust: 0, body: null, sit: new Springs(6, .8), ground: false, face: null, least: -1e9, sprays: [] }; r.steer = r.slide = r.spin = r.sharp = 0; r.air = false; r.vz = 0; r.kx = r.ky = 0; return r.fl; }

// Afloat at a point, at rest
export function float(r, x, y, a) { r.x = x; r.y = y; r.a = a; r.v = 0; r.z = r.sky.water(x, y) ?? r.sky.sea; r.pitch = r.lean = 0; r.left = 0; return launch(r); }

export function fly(r, dt, inp) {
  const f = r.fl || launch(r); r.lost = null; r.want = 0; r.note = null; r.left = Math.min(r.left + dt, .1);
  f.look -= dt; if (f.look <= 0) { f.look = .1; ahead(r, inp); }
  if (typeof inp.lever === 'number') { const l = inp.lever; if (f.up) f.gas = l; inp = { ...inp, go: f.up ? 0 : l < .05 ? -1 : clamp((l - .15) / .8, 0, 1) }; }       // a lever that stays where it is left, in place of W and S
  f.vs = stall(r.spec); if (f.sprays.length > 24) f.sprays.length = 0;
  while (r.left >= STEP) { for (let n = Math.ceil(Math.max(1, Math.abs(r.v) / 115)), h = STEP / n; n--;) f.body ? thrown(r, f, h, inp) : f.up ? wing(r, f, h, inp) : f.ground ? scrape(r, f, h, inp) : hull(r, f, h, inp); r.left -= STEP; }       // never more than a metre at a time, so that it meets everything in its way
  if (![r.x, r.y, r.z, r.v, r.a].every(Number.isFinite)) rescue(r);
}

// room for the whole plane, wing tips included, on a straight and level path
function free(sky, x, y, z, a, long) {
  const c = Math.cos(a), s = Math.sin(a); for (let d = -8; d <= long; d += 2) for (let o = -9; o < 10; o += 2) { const u = x + c * d - s * o, v = y + s * d + c * o, w = sky.water(u, v), top = sky.top(u, v), b = sky.deck(u, v); if ((b && z + 5 > b[0] && z < b[1] + 1) || ((w === null || top > w + .5) && z < top + 3)) return false; } return true;
}
// At rest on the ground or a roof, where there is room for it
function settled(r, s) { const z = r.t && floor(r, s.x, s.y, s.z); if (afloat(r, s.x, s.y, s.z) !== null || !(Math.abs(z - s.z) < 2) || r.city.atWall?.(s.x, s.y, z)) return false; float(r, s.x, s.y, s.a); r.z = z + KEEL; r.fl.ground = true; return true; }
// After a reload: afloat where it was, or level and straight at the same height and speed. If something stands there now, or right
// ahead, the plane starts on the nearest free heading, and only if there is none, higher up.
export function aloft(r, s) {
  const S = r.spec, { sky } = r, e = sky.e; if (s.ground && settled(r, s)) return 'same'; if (!s.up) { const w = sky.water(s.x, s.y); if (w !== null && sky.top(s.x, s.y) < w + .5) { float(r, s.x, s.y, s.a); return 'same'; } const o = sky.open(s.x, s.y); if (!o) return null; float(r, o.x, o.y, o.a); return 'moved'; }
  const f = launch(r), far = S.roam + 1500; r.x = clamp(s.x, e[0] - far, e[2] + far); r.y = clamp(s.y, e[1] - far, e[3] + far); r.a = wrap(s.a); r.v = clamp(s.v, S.slow, 300); f.gas = s.gas ?? throttle(S, r.v); r.pitch = r.lean = 0; r.left = 0; r.drive = 0; f.up = true; f.power = .5; f.wet = sky.water(r.x, r.y);
  const roof = sky.top(r.x, r.y), low = roof + (f.wet === null || roof > f.wet + .5 ? 4 : 1); r.z = clamp(s.z, low, Math.max(low, summit(r))); const z = r.z;
  for (let up = 0; up <= 400; up += 20) for (let k = 0; k < 24; k++) { r.z = z + up; r.a = wrap(s.a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12); if (!free(sky, r.x, r.y, r.z, r.a, r.v * 5)) continue; f.hold = r.z; return up || k || Math.abs(z - s.z) > 1 ? 'moved' : 'same'; }
  return null;
}

// ---- looking ahead, ten times a second -----------------------------------------------------------------------------
function ahead(r, inp) {
  const { sky, fl: f } = r; f.wet = sky.water(r.x, r.y); f.under = !!sky.deck(r.x, r.y); if (f.body) { f.room = 480; f.home = 0; return; } turnBack(r, f); if (!f.up) { f.room = sky.run(r.x, r.y, r.a, 700); return; }
  f.room = f.wet !== null && r.z - f.wet < 40 ? sky.run(r.x, r.y, r.a, 480) : 480; f.warn = f.home ? 0 : soon(r, inp);
}
// seconds until the path the plane is on meets something solid, or 0 when the way is free
function soon(r, inp, span = 3) {
  const { sky, fl: f } = r, v = Math.max(r.v, 25), dt = 5 / v, w = f.yaw - G * Math.tan(f.bank) / v, on = f.steep ? 5 * Math.sqrt(Math.max(0, 1 - (f.vz / v) ** 2)) : 5; let x = r.x, y = r.y, a = r.a;
  for (let t = dt; t <= span; t += dt) {
    a += w * dt; x += Math.cos(a) * on; y += Math.sin(a) * on; const z = r.z + f.vz * t, c = Math.cos(a), s = Math.sin(a), wet = sky.water(x, y); if (wet !== null && z < wet + 2) { if (sky.top(x, y) < wet + .5) return f.vz < -9 ? t : 0; }
    for (const o of [0, -4, 4, -9, 9]) { const px = x - s * o, py = y + c * o, d = sky.deck(px, py), q = sky.water(px, py), top = sky.top(px, py); if ((d && z + 2 > d[0] && z < d[1]) || ((q === null || top > q + .5) && z < top + .5)) return t; }
  } return 0;
}
// How far past the edge of the map the plane will be in a few seconds, in metres. The city's own data says where the edge is,
// and a fast plane looks further ahead, so it starts its turn earlier.
export function beyond(r) { const e = r.sky.e, x = r.x + Math.cos(r.a) * r.v * 3.5, y = r.y + Math.sin(r.a) * r.v * 3.5; return Math.max(e[0] - x, x - e[2], e[1] - y, y - e[3]); }
// One wide banked turn, always the same way round, until the plane points inward again. It rises over whatever stands there.
function turnBack(r, f) {
  const e = r.sky.e, home = wrap(Math.atan2((e[1] + e[3]) / 2 - r.y, (e[0] + e[2]) / 2 - r.x) - r.a); if (f.home ? Math.abs(home) < .75 : beyond(r) > r.spec.roam && Math.abs(home) > 1.2) f.home = f.home ? 0 : home < 0 ? 1 : -1; f.rise = -1e9; if (!f.home) return;
  const v = Math.max(r.v, 25), w = -G * Math.tan(f.home * round(v)) / v; let x = r.x, y = r.y, a = r.a; for (let t = 10 / v; t < 9; t += 10 / v) { a += w * 10 / v; x += Math.cos(a) * 10; y += Math.sin(a) * 10; f.rise = Math.max(f.rise, (Math.max(...[0, -12, 12].map((o) => r.sky.broad(x - Math.sin(a) * o, y + Math.cos(a) * o))) + 25 - r.z) / Math.max(1, t)); }
}
// the bank it turns back with: 42 degrees, and more when it is so fast that the turn would grow wider than this
const round = (v) => clamp(Math.atan(v * v / (G * 800)), 42 * DEG, 71 * DEG);

// ---- in the air -----------------------------------------------------------------------------------------------------
function wing(r, f, dt, inp) {
  const S = r.spec, vs = stall(S), land = f.wet === null && r.sky.inCity(r.x, r.y) && !r.sky.hard(r.x, r.y) ? r.z - KEEL - r.t.ground(r.x, r.y) : 1e9, over = f.wet === null ? land : r.z - f.wet, go = clamp(inp.go, -1, 1), back = !!f.home, pitch = clamp(inp.pitch || 0, -1, 1);
  // Take up a fresh pull or push sooner. Keep the old release, and soften at low airspeed.
  f.stick += (pitch - f.stick) * Math.min(1, dt * (9 + (pitch && !back ? 11 * smooth(S.off, S.free, r.v) : 0)));
  const landing = f.steep < .2 && f.wet !== null && !(f.stick < -.05) && Math.abs(f.bank) < .5 && low(f, over, go);
  // W and S move the throttle along with the speed, and it stays where it is left. Held on at the slowest speed, S closes it. A
  // trigger that is pressed only a little does the same more slowly: go is how much of it is asked for.
  if (go > 0) f.gas = Math.max(f.gas, throttle(S, r.v)); else if (go < 0) f.gas = r.v > S.slow * 1.08 ? Math.min(f.gas, throttle(S, r.v)) : Math.max(0, f.gas + go * .13 * dt);
  const even = Math.max(level(S, f.gas), landing ? S.slow : 0);
  // Below its slowest speed the wing carries less and less, and once it has let go it needs some speed to catch the air again. You
  // feel it coming (f.shake, 0 to 1): it answers late, the nose grows heavy and one wing slowly drops. It never shakes.
  const slowly = landing ? 0 : 1, load = 1 / Math.max(.25, Math.cos(f.bank)); if (r.v < vs * Math.sqrt(Math.min(load, 2.6)) * .99 && slowly) { if (!f.stall) { f.fell = 1; f.side = f.bank > .02 ? 1 : -1; } f.stall = 1; f.hold = null; } else if (r.v > vs * 1.16 || !slowly) f.stall = 0; f.fell = Math.max(0, f.fell - dt * .4); f.shake += (slowly * Math.max(f.stall, 1 - smooth(vs * 1.02, vs * 1.13, r.v)) - f.shake) * Math.min(1, dt * 7); f.drop += (f.stall * f.side - f.drop) * Math.min(1, dt * 1.6); if (f.shake > .3) r.note = 'slow';
  // The nose: it moves as long as the key is held, up to a limit, and comes back to level by itself. The limit is the climb the
  // engine can keep up, and more as long as there is speed to spend, so a long climb settles at a gentle one.
  const keen = mix(.6, 1, smooth(S.slow, S.cruise, r.v)) + .4 * smooth(S.cruise, 92, r.v), turnRate = Math.min(S.nimble * DEG * keen, 32 / Math.max(r.v, 30)), air = thin(r), high = S.nose * DEG * (1 - .4 * smooth(S.fast, S.boost, r.v)) * air * steepest(S, r.v, f.gas, Math.max(0, go), inp.fast && !back), p = Math.abs(f.stick) < .02 ? 0 : f.stick;
  // Space: the nose goes on, almost straight up or down, and sooner. Nothing pays for it but the speed there is
  const bold = f.bold = clamp(f.bold + (inp.hop && !back ? dt * 4 : -dt * 1.6), 0, 1), up = mix(high, S.loop * DEG * air, bold), down = -mix(S.dive, S.loop, bold) * DEG, share = Math.min(1, Math.abs(p) * 1.15), rate = mix(turnRate, Math.min(S.swift * DEG, 44 / Math.max(r.v, 30)), bold);
  // The nose turns about the wings. Banked, a part of the pull goes into the turn and only the rest into the climb, and on its
  // side it is nearly all turn. The wing can only give what it has left over from holding the plane up in that bank.
  const q = .5 * AIR * r.v * r.v * S.wing, lifts = q * S.lift / (S.mass * G) * (1 - .38 * Math.abs(f.drop)), along = back ? 1 : Math.max(0, Math.cos(f.bank)), across = back ? 0 : Math.sin(f.bank), direct = Math.abs(across);
  const strong = Math.min(Math.max(mix(3.6, 5, direct), 1 + mix(.3, .38, direct) * r.v / G), lifts), spare = Math.max(0, p > 0 ? strong - 1 / Math.max(.25, along) : 3 + 1 / Math.max(.25, along)) * G / Math.max(r.v, 20);
  const roof = p * rate * (p > 0 ? 1 - .5 * f.shake : 1), bends = clamp(roof, -spare, spare), was = f.ask; let ease = 0;
  if (p < 0) f.least = -1e9; const reach = (p > 0 ? up * share : down * share) * Math.sqrt(along); if (p && (p > 0 ? f.ask < reach : f.ask > reach)) { ease = Math.min(1, .1 + Math.abs(reach - f.ask) * 12); f.ask += mix(roof, bends * ease, direct) * along * (p * f.ask < 0 ? mix(2.2, 1.2, bold) : 1) * dt; f.ask = p > 0 ? Math.min(f.ask, reach) : Math.max(f.ask, reach); } else f.ask *= 1 - Math.min(1, dt * 1.9); if (p) f.hold = null; f.ask = clamp(f.ask, down, up);
  if (r.z > f.least) f.least = -1e9; let vz = r.v * Math.sin(f.ask); if (!p && !f.steep && Math.abs(f.ask) < 1.4 * DEG) { f.hold ??= Math.max(r.z + f.vz * .55, go < 0 ? -1e9 : f.least); vz = clamp((f.hold - r.z) * .6, -2.5, 4); }
  // low over open water with the throttle back it settles softly by itself. The nose, held up or down, always has the last word
  if (landing && !p && r.v < S.skim && f.vz < 3) { const soft = -(.55 + Math.max(0, over) * .21); if (f.room > stopping(r.v) + over * 6 || over < 1.2) { vz = Math.max(Math.min(vz, soft * .8), soft); f.hold = null; } else r.note = 'short'; }
  // on its side the wing can't hold the height, with the nose up either: that only slows the sinking
  const side = back ? 0 : smooth(56 * DEG, S.hard * DEG, Math.abs(f.bank)); if (side) { f.hold = null; vz -= 11 * side; }
  if (back) { r.note = 'edge'; if (f.rise > -3) { vz = Math.max(vz, clamp(f.rise * 1.2, 0, 24)); f.hold = null; f.ask = Math.max(0, f.ask); } } else if (f.warn) r.note = 'ahead';
  const hard = !!inp.hard || (inp.rim && Math.abs(inp.turn) > .85); let bank = back ? f.home * Math.min(round(r.v), Math.acos(clamp((vs * 1.05 / r.v) ** 2, .2, 1))) : tilt(S, inp) * DEG;      // the same at every height and speed: what the wing then can't carry, it drops
  // Wings level the path follows the nose softly. The further it banks, the more directly, in the climb and in the turn alike, so that
  // the two always add up to one pull straight through the roof.
  const bend = p * (f.ask - was) > 0 ? direct * (f.ask - was) / dt * r.v * Math.cos(f.ask) : 0;
  // Once the climb is as steep as it gets, a gentle bank ends the pull there, and a steep one goes on tightening the turn.
  const held = bends * mix(direct, 1, ease); f.pull += (held - f.pull) * Math.min(1, dt * 2.6);
  // The turn at the end of the map goes its own way: the pull fades out of it within half a second, and in again after it.
  if (!back) f.tug = mix(f.pull, held, direct);
  f.own = clamp(f.own + (back ? -2 : 2) * dt, 0, 1);
  const lean = Math.sin(f.bank), roofward = f.tug * f.own; f.yaw = -roofward * lean / Math.max(.3, Math.cos(f.ask));
  // the ailerons roll the plane softly towards that bank; the nose follows from the lift alone
  const acc = (hard ? 17 : 11) * keen * keen * (bank - f.bank) * (1 - .6 * f.shake) - (hard ? 7.4 : 6.2) * keen * f.bankV + f.drop * .5; f.bankV += acc * dt; f.bank += f.bankV * dt; r.lean = f.bank;
  const cb = Math.cos(f.bank), n = clamp((1 + (clamp((vz - f.vz) * 2.6, -9, Math.max(21, .3 * r.v)) + bend) / G) / cb, p < 0 ? -2 * direct : 0, strong);      // the faster, the harder the wing can pull: a fast dive can still be flown out of
  // Steep is flown along its own path: the wing bends it, as hard as the speed lets it, and once that is spent the nose falls through.
  // Only Space leads into it, and it lasts until the path is moderate again, so that letting go never jerks.
  f.steep = bold && p ? Math.min(1, f.steep + dt * 4) : Math.abs(f.vz) > .44 * r.v ? f.steep : Math.max(0, f.steep - dt * 1.2);
  // Once the climb has reached its limit a held pull still tightens the turn, and that costs speed as well.
  const extra = Math.max(0, roofward * r.v / G), only = clamp(extra + 1 / cb - n, 0, extra);
  let g = (n * cb - 1) * G, pull = only ? Math.hypot(n * cb, (n + only) * lean) : n;
  if (f.steep) {
    const v = Math.max(r.v, 12), path = Math.asin(clamp(f.vz / Math.max(r.v, 8), -1, 1)), lies = Math.cos(path), can = Math.min(Math.max(mix(3.6, 5, bold), 1 + mix(.3, .45, bold) * v / G), lifts) * cb; f.loop += (Math.max(-.95, clamp((f.ask - path) * 4, -(1.5 + lies) * G / v, (can - lies) * G / v) - f.shake * smooth(-.5, .2, path)) - f.loop) * Math.min(1, dt * 6);
    g = mix(g, r.v * lies * f.loop + f.gain * f.vz / Math.max(r.v, 8), f.steep); pull = mix(n, clamp((f.loop * v / G + lies) / Math.max(cb, .3), 0, 12), f.steep);
  } else f.loop = 0;
  f.vz += g * dt; const climb = f.vz / Math.max(r.v, 10);
  // The propeller pulls with the power that the throttle is set to, less the faster it flies. Nothing else says how fast it may go:
  // the air holds it back, weight pulls it down a dive, and level again it keeps what it has gained until the air has taken it.
  // Only S works against it, and a throttle that is closed all the way: then the propeller is turned by the air, and brakes.
  const hot = inp.fast && go >= 0 && !back, D = drag(S, r.v, 1 + (pull - 1) * .7), shut = (1 - clamp(f.gas / IDLE, 0, 1)) * .12 * smooth(8, 20, r.v), have = hot ? hurry(S, r.v) : power(S, r.v, f.gas, Math.max(0, go)) * (go > 0 || p > 0 ? 1 : 1 + .9 * smooth(0, 5, even - r.v) * smooth(-.1, -.03, -climb));
  f.brake += (Math.max(0, -go) - f.brake) * Math.min(1, dt * 5); const ask = S.mass * (mix(even, Math.min(even, S.slow), -go) - r.v) * .55 + drag(S, r.v, 1), T = go < 0 ? clamp(ask, -(.12 * -go + .16 * f.brake) * S.mass * G, have) : have - (shut + .16 * f.brake) * S.mass * G;
  f.gain = (T - D) / S.mass - G * climb; r.v = Math.max(r.v + f.gain * dt, 8); f.power += (clamp(T / S.thrust * 1.6, .12, hot ? 1.25 : 1) - f.power) * Math.min(1, dt * 3); r.drive = Math.min(1, f.power);
  // Now and then a gust rocks it and lets it drift a little, more so higher up and in bad weather. Hands off it settles by itself.
  f.gust = 0; let drift = 0; if (r.wind && !back) { const w = r.wind.at(r.x, r.y, r.z, f.air ||= {}), k = Math.min(1.5, w.v / 6) * smooth(15, 320, over < 1e8 ? over : r.z); f.gust = w.gust * Math.min(1, k); f.bankV += w.side * .75 * k * dt; f.vz += w.up * 1.1 * k * dt; drift = w.side * 1.7 * k * Math.cos(f.bank); }
  r.a = wrap(r.a + (swerve(r.v, f.bank, vs) + f.yaw) * dt); r.x += Math.sin(r.a) * drift * dt; r.y -= Math.cos(r.a) * drift * dt;
  const flat = Math.sqrt(Math.max(0, r.v * r.v - f.vz * f.vz)); r.x += Math.cos(r.a) * flat * dt; r.y += Math.sin(r.a) * flat * dt; r.z += f.vz * dt; r.dist += r.v * dt; r.bump *= 1 - Math.min(1, dt * 4);
  const cl = pull * S.mass * G / Math.max(q, 1), nose = clamp(Math.asin(clamp(climb, -.97, .97)) + Math.min(cl - .75, 2.4) * .062 + f.stick * .07 * (back ? 1 : Math.cos(f.bank)) - .07 * f.shake, -mix(.65, 1.36, f.steep), mix(.65, 1.36, f.steep)); r.pitch += (nose - r.pitch) * Math.min(1, dt * 6);
  touch(r, f);
}
// The throttle, 0 to 1: half of it is the cruise, and at IDLE and above the plane can stay level.
export const IDLE = .2;
export const level = (S, g) => g > .5 ? mix(S.cruise, S.fast, g * 2 - 1) : g > IDLE ? mix(S.slow * 1.05, S.cruise, (g - IDLE) / (.5 - IDLE)) : S.slow * g / IDLE;
export const throttle = (S, v) => clamp(v > S.cruise ? .5 + (v - S.cruise) / (S.fast - S.cruise) / 2 : IDLE + (v - S.slow * 1.05) / (S.cruise - S.slow * 1.05) * (.5 - IDLE), IDLE, 1);
// the most the propeller pulls at this speed: with W held all of it (more is 1), otherwise what the throttle is set to
const all = (S, v) => Math.min(S.thrust, S.power / Math.max(v, 8) / (1 + (v / S.bite) ** 4));
const power = (S, v, g, more) => { const w = level(S, g), most = all(S, v), keep = Math.min(most, drag(S, Math.max(w, S.slow), 1) * Math.min(1, g / IDLE) * w / Math.max(v, 20)); return mix(keep, most, Math.max(more, clamp(g * 2 - 1, 0, 1) * smooth(0, 5, w - v))); };
// slow and low over the water with the throttle back: it is landing, and is let down softly
const low = (f, over, go) => over < 30 && (go < 0 || (f.gas < .215 && go <= 0));
// The bank asked for, in degrees. With keys Q or E is steeper, and both keys of a side steepest; a thumb or a
// stick stays gentle for the first half of its way and gets there at the rim, evenly.
const tilt = (S, i) => i.turn * (i.hard ? S.hard : i.sharp ? S.steep : i.rim ? mix(S.bank, S.hard, clamp(Math.abs(i.turn) * 2 - 1, 0, 1)) : S.bank);
// and with Shift
const hurry = (S, v) => Math.min(S.boostThrust, S.boostPower / Math.max(v, 8));
// how far the nose goes up at this speed, as a share of the most
function steepest(S, v, g, more, hot) { const w = level(S, g), base = hot ? S.cruise * .99 : mix(Math.min(w * .68, S.cruise * .99), S.cruise * .99, more), even = Math.asin(clamp(((hot ? hurry(S, v) : power(S, v, g, more)) - drag(S, v, 1)) / (S.mass * G), 0, 1)); return clamp((even * (1 - .5 * smooth(-base, 12 - base, -v)) + Math.max(0, v - base) * (hot ? .04 : .03 + .01 * more)) / DEG / S.nose, .08, 1); }
const stopping = (v) => v * v / 9 + 40;                 // m: floats, and the propeller pulling back
// The first touch: a gentle one on level floats is a landing, on water or on the ground. Everything else goes by contact.
function touch(r, f) {
  const what = strikes(r); if (!what || (f.vz > .1 && (what === 'floor' || what === 'water'))) return; f.least = -1e9; const sink = -f.vz, level = Math.abs(r.lean) < .13 && r.pitch > -.09, soft = sink < 2.4 && level && r.v < r.spec.skim * 1.12;
  if (what === 'water' && soft) { r.landed = clamp(sink * 1.1, .35, 3); f.up = false; f.lifted = true; f.vz = 0; f.hold = null; f.look = 0; f.touch = 1; f.home = f.warn = 0; }
  else if (what === 'floor' && soft && r.v < 38) { r.landed = clamp(.8 + sink, .8, 3); f.up = false; f.ground = true; f.vz = 0; f.hold = null; f.look = 0; f.home = f.warn = 0; }
  else loosen(r, f);
}
function thrown(r, f, dt, inp) {
  const S = r.spec; f.body.pull = (v) => inp.fast ? hurry(S, v) : power(S, v, f.gas, Math.max(0, inp.go));
  const now = body(r, f, dt, inp, f.vs); if (!now) return; f.cars = null; if (now === 'lost') { f.body = null; return rescue(r); } const ahead = Math.cos(r.a) * f.body.V[0] + Math.sin(r.a) * f.body.V[1]; f.body = null; f.look = 0; f.hold = null; f.stick = 0;
  if (now === 'air') { f.up = true; f.ground = false; f.ask = clamp(Math.asin(clamp(f.vz / Math.max(r.v, 1), -1, 1)), -.5, .35); } else { f.up = false; f.lifted = true; f.ground = now === 'ground'; r.v = ahead; f.vz = 0; }
}
function scrape(r, f, dt, inp) { const now = slide(r, f, dt, inp, f.vs); if (!now) return; if (now === 'water') { f.ground = false; f.look = 0; f.wet = r.sky.water(r.x, r.y); r.scrape = 0; f.sprays.push([r.x, r.y, f.wet, Math.min(.7, Math.abs(r.v) / 12), 0, 0]); } else if (now === 'air') { f.up = true; f.ground = false; f.vz = 1.2; f.ask = .05; f.hold = null; f.least = r.z + 6; f.gas = Math.max(f.gas, .5); f.stall = 0; f.look = 0; } else { f.ground = false; loosen(r, f); } }

// Out of trouble: on open water close by, pointing down the longest free run
export function rescue(r, why = 'Back on the water') { if (!Number.isFinite(r.x + r.y)) { r.x = r.berth?.x || 0; r.y = r.berth?.y || 0; } const o = r.sky.open(r.x, r.y) || { ...r.berth }; r.lost = { x: o.x, y: o.y, a: o.a, wet: false, say: why }; }

// ---- on the water ---------------------------------------------------------------------------------------------------
// Lift comes from speed and the nose together. As it gets faster the floats rise out of the water and skim over it, and there it
// stays until the pilot raises the nose, whatever the throttle, or until it is really fast.
function hull(r, f, dt, inp) {
  const S = r.spec, W = S.mass * G, vs = stall(S), tip = f.stick += (clamp(inp.pitch || 0, -1, 1) - f.stick) * Math.min(1, dt * 7), lift = carried(S, r.v, tip), hot = inp.fast && inp.go >= 0, go = clamp(inp.go + hot, -1, 1), sea = f.wet ?? r.z, push = Math.max(0, go) * (f.home ? clamp((S.cruise - r.v) / 4, 0, 1) : 1);
  f.shake *= 1 - Math.min(1, dt * 3); if (go > 0 && f.room < 60 && r.v < 6) r.note = 'room';
  // floats: they push a wave up to about 9 m/s, then rise onto it and skim, with less and less of them in the water
  const hump = Math.exp(-(((r.v - 8.5) / 4.5) ** 2)), wet = W * (1 - lift) * (.012 * Math.min(1, Math.abs(r.v)) + .14 * hump + .12 * smooth(6, 16, r.v) * (1 - .55 * smooth(18, 34, r.v))) + 95 * Math.min(Math.abs(r.v), 12) ** 1.35 * (1 - .75 * lift);
  const T = push * (hot ? Math.min(S.boostThrust * mix(.62, .85, smooth(S.off, S.off * 1.3, r.v)), S.boostPower / Math.max(r.v, 8)) : all(S, r.v)), back = (f.brake += (Math.max(0, -go) - f.brake) * Math.min(1, dt * 5)) * .34 * W * (r.v > 0 ? 1 : .15); f.power += ((push || (go < 0 ? .45 : .1)) - f.power) * Math.min(1, dt * 2.6); r.drive = f.power;
  const was = r.v; r.v += (T - Math.sign(r.v) * (wet + drag(S, r.v, lift)) - (r.v > 0 ? back : r.v > -2.2 ? back * .5 : 0)) / S.mass * dt; if (!push && was * r.v < 0 && go >= 0) r.v = 0; if (go < 0 && was > 0 && r.v < 0) r.v = -1e-3; if (!go && Math.abs(r.v) < .04) r.v = 0;
  // water rudders: nothing at a standstill, better and better as it moves, and wide again when it races
  const rate = rudder(r.v, 13, .6) * (1 - smooth(8, 22, r.v) * .5 - smooth(20, 40, r.v) * .18); if (f.home) r.note = 'edge'; f.tilt += (-(f.home || inp.turn) * rate * (inp.sharp ? 1.5 : 1) - f.tilt) * Math.min(1, dt * 2.6); r.a = wrap(r.a + f.tilt * dt);
  const c = Math.cos(r.a), s = Math.sin(r.a); r.x += c * r.v * dt; r.y += s * r.v * dt; r.dist += Math.abs(r.v) * dt; f.t = (f.t || 0) + dt;
  const calm = 1 - smooth(4, 20, r.v), at = (p, o) => r.sky.wave(r.x + c * p - s * o, r.y + s * p + c * o), bow = at(2.6, 0), tail = at(-3, 0), left_ = at(-.3, 1.4), right = at(-.3, -1.4), wave = (bow + tail + left_ + right) / 4 * (1 - .4 * lift);      // it rides on the waves you see
  // The floats ride on the waves like a boat on soft springs. The faster it goes and the higher the waves, the more often it leaves
  // a crest, falls as far as the wings let it, and slaps down. In a sheltered basin the water is smooth and so is the run.
  const rise = .16 * smooth(7, 16, r.v), beatf = mix(9, 6.2, 1 - calm); if (f.heave === undefined || f.lifted) { f.heave = clamp(r.z - sea - rise, -.3, .6); f.heaveV = 0; f.lifted = false; }
  for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; i < n; i++) { const free = f.heave - wave > .05; f.heaveV += (free ? -G * (1 - .8 * lift) : beatf * beatf * (wave - f.heave) - 1.5 * beatf * f.heaveV) * h; f.heave += f.heaveV * h; if (free) f.flew = (f.flew || 0) + h; else if (f.flew) { if (f.flew > .12 && f.heaveV < -.5) { const k = Math.min(1, -f.heaveV * .5); r.landed = Math.max(r.landed || 0, k); r.v *= 1 - .025 * k; f.sprays.push([r.x + c * 1.5, r.y + s * 1.5, sea, .15 + .4 * k, c * r.v * .4, s * r.v * .4]); } f.flew = 0; } }
  // at speed it skips from crest to crest and slaps down again, less where the water is calm
  const quick = smooth(34, 84, r.v) * (f.chop = .25 + .75 * Math.min(1.4, r.sky.chop?.(r.x, r.y) ?? 1)), beat = Math.sin(r.dist / 11) * .6 + Math.sin(r.dist / 17.3 + 1) * .4, hop = quick * .38 * Math.max(0, beat); if (f.hopped && hop === 0 && quick > .15) r.landed = quick * .7; f.hopped = hop > .04;
  r.z += (sea + rise + f.heave + hop - r.z) * Math.min(1, dt * (14 + quick * 6));
  const nose = .02 + hump * .115 * (push ? 1 : .6) + smooth(S.off * .75, S.off, r.v) * (tip > -.3 ? .03 + .08 * Math.max(0, tip) : 0) + (bow - tail) / 5.6 * (.35 + .65 * calm) + tip * .06 * smooth(5, 16, r.v) + quick * beat * .02 - (back ? .02 : 0); r.pitch += (nose - r.pitch) * Math.min(1, dt * 3.4); f.bank += ((right - left_) / 2.8 * (.35 + .65 * calm) * -1 - f.tilt * r.v * .012 - f.bank) * Math.min(1, dt * 3.4); f.bankV = 0; r.lean = f.bank; r.bump *= 1 - Math.min(1, dt * 5);
  // the shore, docks and boats: soft at walking speed, solid when it races
  if (r.v > 11) { f.vz = 0; const hit = strikes(r); if (hit && hit !== 'water' && (hit !== 'tree' || r.v > 20)) return loosen(r, f); } else shore(r, f, c, s);
  if (f.wet === null || afloat(r, r.x, r.y, r.z) === null) { f.vz = 0; if (r.z - floor(r, r.x, r.y, r.z) < 1.4) { f.ground = true; return; } return loosen(r, f); }
  if (go >= 0 && r.v > S.off && r.v < S.off + 2 && tip < .1 && push) r.note = 'lift';
  if (tip > .5 && r.v > S.off * (1 + .3 * (1 - tip))) { f.up = true; f.vz = .2; f.ask = 0; f.hold = null; f.least = sea + 4.2; f.gas = .5; f.stall = 0; f.look = 0; f.room = 700; }          // the wing takes over
  // really fast it comes up by itself, a few metres and no more: height is what the nose is for
  else if (push && go > 0 && tip > -.15 && r.v > S.free) { f.up = true; f.vz = .1; f.ask = 0; f.hold = sea + 5; f.least = -1e9; f.gas = .5; f.stall = 0; f.look = 0; f.room = 700; }
}
// quays, docks, boats and beaches: come to rest softly against them
function shore(r, f, c, s) {
  const { sky } = r; for (const [p, o] of [[5.2, 0], [-5, 0], [1, 6.5], [1, -6.5], [3.6, 1.6], [3.6, -1.6], [-3.6, 1.6], [-3.6, -1.6]]) {
    const x = r.x + c * p - s * o, y = r.y + s * p + c * o, high = Math.abs(o) > 5 ? 2.6 : .5, w = sky.water(x, y), low = high < 1, block = (px, py, q) => sky.top(px, py) > q + high || (low && sky.dock(px, py)); let nx = 0, ny = 0;
    if (w === null ? sky.top(x, y) > r.z + high : block(x, y, w)) { for (let k = 0; k < 12; k++) for (const d of [3, 7]) { const px = x + Math.cos(k * .5236) * d, py = y + Math.sin(k * .5236) * d, q = sky.water(px, py); if (q !== null && !block(px, py, q)) { nx += Math.cos(k * .5236); ny += Math.sin(k * .5236); } } const l = Math.hypot(nx, ny); if (l < .01) { nx = r.x - x; ny = r.y - y; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m; } else { nx /= l; ny /= l; } nx *= .12; ny *= .12; }
    else if (r.collide && high < 1) [nx, ny] = fend(r, x, y, .5); const l = Math.hypot(nx, ny); if (l < 1e-4) continue;
    r.x += nx; r.y += ny; const along = (nx * c + ny * s) / l; if (along * r.v < 0) { if (Math.abs(along * r.v) > 1.5) r.bump = Math.min(1, Math.abs(r.v) / 10); r.v *= 1 - Math.min(1, Math.abs(along)) * .5; } f.tilt += clamp((p * (-s * nx + c * ny) - o * (c * nx + s * ny)) / l, -4, 4) * .012;
  }
}
function fend(r, x, y, reach) { let nx = 0, ny = 0; for (const w of r.city.wallsNear(x, y)) { if (w.top < r.z + .2 || w.bot > r.z + 2) continue; const dx = w.bx - w.ax, dy = w.by - w.ay, L = dx * dx + dy * dy || 1, t = clamp(((x + nx - w.ax) * dx + (y + ny - w.ay) * dy) / L, 0, 1), ex = x + nx - w.ax - dx * t, ey = y + ny - w.ay - dy * t, d = Math.hypot(ex, ey); if (d < reach && d > 1e-5) { nx += ex / d * (reach - d); ny += ey / d * (reach - d); } } return [nx, ny]; }

// ---- getting in and out ---------------------------------------------------------------------------------------------
// A berth is { x, y, a, gate: [x, y] }: where the plane waits, and the spot on the dock beside it. You go there to board. It can
// also be left at any shore, or where it came to rest on land, and waits for you there.
export const GATE = 15, SHORE = 34;                      // m
const near = (r, p, d) => !!p && Math.hypot(p[0] - r.x, p[1] - r.y) < d, waits = (m, x, y, z) => near({ x, y }, [m.x, m.y], m.ground ? 14 : SHORE + 6) && !(m.ground && Math.abs(z - m.z) > 4), left = (r) => !!r.moored && waits(r.moored, r.x, r.y, r.z);      // is somebody at that place near enough to get in?
export const docked = (r) => !!r.sky && (near(r, r.berth?.gate, GATE) || left(r) || !!r.planes?.near(r));
export function board(r) {
  const p = !left(r) && r.planes?.near(r), b = r.berth; r.walk = false; if (p && !(b && Math.hypot(b.x - r.x, b.y - r.y) < Math.hypot(p.x - r.x, p.y - r.y))) { p.gate = [r.x, r.y]; r.tail = p; r.moored = null; r.planes.sync(); const at = r.planes.cast(p); float(r, at.x, at.y, at.a); return; }
  const m = left(r) ? r.moored : b; if (m === b) r.tail = r.moored = null; float(r, m.x, m.y, m.a); if (m.ground) { r.z = m.z; r.fl.ground = true; r.fl.wet = null; }
}

// On foot on the planks beside the berth, looking at the plane
export function dockside(r, b = r.berth, gate = b.gate) { r.walk = true; r.place(...gate, [b.x, b.y]); r.z = r.base = r.floor = r.t.surface(...gate, r.sky.sea + 2); r.good = [r.x, r.y, r.a, r.z]; }

// Out of the plane on land or on a roof: beside the door, on the same floor
function alight(r) {
  const here = { x: r.x, y: r.y, a: r.a, z: r.z, ground: true }, to = out(r, r.x, r.y, r.z - KEEL, (...p) => waits(here, ...p)); if (!to) return false; const [x, y, z, a] = to;
  if (pond(r, r.x, r.y, r.z - KEEL) !== null || !waits(here, x, y, z)) r.moored = r.tail = null; else r.moored = here;      // nobody gets back to it in a lake or on a narrow ledge, so it waits at its dock
  r.walk = true; r.place(x, y, [x + Math.cos(a), y + Math.sin(a)], z); if (z > r.z + 1) { r.z = z; r.on = true; } return true;      // on a roof the walker stands on top of something
}
// the spot at a berth, or the nearest good one beside it: something may stand in the way there, and whoever got in out of a jump was over the water. Or null
function planks(r, { gate: [x, y] }, back) {
  const level = (u, v) => r.t.surface(u, v, r.sky.sea + 2), z = level(x, y), dry = z > r.sky.sea; if (good(r, x, y, z, back)) return [x, y];
  for (const d of [.5, .8, 1.2, 1.7, 2.4, 3.2, 4.5, 6]) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, u = x + Math.cos(a) * d, v = y + Math.sin(a) * d, h = level(u, v); if (!(dry && Math.abs(h - z) > .4) && good(r, u, v, h, back)) return [u, v]; } return null;
}
// Steps ashore where that is possible and leaves the plane afloat there. False in the air, at speed, or too far out.
export function ashore(r) {
  const f = r.fl; if (!f || f.up || f.body || Math.abs(r.v) > 4) return false; if (f.ground) return alight(r); const b = r.berth, own = r.planes?.home(r); for (const q of [own, b]) { const at = q?.gate && (q === own || Math.hypot(r.x - b.x, r.y - b.y) < 45) && planks(r, q, (x, y, z) => (q === own ? r.planes.reach(q, { x, y, z }) : near({ x, y }, b.gate, GATE))); if (!at) continue; r.moored = null; if (q === own) r.tail = null; dockside(r, q, at); return true; }
  const here = { x: r.x, y: r.y, a: r.a };
  for (let d = 6; d <= SHORE; d += 2) for (let k = 0; k < 28; k++) {
    const a = r.a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 14, x = r.x + Math.cos(a) * d, y = r.y + Math.sin(a) * d; if (!r.sky.inCity(x, y)) continue; const quay = r.sky.water(x, y) !== null; if (quay && !r.sky.dock(x, y)) continue;      // any shore, or any dock
    const g = quay ? r.sky.sea : r.t.ground(x, y), z = r.t.surface(x, y, g + 2.5), up = r.sky.up(x, y); if (z < r.sky.sea + .45 || z > r.z + 9 || (up > 4 && z - g < 1)) continue;
    if (!good(r, x, y, z, (...p) => waits(here, ...p))) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => Math.abs(r.t.surface(x + u * (quay ? .7 : 2), y + v * (quay ? .7 : 2), z + .5) - z) > 1.2)) continue; r.moored = here; r.walk = true; r.place(x, y, [x + Math.cos(a), y + Math.sin(a)], z); return true;
  }
  return false;
}

// Why nobody gets out here, and what to do. At rest on a narrow or an unknown roof there may be no way out and no room to take off, but always this one
const stay = (r, by) => (r.fl.up ? `Land first: slow down with ${by('S', 'the lever', 'LT')} over open water` : Math.abs(r.v) > 4 ? `Slow down first: ${by('hold S', 'pull the lever down', 'hold LT')}` : r.fl.ground ? `No room to step out here. ${by('Backspace', '"To street" in the menu', '"To street" in the menu')} puts you back on the water` : 'Come closer to a dock or the shore to get out');
Object.assign(VEHICLES.seaplane, { move: fly, put: float, fits: docked, board, leave: ashore, again: aloft, rescue, stay });      // not `free`: there that is a speed, see `off`
