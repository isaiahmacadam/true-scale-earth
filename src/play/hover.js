// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Flying a helicopter in metres and seconds. The rotor pushes along its own axis: tilt the machine and it goes that way, tilt it
// further than the rotor can carry and it sinks. That is how a real one flies. What makes this one easy is a pilot's aid that
// holds the attitude: with no key held it levels itself, comes to rest in the air and keeps its height. Nothing else flies it for
// you, except that the end of the map turns it round. It bumps, bounces and tumbles off things, and nobody is ever hurt.
//   pitch 1 tilt ahead, -1 tilt back    turn  round to that side       side   bank and slide to that side (Q and E)
// The setting that turns the stick of the plane round (flip) is undone here: forward on the arrows is always forward.
//   go    1 up, -1 down                 hard  the steepest bank        fast   much faster
import { trunks } from './trunks.js';
import { afloat, floor, frame, nearbyTop, solid } from './contact.js'; import { VEHICLES } from './vehicles.js'; import { summit, thin } from './height.js'; import { alongside, below, carrier, carries, fleet, hulls, known, tall, tie } from './aboard.js'; import { door, out, pond } from './way-out.js';
const G = 9.81, DEG = Math.PI / 180, STEP = 1 / 120, HOVER = .5, NOTCH = .08;      // where the throttle holds the height, and how wide that notch is
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// What can touch: ahead, to the right and up from the middle of the floats, in metres. The rotor is a ring of points.
export const SKIDS = [[1.9, 1.15], [1.9, -1.15], [-1.7, 1.15], [-1.7, -1.15]], ROTOR = { r: 5.1, up: 3.3 };
const BODY = [[2.9, 0, 1.2], [.6, 1.05, 1.5], [.6, -1.05, 1.5], [-3.6, 0, 2.1], [-6.6, 0, 1.7], [-6.7, 0, 3.1]], DISC = Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5) * ROTOR.r, Math.sin(i * Math.PI / 5) * ROTOR.r, ROTOR.up, true]), POINTS = [...BODY, ...DISC];

export function lift(r) { r.fl = { heli: true, up: false, ground: true, vx: 0, vy: 0, vz: 0, bank: 0, bankV: 0, tip: 0, tipV: 0, turn: 0, gas: 0, power: 0, hold: null, daze: 0, home: 0, wet: null, under: 0, stuck: 0, slip: 0, bold: 0, sx: 0, sy: 0, shake: 0, gust: 0, look: 0, bar: null, boat: null, body: null, sprays: [] }; r.v = r.vz = r.steer = r.slide = r.spin = r.sharp = r.lean = r.pitch = r.left = 0; r.kx = r.ky = 0; r.air = false; return r.fl; }

// what it can stand on under a point, for something at height z: the ground, a deck, a roof, the top of a car, or water
function under(r, x, y, z) {
  const w = afloat(r, x, y, z); if (w !== null && z > w - 2) return w + r.sky.wave(x, y) * .7; if (known(r, x, y)) return Math.max(-10, below(r, x, y, z)); let g = Math.max(floor(r, x, y, z), below(r, x, y, z)); { const top = r.sky.top(x, y), roof = g === top ? r.city.roof?.(x, y, top + 1)  ?? null : null; if (roof !== null && roof > top - 1) g = roof; }      // the roof as it is drawn, where that is close to what the scan says
  for (const b of r.fl?.cars || []) { const c = Math.cos(b.a), s = Math.sin(b.a), l = c * (x - b.x) + s * (y - b.y), o = c * (y - b.y) - s * (x - b.x), top = b.z + (b.h ?? 1.5); if (Math.abs(l) < b.l && Math.abs(o) < b.w && z > top - .7) g = Math.max(g, top); } return g;
}
// the water it floats on, or null. With an end of a float on something higher it stands, also where there is a gap below its middle
const swims = (r, legs) => { const w = afloat(r, r.x, r.y, r.z + .5); return w !== null && legs.some(([g]) => g > w + .7 && g < r.z + .6) ? null : w; };
// the four ends of the floats: [height of what is below, height of the float itself]
const feet = (r, f) => { const c = Math.cos(r.a), s = Math.sin(r.a); return SKIDS.map(([p, o]) => { const z = r.z - Math.sin(f.tip) * p - Math.sin(f.bank) * o; return [under(r, r.x + c * p + s * o, r.y + s * p - c * o, z + .5), z]; }); };

