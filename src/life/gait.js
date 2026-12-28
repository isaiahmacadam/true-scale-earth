// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How people move: every movement is worked out here once and stored as a table of bones, which the graphics card reads back.
// A figure is 1.72 m tall, looks along +x, its right hand is at +z, y is up. All angles are in radians. Own design, made from the
// usual shape of a human step: the standing foot stays where it is on the ground, so nobody slides.
import { whole } from '../core/bits.js';
export const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
// where each joint sits when the figure stands straight with its arms down: [x, y, z]
export const JOINT = [[0, .95, 0], [-.005, 1.04, 0], [-.01, 1.20, 0], [-.012, 1.445, 0], [.004, 1.52, 0], [-.012, 1.392, -.178], [-.012, 1.105, -.196], [-.006, .858, -.200], [-.012, 1.392, .178], [-.012, 1.105, .196], [-.006, .858, .200],
  [0, .92, -.092], [.006, .49, -.092], [-.012, .08, -.092], [0, .92, .092], [.006, .49, .092], [-.012, .08, .092]];
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15], THIGH = .43, SHIN = .41;
export const FRAMES = 32, ROWS = FRAMES + 1;           // the first frame is stored again at the end, so that a loop closes smoothly

const TAU = Math.PI * 2, { sin, cos, max, min, hypot, acos, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), bump = (t, a, b) => { const q = (t - a) / (b - a); return q <= 0 || q >= 1 ? 0 : sin(q * Math.PI); };
// 3 x 3 matrices as nine numbers, row by row: a turn about z swings a limb forward, about x spreads it, about y twists it
const mul = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
const apply = (m, v) => [0, 3, 6].map((i) => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);
const turn = ([x = 0, y = 0, z = 0]) => mul(mul([cos(y), 0, sin(y), 0, 1, 0, -sin(y), 0, cos(y)], [1, 0, 0, 0, cos(x), -sin(x), 0, sin(x), cos(x)]), [cos(z), -sin(z), 0, sin(z), cos(z), 0, 0, 0, 1]);

// One foot during a step. t: 0 when the heel lands; stand: share of the step on the ground; far: metres walked in a whole step.
// Returns where the ankle is, measured from below the hip, and the tilt of the foot (toes up is positive).
function foot(t, { stand, far, ahead, lift, kick, off, land }) {
  const on = (q) => {                                   // on the ground: heel first, then flat, then rolling off over the ball
    const base = ahead - q * stand * far, p = q < .16 ? land * (1 - ease(q / .16)) : q > .58 ? -off * ease((q - .58) / .42) : 0, c = cos(p), s = sin(p), px = p > 0 ? -.06 : .13;
    return [base + px - px * c - .08 * s, -px * s + .08 * c, p];
  };
  if (t < stand) return on(t / stand); const u = (t - stand) / (1 - stand), a = on(1), b = on(0), e = mix(u, ease(u), .8);
  return [mix(a[0], b[0], e), mix(a[1], b[1], ease(u)) + bump(u, -.12, 1) * lift + bump(u, 0, .75) * kick, mix(a[2], b[2], ease(min(1, u * 1.35)))];
}
// thigh, knee and foot angles that put the ankle at (x, y) from the hip
function reach(x, y, pitch, lean) { const d = clamp(hypot(x, y), .3, THIGH + SHIN - .002), k = acos(clamp((d * d - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN), -1, 1)), h = atan2(x, -y) + acos(clamp((d * d + THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * d), -1, 1)); return [h - lean, -k, pitch - h + k]; }

