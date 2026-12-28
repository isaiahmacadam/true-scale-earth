// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a small drone meets besides walls and roofs: cars that stand or drive, buses, trains, boats, people, trunks, lamps, benches, balconies and the
// thin parts of landmarks. Each is a box or a post with a foot and a top. Things that stand stop it, it slides along them and gets over them.
// Whatever drives or walks towards it makes it rise in time, as a drone that looks around does. Leaves only slow it down, and the wires
// of the buses let it through: nobody could steer between them. All positions in metres, x east, y north, z up.
import { CAR_LENGTH, CAR_SIZE, CAR_TOP, carKind, isParked } from '../world/cars.js';
import { radius, leader } from './trunks.js';
import { SHAPES, VARIANTS } from '../world/trees.js';
import { running } from '../world/railcar.js';
import { LOW, topAt } from './rider.js';

const AROUND = 34, MOVED = 9, SOON = .5;                   // m: how far around it things that stand are kept, and after how many metres and seconds they are looked up again
const HIGH = 75;                                           // m above the ground there is nothing left of all this
const CAR = .8, POST = .5, BODY = .8;                      // m that it stays away from cars and other boxes, from trunks and posts, and from people
const AHEAD = 1.4, OVER = .3;                              // s that it looks ahead for what drives towards it, and m that it then passes above
// What else stands in the street, or higher than a rider needs to know: kind of object -> half its depth, half its width, its height, and how far its middle lies ahead and to the left of its place
const MORE = { 0: [.27, 1.22, .79], 3: [.95, 2.05, 2.57, .15], 4: [.05, .4, .91], 5: [.6, 2.8, 1.9, 0, -.55], 7: [.08, .08, .97], 8: [.13, .13, 8.6], 9: [.16, .16, 10.5], 10: [.14, .14, 6.3], 11: [.13, .13, 8.6], 13: [.2, .2, .96], 14: [.5, .5, 1.66], 15: [.05, .36, 2.78], 29: [.35, .9, .85], 31: [1.6, .37, .7], 32: [2.4, .35, .66], 33: [3.3, .33, .62], 34: [.5, .4, .62], 35: [.85, .8, 1.09], 36: [1.3, 1.2, 1.85], 37: [.8, .7, 1.26], 38: [.2, .2, 8.5], 39: [.3, .3, 7.3], 40: [.15, .15, 7.9], 41: [.28, 1.1, 1.04], 42: [.08, .1, 3.1], 43: [.35, .9, .85], 45: [.1, .1, 4.8], 46: [.12, .12, 1.01] };
// How high a car stays towards its rear and its front, as part of its height, per kind (see CAR_KINDS): topAt() slopes down at both ends, but a van is tall to its back
const REAR = [.87, .97, 1, 1, 1, .77, .85, 1, .87], NOSE = [0, 0, 0, .8, 1, 0, 0, 1, 0], ROOF = { 4: .25, 8: .18 };      // ROOF: m that stand on top of a bus, and the sign of a taxi
const TRAIN = [8.25, 1.35, 3.6];                           // half the length and half the width of a train car, and its height above the rails
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), cos = Math.cos, sin = Math.sin;

export const box = (x, y, z, a, l, w, h, room = CAR) => ({ x, y, z, a, c: cos(a), s: sin(a), l, w, h, room, vx: 0, vy: 0 }), post = (x, y, z, r, h, room = POST) => ({ x, y, z, a: 0, c: 1, s: 0, l: r, w: r, h, room, round: true, vx: 0, vy: 0 });
const own = (b, x, y) => { const u = x - b.x, v = y - b.y; return [b.c * u + b.s * v, b.c * v - b.s * u]; };
// how deep a point is inside of a thing, with its room around it: [m, and the way out]. 0 where it is outside
function depth(b, x, y, room) {
  const [u, v] = own(b, x, y); if (b.round) { const d = Math.hypot(u, v), k = b.l + room - d; return k > 0 ? [k, d > 1e-4 ? u / d : 1, d > 1e-4 ? v / d : 0] : null; }
  const du = Math.abs(u) - b.l, dv = Math.abs(v) - b.w; if (du >= room || dv >= room) return null; let k, p, q;
  if (du > 0 && dv > 0) { const d = Math.hypot(du, dv); if (d >= room) return null; k = room - d; p = Math.sign(u) * du / d; q = Math.sign(v) * dv / d; } else if (du > dv) { k = room - du; p = Math.sign(u) || 1; q = 0; } else { k = room - dv; p = 0; q = Math.sign(v) || 1; }
  return [k, b.c * p - b.s * q, b.s * p + b.c * q];
}
const top = (b, x, y) => { if (!b.car) return b.z + b.h; const u = clamp(own(b, x, y)[0], -b.l, b.l); return Math.max(topAt(b, u), b.z + b.h * (u < 0 ? REAR : NOSE)[b.kind]) + b.rise * u; }, tip = (b) => b.z + b.h + (b.lift || 0);
// a car, bus or truck of that kind. Its place is the middle of it, on the street. tilt: radians that it leans with a sloping street, front up
export const vehicle = (kind, x, y, z, a, tilt = 0) => Object.assign(box(x, y, z, a, CAR_LENGTH[kind] / 2, CAR_SIZE[kind][2] / 2, CAR_TOP[kind] + (ROOF[kind] || 0)), { car: true, kind, rise: Math.tan(tilt), lift: Math.abs(Math.tan(tilt)) * CAR_LENGTH[kind] / 2 });

