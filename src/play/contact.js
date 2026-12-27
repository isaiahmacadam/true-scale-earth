// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplane as a solid body, for every moment in which it touches something: water, ground, a roof, a wall, a tree. Each part
// that can touch has its own point, and what happens there pushes, drags and turns the whole plane from that point. So a wing tip
// that digs into the water swings the plane round, a nose that goes in throws up water and comes out again, and a wall knocks the
// plane away while the pilot still has the controls. As soon as it flies, floats or slides in good order again, the plain rules in
// flight.js take over. Nothing breaks and nobody is hurt.
//
// World axes: x east, y north, z up. The plane's own: F ahead, R to the right, U up, with F x U = R.
import { trunks } from './trunks.js';
import { uneven } from './springs.js';
const G = 9.81, FINE = 2;                              // steps of this body in one step of the flight
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]);
const HEART = [.2, 0, 1.75], TURN = [9500, 12500, 18000];    // the centre of mass, and how hard it is to roll, pitch and yaw, kg m²

// Every point: ahead, right and up in metres; `lift` what the water carries for each metre it goes under, as a share of the weight,
// down to `deep`; `drag` in N for (m/s)²; `most` the hardest pull there, in weights.
export const KEEL = .42;                               // m, how far the floats reach below the still water line
const FLOATS = [3.2, .3, -3.2].flatMap((p) => [1.42, -1.42].map((o) => ({ p, o, b: p > 3 ? -.3 : -KEEL, float: true, lift: .36, deep: 1.1 })));
const POINTS = [...FLOATS,
  { p: .4, o: 7.6, b: 3.1, tip: 1, lift: .22, deep: 1, drag: 12, most: .55 }, { p: .4, o: -7.6, b: 3.1, tip: -1, lift: .22, deep: 1, drag: 12, most: .55 },
  { p: .4, o: 3.8, b: 3, lift: .2, deep: 1, drag: 20, most: .8 }, { p: .4, o: -3.8, b: 3, lift: .2, deep: 1, drag: 20, most: .8 },
  { p: 4.4, o: 0, b: 1.7, nose: true, lift: .5, deep: 1.4, drag: 40, most: 1.1 }, { p: 1, o: 0, b: 1.1, lift: .7, deep: 1.4, drag: 40, most: 1.6 },
  { p: -5.9, o: 0, b: 2.5, lift: .2, deep: 1.2, drag: 25, most: .8 }, { p: -5.6, o: 0, b: 4.3, lift: .08, deep: 1, drag: 12, most: .5 }, { p: .6, o: 0, b: 3.4, lift: .4, deep: 1.2, drag: 60, most: 1.4 }];

// ---- how it turns ---------------------------------------------------------------------------------------------------
// rad/s with the rudder hard over. It needs water or ground moving past: nothing at a standstill, then a circle of `round` metres,
// and never more than `most`, also backwards.
export const rudder = (v, round, most) => most * Math.tanh(v / (round * most));
// In the air the lift of the banked wing turns it. Too slow to be carried, it hardly turns either, however far it banks.
export const swerve = (v, bank, vs) => -G * Math.tan(bank) / Math.max(v, 20) * Math.min(1, (v / vs) ** 2);

// ---- what holds it back ---------------------------------------------------------------------------------------------
// The faster it goes, the more of its weight hangs on the wing and the less presses on water, sand, grass or pavement. This is the
// share the wing carries while it still touches, and the nose decides over it: down it carries less than half as much.
export const carried = (S, v, tip) => Math.min(1, (v / S.off) ** 2) * (.84 + ((tip < 0 ? .45 : 1) - .84) * Math.min(1, Math.abs(tip)));

