// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Driving the motorboat in metres and seconds: W goes, S slows down and then backs up, A and D steer, Q and E steer hard. The engine
// pushes at the stern, so the boat swings round its bow and slides outwards a little, lifts itself out of the water with speed and
// leans into its turns, and it follows the waves that you see. It bumps softly into docks, boats, walls and shores, nothing breaks,
// and it can be tied up at any dock or beach. Up a gentle shore it slides as far as its speed carries it, and there it stays. Loads after the start and puts itself into the list of vehicles.
import { Outboard } from '../sound/outboard.js';
import { VEHICLES } from './vehicles.js'; import { stands } from './resume.js';
import { Motorboat } from './motorboat.js';
import { Berthed } from './berths.js'; import { moving, trail } from '../world/wakes.js'; import { BOAT, float as solid } from '../world/decks.js';
import { surge } from '../world/heave.js'; import { swell } from '../world/swell.js';
const G = 9.81, STEP = 1 / 120, { PI, abs, atan2, cos, exp, hypot, max, min, sign, sin } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const SPEC = {
  label: 'Boat',
  mass: 980,                                            // kg: an open boat of 5.5 m with its engine, fuel and one person
  push: 4300, boost: 7200, back: 3000,                  // N at the propeller: usual, with boost, and backwards or braking
  top: 100, fast: 100 / 3.6, reverse: 2.4,              // km/h with boost, about what the strongest engine does for such a boat; the same in m/s; m/s backwards
  round: 8.5, tight: 6,                                 // m, the smallest circle at walking speed, and with Q or E
  turn: 4.1, hard: 6.4,                                 // m/s² to the side at speed, and with Q or E
  roam: 250,                                            // m past the edge of the map, where it turns back
  wide: 1.7,                                            // m that people keep from its middle when it comes up a beach
  seat: [-.42, 1.5, .5], far: [8.6, 3.1], view: 'chase',        // m: the eyes at the helm, ahead, up and to the right; behind and above, from outside
};
// How the water holds it back, N: the hill of water it pushes up first, then only spray and air
export const drag = (v) => 1550 * (1 - exp(-((v / 3.6) ** 2))) + 40 * v + 3.6 * v * v;
// Where the hull can touch, ahead and to the right in metres, and half its length and width
export const HULL = [[2.9, 0], [2.3, .62], [2.3, -.62], [1.2, 1], [1.2, -1], [-.6, 1.08], [-.6, -1.08], [-2.5, .95], [-2.5, -.95]], LONG = 2.7, WIDE = 1.08;
const CORNERS = [[1, 0], [.35, 1], [.35, -1], [-1, 1], [-1, -1], [-.4, 1], [-.4, -1]], ROUND = Array.from({ length: 12 }, (_, i) => [cos(i * PI / 6), sin(i * PI / 6)]);      // of another boat, and of a stone

export function launch(r) { r.fl = { boat: true, up: false, ground: false, gas: 0, helm: 0, rise: 0, load: 0, prop: 1, shore: false, sway: 0, turn: 0, slam: 0, wet: r.sky.sea, vz: 0, vp: 0, vl: 0, home: 0, look: 0, dip: 0, held: 0, hits: 0, boxes: [], sprays: [] }; r.v = r.vz = r.steer = r.slide = r.spin = r.sharp = r.lean = r.pitch = r.left = r.kx = r.ky = 0; r.air = false; return r.fl; }

