// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6.
// Everything people do besides walking, running and standing around, for the new people: life/gait.js has it as a table for a simpler body
// with 17 bones, and here that table is read for their 35 joints. So a new movement in gait.js works for everybody at once.
// The table looks along +x with the right hand at +z; the new people look along +z with the left hand at +x.
import { BONES, CLIPS, FRAMES, JOINT, ROW } from '../life/gait.js';
import { TABLE } from './figures.js';
import { ARMS, CHEST, HEAD, LEGS, NECK, PELVIS, SPINE, times, turn } from './person-rig.js';
const { hypot, min, max } = Math, N = BONES.length * 12, bone = (n) => BONES.indexOf(n);

// What the rest of the body does by itself, and what comes from the table: R and L an arm, H the head. Whatever is named in neither list
// comes from the table altogether, such as sitting.
const OWN = new Set(['stand', 'standPockets', 'walk', 'brisk', 'slow', 'jog', 'trot', 'easy', 'neat', 'broad', 'easyPockets', 'walkPockets', 'jogSpot']);
const PARTS = { walkPhone: 'RH', standPhone: 'RH', walkUmbrella: 'R', slowUmbrella: 'R', standUmbrella: 'R', trotUmbrella: 'R', jogUmbrella: 'R', jogSpotUmbrella: 'R', walkCup: 'R', standCup: 'R', walkCarry: 'L', walkLead: 'L', standLead: 'L', slowCane: 'R', walkPush: 'LR', slowPush: 'LR', standPush: 'LR', talk: 'LRH', talkMore: 'LRH', listen: 'H', wave: 'RH', shoo: 'LRH', guard: 'LRH', chase: 'LRH' };
export const parts = (clip) => PARTS[clip] || '', whole = (clip) => !OWN.has(clip) && !PARTS[clip];

// The pose of somebody as the table has it: twelve numbers a bone, as in life/footwork.js, which has set the feet of whoever is near
const A = new Float32Array(N), row = (out, clip, t, k) => { const w = TABLE.w * 4, f = (t % 1 + 1) % 1 * FRAMES, i = (ROW[clip] + Math.floor(f)) * w, s = f % 1; for (let n = 0; n < N; n++) { const v = TABLE.d[i + n] + (TABLE.d[i + w + n] - TABLE.d[i + n]) * s; out[n] = k < 1 ? out[n] * (1 - k) + v * k : v; } };
export function base(p) { if (p.live) return p.live; row(A, p.clip, p.phase, 1); if (p.blend > 0 && p.was) row(A, p.was, p.old, p.blend * p.blend * (3 - 2 * p.blend)); return A; }

// a bone's turn as a quaternion of the new people
function read(m, j, out) {
  const o = j * 12, a = m[o], b = m[o + 1], c = m[o + 2], d = m[o + 4], e = m[o + 5], f = m[o + 6], g = m[o + 8], h = m[o + 9], i = m[o + 10], t = a + e + i; let x, y, z, w;
  if (t > 0) { w = 1 + t; x = h - f; y = c - g; z = d - b; } else if (a > e && a > i) { x = 1 + a - e - i; w = h - f; y = b + d; z = c + g; } else if (e > i) { y = 1 + e - a - i; w = c - g; x = b + d; z = f + h; } else { z = 1 + i - a - e; w = d - b; x = c + g; y = f + h; }
  const l = 1 / hypot(x, y, z, w); out[0] = -z * l; out[1] = y * l; out[2] = x * l; out[3] = w * l; return out;
}
const spot = (m, j, [x, y, z], out) => { const o = j * 12; out[0] = -(m[o + 8] * x + m[o + 9] * y + m[o + 10] * z + m[o + 11]); out[1] = m[o + 4] * x + m[o + 5] * y + m[o + 6] * z + m[o + 7]; out[2] = m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3]; return out; };
const back = (q, i = 0) => [-q[i], -q[i + 1], -q[i + 2], q[i + 3]], lean = (a, b) => { const l = hypot(...a) * hypot(...b), q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], l + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]], n = 1 / hypot(...q); return q.map((v) => v * n); };

// How each joint is turned where the table's figure stands straight with its arms down. The arms hang as this person lets them hang.
const known = new WeakMap(), way = (a, b) => [-(b[2] - a[2]), b[1] - a[1], b[0] - a[0]];
function rest(R) {
  let r = known.get(R); if (r) return r; r = Array.from({ length: 35 }, () => [0, 0, 0, 1]); const q = R.idle.q, J = R.joint, chest = back(q, CHEST * 4), dir = (j, k) => J[k].map((v, i) => v - J[j][i]);
  ARMS.forEach((g, i) => { const s = i ? 'R' : 'L', up = bone('arm' + s); let fix = [0, 0, 0, 1];
    for (let j = g; j < g + 10; j++) { const now = times(chest, 0, q, j * 4), k = j - g; if (k === 1 || k === 2) fix = lean(turn(now, 0, dir(j, j + 1)), way(JOINT[up + k - 1], JOINT[up + k])); r[j] = times(fix, 0, now, 0); if (!k) fix = [0, 0, 0, 1]; } });
  LEGS.forEach((g, i) => { const b = bone('thigh' + (i ? 'R' : 'L')); for (const k of [0, 1]) r[g + k] = lean(dir(g + k, g + k + 1), way(JOINT[b + k], JOINT[b + k + 1])); });
  // where a foot touches the ground: its heel, its ball, and the back of the heel when somebody lies on theirs
  r.under = LEGS.map((_, i) => [...R.foot[i], [0, .035 - R.low[i], -.09]]); known.set(R, r); return r;
}
const q_ = [], c_ = [], d_ = [], put = (Q, j, q) => { for (let k = 0; k < 4; k++) Q[j * 4 + k] = q[k]; };
const LIMB = (s) => [bone('arm' + s), bone('fore' + s), bone('hand' + s)], ARM = [LIMB('L'), LIMB('R')], LEG = ['L', 'R'].map((s) => [bone('thigh' + s), bone('shin' + s), bone('foot' + s)]);