// ---- what is there --------------------------------------------------------------------------------------------------
// Is there really water to float on here, for something at height z? Docks stand above it.
export function afloat(r, x, y, z) { const w = r.sky.water(x, y); return w !== null && r.t.surface(x, y, z + 1) < w + .15 && !(r.city.decks?.deck(x, y, z + .6) > w) ? w : null; }
// the ground around the city; the map of it has no sea bed, only a flat 0 a hand's breadth below the water
const far = (sky, x, y) => (sky.water(x, y) === null ? sky.farGround(x, y) : -10);
// the floor under a point near height z: street, field, dock, bridge or roof
export function floor(r, x, y, z) {
  const { sky, t } = r; let g = sky.inCity(x, y) ? t.surface(x, y, z + 1) : sky.hard(x, y) ? sky.top(x, y) : far(sky, x, y); const d = sky.deck(x, y); if (d && z > d[0] - .2) g = Math.max(g, d[0] + 1.9);
  const roof = r.city.roof?.(x, y, z + 1.6);
  if (roof > g) return roof;
  if (sky.inCity(x, y) && sky.hard(x, y)) { const top = sky.top(x, y); if (top > g + 2 && z > top - 1.6) g = top; } return g;
}
// The map of heights can miss a whole wall between samples. Keep one list for the
// aircraft, far enough out for the wing tips, and check the last step of each point.
export function nearbyTop(r) { return r.city.airspace?.(r.x, r.y, r.z, 9)?.top ?? -Infinity; }
function crossing(walls, x, y, z, u) {
  if (!u[0] && !u[1]) return null;
  const x0 = x - Math.max(0, u[0]) / 120, y0 = y - Math.max(0, u[1]) / 120;
  const x1 = x - Math.min(0, u[0]) / 120, y1 = y - Math.min(0, u[1]) / 120;
  let hit = null, last = -1;
  for (const w of walls) {
    if (x0 > w.x1 || x1 < w.x0 || y0 > w.y1 || y1 < w.y0) continue;
    const { dx, dy } = w, det = u[0] * dy - u[1] * dx;
    if (Math.abs(det) < 1e-8) continue;
    const a = x - w.ax, b = y - w.ay, t = (a * dy - b * dx) / det;
    if (t < 0 || t > 1 / 120 || t <= last || z - u[2] * t > w.top || z - u[2] * t < w.bot) continue;
    const along = (b * u[0] - a * u[1]) / det;
    if (along < 0 || along > 1) continue;
    const k = Math.sign(det) / Math.hypot(dx, dy);
    hit = { n: [-dy * k, dx * k, 0], deep: t * det * k, wall: true }; last = t;
  }
  return hit;
}
// what a point is inside of: { n: the way out, deep, floor } or { tree } or null
export function solid(r, x, y, z, u) {
  for (const b of r.fl.cars || []) if (z < b.z + (b.h ?? 1.5) && z > b.z - .3) {      // a parked or a passing car: the roof carries it, the sides stop it
    const c = Math.cos(b.a), s = Math.sin(b.a), l = c * (x - b.x) + s * (y - b.y), w = c * (y - b.y) - s * (x - b.x); if (Math.abs(l) > b.l || Math.abs(w) > b.w) continue; const top = b.z + (b.h ?? 1.5); if (top - z < .8 && u[2] < 0) return { n: [0, 0, 1], deep: top - z, floor: true };
    const long = b.l - Math.abs(l) < b.w - Math.abs(w), k = Math.sign(long ? l : w) || 1; return { n: long ? [c * k, s * k, 0] : [-s * k, c * k, 0], deep: .3 }; }
  const { sky } = r, d = sky.deck(x, y); if (d && z > d[0] && z < d[0] + 1.9) return rim(r, x, y, u) || (d[0] + 1.9 - z < 1.3 ? { n: [0, 0, 1], deep: d[0] + 1.9 - z, floor: true } : { n: [0, 0, -1], deep: z - d[0] });
  const city = sky.inCity(x, y), g = city ? r.t.surface(x, y, z + 1) : far(sky, x, y); if (z < g) return g - z < 2.4 ? { n: slope(r, x, y, z), deep: g - z, floor: true } : { n: out(r, x, y, z, u), deep: 1 };
  const near = city && r.city.airspace?.(x, y, z);
  if (near && z <= near.top + 1) {
    const wall = crossing(near.sides, x, y, z, u); if (wall) return wall;
    if (u[2] <= 0 && near.roofs.length) {
      const roof = r.city.roof(x, y, z + 1.5, null, near.roofs, z);
      if (roof > z) return { n: [0, 0, 1], deep: roof - z, floor: true };
    }
  }
  const top = sky.top(x, y), wet = sky.water(x, y); if (z >= top || (wet !== null && top < wet + .5)) return null;
  if (!sky.hard(x, y)) return { tree: true }; return top - z < 1.5 && u[2] < 2 ? { n: [0, 0, 1], deep: top - z, floor: true } : { n: out(r, x, y, z, u), deep: .6 };
}
// the side of a bridge, for something that runs into it from beside it
function rim(r, x, y, u) {
  let nx = 0, ny = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); if (!r.sky.deck(x + c * 2.2, y + s * 2.2)) { nx += c; ny += s; } }
  const l = Math.hypot(nx, ny); if (l < .5) return null; nx /= l; ny /= l; return u[0] * nx + u[1] * ny < -Math.abs(u[2]) ? { n: [nx, ny, 0], deep: .6 } : null;
}
// Lamp posts and signal poles close by, thinner than anything on the map of heights: kind in the tile data -> height in metres
const TALL = { 8: 8.6, 9: 9, 10: 6, 11: 8.6, 22: 3.5, 23: 3.9, 24: 4.9, 25: 3.8, 26: 3.8, 38: 7.9, 40: 7.9 };
function posts(r) {
  const f = r.fl, l = f.posts ||= []; if (l.version === r.city.version && l.every === !!r.city.trees?.every && Math.hypot(r.x - l.x, r.y - l.y, r.z - l.z) < 5) return l;
  l.length = 0; l.x = r.x; l.y = r.y; l.z = r.z; l.version = r.city.version; l.every = !!r.city.trees?.every;
  const tiles = r.city.near(r.x, r.y, 18);
  for (const q of trunks({ city: r.city }, r.x, r.y, tiles, 18)) if (q[2] > r.z - 14 && q[3] < r.z + 14) l.push(q);
  for (const t of tiles) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const h = TALL[o[i + 4]]; if (h && Math.abs(o[i] - r.x) < 18 && Math.abs(o[i + 1] - r.y) < 18) l.push([o[i], o[i + 1], o[i + 2] + h]); } return l;
}
// where a post stands in the wing or the body of the plane, as a point from its heart, or null
function pole(B, x, y, z, [px, py, top, foot = -Infinity, w = 0], depth = false) {
  const dx = px - x, dy = py - y; if (dx * dx + dy * dy > (9.5 + w) ** 2 || z - 9 > top || z + 9 < foot) return null; const D = B.F[0] * B.R[1] - B.F[1] * B.R[0]; if (Math.abs(D) < .3) return null;
  const up = (b) => [dx - B.U[0] * b, dy - B.U[1] * b], along = ([a, b]) => [(a * B.R[1] - b * B.R[0]) / D, (B.F[0] * b - B.F[1] * a) / D];      // how far ahead and to the right it stands, level with the wing or the body
  let inside = 0;
  const [p, o] = along(up(1.35)); if (Math.abs(o) < 7.7 + w && p > -.9 - w && p < 1.1 + w) { const q = at(B, p, o, 1.35); if (z + q[2] < top && z + q[2] >= foot) { if (!depth) return q; inside = w + Math.min(7.7 - Math.abs(o), p + .9, 1.1 - p); } }
  const [a, c] = along(up(.2)); if (Math.abs(c) < .75 + w && a > -6 - w && a < 4.3 + w) { const q = at(B, a, c, .2); if (z + q[2] < top && z + q[2] >= foot) { if (!depth) return q; inside = Math.max(inside, w + Math.min(.75 - Math.abs(c), a + 6, 4.3 - a)); } }
  return inside || null;
}
function slope(r, x, y, z) { const h = (a, b) => r.t.surface(x + a, y + b, z + 1), a = clamp((h(-1.5, 0) - h(1.5, 0)) / 3, -.8, .8), b = clamp((h(0, -1.5) - h(0, 1.5)) / 3, -.8, .8), l = Math.hypot(a, b, 1); return [a / l, b / l, 1 / l]; }
// the way out of a wall, from the heights around at the height that touched
function out(r, x, y, z, u) {
  let nx = 0, ny = 0; for (const d of r.sky.inCity(x, y) ? [3, 6, 11] : [15, 30, 50]) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!r.sky.hard(px, py) || r.sky.top(px, py) < z) { nx += Math.cos(a) / d; ny += Math.sin(a) / d; } }
  let l = Math.hypot(nx, ny); if (l < .05) { if (!r.sky.inCity(x, y)) return [0, 0, 1]; nx = -u[0]; ny = -u[1]; l = Math.hypot(nx, ny); if (l < .5) return [0, 0, 1]; } return [nx / l, ny / l, 0];
}