// ---- what is in the way ---------------------------------------------------------------------------------------------
// At a point of the hull: 0 open water, 1 land, 2 a dock or a low bridge, 3 a ship or a wall
export function shut(r, x, y) {
  const { sky, t } = r, w = sky.water(x, y); if (w === null) return 1; if (sky.ships?.over(x, y)) return 3; if (!sky.inCity(x, y)) return 0; if (t.surface(x, y, w + 2.1) > w + .2) return 2;
  for (const s of r.city.wallsNear(x, y)) { if (s.kind === BOAT || s.top < w + .25 || s.bot > w + 1.7) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, k = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(x - s.ax - dx * k, y - s.ay - dy * k) < .22) return 3; } return 0;
}
// The same for the hull as it lies now, p metres ahead of its middle: a shore that is flat enough is no obstacle, it slides up on it
const KEEL = .3, STEEP = .5, KERB = .4, LEDGE = .5;      // m from the waterline down to the keel, which rises to the bow; the steepest bank it climbs, as rise over run; the highest edge; how far apart a slope is measured
const under = (r, p) => r.z + sin(r.pitch) * p + (p > 2.6 ? .45 : p > 2 ? .05 : -KEEL), bank = (r, x, y, z) => { const h = (u, v) => r.t.surface(x + u, y + v, z), e = LEDGE; return [(h(e, 0) - h(-e, 0)) / 2 / e, (h(0, e) - h(0, -e)) / 2 / e]; };
function stops(r, x, y, p) {
  const { sky } = r; if (sky.water(x, y) !== null || !sky.inCity(x, y)) return shut(r, x, y); if (sky.ships?.over(x, y)) return 3;
  const k = under(r, p), g = r.t.surface(x, y, k + 2.1); if (g < sky.sea - .5 || g - k > KERB) return 1; if (g > k - .3 && hypot(...bank(r, x, y, k + 2.1)) > STEEP) return 1;
  for (const s of r.city.wallsNear(x, y)) { if (s.kind === BOAT || s.top < k + .55 || s.bot > k + 2) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(x - s.ax - dx * t, y - s.ay - dy * t) < .22) return 3; } return 0;
}
// Boats close by as boxes: those that lie there and those under way. A ferry that is away for the night (`gone`) is nowhere.
let grid = null; const CELL = 24;
function others(r, reach = 14) {
  const b = r.sky.man.boats || [], out = []; if (grid?.of !== b) { grid = new Map(); grid.of = b; for (let i = 0; i < b.length; i += 6) { const k = `${Math.floor(b[i] / CELL)},${Math.floor(b[i + 1] / CELL)}`; grid.get(k)?.push(i) || grid.set(k, [i]); } }
  const n = Math.ceil((reach + 14) / CELL), i0 = Math.floor(r.x / CELL), j0 = Math.floor(r.y / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) for (const k of grid.get(`${i0 + i},${j0 + j}`) || []) if (hypot(b[k] - r.x, b[k + 1] - r.y) < b[k + 3] / 2 + reach) out.push({ x: b[k], y: b[k + 1], a: b[k + 2], l: b[k + 3] * .49, w: b[k + 4] * .46 });
  for (const { b: q, wide } of moving) if (q !== wake && !q.gone && hypot(q.x - r.x, q.y - r.y) < wide * 2 + reach) out.push({ x: q.x, y: q.y, a: q.a, l: wide * 1.55, w: wide * .5, go: q }); for (const q of others.more?.() || []) if (hypot(q.x - r.x, q.y - r.y) < reach + 4) out.push({ x: q.x, y: q.y, a: q.a, l: LONG, w: WIDE }); for (const q of stones(r.sky.sea)) if (abs(q.x - r.x) < reach + 2 && abs(q.y - r.y) < reach + 2 && q.z < (r.z ?? r.sky.sea) + HIGH && (q.z < -1e8 || q.top > r.z - .1)) out.push(q); return out;
}
// On land also what stands about: cars, benches, posts, and the trunks of trees
function about(r, out) {
  r.gather(); const k = r.z - KEEL; for (const b of r.boxes) if (b.z < k + 1.5 && b.z + (b.h ?? 1.5) > k + .2) out.push({ x: b.x, y: b.y, a: b.a, l: b.l, w: b.w, flat: true });
  for (const t of r.city.near(r.x, r.y, 12)) for (let i = 0, o = t.trees || []; i < o.length; i += 6) if (abs(o[i] - r.x) < 12 && abs(o[i + 1] - r.y) < 12) { const w = clamp(o[i + 3] * .016, .1, .5); out.push({ x: o[i], y: o[i + 1], a: 0, l: w, w, round: true }); } return out;
}
// Boulders and logs of the shore, just as they are drawn: every one of them near the viewer, as wide as it is where the hull meets it.
// What lies deeper than the hull reaches is passed over, what lies higher up on the beach is in the way only of a boat that slides there.
const ROCKS = ['rockSmall', 'rock', 'rockBig', 'riprap', 'logShort', 'log', 'logLong'], DEEP = .25, HIGH = .9; let drawn = null, rocks = [], since = null;
const slice = (g, y0, y1) => { const k = `${Math.round(y0 * 8)},${Math.round(y1 * 8)}`, all = g.userData.slices ||= {}; if (all[k] !== undefined) return all[k]; const p = g.attributes.position; let l = 0, w = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > y0 && p.getY(i) < y1) { l = max(l, abs(p.getX(i))); w = max(w, abs(p.getZ(i))); } return all[k] = l && w ? [l, w] : null; };
export function stones(sea) {
  if (!drawn || drawn.at === since) return rocks; since = drawn.at; rocks = []; for (const name of ROCKS) for (const { m, n } of drawn.pools[name]?.pools || []) { const e = m.instanceMatrix.array, g = m.geometry; g.boundingBox || g.computeBoundingBox(); const { min: lo, max: hi } = g.boundingBox; for (let o = 0; o < n * 16; o += 16) {
    const tall = hypot(e[o + 4], e[o + 5], e[o + 6]), z = e[o + 13]; if (z + hi.y * tall < sea - DEEP || z > sea + 9) continue; const dry = z + lo.y * tall > sea + HIGH, s = dry ? slice(g, 0, 9) : slice(g, (sea - DEEP - .35 - z) / tall, (sea + HIGH - z) / tall); if (s) rocks.push({ x: e[o + 12], y: -e[o + 14], a: atan2(-e[o + 2], e[o]), l: s[0] * hypot(e[o], e[o + 1], e[o + 2]) * .94, w: s[1] * hypot(e[o + 8], e[o + 9], e[o + 10]) * .94, round: name[0] === 'r', z: dry ? z + lo.y * tall : -1e9, top: z + hi.y * tall }); } }
  return rocks;
}
// how far a point is inside such a boat, whose bow is narrow, and the way out: [n east, n north, m], or null
function inside(b, x, y) {
  const q = b.go || b, c = cos(q.a), s = sin(q.a), u = c * (x - q.x) + s * (y - q.y), o = c * (y - q.y) - s * (x - q.x); if (b.round) { const d = hypot(u / b.l, o / b.w); if (d >= 1) return null; const p = u / b.l ** 2 || .01, t = o / b.w ** 2, n = hypot(p, t); return [(c * p - s * t) / n, (s * p + c * t) / n, (1 - d) * min(b.l, b.w)]; } const w = b.flat ? b.w : b.w * (1 - .85 * max(0, (u / b.l - .3) / .7) ** 2); if (abs(u) > b.l || abs(o) > w) return null;
  const e = sign(o) || 1; if (b.l + u < w - abs(o)) return [-c, -s, b.l + u]; if (b.flat && b.l - u < w - abs(o)) return [c, s, b.l - u]; const k = u > b.l * .3 && !b.flat ? .5 : 0; return [(-s * e + c * k) / hypot(1, k), (c * e + s * k) / hypot(1, k), w - abs(o)];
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
    const dx = c * p + s * o, dy = s * p - c * o, x = r.x + dx, y = r.y + dy, what = f.shore ? stops(r, x, y, p) : shut(r, x, y); if (what) {
      let nx = 0, ny = 0; for (const d of [.7, 1.6, 3.2]) for (let k = 0; k < 12; k++) { const a = k * PI / 6, u = cos(a), v = sin(a); if (!(f.shore ? stops(r, x + u * d, y + v * d, p) : shut(r, x + u * d, y + v * d))) { nx += u / d; ny += v / d; } } let l = hypot(nx, ny); if (l < .05) { nx = -dx; ny = -dy; l = hypot(nx, ny); }
      hit(dx, dy, nx / l, ny / l, 1, what === 1 ? .04 : .28);
    } else for (const b of f.boxes) { const q = inside(b, x, y); if (q) hit(dx, dy, q[0], q[1], q[2], .28, b.go); }
  }
  // and their corners against our side
  for (const b of f.boxes) { const q = b.go || b, m = cos(q.a), n = sin(q.a); for (const [p, o] of b.round ? ROUND : CORNERS) { const x = q.x + m * p * b.l - n * o * b.w, y = q.y + n * p * b.l + m * o * b.w, dx = x - r.x, dy = y - r.y, u = c * dx + s * dy, v = s * dx - c * dy, w = WIDE * (1 - .9 * max(0, (u - .9) / 1.9) ** 2); if (abs(u) > LONG || abs(v) > w) continue; const e = -sign(v) || 1; hit(dx, dy, s * e, -c * e, w - abs(v), .28, b.go); } }
  if (any) { r.v = vx * c + vy * s; f.sway = vx * s - vy * c; } f.held = any ? min(1, f.held + dt * 4) : max(0, f.held - dt * 2);
}