// The whole body. Q: the turns of all joints, at: where the hips and the lower back are, feet: where the ankles belong and how they are turned.
// Says how high the table has the joint of the hip
export function body(R, m, Q, at, feet) {
  const r = rest(R), J = R.joint, set = (j, b) => put(Q, j, times(read(m, b, q_), 0, r[j], 0, d_));
  set(PELVIS, 0); set(SPINE, 1); set(CHEST, 2); for (let k = 0; k < 4; k++) q_[k] = Q[SPINE * 4 + k] + Q[CHEST * 4 + k] * (Q[SPINE * 4] * Q[CHEST * 4] + Q[SPINE * 4 + 1] * Q[CHEST * 4 + 1] + Q[SPINE * 4 + 2] * Q[CHEST * 4 + 2] + Q[SPINE * 4 + 3] * Q[CHEST * 4 + 3] < 0 ? -1 : 1); { const l = 1 / hypot(...q_); put(Q, 2, q_.map((v) => v * l)); }
  set(NECK, 3); set(HEAD, 4); set(HEAD + 1, 4);
  ARMS.forEach((g, i) => { set(g, 2); for (let k = 1; k < 10; k++) set(g + k, ARM[i][min(k, 3) - 1]); });
  LEGS.forEach((g, i) => { set(g, LEG[i][0]); set(g + 1, LEG[i][1]); set(g + 2, LEG[i][2]); set(g + 3, LEG[i][2]); });
  // The hips are as high as the table has them, for legs as long as these. On a seat person-seat.js puts them where the skin meets the wood
  const hip = spot(m, 0, [0, .92, 0], c_), k = J[LEGS[0]][1] / .92, high = hip[1]; at[0] = hip[0]; at[1] = hip[1] * k; at[2] = hip[2]; turn(Q, PELVIS * 4, J[SPINE].map((v, n) => v - J[PELVIS][n]), d_); at[3] = d_[0]; at[4] = d_[1]; at[5] = d_[2];
  // and a sole touches the ground where the table's sole does, or the back of the heel when somebody lies on theirs
  LEGS.forEach((g, i) => { const f = LEG[i][2], a = spot(m, f, JOINT[f], feet[i]), [x, , z] = JOINT[f], o = f * 12, sole = m[o + 6] * z + m[o + 7], old = sole + min(m[o + 4] * (x - .06), m[o + 4] * (x + .13)); let now = 9; for (const p of r.under[i]) now = min(now, a[1] + turn(Q, (g + 2) * 4, p, c_)[1]); a[3] = max(0, 1 - max(0, old) / .5); a[1] += old - now; }); return high;
}
// Only an arm (side 0 the left one, 1 the right one) or the head, on whatever the chest does. k: how much
export function part(R, m, Q, what, k) {
  const r = rest(R), chest = back(read(m, 2, q_)), one = (j, b) => { const q = times(Q, CHEST * 4, times(times(chest, 0, read(m, b, q_), 0), 0, r[j], 0, d_), 0), o = j * 4, s = Q[o] * q[0] + Q[o + 1] * q[1] + Q[o + 2] * q[2] + Q[o + 3] * q[3] < 0 ? -k : k; for (let n = 0; n < 4; n++) q[n] = Q[o + n] * (1 - k) + q[n] * s; const l = 1 / hypot(...q); put(Q, j, q.map((v) => v * l)); };
  if (what === 'H') { one(NECK, 3); one(HEAD, 4); one(HEAD + 1, 4); } else { const i = what === 'R' ? 1 : 0, g = ARMS[i]; one(g, 2); for (let n = 1; n < 10; n++) one(g + n, ARM[i][min(n, 3) - 1]); }
}
// Where the table has a wrist: on the ground plan of the whole body, or, for an arm alone, as seen from the chest. So hands meet whatever the
// game puts there, a ball, a guitar or lunch, also where somebody's arms are shorter.
export function wrist(R, m, i, all, Q, P, out) {
  const h = ARM[i][2], p = spot(m, h, JOINT[h], out); if (all) return p; const c = spot(m, 2, JOINT[2], c_), J = JOINT[2], K = R.joint[CHEST], v = turn(back(read(m, 2, q_)), 0, [p[0] - c[0], p[1] - c[1], p[2] - c[2]], d_);
  turn(Q, CHEST * 4, [v[0] - J[2] - K[0], v[1] + J[1] - K[1], v[2] + J[0] - K[2]], out); for (let k = 0; k < 3; k++) out[k] += P[CHEST][k]; return out;
}
