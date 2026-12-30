// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6.
// How the new people sit on something. Four things have to meet: the seat, the skin of hips and thighs, the soles and the ground. The seat and
// the ground come from what is there (life/perch.js), and the skin is measured on each body, once, in the pose it sits in. The hips
// are as high as that makes them, and the legs go from there to the ground as legs do: the thighs slope as far as the front of the seat lets
// them, whoever is still too short for the seat lifts the heels, and on a high stool the feet hang.
import { CLIPS, FLESH, SEAT } from '../life/gait.js';
import { LEGS, PELVIS, SPINE, over, sole, times } from './person-rig.js';
const { sin, cos, min, max, asin, acos } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = (t) => t * t * (3 - 2 * t);
const SOFT = .012, EDGE = .022, HEEL = .075, ROOM = .16, NEARER = .07, CALF = .055, PALM = .035, GIVE = .03, WOOD = .095;      // m: how far a body gives way on a seat, and at its front edge; how far somebody lifts their heels to reach the ground, and moves forward to have room for their back; how far back somebody thinner than usual moves to lean on it, and how thick a calf is behind the shin, which has no room in the seat; how high a wrist lies over a thigh, and from how far above that it slows down; how high it lies over a table
const FLAT = { floors: [0, 0], front: .22, fall: 0 }, USUAL = { under: FLESH + SOFT, thin: 0, rear: 0, straight: 0, over: .07 }, TABLE_FOOT = .388, e_ = [], f_ = [], g_ = [], S = {};

// how much of the pose is sitting on a seat, 0 to 1
export const seated = (p) => { const now = !!CLIPS[p.clip]?.seat, was = p.blend > 0 ? !!CLIPS[p.was]?.seat : now; return now === was ? +now : now ? 1 - ease(p.blend) : ease(p.blend); };
const roll = (by) => { e_[0] = sin(by / 2); e_[1] = e_[2] = 0; e_[3] = cos(by / 2); return e_; }, yawed = (by) => { e_[1] = sin(by / 2); e_[0] = e_[2] = 0; e_[3] = cos(by / 2); return e_; };

// The feet of somebody near you are on the ground already (p.live, life/footwork.js): p.raised says how high, and only what is more than that is a foot in the air.
// Whoever leans back or forwards has the hips turned, and gives way less: `soft`
const leaning = (clip) => /^sit(Back|Forward)/.test(clip);
// Q, at, feet: as body() of person-table.js left them, for a height of 1. hip: how high the table has the joint of the hip. Says how much higher
// the lap is than in the table, for the hands that lie in it.
export function settle(R, s, p, Q, at, feet, hip) {
  const w = seated(p); if (!w) return 0; const soft = leaning(p.clip) ? SOFT : 0, h = p.height, { floors, front, fall, back, upright, leans } = s.perch || FLAT, { under, thin, rear, straight } = s.flesh || USUAL, away = back ? clamp((upright ? straight : rear) - (back - (leans ? .009 : .01)) / h, leans ? -NEARER : 0, ROOM) : 0, high = SEAT / h + under - SOFT + soft; let ahead = 0;
  LEGS.forEach((g, i) => {
    const [U, L] = R.long[i], ground = floors[i] / h, f = feet[i], j = g + 2, need = high - ground - R.low[i] - L, slip = max(away, front / h + CALF - U, leans ? -NEARER : clamp(need / .1, 0, 1) * min(.09, front * .36)), slope = clamp(asin(clamp(need / U, -1, 1)), 0, min(asin(clamp((thin + EDGE + fall / h) / (front / h - slip), 0, .5)), .22 + fall * 3));
    const left = need - U * sin(slope), lift = clamp(left, 0, HEEL), hang = max(0, left - HEEL), lean = left < 0 ? acos(clamp(1 + left / L, .8, 1)) : 0, o = sole(R, i, f, Q, j * 4, S), tuck = min(0, f[2] - TABLE_FOOT * U / .43), ball = R.foot[i][1];
    // the foot: flat, on its ball with the heel up, or hanging with the toes a little down
    const tilt = -asin(clamp(lift / ball[2], 0, .7)) * (hang > .02 ? .5 : 1), up = ground + (hang > .02 ? hang + lift * .5 : hang) + max(0, o.up - (p.live && p.raised ? p.raised[i] : 0) - .012), by = o.p - tilt; times(yawed(-o.yaw), 0, Q, j * 4, f_); times(roll(by), 0, f_, 0, g_); times(yawed(o.yaw), 0, g_, 0, f_);
    over(R, i, slip + U * cos(slope) + L * sin(lean) + tuck, o.z, up, tilt, o.yaw, f_, g_); for (let k = 0; k < 3; k++) f[k] = mix(f[k], g_[k], w); f[3] = mix(f[3], 1, w); if (w === 1) for (let k = 0; k < 4; k++) Q[j * 4 + k] = f_[k]; ahead += slip / 2;
  });
  at[1] = mix(at[1], high, w); at[2] += s.ahead = ahead * w; return (high - soft - hip) * w;
}

