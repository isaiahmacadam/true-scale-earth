// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The helicopter and whatever floats: it sets down on any deck that is flat and large enough for it, sails along, and cabins and masts
// stop it. Knows nothing about any one boat: what world/decks.js knows about is enough, so a new one gets all of this by itself.
import { around, close, inside, lift, sources } from '../world/decks.js'; import { floor as ground } from './contact.js';
const { abs, atan2, cos, floor, hypot, max, min, sin } = Math, LOW = 14, HIGH = 80, FAST = 30, JUMP = 60, ROOM = 4, NOSE = 2.9, TAIL = -6.7;      // m above a deck from where on it keeps up with the boat; m above the sea, higher than any ship; m/s, faster than any boat: then it was put somewhere else; m at once, the same; m, under a lower roof nothing of it fits; m, its two ends

// Once a frame, for the helicopter: is any boat within its reach at all? Where there is none, or high above them all, nothing below asks again
export function fleet(r, f) { f.fleet = !!r.city.decks && r.z - r.sky.sea < HIGH && around(r.x, r.y).length > 0; }
const none = (r) => !r.city.decks || r.fl?.fleet === false;
// a ship at anchor stands on the coarse map of heights too, up to its highest crane. Is this a place where its real shape is known?
export const known = (r, x, y) => !none(r) && !!r.sky.ships?.over(x, y) && around(x, y).some((e) => close(e, x, y, 0));

// the deck under a point, for something at height z, or -1e9. flat: only where somebody has room to stand on it
export function below(r, x, y, z, flat) {
  const d = r.city.decks; if (none(r) || !d.deck) return -1e9; const top = d.deck(x, y, z + .6); if (!(top > -1e9)) return -1e9;
  return flat && ![[.45, 0], [-.45, 0], [0, .45], [0, -.45]].every(([u, v]) => abs(d.deck(x + u, y + v, z + 1.5) - top) < .2) ? -1e9 : top;
}

// how high the boats around a place reach, masts and all, or -Infinity where there are none
const high = (s) => { if (s.high === undefined) { s.high = 0; for (const c of s.columns) if (c) s.high = max(s.high, c[c.length - 1]); } return s.high; };
export function tall(r, x, y, more = 8) { let best = -Infinity; if (!none(r)) for (const e of around(x, y)) if (close(e, x, y, more)) best = max(best, (e.b.z || 0) + high(e.shape) * (e.b.sy ?? 1) + 1); return best; }
// is a point inside of something that is drawn, a hull, a cabin or a mast? Then { e: whose it is, top: how high that reaches there }, or null.
// room: a space between two decks that is lower than this counts as filled, for something that is too large for it
export function within(r, x, y, z, room = 0) {
  if (none(r)) return null;
  for (const e of around(x, y)) { if (!close(e, x, y, 0)) continue; const { b, shape: { columns, cell, x0, z0, w } } = e, [u, v] = inside(b, x, y), i = floor((u - x0) / cell), c = i >= 0 && i < w && columns[floor((v - z0) / cell) * w + i]; if (!c) continue; const up = lift(b, u, v), k = b.sy ?? 1, h = (z - up) / k; for (let j = 0; j < c.length; j += 2) if ((j && c[j] - c[j - 1] < room ? h > c[j - 1] : h > c[j]) && h < c[j + 1]) return { e, top: c[j + 1] * k + up }; } return null;
}

// is that deck really drawn at this place, or only in its column?
export function drawn(e, x, y, z) { const [u, v] = inside(e.b, x, y), up = lift(e.b, u, v), k = e.b.sy ?? 1; return z - e.shape.exact(u, v, (z + .05 - up) / k) * k - up < .1; }

// Whose deck carries it? Only a boat whose deck is right at its floats, below its middle or one of their four ends, with nothing else on top of that
// deck: a boat that passes below a bridge carries nothing that stands on the bridge. was: the boat that carried it last, which goes first. Or null
const FEET = [[0, 0], [1.9, 1.15], [1.9, -1.15], [-1.7, 1.15], [-1.7, -1.15]], TOUCH = .8;      // m, how far a float is off a deck that heaves and tilts
const bare = (r, x, y, z, top) => known(r, x, y) || ground(r, x, y, z) < top + .05;      // is that deck the highest thing below z?
export function carries(r, was) {
  const d = r.city.decks; if (none(r) || !d.deck || (r.fl.wet ?? null) !== null) return null; const c = cos(r.a), s = sin(r.a); let e = null;      // afloat, the water carries it
  for (const [p, o] of FEET) { const x = r.x + c * p + s * o, y = r.y + s * p - c * o, top = d.deck(x, y, r.z + 1), on = abs(top - r.z) < TOUCH ? d.on() : null; if (!on || !bare(r, x, y, r.z + .5, top)) continue; if (!was || on === was) return on; e ||= on; } return e;
}
// Low over a deck, coming to rest means to rest above the boat: f.boat says whose deck it is and how fast that moves, so the pilot's aid keeps up with it.
// In the air a deck far below is enough, as long as nothing lies between. Standing, only the boat that carries it counts
export function carrier(r, f, dt) {
  if (f.fleet === false) { f.boat = null; return; } const d = r.city.decks, was = f.boat, top = d?.deck ? d.deck(r.x, r.y, r.z + 1) : -Infinity, low = f.up && top > r.z - LOW ? d.on() : null, e = f.up ? low && bare(r, r.x, r.y, r.z + .5, top) ? low : null : carries(r, was?.e); if (!e) { f.boat = null; return; } const { b } = e; if (was?.e !== e) { f.boat = { e, x: b.x, y: b.y, a: b.a, u: 0, v: 0, w: 0, vx: 0, vy: 0, n: 0 }; return; }
  if (dt > 0) { const u = (b.x - was.x) / dt, v = (b.y - was.y) / dt, w = atan2(sin(b.a - was.a), cos(b.a - was.a)) / dt, k = was.n++ < 2 ? 1 : min(1, dt * 6); if (hypot(u, v) < FAST) { was.u += (u - was.u) * k; was.v += (v - was.v) * k; was.w += (w - was.w) * k; } was.x = b.x; was.y = b.y; was.a = b.a; }
  const [u, v] = speed(was, r.x, r.y), near = f.up ? min(1, max(0, (LOW - (r.z - top)) / 6)) * min(1, max(0, 2 - hypot(f.vx - u, f.vy - v) / 8)) : 1, ox = was.vx, oy = was.vy; was.vx = u * near; was.vy = v * near; if (!f.up) { f.vx += was.vx - ox; f.vy += was.vy - oy; }      // standing on it, what it does itself stays as it was
  if (f.up && was.n > 3) { f.vx += (u - was.gu) * near; f.vy += (v - was.gv) * near; } was.gu = u; was.gv = v;      // through a turn too, or it would be left behind on the outside
}
// how fast a boat moves at one point of it: turning, its ends move sideways
const speed = (o, x, y) => [o.u - o.w * (y - o.y), o.v + o.w * (x - o.x)], along = (r, b, x, y) => { const o = r.fl.boat; return o?.e.b === b ? speed(o, x, y) : [0, 0]; };