export const SPIN = 5;                                        // rad/s, the fastest it ever tumbles
// ---- the body -------------------------------------------------------------------------------------------------------
export function frame(a, pitch, lean) {
  const c = Math.cos(a), s = Math.sin(a), cp = Math.cos(pitch), sp = Math.sin(pitch), cl = Math.cos(lean), sl = Math.sin(lean), up = [-sp * c, -sp * s, cp], side = [s, -c, 0];
  return { F: [cp * c, cp * s, sp], U: up.map((v, i) => v * cl + side[i] * sl), R: side.map((v, i) => v * cl - up[i] * sl) };
}
const at = (B, p, o, b) => [0, 1, 2].map((i) => B.F[i] * p + B.R[i] * o + B.U[i] * b);

// Hands the plane over to the body, with the way it moves right now
export function loosen(r, f) {
  const B = frame(r.a, r.pitch, r.lean), h = at(B, ...HEART), flat = f.up ? Math.sqrt(Math.max(0, r.v * r.v - f.vz * f.vz)) : r.v, turn = f.up ? swerve(r.v, clamp(f.bank, -1.2, 1.2), f.vs) : f.tilt || 0;
  B.C = [r.x + h[0], r.y + h[1], r.z + h[2]]; B.V = [Math.cos(r.a) * flat, Math.sin(r.a) * flat, f.vz || 0]; B.w = [0, 1, 2].map((i) => B.F[i] * (f.bankV || 0) + (i === 2 ? turn : 0)); B.free = 0; B.wet = 0; B.dry = 9; B.age = 0; B.lost = 0; B.slam = 0; B.under = []; B.still = 0; f.body = B; f.warn = 0; f.hold = null; f.hits++; return B;
}

const spin = (B, t) => { const a = dot(t, B.F) / TURN[0], b = dot(t, B.R) / TURN[1], c = dot(t, B.U) / TURN[2]; return [0, 1, 2].map((i) => B.F[i] * a + B.R[i] * b + B.U[i] * c); };
const push = (B, m, q, J) => { const s = spin(B, cross(q, J)); for (let i = 0; i < 3; i++) { B.V[i] += J[i] / m; B.w[i] += s[i]; } };
const heavy = (B, m, q, n) => 1 / (1 / m + dot(cross(spin(B, cross(q, n)), q), n));      // how heavy the plane feels to a push at q along n
const speed = (B, q) => { const s = cross(B.w, q); return [B.V[0] + s[0], B.V[1] + s[1], B.V[2] + s[2]]; };
// a pull against the way something moves, never so hard that it would turn it round
function resist(B, m, q, way, v, J) { if (Math.abs(v) < 1e-6) return 0; const k = Math.min(Math.abs(J), .5 * heavy(B, m, q, way) * Math.abs(v)) * -Math.sign(v); push(B, m, q, way.map((c) => c * k)); return Math.abs(k); }

// One step. hits: a list that is told where water or something solid was struck, for the spray and the sounds.
export function body(r, f, dt, inp, stall) {
  if (r.city.near(r.x, r.y, 1).length && r.z - r.t.surface(r.x, r.y, r.z) < 7) { if (Math.hypot(r.x - (r.gx ?? 1e9), r.y - (r.gy ?? 1e9)) > 2) r.gather(); f.cars = r.boxes.filter((b) => b.l > 1.5); } else f.cars = null;
  const h = dt / FINE; for (let i = 0; i < FINE; i++) move(r, f, f.body, h, inp, stall); return settle(r, f, dt); }

