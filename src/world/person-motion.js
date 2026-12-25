// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3 (the captured movements), Claude Opus 5.6 (strides and feet). Microsoft Rocketbox adaptations, see CREDITS.md.
// How the new people move. A captured walk belongs to one speed. Played faster it looks like a film on fast forward, so whoever hurries takes
// longer strides first and only a little quicker ones, as people do, and somebody who has to be really quick runs. Their feet hold the ground
// (life/steps.js): going aside, turning, stopping and starting are steps, never a slide. person-rig.js has the skeleton.
import { ARMS, BONES, CHEST, HEAD, LEGS, NECK, PARENT, PELVIS, SPINE, over, rig, sole, times, turn } from './person-rig.js';
import { body, ease, follow, lift, plan } from '../life/steps.js';
const { sin, cos, min, max, hypot, abs, acos, atan2, sqrt, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const HOLD = 46;      // metres: farther away nobody sees whether a foot holds

const Q = new Float32Array(BONES * 4), S = new Float32Array(BONES * 4), at = new Float32Array(6), low = new Float32Array(6), P = Array.from({ length: BONES }, () => [0, 0, 0]);
const a_ = [], b_ = [], v_ = [], w_ = [], SOLES = [{}, {}], down = [{}, {}], land = [0, 0], still = { stand: true };
const LEG = Array.from({ length: BONES }, (_, j) => LEGS.some((g) => j >= g && j < g + 4)), TRUNK = [], REST = []; for (let j = 1; j < BONES; j++) (LEG[j] ? REST : TRUNK).push(j);
const about = (x, y, z, by, out = a_) => { const l = hypot(x, y, z) || 1, s = sin(by / 2) / l; out[0] = x * s; out[1] = y * s; out[2] = z * s; out[3] = cos(by / 2); return out; };
const spin = (q, j) => { times(q, 0, Q, j * 4, b_); Q[j * 4] = b_[0]; Q[j * 4 + 1] = b_[1]; Q[j * 4 + 2] = b_[2]; Q[j * 4 + 3] = b_[3]; };

// How somebody walks or runs at a speed: strides a second. A walk gets longer and quicker alike, a run mostly longer.
export function pace(R, v, h, run) {
  const w = R.walk, r = R.run, one = (t, how, least) => t.rounds / t.secs * clamp((v / (t.far * h * t.rounds / t.secs)) ** how, least, 1.6), a = one(w, .55, .5), b = r && run ? one(r, .2, .85) : a, often = mix(a, b, run), far = r ? mix(w.far, r.far, run) : w.far;
  return { often, k: v / (often * far * h) };
}

// adds a movement to Q, with weight k (1: only this one). wide: how far away from its middle; not for legs that are bent to their feet anyway
function sample(t, f, k, wide = 1, legs = false) {
  const i = Math.floor(f), s = f - i, A = ((i % t.frames) + t.frames) % t.frames, B = (A + 1) % t.frames, { q } = t;
  for (let j = 0; j < BONES; j++) {
    const o = j * 4, a = A * BONES * 4 + o, b = B * BONES * 4 + o, flip = q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3] < 0 ? -s : s; let x = q[a] * (1 - s) + q[b] * flip, y = q[a + 1] * (1 - s) + q[b + 1] * flip, z = q[a + 2] * (1 - s) + q[b + 2] * flip, w = q[a + 3] * (1 - s) + q[b + 3] * flip;
    if (wide !== 1 && j !== NECK && j !== HEAD && (legs || !LEG[j])) { const m = t.mean, e = m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3] * w < 0 ? -wide : wide, c = 1 - wide; x = m[o] * c + x * e; y = m[o + 1] * c + y * e; z = m[o + 2] * c + z * e; w = m[o + 3] * c + w * e; }
    if (k < 1) { const e = Q[o] * x + Q[o + 1] * y + Q[o + 2] * z + Q[o + 3] * w < 0 ? -k : k; x = Q[o] * (1 - k) + x * e; y = Q[o + 1] * (1 - k) + y * e; z = Q[o + 2] * (1 - k) + z * e; w = Q[o + 3] * (1 - k) + w * e; }
    const l = 1 / hypot(x, y, z, w); Q[o] = x * l; Q[o + 1] = y * l; Q[o + 2] = z * l; Q[o + 3] = w * l;
  }
  for (let n = 0; n < 6; n++) at[n] = at[n] * (1 - k) + (t.at[A * 6 + n] * (1 - s) + t.at[B * 6 + n] * s) * k;
}
const frame = (t, s) => (s.round % t.rounds + s.phase + t.start) * t.n;
// where the bones from j on hang, from the hips up and down
function hang(R, list) { for (const j of list) { const k = PARENT[j], J = R.joint[j], K = R.joint[k], p = P[k]; turn(Q, k * 4, [J[0] - K[0], J[1] - K[1], J[2] - K[2]], v_); const o = P[j]; o[0] = p[0] + v_[0]; o[1] = p[1] + v_[1]; o[2] = p[2] + v_[2]; } }
function hips(R) { for (let n = 0; n < 3; n++) { P[PELVIS][n] = at[n]; P[SPINE][n] = at[n] + at[n + 3]; } }