// a point inside of a hull, a cabin or a mast, or below a roof on it: which way is out, as solid() in contact.js says it
export function alongside(r, x, y, z, u) {
  const q = within(r, x, y, z, ROOM); if (!q) return null; const v = along(r, q.e.b, x, y), deep = q.top - z; if (deep < .8 && u[2] < 2) return { n: [0, 0, 1], deep, floor: true, v };
  for (let l = .3; l < 7; l += .3) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, c = cos(a), n = sin(a); if (!within(r, x + c * l, y + n * l, z, ROOM)) return { n: [c, n, 0], deep: l, v }; } return { n: [0, 0, 1], deep: .5, v };
}
const nearest = (w, x, y) => { const ux = w.bx - w.ax, uy = w.by - w.ay, t = min(1, max(0, ((x - w.ax) * ux + (y - w.ay) * uy) / (ux * ux + uy * uy || 1))); return [w.ax + ux * t, w.ay + uy * t]; };
// The points that can touch, and one more each where a mast or a cabin stands in the ring of the rotor or in the body: a mast is thinner than the gaps between them
export function hulls(r, points, { r: R, up }) {
  const d = r.city.decks; if (!d?.walls || tall(r, r.x, r.y) < r.z) return points; let ring = null, trunk = null; const c = cos(r.a), s = sin(r.a), dip = sin(r.pitch), roll = sin(r.lean);
  for (const w of d.walls(r.x, r.y)) {
    const [x, y] = nearest(w, r.x, r.y), p = c * (x - r.x) + s * (y - r.y), o = s * (x - r.x) - c * (y - r.y), l = hypot(p, o), h = r.z + p * dip - o * roll; if (l < R && l > .1 && h + up < w.top && h + up > w.bot && l < (ring?.l ?? R)) ring = { l, p, o, x, y, b: w.b };
    const mid = min(NOSE, max(TAIL, p)), side = hypot(p - mid, o), wide = p < -3 ? .3 : .9; if (h + 1.3 < w.top && h + 2 > w.bot && side < wide && side < (trunk?.side ?? 9)) trunk = { side, wide, p, o, on: mid, x, y, b: w.b };
  }
  if (!ring && !trunk) return points; const l = [...points]; if (ring) { const { p, o, x, y, b } = ring, k = ring.l; l.push([p, o, up, true, { n: [(r.x - x) / k, (r.y - y) / k, 0], deep: R - k, v: along(r, b, x, y) }]); }
  if (trunk) { const { p, o, on, wide, side, x, y, b } = trunk, k = side || 1, u = side ? (on - p) / k : 0, v = side ? -o / k : 1; l.push([p, o, 1.5, false, { n: [c * u + s * v, s * u - c * v, 0], deep: wide - side, v: along(r, b, x, y) }]); } return l;
}

// Left on a boat it sails along: carry() brings its place up to date, see rest() in helicopter.js. Has the boat gone, or does it suddenly
// lie somewhere else, then carry() is null and `gone` says so, and it goes back to its own place, see tidy() in garage.js.
export function tie(at, { b, id }) {
  const [u, v] = inside({ ...b, x: b.x, y: b.y, a: b.a, sx: 1, sz: 1 }, at.x, at.y), h = at.z - (b.z || 0) - (b.p || 0) * u + (b.q || 0) * v, turn = at.a - b.a; let { x, y } = b, look = 0;
  at.carry = (dt = 0) => {
    if (at.gone) return null; if ((look -= dt) <= 0) { look = .5; let now = null; for (const s of sources) s.near(b.x, b.y, 1, (q, _, k) => { if (k === id) now = q; }); if (now) b = now; else at.gone = true; }
    if (hypot(b.x - x, b.y - y) > JUMP) at.gone = true; if (at.gone) return null; ({ x, y } = b);
    const c = cos(b.a), s = sin(b.a), p = b.p || 0, q = b.q || 0; at.x = x + c * u + s * v; at.y = y + s * u - c * v; at.z = (b.z || 0) + h + p * u - q * v; at.a = atan2(sin(b.a + turn), cos(b.a + turn)); at.pitch = p * cos(turn) + q * sin(turn); at.lean = q * cos(turn) - p * sin(turn); return at;
  }; return at;
}
