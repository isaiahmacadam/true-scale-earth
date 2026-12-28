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
import { drawn } from './aboard.js'; import { afloat } from './contact.js'; import { BOAT } from '../world/decks.js';
import { topAt } from './rider.js'; import { thin } from './height.js';

const { cos, sin, hypot, min, max, abs, sqrt, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), toward = (v, to, most) => v + clamp(to - v, -most, most);
// metres a second. Gliding and beating are those of a real gull, the waddle is a hurried one, and the swoop is for fun
export const PACE = { waddle: 1.5, run: 3.1, back: .5, swim: .8, slow: 3.6, glide: 8.6, beat: 13, swoop: 17 };
const CLIMB = 3.8, DIVE = 7, CEILING = 500, EDGE = 60;      // m/s up with the wings beating, down on purpose; m above the sea, as high as it gets; m from the end of the map where it turns back
const DRIFT = .55, CLEAR = 4.5, OVER_TOP = 2.5, STEEP = 3, BEATS = 4;      // left to itself: m/s it sinks between two rounds of wing beats; m it keeps from what is below, and from a roof or a treetop; m/s it climbs at most before it rather turns aside; m/s its wings give, for a climb that it has begun
const WIDE = .3, SLIM = .15, HOME = 9;                 // m, the room it needs in the air and on its feet, and from how far it finds a perch
const IN = .14;                                                   // m from the edge or the corner of a roof to where its feet are
const BRIM = [IN, -IN], DEEP = [...BRIM, .4, -.4, .7, -.7, 1, -1];            // the sides of a ship are only as fine as its columns, so it looks further in
const BELLY = .14;                                               // m from its feet to the middle of what must not go through anything
const BODY = .5, NEAR = .62;                                      // m from a person's middle: never closer than that, and how a swoop passes

export function hatch(r) {
  r.v = r.vz = r.steer = r.slide = r.spin = r.sharp = r.lean = r.pitch = r.drive = r.left = r.climb = r.rattle = 0; r.kx = r.ky = r.bump = r.landed = 0; r.air = false; r.on = true;
  return r.fl = { bird: true, spots: r.fl?.spots, up: false, ground: true, gas: 0, power: 0, wet: null, vz: 0, shake: 0, gust: 0, sprays: [], home: 0, turn: 0, look: 0, t: 0, since: 9, hopped: true, perch: null, raft: null, aim: null, led: null, prey: null, dive: null, up_: 0, rises: false, ahead: 0, under: 0, run: 0, beat: 0, work: 0, still: 0 };
}

// Does something solid stand within `d` of a point at height z? Gives the push that would clear it
export function blocked(r, x, y, z, d) { const was = [r.z, r.floor]; r.z = z; r.floor = z; const p = r.collide(x, y, d); [r.z, r.floor] = was; if (r.skins) { const o = [x + p[0], y + p[1], z + BELLY]; if (r.skins.push(o, d)) { p[0] = o[0] - x; p[1] = o[1] - y; if (abs(o[2] - z - BELLY) > .02) return [p[0] || 1e-2, p[1]]; } } return hypot(...p) > 1e-3 ? p : attic(r, x, y, z) > GABLE ? [1e-2, 0] : null; }
// Below a pitched roof the walls end at the eaves, and the house goes on up to the ridge: the way in through the gable is closed as well. Gives
// how high the roof is over that point if the point is inside, else 0
const eaves = (f) => { if (f.low === undefined) { f.low = 1e9; for (let i = 2; i < f.tri.length; i += 3) f.low = min(f.low, f.tri[i]); } return f.low; };
function attic(r, x, y, z) { const h = r.city.roof(x, y, z + 6) - z; if (!(h > .02)) return 0; const l = r.city.roofsAt(x, y), top = h + z; return l.some((f) => f.tri && f.top > top - .01 && eaves(f) < z + .3) && !l.some((f) => !f.tri && abs(f.top - top) < .01) ? h : 0; }
const GABLE = .35;                                                // m, less than that is the slope of the roof, and it carries
// what it would stand on at a point: the ground, a roof, a car, a bench, or the water
function below(r, x, y) { r.floor = r.t.surface(x, y, r.z + .6); return max(r.support(x, y), r.city.shore?.(x, y) ?? -1e9, r.skins?.top(x, y, r.z + (r.fl?.up ? BELLY : .35)) ?? -1e9); }
// the water it would swim on there: none on the roof of a house that stands in it, or on a pier
function water(r, x, y, z) { const w = afloat(r, x, y, z); if (w === null) return null; const was = r.z; r.z = z - .5; const top = below(r, x, y); r.z = was; return top > w + .15 ? null : w; }