export class Meets {
  // game: where all of it is kept. Any part may be missing, as long as it hasn't loaded
  constructor(game, skins = null) { this.g = game; this.skins = skins; this.still = []; this.go = []; this.leaves = []; this.at = null; this.wait = 0; }

  // once a picture, before it flies. f: the drone. Boats get their shape and move on with tide(): the player, who else asks for it, stands still meanwhile
  look(f, dt) {
    this.g.city.decks?.tide?.(); const { x, y, z } = f, high = f.high() > HIGH; this.go = high ? [] : this.moving(x, y, z); if (Math.hypot(f.v[0], f.v[1]) < 16) this.skins?.update(x, y, z, dt); else this.skins?.shelves?.update(x, y, z);      // a landmark takes a moment to be built a second time: not while it races past
    if (high) { this.still = this.leaves = []; this.at = null; return; } if (this.at && this.version === this.g.city.version && (this.wait -= dt) > 0 && Math.hypot(x - this.at[0], y - this.at[1]) < MOVED) return; this.version = this.g.city.version; this.wait = SOON; this.at = [x, y]; this.stand(x, y);
  }
  stand(x, y) {
    const { city } = this.g, still = this.still = [], leaves = this.leaves = [], near = (l, i, r = AROUND) => Math.abs(l[i] - x) < r && Math.abs(l[i + 1] - y) < r; for (const t of city.near(x, y, AROUND)) {
      for (let i = 0, o = t.objs || []; i < o.length; i += 5) { if (!near(o, i)) continue; const k = MORE[o[i + 4]] || LOW[o[i + 4]]; if (!k) continue; const [l, half, h, u = 0, v = 0] = k, w = half * Math.abs(t.scales?.[i / 5] ?? 1), a = o[i + 3], c = cos(a), s = sin(a); still.push(l === w ? post(o[i], o[i + 1], o[i + 2], l, h) : box(o[i] + c * u - s * v, o[i + 1] + s * u + c * v, o[i + 2], a, l, w, h, l * w > .5 ? CAR : POST)); }
      for (let i = 0, o = t.cars || []; i < o.length; i += 5) if (near(o, i) && isParked(o[i + 4], city.parked ?? 1)) { const k = carKind(o[i + 4]); still.push(vehicle(k, o[i], o[i + 1], o[i + 2], o[i + 3], t.tilt?.[i / 5])); }
      for (let i = 0, o = t.trees || []; i < o.length; i += 6) { if (!near(o, i) || (!city.trees?.every && o[i + 5] & 64)) continue; const [, , z, h, r, k] = o.slice(i, i + 6), S = SHAPES[VARIANTS[this.g.trees?.variant?.(o[i], o[i + 1], k, h / r) ?? 0][0]]; const w = radius(h, r, k); if (w) still.push(post(o[i], o[i + 1], z, w, leader(h, r, k), .4)); leaves.push([o[i], o[i + 1], z + h * (S.base + 1) / 2, r * .9, h * (1 - S.base) / 2 * .95]); }
    }
  }
  moving(x, y, z) {
    const { g } = this, out = [], near = (p, r) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r && Math.abs(p.z - z) < 14, run = (b, v) => { b.vx = b.c * v; b.vy = b.s * v; b.goes = true; out.push(b); };
    for (const v of g.drive?.t?.cars || []) if (near(v, 45)) run(Object.assign(vehicle(v.kind, v.x, v.y, v.z, v.a, v.tilt), { l: v.l / 2 }), v.v || 0);
    for (const l of running.values()) for (const q of l) if (near(q, 60)) run(box(q.x, q.y, q.z, q.a, ...TRAIN), q.v);
    for (const p of g.crowd?.people?.list || []) if (!p.gone && near(p, 12)) { const b = post(p.x + (p.ox || 0), p.y + (p.oy || 0), p.z, .25, 1.72 * (p.height || 1), BODY); b.c = cos(p.a || 0); b.s = sin(p.a || 0); run(b, p.v || 0); b.c = 1; b.s = 0; }
    for (const p of g.rider?.planes?.list || []) if (p.on && Math.abs(p.x - x) < 30 && Math.abs(p.y - y) < 30) out.push(box(p.x, p.y, g.skyline?.sea ?? 0, p.a, 5, .9, 3.3)); return out;
  }
  *all(x, y, z, feet) { for (const l of [this.still, this.go]) for (const b of l) if (b.z < z + feet && tip(b) > z - feet + .05 && Math.abs(b.x - x) < 12 && Math.abs(b.y - y) < 12 && top(b, x, y) > z - feet + .05) yield b; }

