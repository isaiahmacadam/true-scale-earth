// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Movement in metres and seconds: riding, walking, hills, walls and parked cars.
import { SHAFT } from '../city/columns.js';
import { trunks, clearTrunks, offRoot } from './trunks.js';
import { floorHeight, inside } from '../city/terrain.js';
import { CAR_LENGTH, CAR_TOP, carKind, isParked } from '../world/cars.js';
import { VEHICLES, G, drive, maxSteer } from './vehicles.js'; import { Springs, uneven } from './springs.js';

// Low street furniture you can bump into, jump over or land on: object kind -> half depth, half width, height (metres)
export const LOW = { 0: [.27, 1.22, .43], 1: [.17, .17, .75], 2: [.3, .3, 1], 6: [.27, .27, 1.42], 12: [.55, .55, .6], 16: [.09, 1.01, 1.12], 17: [.06, 1.01, 1.11], 18: [.05, 1.01, 1.11], 19: [.07, 1.01, 1.11], 20: [.25, 1.01, .36], 21: [.21, 1.01, .51], 22: [.14, .14, 3.96], 23: [.11, .11, 4.11], 24: [.1, .1, 5.09], 25: [.09, .09, 4.03], 26: [.2, .2, 4.24], 38: [.2, .2, 7], 27: [.07, 1.12, .62], 28: [.1, .1, .78], 29: [.3, .9, .44], 43: [.32, .9, .44], 30: [.28, 1.01, .34] };
// Height of the top at a point along the object: a car has a bonnet, a windscreen and a roof.
export const topAt = (b, lx) => { const h = b.h ?? 1.5; if (!b.car) return b.z + h; const t = clamp((.64 - Math.abs(lx) / b.l) / .26, 0, 1); return b.z + h * (.62 + .38 * t); };

