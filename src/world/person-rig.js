// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The skeleton of the new people, read back out of their movements. A file holds 35 loose turns and shifts for each picture and no joints.
// Two bones that hang together share one point that stays in place for both, so the joints can be found again, to a tenth of a millimetre.
// With them a movement can be changed: longer strides, a foot that stays where it stands, or the run of somebody else.
// They look along +z, y is up, their left hand is at +x.
import { whole } from '../core/bits.js';

const { hypot, atan2, sin, cos, min, max, abs, round } = Math;
export const BONES = 35, PELVIS = 0, SPINE = 1, CHEST = 3, NECK = 4, HEAD = 5, ARMS = [7, 21], LEGS = [17, 31];      // left, right. A leg is thigh, calf, foot, toes; an arm collarbone, upper arm, forearm, hand, fingers
export const PARENT = [-1, -1, 1, 2, 3, 4, 5, 3, 7, 8, 9, 10, 11, 10, 13, 10, 15, 0, 17, 18, 19, 3, 21, 22, 23, 24, 25, 24, 27, 24, 29, 0, 31, 32, 33];
const HINGE = { 9: [8, 10], 23: [22, 24], 18: [17, 19], 32: [31, 33] };      // a hinge says nothing about where along its axis it sits: halfway between its neighbours
// Where the left thumb, first finger and the other three begin and bend, seen from the wrist, on all bodies alike. Some movements hardly move the
// fingers and say too little about that, so a joint that comes out further than 2.5 cm from here is not believed: two of the children had some 30 cm away.
const HAND = [[.001, -.018, .037], [-.001, -.038, .054], [.047, -.062, .051], [.060, -.088, .060], [.055, -.066, .029], [.068, -.099, .039]];
const HEELBONE = -.05, AHEAD = [0, 0, 1], ACROSS = [1, 0, 0];

export function turn(q, i, [x, y, z], out = []) {      // a point, turned by the i-th quaternion
  const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x);
  out[0] = x + w * u + b * t - c * v; out[1] = y + w * v + c * u - a * t; out[2] = z + w * t + a * v - b * u; return out;
}
function matrix(d, o) {
  const s = 1 / hypot(d[o], d[o + 1], d[o + 2], d[o + 3]), x = d[o] * s, y = d[o + 1] * s, z = d[o + 2] * s, w = d[o + 3] * s;
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}
// The point that bones j and k share in every picture of these movements, or as near as it gets to `near` where they don't say
function shared(tracks, j, k, near, pull, next = near) {
  const { at, gap } = meet(tracks, j, k, near, pull); return gap < .005 ? at : meet(tracks, j, k, next, 1e-5, true).at;
}
// next: the joint of the bone it hangs on, for the files below
// loose: the file holds the two bones a little apart, always by the same way, as those of the girls do. Then only their turning says where they meet
function meet(tracks, j, k, near, pull, loose) {
  const A = [pull, 0, 0, 0, pull, 0, 0, 0, pull], b = near.map((v) => v * pull), M = new Array(9).fill(0), m = [0, 0, 0], rows = []; let n = 0; for (const t of tracks) n += t.frames;
  for (const { data, frames } of tracks) for (let f = 0; f < frames; f++) {
    // seen from the bone k: how j is turned, and how far it lies away
    const o = f * 245, J = matrix(data, o + 7 * j + 3), K = matrix(data, o + 7 * k + 3), d = [0, 1, 2].map((x) => (data[o + 7 * j + x] - data[o + 7 * k + x]) / 16000);
    for (let r = 0; r < 3; r++) { const v = [0, 1, 2].map((x) => K[r] * J[x] + K[3 + r] * J[3 + x] + K[6 + r] * J[6 + x] - (x === r)), e = K[r] * d[0] + K[3 + r] * d[1] + K[6 + r] * d[2]; rows.push([v, e, r]); m[r] += e / n; for (let x = 0; x < 3; x++) M[3 * r + x] += v[x] / n; }
  }
  for (const [u, w, r] of rows) { const v = loose ? u.map((q, x) => q - M[3 * r + x]) : u, e = loose ? w - m[r] : w; for (let x = 0; x < 3; x++) { b[x] -= v[x] * e / n; for (let y = 0; y < 3; y++) A[3 * x + y] += v[x] * v[y] / n; } }
  const det = (a, p, q) => a[0] * (p[1] * q[2] - p[2] * q[1]) - a[1] * (p[0] * q[2] - p[2] * q[0]) + a[2] * (p[0] * q[1] - p[1] * q[0]), [X, Y, Z] = [0, 1, 2].map((i) => [A[i], A[3 + i], A[6 + i]]), D = det(X, Y, Z);
  const at = [det(b, Y, Z) / D, det(X, b, Z) / D, det(X, Y, b) / D]; let gap = 0; for (const [v, e] of rows) gap += (v[0] * at[0] + v[1] * at[1] + v[2] * at[2] + e) ** 2 / n; return { at, gap: Math.sqrt(gap) };
}