// a pose: turns of the bones [x, y, z], by name, plus where the pelvis is
const GAIT = {
  walk: { stand: .61, far: 1.30, ahead: .315, lift: .03, kick: .05, off: .92, land: .34, drop: .028, bob: .014, sway: .016, twist: .09, roll: .045, swing: .40, elbow: .30, bend: .16, lean: .035 },
  brisk: { stand: .58, far: 1.52, ahead: .365, lift: .035, kick: .07, off: 1.02, land: .42, drop: .045, bob: .018, sway: .014, twist: .12, roll: .05, swing: .58, elbow: .55, bend: .25, lean: .06 },
  slow: { stand: .68, far: .78, ahead: .22, lift: .02, kick: .02, off: .45, land: .14, drop: .035, bob: .006, sway: .022, twist: .05, roll: .03, swing: .20, elbow: .42, bend: .08, lean: .17 },
  // the same walk as three other people do it: at ease with loose arms and more hip, upright with short quick steps, broad and heavy
  easy: { stand: .63, far: 1.28, ahead: .305, lift: .026, kick: .045, off: .84, land: .28, drop: .032, bob: .012, sway: .028, twist: .13, roll: .075, swing: .47, elbow: .20, bend: .12, lean: .01 },
  neat: { stand: .62, far: 1.14, ahead: .275, lift: .03, kick: .05, off: .78, land: .28, drop: .022, bob: .011, sway: .010, twist: .06, roll: .035, swing: .27, elbow: .46, bend: .18, lean: .03 },
  broad: { stand: .63, far: 1.34, ahead: .33, lift: .028, kick: .05, off: .86, land: .32, drop: .038, bob: .016, sway: .034, twist: .07, roll: .03, swing: .36, elbow: .42, bend: .12, lean: .05, wide: .03 },
  trot: { stand: .42, far: 1.72, ahead: .22, lift: .04, kick: .15, off: .80, land: .14, drop: .055, bob: .028, sway: .010, twist: .11, roll: .045, swing: .40, elbow: 1.40, bend: .16, lean: .07, run: true },
  jog: { stand: .37, far: 2.15, ahead: .245, lift: .05, kick: .24, off: .95, land: .16, drop: .062, bob: .036, sway: .008, twist: .16, roll: .05, swing: .62, elbow: 1.62, bend: .22, lean: .11, run: true },
};
function stride(kind, t) {
  const g = GAIT[kind], w = TAU * t, q = {}, bob = -g.bob * cos(2 * w + (g.run ? 2.2 : .35)) - g.drop, sway = g.sway * sin(w + .6), twist = g.twist * cos(w), lean = -g.lean;
  q.at = [0, bob, sway]; q.pelvis = [g.roll * sin(w + .3), twist * .55, lean * .3]; q.spine = [-g.roll * sin(w + .3) * .9, -twist * .7, lean * .4]; q.chest = [0, -twist * .75, lean * .3 + .01 * cos(2 * w)]; q.neck = [0, twist * .5, -lean * .5]; q.head = [0, twist * .4, -lean * .4 - .012 * cos(2 * w)];
  const level = (sway - .87 * q.pelvis[0]) / .84;       // the legs lean against the hips, so that a standing foot does not slide sideways
  for (const [side, s, k] of [['R', 1, t], ['L', -1, t + .5]]) {
    const f = foot(k % 1, g), [h, n, a] = reach(f[0] - s * twist * .05, f[1] - JOINT[11][1] - bob, f[2], lean * .3); q['thigh' + side] = [level - s * (g.wide ?? -.028), 0, h]; q['shin' + side] = [0, 0, n]; q['foot' + side] = [s * (g.wide ?? -.028) - level - q.pelvis[0], -s * (.06 + max(0, g.wide || 0)), a];
    const m = -cos(TAU * k + .15); q['arm' + side] = [s * -(.10 + max(0, g.wide || 0)), 0, g.swing * (m * .95 + (g.run ? -.25 : -.08))]; q['fore' + side] = [0, s * -.18, g.elbow + g.bend * (m + .4)]; q['hand' + side] = [0, 0, .12];
  }
  return q;
}
// standing, breathing, with the weight slowly moving from one leg to the other
function stand(t, { shift = .02, turn: tw = .05, slow = 1 } = {}) {
  const w = TAU * t * slow, s = shift * sin(w), q = { at: [0, -.006 - Math.abs(s) * .15, s] }, br = .012 * sin(TAU * t * 2);
  q.pelvis = [-s * 1.6, tw * sin(w + 1) * .5, 0]; q.spine = [s * 1.2, tw * sin(w + 1.3) * .5, -.015]; q.chest = [s * .6, 0, -.01 + br]; q.neck = [0, 0, -.03]; q.head = [0, tw * 2.2 * sin(w + 2.1), .02 + .03 * sin(TAU * t + 1)];
  for (const [side, k] of [['R', 1], ['L', -1]]) { const [h, n, a] = reach(k > 0 ? .015 : -.02, .08 - JOINT[11][1] - q.at[1], 0, 0); q['thigh' + side] = [-s * 1.05 - k * .035 + s * 1.6, -k * .12, h]; q['shin' + side] = [0, 0, n]; q['foot' + side] = [k * .03, 0, a]; q['arm' + side] = [-k * .10, 0, -.03 + br]; q['fore' + side] = [0, -k * .2, .22]; q['hand' + side] = [0, 0, .08]; }
  return q;
}
// Sitting on a seat: its surface is SEAT above where the figure is put, and the ground is at 0. What rests on it is the skin and not the joint
// inside, which lies FLESH higher. Whoever puts somebody on another seat moves them by the difference, and their feet find the ground
// (world/person-table.js, life/footwork.js).
export const SEAT = .47, FLESH = .068;
// back: how the upper body goes on from the hips, and the head: [spine, chest, neck, head], arm: how far the upper arm and the forearm are lifted
function seated(t, { hip = SEAT + FLESH - JOINT[11][1], recline = .10, fwd = .40, hand = -.1, back = [-.06, -.10, 0, 0], arm = [.42, .78] } = {}) {
  const br = .012 * sin(TAU * t * 2), q = { at: [0, hip, 0], pelvis: [0, 0, recline], spine: [0, 0, back[0]], chest: [0, .03 * sin(TAU * t), back[1] + br], neck: [0, 0, back[2]], head: [0, .16 * sin(TAU * t + 1), back[3] + .02 * sin(TAU * t * 2)] };
  const [h, n, a] = reach(fwd, .08 - JOINT[11][1] - hip, 0, recline); for (const [side, k] of [['R', 1], ['L', -1]]) { q['thigh' + side] = [-k * .03, -k * .09, h]; q['shin' + side] = [0, 0, n]; q['foot' + side] = [0, 0, a]; q['arm' + side] = [-k * .10, k * .15, arm[0]]; q['fore' + side] = [0, k * .55, arm[1]]; q['hand' + side] = [0, 0, hand]; }
  return q;
}
// what the arms do on top of it
const PHONE = (q, t = 0) => { q.armR = [-.12, .20, .50]; q.foreR = [0, .55, 1.72 + .02 * sin(TAU * t * 3)]; q.handR = [0, 0, .12]; q.head = [0, .06, -.34]; q.neck = [0, .04, -.14]; return q; };
const UMBRELLA = (q) => { q.armR = [-.16, .10, .52]; q.foreR = [0, .30, 1.72]; q.handR = [0, 0, 0]; return q; };        // forearm nearly upright, the shaft stands on it
const PUSH = (q) => { for (const [s, k] of [['R', 1], ['L', -1]]) { q['arm' + s] = [k * .02, 0, .40]; q['fore' + s] = [0, k * .02, .88]; q['hand' + s] = [0, 0, -.1]; } return q; };
const LEAD = (q, t) => { q.armL = [.08, 0, .22 + .05 * sin(TAU * t * 2)]; q.foreL = [0, 0, .55]; return q; };
const CARRY = (q, t) => { q.armL = [.13, 0, .03 + .05 * sin(TAU * t)]; q.foreL = [0, 0, .10]; return q; };
const CUP = (q) => { q.armR = [-.10, .10, .28]; q.foreR = [0, .30, 1.45]; q.handR = [0, 0, .05]; return q; };
const TALK = (q, t, k) => { const a = sin(TAU * t + k), b = sin(TAU * t * 2 + k * 2), c = max(0, a); q.armR = [-.16 - .10 * c, .12, .12 + .42 * c]; q.foreR = [0, .25 + .35 * b * c, .5 + 1.0 * c]; q.handR = [.2 * b * c, 0, .1 + .25 * b * c]; q.armL = [.14, -.1, .10 + .20 * max(0, -a)]; q.foreL = [0, -.3, .4 + .7 * max(0, -a)]; q.head = [.05 * b, .16 * a, .05 * b]; return q; };
const FLAT = { hand: .28 };      // on a seat the hands lie along the thighs
// leaning against a backrest, and forwards with the forearms on the thighs
const BACK_ = { ...FLAT, recline: .22, back: [-.02, -.04, -.06, -.07], arm: [.34, .72] }, ON = (q) => { for (const [s, k] of [['R', 1], ['L', -1]]) { q['arm' + s] = [-k * .10, k * .10, .98]; q['fore' + s] = [0, k * .62, .56]; q['hand' + s] = [0, 0, .12]; } return q; }, FORWARD = { recline: -.20, back: [-.12, -.18, .10, .24] };
// the same on a seat: the hands come up from the lap and go back to it
const TOLL = (q, t) => { const a = sin(TAU * t + .8), b = sin(TAU * t * 2 + 1.6); for (const [s, k] of [['R', 1], ['L', -1]]) { const w = ease(max(0, a * k)), to = [[-k * (.26 + .08 * b * w), k * .12, .54], [0, k * (.25 + .35 * b * w), 1.5], [.2 * b * w, 0, .1 + .25 * b * w]]; ['arm', 'fore', 'hand'].forEach((n, i) => { q[n + s] = q[n + s].map((v, e) => mix(v, to[i][e], w)); }); } q.head = [0, -.35 + .1 * sin(TAU * t), .03 * sin(TAU * t * 2)]; return q; };
const POCKETS = (q) => { for (const [s, k] of [['R', 1], ['L', -1]]) { q['arm' + s] = [-k * .20, 0, -.16]; q['fore' + s] = [k * .12, k * .35, .62]; q['hand' + s] = [0, 0, .1]; } return q; };
const WAVE = (q, t) => { q.armR = [-.55, 0, 1.15]; q.foreR = [-.22 + .32 * sin(TAU * t * 3), .2, 1.75]; q.handR = [.15 * sin(TAU * t * 3 + .6), 0, 0]; q.head = [.04, 0, .03]; return q; };
// a gull after somebody's lunch: both arms up and waving, and what is left held close with the other arm over it
const SHOO = (q, t) => { const w = sin(TAU * t * 2); for (const [s, k] of [['R', 1], ['L', -1]]) arm(q, s, [-.55 - .25 * w * k, 0, 2.25 + .2 * w * k], [.1, .5 + .35 * w * k]); q.head = [0, 0, .28]; return q; }, GUARD = (q, t) => { arm(q, 'R', [.10, .30, .34], [.62, 1.75]); arm(q, 'L', [-.35 + .12 * sin(TAU * t * 2), 0, 2.0], [.3, .8]); q.chest = [0, .22, -.10]; q.head = [0, 0, .25]; return q; };
const SWEEP = (q, t) => { const a = sin(TAU * t); q.chest = [0, .25 * a, -.18]; q.armR = [.05, .3 * a, .45]; q.foreR = [0, .2, 1.05]; q.armL = [.18, .3 * a, .62]; q.foreL = [0, -.1, .55]; q.head = [0, -.1 * a, -.2]; return q; };
const CANE = (q, t) => { q.armR = [-.06, 0, .10 + .24 * cos(TAU * t + .4)]; q.foreR = [0, 0, .28]; return q; };
const FLOOR = (q, t) => { q.pelvis = [0, 0, .20]; q.spine = [0, 0, -.12]; q.chest = [0, .02 * sin(TAU * t), -.10]; for (const [s, k, x] of [['R', 1, .42], ['L', -1, .53]]) { const [h, n, a] = reach(x, .09 - JOINT[11][1] - q.at[1], .05, 0); q['thigh' + s] = [-k * .08, -k * .12, h - .20]; q['shin' + s] = [0, 0, n]; q['foot' + s] = [0, 0, a]; q['arm' + s] = [-k * .10, k * .1, 1.16]; q['fore' + s] = [0, k * .5, .22]; } return q; };