// ---- how it moves ---------------------------------------------------------------------------------------------------
export function sail(r, dt, inp) {
  const f = r.fl?.boat ? r.fl : launch(r); r.lost = null; r.want = 0; r.note = null; r.left = min(r.left + dt, .1); f.look -= dt; if (f.look <= 0) { f.look = .1; edge(r, f); f.boxes = others(r); f.wet = r.sky.water(r.x, r.y) ?? f.wet; f.shore = f.load > 0 || shallow(r, f); if (f.shore) about(r, f.boxes); if (f.load > .5 && hypot(r.v, f.sway) < .3) r.note = 'aground'; }
  while (r.left >= STEP) { step(r, f, STEP, inp); r.left -= STEP; } if (![r.x, r.y, r.z, r.a, r.v, f.sway].every(Number.isFinite)) free(r);
}
// is there ground close by that the hull could touch?
function shallow(r, f) { const d = 4 + abs(r.v) * .25; for (let k = 0; k < 8; k++) { const x = r.x + cos(k * PI / 4) * d, y = r.y + sin(k * PI / 4) * d; if (r.sky.inCity(x, y) && (r.sky.water(x, y) === null || r.t.surface(x, y, f.wet + .3) > f.wet - KEEL - .4)) return true; } return false; }
// past the end of the map it turns round by itself until it is on its way in again
function edge(r, f) { const e = r.sky.e, x = r.x + cos(r.a) * r.v * 2, y = r.y + sin(r.a) * r.v * 2, out = max(e[0] - x, x - e[2], e[1] - y, y - e[3]), home = wrap(atan2((e[1] + e[3]) / 2 - r.y, (e[0] + e[2]) / 2 - r.x) - r.a); f.home = (f.home ? out > -20 || abs(home) > .5 : out > r.spec.roam) ? home || .01 : 0; }