// One movement: the turns of all bones as unit quaternions, and where the hips and the lower back are. `rounds`: how often the same two steps repeat in it.
function track({ data, frames, ticks, speed }, joint, rounds) {
  const q = new Float32Array(frames * BONES * 4), at = new Float32Array(frames * 6), p = [];
  for (let f = 0; f < frames; f++) {
    for (let j = 0; j < BONES; j++) { const o = f * 245 + j * 7 + 3, i = (f * BONES + j) * 4, before = f ? i - BONES * 4 : i; let s = 1 / hypot(data[o], data[o + 1], data[o + 2], data[o + 3]); if (f && data[o] * q[before] + data[o + 1] * q[before + 1] + data[o + 2] * q[before + 2] + data[o + 3] * q[before + 3] < 0) s = -s; for (let k = 0; k < 4; k++) q[i + k] = data[o + k] * s; }
    for (const [n, j, point] of [[0, PELVIS, joint[PELVIS]], [3, SPINE, joint[SPINE]]]) { turn(q, (f * BONES + j) * 4, point, p); for (let k = 0; k < 3; k++) at[f * 6 + n + k] = p[k] + data[f * 245 + j * 7 + k] / 16000; }
    for (let k = 0; k < 3; k++) at[f * 6 + 3 + k] -= at[f * 6 + k];
  }
  return { q, at, frames, rounds, secs: ticks / 30, speed, near: rounds === 5 ? .045 : .03 };
}
// A foot rolls over its heel while the toes are up and over the ball while they are down. From that point of the real foot: where it would stand
// flat, how high it is lifted, how far its toes are up, and which way it points. x is forward, z to the right.
const touch = (rig, side, p) => rig.foot[side][+(p <= 0)], a_ = [], b_ = [];
export function sole(rig, side, ankle, q, i, out) {
  // Which way it points is read across the foot, not along it: in the swing of a run the toes hang straight down, and what points down points nowhere
  const l = turn(q, i, ACROSS, b_), yaw = atan2(-l[2], l[0]), c = cos(yaw), s = sin(yaw), d = turn(q, i, AHEAD, a_), p = atan2(d[1], d[0] * s + d[2] * c), t = touch(rig, side, p), at = turn(q, i, t, b_);
  out.x = ankle[2] + at[2] - (c * t[2] - s * t[0]); out.z = -(ankle[0] + at[0] - (c * t[0] + s * t[2])); out.up = ankle[1] + at[1] - rig.low[side] - t[1]; out.p = p; out.yaw = yaw; return out;
}
// and back: where the ankle is when the foot stands like that, turned by the quaternion q
export function over(rig, side, x, z, up, p, yaw, q, out) { const t = touch(rig, side, p), c = cos(yaw), s = sin(yaw), at = turn(q, 0, t, b_); out[0] = -z + c * t[0] + s * t[2] - at[0]; out[1] = up + rig.low[side] + t[1] - at[1]; out[2] = x + c * t[2] - s * t[0] - at[2]; return out; }