// A hand of somebody who sits lies on the thigh and never in it or beside it in the seat, and at a table on that, for there is no room for both below it: how high a wrist has to be at least, softly. hip, knee: that leg
export function onLap(s, p, y, z, hip, knee) {
  const w = seated(p); if (!w) return y; const least = max(hip[1] + (knee[1] - hip[1]) / max(.1, knee[2] - hip[2]) * max(0, z - hip[2]) + (s.flesh || USUAL).over + PALM, s.perch?.table ? s.perch.table / p.height + WOOD : 0), d = y - least; return y + w * (d > GIVE ? 0 : d < -GIVE ? -d : (d + GIVE) ** 2 / (4 * GIVE) - d);
}

// Whoever sits or lies on the ground itself rests on the skin as well: is this such a movement?
const flat = new Map(), grounded = (clip) => { let v = flat.get(clip); if (v === undefined) { const c = CLIPS[clip], y = c && !c.far ? c.pose(0).at[1] : 0; flat.set(clip, v = y < -.75 && y > -.9); } return v; };
export const lying = (p) => grounded(p.clip) && !(p.blend > 0);
// how much higher or lower than the table has it, so that hips and back touch the ground: softly, when one such movement follows another
export function lay(s, p, dt) { const to = s.lies?.[p.clip] ?? (grounded(p.clip) ? s.lie || 0 : 0); return s.lie = s.lie === undefined || !dt ? to : s.lie + (to - s.lie) * min(1, dt * 6); }
export function touch(out, row, shape) { let low = 9; points(out, row, shape, TRUNK, (y) => { low = min(low, y); }); return clamp(-SOFT - low, -.03, .1); }

// Each point of the body that belongs to one of these joints, how high it is and how far ahead, in the finished pose of a row
const HIPS = new Set([PELVIS, ...LEGS]), BACK = new Set([PELVIS, SPINE, 2, 3]), TRUNK = new Set([PELVIS, SPINE, 2, ...LEGS]);      // without the chest, or long hair would count
function points(out, row, { n, position: X, joint: J, weight: W }, own, see) {
  for (let i = 0; i < n; i++) { if (!own.has(J[i * 4])) continue; let all = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k], o = row * 428 + J[i * 4 + k] * 12, [a, b, c] = [X[i * 3] / 16000, X[i * 3 + 1] / 16000, X[i * 3 + 2] / 16000]; if (!w) break; all += w; y += w * (out[o + 4] * a + out[o + 5] * b + out[o + 6] * c + out[o + 7]); z += w * (out[o + 8] * a + out[o + 9] * b + out[o + 10] * c + out[o + 11]); } see(y / all, z / all, i); }
}
// The skin below the hips and thighs of somebody who sits: how far the joint of the hip lies above it, and how much thinner a thigh is at the
// front of the seat. out: the finished pose, shape: any version of the body. The body is cut every STEP metres from behind the hip to the knee, and
// the lowest line of each cut counts, along the thigh, and for the hands in the lap the highest. A coat that hangs down beside the seat is cloth, not body: what reaches lower than a body
// can doesn't count.
const LEAN = .3, STEP = .02, CUTS = 18, BEHIND = 3, LAP = [7, 17];
export function flesh(out, row, shape, hip, knee, front, ahead = 0, tilt = LEAN, tall = .32) {
  const low = new Float32Array(CUTS).fill(9), up = new Float32Array(shape.n).fill(NaN), far = new Float32Array(shape.n), slope = (hip[1] - knee[1]) / max(.1, knee[2] - hip[2]), { index } = shape;
  points(out, row, shape, HIPS, (y, z, i) => { far[i] = (z - hip[2]) / STEP + BEHIND; up[i] = y + (z - hip[2]) * slope; });
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3], ya = up[a], yb = up[b]; if (!(ya + yb < 99)) continue; const from = min(far[a], far[b]), to = max(far[a], far[b]); for (let c = max(0, Math.ceil(from)); c <= to && c < CUTS; c++) low[c] = min(low[c], to > from ? ya + (yb - ya) * (c - far[a]) / (far[b] - far[a]) : min(ya, yb)); }
  const top = new Float32Array(LAP[1]).fill(-9), l = []; for (let i = 0; i < shape.n; i++) { const c = Math.floor(far[i]) - BEHIND; if (c >= LAP[0] && c < LAP[1]) top[c] = max(top[c], up[i] - hip[1]); } for (const y of top) if (y > -1) l.push(y); l.sort((a, b) => a - b);
  const at = (from, to) => { const l = [...low.slice(from, to)].filter((y) => y < 8).map((y) => hip[1] - y).sort((a, b) => a - b); return l.length ? l[l.length >> 1] : USUAL.under; }, under = clamp(at(0, BEHIND + 8), .06, .125), e = clamp(Math.round(front / STEP) + BEHIND, 5, CUTS - 2);
  let rear = 0, straight = 0; points(out, row, shape, BACK, (y, z) => { const up = y - hip[1] + under; if (up > .08 && up < tall) rear = max(rear, ahead - z - (up - .08) * tilt); if (up > .08 && up < .47) straight = max(straight, ahead - z); });      // and how far the back reaches behind the place where they would sit if they had not moved forward, `ahead`, along a sloping backrest and along an upright one
  return { under, rear, straight, over: l.length ? clamp(l[Math.floor(l.length * .8)], .04, .13) : USUAL.over, thin: clamp(under - at(e - 1, e + 2), 0, .04) };
}