// a value that runs through a few moments: [[moment, value], ...], softly
const through = (t, keys) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [a, p] = keys[i], [b, r] = keys[i + 1], u = ease(clamp((t - a) / (b - a), 0, 1)); return Array.isArray(p) ? p.map((v, k) => mix(v, r[k], u)) : mix(p, r, u); };
// knees bent, the upper body leaning forward
const bent = (q, down, lean) => { q.at = [-.25 * lean, -down, q.at[2]]; for (const [side, k] of [['R', 1], ['L', -1]]) { const [h, n, a] = reach(.02 + k * .05 + .25 * lean, .08 - JOINT[11][1] + down, 0, 0); q['thigh' + side] = [-k * .10, -k * .15, h]; q['shin' + side] = [0, 0, n]; q['foot' + side] = [k * .10, 0, a]; } q.spine = [0, 0, -lean * .6]; q.chest = [0, 0, -lean * .4]; q.neck = [0, 0, lean * .5]; return q; };
const arm = (q, side, a, f, h = [0, 0, 0]) => { const s = side === 'R' ? 1 : -1; q['arm' + side] = [a[0] * s, a[1] * s, a[2]]; q['fore' + side] = [0, f[0] * s, f[1]]; q['hand' + side] = h; return q; };      // given for the right arm
const STRUM = (q, t) => { const d = .5 - .5 * cos(TAU * t * 2); arm(q, 'R', [.04, 0, .15], [.28, mix(1.53, 1.24, d)]); arm(q, 'L', [-.02, -.63, .29], [.24, 1.66], [-1.29, .65, .81]); q.head = [-.05 + .03 * sin(TAU * t), -.12, -.16 + .05 * cos(TAU * t * 2)]; return q; };
const CLAP = (q, t) => { const d = .5 - .5 * cos(TAU * t); for (const s of ['R', 'L']) arm(q, s, through(d, [[0, [-.16, 0, .34]], [1, [-.33, .11, .69]]]), through(d, [[0, [.3, 1.72]], [1, [.73, 1.46]]])); return q; };
const READY = (q, t) => { bent(q, .13 + .012 * sin(TAU * t * 2), .32); for (const s of ['R', 'L']) arm(q, s, [-.07, .03, .42], [.23, .95]); return q; };
// a disc from across the body, let go at .58
const THROW = (q, t) => { const w = through(t, [[0, 0], [.4, 1], [.6, -.55], [1, 0]]); q.pelvis = [0, w * .35, 0]; q.spine = [0, w * .3, -.05]; q.chest = [0, w * .4, -.05]; q.head = [0, -w * .8, 0]; return arm(q, 'R', through(t, [[0, [-.05, 0, .3]], [.4, [-.5, .5, .75]], [.6, [.45, -.35, 1.05]], [1, [-.05, 0, .2]]]), through(t, [[0, [.2, .9]], [.4, [.8, 1.25]], [.6, [0, .1]], [1, [.2, .4]]])); };
const TAKE = (q, t) => { const w = through(t, [[0, 0], [.4, 1], [.6, 1], [1, 0]]); bent(q, .30 * w + .01, .9 * w); return arm(q, 'R', [-.05, 0, .2 + .75 * w], [.1, .25]); };
// volleyball: hands meet the ball at .45
const BUMP = (q, t) => { const w = through(t, [[0, .4], [.3, 0], [.5, 1], [1, .3]]); bent(q, .20 - .14 * w, .34 - .14 * w); for (const s of ['R', 'L']) arm(q, s, [.27, .05, .60 + .34 * w], [0, .05]); return q; };
const SET = (q, t) => { const w = through(t, [[0, 0], [.38, .15], [.52, 1], [1, .2]]); bent(q, .12 - .11 * w, .05); for (const s of ['R', 'L']) arm(q, s, [.45 - .35 * w, .39, 2.27 + .35 * w], [.9 - .6 * w, 1.5 - 1.2 * w]); q.head = [0, 0, .45]; return q; };
const SPIKE = (q, t) => { const up = max(0, sin(clamp((t - .16) / .62, 0, 1) * Math.PI)), w = through(t, [[0, 0], [.34, 1], [.5, -1], [1, 0]]); bent(q, t < .2 ? .2 * sin(t / .2 * Math.PI) + .02 : .02, .1); q.at[1] += up * .42; q.chest = [0, -w * .35, .12 * w]; for (const [s, k] of [['R', .2], ['L', -.1]]) q['shin' + s][2] -= up * (.7 + k); q.armL = through(t, [[0, [.1, 0, .3]], [.34, [.2, 0, 2.2]], [.55, [.2, 0, .5]], [1, [.1, 0, .2]]]); q.foreL = [0, 0, .4]; return arm(q, 'R', through(t, [[0, [-.1, 0, .2]], [.34, [-.36, .88, 3.1]], [.46, [.04, .07, 2.78]], [.62, [.3, 0, .8]], [1, [0, 0, .2]]]), through(t, [[0, [.1, .5]], [.34, [-.24, 1.42]], [.46, [0, .05]], [.62, [.2, .4]], [1, [.1, .3]]])); };

