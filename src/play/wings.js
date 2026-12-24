// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Being a gull, in metres and seconds: waddling, taking off, gliding, swooping and coming down on almost anything. It is meant to
// be easy: let go of everything and it glides on at its height, with a few wing beats of its own now and then, over or around what is in
// the way. It lands only when asked to. Nothing can be crashed into, only brushed past.
//   go    1 beat the wings and stay level, -1 slow down and land     turn, sharp  round to a side, and tightly
//   hop   take off, and climb while it is held                        fast         swoop: at what `fl.prey` holds, or just down
//   glance[1]   climb and dive with the arrow keys as well
// r.z is always at its feet, in the air too. What there is to eat, and who objects, is in lunch.js; how it is seen in follow.js.
import { STAND, strideLength } from '../world/gait.js';
import { swell } from '../world/swell.js';
import { afloat } from './contact.js';

const { cos, sin, hypot, min, max, abs, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), toward = (v, to, most) => v + clamp(to - v, -most, most);
// metres a second. Gliding and beating are those of a real gull, the waddle is a hurried one, and the swoop is for fun
export const PACE = { waddle: 1.5, run: 3.1, back: .5, swim: .8, slow: 3.6, glide: 8.6, beat: 13, swoop: 17 };
const CLIMB = 3.8, DIVE = 7, CEILING = 220, EDGE = 60;      // m/s up with the wings beating, down on purpose; m above the sea; m from the end of the map where it turns back
const DRIFT = .55, CLEAR = 4.5, OVER_TOP = 2.5, STEEP = 3;      // left to itself: m/s it sinks between two rounds of wing beats; m it keeps from what is below, and from a roof or a treetop; m/s it climbs at most before it rather turns aside
const WIDE = .3, SLIM = .15, HOME = 9;                 // m, the room it needs in the air and on its feet, and from how far it finds a perch
const BODY = .5, NEAR = .62;                                      // m from a person's middle: never closer than that, and how a swoop passes

export function hatch(r) {
  r.v = r.vz = r.steer = r.slide = r.spin = r.sharp = r.lean = r.pitch = r.drive = r.left = r.climb = r.rattle = 0; r.kx = r.ky = r.bump = r.landed = 0; r.air = false; r.on = true;
  return r.fl = { bird: true, up: false, ground: true, gas: 0, power: 0, wet: null, vz: 0, shake: 0, gust: 0, sprays: [], home: 0, turn: 0, look: 0, t: 0, since: 9, hopped: true, perch: null, aim: null, prey: null, dive: null, up_: 0, ahead: 0, under: 0, run: 0, beat: 0, work: 0, still: 0 };
}

// Does something solid stand within `d` of a point at height z? Gives the push that would clear it
export function blocked(r, x, y, z, d) { const was = [r.z, r.floor]; r.z = z; r.floor = z; const p = r.collide(x, y, d); [r.z, r.floor] = was; return hypot(...p) > 1e-3 ? p : null; }
// what it would stand on at a point: the ground, a roof, a car, a bench, or the water
function below(r, x, y) { r.floor = r.t.surface(x, y, r.z + .6); return max(r.support(x, y), r.city.shore?.(x, y) ?? -1e9); }