// The hips of a file jump by some centimetres where a foot was measured to have slipped. A body has weight: to the side it sways once in two
// steps, forward twice, and up and down it needs four waves at most.
function steady(t, n) { for (const [k, waves] of [[0, [0, 1]], [1, [0, 1, 2, 3, 4]], [2, [0, 2]]]) { const to = new Float32Array(n); for (const w of waves) { let c = 0, s = 0; for (let f = 0; f < n; f++) { const v = t.at[f * 6 + k], a = 2 * Math.PI * w * f / n; c += v * cos(a); s += v * sin(a); } for (let f = 0; f < n; f++) { const a = 2 * Math.PI * w * f / n; to[f] += (c * cos(a) + s * sin(a)) * (w ? 2 : 1) / n; } } for (let f = 0; f < t.frames; f++) t.at[f * 6 + k] = to[f % n]; } }
// When does each foot stand in a walk or a run, and how far do two steps go? Measured, like stands() in life/footwork.js
function gait(rig, t, speed) {
  const n = round(t.frames / t.rounds), far = speed * t.secs / t.rounds; steady(t, n); const S = LEGS.map((g, side) => Array.from({ length: n }, (_, f) => { const a = ankle(rig, t, f, side); return sole(rig, side, a, t.q, (f * BONES + g + 2) * 4, {}); }));
  // A foot that stands goes straight back, as fast as the body goes forward. The line that most pictures of a low foot lie on says where it
  // stands; the stretch around it that keeps close to that line says from when to when.
  const stand = S.map((l) => {
    const line = l.map((a, f) => a.x + f / n * far), off = (f, c) => { const d = line[f] - c; return d - round(d / far) * far; }, low = l.map((a, f) => [f, a.up]).filter((v) => v[1] < .02).map((v) => v[0]);
    let best = [], all = []; for (const g of low) { const near = low.filter((f) => abs(off(f, line[g])) < .02); if (near.length > best.length) { best = near; all = line[g]; } }
    let c = all, z = 0; for (const f of best) { c += off(f, all) / best.length; z += l[f].z / best.length; }
    const on = l.map((a, f) => a.up < t.near && abs(off(f, c)) < .035), mid = best.find((f) => best.includes((f + round(n * .1)) % n) && on[f]) ?? best[0]; let from = 0, to = 0; while (from < n && on[(mid - from - 1 + 2 * n) % n]) from++; while (to < n && on[(mid + to + 1) % n]) to++;
    // a foot that has begun to go forward doesn't stand any more, however low it still is
    const gone = (f) => abs(off((f + n) % n, c)) > .018; while (to > 0 && gone((mid + to) % n)) to--; while (from > 0 && gone(mid - from)) from--;
    const s = (mid - from + n) % n, x = c - s / n * far; return { s, share: (from + to + 1) / n, x: x - round((x - .3) / far) * far, z };
  }), share = (stand[0].share + stand[1].share) / 2;
  Object.assign(t, { far, n, start: stand[0].s / n, share, land: [0, ((stand[1].s - stand[0].s) / n % 1 + 1) % 1], down: stand }); t.mean = mean(t); return t;
}
export function ankle(rig, t, f, side) { const g = LEGS[side], J = rig.joint, o = f * BONES * 4, p = [t.at[f * 6], t.at[f * 6 + 1], t.at[f * 6 + 2]]; for (const [bone, a, b] of [[0, 0, g], [g, g, g + 1], [g + 1, g + 1, g + 2]]) { const v = turn(t.q, o + bone * 4, [J[b][0] - J[a][0], J[b][1] - J[a][1], J[b][2] - J[a][2]]); for (let k = 0; k < 3; k++) p[k] += v[k]; } return p; }
// the middle of a movement: longer strides are farther away from it
function mean(t) { const m = new Float32Array(BONES * 4); for (let i = 0; i < t.q.length; i++) m[i % m.length] += t.q[i]; for (let j = 0; j < m.length; j += 4) { const l = 1 / hypot(m[j], m[j + 1], m[j + 2], m[j + 3]); for (let k = 0; k < 4; k++) m[j + k] *= l; } return m; }