function step(r, f, dt, inp) {
  const S = r.spec; let go = clamp(inp.go || 0, -1, 1), turn = clamp(inp.turn || 0, -1, 1), sharp = !!inp.sharp, boost = !!inp.fast && go > 0; if (f.home) { r.note = 'edge'; go = max(go, .6); turn = -clamp(f.home * 1.5, -1, 1); sharp = boost = false; }
  const v = r.v, fast = abs(v), most = min(r.limit || 30, S.top) / 3.6, push = boost ? S.boost : S.push;
  // ---- the lever: enough gas to hold the speed of the mode, all of it below that. It moves a moment after the key, as a hand does
  const gas = go > 0 ? go * clamp(drag(max(v, 0)) / push + (most - v) / 1.3 + f.load, 0, 1) : go < 0 ? go * (v > .3 ? 1 : .45 * clamp((S.reverse + v) / .6, 0, 1)) : 0; f.gas += (gas - f.gas) * min(1, dt * 4); r.drive = max(0, f.gas);
  const hold = 1 - f.load; r.v += (f.gas > 0 ? f.gas * push : f.gas * S.back) * f.prop / S.mass * dt; { const d = drag(abs(r.v)) * hold / S.mass * dt; r.v -= sign(r.v) * min(abs(r.v), d); }
  // ---- the wheel: a circle of a few metres when slow, and at speed as tight as the water holds the hull. At a standstill the engine alone turns it
  f.helm += (turn - f.helm) * min(1, dt * (turn ? 3.4 : 4.6)); f.tight = (f.tight || 0) + ((sharp ? 1 : 0) - (f.tight || 0)) * min(1, dt * 5); const mix = (a, b) => a + (b - a) * f.tight, rate = min(fast / mix(S.round, S.tight), mix(S.turn, S.hard) / max(fast, 1)) * sign(v || 1), spot = .42 * (1 - smooth(0, 3, fast)) * (go < 0 ? -1 : 1);
  f.turn += (-f.helm * (rate + spot) * f.prop - f.turn) * min(1, dt * mix(2.6, 3.6) * hold); r.a = wrap(r.a + f.turn * dt); const c = cos(r.a), s = sin(r.a);
  f.sway += (f.turn * r.v - f.sway * (1.3 + .24 * fast + .5 * abs(f.sway)) * mix(1, .7) * hold) * dt; r.v -= f.turn * f.sway * dt; r.x += (c * r.v + s * f.sway) * dt; r.y += (s * r.v - c * f.sway) * dt; r.dist += abs(r.v) * dt; r.steer = -f.helm; r.bump *= 1 - min(1, dt * 4); r.scrape = 0;
  if (f.load > 0) scrape(r, f, dt); if (fast > .01 || f.held || abs(f.sway) > .01 || abs(f.turn) > .01) touch(r, f, dt);
  float(r, f, dt, (r.v - v) / dt);
}
// The part of its weight that lies on the ground holds it back: sand lets it slide the furthest, grass less, rock and pavement the least.
// grip: how much of that weight; digs: how much more with speed, 1/m. Downhill pulls at it, and what holds more than that keeps it there.
// With the propeller in the water it works itself loose again backwards
const SAND = { grip: .4, digs: .008 }, GRASS = { grip: .55, digs: .012 }, HARD = { grip: .7, digs: .02 };
function scrape(r, f, dt) {
  const c = cos(r.a), s = sin(r.a), k = r.z - KEEL, x = r.x + c * 1.2, y = r.y + s * 1.2, M = r.city.sand?.(x, y) || r.sky.water(x, y) !== null ? SAND : r.city.soft?.(x, y) ? GRASS : HARD, [gx, gy] = bank(r, r.x, r.y, k + 1); r.v -= G * f.load * clamp(gx * c + gy * s, -.6, .6) * dt; f.sway -= G * f.load * clamp(gx * s - gy * c, -.6, .6) * dt;
  const v = hypot(r.v, f.sway), hold = min(1, (M.grip * (f.gas < -.2 && f.prop > .3 ? .55 : 1) * G + M.digs * v * v) * f.load * dt / max(v, 1e-6)); r.v *= 1 - hold; f.sway *= 1 - hold; f.turn -= clamp(f.turn, -1, 1) * min(1, f.load * dt * (v < .3 ? 14 : 3.5));
}
let stirred = () => 0;                                 // the wakes of others around it, see ripples.js. Only those ahead: behind and below, it is its own
// It rides on the waves that you see: the water at bow, stern and both sides carries it, and the hull is too heavy to follow every ripple
function float(r, f, dt, more) {
  const { sky } = r, v = r.v, c = cos(r.a), s = sin(r.a), h = (p, o) => { const x = r.x + c * p + s * o, y = r.y + s * p - c * o; return sky.surf ? surge(sky.surf, x, y) : swell(x, y); };
  const ahead = stirred(r.x + c * 4.4, r.y + s * 4.4) * .7, bow = h(2, 0) + ahead, stern = h(-2, 0), right = h(0, 1), left = h(0, -1), soft = 1 - .45 * f.rise; f.rise += (smooth(4.4, 9, v) - f.rise) * min(1, dt * 1.3);
  let lift = f.wet + (bow + stern + right + left) / 4 * soft + .03 * f.rise, trim = .012 + .046 * f.rise + .075 * exp(-(((v - 4.8) / 1.9) ** 2)) * clamp(f.gas * 1.6, 0, 1) + clamp(more, -4, 4) * .007, tip = atan2(bow - stern, 4) * .85 * soft + trim, bank = clamp(-f.turn * v / G * .66, -.33, .33) * smooth(2, 7, abs(v)) + atan2(left - right, 2) * .8 * soft, fall = -1e9;
  if (f.shore) { const g = lie(r, f, lift, tip, bank); if (g) { ({ lift, tip, bank } = g); if (f.load > .3) fall = -G; } }
  f.vz += max(fall, (lift - r.z) * 42 - f.vz * 9.8) * dt; r.z += f.vz * dt; f.vp += ((tip - r.pitch) * 30 - f.vp * 8.8) * dt; r.pitch += f.vp * dt; f.vl += ((bank - r.lean) * 19 - f.vl * 7) * dt; r.lean += f.vl * dt;
  const deep = bow - (r.z - f.wet + sin(r.pitch) * 2), falls = (deep - f.dip) / dt; f.dip = deep; if (falls > .7 && v > 5) f.slam = max(f.slam, min(.7, falls * .4));      // the bow comes down on a wave
}