function move(r, f, B, dt, inp, vs) {
  const S = r.spec, m = S.mass, W = m * G, { sky } = r; B.age += dt; B.free += dt; B.dry += dt; B.wet = Math.max(0, B.wet - dt); const on = B.touch; B.touch = 0; let drowned = 0, room = .13;
  // ---- air: lift, drag, the tail that points it into the wind, and the pilot, whose hold grows with the air over the wing
  const vf = dot(B.V, B.F), vu = dot(B.V, B.U), vr = dot(B.V, B.R), v = len(B.V), q = Math.min(9, (Math.max(vf, 0) / vs) ** 2), alpha = vf > 3 ? Math.atan2(-vu, vf) : 0, stick = clamp(inp.pitch || 0, -1, 1), go = clamp(inp.go, -1, 1);
  const clear = smooth(.4, 1, B.free);      // well clear of everything the whole wing pulls again
  const cl = Math.abs(alpha) < .48 ? clamp((alpha + .09 + .13 * Math.max(0, stick)) * (2.5 + .9 * clear), -.8, 1 + .5 * clear) : .45 * Math.sign(alpha), lift = clamp(q * cl, -1.5, 2.8) * G, nose = sky.water(B.C[0] + B.F[0] * 4, B.C[1] + B.F[1] * 4), blade = nose !== null && B.C[2] + B.F[2] * 4 < nose + .3 ? 0 : 1;
  const T = blade * (go < 0 ? 0 : inp.fast || go > 0 || B.free > .1 ? B.pull(vf) : 0) * (B.swing > 0 ? .15 : 1);      // a hard knock makes the engine cough
  f.power += (clamp(T / S.thrust, blade * .1, 1.2) - f.power) * Math.min(1, dt * 4);
  for (let i = 0; i < 3; i++) B.V[i] += (B.U[i] * lift + B.F[i] * T / m - B.V[i] * v * (.0011 + .0022 * Math.min(1, Math.abs(alpha))) - B.R[i] * vr * Math.min(.05 * Math.abs(vf) * .3 + .1, 3) - (i === 2 ? G : 0)) * dt;
  const hold = smooth(5, 27, vf) * (on ? .7 : 1) + (T > 0 ? .06 : 0), bank = Math.atan2(-B.R[2], B.U[2]), pitch = Math.asin(clamp(B.F[2], -1, 1)), right = clamp(inp.turn * (inp.hard ? S.hard : inp.sharp ? S.steep : S.bank) * Math.PI / 180 * (on ? .5 : 1), -1, 1), air = smooth(4, 40, v), vane = smooth(1, 20, v) / Math.max(v, 1);      // the tail turns the nose to where the plane is going, so it drops its nose when it falls,
  // and pulls out as soon as the air over the wing allows
  const roll = clamp((right - bank) * 7, -8, 8) * hold, up = clamp((stick * .3 + .05 - pitch) * 6, -5, on ? 5 : 5 * (1 - smooth(.2, .44, alpha))) * hold + (vu * vane + .04 * air) * (vf > 8 && Math.abs(alpha) < .48 ? 7 * air : 5), yaw = -vr * vane * 5 - (B.free > .1 ? G * Math.tan(clamp(bank, -1, 1)) / Math.max(v, 22) * hold : 0), p = dot(B.w, B.F), t = dot(B.w, B.R), y = dot(B.w, B.U);
  for (let i = 0; i < 3; i++) B.w[i] += (B.F[i] * (roll - p * (.5 + 3.6 * air)) + B.R[i] * (up - t * (.5 + 3 * air + 1.4 * vane * v)) + B.U[i] * (yaw - y * (.45 + 2.2 * air))) * dt;
  // ---- everything it touches
  for (let i = 0; i < POINTS.length; i++) {
    const P = POINTS[i], rel = at(B, P.p - HEART[0], P.o - HEART[1], P.b - HEART[2]), x = B.C[0] + rel[0], yy = B.C[1] + rel[1], z = B.C[2] + rel[2], u = speed(B, rel), still = sky.water(x, yy);
    if (still !== null) {
      const deep = still + sky.wave(x, yy) - z; if (deep > 0) {
        const d = Math.min(deep, P.deep), fresh = !B.under[i]; if (!P.float) drowned++; B.dry = 0; B.wet = .3; B.free = 0; B.touch = 1; push(B, m, rel, [0, 0, P.lift * W * d * dt]); const vz = u[2], hard = len(u);
        if (P.float) {
          const ahead = dot(u, B.F), side = dot(u, B.R), flat = clamp((B.F[2] + .2) / .2, -.2, 1.1);      // a float planes with its bow up and dives with its bow down
          push(B, m, rel, [0, 0, clamp(62 * ahead * Math.abs(ahead) * Math.min(d, .35) * flat, -.5 * W, .8 * W) * dt]); const slap = resist(B, m, rel, [0, 0, 1], vz, ((vz < 0 ? 520 * vz * vz : 90 * vz * vz) * Math.min(1, d / .35) + 2600 * Math.abs(vz) * d) * dt); if (vz < -3) resist(B, m, rel, B.F, ahead, slap * Math.min(3, -vz * .07));      // a hard slap costs speed too
          resist(B, m, rel, B.F, ahead, Math.min((15 + 60 * clamp(-B.F[2] - .04, 0, .5)) * ahead * ahead * d + 120 * Math.abs(ahead) * d, .3 * W) * dt); resist(B, m, rel, B.R, side, (190 * side * side + 1500 * Math.abs(side)) * d * dt);
        } else {
          const way = hard > .01 ? u.map((c) => c / hard) : [0, 0, 1], got = resist(B, m, rel, way, hard, Math.min((P.drag * hard * hard + 900 * hard) * Math.min(1, d / (P.tip ? .9 : .5)), P.most * W * (P.tip ? 1 : 1 + clamp(-vz - 5, 0, 30) * .07)) * dt), on = Math.hypot(u[0], u[1]) / Math.max(hard, .01);
          if (P.tip) push(B, m, rel, [0, 0, -got * on * .16 * (deep < 1 ? 1 : .3)]); if (P.nose) push(B, m, rel, [0, 0, got * on * .9]);      // the tip is sucked in, the round nose rides up
        }
        if (fresh && hard > 3) f.sprays.push([x, yy, still, Math.min(1, (Math.max(0, -vz) * 1.2 + hard * (P.float ? .1 : .35)) / 16), u[0], u[1]]); else if (!P.float && hard > 6) B.slam += dt * hard; if (B.slam > 1.2) { B.slam = 0; f.sprays.push([x, yy, still, Math.min(.6, hard / 50), u[0], u[1]]); } B.under[i] = true; } else B.under[i] = false;
    } else B.under[i] = false;
    const c = solid(r, x, yy, z, u); if (!c) continue; B.free = 0; B.touch = 1;
    if (c.tree) { const k = len(u); if (k > .1) { const way = u.map((e) => e / k); resist(B, m, rel, way, k, W * Math.min(.4, .02 + .05 * Math.min(1, k / 4) + (k / 34) ** 2 * .1) * dt * (P.float ? .5 : 1)); } B.wood = .3; continue; }
    const into = dot(u, c.n); if (into < 0) {
      const M = heavy(B, m, rel, c.n), J = -(1 + (into < -2.5 ? (c.floor ? .12 : .2 - .16 * smooth(8, 26, -into)) : 0)) * into * M; push(B, m, rel, c.n.map((e) => e * J)); if (-into > 1.5) { B.hit = Math.max(B.hit || 0, -into); if (-into > 4) r.note = 'bump'; if (!c.floor && -into > (B.side ? 2 : 6) && Math.abs(c.n[2]) < .5 && !(B.swing > .5)) { if (!(B.swing > 0) && -into > 9) { const k = Math.min(B.wet ? .7 : 2.2, -into * .06); for (let i = 0; i < 3; i++) B.w[i] -= B.R[i] * k; } B.swing = 1.5; B.side ||= Math.sign(-inp.turn) || Math.sign(B.F[0] * c.n[1] - B.F[1] * c.n[0]) || 1; } }
      const w = speed(B, rel), n = dot(w, c.n), slip = w.map((e, i) => e - c.n[i] * n), k = len(slip); if (k > .01) { const way = slip.map((e) => e / k), mu = c.floor ? P.float ? .42 : .34 : .3 /* and hardly up a wall */, g = Math.min(mu * J, heavy(B, m, rel, way) * k); push(B, m, rel, way.map((e, i) => -e * g * (c.floor || i < 2 ? 1 : B.wet ? .15 : .6))); if (c.floor) B.scrape = Math.min(1, k / 9); }
    }
    const ease = Math.min(c.deep * .35, .25, room); room -= ease; for (let i = 0; i < 3; i++) B.C[i] += c.n[i] * ease;      // eased out of what it is in, never with a jump
  }
  // a post holds the spot that runs into it, and the rest of the plane swings round it
  for (const q of posts(r)) { if (!q[4] && len(B.V) <= 4) continue; const rel = pole(B, B.C[0], B.C[1], B.C[2], q); if (!rel) continue; const u = speed(B, rel), k = Math.hypot(u[0], u[1]); if (k < .5) continue; const n = [-u[0] / k, -u[1] / k, 0]; B.free = 0; B.touch = 1; push(B, m, rel, n.map((e) => e * k * heavy(B, m, rel, n))); if (k > 1.5) B.hit = Math.max(B.hit || 0, Math.min(k, 14)); if (k > 4) r.note = 'bump'; }
  // stopped by a wall its tail comes up, and it swings round to one side while it falls, the pilot's side if there is one, and so gets clear of it
  if (B.swing > 0) { B.swing -= dt; if (inp.turn) B.side = Math.sign(-inp.turn); const e = (B.side * 1.9 - B.w[2]) * Math.min(1, dt * 4); B.w[2] += e; }
  // slow and leaning on its nose or a wing tip, it settles back onto its floats; flat on its back it can't
  if (B.touch && v < 8 && B.U[2] > -.3) { const t = cross(B.U, [0, 0, (5 + 7 * B.still) * dt * (1 - smooth(4, 8, v))]); for (let i = 0; i < 3; i++) B.w[i] += t[i]; }
  B.drowned = drowned; const most = len(B.w); if (most > SPIN) for (let i = 0; i < 3; i++) B.w[i] *= SPIN / most;
  // ---- move and turn
  for (let i = 0; i < 3; i++) B.C[i] += B.V[i] * dt; const dF = cross(B.w, B.F), dU = cross(B.w, B.U); for (let i = 0; i < 3; i++) { B.F[i] += dF[i] * dt; B.U[i] += dU[i] * dt; } let l = len(B.F); B.F = B.F.map((e) => e / l); const k = dot(B.F, B.U); B.U = B.U.map((e, i) => e - B.F[i] * k); l = len(B.U); B.U = B.U.map((e) => e / l); B.R = cross(B.F, B.U);
}