const known = new WeakMap();
// motion: a decoded file of person-library.js. person: their line in catalog.json
export function rig(motion, person) { return known.get(motion) || whole(buildRig(motion, person)); }

// Stop between joints on a phone. Only the finished skeleton is shared with the poses.
export function* buildRig(motion, person) {
  const all = [motion.move, motion.idle, motion.walk].filter(Boolean), joint = Array.from({ length: BONES }, () => [0, 0, 0]);
  for (let j = 0; j < BONES; j++) if (PARENT[j] >= 0 && !HINGE[j]) {
    joint[j] = shared(all, j, PARENT[j], j === 6 ? joint[5] : [0, 0, 0], j === 6 ? 1e-3 : 1e-8, joint[PARENT[j]]);
    yield;
  }
  for (const j in HINGE) {
    const [a, b] = HINGE[j].map((k) => joint[k]); joint[j] = shared(all, +j, PARENT[j], a.map((v, k) => (v + b[k]) / 2), 1e-5);
    yield;
  }
  for (const [i, g] of ARMS.entries()) for (const [n, o] of HAND.entries()) {
    const j = g + 4 + n, near = o.map((v, k) => joint[g + 3][k] + (i && !k ? -v : v)), at = shared(all, j, PARENT[j], near, 1e-5); joint[j] = far(at, near) < .025 ? at : near;
    yield;
  }
  joint[PELVIS] = joint[17].map((v, k) => (v + joint[31][k]) / 2); joint[SPINE] = joint[2].slice();
  const R = { joint, low: LEGS.map((g) => joint[g + 2][1]), foot: LEGS.map((g) => [[0, -joint[g + 2][1], HEELBONE], joint[g + 3].map((v, k) => v - joint[g + 2][k])]), long: LEGS.map((g) => [far(joint[g], joint[g + 1]), far(joint[g + 1], joint[g + 2])]) };
  const main = gait(R, track(motion.move, joint, person.run ? 5 : 3), person.speed), idle = track(motion.idle, joint, 1); idle.stand = LEGS.map((g, side) => sole(R, side, ankle(R, idle, 0, side), idle.q, (g + 2) * 4, {}));
  Object.assign(R, { idle, walk: person.run ? gait(R, track(motion.walk, joint, 1), motion.walk.speed) : main, run: person.run ? main : null }); known.set(motion, R); return R;
}
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// The run of somebody else, for whoever has none of their own. Everybody of the same sex has the same way of standing around: where two
// people differ in it, their bones only rest differently, and that is all there is to change. The height of the hips goes by the legs.
export function borrow(R, from) {
  if (R.run || !from?.run || R.idle.frames !== from.idle.frames) return R.run; const t = from.run, q = new Float32Array(t.q.length), at = t.at.slice(), k = R.joint[PELVIS][1] / from.joint[PELVIS][1];
  for (let j = 0; j < BONES; j++) { const a = from.idle.q, b = R.idle.q, o = j * 4, d = times([-a[o], -a[o + 1], -a[o + 2], a[o + 3]], 0, b, o); for (let f = 0; f < t.frames; f++) { const i = (f * BONES + j) * 4, v = times(t.q, i, d, 0); for (let n = 0; n < 4; n++) q[i + n] = v[n]; } }
  for (let i = 0; i < at.length; i++) at[i] *= k; return R.run = gait(R, { q, at, frames: t.frames, rounds: t.rounds, secs: t.secs, near: t.near }, t.far * k / t.secs * t.rounds);
}
export function times(a, i, b, j, out = []) {
  const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3], X = b[j], Y = b[j + 1], Z = b[j + 2], W = b[j + 3];
  out[0] = w * X + x * W + y * Z - z * Y; out[1] = w * Y - x * Z + y * W + z * X; out[2] = w * Z + x * Y - y * X + z * W; out[3] = w * W - x * X - y * Y - z * Z; return out;
}