// Set down at a point, at rest. In the way of something, or with nothing flat there, it hovers above the place instead.
export function settle(r, x, y, a, z) {
  r.x = x; r.y = y; r.a = a; const f = lift(r), deck = r.sky.deck(x, y)?.[1] ?? -Infinity;
  const roof = z == null ? r.city.roof?.(x, y, Infinity) : null, top = Math.max(r.sky.top(x, y), deck);
  r.z = z ?? (Number.isFinite(roof) ? Math.max(roof, deck) : top);
  const l = feet(r, f), g = l.map((q) => q[0]), high = Math.max(...g), low = Math.min(...g);
  if (high - low < 1 && Math.abs(high - r.z) < 3 && room(r, x, y, high + .1, high) && lake(r, l) === null && (swims(r, l) !== null || door(r, x, y, high))) { r.z = high; f.wet = swims(r, l); f.ground = f.wet === null; return f; } return air(r, f, Number.isFinite(roof) ? Math.max(roof, top) : top);
}
function air(r, f, from) { r.z = from + 6; while (!room(r, r.x, r.y, r.z) && r.z < from + 300) r.z += 4; f.up = true; f.ground = false; f.gas = HOVER; f.power = 1; f.hold = r.z; return f; }
// what stands at a point. Of a ship whose real shape is known, the coarse map says nothing
const block = (r, x, y, z, u) => (known(r, x, y) ? alongside(r, x, y, z, u) : solid(r, x, y, z, u));
// nothing in the way of the body or the rotor here
function room(r, x, y, z, base = z) { if (r.city.atWall?.(x, y, base)) return false; const c = Math.cos(r.a), s = Math.sin(r.a); return POINTS.every(([p, o, b]) => { return !block(r, x + c * p + s * o, y + s * p - c * o, z + b, [0, 0, 0]); }); }

export function hover(r, dt, inp) {
  const f = r.fl?.heli ? r.fl : lift(r); r.lost = null; r.want = 0; r.note = null; r.left = Math.min(r.left + dt, .1); if (f.sprays.length > 24) f.sprays.length = 0;
  if (r.city.near(r.x, r.y, 1).length && r.z - r.t.surface(r.x, r.y, r.z + 1) < 7) { if (Math.hypot(r.x - (r.gx ?? 1e9), r.y - (r.gy ?? 1e9)) > 2) r.gather(); f.cars = r.boxes.filter((b) => b.l > 1.5); } else f.cars = null;
  fleet(r, f); const { city } = r, boats = city.decks; if (!f.fleet) city.decks = null; try { fly(r, f, dt, inp); } finally { city.decks = boats; }      // no boat within reach: then the city doesn't look for one either, at any of the points
}
function fly(r, f, dt, inp) {
  carrier(r, f, dt); f.look -= dt; if (f.look <= 0) { f.look = .1; edge(r, f); const legs = feet(r, f); f.wet = swims(r, legs); f.soft = !!r.city.soft?.(r.x, r.y); f.bar = f.up ? bar(r, legs) : null; }
  while (r.left >= STEP) { step(r, f, STEP, inp); r.left -= STEP; } if (!f.up && f.boat) { const e = carries(r, f.boat.e); if (e === f.boat.e) r.raft = e; else f.boat = null; }      // from here on it is carried along, see sail() in rider.js
  if (![r.x, r.y, r.z, r.a, f.vx, f.vy, f.vz].every(Number.isFinite)) free(r);
}

// Past the end of the map it turns round by itself, over whatever stands there, until it is on its way in again.
function edge(r, f) {
  const e = r.sky.e, x = r.x + f.vx * 3, y = r.y + f.vy * 3, out = Math.max(e[0] - x, x - e[2], e[1] - y, y - e[3]), home = wrap(Math.atan2((e[1] + e[3]) / 2 - r.y, (e[0] + e[2]) / 2 - r.x) - r.a), inward = f.vx * ((e[0] + e[2]) / 2 - r.x) + f.vy * ((e[1] + e[3]) / 2 - r.y) > 0;
  if (f.home ? Math.abs(home) < .5 && inward : out > r.spec.roam) f.home = f.home ? 0 : 1; if (f.home) f.home = home || .01;
  let top = -1e9; if (f.home) for (let d = 0; d < 160; d += 20) top = Math.max(top, r.sky.broad(r.x + f.vx / 30 * d, r.y + f.vy / 30 * d)); f.over = top;
}