// Writes the plane back, and says when it is in good order again: 'air', 'water', 'ground', or 'lost' when it can't get out by itself
function settle(r, f, dt) {
  const B = f.body, h = at(B, ...HEART), was = r.a; r.x = B.C[0] - h[0]; r.y = B.C[1] - h[1]; r.z = B.C[2] - h[2]; r.pitch = Math.asin(clamp(B.F[2], -1, 1)); if (Math.hypot(B.F[0], B.F[1]) > .02) r.a = Math.atan2(B.F[1], B.F[0]); r.lean = Math.atan2(-B.R[2], B.U[2]);
  const ahead = dot(B.V, B.F), v = len(B.V), w = len(B.w); r.v = v * (ahead < 0 && v < 6 ? -1 : 1); f.vz = B.V[2]; f.bank = r.lean; f.bankV = dot(B.w, B.F); f.tilt = B.w[2]; f.up = B.free > .15; r.drive = Math.min(1, f.power); r.dist += v * dt; if (B.U[2] > .3 && Math.abs(B.F[2]) < .8) f.face = r.a; else f.face ??= was;
  r.scrape = Math.max(0, (B.scrape || 0) - dt * 4); B.scrape = r.scrape; if (B.hit) { r.landed = Math.max(r.landed || 0, Math.min(3.4, B.hit * .3)); r.bump = Math.min(1, B.hit / 9); B.hit = 0; } r.bump *= 1 - Math.min(1, dt * 4);
  const level = Math.abs(r.lean) < .3 && Math.abs(r.pitch) < .3 && B.U[2] > .8, vs = f.vs, side = Math.abs(dot(B.V, B.R));
  if (B.free > .35 && ahead > vs && Math.abs(r.lean) < 1.1 && Math.abs(r.pitch) < .62 && w < 2 && side < ahead * .35) return 'air';
  const calm = v < 1.6 && w < .7; B.still = calm ? Math.min(2, B.still + dt) : Math.max(0, B.still - dt * .5);
  if (level && B.free < .1 && w < .9 && Math.abs(B.V[2]) < 1.3 && side < 3) { if (afloat(r, r.x, r.y, r.z) !== null) { if (B.drowned === 0 && B.wet && r.z < afloat(r, r.x, r.y, r.z) + .5) return 'water'; } else if (B.dry > .3 && r.z - KEEL - floor(r, r.x, r.y, r.z) < .35 + B.still * .25) return 'ground'; }
  // truly stuck: lying still on its back or its side, or under water
  const sunk = B.drowned > 5 && B.wet; B.lost = (calm && !level) || sunk || (calm && B.age > 12) ? B.lost + dt : Math.max(0, B.lost - dt * 2); return B.lost > (sunk ? 2.2 : 2.8) || B.age > 45 ? 'lost' : null;
}

