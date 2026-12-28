// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How the camera of the photo mode floats: gently for a framing, or swiftly over the whole map, through no wall, floor or roof. It knows the
// city only through `space`, see photo.js, so tests can give it a made-up one.
import { CEILING } from './height.js';

// what the camera meets on its way
export function photoSpace(g) {
  const { city, terrain: t, skyline: s, rooms } = g, r = rooms?.inside?.room, low = r ? g.camera.position.y + .9 : 1e9;
  // in a room only its four walls count: the furniture is there for feet, and as high as a person
  const own = r && [[0, 0], [r.W, 0], [r.W, r.D], [0, r.D]].map((c) => r.map(...c)), shell = own?.map(([ax, ay], i) => { const [bx, by] = own[(i + 1) % 4]; return { ax, ay, bx, by, bot: -1e9, top: 1e9, kind: 0 }; });
  return { walls: (x, y) => shell || city.wallsNear(x, y, true), roof: (x, y, z) => city.roof(x, y, z), surface: (x, y, z) => t.surface(x, y, z), deck: (x, y) => s.deck(x, y)?.[0] ?? null, water: (x, y) => { const w = s.water(x, y); return w === null ? null : w + Math.max(0, s.wave(x, y)); }, ceiling: low, indoors: !!r, extent: city.man.extent, top: city.man.ceiling || CEILING, there: (x, y) => city.there(x, y) };
}

const INDOORS = 3, SOFT = 8, SLOW = 4, FAST = 12;      // metres from the player's eyes in a room, and metres a second: gentle, and with a stick pushed all the way
export const SWIFT = 45, MOST = 240; const RISE = .4, LIFT = .06, TOP = 3500;       // m/s with Shift near the ground and at most, how much each metre of height adds to it and to the gentle speed, and m above the sea, as high as the plane goes
const ROOM = .35, FEET = .3, SLAB = .4, STEP = .35;    // how close the camera comes to a wall and to a floor, how thick a floor above is, and the highest step it climbs by itself
const OPEN = 2, STRIDE = 2;                            // m: this far above all that is around, bigger steps are safe
const TIP = 1.48, TURN = .8, EASE = .28, GATHER = .6, LIFTED = .6;  // radians and seconds: how soon it follows, how soon it gathers speed with Shift, and how fast it then climbs a wall that is in the way
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), round = (v, n) => +v.toFixed(n);

// Lenses as photographers name them, for a picture 24 mm high; the slider goes from wide at 0 to long at 1
const WIDE = 14, LONG = 135, SPAN = Math.log(LONG / WIDE);
export const lens = { mm: (fov) => 12 / Math.tan(fov * RAD / 2), fov: (mm) => 2 * Math.atan(12 / mm) / RAD, at: (t) => lens.fov(WIDE * Math.exp(SPAN * clamp(t, 0, 1))), of: (fov) => clamp(Math.log(lens.mm(fov) / WIDE) / SPAN, 0, 1) };

export class Float {
  // from: { x, y, z, a, tip, fov }, a and tip in radians. home: the player's eyes. calm: the steady camera of the settings
  constructor(from, home, space, calm = false) {
    Object.assign(this, from); this.home = home; this.space = space; this.calm = calm; this.room = ROOM; this.v = [0, 0, 0]; this.spin = [0, 0]; this.lean = this.bank = 0; this.zoom = this.zoomTo_ = lens.of(this.fov);
    this.reach = space.indoors ? INDOORS : Infinity;
    this.floor = Math.max(...this.levels(this.x, this.y, this.z).filter((v) => v <= this.z + .1), -1e9); this.free = this.fits(this.x, this.y, this.z, this.z) !== null;
  }
  far(x = this.x, y = this.y, z = this.z) { const h = this.home; return Math.hypot(x - h[0], y - h[1], z - h[2]); }
  // turn by a finger or a stick, in radians for the usual lens; a long lens turns slower
  look(dx, dy) { const k = Math.min(1.2, this.fov / 64); this.a -= dx * k; this.tip = clamp(this.tip - dy * k, -TIP, TIP); }
  zoomTo(fov) { this.zoomTo_ = lens.of(fov); }