function step(r, f, dt, inp) {
  const S = r.spec, c = Math.cos(r.a), s = Math.sin(r.a), bx = f.boat?.vx || 0, by = f.boat?.vy || 0; let vF = (f.vx - bx) * c + (f.vy - by) * s, vR = (f.vx - bx) * s - (f.vy - by) * c; const sp = Math.hypot(vF, vR), fast = smooth(6, 20, vF);
  let side = clamp(inp.side || 0, -1, 1), lead = clamp((inp.pitch || 0) * (inp.flip ? -1 : 1), -1, 1), yaw = clamp((inp.turn || 0) - side, -1, 1), go = clamp(inp.go || 0, -1, 1), hard = !!inp.hard || (inp.rim && Math.abs(yaw) > .92), boost = !!inp.fast; if (inp.hard) yaw = side; if (inp.rim && Math.abs(yaw) > .6) side = yaw * smooth(.6, 1, Math.abs(yaw)) * fast;
  if (f.home) { r.note = 'edge'; lead = Math.abs(f.home) < 1.2 ? .8 : .15; yaw = -clamp(f.home * 1.5, -1, 1); side = yaw * .6 * fast; hard = boost = false; }

  // ---- the throttle: in the notch in the middle it keeps the height, above it climbs and below it sinks. A lever stays where it is
  // left; with keys it comes back to the notch when you let go, so that letting go is hovering. On the ground it stays closed.
  const lever = typeof inp.lever === 'number' && !go, want = lever ? inp.lever : go > 0 ? HOVER + go * .5 : go < 0 ? HOVER + go * .5 : f.up ? HOVER : Math.min(f.gas, HOVER * .5) * (f.gas > .02); f.gas = lever ? want : f.gas + clamp(want - f.gas, -dt * 2.4, dt * 2.4);
  f.power += clamp((f.gas > .02 || f.up ? 1 : .55) - f.power, -dt * .4, dt * (f.up ? 1.5 : .45)); r.drive = clamp(f.power * (.55 + .5 * f.gas), 0, 1);
  const g = Math.abs(f.gas - HOVER) < NOTCH ? 0 : (f.gas - HOVER - Math.sign(f.gas - HOVER) * NOTCH) / (.5 - NOTCH), legs = feet(r, f), low = Math.max(...legs.map((l) => l[0])), h = Math.min(...legs.map((l) => l[1] - l[0]));
  if (f.home && r.z < f.over + 25) f.hold = Math.max(f.hold ?? r.z, f.over + 25);

  if (!f.up) return stand(r, f, dt, { g, yaw, legs, low, vF, vR });

  // ---- up and down: slow, with a soft cushion of air near the ground
  // the throttle alone decides over up and down, whatever the tilt does. With speed it sinks faster, more so nose down, or S would only make a flat glide of it
  let up; const more = .15 * f.bold; if (g && !f.home) { f.hold = null; up = g > 0 ? g * S.climb * ((boost ? 1.8 : 1) + more) * thin(r) : g * S.sink * (1 + more + smooth(8, 56, vF) * (.8 + .5 * Math.max(0, lead))); }
  else if (f.hold === null && !f.home && Math.abs(f.vz) > 2.5) up = 0;      // let go: first it stops, and then it keeps the height where it stopped, so that it never swings back
  else { f.hold ??= r.z + f.vz * .52; up = clamp((f.hold - r.z) * 1.7, -2.5, f.home ? 12 : 2.5); }
  if (up < 0) up = Math.max(up, -(.5 + Math.max(0, h) * .42));
  // over crowns, or where nobody could get out: from well above it comes down slower and slower, and hovers there
  if (f.bar !== null && up < 0) up = Math.max(up, clamp((f.bar - r.z) * .5, -99, .8));
  // ---- Space: as long as it is held, every tilt goes further and comes sooner, and it fades in and out so that nothing jerks
  const bold = f.bold = clamp(f.bold + (inp.hop && !f.home ? dt * 4 : -dt * 1.6), 0, 1);
  // ---- the attitude asked for, in radians: with a key held a tilt. Let go, it levels and drifts on: only a slight tilt slows it, and
  // the last few metres a second fade into a hover by themselves. Whoever wants to stop sooner tilts it back.
  const ease = (v, most) => clamp(v * .42, -most, most), away = f.slip > dt;
  const slip = 2.4 * Math.min(1, f.slip = Math.max(0, f.slip - dt)), nose = lead > 0 ? lead * (mix(S.tilt, S.lean, +boost) + 9 * bold) * DEG : lead < 0 ? lead * mix(S.back, S.rear, bold) * DEG : Math.atan((away ? clamp((slip * (f.sx * c + f.sy * s) - vF) * .5, -4.2, 4.2) : -ease(vF, S.halt)) / G);
  const bank = side ? side * mix((hard ? 40 : 28) + 12 * bold, mix(hard ? S.hard : S.steep, hard ? S.edge : S.hard, bold), fast) * DEG : yaw && fast > .02 ? mix(Math.atan(clamp(-vR, -2.6, 2.6) / G), yaw * mix(hard ? S.steep : S.bank, S.steep, bold) * DEG, fast) : Math.atan((away ? clamp((slip * (f.sx * s - f.sy * c) - vR) * .8, -4, 4) : -ease(vR, S.halt * 1.5)) / G), firm = 1 - .85 * Math.min(1, f.daze);
  let air = 0, wave = 0; f.gust = 0; if (r.wind && !f.home) { const w = r.wind.at(r.x, r.y, r.z, f.air ||= {}), k = Math.min(1.4, w.v / 6) * smooth(8, 120, h); f.gust = w.gust * Math.min(1, k); air = w.side * k; wave = w.up * k; }
  const brisk = 1 + .18 * Math.abs(side) + .7 * bold; f.bankV += ((bank - f.bank) * 17 * brisk * firm - f.bankV * mix(3, 7.4, firm) * Math.sqrt(brisk) + air * .5) * dt; f.bank = clamp(f.bank + f.bankV * dt, -1.48, 1.48);
  f.tipV += ((nose - f.tip) * 13 * (1 + .7 * bold) * firm - f.tipV * mix(3, 6.5, firm) * Math.sqrt(1 + .7 * bold) + wave * .25) * dt; f.tip = clamp(f.tip + f.tipV * dt, -.9, .95);
  // ---- the push of the rotor, as much as it can give, along its axis
  const cb = Math.cos(f.bank), ct = Math.cos(f.tip), most = S.most * Math.max(g > 0 ? 1.25 : 1, 1 + .2 * Math.abs(side) + .3 * bold) * (1 - .75 * Math.min(1, f.daze)) * f.power, az = clamp((up - f.vz) * 3.4, -6.8, 7.5), T = Math.min((G + az) / Math.max(.2, cb * ct), most * G); if (most * G * cb * ct < G - 1 && !g) f.hold = null;
  // W always climbs: banked too far for that, it climbs slower, but it never sinks
  const lift = g > 0 && !f.daze ? Math.max(T * cb * ct, G + clamp((up * mix(.4, 1, smooth(.15, .6, cb * ct)) - f.vz) * 3.4, -6.8, 7.5)) : T * cb * ct; f.vz += (lift - G - f.vz * Math.abs(f.vz) * .004) * dt; const kick = boost && lead > 0 ? S.kick : 1;
  const slick = mix(.4, 1, smooth(.04, .36, Math.abs(f.tip)));      // level, it meets less air than with its nose down or up
  vF += (T * Math.sin(f.tip) * kick - vF * (.02 + (vF > 0 ? .00104 * slick : .012) * Math.abs(vF))) * dt; vR += (T * ct * Math.sin(f.bank) - vR * (.05 + .009 * Math.abs(vR))) * dt; f.shake = smooth(.5, 1, f.daze);
  // ---- the nose: the pedals turn it when slow, and with speed it follows the way it flies
  const spin = -yaw * S.yaw * DEG * (1 - .8 * fast) * (inp.sharp && !side ? 1.4 : 1) * (1 + .45 * bold), follow = sp > 5 ? (-G * Math.tan(clamp(f.bank, -1.2 - .05 * bold, 1.2 + .05 * bold)) / Math.max(vF, 12) - Math.atan2(vR, Math.max(vF, 1)) * 1.3) * fast : 0; f.turn += (spin + follow - f.turn) * Math.min(1, dt * mix(.9, 4.2, firm)); f.daze = Math.max(0, f.daze - dt * .62);
  f.vx = c * vF + s * vR + bx; f.vy = s * vF - c * vR + by; r.a = wrap(r.a + f.turn * dt); r.x += f.vx * dt; r.y += f.vy * dt; r.z += f.vz * dt; r.dist += sp * dt; r.v = sp * (vF < -.5 ? -1 : 1); r.lean = f.bank; r.pitch = -f.tip; r.bump *= 1 - Math.min(1, dt * 4); r.scrape = 0;
  touch(r, f, dt); land(r, f);
}