// ---- sliding over the ground on the floats --------------------------------------------------------------------------
// Pavement holds the floats and scrapes: whatever the engine does, it only creeps along. Grass, sand and earth give way: with full
// power and the nose up it can fly off again. Forward always moves the plane a little, so that it can get to some water.
// grip: the share of the weight on the floats that drags; slip: m/s at which half of it does; digs: how many times more it drags
// once it has slid a long way, with earth or sand piled up ahead of the floats, or their keels scraped flat
const HARD = { grip: .72, slip: 3.4, digs: 3.5 }, GRASS = { grip: .42, slip: 1.1, digs: 4.5 }, SAND = { grip: .5, slip: 1.4, digs: 4 }, STEP = .9;      // STEP: m, the highest step it slides over
// Everything of it that can run into a house while it creeps along: the floats, the body and the wings, close enough together that
// no corner of a roof map, 2 m wide, fits between. As a bit for each part that is in one, standing at x, y with its nose to a.
const HULL = [...[-3.2, -1.6, 0, 1.6, 3.2].flatMap((p) => [[p, 1.42, 0], [p, -1.42, 0]]), ...[-5.9, -4.3, -2.7, -1.1, .5, 2.1, 3.7, 4.4].map((p) => [p, 0, p < -3 ? 2 : 1.1]), ...[-7.6, -5.7, -3.8, 3.8, 5.7, 7.6].map((o) => [.4, o, 3])];
function within(r, x, y, a, low) {
  const c = Math.cos(a), s = Math.sin(a), { sky } = r; let bits = 0; HULL.forEach(([p, o, b], i) => { const px = x + c * p + s * o, py = y + s * p - c * o; if (sky.inCity(px, py) && sky.hard(px, py) && !sky.deck(px, py) && sky.top(px, py) > Math.max(low, r.z + b)) bits |= 1 << i; }); return bits;
}
export function slide(r, f, dt, inp, vs) {
  const x0 = r.x, y0 = r.y, a0 = r.a;
  const S = r.spec, m = S.mass, W = m * G, c = Math.cos(r.a), s = Math.sin(r.a), tip = f.stick += (clamp(inp.pitch || 0, -1, 1) - f.stick) * Math.min(1, dt * 7), hot = inp.fast && inp.go >= 0, go = clamp(inp.go + hot, -1, 1), keel = r.z - KEEL, under = (p, o) => floor(r, r.x + c * p + s * o, r.y + s * p - c * o, keel + .4), mid = under(.2, 0); f.shake *= 1 - Math.min(1, dt * 3);
  const wet = afloat(r, r.x, r.y, r.z); if (wet !== null) { if (r.z < wet + .8) return 'water'; f.vz = 0; return 'fall'; } if (mid < keel - STEP) { f.vz = 0; return 'fall'; }
  const soft = !!r.city.soft?.(r.x, r.y) && !r.sky.deck(r.x, r.y) && !r.sky.hard(r.x, r.y), M = !soft ? HARD : r.city.sand?.(r.x, r.y) ? SAND : GRASS, near = (h) => clamp(h, mid - .5, mid + .8), fr = under(3.4, 1.42), fl = under(3.4, -1.42), br = near(under(-3.2, 1.42)), bl = near(under(-3.2, -1.42)), bow = Math.max(fr, fl), stern = Math.max(under(-3.2, 1.42), under(-3.2, -1.42));
  // a kerb or a bank is climbed, a wall is not
  const rise = clamp((near(fr) + near(fl) - br - bl) / 2 / 6.6, -.5, .5), ride = soft && hot && tip > .25, load = W * (1 - (ride ? Math.min(.88, (r.v / vs) ** 2 * .9) : Math.min(.72, carried(S, r.v, tip))));
  // the more of it touches and the further it slides, the more it brakes. Only with boost and the nose up it rides over soft ground.
  f.dug = Math.abs(r.v) < 4 ? 0 : (f.dug || 0) + r.v * dt; const plough = ride ? 1 : (!soft ? 1 : hot ? 2.4 : 1.12) * (1 + .35 * Math.max(0, -tip)) * (1 + M.digs * smooth(15, 170, f.dug) * smooth(4, 12, r.v));
  f.power += ((go > 0 ? go * (hot ? 1.2 : .9) : go < 0 ? .4 : .1) - f.power) * Math.min(1, dt * 2.6); r.drive = Math.min(1, f.power);
  const T = go > 0 ? go * (hot && soft ? Math.min(S.boostThrust, S.boostPower / Math.max(r.v, 8)) : S.thrust) + Math.max(0, rise) * W * .85 : go < 0 && r.v < .3 ? -W * .3 : 0, v = r.v, drag = M.grip * plough * load * (go < 0 && v > 0 ? 1.25 : 1) * Math.abs(v) / (Math.abs(v) + M.slip) + 1.5 * v * v; let acc = (T - Math.sign(v) * drag - W * rise) / m;
  if (!go && Math.abs(v) < .4) { r.v *= 1 - Math.min(1, dt * 6); acc = 0; } r.v += acc * dt; if (go < 0) r.v = Math.max(r.v, -1.3); if (go >= 0 && v > 0 && r.v < 0) r.v = 0;
  if (bow > mid + STEP && r.v > 0) { if (r.v > 7) { f.vz = 0; return 'hit'; } if (r.v > 1) { r.bump = Math.min(1, r.v / 8); r.landed = r.v * .3; } r.v = 0; }
  if (stern > mid + STEP && r.v < 0) r.v = 0;
  // the floats scrape round only while it moves: standing still, the rudder has nothing to push against
  const rate = rudder(r.v, 7.5, .42) * (1 - smooth(8, 26, r.v) * .5) * (inp.sharp ? 1.35 : 1); f.tilt += (-inp.turn * rate - f.tilt) * Math.min(1, dt * 3); r.a += f.tilt * dt; r.a = Math.atan2(Math.sin(r.a), Math.cos(r.a));
  r.x += Math.cos(r.a) * r.v * dt; r.y += Math.sin(r.a) * r.v * dt; r.dist += Math.abs(r.v) * dt; if (post(r, x0, y0, a0)) { if (r.v > 7) { f.vz = 0; return 'hit'; } r.x = x0; r.y = y0; r.a = a0; r.v = 0; }
  for (const P of POINTS) { if (!(P.tip || P.nose || P.p < -5 || P.float && Math.abs(P.p) > 3)) continue; const B = frame(r.a, r.pitch, r.lean), h = at(B, P.p, P.o, P.b), u = [Math.cos(r.a) * r.v, Math.sin(r.a) * r.v, 0], q = solid(r, r.x + h[0], r.y + h[1], r.z + h[2] + (P.float ? STEP : 0), u); if (!q || q.tree || q.floor) continue;
    const into = -dot(u, q.n); if (into > 7) { f.vz = 0; return 'hit'; } r.x += q.n[0] * .08; r.y += q.n[1] * .08; if (into > 0) { if (into > 1) r.bump = Math.min(1, into / 8); r.v *= 1 - Math.min(1, into / Math.max(Math.abs(r.v), .1)) * .6; } f.tilt += clamp(h[0] * q.n[1] - h[1] * q.n[0], -5, 5) * .02; }
  // it slips along parked cars, and everything smaller goes under the floats
  if (r.gather && Math.hypot(r.x - (r.gx ?? 1e9), r.y - (r.gy ?? 1e9)) > 2) r.gather(); for (const b of r.boxes || []) { if (b.l < 1.5 || Math.abs(b.z - mid) > 1.5) continue; for (const [p, o] of [[3.2, 1.42], [3.2, -1.42], [0, 1.42], [0, -1.42], [-3, 1.42], [-3, -1.42]]) aside(r, f, b, c * p + s * o, s * p - c * o); }
  // no part of it moves into a house that it wasn't in before: it slides along the wall if it can, only turns, or stays where it is
  if (r.x !== x0 || r.y !== y0 || r.a !== a0) {
    const low = mid + STEP, was = within(r, x0, y0, a0, low), free = ([x, y, a]) => !(within(r, x, y, a, low) & ~was);
    if (!free([r.x, r.y, r.a])) {
      const v = r.v, [x, y, a, keep] = [[r.x, r.y, a0, 1], [r.x, y0, a0, .95], [x0, r.y, a0, .95], [x0, y0, r.a, 0]].find(free) || [x0, y0, a0, 0]; if (Math.abs(v) > 1) r.bump = Math.max(r.bump, Math.min(1, Math.abs(v) / 8)); if (a === a0) f.tilt = 0; r.x = x; r.y = y; r.a = a; r.v = v * keep;
    }
  }
  // over the bumps on its floats: they lie where they lie, so a plane that stands is still, and one that slides rolls over them softly
  const high = soft ? .045 : .012, hump = (p, o) => uneven(r.x + c * p + s * o, r.y + s * p - c * o, 6) * high, b1 = hump(2.4, 1.42), b2 = hump(2.4, -1.42), b3 = hump(-2.4, 1.42), b4 = hump(-2.4, -1.42); f.sit.step(dt, (b1 + b2 + b3 + b4) / 4, (b1 + b2 - b3 - b4) / 9.6, (b2 + b4 - b1 - b3) / 5.7); const z = Math.max((near(fr) + near(fl) + br + bl) / 4, mid) + KEEL, k = Math.min(1, dt * 13); f.vz = 0; r.z += (z + f.sit.up - r.z) * k; r.pitch += (Math.atan(rise) + f.sit.nod + .015 + Math.max(0, tip) * (.03 + .1 * smooth(4, 14, r.v)) - r.pitch) * Math.min(1, dt * 6); f.bank += (Math.atan2((near(fl) + bl - near(fr) - br) / 2, 2.84) + f.sit.tilt - f.bank) * Math.min(1, dt * 7); r.lean = f.bank; f.bankV = 0;
  r.scrape = Math.min(1, Math.abs(r.v) / (soft ? 14 : 5)) * (soft ? .5 : 1); r.bump *= 1 - Math.min(1, dt * 5); f.soft = soft;
  return soft && tip > .2 && hot && r.v > vs * 1.04 ? 'air' : null;
}