// On a shore the ground takes over from the water, point by point along the keel, and the hull lies as steep as the sand under it. What it
// weighs on the ground (`load`, 0 to 1) is what the water no longer carries; `prop`: how much of the propeller is still in the water
const SUNK = KEEL - .05, POINTS = [[2.2, .1], [1.3, .22], [0, SUNK], [-1.3, SUNK], [-2.5, SUNK]];      // m along the keel, and down to it: it presses 5 cm into the sand
function lie(r, f, lift, tip, bank) {
  const c = cos(r.a), s = sin(r.a), t = sin(r.pitch), k = r.z - KEEL + .7, h = (p, o) => r.t.surface(r.x + c * p + s * o, r.y + s * p - c * o, k + max(0, t * p)); let carry = 0, most = -1e9, deep = 0; const g = POINTS.map(([p]) => h(p, 0));
  for (const [i, [p, d]] of POINTS.entries()) { carry += clamp((lift + tip * p - (r.z + t * p - d)) / d, 0, 1) / POINTS.length; const up = g[i] + d - (r.z + t * p); most = max(most, up); if (g[i] + d > lift + tip * p) deep = 1; } f.prop = clamp((lift - (r.z - t * 2.9) + .5) / .4, 0, 1);
  if (!deep) { f.load = max(0, f.load - .02); return null; } f.load = clamp(1 - carry, 0, 1);
  // the line through bow and stern on the ground, lifted until nothing of the keel is below it
  const stern = max(g[4] + SUNK, lift - tip * 2.5), slope = clamp(max((max(g[1] + SUNK, lift + tip * 1.3) - stern) / 3.8, (max(g[0] + POINTS[0][1], lift + tip * 2.2) - stern) / 4.7), -.5, .5); let z = stern + slope * 2.5; for (const [i, [p, d]] of POINTS.entries()) z = max(z, g[i] + d - slope * p);
  const right = h(0, 1), left = h(0, -1), side = clamp((left - right) / 2, -.4, .4); if (most > 0) { r.z += most * min(1, STEP * 30); f.vz = max(f.vz, min(4, most * 20)); }
  return { lift: z, tip: Math.atan(slope), bank: bank * (1 - f.load) + (side + (side < 0 ? -.05 : .05)) * f.load };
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
const dry = (r, p) => { const f = r.fl; r.z = p.z; r.pitch = p.pitch || 0; r.lean = p.lean || 0; f.wet = r.sky.sea; f.load = 1; f.prop = 0; f.shore = true; return f; };
export function board(r) { const p = where(r); r.walk = false; stall(r).left = null; const f = launch(r); r.x = p.x; r.y = p.y; r.a = p.a; if (p.dry) return dry(r, p); f.wet = r.z = r.sky.water(p.x, p.y) ?? r.sky.sea; if (!room(r, r.x, r.y, r.a)) settle(r, p.x, p.y, p.a); }
// Out onto a dock or a shore beside it, the place that is nearest to the helm. The fingers between the boats are only 1.1 m wide: there both feet have to fit, no more
const FINGER = .3;
export function ashore(r) {
  const f = r.fl; if (!f?.boat || hypot(r.v, f.sway) > 2.2) return false; let best = null; const q = stall(r), h = q.home, high = f.load > .25, low = high ? r.z - KEEL : f.wet;
  for (const d of [.7, 1.2, 1.8, 2.5, 3.3, 4.2, 5.4, 6.8]) { if (d > 5 && !f.load) break; for (const [p, o] of HULL.concat([[.3, 1.08], [.3, -1.08], [-1.6, 1.05], [-1.6, -1.05], [-2.6, 0]])) { const e = p > 2.5 ? 0 : p < -2.55 ? PI : -sign(o) * PI / 2, [x0, y0] = at(r, p, o), x = x0 + cos(r.a + e) * d, y = y0 + sin(r.a + e) * d; if (!r.sky.inCity(x, y)) continue; const z = r.t.surface(x, y, low + 3.2); if (z < f.wet + .15 || z < low - 1.4 || z > low + 3.3 || !stands(r, x, y, z, FINGER)) continue; const far = hypot(p + .4, o - .5) + d * 2; if (!best || far < best.far) best = { x, y, z, far }; } if (best) break; }
  if (!best) return false; const { x, y, z } = best; q.left = h && hypot(h.x - r.x, h.y - r.y) < 2.5 ? null : { x: r.x, y: r.y, a: r.a, z: high ? r.z : f.wet, ...(high && { dry: true, pitch: r.pitch, lean: r.lean }) }; const from = [r.x, r.y]; r.walk = true; r.place(x, y, [2 * x - from[0], 2 * y - from[1]], z); return true;
}
// Out of trouble: on open water close by
export function free(r) { if (!Number.isFinite(r.x + r.y)) { const h = stall(r).home; r.x = h?.x || 0; r.y = h?.y || 0; } const s = { ...r }; Object.setPrototypeOf(s, Object.getPrototypeOf(r)); settle(s, r.x + cos(r.a || 0) * -6, r.y + sin(r.a || 0) * -6, r.a || 0); r.lost = { x: s.x, y: s.y, a: s.a, wet: false, say: 'Back on open water' }; }
// after a reload: at the same place and speed, if there is room
export function again(r, s) { const f = settle(r, s.x, s.y, wrap(s.a)), same = hypot(r.x - s.x, r.y - s.y) < .5; if (same) { r.v = clamp(s.v || 0, -r.spec.reverse, r.spec.fast); f.rise = smooth(4.4, 9, r.v); r.z += .03 * f.rise; r.pitch = .012 + .046 * f.rise; } return same ? 'same' : 'moved'; }

// ---- the view: from the helm, or from behind. The horizon stays level and the camera glides over the waves: it is the boat that moves ----
export function eyes(chase, C, head, r, dt, base) {
  const k = (s) => 1 - exp(-dt / s), f = r.fl, E = chase.boat ||= {}, lively = head.motion !== 'off', yaw = clamp(head.yaw + head.side, -PI / 3, PI / 3), tip = clamp(head.pitch + head.tip, -1.15, 1.2), a0 = r.a; r.landed = 0;
  if (chase.a === null || E.z === undefined || hypot(E.x - r.x, E.y - r.y) > 30) { chase.a = a0; E.z = r.z; E.low = 0; E.lean = r.lean; E.tip = r.pitch; E.fov = 0; E.pull = 1; } E.x = r.x; E.y = r.y; E.low += ((f.load > .02 ? max(0, r.z - f.wet) : 0) - E.low) * k(.45); const low = f.wet + E.low; chase.a = wrap(chase.a + wrap(a0 - chase.a) * k(chase.first ? .10 : .42)); E.z += (r.z - E.z) * k(.22); E.lean += (r.lean - E.lean) * k(.2); E.tip += (r.pitch - E.tip) * k(.5);
  if (chase.first) {                                    // the neck keeps the head upright: it takes part of the lean of a turn, and nothing of the waves
    const [p, up, o] = r.spec.seat, c = cos(r.a), s = sin(r.a), sl = sin(E.lean), side = o * cos(E.lean) + up * sl, high = E.z + up * cos(E.lean) - o * sl + sin(E.tip) * p; C.position.set(r.x + c * p + s * side, high, -(r.y + s * p - c * side)); C.rotation.set(clamp(tip - .085 + E.tip * .35, -1.3, 1.25), chase.a + yaw - PI / 2, lively ? -clamp(E.lean, -.35, .35) * .16 * cos(yaw) : 0, 'YXZ');
  } else {
    const a = chase.a + yaw, [back, up] = r.spec.far, lift = up - clamp(tip, -.6, .28) * 5; let want = 1; for (let t = 1; t > .3; t -= .1) { const x = r.x - cos(a) * back * t, y = r.y - sin(a) * back * t; if (r.sky.top(x, y) + .4 > low + lift * t || (r.sky.inCity(x, y) && r.t.surface(x, y, low + 6) + .4 > low + lift * t)) want = t - .1; } E.pull += (want - E.pull) * k(want < E.pull ? .12 : .7);
    const d = back * E.pull; C.position.set(r.x - cos(a) * d, low + max(1.5, lift * E.pull), -(r.y - sin(a) * d)); C.rotation.set(clamp(-.14 + tip * .8, -1.3, 1.25), a - PI / 2, 0, 'YXZ');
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
  move: sail, put: settle, fits: beside, board, leave: ashore, again, free, eyes, card: CARD, found: { title: 'You found a boat', text: 'Anyone can take it out. There is one at every dock: look for the coral sign.' }, views: ['At the helm', 'From behind'],
  hello: ['Hold W to go, A and D to steer. V gets you out at any dock or beach.', 'Push your left thumb up to go. The vehicle button gets you out at any dock or beach.', 'Push the left stick up to go. Y gets you out at any dock or beach.'],
  stay: (r) => (abs(r.v) > 2.2 ? 'Slow down first, then step out' : 'Come closer to a dock or a beach to get out'),
}) });