// on the sand: on the back, on the stomach with a book, sitting with the legs out or drawn up, and a child digging on its knees
const BACK = (q, t, up) => { const br = .014 * sin(TAU * t * 2); q.at = [0, -.815, 0]; q.pelvis = [0, 0, Math.PI / 2]; q.spine = [0, 0, -.02]; q.chest = [0, 0, -.03 + br]; q.neck = [0, 0, .06]; q.head = [0, .10 * sin(TAU * t), .10]; for (const [s, k] of [['R', 1], ['L', -1]]) { const bend = s === 'R' ? up : 0; q['thigh' + s] = [-k * .07, -k * .1, -.08 + bend * .88]; q['shin' + s] = [0, 0, -bend * 1.72]; q['foot' + s] = [0, -k * .25, -.35 * (1 - bend) + bend * .3]; arm(q, s, [-.20, 0, -.06], [0, .14]); } if (up) arm(q, 'L', [-.62, 0, 1.9], [0, 2.1]); return q; };
const FRONT = (q, t) => { q.at = [0, -.835, 0]; q.pelvis = [0, 0, -Math.PI / 2]; q.spine = [0, 0, .24]; q.chest = [0, 0, .32 + .01 * sin(TAU * t * 2)]; q.neck = [0, 0, .10]; q.head = [0, .08 * sin(TAU * t), .12 + .04 * sin(TAU * t + 1)]; for (const [s, k] of [['R', 1], ['L', -1]]) { const w = max(0, sin(TAU * t + k)); q['thigh' + s] = [-k * .06, 0, .04]; q['shin' + s] = [0, 0, -.12 - 1.35 * w]; q['foot' + s] = [0, 0, -1.1]; arm(q, s, [-.55, -.26, 1.70], [.12, 1.10], [0, 0, -.19]); } return q; };
const SAND = (q, t, knees) => { const br = .012 * sin(TAU * t * 2); q.at = [0, -.83, 0]; q.pelvis = [0, 0, knees ? .12 : .42]; q.spine = [0, 0, knees ? -.22 : -.04]; q.chest = [0, .03 * sin(TAU * t), (knees ? -.20 : -.08) + br]; q.neck = [0, 0, knees ? .1 : -.1]; q.head = [0, .22 * sin(TAU * t + 1), knees ? .1 : -.08];
  for (const [s, k] of [['R', 1], ['L', -1]]) { const up = knees ? 1 : k > 0 ? .45 : 0; q['thigh' + s] = [-k * .05, -k * .08, mix(1.14, 2.13, up)]; q['shin' + s] = [0, 0, -mix(.04, 1.93, up)]; q['foot' + s] = [0, -k * .15, mix(.1, -.1, up)]; if (knees) { const [h, n, a] = reach(.50, .09 - JOINT[11][1] - q.at[1], 0, .12); q['thigh' + s][2] = h; q['shin' + s][2] = n; q['foot' + s][2] = a; arm(q, s, [.12, .1, 1.02], [.55, .62]); } else arm(q, s, [-.16, 0, -.86], [0, .06], [0, 0, -.6]); } return q; };