// ---- standing on its floats ------------------------------------------------------------------------------------------
function stand(r, f, dt, { g, yaw, legs, low, vF, vR }) {
  const [fr, fl, br, bl] = legs.map((l) => l[0]), wet = f.wet !== null, mid = (fr + fl + br + bl) / 4, rise = Math.atan((fr + fl - br - bl) / 2 / 3.6), roll = Math.atan((fl + bl - fr - br) / 2 / 2.3), k = Math.min(1, dt * 7);
  if (g > .02 && f.power > .86) { f.up = true; f.ground = false; f.vz = .2; f.hold = null; f.stuck = 0; r.scrape = 0; return; }
  if (r.z - low > .7) { f.up = true; f.ground = false; f.hold = null; return; }      // over the edge of something
  f.ground = !wet; const v = Math.hypot(vF, vR), grip = wet ? .25 * v + .06 * v * v : 5.2, slow = v > 1e-3 ? Math.max(0, 1 - grip * dt / v) : 0, steep = Math.max(0, Math.hypot(Math.sin(rise), Math.sin(roll)) - .42) * G * 2; vF = vF * slow - Math.sign(rise) * steep * dt * Math.abs(Math.sin(rise)) * 2; vR = vR * slow + Math.sign(roll) * steep * dt * Math.abs(Math.sin(roll)) * 2;
  f.turn += ((wet ? -yaw * .5 * f.power : 0) - f.turn) * Math.min(1, dt * 4); f.bank += (roll - f.bank) * k; f.tip += (-rise - f.tip) * k; f.bankV = f.tipV = 0; r.z += (mid - r.z) * Math.min(1, dt * (f.boat ? 60 : 12)); f.vz = 0; f.daze = Math.max(0, f.daze - dt); f.shake = 0; f.gust = 0; f.hold = null;
  const c = Math.cos(r.a), s = Math.sin(r.a), vx = c * vF + s * vR, vy = s * vF - c * vR; f.vx = vx + (f.boat?.vx || 0); f.vy = vy + (f.boat?.vy || 0); r.a = wrap(r.a + f.turn * dt); r.x += vx * dt; r.y += vy * dt; r.v = v * (vF < -.3 ? -1 : 1); r.dist += v * dt; r.lean = f.bank; r.pitch = -f.tip; r.bump *= 1 - Math.min(1, dt * 5); r.scrape = wet ? 0 : Math.min(1, v / 7); if (v > .4) touch(r, f, dt);
}
// down onto the floats: any flat surface will do, and water too
function land(r, f) {
  const legs = feet(r, f); let deep = -1e9, at = 0; legs.forEach(([g, z], i) => { if (g - z > deep) { deep = g - z; at = i; } }); if (deep < 0) return; const hit = -f.vz, [p, o] = SKIDS[at]; r.z += Math.min(deep, .12); if (hit < -.05) return;
  const flat = Math.max(...legs.map((l) => l[0])) - Math.min(...legs.map((l) => l[0])) < (f.boat ? .4 : 1.5), wet = swims(r, legs); if (hit > .25) { r.landed = Math.max(r.landed || 0, clamp(hit * .55, .3, 3.2)); if (wet !== null) f.sprays.push([r.x, r.y, wet, clamp(hit / 9, .08, 1), f.vx, f.vy]); }
  if (hit > 3.2) { r.bump = Math.min(1, hit / 9); r.note = 'bump'; f.daze = Math.max(f.daze, smooth(4, 12, hit)); f.vz = hit * (wet !== null ? .12 : .28); f.bankV += clamp(-o * hit * .12, -2, 2); f.tipV += clamp(-p * hit * .05, -1.5, 1.5); return; }      // too hard: it hops and rocks
  if (!flat) { f.vz = 0; const c = Math.cos(r.a), s = Math.sin(r.a), l = Math.hypot(p, o); away(f, -(c * p + s * o) / l, -(s * p - c * o) / l); return; }      // one float on an edge: it slides off to the free side
  if (r.city.atWall?.(r.x, r.y, r.z)) { f.vz = 0; return; }      // stay in the air until clear of the wall between the floats
  f.vz = 0; if (Math.abs(f.bank) > .35 || Math.abs(f.tip) > .35 || f.gas > HOVER + NOTCH) return; if (lake(r, legs) !== null || wet === null && !door(r, r.x, r.y, Math.max(...legs.map((l) => l[0])))) { f.bar = r.z + 1.6; f.hold = f.bar; f.vz = .4; return; } f.up = false; f.wet = wet; f.ground = wet === null; f.hold = null; f.gas = Math.min(f.gas, HOVER * .5);
}