export function soar(r, dt, inp) {
  const f = r.fl?.bird ? r.fl : hatch(r); r.lost = null; r.note = null; r.want = 0; r.air = false; r.on = true; dt = min(dt, .1); f.t += dt; f.since += dt;
  if (hypot(r.x - (r.gx ?? 1e9), r.y - (r.gy ?? 1e9)) > 2 || r.obstacles?.length || r.trunks?.version !== r.city.version) r.gather(); if (r.skins) { r.skins.update(r.x, r.y, r.z, dt); r.bare = r.skins.known(r.x, r.y) ? 'model' : undefined; }
  const hop = !!inp.hop && !f.hopped; f.hopped = !!inp.hop; f.jump = hop; const wet = water(r, r.x, r.y, r.z + .5); f.wet = wet; f.under = wet !== null ? wet + swell(r.x, r.y) : below(r, r.x, r.y); if ((f.look -= dt) <= 0) { f.look = .1; scout(r, f, inp); }
  if (!f.up) f.quick = inp.fast; if (hop && f.leap) f.leap = null; else if (hop && !f.up) { f.tap = { z: r.z, t: 0, wet }; launch(r, f, 2.9); } if (f.up && inp.fast && !f.quick && !f.dive && f.prey) f.dive = { ...f.prey, side: 0, t: 0 }; f.quick = !!inp.fast;
  const n = Math.ceil(dt * 90), h = dt / n; for (let i = 0; i < n; i++) f.up ? air(r, f, h, inp) : stand(r, f, h, inp);
  if (!f.aim) f.led = null; if (f.up || f.perch) f.run = 0;                       // a run over an edge ends there, or its half-open wings would stay with it on the next perch
  r.raft = f.tap || f.leap ? f.raft : f.up || f.perch?.ride ? null : f.raft = hull(r, r.x, r.y, r.z);      // on a boat the rider is carried along, over one it is not
  const e = r.sky.e; r.x = clamp(r.x, e[0] + 15, e[2] - 15); r.y = clamp(r.y, e[1] + 15, e[3] - 15); r.bump *= 1 - min(1, dt * 5); f.ground = !f.up && f.wet === null; f.still = !f.up && abs(r.v) < .15 ? f.still + dt : 0;
  if (![r.x, r.y, r.z, r.a, r.v, f.vz].every(Number.isFinite)) free(r);
}

export function launch(r, f, vz = 2.4) { f.up = true; f.since = 0; f.vz = vz; r.v = max(r.v, f.perch ? 3 : 3.8); f.perch = f.aim = null; f.run = 0; f.rise = 1; }

// what lies ahead, ten times a second: something to climb over, a wall to turn away from, a perch to come down on
function scout(r, f, inp) {
  f.over = 0; f.away = 0; const e = r.sky.e, out = max(e[0] + EDGE - r.x, r.x - e[2] + EDGE, e[1] + EDGE - r.y, r.y - e[3] + EDGE); f.home = out > 0 ? wrap(Math.atan2((e[1] + e[3]) / 2 - r.y, (e[0] + e[2]) / 2 - r.x) - r.a) || .01 : 0; if (!f.up) return;
  const c = cos(r.a), s = sin(r.a), d = clamp(r.v * .7, 2.5, 10), wall = (a, z) => [.5, 1].some((k) => blocked(r, r.x + cos(r.a + a) * d * k, r.y + sin(r.a + a) * d * k, z, .5));
  if (f.idle && !f.dive && !f.aim && wall(0, r.z)) {      // whoever steers may come as close as they like
     if (!wall(0, r.z + 3.5) && !f.roof) f.over = 1; else if (!inp.turn) { const l = wall(.6, r.z), q = wall(-.6, r.z); f.away = l && !q ? -1 : q && !l ? 1 : f.side ||= 1; } } else f.side = 0;
  f.ahead = max(f.under, below(r, r.x + c * r.v * .35, r.y + s * r.v * .35));
  if (f.idle) ahead(r, f);
  // slowing down: is there a lamp, a railing or a hat to come down on? The last bit it does by itself
  const old = f.aim, land = f.up && !f.dive && !inp.hop && f.since > 1 && (inp.go < 0 || (old && !inp.go && !inp.turn && hypot(old.x - r.x, old.y - r.y) < 2.5)); if (!land) { f.aim = null; return; } if (old && hypot(old.x - r.x, old.y - r.y) < HOME + 1 && !taken(f, old)) return; f.aim = null; let best = 1.6;
  for (const p of [...f.spots?.(r) || [], ...edges(r)]) { const x = p.x - r.x, y = p.y - r.y, q = hypot(x, y), off = abs(wrap(Math.atan2(y, x) - r.a)), up = p.z - r.z; if (q > HOME || q < .5 || up > .6 || up < -7 || taken(f, p)) continue; const k = off * .9 + q / HOME * .5 + max(0, -up - .5) * .12; if (off < (q < 2.5 ? 1.5 : 1.1) && k < best && open(r, r.x, r.y, r.z, p, .1)) { best = k; f.aim = p; } }
}