export function soar(r, dt, inp) {
  const f = r.fl?.bird ? r.fl : hatch(r); r.lost = null; r.note = null; r.want = 0; r.air = false; r.on = true; dt = min(dt, .1); f.t += dt; f.since += dt;
  if (hypot(r.x - (r.gx ?? 1e9), r.y - (r.gy ?? 1e9)) > 2 || r.obstacles?.length) r.gather();
  const hop = !!inp.hop && !f.hopped; f.hopped = !!inp.hop; f.jump = hop; const wet = afloat(r, r.x, r.y, r.z + .5); f.wet = wet; f.under = wet !== null ? wet + swell(r.x, r.y) : below(r, r.x, r.y); if ((f.look -= dt) <= 0) { f.look = .1; scout(r, f, inp); }
  if (!f.up) f.quick = inp.fast; if (hop && !f.up) launch(r, f, 2.9); if (f.up && inp.fast && !f.quick && !f.dive && f.prey) f.dive = { ...f.prey, side: 0, t: 0 }; f.quick = !!inp.fast;
  const n = Math.ceil(dt * 90), h = dt / n; for (let i = 0; i < n; i++) f.up ? air(r, f, h, inp) : stand(r, f, h, inp);
  const e = r.sky.e; r.x = clamp(r.x, e[0] + 15, e[2] - 15); r.y = clamp(r.y, e[1] + 15, e[3] - 15); r.bump *= 1 - min(1, dt * 5); f.ground = !f.up && f.wet === null; f.still = !f.up && abs(r.v) < .15 ? f.still + dt : 0;
  if (![r.x, r.y, r.z, r.a, r.v, f.vz].every(Number.isFinite)) free(r);
}

export function launch(r, f, vz = 2.4) { f.up = true; f.since = 0; f.vz = vz; r.v = max(r.v, f.perch ? 3 : 3.8); f.perch = f.aim = null; f.run = 0; f.rise = 1; }

// what lies ahead, ten times a second: something to climb over, a wall to turn away from, a perch to come down on
function scout(r, f, inp) {
  f.over = 0; f.away = 0; const e = r.sky.e, out = max(e[0] + EDGE - r.x, r.x - e[2] + EDGE, e[1] + EDGE - r.y, r.y - e[3] + EDGE); f.home = out > 0 ? wrap(Math.atan2((e[1] + e[3]) / 2 - r.y, (e[0] + e[2]) / 2 - r.x) - r.a) || .01 : 0; if (!f.up) return;
  const c = cos(r.a), s = sin(r.a), d = clamp(r.v * .7, 2.5, 10), wall = (a, z) => [.5, 1].some((k) => blocked(r, r.x + cos(r.a + a) * d * k, r.y + sin(r.a + a) * d * k, z, .5));
  if (!f.dive && !f.aim && wall(0, r.z)) { if (!wall(0, r.z + 3.5) && !f.roof) f.over = 1; else if (!inp.turn) { const l = wall(.6, r.z), q = wall(-.6, r.z); f.away = l && !q ? -1 : q && !l ? 1 : f.side ||= 1; } } else f.side = 0;
  f.ahead = max(f.under, below(r, r.x + c * r.v * .35, r.y + s * r.v * .35));
  if (f.idle) ahead(r, f);
  // slowing down: is there a lamp, a railing or a hat to come down on? The last bit it does by itself
  const old = f.aim, land = f.up && !f.dive && !inp.hop && f.since > 1 && (inp.go < 0 || (old && !inp.go && !inp.turn && hypot(old.x - r.x, old.y - r.y) < 2.5)); if (!land) { f.aim = null; return; } if (old && hypot(old.x - r.x, old.y - r.y) < HOME + 1) return; f.aim = null; let best = 1.6;
  for (const p of f.spots?.(r) || []) { const x = p.x - r.x, y = p.y - r.y, q = hypot(x, y), off = abs(wrap(Math.atan2(y, x) - r.a)), up = p.z - r.z; if (q > HOME || q < .5 || up > .6 || up < -7) continue; const k = off * .9 + q / HOME * .5; if (off < (q < 2.5 ? 1.5 : 1.1) && k < best) { best = k; f.aim = p; } }
}