// The clock of the feet and what they do now. state: what is remembered of somebody.
export function advance(state, p, now, R) {
  const [x, z, y_, a] = p.draw[0], y = -y_, dt = clamp(now - (state.last ?? now), 0, .25), s = state; let F = s.feet;
  if (F && (now - s.last > .6 || hypot(x - F.x, y - F.y) > .5 + 9 * dt)) F = null; s.last = now;
  if (!F) { F = s.feet = body(x, y, z, a, cos(a) * p.v, sin(a) * p.v); F.last = p.n % 2; } else if (dt) follow(F, x, y, z, a, dt);
  const spot = p.clip.startsWith('jogSpot'), go = F.vx * cos(a) + F.vy * sin(a), goes = !spot && !/^(stand|winded)/.test(p.clip) && (go > .12 || p.v > .12), active = spot || goes, wants = +(!!R.run && /^(jog|trot)/.test(p.clip)), h = p.height;
  s.round ??= p.n % 5; s.phase ??= p.phase % 1; const fresh = s.mix === undefined;
  // off from standing: with the foot that is farther behind
  if (goes && !s.goes && F.legs) { const [l, r] = F.legs.map((g) => (g.x - x) * cos(a) + (g.y - y) * sin(a)), i = abs(l - r) > .06 ? +(r < l) : 1 - F.last, first = wants ? R.run : R.walk; if (s.mix < .3) { s.run = wants; s.phase = (first.land[i] + first.down[i].share) % 1; } } s.goes = goes;
  s.mix = fresh ? +active : clamp(s.mix + (active ? 4 : -5) * dt, 0, 1); s.run = fresh ? wants : clamp(s.run + (wants > s.run ? 4 : -4) * dt, min(s.run, wants), max(s.run, wants));
  const v = max(.3, go), { often, k } = spot ? { often: 1 / .74, k: 0 } : pace(R, v, h, ease(s.run)); s.often = often; s.k = spot ? 0 : max(0, go) / v * k;
  if (active || s.mix > 0) { s.phase += (active ? 1 : .5) * often * dt; if (s.phase >= 1) { s.phase -= 1; s.round++; } }
  return { F, dt, goes, spot, active, go };
}

// Bumped, as in life/footwork.js: the upper body goes along with the push, the arms fly out, the knees give, and a second later they stand as before
function reel(p, c, n) {
  const { t, long, x, y, k } = p.jolt, u = t / long, w = k * (u < .14 ? ease(u / .14) : (1 - ease(clamp((u - .14) / .86, 0, 1))) * (1 - .35 * sin(clamp((u - .45) / .55, 0, 1) * PI))), f = x * c + y * n, e = y * c - x * n;
  about(f, 0, -e, .30 * w, w_); for (const j of TRUNK) spin(w_, j); for (const g of ARMS) { about(0, 0, g === ARMS[0] ? 1 : -1, .8 * w, w_); for (let j = g + 1; j < g + 10; j++) spin(w_, j); } return .045 * w;
}