// Puts the boats into the game. berths: [[east, north, heading, name, marked], ...], each a point on the edge of a dock that lies to its left.
// A boat lies at every one of them. The nearest is the one you can get into. One that was left elsewhere stays there until you are 600 m
// away, then it is back at its dock. Marked ones are on the map from the start, the others once you have come across them.
export function moorings({ scene, garage, rider: r, ripples, moving: each, sound, scatter }, berths) {
  const ride = new Motorboat(scene), q = stall(r); ride.wake.ripples = ripples; drawn = scatter; since = null; stirred = (x, y) => ripples.height(x, y); ride.sky = r.sky; q.all = berths.map(([x, y, a, name, open]) => ({ x: x + sin(a) * 1.2, y: y - cos(a) * 1.2, a, name, open: !!open, left: null, z: r.sky.sea })); trail([wake], 5, 2.1); const motor = new Outboard(sound), rest = new Berthed(scene, q.all, r.sky); let t = 0;
  const lies = { x: 0, y: 0, z: 0, a: 0, p: 0, q: 0 }, driven = () => !r.walk && garage.last === 'motorboat'; solid({ near: (x, y, reach, see) => { const p = ride.at; if (p && !driven() && hypot(p.x - x, p.y - y) < 4 + reach) see(lies, rest.shape, lies); } });      // solid while nobody is at the helm
  const far = (p) => hypot(p.x - r.x, p.y - r.y), least = (f) => q.all.reduce((a, b) => (f(b) < f(a) ? b : a)), take = (b) => { if (q.home) { q.home.left = q.left; q.home.bob.set(ride.bob); } q.home = b; q.left = b.left; b.left = null; ride.bob.set(b.bob); garage.settle('motorboat'); };
  others.more = () => q.all.filter((b) => b !== q.home).map((b) => b.left || b); if (q.left) { const l = q.left; q.home = least((b) => hypot(b.x - l.x, b.y - l.y)); }
  const tend = () => {
    if (driven()) return; for (const b of q.all) if (b.left && far(b.left) > 600 && far(b) > 170) b.left = null; if (q.left && far(q.left) > 600 && far(q.home) > 170) { q.left = null; garage.settle('motorboat'); }
    const near = least((b) => far((b === q.home ? q.left : b.left) || b)); if (near !== q.home) take(near);
  };
  // Whoever comes by the map stands on the dock, a step from the edge. The city around may still be loading, so the few boards under the feet
  // are there from the start.
  const TOP = r.sky.sea + .6, step = (h) => [h.x - sin(h.a) * 2.2, h.y + cos(h.a) * 2.2]; for (const h of q.all) if (h.open) { const [x, y] = step(h); r.t.addFloor({ poly: [[x - .4, y - .4], [x + .4, y - .4], [x + .4, y + .4], [x - .4, y + .4]], z: TOP }); }
  ride.meet = (p) => { const h = least((b) => hypot(b.x - p.x, b.y - p.y)), [x, y] = step(h); if (h !== q.home) take(h); q.left = null; garage.settle('motorboat'); return { x, y, z: TOP }; };
  each.push((dt) => { if ((t -= dt) <= 0) { t = .5; tend(); } const on = driven(), p = on ? r : ride.at || r, g = ride.g; lies.x = p.x; lies.y = p.y; lies.a = p.a; lies.z = g.position.y; lies.p = g.rotation.z; lies.q = g.rotation.x; wake.x = p.x; wake.y = p.y; wake.a = p.a; wake.v = on ? r.v * (1 - r.fl.load) : 0; motor.update(dt, on ? r : null, ride.first); rest.update(dt, r.x, r.y, q.home); });
  ride.stops = (x, y) => shut(r, x, y); garage.join('motorboat', ride); tend(); garage.settle('motorboat'); return ride;
}