// Left to itself it looks further: over what is low enough to climb gently, and around the rest, to the side where it is lower
function ahead(r, f) {
  const way = (a) => { let need = -1e9, up = 0; for (const d of [7, 13, 20, 28]) { const x = r.x + cos(r.a + a) * d, y = r.y + sin(r.a + a) * d, D = r.sky.deck(x, y); let top = r.sky.top(x, y); if (D && r.z > D[0] - 1.5) top = max(top, D[1]); const z = top + (top - r.t.ground(x, y) > 1 ? OVER_TOP : CLEAR); need = max(need, z); up = max(up, (z - r.z) / (d / PACE.glide)); } return [up, need]; };
  const [up, need] = way(0); f.veer = 0; f.keep = max(f.under + CLEAR, need); if (up < STEEP) { f.side_ = 0; return; } f.keep = f.under + CLEAR; const l = min(way(.5)[0], way(1)[0]), q = min(way(-.5)[0], way(-1)[0]); f.side_ ||= l < q ? 1 : -1; f.veer = f.side_; if (min(l, q) > STEEP) f.keep = need;
}
// The height it was left at is the height it keeps: a long glide, then a few beats, and never twice the same
function drift(r, f, dt) {
  const chance = () => { const v = sin(f.t * 91.7 + r.x * 3.1 + r.y) * 43758.5; return v - Math.floor(v); }; if (!f.idle) { f.idle = true; f.hold = r.z + max(0, f.vz) * .5; f.flap = 0; f.slack = .8 + chance() * 1.4; f.keep = f.under + CLEAR; f.veer = f.side_ = 0; }
  const d = max(f.hold, f.keep) - r.z; if (f.flap > 0) { f.flap -= dt; if (d < -.4) f.flap = 0; return [clamp(1 + d * .7, .9, 4), .8]; } if (d > f.slack) { f.flap = .9 + chance() * 1.5; f.slack = 1 + chance() * 2.6; } return [-DRIFT, 0];
}

function air(r, f, dt, inp) {
  let go = clamp(inp.go || 0, -1, 1), turn = -clamp(inp.turn || 0, -1, 1), climb = clamp((inp.hop ? 1 : 0) + (inp.glance?.[1] || 0), -1, 1), v, vz; const h = r.z - f.under, low = r.z - max(f.under, f.ahead), sharp = inp.sharp ? 1.55 : 1; let rate = turn * sharp * mix(1.9, 1.35, smooth(8, 16, r.v)), quick = 4.5, power;
  if (go < 0) f.down = true; else if (go > 0 || turn || climb > .1 || h > 1) f.down = false; else if (f.down) go = -1;      // let go just above the ground and it still comes down
  const idle = !f.dive && !f.aim && !(f.flee > 0) && !go && !inp.fast && abs(climb) <= .1; if (!idle) f.idle = false; if (go < 0 || f.jump) f.dive = null; f.jump = false;
  if (f.dive) ({ v, vz, rate, quick } = swoop(r, f, dt, rate)), power = 0;
  else if (f.aim) return settle(r, f, dt);
  else if (f.flee > 0) { f.flee -= dt; v = 12; vz = 4.2; power = 1; }
  else if (climb > .1) { v = go > 0 ? 9.5 : 7; vz = CLIMB * climb; power = 1; }
  else if ((inp.fast && go >= 0) || climb < -.1) { v = PACE.swoop - 2; vz = -DIVE * (inp.fast ? 1 : -climb) * smooth(.8, 6, low); power = 0; if (go > 0 || inp.fast) vz = max(vz, (1.1 - low) * 3); }
  else if (go > 0) { v = mix(PACE.glide, PACE.beat, inp.want ?? go); vz = low < 1.1 ? (1.1 - low) * 3 : 0; power = .8; }
  else if (go < 0) { v = mix(PACE.glide, PACE.slow, -go); vz = -clamp(h * .8, .7, mix(1.2, 3.2, -go)); power = 1; }
  else { v = PACE.glide; [vz, power] = drift(r, f, dt); if (!turn) rate = f.veer * .8; }
  if (f.over && vz < 4) { vz = 4; power = 1; } if (f.away) rate = f.away * 1.7; if (f.home) { rate = clamp(f.home * 1.5, -1.3, 1.3); f.dive = null; r.note = 'edge'; } if (vz > 0) vz *= 1 - smooth(CEILING - 40, CEILING, r.z - r.sky.sea);
  f.turn = ease(f.turn, rate, quick, dt); r.a = wrap(r.a + f.turn * dt); r.v = toward(r.v, v, dt * (r.v > v ? 7 : f.dive ? 14 : 8)); f.vz = ease(f.vz, vz, f.dive ? 7 : f.since < .5 ? 1.5 : 3.2, dt); f.work = power;
  const was = r.z, D = r.sky.deck(r.x, r.y); r.x += cos(r.a) * r.v * dt; r.y += sin(r.a) * r.v * dt; r.z += f.vz * dt; r.dist += r.v * dt;
  if (D && r.z > D[0] - .6 && was < D[0] + .8) { r.z = max(min(was, D[0] - .6), min(r.z, D[0] - .6)); f.vz = min(0, f.vz); f.roof = .5; } else f.roof = max(0, (f.roof || 0) - dt);      // under a bridge its girders are the ceiling
  bump(r, f, dt, WIDE); around(r, f); touch(r, f, dt, go > 0 || idle || climb > .1 || f.dive || f.flee > 0 || f.since < .5);
}