  // w: what is wanted, each -1 to 1: ahead, side (right), up, turn (right), tip (up), zoom (longer), fast 0 to 1, and swift: over the map
  step(dt, w) {
    const ease = 1 - Math.exp(-dt / (this.calm ? EASE * 1.6 : EASE)), near = Math.min(1.2, this.fov / 64), turn = TURN * near * (this.calm ? .6 : 1), n = Math.max(1, Math.hypot(w.ahead, w.side, w.up)), { space } = this, e = space.extent; const go = (space.indoors ? (SLOW + (FAST - SLOW) * clamp(w.fast, 0, 1)) * .3 : this.speed(w, this.high())) / n;
    this.zoomTo_ = clamp(this.zoomTo_ + w.zoom * dt * .35, 0, 1); this.zoom += (this.zoomTo_ - this.zoom) * (1 - Math.exp(-dt / .15)); if (Math.abs(this.zoom - this.zoomTo_) > 1e-5 || w.zoom) this.fov = lens.at(this.zoom);
    this.spin[0] += (w.turn * turn - this.spin[0]) * ease; this.spin[1] += (w.tip * turn - this.spin[1]) * ease; this.a -= this.spin[0] * dt; this.tip = clamp(this.tip + this.spin[1] * dt, -TIP, TIP);
    const c = Math.cos(this.a), s = Math.sin(this.a), to = [(w.ahead * c + w.side * s) * go, (w.ahead * s - w.side * c) * go, this.stuck && !w.up ? go * this.climbs(w) : w.up * go]; this.air(to, dt); const v = this.v, was = Math.hypot(...v), gather = 1 - Math.exp(-dt / this.soft(w, Math.hypot(...to) > was)); for (let i = 0; i < 3; i++) v[i] += (to[i] - v[i]) * gather;
    // the nearer to the end, the slower towards it: in a room the end is a few metres from the player, outdoors it is that of the map
    if (isFinite(this.reach)) { const h = this.home, o = [this.x - h[0], this.y - h[1], this.z - h[2]], r = Math.hypot(...o), out = r > 1e-6 ? (v[0] * o[0] + v[1] * o[1] + v[2] * o[2]) / r : 0; if (out > 0) { const less = out * (1 - clamp((this.reach - r) / Math.min(SOFT, this.reach / 2), 0, 1)) / r; for (let i = 0; i < 3; i++) v[i] -= o[i] * less; } }
    else { const end = (k, at, a, b) => { v[k] = clamp(v[k], Math.min(0, (a - at) / GATHER), Math.max(0, (b - at) / GATHER)); }; if (e) { end(0, this.x, e[0], e[2]); end(1, this.y, e[1], e[3]); } end(2, this.z, -1e9, space.top ?? TOP); }
    let left = Math.hypot(...v) * dt; this.stuck = false; if (left < 1e-6) return; const { x, y } = this, far = Math.hypot(v[0], v[1]) * dt;      // stuck: against a wall. With Shift it then goes up along it and over the roof
    while (left > 1e-6) { const wide = left > .4 && this.open(), one = wide ? STRIDE : .2; for (let i = wide ? 1 : 5; i > 0 && left > 1e-6; i--) { const all = Math.hypot(...v), k = Math.min(one, left) / all; if (!(all > 1e-6)) { left = 0; break; } this.go(v[0] * k, v[1] * k, v[2] * k); left -= one; } } this.stuck = !space.indoors && far > 1e-4 && Math.hypot(this.x - x, this.y - y) < far * .35;
  }
  high() { const { x, y, z, space: s } = this; return Math.max(0, z - Math.max(s.surface(x, y, -1e3), s.water(x, y) ?? -1e9)); }
  // What a drone does in its own way, see drone.js: how fast it wants to go, how many seconds it takes to follow a wish, and how fast it goes up along a wall that is in the way, as a share of that
  speed(w, high) { return w.swift ? this.pace(high) : (SLOW + (FAST - SLOW) * clamp(w.fast, 0, 1)) * (1 + high * LIFT / SLOW); }
  soft(w, faster) { return w.swift && faster ? GATHER : this.calm ? EASE * 1.6 : EASE; }
  climbs(w) { return w.swift ? LIFTED : 0; }
  air() {}      // and what the wind does to it
  // With Shift: the higher, the faster, so that the streets below never seem to stand still
  pace(high = this.high()) { return Math.min(MOST, SWIFT + high * RISE) * (this.calm ? .6 : 1); }
  // nothing around stands as high as this
  open() { const { x, y, z, space: s } = this, low = z - OPEN; if (Math.max(s.surface(x, y, 1e4), s.roof(x, y, 1e4)) > low) return false; for (const w of s.walls(x, y)) if (w.top > low) return false; return true; }
  go(dx, dy, dz) {
    const { x, y, z } = this, e = this.space.extent; let q = this.space.there?.(x + dx, y + dy) === false ? null : this.clear(x + dx, y + dy, z), u = null;      // a part of the city that is still on its way is waited for
    if (q && e) q = [clamp(q[0], e[0], e[2]), clamp(q[1], e[1], e[3])]; if (q) u = this.fits(q[0], q[1], z, z + dz);
    if (!u && this.free) { q = [x, y]; u = this.fits(x, y, z, z + dz); if (dx || dy) this.v[0] = this.v[1] = 0; } if (!u) { if (this.free) return; q = [x + dx, y + dy]; u = [z + dz, this.floor]; } else this.free = true;
    const r = this.far(q[0], q[1], u[0]); if (r > this.reach && r > this.far()) { this.v.fill(0); return; }
    [this.x, this.y] = q; this.z = u[0]; this.floor = u[1]; if (Math.abs(this.z - z - dz) > 1e-6 && (this.z - z) * dz <= 0) this.v[2] = 0;
  }
  // pushed out of the walls beside it, or null where there is no room
  clear(x, y, z) {
    for (let k = 0; k < 4; k++) {
      let ok = true; for (const s of this.space.walls(x, y)) {
        if (s.top < z - FEET + .05 || s.bot > z + FEET - .05 || s.kind === 3) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = x - s.ax - dx * t, ey = y - s.ay - dy * t, d = Math.hypot(ex, ey);
        if (s.column && dx * ey < dy * ex) continue;
        if (d < this.room - 1e-4 && d > 1e-5) { x += ex / d * (this.room - d); y += ey / d * (this.room - d); ok = false; }
      }
      if (ok) return [x, y];
    }
    return this.free ? null : [x, y];
  }
  // every floor, roof and bridge above and below a place, from about z down to the ground
  levels(x, y, z) { const s = this.space, l = new Set([s.surface(x, y, -1e3)]); for (let h = z - 2; h <= z + 2.5; h += .5) l.add(s.surface(x, y, h)); for (const h of [z, z + 2]) { const r = s.roof(x, y, h); if (r > -1e6) l.add(r); } return [...l]; }
  // from height z to height `to` at a place: [height that fits, its floor], or null: under the ground there is no floor at all
  fits(x, y, z, to) {
    const s = this.space, last = this.floor + STEP; let floor = -1e9, top = s.ceiling ?? 1e9; for (const v of this.levels(x, y, z)) if (v <= z || v <= last) floor = Math.max(floor, v); else top = Math.min(top, v - SLAB);
    const under = s.deck(x, y); if (under !== null && under !== undefined && under > z) top = Math.min(top, under); const low = Math.max(floor, s.water(x, y) ?? -1e9) + FEET, high = top - FEET; return floor < -1e8 || low > high + .01 ? null : [clamp(to, low, Math.max(low, high)), floor];
  }
}

// One line of text that says where a picture was taken from, as a shot for cities/<city>/shots.json with a single point. wide: width by height
export function framing(f, { name, day, hour, weather, wide }) {
  const at = [f.x, f.y, f.z], c = Math.cos(f.tip) * 10, to = [f.x + Math.cos(f.a) * c, f.y + Math.sin(f.a) * c, f.z + Math.sin(f.tip) * 10];
  return JSON.stringify({ name, day, hour: round(hour, 2), weather, wide: round(wide, 3), path: [{ at: at.map((v) => round(v, 2)), to: to.map((v) => round(v, 2)), fov: round(f.fov, 1) }] });
}