const STEP = 1 / 120, STEP_UP = .35, BOUNCE = .3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Rider {
  constructor(city, terrain) { this.city = city; this.t = terrain; this.x = 0; this.y = 0; this.z = 0; this.a = 0; this.v = 0; this.steer = 0; this.lean = 0; this.pitch = 0; this.limit = 30; this.pace = 6; this.walk = false; this.drive = 0; this.bump = 0; this.dist = 0; this.obstacles = []; this.left = 0; this.wet = 0; this.air = false; this.vz = 0; this.base = 0; this.own = 0; this.landed = 0; this.want = 0; this.sharp = 0; this.spin = 0; this.slide = 0; this.floor = 0; this.climb = 0; this.hold = 0; this.wob = this.down = this.clock = this.rattle = 0; this.sway = new Springs(); this.on = false; this.kx = this.ky = 0; this.spec = VEHICLES.bike; this.stalls = {}; }

  // Where a vehicle that stands in the city belongs, and where it was left if that is somewhere else: { home, left }, each { x, y, a, z }.
  stall(kind) { return this.stalls[kind] ||= { home: null, left: null }; }
  get berth() { return this.stall('seaplane').home; } set berth(b) { this.stall('seaplane').home = b; }
  get moored() { return this.stall('seaplane').left; } set moored(m) { this.stall('seaplane').left = m; }

  // z: the height you were at, for a bridge, a dock or a floor above the ground
  place(x, y, look, z) { this.swim?.stop(); if (!this.walk && this.spec.put) return this.spec.put(this, x, y, this.a); this.x = x; this.y = y; this.z = this.t.land?.at(x, y) ?? this.t.surface(x, y, this.t.ground(x, y) + 3); if (z !== undefined) this.z = this.t.surface(x, y, z + .6); if (look) this.a = Math.atan2(look[1] - y, look[0] - x); this.lift = null; this.v = this.wx = this.wy = 0; this.steer = 0; this.base = this.floor = this.own = this.z; this.air = this.on = false; this.vz = this.climb = this.wob = this.kx = this.ky = this.rattle = 0; this.sway.rest(); this.want = 0; if (z > this.z + STEP_UP) { this.z = z; this.air = true; } if (!this.air && this.city.near) { this.still = null; this.gather(); } }

  // These floors have just come. Whoever stands where one of them carries them is on it at once, and doesn't rise through its boards. For everybody else nothing changes
  lifted(floors) { if (this.air || this.on || this.swim?.on || !this.walk && this.spec.move) return; const z = this.t.surface(this.x, this.y, this.feet() + .6); if (z > this.z && floors.some((f) => floorHeight(f, this.x, this.y) === z && inside(f.poly, this.x, this.y))) this.z = this.base = this.floor = this.own = z; }

  jump() { if (this.swim?.on) return this.swim.climb(); if (this.walk || !this.spec.move) this.want = .14; }                          // pressed just before landing still counts

  collide(px, py, r) {                                 // returns the push needed to clear every wall near a circle
    let nx = 0, ny = 0; const own = this.feet(), z = Math.max(own, this.t.surface(px, py, own + .6));   // each wheel goes by what is under it, so rolling off a low wall never catches the other one
    for (const s of this.city.wallsNear(px, py, true)) {
      if (this.bare && s.id === this.bare || s.top < z + STEP_UP || s.bot > z + 1.6 || (s.kind === 3 && this.walk)) continue;      // whatever you are above, you clear, and on foot you go through a door
      const dx = s.bx - s.ax, dy = s.by - s.ay, L = dx * dx + dy * dy || 1, t = clamp(((px + nx - s.ax) * dx + (py + ny - s.ay) * dy) / L, 0, 1), ex = px + nx - s.ax - dx * t, ey = py + ny - s.ay - dy * t, d = Math.hypot(ex, ey);
      // A tile can arrive around a player. Its columns run clockwise:
      // the inside face must let the player leave without a shove.
      if (s.column && dx * ey < dy * ex) continue;
      if (d < r && d > 1e-5) { nx += ex / d * (r - d); ny += ey / d * (r - d); }
    }
    const boxes = this.boxes ||= []; for (const b of boxes) {
      const c = Math.cos(b.a), s = Math.sin(b.a), ux = px + nx - b.x, uy = py + ny - b.y, lx = c * ux + s * uy, ly = -s * ux + c * uy; if (b.z - z > 1.6 || this.z > topAt(b, clamp(lx, -b.l, b.l)) - (this.on ? .6 : .25)) continue; const qx = clamp(lx, -b.l, b.l), qy = clamp(ly, -b.w, b.w); let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
      if (d < 1e-6) { if (b.l - Math.abs(lx) < b.w - Math.abs(ly)) { ex = Math.sign(lx) || 1; ey = 0; d = -(b.l - Math.abs(lx)); } else { ex = 0; ey = Math.sign(ly) || 1; d = -(b.w - Math.abs(ly)); } } else { ex /= d; ey /= d; }
      if (d < r) { const p = r - d; nx += (c * ex - s * ey) * p; ny += (s * ex + c * ey) * p; }
    }
    const push = [nx, ny];
    return this.trunks?.length ? clearTrunks(this.trunks, px, py, z, r, push) : push;
  }
  // A slit can put the middle over the street below. Use the same level for wheels, floor and collisions.
  // On the ground count only the height that the bike, its support and its middle reached: a front wheel on a high edge doesn't lift the rest on to it.
  feet() { return Math.max(this.floor, this.air || this.on ? this.z : Math.min(this.z, this.base, this.own)); }
  // What the wheels stand on at a point: the street, a roof, or the top of something they are already above.
  support(x, y) {
    let z = this.t.surface(x, y, this.feet() + .6); if (this.air || this.on) { const roof = this.city.roof?.(x, y, this.z + STEP_UP, this.bare); if (roof > z) { z = roof; this.top = true; } }
    const boats = this.city.decks, deck = boats ? boats.deck(x, y, this.feet() + STEP_UP) : -1e9; if (deck >= z) { z = deck; this.top = true; if (this.z - deck < .5) this.raft = boats.on(); }      // on board
    const feet = this.z + (this.on ? .6 : .3);
    for (const b of this.boxes || []) { if (b.z + (b.h ?? 1.5) < z || Math.abs(b.x - x) > b.l + b.w || Math.abs(b.y - y) > b.l + b.w) continue; const c = Math.cos(b.a), s = Math.sin(b.a), lx = c * (x - b.x) + s * (y - b.y), ly = -s * (x - b.x) + c * (y - b.y); if (Math.abs(lx) > b.l || Math.abs(ly) > b.w) continue; const top = topAt(b, lx); if (top > z && top < feet) { z = top; this.top = true; } }
    return z;
  }

  // parked cars and street furniture within so many metres
  things(R, tiles = this.city.near(this.x, this.y, R), ahead = true) {
    const b = []; for (const t of tiles) { for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const k = LOW[o[i + 4]]; if (k && Math.abs(o[i] - this.x) < R && Math.abs(o[i + 1] - this.y) < R) b.push({ x: o[i], y: o[i + 1], z: o[i + 2], a: o[i + 3], l: k[0], w: k[1] * Math.abs(t.scales?.[i / 5] ?? 1), h: k[2] }); } for (let i = 0, o = t.cars || []; i < o.length; i += 5) if (Math.abs(o[i] - this.x) < R && Math.abs(o[i + 1] - this.y) < R && isParked(o[i + 4], this.city.parked ?? 1)) b.push({ x: o[i], y: o[i + 1], z: o[i + 2], a: o[i + 3], l: CAR_LENGTH[carKind(o[i + 4])] / 2, w: .95, h: CAR_TOP[carKind(o[i + 4])], car: true }); }
    // Let the automatic rider plan a way round the very same posts. They cannot support wheels.
    if (ahead) for (const [x, y, top, z, w] of trunks({ city: this.city }, this.x, this.y, tiles, R)) b.push({ x, y, z, a: 0, l: w, w, h: top - z, round: true });
    if (ahead) for (const { columns: p } of tiles) if (p) for (let i = 0; i < p.length; i += SHAFT) {
      // The first and sixth corners are opposite ends of the diameter.
      const x = (p[i] + p[i + SHAFT / 2]) / 2, y = p[i + 1], w = p[i] - x;
      if (Math.abs(x - this.x) < R && Math.abs(y - this.y) < R && this.z < p[i + 4]) b.push({ x, y, z: this.z, a: 0, l: w, w, round: true });
    }
    return b;
  }
  gather() {                                           // what is close enough to touch, traffic too
    const { city, x, y } = this, b = this.still;
    if (!b || city.version == null || b.version !== city.version || b.every !== !!city.trees?.every || b.parked !== city.parked || Math.abs(x - b.x) >= 4 || Math.abs(y - b.y) >= 4) {
      const tiles = city.near(x, y, 12);
      this.still = Object.assign(this.things(12, tiles, false), { x, y, version: city.version, every: !!city.trees?.every, parked: city.parked });
      trunks(this, x, y, tiles);
    }
    this.boxes = this.obstacles.length ? this.still.concat(this.obstacles) : this.still; this.gx = x; this.gy = y;
    if ((!b || b.version !== city.version || b.every !== !!city.trees?.every) && !this.air && !this.swims && (this.walk || !this.spec.move)) offRoot(this, this.trunks);
  }

  // A boat takes along who stands on it, also through a jump
  sail() {
    const l = this.lift; if (!l) return; const { b } = l, c = Math.cos(b.a), s = Math.sin(b.a), x = b.x + c * l.u - s * l.v, y = b.y + s * l.u + c * l.v; if (Math.hypot(x - this.x, y - this.y) < 2) { this.x = x; this.y = y; this.a = wrap(this.a + b.a - l.a); }
  }
  aboard(jump) { const b = this.raft?.b || (jump && this.lift?.b); if (!b) { this.lift = null; return; } const c = Math.cos(b.a), s = Math.sin(b.a), dx = this.x - b.x, dy = this.y - b.y; this.lift = { b, a: b.a, u: c * dx + s * dy, v: c * dy - s * dx }; }

  // The physics runs at a fixed 120 steps a second, so it behaves the same at any frame rate.
  update(dt, inp) {
    this.city.decks?.tide(); if (!this.walk && this.spec.move) { this.sail(); this.raft = null; this.spec.move(this, dt, inp); return this.aboard(); }              // a vehicle that doesn't roll on the street
    if (this.swim?.on) return this.swim.step(dt, inp);
    this.rattle += ((!this.air && !this.on && !this.walk && this.city.rough?.(this.x, this.y) ? 1 : 0) - this.rattle) * Math.min(1, dt * 4); this.springs(dt);
    this.sail(); this.gather(); this.left = Math.min(this.left + dt, .1);
    // The last frame can end on the far bank of a narrow creek. Check each step, just as for a wall.
    let pond = null;
    while (this.left >= STEP) {
      this.raft = null; if (this.want > 0) { this.want -= STEP; if (!this.air) this.leap(); }
      this.walk ? this.stepWalk(STEP, inp) : this.stepRide(STEP, inp); this.left -= STEP;
      if (!this.raft && !this.on && this.sky?.pond) {
        const w = this.sky.pond(this.x, this.y, this.feet());
        if (w !== null && (!this.air || this.z < w + .05)) { pond = w; this.left = 0; break; }
      }
    }
    this.aboard(this.air);
    if (this.swim?.enter(dt, pond)) { this.lost = null; return; }
    // Remember the last good spot, a few metres clear of any edge. The street seen through a slit can be clear but on the wrong level.
    this.lost = null; const sea = this.city.man.seaLevel ?? -1e9, at = (dx, dy) => this.t.surface(this.x + dx, this.y + dy, this.floor + .6), low = at(0, 0);
    this.under = this.z < low - .6 ? (this.under || 0) + dt : 0;      // a high step takes the wheels a moment: only who stays under the ground is lost
    const wet = pond !== null || low < sea && !this.raft && this.z < sea + .05;
    const sunk = wet || this.under > .4; if (sunk && !this.good) this.good = this.refuge?.(this.x, this.y);      // no good spot yet, so ask for one
    if (sunk && this.good) { const [x, y, a, z] = this.good, d = Math.hypot(x - this.x, y - this.y); this.lost = { x, y, z, a: wet && d > .5 ? Math.atan2(y - this.y, x - this.x) : a, wet, from: [this.x, this.y, pond ?? sea] }; }
    else if (!sunk && (this.safe = (this.safe || 0) + dt) > .25 && !this.air && !this.on && Math.abs(this.z - low) < .6 && [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([dx, dy]) => { const z = at(dx, dy); return z > sea + .5 && Math.abs(z - low) < 1.2; })) { this.safe = 0; this.good = [this.x, this.y, this.a, low]; }
    const e = this.city.man.extent; this.x = clamp(this.x, e[0] + 12, e[2] - 12); this.y = clamp(this.y, e[1] + 12, e[3] - 12);
  }

  // Brick, stone and boards are uneven: each wheel meets the bumps that lie under it, and the frame moves softly on its springs
  springs(dt) {
    if (this.rattle < .01 && !this.sway.up && !this.sway.nod) return; const c = Math.cos(this.a) * .56, s = Math.sin(this.a) * .56, k = this.rattle * .016, a = k && uneven(this.x + c, this.y + s, 2.3) * k, b = k && uneven(this.x - c, this.y - s, 2.3) * k; this.sway.step(dt, (a + b) / 2, (a - b) / 1.12);
  }

  // The jump adds to whatever the street already gives you, and a fast bike pops a little higher.
  leap() { const fast = clamp((Math.abs(this.v) - 8) / 12, 0, 1); this.air = true; this.vz = Math.sqrt(2 * G * this.spec.hop) * (1 + .22 * fast) + clamp(this.climb, 0, 5); this.want = 0; this.hold = .35; }

  // At speed the street can drop away faster than gravity pulls: over a crest, off a ramp or a step. Then you fly.
  crest() {
    if (Math.abs(this.v) < 8) return; const c = Math.cos(this.a), s = Math.sin(this.a), gap = (t) => this.z + this.climb * t - G * t * t / 2 - this.support(this.x + c * this.v * t, this.y + s * this.v * t);
    if (gap(.16) > .06 && gap(.04) > 0) { this.air = true; this.vz = this.climb; this.hold = 0; }
  }

  stepRide(dt, inp) {
    this.clock += dt; if (this.air) return this.fly(dt, .56, inp); const V = this.spec; this.drive = Math.max(0, inp.go); const before = this.v;
    // A tight turn (Q and E, or brake and steer together): the rear wheel steps out a little and the bike swings
    // round. It sheds just enough speed for the corner by itself, also with the pedals held.
    const sharp = this.v > 1.2 ? Math.abs(inp.turn) * Math.max(inp.sharp || 0, Math.min(1, Math.max(0, -inp.go) * 1.5)) : 0; this.sharp += (sharp - this.sharp) * Math.min(1, dt * 9);
    if (inp.go < 0 && this.v <= .05) this.v = Math.max(-V.reverse * -inp.go, this.v - 1.2 * dt);              // foot it backwards
    else { this.v += drive(V, { v: this.v, air: this.tailwind && this.v > 0 ? Math.max(0, this.v - this.tailwind(this)) : this.v, throttle: inp.go < 0 ? inp.go * (1 - .55 * this.sharp) : inp.sharp && this.v > 5.5 ? -Math.min(.6, (this.v - 5.5) * .3) : inp.go, slope: this.pitch, limit: this.limit, wet: this.wet }) * dt; if (inp.go <= 0 && before > 0 && this.v < 0) this.v = 0; if (inp.go === 0 && Math.abs(this.v) < .3) this.v = 0; }   // feet down at a stop
    // the rider eases the bars towards the tightest turn that grip allows, and the bike leans to balance it
    const lim = Math.min(.95, maxSteer(V, this.v, this.wet) * (1 - .35 * Math.min(1, this.v / 14)) * (1 + 1.5 * this.sharp)), want = -inp.turn * lim; this.steer += (want - this.steer) * Math.min(1, dt * (inp.turn ? 5 : 8)); const yaw = this.v / V.wheelbase * Math.tan(this.steer);
    // nearly stopped, the rider puts a foot down and swings the bike round on the spot
    const still = inp.go > 0 ? 0 : 1 - Math.min(1, Math.abs(this.v) / 1.3); this.spin += (-inp.turn * still * 1.9 - this.spin) * Math.min(1, dt * 8); this.a = wrap(this.a + (yaw + this.spin) * dt);
    this.slide += (-Math.sign(this.steer) * this.sharp * Math.min(1, this.v / 8) * .26 - this.slide) * Math.min(1, dt * 6);           // how far the rear has stepped out, for the eye and the ear
    this.wob *= 1 - Math.min(1, dt * 3.2); this.lean += (clamp(-Math.atan(this.v * yaw / G), -.6, .6) + this.wob * Math.sin((this.clock - this.down) * 6) - this.lean) * Math.min(1, dt * 7); this.roll(dt); this.settle(dt, .56, false, inp); if (!this.air) this.crest();
  }

  // no ground under the wheels: momentum carries on, pedals and brakes do nothing
  fly(dt, half, inp) { this.drive = this.sharp = this.slide = 0; this.steer *= 1 - Math.min(1, dt * 4); this.lean *= 1 - Math.min(1, dt * 3); this.roll(dt); this.settle(dt, half, false, inp); }

  roll(dt) {
    const c = Math.cos(this.a), s = Math.sin(this.a); this.x += (c * this.v + this.kx) * dt; this.y += (s * this.v + this.ky) * dt; if (!this.air) { const k = 1 - Math.min(1, dt * 9); this.kx *= k; this.ky *= k; } this.dist += Math.abs(this.v) * dt;
    for (const [off, r] of [[.62, .34], [-.3, .36]]) { const [px, py] = this.collide(this.x + c * off, this.y + s * off, r), l = Math.hypot(px, py); if (l > 1e-4) { this.x += px; this.y += py; if (this.air) { this.glance(px / l, py / l, c, s); continue; } const along = (px * c + py * s) / l; if (along * this.v < 0) { const hit = Math.abs(along * this.v); if (hit > 2) this.bump = Math.min(1, hit / 8); this.v *= 1 - Math.min(1, Math.abs(along) * 1.05); const side = -px * s + py * c; this.a += clamp(side / l, -1, 1) * Math.min(1, Math.abs(this.v) * .25 + .3) * dt * 2.2; } } }
  }

  // Touching something solid in the air: bounce off it a little and slide along it, never hang there.
  glance(nx, ny, c, s) {
    let vx = c * this.v + this.kx, vy = s * this.v + this.ky; const into = vx * nx + vy * ny; if (into >= 0) return;
    vx -= (1 + BOUNCE) * into * nx; vy -= (1 + BOUNCE) * into * ny; this.bump = Math.max(this.bump, Math.min(1, -into / 8)); this.v = vx * c + vy * s; this.kx = vx - this.v * c; this.ky = vy - this.v * s;
  }

  stepWalk(dt, inp) {
    const f = inp.go, r = inp.turn, sp = (f < 0 ? Math.min(this.pace, 12) : this.pace) / 3.6, hold = this.air ? .2 : clamp(9.5 - sp * .7, f || r ? 3 : 5, 9), a = this.a, l = Math.max(1, Math.hypot(f, r)), c = Math.cos(a), s = Math.sin(a), vx = (c * f + s * r) / l * sp, vy = (s * f - c * r) / l * sp; this.wx = (this.wx || 0) + (vx - (this.wx || 0)) * Math.min(1, dt * hold); this.wy = (this.wy || 0) + (vy - (this.wy || 0)) * Math.min(1, dt * hold);
    this.x += this.wx * dt; this.y += this.wy * dt; const v = Math.hypot(this.wx, this.wy); this.v = v; this.dist += v * dt; const [px, py] = this.collide(this.x, this.y, .34); this.x += px; this.y += py; this.lean *= 1 - Math.min(1, dt * 8); this.settle(dt, .25, true, inp); if (!this.air && f > 0) this.crest();
  }

  settle(dt, half, foot, inp) {                             // follow the ground, easing over kerbs; past an edge, fall
    const c = Math.cos(this.a), s = Math.sin(this.a), k = (x, y) => this.support(x, y); this.top = false; let a = k(this.x + c * half, this.y + s * half), b = k(this.x - c * half, this.y - s * half);
    const mid = k(this.x, this.y); if (Math.abs(a - b) > .9) a = b = mid; const z = foot ? mid : (a + b) / 2;      // half over the edge of a deck or a wall: the bike stays up there until its middle is past the edge, and never sinks through it
    this.floor = this.t.surface(this.x, this.y, this.feet() + .6); if (this.air || this.on) this.own = this.z; else if (this.z - this.floor < .3) this.own = this.floor;      // more than 30 cm below the bike is a hole or a street further down, not its own ground
    if (!this.air && this.z - z > .45) { this.air = true; this.vz = 0; this.hold = 0; } const rise = z - this.base; this.base = z;
    if (this.air) {
      // holding the jump key a moment longer carries you a little higher
      this.hold = inp?.hop && this.vz > 0 ? this.hold - dt : 0; this.vz -= G * (this.hold > 0 ? .55 : 1) * dt; const to = foot ? 0 : clamp((a - b) / (half * 2), -.3, .3) * this.v; this.z += this.vz * dt; this.bump *= 1 - Math.min(1, dt * 5); if (this.vz > 0) this.z = Math.max(this.z, z); else if (this.z <= z) { this.air = false; this.on = this.top; this.landed = clamp(to - this.vz, 0, 6); this.wob = Math.min(.16, this.landed * .026); this.down = this.clock; this.climb = to; this.vz = 0; this.z = Math.max(this.z, z - .05); }
      this.pitch += (clamp(this.vz * .045, -.12, .16) - this.pitch) * Math.min(1, dt * 7); return;
    }
    this.on = this.top; this.climb += (clamp(rise / dt, -6, 6) * (Math.abs(rise) < .05 ? 1 : 0) - this.climb) * Math.min(1, dt * 22);
    const slope = .012 + Math.abs(this.v) * dt * .25; this.z += clamp(rise, -slope, slope); // a slope is followed exactly; only steps such as kerbs are softened
    this.z += (z - this.z) * Math.min(1, dt * (this.z < z ? 18 : 12)); this.pitch += (Math.atan2(a - b, half * 2) - this.pitch) * Math.min(1, dt * 9); this.bump *= 1 - Math.min(1, dt * 5);
  }
}