// At something to eat, and always past the person: beside a shoulder, never through anybody. `at` moves along with whoever holds it
function swoop(r, f, dt) {
  const p = f.dive, at = p.at(); p.t += dt; if (!at || p.t > 4) { f.dive = null; return { v: r.v, vz: 0, rate: 0, quick: 4 }; }
  let { x, y, z, body } = at; const dx = x - r.x, dy = y - r.y, d = hypot(dx, dy);
  if (body) { const bx = body.x - r.x, by = body.y - r.y, l = hypot(bx, by) || 1, nx = -by / l, ny = bx / l; if (l > 1.5 || !p.side) { const off = (x - body.x) * nx + (y - body.y) * ny; if (abs(off) > .08 || !p.side) p.side = Math.sign(off) || 1; } x = body.x + nx * p.side * NEAR; y = body.y + ny * p.side * NEAR; z += .05; } else z += .12;
  const X = x - r.x, Y = y - r.y, D = hypot(X, Y), off = wrap(Math.atan2(Y, X) - r.a); if (D < 1.6 && abs(off) > 1.4) { f.dive = null; f.flee = .7; p.missed?.(); }
  const v = clamp(6.5 + D * .75, 7.5, PACE.swoop) * (abs(off) > .8 ? .7 : 1), T = max(.12, (D - .2) / max(r.v, 4)); return { v, vz: clamp((z - r.z) / T, -9, 6), rate: clamp(off * 4, -3, 3) * (D < .5 ? .2 : 1), quick: 9 };
}

// the last few metres to a perch: slower and slower, feet first
function settle(r, f, dt) {
  const p = f.aim, X = p.x - r.x, Y = p.y - r.y, d = hypot(X, Y), up = p.z + min(2.6, max(0, d - .35) * .42), off = d > .15 ? wrap(Math.atan2(Y, X) - r.a) : 0; f.work = 1;
  f.turn = ease(f.turn, clamp(off * 2.4, -2.6, 2.6) * smooth(.1, .7, d), 7, dt); r.a = wrap(r.a + f.turn * dt); r.v = toward(r.v, clamp(d * 1.25, .5, 5.5) * max(.25, cos(off)), dt * 9); f.vz = ease(f.vz, clamp((up - r.z) * 3, -4, 3), 8, dt);
  const s = min(d, r.v * dt), k = smooth(3, 1, d); r.x += mix(cos(r.a) * s, X / (d || 1) * s, k); r.y += mix(sin(r.a) * s, Y / (d || 1) * s, k); r.z += f.vz * dt; r.dist += s; if (d < 1 && r.z < p.z) { r.z = ease(r.z, p.z, 14, dt); f.vz = max(0, f.vz); }
  if (d < .07 && abs(r.z - p.z) < .07) { f.up = false; f.perch = p; f.aim = null; r.v = f.vz = f.turn = 0; f.since = 0; } else if (d < 1.2 && r.z - p.z > 1.5) r.v = min(r.v, .8);
}