const NEAR = [[0, 0], [5, 0], [-6, 0], [0, 7.6], [0, -7.6]];
// one float against the side of a car
function aside(r, f, b, hx, hy) {
  const c = Math.cos(b.a), s = Math.sin(b.a), dx = r.x + hx - b.x, dy = r.y + hy - b.y, x = c * dx + s * dy, y = -s * dx + c * dy, l = b.l + .4, w = b.w + .4; if (Math.abs(x) > l || Math.abs(y) > w) return;
  const long = l - Math.abs(x) < w - Math.abs(y), n = long ? [c * Math.sign(x), s * Math.sign(x)] : [-s * Math.sign(y), c * Math.sign(y)], deep = Math.min(.12, long ? l - Math.abs(x) : w - Math.abs(y)), into = -(Math.cos(r.a) * n[0] + Math.sin(r.a) * n[1]) * r.v; r.x += n[0] * deep; r.y += n[1] * deep; f.tilt += clamp(hx * n[1] - hy * n[0], -4, 4) * .012;
  if (long) { const ax = Math.cos(r.a), ay = Math.sin(r.a), left = ax * (b.y - r.y) - ay * (b.x - r.x) > 0 ? 1 : -1; f.tilt -= left * .02; r.x += ay * left * .012; r.y -= ax * left * .012; }      // head on, it slides off to the free side
  if (into > 0) { if (into > 1.5) { r.bump = Math.min(1, into / 8); r.landed = Math.max(r.landed || 0, into * .2); } r.v *= 1 - Math.min(1, into / Math.max(Math.abs(r.v), .1)) * .5; }
}