const DIG = (q, t) => { const a = sin(TAU * t); q.at = [-.18, -.63, 0]; q.pelvis = [0, 0, -.18]; q.spine = [0, .06 * a, -.28]; q.chest = [0, .14 * a, -.30]; q.neck = [0, 0, .08]; q.head = [0, 0, -.06]; for (const [s, k] of [['R', 1], ['L', -1]]) { q['thigh' + s] = [-k * .12, -k * .1, 1.24]; q['shin' + s] = [0, 0, -2.58]; q['foot' + s] = [0, 0, -1.05]; arm(q, s, [-.04, 0, 1.12 + .26 * k * a], [.2, .34 + .20 * k * a]); } return q; };
// at a picnic: cross-legged on a blanket, and on top of it what the arms do. Eating and drinking go from the chest to the mouth and back
// the legs stay on the blanket however far the hips tip
const LAP = (q, tilt) => { const l = (.06 - tilt) / .18; q.pelvis = [0, 0, tilt]; q.thighR = [1.39 - .06 * l, -.11 + .80 * l, 2.12 + .83 * l]; q.thighL = [-1.38 + .08 * l, -.23 - .79 * l, 2.53 + .83 * l]; return q; };
const CROSS = (q, t, lean = 0) => { q.at = [.04 * lean, -.83, 0]; LAP(q, .06 - .18 * lean); q.spine = [0, 0, -.12 - .18 * lean]; q.chest = [0, .03 * sin(TAU * t), -.10 - .22 * lean + .012 * sin(TAU * t * 2)]; q.neck = [0, 0, .12 * lean]; q.head = [0, .06 * sin(TAU * t + 1), .02 * sin(TAU * t * 2)]; q.shinR = [0, 0, -2.28]; q.shinL = [0, 0, -2.5]; q.footR = q.footL = [0, 0, -.5]; for (const s of ['R', 'L']) arm(q, s, [-.02, -.08, -.14], [.46, 1.58]); return q; };
const TOLD = (q, t) => { for (const [s, k] of [['R', 0], ['L', 2.4]]) { const a = max(0, sin(TAU * t + k)), b = sin(TAU * t * 3 + k); arm(q, s, [-.02 - .26 * a, -.08 + .2 * a, -.14 + .62 * a], [.46 - .3 * a + .22 * b * a, 1.58 - .25 * a], [.2 * b * a, 0, .1 * a]); } q.head = [.04 * sin(TAU * t * 3), .12 * sin(TAU * t), .05 * sin(TAU * t * 2)]; return q; };
const MOUTH = (q, w) => arm(q, 'R', [mix(-.40, -.48, w), mix(.06, -.06, w), mix(.23, 1.35, w)], [mix(.39, .32, w), mix(2.04, 2.17, w)]), NIBBLE = (q, t) => { const w = through(t, [[0, 0], [.10, 0], [.20, 1], [.30, 1], [.40, 0], [.62, 0], [.72, 1], [.82, 1], [.92, 0], [1, 0]]); MOUTH(q, w); q.head = [0, 0, -.10 * w + .02 * sin(TAU * t * 9) * (1 - w)]; return q; };
const SIP = (q, t) => { const w = through(t, [[0, 0], [.2, 0], [.36, 1], [.56, 1], [.72, 0], [1, 0]]); MOUTH(q, w); q.head = [0, 0, .20 * w]; return q; };
const LAUGH = (q, t) => { const a = sin(TAU * t * 5), w = through(t, [[0, .5], [.25, 1], [.6, .2], [1, .5]]); LAP(q, .06 + .16 * w); q.chest = [.03 * sin(TAU * t), 0, -.10 + .05 * a]; q.neck = [0, 0, .10 * w]; q.head = [.05 * sin(TAU * t), 0, .04 + .32 * w + .03 * a]; arm(q, 'R', [-.45, .2, -.08 + .03 * a], [.79, 2.07]); return arm(q, 'L', [-.02 - .5 * (1 - w), -.08, -.14 + .4 * (1 - w)], [.46, 1.58 - .3 * (1 - w)]); };
const PROP = (q, t) => { LAP(q, .28); q.spine = [0, 0, -.02]; q.chest = [0, .03 * sin(TAU * t), -.04 + .012 * sin(TAU * t * 2)]; q.neck = [0, 0, -.1]; for (const s of ['R', 'L']) arm(q, s, [.34, .19, -1.18], [-.64, 1.18]); return q; };
const COVER = (q, t) => { for (const s of ['R', 'L']) arm(q, s, [-.28 + .05 * sin(TAU * t * 2), .15, 1.35], [.35, .45]); q.head = [0, 0, .42]; return q; };
// in the water, where the height of the figure is the surface: the crawl, the breast stroke, and upright with the head above it
const CRAWL = (t) => { const w = TAU * t, roll = .42 * sin(w), q = { at: [0, -1.05, 0], pelvis: [roll * .5, 0, -Math.PI / 2 + .13], spine: [0, roll * .25, .04], chest: [0, roll * .35, .05], neck: [0, -roll * .3, .12], head: [0, max(0, sin(w)) * 1.0, .04] };
  for (const [s, k, o] of [['R', 1, 0], ['L', -1, .5]]) { const u = (t + o) % 1, high = bump(u, .5, 1); q['arm' + s] = [-k * (.10 + .35 * high), 0, Math.PI - TAU * u + .1]; q['fore' + s] = [0, 0, .15 + 1.25 * high + .5 * bump(u, .1, .5)]; q['hand' + s] = [0, 0, 0]; const f = .20 * sin(w * 3 + (k > 0 ? 0 : Math.PI)); q['thigh' + s] = [0, 0, f]; q['shin' + s] = [0, 0, -.18 + .16 * sin(w * 3 + (k > 0 ? -1 : 2.1))]; q['foot' + s] = [0, 0, -1.1]; } return q; };