// The boat whose deck is at this height here, if there is one
function hull(r, x, y, z) { const d = r.city.decks; return d && abs(d.deck(x, y, z + .2) - z) < .25 ? d.on() : null; }
// Is there room for its body, or does a spar or a cabin stand right beside it? And is there something under its feet that is drawn?
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function roomy(r, x, y, z) { const d = r.city.decks, e = hull(r, x, y, z); return !!e && (drawn(e, x, y, z) || SIDES.some(([a, b]) => drawn(e, x + a * .08, y + b * .08, z))) && SIDES.every(([a, b]) => d.deck(x + a * .17, y + b * .17, z + .45) < z + .12); }
// A place on a boat moves with it: under way, turning, and up and down the waves
function tied(b, p) {
  if (!b) return p; let c = cos(b.a), s = sin(b.a); const u = c * (p.x - b.x) + s * (p.y - b.y), v = s * (p.x - b.x) - c * (p.y - b.y), tilt = () => (b.z || 0) + (b.p || 0) * u - (b.q || 0) * v, h = p.z - tilt();
  p.at = () => { if (b.gone || b.a === null) return null; c = cos(b.a); s = sin(b.a); p.x = b.x + c * u + s * v; p.y = b.y + s * u - c * v; p.z = tilt() + h; return p; }; p.boat = true; return p;
}