// something under one side holds it up: for a moment it slides to the other side, until it is clear or stands
function away(f, x, y) { if (f.slip < .4) { f.sx = x; f.sy = y; } f.slip = 1.4; }

// ---- running into things --------------------------------------------------------------------------------------------
// The blades give and the body bounces: it is thrown back, rocks and turns, and a hard knock takes the rotor's strength for a
// moment, so that it drops. Then it catches itself again, if there is height enough.
// A trunk can slip between two samples on the rim. Test the whole disc at its tilt,
// then the line along the body and tail. Use the same impact as a wall at that point.
function timber(r, B) {
  let hit = null;
  for (const [x, y, top, base, w] of trunks(r, r.x, r.y, null, 16)) {
    if (top <= r.z || base > r.z + 9) continue;
    const dx = x - r.x, dy = y - r.y, U = B.U, F = B.F;
    const h = (ROTOR.up - dx * U[0] - dy * U[1]) / U[2];
    const blade = h + r.z >= base && h + r.z <= top && dx * dx + dy * dy + h * h <= (ROTOR.r + w) ** 2 + ROTOR.up ** 2;
    const p = blade ? 0 : clamp(dx * F[0] + dy * F[1], -6.5, 2.2), b = blade ? ROTOR.up : p < -2 ? 2 : 1.3;
    const a = F[0] * p + U[0] * b - dx, c = F[1] * p + U[1] * b - dy, z = r.z + F[2] * p + U[2] * b;
    const l = Math.hypot(a, c), deep = w + (blade ? ROTOR.r : p < -2 ? .35 : 1) - l;
    if (deep <= (hit?.deep ?? 0) || !blade && (z - 1 > top || z + 1 < base)) continue;
    hit = { n: l ? [a / l, c / l, 0] : [1, 0, 0], deep, point: [p, 0, b, blade] };
  }
  return hit;
}
function touch(r, f, dt) {
  const c = Math.cos(r.a), s = Math.sin(r.a); let high = nearbyTop(r); for (const [p, o] of [[0, 0], [5, 0], [-6.5, 0], [0, 5], [0, -5]]) { const x = r.x + c * p + s * o, y = r.y + s * p - c * o; high = Math.max(high, r.sky.broad(x, y), r.sky.deck(x, y)?.[1] ?? -1e9); } high = Math.max(high, tall(r, r.x, r.y)); const B = frame(r.a, r.pitch, r.lean), tree = timber(r, B);
  if (!tree && r.z > high + 2) { f.stuck = 0; return; }
  let room_ = .16, any = false;
  for (const [p, o, b, blade, hit] of tree ? [[...tree.point, tree], ...hulls(r, POINTS, ROTOR)] : hulls(r, POINTS, ROTOR)) {
    const d = [0, 1, 2].map((i) => B.F[i] * p + B.R[i] * o + B.U[i] * b), u = [f.vx, f.vy, f.vz], q = hit || block(r, r.x + d[0], r.y + d[1], r.z + d[2], u) || alongside(r, r.x + d[0], r.y + d[1], r.z + d[2], u); if (!q || (q.floor && blade && q.deep < .4)) continue;
    if (q.tree) { const k = 1 - Math.min(1, dt * (blade ? .5 : 1.1)); f.vx *= k; f.vy *= k; f.vz *= 1 - (1 - k) * .3; f.bankV += Math.sin(r.dist * .8 + p) * .8 * dt * Math.min(6, Math.abs(r.v)); r.scrape = Math.max(r.scrape, Math.min(.4, Math.abs(r.v) / 12)); continue; }      // leaves and twigs
    any ||= !blade; const n = q.n; if (n[2] > .7) { const l = Math.hypot(p, o); away(f, -(c * p + s * o) / l, -(s * p - c * o) / l); } if (q.v) { u[0] -= q.v[0]; u[1] -= q.v[1]; } const into = u[0] * n[0] + u[1] * n[1] + u[2] * n[2]; if (into < 0) {
      const J = -into * (1 + (into < -1 ? .32 - .18 * smooth(6, 25, -into) : .1)), nF = n[0] * c + n[1] * s, nR = n[0] * s - n[1] * c; f.vx += n[0] * J; f.vy += n[1] * J; f.vz += n[2] * J; const rub = 1 - Math.min(.3, J * .02); f.vx *= rub; f.vy *= rub;
      f.turn = clamp(f.turn + (d[0] * n[1] - d[1] * n[0]) * J * .035, -3.2, 3.2); f.bankV = clamp(f.bankV + nR * J * .22, -3.4, 3.4); f.tipV = clamp(f.tipV + nF * J * .16, -2.6, 2.6); if (-into > 1) { f.hold = null; r.bump = Math.min(1, Math.max(r.bump, -into / 9)); r.landed = Math.max(r.landed || 0, Math.min(3, -into * .25)); if (-into > 3) r.note = 'bump'; f.daze = Math.max(f.daze, 1.5 * smooth(6, 24, -into)); }
    }
    const e = q.wall ? q.deep : Math.min(q.deep * .3, .12, room_); if (!q.wall) room_ -= e; r.x += n[0] * e; r.y += n[1] * e; r.z += n[2] * e;
  }
  f.stuck = any ? f.stuck + dt : Math.max(0, f.stuck - dt * 2); if (f.stuck > 5) free(r);
}