const BREAST = (t) => { const pull = bump(t, 0, .5), kick = bump(t, .3, .85), q = { at: [0, -1.10 + .035 * pull, 0], pelvis: [0, 0, -1.33], spine: [0, 0, .10], chest: [0, 0, .16 + .16 * pull], neck: [0, 0, .42], head: [0, 0, .42 + .1 * pull] };
  for (const [s, k] of [['R', 1], ['L', -1]]) { arm(q, s, [-.95 * pull, 0, 2.75 - .9 * pull], [.2 * pull, .08 + 1.15 * bump(t, .15, .6)]); q['thigh' + s] = [-k * .5 * kick, 0, .05 + .75 * kick]; q['shin' + s] = [0, 0, -.08 - 1.5 * kick]; q['foot' + s] = [0, 0, -.9 + .8 * kick]; } return q; };
const TREAD = (t) => { const w = TAU * t, q = { at: [0, -1.40 + .02 * sin(w * 2), 0], pelvis: [0, 0, -.16], spine: [0, 0, 0], chest: [0, .08 * sin(w), 0], neck: [0, 0, .06], head: [0, .30 * sin(w + 1), .10] }; for (const [s, k] of [['R', 1], ['L', -1]]) { arm(q, s, [-.75, .4 * sin(w * 2) * k, .55], [.4 + .35 * sin(w * 2), .7]); q['thigh' + s] = [-k * .15, 0, .55 + .35 * sin(w * 2 + k)]; q['shin' + s] = [0, 0, -.8 - .3 * sin(w * 2 + k)]; } return q; };
// a child in the shallows, throwing water up with both hands, and one that hops on the spot
const SPLASH = (q, t) => { const w = through(t, [[0, 0], [.35, .1], [.55, 1], [1, 0]]); bent(q, .20 * (1 - w) + .02, .55 * (1 - w)); for (const s of ['R', 'L']) arm(q, s, [-.10 - .25 * w, 0, .35 + 2.0 * w], [.1, .25]); q.head = [0, 0, .12 * w]; return q; };
const HOP = (q, t) => { const up = max(0, sin(clamp((t - .22) / .56, 0, 1) * Math.PI)); bent(q, .11 * (bump(t, 0, .3) + bump(t, .72, 1)) + .01, .12); q.at[1] += up * .16; for (const s of ['R', 'L']) arm(q, s, [-.25 - .5 * up, 0, .2 + .5 * up], [.2, .8]); return q; };