// Where it really stands at the top of a wall. The outer wall of a house goes on a little above the roof as a sheet without thickness that
// is only seen from outside, so on a house it is the roof just behind it, and nothing at all where there is none. A railing or a log is a
// top by itself, but only where it is level (and with room for both feet, for another edge may be close by): on a slope the map knows the height of one end only
const FAR = .36;
function seat(r, s, x, y, u, v) {
  let best = null; const was = r.z, low = s.top - (s.kind === 2 ? .3 : .8); r.z = s.top + .1; for (const e of s.kind === BOAT ? DEEP : BRIM) { if (best && abs(e) > IN) break; const X = x - v * e, Y = y + u * e, z = below(r, X, Y); if (z > low && z > r.t.ground(X, Y) + .3 && (!best || z > best.z) && (s.kind === BOAT ? roomy(r, X, Y, z) : [[.12, 0], [-.12, 0], [0, .12], [0, -.12]].every(([a, b]) => below(r, X + a, Y + b) > z - .3))) best = { x: X, y: Y, z }; } r.z = was; if (best && s.kind === BOAT) return tied(hull(r, best.x, best.y, best.z)?.b, best);
  // where that sheet stands higher than its belly it sits further in, or it would look out through it and seem to hang on the wall
  if (best && s.kind !== BOAT && s.kind !== 2 && s.top - best.z > .2) { const k = FAR / (hypot(best.x - x, best.y - y) || 1), X = x + (best.x - x) * k, Y = y + (best.y - y) * k; r.z = best.z + .1; if (abs(below(r, X, Y) - best.z) < .05 && !blocked(r, X, Y, best.z, .1)) best = { x: X, y: Y, z: best.z }; r.z = was; }
  return best || (s.kind === 2 && abs(r.t.surface(s.ax, s.ay, s.top) - r.t.surface(s.bx, s.by, s.top)) < .08 ? { x, y, z: s.top } : null);
}
// Does the house go on above this wall? Where one storey ends and the next begins there are two walls, one on top of the other: no place to sit
function taller(r, s, x, y) {
  for (const w of r.city.wallsNear(x, y)) { if (w === s || w.kind === 2 || w.kind === 3 || w.kind === BOAT || w.top < s.top + .3 || w.bot > s.top + .3) continue; const dx = w.bx - w.ax, dy = w.by - w.ay, t = clamp(((x - w.ax) * dx + (y - w.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(x - w.ax - dx * t, y - w.ay - dy * t) < .1) return true; } return false;
}
// The top of a wall is a place to stand on as well: the edge of a roof, a parapet, the rail of a bridge or a balcony. Only the ones just ahead
function edges(r, d = 2.5, wide = .9, up = .6) {
  const out = [], X = r.x + cos(r.a) * d, Y = r.y + sin(r.a) * d; for (const s of r.city.wallsNear?.(X, Y) || []) {
    if (r.bare && s.id === r.bare || s.kind === 3 || s.top > r.z + up || s.top < r.z - 2.5 || s.top < r.t.ground(X, Y) + .6) continue; const x = s.bx - s.ax, y = s.by - s.ay, L = x * x + y * y || 1, end = min(.5, IN / sqrt(L)), t = clamp(((X - s.ax) * x + (Y - s.ay) * y) / L, end, 1 - end), px = s.ax + x * t, py = s.ay + y * t; if (hypot(px - X, py - Y) >= wide || s.kind !== BOAT && taller(r, s, px, py)) continue; const p = seat(r, s, px, py, x / sqrt(L), y / sqrt(L)); if (p) out.push(p);
  } for (const p of r.skins?.perches(X + cos(r.a) * wide, Y + sin(r.a) * wide, r.z, wide * 2) || []) if (p.z < r.z + up) out.push(p); return out;
}
// Is the way there free of walls, in a low arc? The last bit counts too little to say, for it ends at a wall as often as not
function open(r, x, y, z, p, d, n = 5) { for (let i = 1; i < n; i++) { const u = i / n; if (blocked(r, mix(x, p.x, u), mix(y, p.y, u), mix(z, p.z, u) + max(.2, 4 * u * (1 - u) * .35), d)) return false; } return true; }
// How high the city stands there. The map of roofs knows one usual height for a house, and the ridge of a pitched roof is 2 to 5 m above that: so the roof itself counts too
function summit(r, x, y) { return max(r.sky.top(x, y), r.city.roof?.(x, y, 1e3) ?? -1e9, r.skins?.top(x, y, r.z + 25, 40) ?? -1e9); }
// Left to itself it looks further: over what is low enough to climb gently, and around the rest, to the side where it is lower. A climb that it has begun it ends, or it would come level just before the roof
const STRAIGHT = Array.from({ length: 11 }, (_, i) => 3 + i * 2.5);      // m, close enough together that no ridge slips through between two looks
function ahead(r, f) {
  const way = (a, at = [7, 13, 20, 28]) => { let need = -1e9, up = 0, must = -1e9; for (const d of at) { const x = r.x + cos(r.a + a) * d, y = r.y + sin(r.a + a) * d, D = r.sky.deck(x, y); let top = summit(r, x, y); if (D && r.z > D[0] - 1.5) top = max(top, D[1]); const tall = top - r.t.ground(x, y) > 1, z = top + (tall ? OVER_TOP : CLEAR); need = max(need, z); if (tall) must = max(must, z - .8); up = max(up, (z - r.z) / (d / PACE.glide)); } return [up, need, must]; };
  const [up, need, must] = way(0, STRAIGHT); f.veer = 0; f.keep = max(f.under + CLEAR, need); f.must = must; if (up < (f.rises ? BEATS : STEEP)) { f.rises = need > r.z; f.side_ = 0; return; } f.rises = false; f.keep = f.under + CLEAR; const l = min(way(.5)[0], way(1)[0]), q = min(way(-.5)[0], way(-1)[0]); f.side_ ||= l < q ? 1 : -1; f.veer = f.side_; if (min(l, q) > STEEP) f.keep = need;
}
// The height it was left at is the height it keeps: a long glide, then a few beats, and never twice the same
function drift(r, f, dt) {
  const chance = () => { const v = sin(f.t * 91.7 + r.x * 3.1 + r.y) * 43758.5; return v - Math.floor(v); }; if (!f.idle) { f.idle = true; f.hold = r.z + max(0, f.vz) * .5; f.flap = 0; f.slack = .8 + chance() * 1.4; f.keep = f.under + CLEAR; f.veer = f.side_ = 0; f.rises = false; f.must = -1e9; }
  const d = max(f.hold, f.keep) - r.z; if (f.flap > 0) { f.flap -= dt; if (d < -.4) f.flap = 0; return [clamp(1 + d * .7, .9, 4), .8]; } if (d > f.slack || r.z < f.must) {      // it takes its time above open ground, not in front of a roof
    f.flap = .9 + chance() * 1.5; f.slack = 1 + chance() * 2.6; } return [-DRIFT, 0];
}

// A short press of what takes off is a hop instead: up onto a bench, a wall, a railing, a bin, a car or a log in front of it, or else a
// small one on the spot. Its wings help, for it has no hands. Held longer, it is in the air anyway
const TAP = .22, HIGH = 1.6, WIDE_HOP = 2.4;      // s; m, how high and how far a hop reaches
function leap(r, f, tap, go) {
  const X = r.x + cos(r.a), Y = r.y + sin(r.a), was = r.z; let best = null, score = 9; r.z = tap.z + HIGH - .6;
  const clear = (p) => { if (!open(r, r.x, r.y, was, p, .06)) return false; return !(f.bodies || []).some((b) => hypot(b.x + b.ox - p.x, b.y + b.oy - p.y) < BODY && abs(b.z - p.z) < 1.8); };
  const see = (p, narrow) => { const dx = p.x - r.x, dy = p.y - r.y, q = hypot(dx, dy), off = abs(wrap(Math.atan2(dy, dx) - r.a)), up = p.z - tap.z; if (q < .2 || q > WIDE_HOP || off > (q < .6 ? 1.4 : .9) || up < .12 || up > HIGH) return; const k = q + off * 1.2; if (k < score && clear(p)) { score = k; best = { x: p.x, y: p.y, z: p.z, p: narrow ? p : null }; } };
  for (const b of r.boxes || []) { const c = cos(b.a), s = sin(b.a), x = X - b.x, y = Y - b.y, l = max(0, b.l - .14), w = max(0, b.w - .14), u = clamp(x * c + y * s, -l, l), v = clamp(y * c - x * s, -w, w); see({ x: b.x + u * c - v * s, y: b.y + u * s + v * c, z: topAt(b, u) }, min(b.l, b.w) < .16); }
  for (const p of f.spots?.(r) || []) if (!p.p) see(p, true); for (const p of edges(r, 1.1, 1.5, HIGH)) see(p, true);
  const at = (d) => ({ x: r.x + cos(r.a) * d, y: r.y + sin(r.a) * d }), flat = (p) => water(r, p.x, p.y, tap.z + .5) ?? below(r, p.x, p.y); if (!best) for (const d of [.6, 1, 1.4, 1.8]) { const p = at(d); r.z = tap.z + HIGH - .6; p.z = below(r, p.x, p.y); see(p, false); }
  if (!best) { r.z = tap.z; best = at(go > 0 ? 1.2 : .45); best.z = flat(best); if (best.z < tap.z - 1.2) { r.z = was; return; } if (best.z > tap.z + .12 || !clear(best)) { best = { x: r.x, y: r.y }; best.z = flat(best); } best.p = null; }
  r.z = was; const d = hypot(best.x - r.x, best.y - r.y), up = best.z - was; f.leap = { ...best, from: tied(f.raft?.b, { x: r.x, y: r.y, z: was }), to: best.p || tied(hull(r, best.x, best.y, best.z)?.b, { x: best.x, y: best.y, z: best.z }), d, t: 0, T: .3 + d * .11 + max(0, up) * .16, H: .14 + max(0, up) * .22, v: go > 0 && !best.p ? PACE.waddle : 0, a: d > .3 ? Math.atan2(best.y - r.y, best.x - r.x) : r.a };
}
function hopping(r, f, dt) {
  const l = f.leap, u = min(1, (l.t += dt) / l.T), z = r.z, a = l.from, b = l.to; a.at?.(); if (b.boat) b.at(); r.x = mix(a.x, b.x, u); r.y = mix(a.y, b.y, u); r.z = mix(a.z, b.z, u) + 4 * u * (1 - u) * l.H; f.vz = (r.z - z) / dt; r.v = l.d / l.T; r.dist += r.v * dt; r.a = wrap(r.a + wrap(l.a - r.a) * min(1, dt * 9)); f.work = 1; f.turn = 0;
  if (u < 1) return; f.leap = null; f.up = false; f.since = 0; f.vz = 0; r.v = l.v; r.z = b.z; if (l.p) { f.perch = l.p; r.v = 0; } else if (f.wet !== null) f.sprays.push([r.x, r.y, f.wet, .08, cos(r.a), sin(r.a)]);
}

function air(r, f, dt, inp) {
  if (f.tap) { f.tap.t += dt; if (f.tap.t > TAP) f.tap = null; else if (!inp.hop) { leap(r, f, f.tap, inp.go || 0); f.tap = null; } } if (f.leap) return hopping(r, f, dt);
  let go = clamp(inp.go || 0, -1, 1), turn = -clamp(inp.turn || 0, -1, 1), climb = clamp((inp.hop ? 1 : 0) + (inp.glance?.[1] || 0), -1, 1), v, vz; const h = r.z - f.under, low = r.z - max(f.under, f.ahead), sharp = inp.sharp ? 1.55 : 1; let rate = turn * sharp * mix(1.9, 1.35, smooth(8, 16, r.v)), quick = 4.5, power;
  if (go < 0) f.down = true; else if (go > 0 || turn || climb > .1 || h > 1) f.down = false; else if (f.down) go = -1;      // let go just above the ground and it still comes down
  const idle = !f.dive && !f.aim && !(f.flee > 0) && !go && !inp.fast && abs(climb) <= .1; if (!idle) f.idle = false; if (go < 0 || f.jump) f.dive = null; f.jump = false;
  if (f.dive) ({ v, vz, rate, quick } = swoop(r, f, dt, rate)), power = 0;
  else if (f.aim) return settle(r, f, dt);
  else if (f.flee > 0) { f.flee -= dt; v = 12; vz = 4.2; power = 1; }
  else if (climb > .1) { v = go > 0 ? 9.5 : 7; vz = CLIMB * climb; power = 1; }
  else if ((inp.fast && go >= 0) || climb < -.1) { v = PACE.swoop - 2; vz = -DIVE * (inp.fast ? 1 : -climb) * smooth(.8, 6, low); power = 0; if (go > 0 || inp.fast) vz = max(vz, (1.1 - low) * 3); }
  else if (go > 0) { v = mix(PACE.glide, PACE.beat, inp.want ?? go); vz = low < 1.1 ? (1.1 - low) * 3 : 0; power = .8; }
  else if (go < 0) { const edge = h < 7 && below(r, r.x + cos(r.a) * (.6 + r.v * .5), r.y + sin(r.a) * (.6 + r.v * .5)) < f.under - 2.5; v = edge ? .5 : mix(PACE.glide, PACE.slow, -go); vz = -clamp(h * (edge ? 2 : .8), edge ? 1.2 : .7, edge ? 3.2 : mix(1.2, 3.2, -go)); power = 1; }      // before the edge of a roof it comes straight down
  else { v = PACE.glide; [vz, power] = drift(r, f, dt); if (!turn) rate = f.veer * .8; }
  if (f.over && vz < 4) { vz = 4; power = 1; } if (f.away) rate = f.away * 1.7; if (f.home) { rate = clamp(f.home * 1.5, -1.3, 1.3); f.dive = null; r.note = 'edge'; } if (vz > 0) vz *= thin(r, CEILING);
  f.turn = ease(f.turn, rate, quick, dt); r.a = wrap(r.a + f.turn * dt); r.v = toward(r.v, v, dt * (r.v > v ? 7 : f.dive ? 14 : 8)); f.vz = ease(f.vz, vz, f.dive ? 7 : f.since < .5 ? 1.5 : 3.2, dt); f.work = power;
  const was = r.z, D = r.sky.deck(r.x, r.y); r.x += cos(r.a) * r.v * dt; r.y += sin(r.a) * r.v * dt; r.z += f.vz * dt; r.dist += r.v * dt;
  if (D && r.z > D[0] - .6 && was < D[0] + .8) { r.z = max(min(was, D[0] - .6), min(r.z, D[0] - .6)); f.vz = min(0, f.vz); f.roof = .5; } else f.roof = max(0, (f.roof || 0) - dt);      // under a bridge its girders are the ceiling
  bump(r, f, dt, WIDE); const roof = r.skins?.top(r.x, r.y, r.z + BELLY, 1); if (roof > r.z) { r.z = roof + .02; f.vz = max(f.vz, .3); } around(r, f);
  touch(r, f, dt, go > 0 || idle || climb > .1 || f.dive || f.flee > 0 || f.since < .5);
}

// At something to eat, and always past the person: beside a shoulder, never through anybody. `at` moves along with whoever holds it
function swoop(r, f, dt) {
  const p = f.dive, at = p.at(); p.t += dt; if (!at || p.t > 4) { f.dive = null; return { v: r.v, vz: 0, rate: 0, quick: 4 }; }
  let { x, y, z, body } = at; const dx = x - r.x, dy = y - r.y, d = hypot(dx, dy);
  if (body) { const bx = body.x - r.x, by = body.y - r.y, l = hypot(bx, by) || 1, nx = -by / l, ny = bx / l; if (l > 1.5 || !p.side) { const off = (x - body.x) * nx + (y - body.y) * ny; if (abs(off) > .08 || !p.side) p.side = Math.sign(off) || 1; } x = body.x + nx * p.side * NEAR; y = body.y + ny * p.side * NEAR; z += .05; } else z += .12;
  const X = x - r.x, Y = y - r.y, D = hypot(X, Y), off = wrap(Math.atan2(Y, X) - r.a); if (D < 1.6 && abs(off) > 1.4) { f.dive = null; f.flee = .7; p.missed?.(); }
  const v = clamp(6.5 + D * .75, 7.5, PACE.swoop) * (abs(off) > .8 ? .7 : 1), T = max(.12, (D - .2) / max(r.v, 4)); return { v, vz: clamp((z - r.z) / T, -9, 6), rate: clamp(off * 4, -3, 3) * (D < .5 ? .2 : 1), quick: 9 };
}

// somebody sits or stands right there. On a head it may come down, so a head is never taken
const taken = (f, p) => !p.p && !p.ride && !!f.bodies?.some((b) => abs(b.z - p.z) < 2 && hypot(b.x + b.ox - p.x, b.y + b.oy - p.y) < BODY + .2);
// the last few metres to a perch: slower and slower, feet first
function settle(r, f, dt) {
  const p = f.aim, l = f.led; if (p.boat && !p.at()) { f.aim = null; return; } if (l?.p === p && !p.ride) { const x = p.x - l.x, y = p.y - l.y; if (hypot(x, y) < 2) { r.x += x; r.y += y; r.z += p.z - l.z; } } f.led = { p, x: p.x, y: p.y, z: p.z };      // what it comes down on may go its own way, and then it goes along
  const X = p.x - r.x, Y = p.y - r.y, d = hypot(X, Y), up = p.z + min(2.6, max(0, d - .35) * .42), off = d > .15 ? wrap(Math.atan2(Y, X) - r.a) : 0; f.work = 1;
  f.turn = ease(f.turn, clamp(off * 2.4, -2.6, 2.6) * smooth(.1, .7, d), 7, dt); r.a = wrap(r.a + f.turn * dt); r.v = toward(r.v, clamp(d * 1.25, .5, 5.5) * max(.25, cos(off)), dt * 9); f.vz = ease(f.vz, clamp((up - r.z) * 3, -4, 3), 8, dt);
  const s = min(d, r.v * dt), k = smooth(3, 1, d); r.x += mix(cos(r.a) * s, X / (d || 1) * s, k); r.y += mix(sin(r.a) * s, Y / (d || 1) * s, k); r.z += f.vz * dt; r.dist += s; if (d < 1 && r.z < p.z) { r.z = ease(r.z, p.z, 14, dt); f.vz = max(0, f.vz); }
  if (d < .07 && abs(r.z - p.z) < .07) { f.up = false; f.perch = p; f.aim = null; r.v = f.vz = f.turn = 0; f.since = 0; } else if (d < 1.2 && r.z - p.z > 1.5) r.v = min(r.v, .8);
}

// brushing past something: it slides along and turns a little, and never stops dead
function bump(r, f, dt, room) {
  let [px, py] = r.collide(r.x, r.y, room); if (r.skins) { const o = [r.x + px, r.y + py, r.z + BELLY], z = o[2]; if (r.skins.push(o, room * .75)) { r.skins.push(o, room * .75); px = o[0] - r.x; py = o[1] - r.y; if (f.up) { r.z += o[2] - z; if (o[2] < z - 1e-4) f.vz = min(f.vz, 0); } } } if (f.wet === null) { const h = attic(r, r.x + px, r.y + py, r.z); if (h > GABLE) { px = -cos(r.a) * r.v * dt; py = -sin(r.a) * r.v * dt; } else if (h) f.under = max(f.under, r.z + h); if (f.up) f.under = max(f.under, r.city.roof(r.x + px, r.y + py, r.z + .36)); }      // no wall stops it at a roof's edge up to 35 cm above its feet: it is on top at once, not only with the next picture
  const l = hypot(px, py); if (l < 1e-4) return false; r.x += px; r.y += py; const nx = px / l, ny = py / l, c = cos(r.a), s = sin(r.a), into = -(c * nx + s * ny); if (into > .05 && f.up) { r.a = wrap(r.a + (Math.sign(c * ny - s * nx) || 1) * min(into, .8) * 5 * dt); if (r.v > 6 && into > .5) r.bump = max(r.bump, .3); r.v *= 1 - min(.5, into * 5 * dt); f.dive = null; } return true;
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
  if (p) { if (go > 0 && f.since > .4) return launch(r, f, 1.6); const at = p.at?.(); if (p.at && !at) return launch(r, f, 1.8); if (at) { r.x = at.x; r.y = at.y; r.z = at.z; } else { const k = min(1, dt * 12); r.x += (p.x - r.x) * k; r.y += (p.y - r.y) * k; r.z += (p.z - r.z) * k; } r.v = 0; return; }
  const top = swim ? PACE.swim * (inp.fast ? 1.5 : 1) : inp.fast ? PACE.run : PACE.waddle, want = go > 0 ? top * (inp.fast ? 1 : clamp(inp.want ?? go, .25, 1)) : go * PACE.back; r.v = toward(r.v, want, dt * (r.v > want ? r.v > 2 ? 6 : 5 : 4));
  r.x += cos(r.a) * r.v * dt; r.y += sin(r.a) * r.v * dt; r.dist += abs(r.v) * dt; bump(r, f, dt, SLIM); f.run = inp.fast && go > 0 && !swim && r.v > PACE.run - .15 ? f.run + dt : 0; if (f.run > .45) return launch(r, f, 1.9);      // a good run ends in the air
  if (!swim && abs(r.v) > 1.5) f.under = below(r, r.x, r.y);                      // running out its speed up a pitched roof it has to rise as fast as the roof does
  const g = f.under - r.z; if (g < -.35 && !swim) { f.up = true; f.since = .5; f.vz = -.4; r.v = max(r.v, 2.6); return; } r.z += swim ? g * min(1, dt * 8) : clamp(g, -dt * 2.5, dt * (2.5 + abs(r.v))); f.vz = 0;
}

// ---- from outside ----------------------------------------------------------------------------------------------------
// Put down somewhere: on the ground there, whatever that is
export function perch(r, x, y, a, z) { r.x = x; r.y = y; r.a = a ?? r.a; const f = hatch(r), g = r.t.surface(x, y, (z ?? r.t.ground(x, y)) + .6); r.z = z !== undefined && abs(z - g) > .6 ? z : g; r.gather(); const w = water(r, x, y, r.z + .5); f.wet = w; f.under = w ?? below(r, x, y); if (z === undefined || r.z < f.under) r.z = f.under; f.up = r.z > f.under + .4; return f; }
// Out of trouble: up into the free air above the same place
export function free(r) { if (!Number.isFinite(r.x + r.y)) { r.x = r.good?.[0] || 0; r.y = r.good?.[1] || 0; } r.lost = { x: r.x, y: r.y, z: max(r.sky.top(r.x, r.y), r.sky.deck(r.x, r.y)?.[1] ?? -1e9) + 6, a: Number.isFinite(r.a) ? r.a : 0, wet: false, say: 'Back in the air' }; }

// What its shape follows, from the way it moves: `g` is the entry that world/gullview.js draws. See the top of life/gulls.js
// What its feet are on, for the soft shade under it. firm: 1 where that goes on all round, less towards an edge, 0 on a head, a lamp or a beam,
// which are too narrow for it and would leave it hanging in the air. tilt: how the roof or the ground rises to the east and to the north
const SOLE = .24, ROUND = Array.from({ length: 8 }, (_, i) => [cos(i * PI / 4), sin(i * PI / 4)]);      // m, as far as the shade reaches
export function footing(r) {
  const lie = (x, y) => below(r, r.x + x, r.y + y) - r.z, rise = (x, y) => { const e = lie(x, y) - lie(-x, -y); return abs(e) > .3 ? 0 : e / .24; }, tilt = [rise(.12, 0), rise(0, .12)]; let room = SOLE;
  for (const [c, s] of ROUND) for (let d = .06; d <= room + 1e-6; d += .06) if (abs(lie(c * d, s * d) - (tilt[0] * c + tilt[1] * s) * d) > .05) { room = d - .06; break; }
  return { firm: room / SOLE, tilt };
}
export function pose(r, g, dt) {
  const f = r.fl, up = f.up, h = r.z - f.under, work = f.work || 0, near = f.aim ? hypot(f.aim.x - r.x, f.aim.y - r.y) : 9, down = up && (near < 2.2 || (h < 1.1 && f.vz < -.1 && r.v < 6.5)); g.v = abs(r.v); g.vz = f.vz; g.a = r.a; g.x = r.x; g.y = r.y;
  f.up_ = toward(f.up_, up ? 1 : 0, dt * (up ? 9 : 7)); g.state = up ? f.since < .5 ? 'rise' : down ? 'land' : 'glide' : f.wet !== null && !f.perch ? 'swim' : g.v > .02 ? 'walk' : 'stand'; g.z = up ? r.z + STAND * g.size : g.state === 'swim' ? r.z - .02 : r.z;
  if (up || g.state === 'swim') { g.firm = 1; g.tilt = null; f.foot = null; } else if (!f.foot || f.foot.p !== f.perch || !f.perch && hypot(f.foot.x - r.x, f.foot.y - r.y) > .03) { f.foot = { p: f.perch, x: r.x, y: r.y }; Object.assign(g, footing(r)); }
  g.open = toward(g.open, up ? f.dive ? .86 : 1 : f.run > .05 ? .8 : 0, dt * (up ? 7 : f.run > .05 ? 3 : 2.6)); g.legs = toward(g.legs, !up || down || f.since < .2 ? 1 : 0, dt * (down ? 5 : 3.5)); g.tread = toward(g.tread ?? 1, up ? 0 : 1, dt * 7);
  g.power = toward(g.power, up ? (r.v < 6 && !f.dive ? 1 : work) : 0, dt * 4); g.beat += dt * (up ? 2.6 + 1.2 * smooth(6, 3, r.v) + .8 * smooth(1, 4, f.vz) : 2.6); g.bank = ease(g.bank, up ? clamp(-f.turn * .5, -.75, .75) * smooth(1, 5, r.v) : 0, 5, dt);
  g.pitch = ease(g.pitch, up ? clamp(f.vz / max(5, r.v) * .75 + (down ? .4 : .2) * smooth(5.5, 2.5, r.v), -.5, .5) : 0, 6, dt); if (!up) g.stride = ((g.stride + (g.state === 'swim' ? dt * (.25 + abs(r.v) * 1.6 + abs(f.turn) * .3) : r.v * dt / strideLength(g.v) / g.size)) % 1 + 1) % 1; g.neck = ease(g.neck, up ? f.dive ? .12 : 0 : g.v > 2 ? .15 : f.perch ? .8 : .6, 4, dt); g.head = ease(g.head, up ? clamp(f.turn * .15, -.3, .3) : clamp(f.turn * .3, -.7, .7), 5, dt);
}