// Out of trouble: hovering over the same place, clear of everything
export function free(r) { if (!Number.isFinite(r.x + r.y)) { const h = r.stall('helicopter').home; r.x = h?.x || 0; r.y = h?.y || 0; } r.lost = { x: r.x, y: r.y, a: r.a || 0, wet: false, say: 'Back in the air' }; }

// After a reload: standing where it stood, or in the air at the same place and speed
export function again(r, s) {
  if (!s.up) { settle(r, s.x, s.y, s.a, s.z); return r.fl.up || Math.abs(r.z - s.z) > 1.5 ? 'moved' : 'same'; }
  const e = r.sky.e, far = r.spec.roam + 600; r.x = clamp(s.x, e[0] - far, e[2] + far); r.y = clamp(s.y, e[1] - far, e[3] + far); r.a = wrap(s.a); const f = lift(r); r.z = clamp(s.z, r.sky.sea + .3, summit(r)); Object.assign(f, { up: true, ground: false, gas: HOVER, power: 1 }); const v = clamp(s.v, -30, 200); f.vx = Math.cos(r.a) * v; f.vy = Math.sin(r.a) * v; r.v = v;
  if (room(r, r.x, r.y, r.z)) { f.hold = r.z; return 'same'; } f.vx = f.vy = r.v = 0; air(r, f, r.z); return 'moved';
}