// brushing past something: it slides along and turns a little, and never stops dead
function bump(r, f, dt, room) {
  const [px, py] = r.collide(r.x, r.y, room), l = hypot(px, py); if (l < 1e-4) return false; r.x += px; r.y += py; const nx = px / l, ny = py / l, c = cos(r.a), s = sin(r.a), into = -(c * nx + s * ny); if (into > .05 && f.up) { r.a = wrap(r.a + (Math.sign(c * ny - s * nx) || 1) * min(into, .8) * 5 * dt); if (r.v > 6 && into > .5) r.bump = max(r.bump, .3); r.v *= 1 - min(.5, into * 5 * dt); f.dive = null; } return true;
}

// People are never flown into: at the height of a body, and a little above the head, it slips by at an arm's length. Between two who
// stand close together there is no room: it stays in front of them and climbs over
const OVER = .35;
function around(r, f) {
  const l = f.bodies; if (!l?.length) return; let near = 0;
  for (let n = 0; n < 6; n++) {
    let tight = false; for (const p of l) { const x = r.x - p.x - p.ox, y = r.y - p.y - p.oy, d = hypot(x, y); if (d < BODY - 1e-3 && r.z > p.z - .4 && r.z < p.z + 1.72 * p.height + OVER) { const k = (BODY - d) / (d || 1); r.x += d > .01 ? x * k : BODY; r.y += y * k; tight = true; near++; } }
    if (near > 1) { f.vz = max(f.vz, 3.5); f.dive = null; } if (!tight) return;
  }
}

// down on whatever is below, running out the last of its speed
function touch(r, f, dt, stay) {
  if (r.z > f.under + .02) return; if (stay || f.vz > .3) { r.z = max(r.z, f.under + .02); f.vz = max(f.vz, .5); return; }
  r.z = f.under; f.up = false; f.since = 0; f.brake = true; f.vz = 0; f.turn *= .5; if (f.wet !== null) { f.sprays.push([r.x, r.y, f.wet, .08, cos(r.a), sin(r.a)]); r.v *= .5; }
}

function stand(r, f, dt, inp) {
  if (!(inp.go < 0)) f.brake = false; const p = f.perch, go = f.brake ? 0 : clamp(inp.go || 0, -1, 1), turn = -clamp(inp.turn || 0, -1, 1), swim = f.wet !== null && !p; f.work = 0; f.dive = f.aim = null;
  f.turn = ease(f.turn, turn * (p ? 2.4 : swim ? 1.8 : 3), 9, dt); r.a = wrap(r.a + f.turn * dt);
  if (p) { if (go > 0 && f.since > .4) return launch(r, f, 1.6); const at = p.at?.(); if (p.at && !at) return launch(r, f, 1.8); if (at) { r.x = at.x; r.y = at.y; r.z = at.z; } r.v = 0; return; }
  const top = swim ? PACE.swim * (inp.fast ? 1.5 : 1) : inp.fast ? PACE.run : PACE.waddle, want = go > 0 ? top * (inp.fast ? 1 : clamp(inp.want ?? go, .25, 1)) : go * PACE.back; r.v = toward(r.v, want, dt * (r.v > want ? r.v > 2 ? 6 : 5 : 4));
  r.x += cos(r.a) * r.v * dt; r.y += sin(r.a) * r.v * dt; r.dist += abs(r.v) * dt; bump(r, f, dt, SLIM); f.run = inp.fast && go > 0 && !swim && r.v > PACE.run - .15 ? f.run + dt : 0; if (f.run > .45) return launch(r, f, 1.9);      // a good run ends in the air
  const g = f.under - r.z; if (g < -.35 && !swim) { f.up = true; f.since = .5; f.vz = -.4; r.v = max(r.v, 2.6); return; } r.z += swim ? g * min(1, dt * 8) : clamp(g, -dt * 2.5, dt * 2.5); f.vz = 0;
}

