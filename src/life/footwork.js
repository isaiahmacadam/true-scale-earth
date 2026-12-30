// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the feet of the people near you go. life/gait.js says how a movement looks, this file makes it hold on the real ground: a foot
// that stands stays where it is, and when the body goes somewhere else, for whatever reason, a foot is lifted and set down again. So stepping
// aside, stopping, starting and turning need no movements of their own (steps.js), and a new walk in gait.js works here as it is: when each
// foot stands is read from the table. The finished pose goes to world/figures.js in p.live. How people react to you is in life/manners.js.
// A figure looks along +x, y is up, its right hand is at +z. Map: x east, y north. Loaded after the start.
import { BONES, CLIPS, FRAMES, JOINT, ROW, ROWS, SEAT } from './gait.js';
import { LIVE, TABLE } from '../world/figures.js';
import { BUMP, Manners, low } from './manners.js';
import { perch } from './perch.js';
import { body, ease, follow, lift, plan } from './steps.js';

const { sin, cos, min, max, hypot, abs, atan2, asin, sqrt, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
const NEAR = 34, MOST = 24, SEATED = LIVE - MOST, FLOOR = 2, N = BONES.length * 12, at = (n) => BONES.indexOf(n) * 12, joint = (n) => JOINT[BONES.indexOf(n)];
const LEG = ['L', 'R'].map((s) => ({ side: s === 'R' ? 1 : -1, thigh: at('thigh' + s), shin: at('shin' + s), foot: at('foot' + s), hip: joint('thigh' + s), knee: joint('shin' + s), ankle: joint('foot' + s) }));
const LOW = JOINT[13][1], BALL = .13, HEEL = -.06;          // the ankle above the sole; where a foot rolls, from below the ankle
const UP = hypot(LEG[0].knee[0] - LEG[0].hip[0], LEG[0].knee[1] - LEG[0].hip[1]), DOWN = hypot(LEG[0].ankle[0] - LEG[0].knee[0], LEG[0].ankle[1] - LEG[0].knee[1]), REACH = UP + DOWN - .004;
const PELVIS = joint('pelvis'), SPINE = joint('spine'), LEGS = new Set([11, 12, 13, 14, 15, 16]);

// a foot of a pose, out of its twelve numbers: where its sole lies flat (x, z), how high it is lifted, how far it is tilted (toes up is positive), and its own direction
function sole(m, o, J, out) {
  const ax = m[o] * J[0] + m[o + 1] * J[1] + m[o + 2] * J[2] + m[o + 3], ay = m[o + 4] * J[0] + m[o + 5] * J[1] + m[o + 6] * J[2] + m[o + 7], az = m[o + 8] * J[0] + m[o + 9] * J[1] + m[o + 10] * J[2] + m[o + 11];
  const p = asin(clamp(m[o + 4], -1, 1)), l = hypot(m[o], m[o + 8]) || 1, dx = m[o] / l, dz = m[o + 8] / l, r = p > 0 ? HEEL : BALL, back = r - r * cos(p) - LOW * sin(p); out.x = ax - dx * back; out.z = az - dz * back; out.p = p; out.up = ay - (LOW * cos(p) - r * sin(p)); out.yaw = atan2(-dz, dx); return out;
}
// When does each foot stand? Of a walk: while it goes straight back by what the body goes forward. Of the rest: while it lies still, low down.
const known = new Map();
export function stands(clip) {
  let k = known.get(clip); if (k) return k; const c = CLIPS[clip], S = LEG.map((g) => Array.from({ length: FRAMES }, (_, f) => sole(TABLE.d, (ROW[clip] + f) * TABLE.w * 4 + g.foot, g.ankle, {}))), pelvis = TABLE.d[(ROW[clip] * TABLE.w) * 4 + 5] * PELVIS[1] + TABLE.d[(ROW[clip] * TABLE.w) * 4 + 7];
  const on = S.map((l) => l.map((a, f) => { const b = l[(f + 1) % FRAMES], go = b.x - a.x, want = c.far ? -c.far / FRAMES : 0, slack = c.far ? c.far / FRAMES * .3 : .012; return abs(go - want) < slack && min(a.up, b.up) < .03; }));
  for (const l of on) for (let f = 0; f < FRAMES; f++) if (!l[f] && l[(f + FRAMES - 1) % FRAMES] && l[(f + 1) % FRAMES]) l[f] = true;
  const lift = on.map((l) => l.findIndex((v, f) => !v && l[(f + FRAMES - 1) % FRAMES]) / FRAMES), land = on.map((l) => l.findIndex((v, f) => v && !l[(f + FRAMES - 1) % FRAMES]) / FRAMES);
  const down = land.map((v, i) => S[i][Math.round(v * FRAMES) % FRAMES] || S[i][0]);
  k = { on, pace: (c.far || 1) / .97, lift, land, down, share: on[0].filter(Boolean).length / FRAMES, runs: c.far && on[0].some((v, f) => !v && !on[1][f]), upright: pelvis > .7 && S.every((l) => l.some((a) => a.up < .03)) && (!c.far || on.every((l) => l.some(Boolean))) }; known.set(clip, k); return k;
}

const A = new Float32Array(N), B = new Float32Array(N), SOLES = [{}, {}], SAT = { x: 0, y: 0, a: 0, drop: 0, legs: [0, 1].map(() => ({ x: 0, y: 0, z: 0, up: 0, p: 0, yaw: 0, on: false })) }, mix = (out, row, t) => { const w = TABLE.w * 4, i = (row + Math.floor(t * FRAMES)) * w, f = t * FRAMES - Math.floor(t * FRAMES); for (let k = 0; k < N; k++) out[k] = TABLE.d[i + k] + (TABLE.d[i + w + k] - TABLE.d[i + k]) * f; };
// turns some bones about a point: r is a 3 x 3 matrix, row by row
function swing(m, bones, r, [px, py, pz]) { for (const b of bones) { const o = b * 12; for (let k = 0; k < 4; k++) { const e = k === 3, x = m[o + k] - (e ? px : 0), y = m[o + 4 + k] - (e ? py : 0), z = m[o + 8 + k] - (e ? pz : 0); m[o + k] = r[0] * x + r[1] * y + r[2] * z + (e ? px : 0); m[o + 4 + k] = r[3] * x + r[4] * y + r[5] * z + (e ? py : 0); m[o + 8 + k] = r[6] * x + r[7] * y + r[8] * z + (e ? pz : 0); } } }
// a turn that tips what is upright towards (f, e), f forward and e to the right, by an angle
const tip = (f, e, by) => { const l = hypot(f, e) || 1, X = f / l, Z = e / l, s = sin(by), c = cos(by), k = 1 - c; return [1 - k * X * X, s * X, -k * X * Z, -s * X, c, -s * Z, -k * X * Z, s * Z, 1 - k * Z * Z]; };
const ALL = BONES.map((_, i) => i).filter((i) => !LEGS.has(i) || i === 11 || i === 14), EVERY = BONES.map((_, i) => i), TRUNK = ALL.filter((i) => i > 0 && !LEGS.has(i));
// a bone from joint J at P, pointing along (dx, dy, dz), with the hinge (hx, hy, hz) across it; `rest` is its direction when the figure stands straight
function aim(m, o, J, [px, py, pz], dx, dy, dz, hx, hy, hz, rx, ry) {
  // rest frame: along (rx, ry, 0), hinge (0, 0, 1), third (ry, -rx, 0). Now: along d, hinge h, third d x h
  const tx = dy * hz - dz * hy, ty = dz * hx - dx * hz, tz = dx * hy - dy * hx; m[o] = dx * rx + tx * ry; m[o + 1] = dx * ry - tx * rx; m[o + 2] = hx; m[o + 4] = dy * rx + ty * ry; m[o + 5] = dy * ry - ty * rx; m[o + 6] = hy; m[o + 8] = dz * rx + tz * ry; m[o + 9] = dz * ry - tz * rx; m[o + 10] = hz;
  m[o + 3] = px - (m[o] * J[0] + m[o + 1] * J[1] + m[o + 2] * J[2]); m[o + 7] = py - (m[o + 4] * J[0] + m[o + 5] * J[1] + m[o + 6] * J[2]); m[o + 11] = pz - (m[o + 8] * J[0] + m[o + 9] * J[1] + m[o + 10] * J[2]);
}

const SLIM = .035;      // m: how much less deep a simple figure is than the new people, from the hip to the back that leans on a bench
export class Footwork {
  constructor(people) { this.people = people; this.manners = new Manners(people); this.spare = []; }
  react(p, dt, me) { this.manners.react(p, dt, me); }
  // the nearest people get feet that hold; list is sorted by distance
  step(dt, list, me) {
    if (!(dt > 0)) return; if (this.people.frame % 20 === 0) this.manners.sit(list); let n = 0, sat = 0;
    // Keep the nearest walkers and every reserved seat. A dodge can use an empty seat row.
    let free;
    for (const p of list) {
      if (CLIPS[p.clip].seat) continue;
      const active = p.leap || p.feet?.aside || p.feet?.recover;
      if (active && n >= MOST && free === undefined) free = LIVE - min(SEATED, list.reduce((k, q) => k + (CLIPS[q.clip].seat ? 1 : 0), 0));
      if ((p.d < NEAR || active) && (n < MOST || active && n < free) && stands(p.clip).upright && (!p.blend || stands(p.was).upright)) { this.pose(p, dt); n++; } else if (n < MOST && this.shy(p, dt, me)) n++; else if (n < MOST && p.d < NEAR && p.tip && low(p.clip)) { this.base(p, p.live ||= this.spare.pop() || new Float32Array(N)); p.feet = null; this.slope(p, p.live); n++; } else if (p.live) this.rest(p); }
    // Whoever sits gets the height of their seat and their ground, also farther away than that, or they would drop when you walk up to them. In a crowd that
    // is SEATED of them, those in sight on your own floor first, then the rest of that floor: in a tall building the people above and below you are near as well
    for (let turn = 0; turn < 4; turn++) for (const p of list) { if (!CLIPS[p.clip].seat || (me && abs(p.z - me.z) > FLOOR ? 2 : 0) + (p.seen === false ? 1 : 0) !== turn) continue; if (sat < SEATED) { if (!this.shy(p, dt, me)) { this.base(p, p.live ||= this.spare.pop() || new Float32Array(N)); p.feet = null; } sat++; } else if (p.live) this.rest(p); }
  }
  rest(p) { this.spare.push(p.live); p.live = p.feet = null; p.stride = 1; }
  // Whoever sits and has you close by leans away and pulls their feet in, softly, and sits as before once you are gone. Nobody leaves their seat.
  shy(p, dt, me) {
    if (!me || p.d > 9 && !p.shrink || !low(p.clip) || CLIPS[p.clip].far || (p.blend > 0 && !low(p.was))) { p.shrink = 0; return false; }
    let x = p.x + p.ox - me.x, y = p.y + p.oy - me.y; const u = cos(me.a), v = sin(me.a), s = me.walk ? 0 : clamp(x * u + y * v, -BUMP.back, BUMP.front), d = hypot(x -= u * s, y -= v * s) || .01, go = max(0, (u * x + v * y) / d * me.v), want = me.ghost || abs(me.z - p.z) > 1.6 ? 0 : clamp((1.7 + min(1.5, go * .35) - d) / .9, 0, 1); p.shrink = (p.shrink || 0) + clamp(want - (p.shrink || 0), -dt * 1.3, dt * 3.2); if (p.shrink < .01 && !want) { p.shrink = 0; return false; }
    const m = p.live ||= this.spare.pop() || new Float32Array(N), k = ease(p.shrink), c = cos(p.a), n = sin(p.a); p.feet = null; this.base(p, m); this.slope(p, m); const at_ = (J, o) => [0, 4, 8].map((r) => m[o + r] * J[0] + m[o + r + 1] * J[1] + m[o + r + 2] * J[2] + m[o + r + 3]), hip = at_(SPINE, 12), neck = at_(joint('neck'), at('neck')); if (neck[1] - hip[1] < .28) return true;          // lying down: they only look
    const f = (x * c + y * n) / d, e = (x * n - y * c) / d; swing(m, TRUNK, tip(f * (f < 0 ? .5 : 1), e, .24 * k), hip);
    // feet on the ground in front of a seat go back under it
    for (const L of LEG) { const knee = at_(L.knee, L.shin), foot = at_(L.ankle, L.foot); if (knee[1] - foot[1] < .3 || foot[0] < hip[0] + .3) continue; const w = .60 * k, s = [L.shin / 12, L.foot / 12]; swing(m, s, tip(1, 0, w), knee); swing(m, [s[1]], tip(-1, 0, w * .75), at_(L.ankle, L.foot)); }
    return true;
  }
  // Whoever lies on a towel lies along the slope of the beach, head, hands and feet on the cloth. Getting down and up it comes and goes.
  slope(p, m) { if (!p.tip) return; const [f, e] = p.tip, k = p.blend > 0 && !low(p.was) ? 1 - p.blend * p.blend * (3 - 2 * p.blend) : 1; swing(m, EVERY, tip(f, -e, -atan2(hypot(f, e), 1) * k), [0, 0, 0]); }
  // the movement as the table has it, the last one still fading out
  base(p, m) { if (p.raised) p.raised[0] = p.raised[1] = 0; mix(A, ROW[p.clip], p.phase % 1); m.set(A); if (p.blend > 0) { mix(B, ROW[p.was], p.old % 1); const b = p.blend * p.blend * (3 - 2 * p.blend); for (let i = 0; i < N; i++) m[i] += (B[i] - m[i]) * b; } if (CLIPS[p.clip].seat && !(p.blend > 0)) this.settle(p, m); }
  // A seat has its height for everybody, however tall they are, and so has the ground before it: the body moves up or down as a whole, and the feet reach for the ground.
  // p.raised: how high that puts each sole, for world/person-seat.js, which sets the feet of the new people itself
  settle(p, m) {
    const h = p.height, up = SEAT / h - SEAT, { floors } = p.perch = perch(p, this.people.seats, (x, y, z) => this.below(x, y, z), p.perch); const slim = p.perch.leans ? SLIM : 0; for (let b = 0; b < BONES.length; b++) { m[b * 12 + 3] -= slim; m[b * 12 + 7] += up; }
    const c = cos(p.a), n = sin(p.a), { legs } = SAT, raised = p.raised ||= [0, 0]; SAT.a = p.a; SAT.drop = 0;
    LEG.forEach((L, i) => { const s = sole(m, L.foot, L.ankle, SOLES[i]), g = legs[i], hip = m[L.thigh + 4] * L.hip[0] + m[L.thigh + 5] * L.hip[1] + m[L.thigh + 6] * L.hip[2] + m[L.thigh + 7]; g.x = h * (c * s.x + n * s.z); g.y = h * (n * s.x - c * s.z); g.z = p.z; g.yaw = p.a + s.yaw; g.up = raised[i] = max(floors[i] / h, hip - DOWN - LOW - .11); });
    this.legs(p, SAT, m, h, c, n, 0, false);
  }
  // Bumped: the upper body goes along with the push, the arms fly out, the knees give, and after a second they stand as before
  recoil({ t, long, k }) {
    const u = t / long;
    return k * (u < .14 ? ease(u / .14) : (1 - ease((u - .14) / .86)) * (1 - .35 * sin(clamp((u - .45) / .55, 0, 1) * PI)));
  }
  reel(p, m, c, n, w) {
    const { x, y } = p.jolt, f = x * c + y * n, e = x * n - y * c; swing(m, ALL, tip(f, e, .20 * w), [0, .9, 0]); swing(m, TRUNK, tip(f, e, (p.clip.endsWith('Phone') ? .04 : .13) * w), [m[15], m[19] + SPINE[1], m[23]]);
    for (const [s, bones] of [[-1, [5, 6, 7]], [1, [8, 9, 10]]]) { const o = bones[0] * 12, J = JOINT[bones[0]], held = p.holds && p.holds !== 'pockets' && (s > 0 || p.role === 'dog'), q = [0, 4, 8].map((r) => m[o + r] * J[0] + m[o + r + 1] * J[1] + m[o + r + 2] * J[2] + m[o + r + 3]); swing(m, bones, tip(.25, -s, -(held ? .25 : .95 + .2 * s * e) * w), q); }
  }
  // the ground before a seat may lie much lower than the seat's own: the feet reach for it as far as legs go
  below(x, y, z) { const h = this.people.terrain.surface(x, y, z + .45); return h - z < .32 ? h : z; }
  ground(x, y, z) { const h = this.people.terrain.surface(x, y, z + .45); return abs(h - z) < .32 ? h : z; }

  pose(p, dt) {
    const h = p.height, X = p.x + p.ox, Y = p.y + p.oy, clip = CLIPS[p.clip], K = stands(p.clip); let F = p.feet; if (F && hypot(X - F.x, Y - F.y) > .5 + 9 * dt) F = null;
    if (!F) { p.live ||= this.spare.pop() || new Float32Array(N); F = p.feet = { ...body(X, Y, p.z, p.a + (p.veer || 0), cos(p.a) * p.v, sin(p.a) * p.v), last: p.n % 2, clip: p.clip, phase: p.phase }; }
    const a = p.a + (p.veer || 0); follow(F, X, Y, p.z, a, dt);
    const c = cos(a), n = sin(a), go = F.vx * c + F.vy * n, gait = !!clip.far && (go > .12 || p.v > .3);
    // slow walking is short steps, not slow big ones
    if (clip.far) { const usual = K.pace * h, to = K.runs ? 1 : clamp(sqrt(max(go, 0) / usual), .5, 1.2); p.stride = (p.stride || 1) + clamp(to - (p.stride || 1), -dt * 1.5, dt * 1.5); } else p.stride = .7;
    // off from standing: with the foot that is farther behind
    if (F.clip !== p.clip) { if (clip.far && !CLIPS[F.clip].far && F.legs) { const [l, r] = F.legs.map((g) => (g.x - X) * c + (g.y - Y) * n), i = abs(l - r) > .06 ? +(r < l) : 1 - F.last; p.phase = K.lift[i]; } if (clip.secs && F.legs) for (const g of F.legs) if (!g.on && !g.long) lift(g, .2); F.clip = p.clip; }
    const m = p.live, t = p.phase % 1; this.base(p, m);
    // lean into it, and turn the shoulders towards what they look at
    // A bump already tips the body. Fade out the ordinary lean for the same acceleration.
    const w = p.jolt ? this.recoil(p.jolt) : 0;
    { const f = (1 - w) * clamp((F.ax * c + F.ay * n) * .030, -.11, .13), e = (1 - w) * clamp((F.ax * n - F.ay * c) * .034, -.13, .13), y = clamp((p.look || 0) * .32, -.42, .42); if (abs(f) + abs(e) > .004) swing(m, ALL, [1, f, 0, -f, 1, -e, 0, e, 1], [0, .9, 0]); if (abs(y) > .01 && !p.clip.startsWith('strum')) swing(m, TRUNK, [cos(y), 0, sin(y), 0, 1, 0, -sin(y), 0, cos(y)], SPINE); if (p.jolt) this.reel(p, m, c, n, w); }
    const k = p.stride || 1, frame = Math.floor(t * FRAMES) % FRAMES; LEG.forEach((L, i) => { const s = sole(A, L.foot, L.ankle, SOLES[i]); s.stand = K.on[i][frame] || (!!clip.secs && max(0, s.up) < .04); });
    plan(F, { h, t, gait, period: gait ? clip.far * h * k / max(.3, go) : 0, k, leap: p.leap, person: p, distant: p.d >= NEAR, soles: SOLES, land: K.land, down: K.down, share: K.share, secs: clip.secs, spot: clip.spot, quiet: clip.secs && K.on.every((o) => o[frame]) }, dt, (x, y, z) => this.ground(x, y, z));
    if (F.balance && !p.jolt) for (const side of [-1, 1]) {
      const b = side < 0 ? 5 : 8, lift = abs(F.balance) - side * F.balance * .25;
      const pivot = (j) => { const v = JOINT[j]; return [0, 4, 8].map(k => { const o = j * 12 + k; return m[o] * v[0] + m[o + 1] * v[1] + m[o + 2] * v[2] + m[o + 3]; }); };
      swing(m, [b + 1, b + 2], tip(1, 0, -.85 * lift), pivot(b + 1));
      swing(m, [b, b + 1, b + 2], tip(.25, side, -lift), pivot(b));
    }
    this.legs(p, F, m, h, c, n, dt, gait, w);
  }
  // bends the legs so that the feet are where they belong
  legs(p, F, m, h, c, n, dt, gait, recoil = 0) {
    const X = F.x, Y = F.y, hop = F.rise || 0, T = F.legs.map((g, i) => { const L = LEG[i], dx = g.x - X, dy = g.y - Y, o = L.thigh, J = L.hip; return { x: (c * dx + n * dy) / h, z: (n * dx - c * dy) / h, y: (g.z - p.z) / h + g.up, d: wrap(g.yaw - F.a), hx: m[o] * J[0] + m[o + 1] * J[1] + m[o + 2] * J[2] + m[o + 3], hy: m[o + 4] * J[0] + m[o + 5] * J[1] + m[o + 6] * J[2] + m[o + 7], hz: m[o + 8] * J[0] + m[o + 9] * J[1] + m[o + 10] * J[2] + m[o + 11] }; });
    const ankle = (t, tilt) => { const r = tilt > 0 ? HEEL : BALL, b = r - r * cos(tilt) - LOW * sin(tilt); t.ax = t.x + cos(t.d) * b; t.az = t.z - sin(t.d) * b; t.ay = t.y + LOW * cos(tilt) - r * sin(tilt); return hypot(t.ax - t.hx, t.az - t.hz); };
    // Bending the knees to catch a bump also helps reach the planted
    // foot. Use the deeper bend for both.
    let need = .045 * recoil; F.legs.forEach((g, i) => { const t = T[i], r = ankle(t, g.p); if (g.on) need = max(need, t.hy + hop - t.ay - sqrt(max(.05, REACH * REACH - r * r))); }); need = min(need, .10); F.drop += (need - F.drop) * min(1, dt * (need > F.drop ? 22 : 8)); const move = hop - F.drop;
    for (let b = 0; b < BONES.length; b++) m[b * 12 + 7] += move;
    F.legs.forEach((g, i) => {
      const t = T[i], L = LEG[i]; t.hy += move; let r = ankle(t, g.p), tilt = g.p;
      // too far for the leg: the heel comes up, and if that is not enough, the foot has to go
      if (g.on) { while (hypot(r, t.hy - t.ay) > REACH && tilt > -1.05) { tilt -= .07; r = ankle(t, tilt); } const over = hypot(r, t.hy - t.ay) - REACH; if (over > .05 || over > .012 && F.legs[1 - i].on) lift(g, .18); g.p = gait ? g.p : tilt; }
      let dx = t.ax - t.hx, dy = t.ay - t.hy, dz = t.az - t.hz, d = hypot(dx, dy, dz) || 1; const D = clamp(d, .3, REACH); dx /= d; dy /= d; dz /= d;
      const o = L.thigh; let zx = m[o + 2], zy = m[o + 6], zz = m[o + 10], e = zx * dx + zy * dy + zz * dz; zx -= e * dx; zy -= e * dy; zz -= e * dz; e = hypot(zx, zy, zz) || 1; zx /= e; zy /= e; zz /= e;       // the knee is a hinge, as the movement has it
      const fx = dy * zz - dz * zy, fy = dz * zx - dx * zz, fz = dx * zy - dy * zx, along = (UP * UP - DOWN * DOWN + D * D) / (2 * D), out = -sqrt(max(0, UP * UP - along * along)), kx = t.hx + dx * along + fx * out, ky = t.hy + dy * along + fy * out, kz = t.hz + dz * along + fz * out;
      const ex = t.hx + dx * D, ey = t.hy + dy * D, ez = t.hz + dz * D, J = L.hip, U = L.knee, V = L.ankle; aim(m, L.thigh, J, [t.hx, t.hy, t.hz], (kx - t.hx) / UP, (ky - t.hy) / UP, (kz - t.hz) / UP, zx, zy, zz, (U[0] - J[0]) / UP, (U[1] - J[1]) / UP); aim(m, L.shin, U, [kx, ky, kz], (ex - kx) / DOWN, (ey - ky) / DOWN, (ez - kz) / DOWN, zx, zy, zz, (V[0] - U[0]) / DOWN, (V[1] - U[1]) / DOWN);
      const f = L.foot, C = cos(t.d), S = sin(t.d), P = cos(tilt), G = sin(tilt); m[f] = C * P; m[f + 1] = -C * G; m[f + 2] = S; m[f + 4] = G; m[f + 5] = P; m[f + 6] = 0; m[f + 8] = -S * P; m[f + 9] = S * G; m[f + 10] = C; m[f + 3] = ex - (m[f] * V[0] + m[f + 1] * V[1] + m[f + 2] * V[2]); m[f + 7] = ey - (m[f + 4] * V[0] + m[f + 5] * V[1]); m[f + 11] = ez - (m[f + 8] * V[0] + m[f + 9] * V[1] + m[f + 10] * V[2]);
    });
  }
}