// ---- getting in and out ---------------------------------------------------------------------------------------------
const NEAR = 7.5, SHORE = [3, 5, 7, 9, 12, 15, 19, 24, 30, 36];      // m from its middle; m around it on the water
const where = (r) => { const q = r.stall('helicopter'); return q.left && !(q.left.carry && !q.left.carry()) ? q.left : q.home; };      // a boat that has gone: tidy() in garage.js clears that up
const reach = (p, x, y, z) => Math.hypot(p.x - x, p.y - y) < (p.wet ? 38 : NEAR) && Math.abs(z - p.z) < (p.wet ? 9 : 2.5);      // is somebody at that place near enough to get in?
export const beside = (r) => { const p = r.sky && where(r); return !!p && reach(p, r.x, r.y, r.z); };
export function climbIn(r) { const p = where(r); r.walk = false; r.lift = null; r.stall('helicopter').left = null; settle(r, p.x, p.y, p.a, p.z); }
// How low it comes where it can't set down, or null where it can: a little above the crowns, or above a place that is too narrow
// the water of a lake or a pond under it. It sets down on the sea and never on these: nobody could get out there
const lake = (r, legs) => { const c = Math.cos(r.a), s = Math.sin(r.a); let w = null; SKIDS.forEach(([p, o], i) => { w ??= pond(r, r.x + c * p + s * o, r.y + s * p - c * o, legs[i][0]); }); return w; };
function bar(r, legs) {
  const c = Math.cos(r.a), s = Math.sin(r.a), low = Math.max(...legs.map((l) => l[0])), w = lake(r, legs); if (w !== null) return r.z > w + 80 ? null : w + 1.6; if (r.z > low + 80 || afloat(r, r.x, r.y, low + .5) !== null || door(r, r.x, r.y, low)) return null;
  let crown = -1e9; for (const [p, o] of [[0, 0], ...SKIDS]) { const x = r.x + c * p + s * o, y = r.y + s * p - c * o; if (!r.sky.hard(x, y)) crown = Math.max(crown, r.sky.top(x, y)); } return crown > low + 2 && r.z > crown - 3 ? crown + .8 : low + 1.6;
}
// Out of the door, once it stands. Wherever it stands there is a way out: at the nearest free place, if need be below the trees or further off.
// Can nobody get in again from there, then it doesn't wait but goes home
export function climbOut(r) {
  const f = r.fl; if (!f || f.up || Math.abs(r.v) > 1.5) return false; const q = r.stall('helicopter'), h = q.home, wet = f.wet !== null; f.fleet = undefined; const here = { x: r.x, y: r.y, a: r.a, z: r.z, ground: !wet, ...(wet && { wet: true }) }, own = h && Math.hypot(h.x - r.x, h.y - r.y) < 5 && Math.abs(h.z - r.z) < 1;
  const Z = wet ? r.z : Math.max(...feet(r, f).map((l) => l[0])), back = (...p) => reach(here, ...p), to = wet ? door(r, r.x, r.y, Z, { rings: SHORE, wet, back }) : out(r, r.x, r.y, Z, back); if (!to) return false;
  const [x, y, z, a] = to; const boat = carries(r, f.boat?.e); if (boat) tie(here, boat); q.left = own && reach(h, x, y, z) || !back(x, y, z) ? null : here; r.walk = true; r.place(x, y, [x + Math.cos(a), y + Math.sin(a)], z); if (z > r.z + 1) { r.z = z; r.on = true; } return true;      // on a roof the walker stands on top of something
}