// ---- from outside ----------------------------------------------------------------------------------------------------
// Put down somewhere: on the ground there, whatever that is
export function perch(r, x, y, a, z) { r.x = x; r.y = y; r.a = a ?? r.a; const f = hatch(r), g = r.t.surface(x, y, (z ?? r.t.ground(x, y)) + .6); r.z = z !== undefined && abs(z - g) > .6 ? z : g; r.gather(); const w = afloat(r, x, y, r.z + .5); f.wet = w; f.under = w ?? below(r, x, y); if (z === undefined || r.z < f.under) r.z = f.under; f.up = r.z > f.under + .4; return f; }
// Out of trouble: up into the free air above the same place
export function free(r) { if (!Number.isFinite(r.x + r.y)) { r.x = r.good?.[0] || 0; r.y = r.good?.[1] || 0; } r.lost = { x: r.x, y: r.y, z: max(r.sky.top(r.x, r.y), r.sky.deck(r.x, r.y)?.[1] ?? -1e9) + 6, a: Number.isFinite(r.a) ? r.a : 0, wet: false, say: 'Back in the air' }; }

// What its shape follows, from the way it moves: `g` is the entry that world/gullview.js draws. See the top of life/gulls.js
export function pose(r, g, dt) {
  const f = r.fl, up = f.up, h = r.z - f.under, work = f.work || 0, near = f.aim ? hypot(f.aim.x - r.x, f.aim.y - r.y) : 9, down = up && (near < 2.2 || (h < 1.1 && f.vz < -.1 && r.v < 6.5)); g.v = abs(r.v); g.vz = f.vz; g.a = r.a; g.x = r.x; g.y = r.y;
  f.up_ = toward(f.up_, up ? 1 : 0, dt * (up ? 9 : 7)); g.state = up ? f.since < .5 ? 'rise' : down ? 'land' : 'glide' : f.wet !== null && !f.perch ? 'swim' : g.v > .02 ? 'walk' : 'stand'; g.z = up ? r.z + STAND * g.size : g.state === 'swim' ? r.z - .02 : r.z;
  g.open = toward(g.open, up ? f.dive ? .86 : 1 : f.run > .05 ? .8 : 0, dt * (up ? 7 : f.run > .05 ? 3 : 2.6)); g.legs = toward(g.legs, !up || down || f.since < .2 ? 1 : 0, dt * (down ? 5 : 3.5)); g.tread = toward(g.tread ?? 1, up ? 0 : 1, dt * 7);
  g.power = toward(g.power, up ? (r.v < 6 && !f.dive ? 1 : work) : 0, dt * 4); g.beat += dt * (up ? 2.6 + 1.2 * smooth(6, 3, r.v) + .8 * smooth(1, 4, f.vz) : 2.6); g.bank = ease(g.bank, up ? clamp(-f.turn * .5, -.75, .75) * smooth(1, 5, r.v) : 0, 5, dt);
  g.pitch = ease(g.pitch, up ? clamp(f.vz / max(5, r.v) * .75 + (down ? .4 : .2) * smooth(5.5, 2.5, r.v), -.5, .5) : 0, 6, dt); if (!up && g.state !== 'swim') g.stride = ((g.stride + r.v * dt / strideLength(g.v) / g.size) % 1 + 1) % 1; g.neck = ease(g.neck, up ? f.dive ? .12 : 0 : g.v > 2 ? .15 : f.perch ? .8 : .6, 4, dt); g.head = ease(g.head, up ? clamp(f.turn * .15, -.3, .3) : clamp(f.turn * .3, -.7, .7), 5, dt);
}