// A trunk may already touch the wing after landing, or when its tile arrives. Allow sliding
// along it and backing out. Compare each post with itself at the start of the step.
function post(r, x, y, a) {
  const l = posts(r); if (!l.length) return false;
  const B = frame(r.a, r.pitch, r.lean), h = at(B, ...HEART);
  for (const q of l) {
    if (a !== undefined && !q[4] && r.v <= 7) continue;
    const d = pole(B, r.x + h[0], r.y + h[1], r.z + h[2], q, true); if (!d) continue;
    if (a === undefined) return true;
    const old = frame(a, r.pitch, r.lean), k = at(old, ...HEART);
    if (d > (pole(old, x + k[0], y + k[1], r.z + k[2], q, true) || 0) + 1e-9) return true;
  }
  return false;
}
// In good order: does any part of the plane touch something? 'water' or 'floor' when it is only the floats.
export function strikes(r) {
  if (post(r)) return 'part';
  let high = nearbyTop(r); for (const [p, o] of NEAR) { const c = Math.cos(r.a), s = Math.sin(r.a), x = r.x + c * p + s * o, y = r.y + s * p - c * o; high = Math.max(high, r.sky.broad(x, y), r.sky.deck(x, y)?.[1] ?? -1e9); } if (r.z - 6 > high) return null;       // nothing near: the usual case
  const B = frame(r.a, r.pitch, r.lean), c = Math.cos(r.a), s = Math.sin(r.a), u = [c * r.v, s * r.v, r.fl.vz]; let only = null;
  for (const P of POINTS) { const h = at(B, P.p, P.o, P.b), x = r.x + h[0], y = r.y + h[1], z = r.z + h[2], w = r.sky.water(x, y), q = solid(r, x, y, z, u); if (q ? !(P.float && q.floor) : w !== null && !P.float && z < w + r.sky.wave(x, y)) return q?.tree ? 'tree' : 'part'; if (P.float && (q || (w !== null && z + KEEL * .5 < w + r.sky.wave(x, y)))) only = q ? 'floor' : only || 'water'; }
  return only;
}