// What the player reads, as [keys, thumbs, controller]
const CARD = [
  [[['W', 'S'], 'up and down, let go to hover'], [['↑', '↓'], 'fly ahead and back'], [['A', 'D'], 'turn'], [['Q', 'E'], 'bank and slide, steepest with A or D'], [['←', '→'], 'look around'], [['Shift'], 'much faster'], [['Space'], 'bolder turns and stops'], [['C'], 'change the view'], [['V'], 'get out, once it stands']],
  [[['Left thumb'], 'fly ahead and back, turn'], [['Lever'], 'up and down, or hover'], [['Boost'], 'much faster'], [['Bold'], 'bolder turns and stops']],
  [[['RT', 'LT'], 'up and down, let go to hover'], [['Left stick'], 'fly ahead and back, turn'], [['LB', 'Left stick'], 'bank and slide'], [['Right stick'], 'look around'], [['RB'], 'much faster'], [['A'], 'bolder turns and stops'], [['press right stick'], 'change the view'], [['Y'], 'get out, once it stands']]];
Object.assign(VEHICLES.helicopter, { move: hover, put: settle, fits: beside, board: climbIn, leave: climbOut, again, free, card: CARD,
  hello: ['Hold W to lift off. Let go of everything, and it hovers.', 'Push the lever up to lift off', 'Hold RT to lift off. Let go of everything, and it hovers.'],
  stay: (r, by) => (r.fl.up ? `Set it down first: ${by('hold S', 'pull the lever down', 'hold LT')}, on any flat spot` : r.fl.wet === null ? 'No room to step out here' : 'Come closer to a dock or the shore to get out') });