  // A place it wants to go to, moved out of what stands there, by no more than `most`: whatever it was inside of already lets go of it softly. feet: m above and below it.
  // null where it would only get in deeper. Round a post it goes to one side, also when it meets it head-on
  push(x, y, z, feet, most, from) {
    const X = x, Y = y; let hit = false; for (let n = 0; n < 4; n++) { let ok = true; for (const b of this.all(x, y, z, feet)) { const d = depth(b, x, y, b.room); if (!d || d[0] < 1e-4) continue; x += d[1] * d[0]; y += d[2] * d[0]; ok = false; hit = true; if (b.round && n < 2) { const u = X - from[0], v = Y - from[1], k = (d[1] * v - d[2] * u >= 0 ? 1 : -1) * Math.min(d[0], Math.hypot(u, v)) * .7; x -= d[2] * k; y += d[1] * k; } } if (ok) break; }
    if (!hit) return [x, y]; const far = Math.hypot(x - X, y - Y); if (far > most) { x = X + (x - X) / far * most; y = Y + (y - Y) / far * most; } return this.deep(x, y, z, feet) > this.deep(from[0], from[1], z, feet) + 1e-3 ? null : [x, y];
  }
  deep(x, y, z, feet) { let most = 0; for (const b of this.all(x, y, z, feet)) most = Math.max(most, depth(b, x, y, b.room)?.[0] || 0); return most; }
  // what it could stand on there, no higher than z
  floor(x, y, z) {
    let best = Math.max(this.skins?.top(x, y, z) ?? -Infinity, this.g.city.decks?.deck(x, y, z) ?? -Infinity); for (const l of [this.still, this.go]) for (const b of l) { if (Math.abs(b.x - x) > 12 || Math.abs(b.y - y) > 12) continue; const t = top(b, x, y); if (t <= z && t > best && depth(b, x, y, .3)) best = t; } return best;
  }
  // the thin parts of landmarks, floors above it included
  shell(o, r) { return !!this.skins?.push(o, r); }
  // is there anything of all this around that stands higher than `low`?
  open(x, y, low) {
    for (const l of [this.still, this.go]) for (const b of l) if (tip(b) > low && Math.hypot(b.x - x, b.y - y) < b.l + 6) return false;
    for (const s of this.skins?.on.values() || []) if (s?.box && s.over(x, y, 4) && s.box[5] > low) return false; return !this.skins?.shelves?.near.length;
  }
  // how thick the leaves are around it, 0 to 1
  leaf(x, y, z) { let k = 0; for (const [a, b, c, r, h] of this.leaves) { const d = ((x - a) ** 2 + (y - b) ** 2) / (r * r) + ((z - c) / h) ** 2; if (d < 1) k = Math.max(k, Math.min(1, (1 - d) * 3)); } return k; }
  // What drives or walks towards it: how fast it has to rise now to be above it in time, m/s. v: its own way
  rise(f, feet) {
    let up = 0; const { x, y, z, v } = f; for (const b of this.go) {
      const go = Math.hypot(b.vx, b.vy); if (go < .3 || b.z > z + feet) continue; const t = tip(b) + feet + OVER - z; if (t <= 0) continue; const own_ = go > 2.5 ? 1 : 0, vx = b.vx - v[0] * own_, vy = b.vy - v[1] * own_, room = Math.min(b.room, .6);
      for (let s = 0; s <= AHEAD; s += .1) if (depth(b, x - vx * s, y - vy * s, room)) { up = Math.max(up, t / Math.max(s - .3, .25)); break; }
    } return Math.min(up, 7);
  }
  // something has driven into it all the same: [that thing, how deep, the way out]
  struck(x, y, z, feet) { let best = null; for (const b of this.go) { if (b.z > z + feet || top(b, x, y) < z - feet + .05) continue; const d = depth(b, x, y, .3); if (d && d[0] > (best?.[1][0] || .02)) best = [b, d]; } return best; }
}