// running on the spot, as runners do at a red light: one foot stands while the other comes up behind
const SPOT = (t) => {
  const w = TAU * t, bob = -.045 - .018 * cos(2 * w), q = { at: [0, bob, .012 * sin(w)], pelvis: [0, 0, -.03], spine: [0, -.05 * cos(w), -.03], chest: [0, -.05 * cos(w), -.02], neck: [0, .04 * cos(w), .03], head: [0, .05 * cos(w), .03] };
  for (const [side, k] of [['R', 0], ['L', .5]]) { const u = (t + k) % 1, up = bump(u, .5, 1), [h, n, a] = reach(-.10 * up, .08 + .17 * up - JOINT[11][1] - bob, -.75 * up, -.03), m = cos(TAU * u + .6); q['thigh' + side] = [0, 0, h]; q['shin' + side] = [0, 0, n]; q['foot' + side] = [0, 0, a]; arm(q, side, [-.12, 0, -.14 + .22 * m], [-.16, 1.42 + .12 * m]); } return q;
};
// out of breath: bent over with the hands on the knees
const WINDED = (q, t) => { const br = sin(TAU * t * 2); bent(q, .15 + .008 * br, .92 + .03 * br); for (const s of ['R', 'L']) arm(q, s, [.02, 0, .90 + .03 * br], [.05, .16]); q.neck = [0, 0, .12]; q.head = [0, .05 * sin(TAU * t), .10 + .05 * br]; return q; };