// out: the table of person-batch.js. help: { ground(x, y, z), lend(rig) gives whoever has no run of their own that of a runner }
export function pose(out, row, state, p, now, motion, layer, help) {
  const R = rig(motion, state.person); if (!R.run) help?.lend?.(R); const { F, dt, goes, spot, active } = advance(state, p, now, R), s = state, h = p.height, c = cos(F.a), n = sin(F.a), run = ease(s.run), holds = !(p.d > HOLD), { walk } = R, r = R.run;
  // the movement itself. Longer strides move the arms and the shoulders more, too
  const far = clamp(s.k, .35, 1.4), wide = 1 + (far - 1) * .85; at.fill(0); if (run < 1) sample(walk, frame(walk, s), 1, wide, !holds); if (run > 0) sample(r, frame(r, s), run === 1 ? 1 : run, spot ? .9 : clamp(1 + (far - 1) * .6, .7, 1.25), !holds);
  if (holds) {
    hips(R); hang(R, REST); const K = run > .5 && r ? r : walk, share = r ? mix(walk.share, r.share, run) : walk.share;
    LEGS.forEach((g, i) => { land[i] = r ? mix(walk.land[i], r.land[i], run) : walk.land[i]; down[i].x = r ? mix(walk.down[i].x, r.down[i].x, run) : K.down[i].x; down[i].z = r ? mix(walk.down[i].z, r.down[i].z, run) : K.down[i].z; const o = SOLES[i], on = r ? mix(walk.down[i].share, r.down[i].share, run) : walk.down[i].share, less = on * (1 - (run > .5 ? clamp(1 / s.k, .62, 1) : clamp(1.22 - .22 * s.k, .88, 1))) / 2; land[i] += less; down[i].x -= less * K.far; sole(R, i, P[g + 2], Q, (g + 2) * 4, o); const u = (((s.phase - land[i]) % 1 + 1) % 1 - on + 2 * less) / (1 - on + 2 * less); o.stand = u < 0; o.up = u < 0 ? 0 : max(0, o.up - K.down[i].rise * (1 - ease(clamp(u / .2, 0, 1))) - K.down[i].fall * ease(clamp((u - .88) / .12, 0, 1))) + .016 * sin(PI * u); if (!active) Object.assign(o, R.idle.stand[i], still); });
    if (dt || !F.legs) {
      if (!active && F.legs) for (const g of F.legs) if (!g.on && !g.long) lift(g, .22, 0);
      plan(F, { h, t: s.phase, gait: goes, period: 1 / s.often, k: s.k, leap: p.leap, soles: SOLES, land, down, share, secs: active ? undefined : 1, spot, quiet: true, path: true }, dt, help?.ground || ((x, y, z) => z));
    }
  } else F.legs = null;
  if (s.mix < 1) sample(R.idle, (now + p.n * .31) * R.idle.frames / R.idle.secs, 1 - ease(s.mix));
  // what the body adds: it leans into going faster and into a turn, the shoulders turn towards what they look at, the head all the way
  const look = clamp(p.draw[5]?.[0] ?? p.look ?? 0, -1.1, 1.1), quick = goes ? clamp((far - 1) * .16 * (1 - run * .5), -.02, .07) : 0, f = clamp((F.ax * c + F.ay * n) * .030, -.11, .13) + quick, e = clamp((F.ay * c - F.ax * n) * .034, -.13, .13); let sink = 0;
  if (abs(f) + abs(e) > .004) { about(f, 0, -e, hypot(f, e), w_); for (const j of TRUNK) spin(w_, j); about(f, 0, -e, hypot(f, e) * .5, w_); spin(w_, PELVIS); }
  if (abs(look) > .01) { const wake = 1 - s.mix * .3; about(0, 1, 0, look * .22 * wake, w_); for (const j of TRUNK) if (j > SPINE) spin(w_, j); about(0, 1, 0, look * .25, w_); spin(w_, NECK); about(0, 1, 0, look * .6, w_); spin(w_, HEAD); spin(w_, HEAD + 1); }
  if (p.jolt) sink = reel(p, c, n);
  hips(R); const hop = p.leap ? sin(clamp(p.leap.t / p.leap.long, 0, 1) * PI) * .13 : 0; hang(R, REST);
  if (holds) stand(R, F, s, h, c, n, dt, hop, sink, goes); else { P[PELVIS][1] += hop - sink; P[SPINE][1] += hop - sink; hang(R, REST); }
  hang(R, TRUNK_); let o = row * 428;
  for (let j = 0; j < BONES; j++) {
    const i = j * 4, x = Q[i], y = Q[i + 1], z = Q[i + 2], w = Q[i + 3], J = R.joint[j], p_ = P[j], m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y - z * w), m2 = 2 * (x * z + y * w), m4 = 2 * (x * y + z * w), m5 = 1 - 2 * (x * x + z * z), m6 = 2 * (y * z - x * w), m8 = 2 * (x * z - y * w), m9 = 2 * (y * z + x * w), m10 = 1 - 2 * (x * x + y * y);
    out[o++] = m0; out[o++] = m1; out[o++] = m2; out[o++] = p_[0] - m0 * J[0] - m1 * J[1] - m2 * J[2]; out[o++] = m4; out[o++] = m5; out[o++] = m6; out[o++] = p_[1] - m4 * J[0] - m5 * J[1] - m6 * J[2]; out[o++] = m8; out[o++] = m9; out[o++] = m10; out[o++] = p_[2] - m8 * J[0] - m9 * J[1] - m10 * J[2];
  }
  out.set(p.draw[0], o); const blink = (now + p.n * .47) % (3.1 + motion.blink); out[o + 4] = h; out[o + 5] = p.grow; out[o + 6] = layer; out[o + 7] = clamp(min(blink / .061, (.192 - blink) / .087), 0, 1);
}
const TRUNK_ = TRUNK.filter((j) => j !== SPINE);

// Bends the legs so that the feet are where they belong. Feet as they are in the movement change nothing.
const T = [{ q: [], was: {} }, { q: [], was: {} }], A = [], H = [], G = [], E = [];
// the foot of a step, turned as it has to be: its own roll stays
const set = (t, tilt) => { times(about(1, 0, 0, t.tilt - tilt, E), 0, t.q, 0, G); return times(about(0, 1, 0, t.d, E), 0, G, 0, G); };
function stand(R, F, s, h, c, n, dt, hop, sink, goes) {
  let need = 0;
  F.legs.forEach((g, i) => {
    const t = T[i], dx = g.x - F.x, dy = g.y - F.y, hip = P[LEGS[i]], [U, L] = R.long[i], j = LEGS[i] + 2, o = sole(R, i, P[j], Q, j * 4, t.was); t.x = (c * dx + n * dy) / h; t.z = (n * dx - c * dy) / h; t.y = (g.z - F.z) / h + g.up + hop * .5; t.d = atan2(sin(g.yaw - F.a), cos(g.yaw - F.a)); t.p = g.p; t.yaw = o.yaw; t.tilt = o.p; times(about(0, 1, 0, -o.yaw, E), 0, Q, j * 4, t.q);
    // how high the ankle would be, and whether the leg reaches down to it
    over(R, i, t.x, t.z, t.y, t.p, t.d, set(t, t.p), A); const r = hypot(A[0] - hip[0], A[2] - hip[2]), most = (U + L) * .996; need = max(need, (hip[1] + hop - sink - A[1] - sqrt(max(.05, most * most - r * r))) * (g.on ? 1 : 1 - ease(clamp(g.up / .07, 0, 1))));
  });
  need = min(need, .12); F.drop += (need - F.drop) * min(1, dt * (need > F.drop ? 24 : 8)); const move = hop - sink - F.drop; for (const j of [PELVIS, SPINE]) P[j][1] += move; hang(R, REST);
  F.legs.forEach((g, i) => {
    const t = T[i], j = LEGS[i], hip = P[j], [U, L] = R.long[i], most = (U + L) * .996; let tilt = t.p; const dist = () => { over(R, i, t.x, t.z, t.y, tilt, t.d, set(t, tilt), A); return hypot(A[0] - hip[0], A[1] - hip[1], A[2] - hip[2]); }; let D = dist();
    // too far for the leg: the heel comes up, and if that is not enough, the foot has to go
    if (g.on && !(goes && t.p > -.05)) { if (D > most) { let a = -1.05, b = tilt; for (let k = 0; k < 7; k++) { tilt = (a + b) / 2; if (dist() > most) b = tilt; else a = tilt; } tilt = max(min(a, t.p), min(t.p, (g.tilt ?? t.p) - 9 * dt)); D = dist(); } if (dt && (D - most > .05 || D - most > .012 && F.legs[1 - i].on)) { g.p = tilt; lift(g, .18, s.phase); } if (!goes) g.p = tilt; } g.tilt = tilt;
    const reach = clamp(D, .3, most); for (let k = 0; k < 3; k++) A[k] = hip[k] + (A[k] - hip[k]) * reach / D;
    // the knee: a hinge, bent as the movement bends it
    const knee = P[j + 1], foot = P[j + 2], ux = knee[0] - hip[0], uy = knee[1] - hip[1], uz = knee[2] - hip[2], lx = foot[0] - knee[0], ly = foot[1] - knee[1], lz = foot[2] - knee[2]; turn(Q, j * 4, [1, 0, 0], H); let x = uy * lz - uz * ly, y = uz * lx - ux * lz, z = ux * ly - uy * lx; const flex = hypot(x, y, z) / (U * L), way = x * H[0] + y * H[1] + z * H[2] < 0 ? -1 : 1, bent = atan2(flex * way, (ux * lx + uy * ly + uz * lz) / (U * L)); if (flex > .06) { x *= way; y *= way; z *= way; } else [x, y, z] = H;
    const wish = acos(clamp((reach * reach - U * U - L * L) / (2 * U * L), -1, 1)); spin(about(x, y, z, wish - bent), j + 1); hang(R, [j + 1, j + 2]);
    // the whole leg turns until the ankle is there, and the knee follows the toes
    const ax = foot[0] - hip[0], ay = foot[1] - hip[1], az = foot[2] - hip[2], bx = A[0] - hip[0], by = A[1] - hip[1], bz = A[2] - hip[2], sx = ay * bz - az * by, sy = az * bx - ax * bz, sz = ax * by - ay * bx, by_ = atan2(hypot(sx, sy, sz), ax * bx + ay * by + az * bz); if (by_ > 1e-5) { about(sx, sy, sz, by_); spin(a_, j); spin(a_, j + 1); }
    const twist = clamp(t.d - t.yaw, -.9, .9) * .8; if (abs(twist) > .002) { about(-bx, -by, -bz, twist); spin(a_, j); spin(a_, j + 1); }
    // the foot, flat or on its ball or heel, as the step has it; the toes stay on the ground while the heel lifts
    for (let k = 0; k < 4; k++) Q[(j + 2) * 4 + k] = G[k]; spin(about(0, 1, 0, -t.yaw), j + 3); if (g.on && tilt < 0) { turn(Q, (j + 3) * 4, [0, 0, 1], v_); spin(about(1, 0, 0, atan2(v_[1], v_[2])), j + 3); } else spin(about(1, 0, 0, t.tilt - tilt), j + 3); spin(about(0, 1, 0, t.d), j + 3); hang(R, REST.filter((k) => k > j && k < j + 4));
  });
}