// Every movement: how long the loop takes standing still (s), or how far it carries (m), and what it looks like at a moment t of 0 to 1. `seat`: it
// rests on a seat, whose surface is SEAT above where the figure is put.
const walk = (kind, over) => ({ far: GAIT[kind].far, pose: (t) => over ? over(stride(kind, t), t) : stride(kind, t) }), still = (secs, pose) => ({ secs, pose }), seat = (secs, pose) => ({ secs, pose, seat: true });
export const CLIPS = {
  walk: walk('walk'), brisk: walk('brisk'), slow: walk('slow'), jog: walk('jog'), trot: walk('trot'), easy: walk('easy'), neat: walk('neat'), broad: walk('broad'), easyPockets: walk('easy', (q) => POCKETS(q)), walkPhone: walk('walk', PHONE), walkUmbrella: walk('walk', UMBRELLA), walkPush: walk('walk', PUSH), slowPush: walk('slow', PUSH), walkLead: walk('walk', LEAD), walkCarry: walk('walk', CARRY), walkCup: walk('walk', CUP), walkPockets: walk('walk', POCKETS), slowCane: walk('slow', CANE), slowUmbrella: walk('slow', UMBRELLA),
  stand: still(9, (t) => stand(t)), standPhone: still(8, (t) => PHONE(stand(t, { shift: .014 }), t)), standUmbrella: still(9, (t) => UMBRELLA(stand(t, { shift: .014 }))), standPockets: still(10, (t) => POCKETS(stand(t))), standCup: still(9, (t) => CUP(stand(t))), standPush: still(9, (t) => PUSH(stand(t, { shift: .01 }))), standLead: still(8, (t) => LEAD(stand(t), t)),
  talk: still(5.2, (t) => TALK(stand(t), t, 0)), talkMore: still(6.4, (t) => TALK(stand(t, { shift: .012 }), t, 1.9)), listen: still(7, (t) => { const q = stand(t, { turn: .02 }); q.head = [.03 * sin(TAU * t), .05 * sin(TAU * t), .02 + .07 * max(0, sin(TAU * t * 3)) * max(0, sin(TAU * t))]; return q; }),
  shoo: still(.9, (t) => SHOO(stand(t, { shift: .012 }), t)), guard: still(1.4, (t) => GUARD(stand(t, { shift: .008 }), t)),
  wave: still(1.9, (t) => WAVE(stand(t, { shift: .005 }), t)), sweep: still(2.6, (t) => SWEEP(stand(t, { shift: .03 }), t)),
  sit: seat(9, (t) => seated(t, FLAT)), sitPhone: seat(8, (t) => { const q = PHONE(seated(t, FLAT), t); q.armR = [-.12, .2, .55]; return q; }), sitTalk: seat(5.6, (t) => TOLL(seated(t, FLAT), t)),
  sitBack: seat(10, (t) => seated(t, BACK_)), sitBackTalk: seat(5.8, (t) => TOLL(seated(t, BACK_), t)), sitBackPhone: seat(8, (t) => { const q = PHONE(seated(t, BACK_), t); q.armR = [-.12, .2, .42]; q.head[2] = -.40; return q; }), sitForward: seat(9, (t) => ON(seated(t, FORWARD))),
  strum: still(1.25, (t) => STRUM(stand(t, { shift: .018 }), t)), strumRest: still(6, (t) => { const q = STRUM(stand(t), .1); q.head = [0, .15 * sin(TAU * t), .06 + .05 * sin(TAU * t * 2)]; return q; }), clap: still(.42, (t) => CLAP(stand(0), t)), ready: still(2.2, (t) => READY(stand(t), t)),
  throwDisc: still(1.1, (t) => THROW(stand(0), t)), take: still(1.5, (t) => TAKE(stand(0), t)), bump: still(.8, (t) => BUMP(stand(0), t)), set: still(.8, (t) => SET(stand(0), t)), spike: still(1.0, (t) => SPIKE(stand(0), t)),
  sunbathe: still(9, (t) => BACK(stand(0), t, 0)), sunbatheKnee: still(10, (t) => BACK(stand(0), t, 1)), book: still(11, (t) => FRONT(stand(0), t)), sandSit: still(11, (t) => SAND(stand(0), t, false)), sandKnees: still(9, (t) => SAND(stand(0), t, true)), dig: still(1.5, (t) => DIG(stand(0), t)),
  crawl: { far: 1.55, pose: CRAWL }, breast: { far: 1.15, pose: BREAST }, tread: still(3.4, TREAD), splash: still(.95, (t) => SPLASH(stand(0), t)), hop: still(.62, (t) => HOP(stand(0), t)), jogSpot: { ...still(.74, SPOT), spot: true }, jogSpotUmbrella: { ...still(.74, (t) => UMBRELLA(SPOT(t))), spot: true }, trotUmbrella: walk('trot', UMBRELLA), jogUmbrella: walk('jog', UMBRELLA), winded: still(3.2, (t) => WINDED(stand(0), t)),
  picnic: still(9, (t) => CROSS({}, t)), picnicTalk: still(5.2, (t) => TOLD(CROSS({}, t), t)), picnicEat: still(7, (t) => NIBBLE(CROSS({}, t), t)), picnicSip: still(6, (t) => SIP(CROSS({}, t), t)), picnicLaugh: still(1.9, (t) => LAUGH(CROSS({}, t), t)), picnicProp: still(10, (t) => PROP(CROSS({}, t), t)), picnicTake: still(1.8, (t) => { const w = through(t, [[0, 0], [.4, 1], [.55, 1], [1, 0]]); return arm(CROSS({}, 0, w), 'R', [mix(-.40, .03, w), mix(.06, .23, w), mix(.23, 1.69, w)], [mix(.39, 0, w), mix(2.04, .05, w)]); }),
  picnicShoo: still(.9, (t) => SHOO(CROSS({}, t), t)), picnicGuard: still(1.4, (t) => COVER(CROSS({}, t, 1), t)), chase: walk('jog', SHOO),
  floor: still(10, (t) => FLOOR(seated(t, { hip: -.83 }), t)), floorTalk: still(5.4, (t) => { const q = FLOOR(seated(t, { hip: -.83 }), t), c = max(0, sin(TAU * t + .4)), b = sin(TAU * t * 3); q.armR = [mix(-.12, -.34, c), mix(.1, .25, c), mix(1.16, .70, c)]; q.foreR = [0, mix(.5, .3 + .3 * b, c), mix(.22, 1.55, c)]; q.handR = [.2 * b * c, 0, .15 * c]; q.head = [.04 * b, .14 * sin(TAU * t), .05 * sin(TAU * t * 2)]; return q; }), chair: { far: 1.1, pose: (t) => { const q = seated(t, { hip: -.42, recline: .06, fwd: .50 }), a = sin(TAU * t); for (const [s, k] of [['R', 1], ['L', -1]]) { q['arm' + s] = [-k * .28, 0, -.25 + .45 * a]; q['fore' + s] = [k * .10, 0, .95 - .3 * a]; } q.head = [0, 0, .04]; return q; } }, chairStill: still(9, (t) => seated(t, { hip: -.42, recline: .06, fwd: .50 })),
};
export const NAMES = Object.keys(CLIPS); export const ROW = Object.fromEntries(NAMES.map((n, i) => [n, i * ROWS]));

// the bones of a pose, each as a turn and the place its joint moves to
export function bones(q) {
  const out = []; BONES.forEach((name, i) => {
    const local = turn(q[name] || []), p = PARENT[i]; if (p < 0) { out.push({ r: local, p: JOINT[0].map((v, k) => v + q.at[k]) }); return; }
    const o = out[p], d = JOINT[i].map((v, k) => v - JOINT[p][k]), m = apply(o.r, d); out.push({ r: mul(o.r, local), p: m.map((v, k) => v + o.p[k]) });
  }); return out;
}
// For the graphics card: a row for each frame, three groups of four numbers for each bone: x' = r (x - joint) + p
// With a pause after each movement, see core/bits.js; whoever asks for the numbers `d` before it is done gets all of them at once.
export function table() {
  const w = BONES.length * 3, h = NAMES.length * ROWS, d = new Float32Array(w * h * 4), work = moves(d, w); let left = work; return { w, h, work, get d() { if (left) { whole(left); left = null; } return d; } };
}
function* moves(d, w) {
  for (const [c, name] of NAMES.entries()) { for (let f = 0; f < ROWS; f++) bones(CLIPS[name].pose(f % FRAMES / FRAMES)).forEach(({ r, p }, b) => { const j = JOINT[b]; for (let k = 0; k < 3; k++) { const o = (((c * ROWS + f) * w) + b * 3 + k) * 4; for (let e = 0; e < 3; e++) d[o + e] = r[k * 3 + e]; d[o + 3] = p[k] - (r[k * 3] * j[0] + r[k * 3 + 1] * j[1] + r[k * 3 + 2] * j[2]); } }); yield; }
}
