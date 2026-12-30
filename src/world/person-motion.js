// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: GPT Astra 6.3 (the captured movements), Claude Opus 5.6 (strides and feet). Microsoft Rocketbox adaptations, see CREDITS.md.
// How the new people move. A captured walk belongs to one speed. Played faster it looks like a film on fast forward, so whoever hurries takes
// longer strides first and only a little quicker ones, as people do, and somebody who has to be really quick runs. Their feet hold the ground
// (life/steps.js): going aside, turning, stopping and starting are steps, never a slide. person-rig.js has the skeleton.
import { ARMS, BONES, CHEST, HEAD, LEGS, NECK, PARENT, PELVIS, SPINE, over, rig, sole, times, turn } from './person-rig.js';
import { body, ease, follow, lift, plan } from '../life/steps.js';
import { base, body as table, part, parts, whole, wrist } from './person-table.js';
import { flesh, lay, lying, onLap, seated, settle, touch } from './person-seat.js';
const { sin, cos, min, max, hypot, abs, acos, asin, atan2, sqrt, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const HOLD = 46;      // metres: farther away nobody sees whether a foot holds
const LIFT = .02;     // metres: with long strides a foot stands for a shorter part of them than in the movement, and is this much off the ground for the rest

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

// After a turn, a stop or a step aside the foot that stands can be closer to the body, or farther behind it, than the walk has it. Waiting for its
// usual moment to leave would drag it a long way behind, and the hips down with it. So the next step comes sooner, until both agree again.
function hurry(s, F, v, often, h, dt) {
  if (!F.legs || !F.gait || !s.off) return 1; const c = cos(F.a), n = sin(F.a); let q = 1;
  F.legs.forEach((g, i) => {
    const { x, left } = s.off[i], rest = ((left - s.phase) % 1 + 1) % 1; if (!g.on || !g.stand || rest > .8) return;
    const on = ((g.x - F.x) * c + (g.y - F.y) * n) / h, by = max(0, abs((g.x - F.x) * n - (g.y - F.y) * c) / h - .1), room = (on < 0 ? -hypot(on, by) : on) - x, way = v * max(0, rest / often - dt) / h, late = clamp((way - room - .09) / .08, 0, 1);
    q = max(q, 1 + late * (1 - s.run) * (clamp(min(way / max(.02, room), rest / often / max(dt, .001)), 1, max(1, mix(1.22, 1.5, clamp((v - 1.6) / .8, 0, 1)) / often)) - 1));
  });
  return q;
}

// The clock of the feet and what they do now. state: what is remembered of somebody.
export function advance(state, p, now, R) {
  const [x, z, y_, a] = p.draw[0], y = -y_, dt = clamp(now - (state.last ?? now), 0, .25), s = state; let F = s.feet;
  // whoever was out of sight for a moment has walked on meanwhile, and so have their feet
  if (F && (now - s.last > .25 || hypot(x - F.x, y - F.y) > .5 + 9 * dt)) F = null; s.last = now;
  if (!F) { F = s.feet = body(x, y, z, a, cos(a) * p.v, sin(a) * p.v); F.last = p.n % 2; } else if (dt) follow(F, x, y, z, a, dt);
  // Whoever is pushed or steps aside faster than they walk takes side steps, one foot after the other, and no long strides that carry them along
  const spot = p.clip.startsWith('jogSpot'), go = F.vx * cos(a) + F.vy * sin(a), aside = abs(F.vx * sin(a) - F.vy * cos(a)), goes = !spot && !p.clip.startsWith('stand') && (go > .12 || p.v > .12) && !(aside > (s.goes ? .45 : .3) && aside > max(0, go) * (s.goes ? 1.2 : .9)), active = spot || goes, wants = +(!!R.run && (/^(jog|trot|chase)/.test(p.clip) || goes && s.run > .5 && go > 1.9)), h = p.height;
  s.round ??= p.n % 5; s.phase ??= p.phase % 1; const fresh = s.run === undefined;      // whoever sat or lay since you first saw them hasn't walked yet either
  // off from standing: with the foot that is farther behind, seen along the way they go, while the other one stands. A run begins there too, and not in the air between two steps, and if one foot is on its way already, it is that one
  if (goes && !s.goes && F.legs) { const v = hypot(F.vx, F.vy), [dx, dy] = v > .1 ? [F.vx / v, F.vy / v] : [cos(a), sin(a)], [l, r] = F.legs.map((g) => (g.x - x) * dx + (g.y - y) * dy), i = wants && F.legs[0].on !== F.legs[1].on ? +F.legs[0].on : abs(l - r) > .06 ? +(r < l) : 1 - F.last, first = wants ? R.run : R.walk; if (s.mix < .3) { s.run = wants; s.phase = (wants ? first.land[1 - i] : first.land[i] + first.down[i].share) % 1; } } s.goes = goes;
  s.mix = fresh ? +active : clamp(s.mix + (active ? 4 : -5) * dt, 0, 1); s.run = fresh ? wants : clamp(s.run + (wants > s.run ? 4 : -4) * dt, min(s.run, wants), max(s.run, wants));
  // how often they step goes by the whole way the feet have to make, how long the strides are by the way ahead
  const v = max(.3, hypot(go, aside * 1.6)), { often: calm, k } = spot ? { often: 1 / .74, k: 0 } : pace(R, v, h, ease(s.run)), short = spot ? 1 : clamp(k / 1.35, 1, 2.2) / (1 - .3 * clamp((abs(F.turn) - 1) / 2, 0, 1)), often = calm * short * (goes ? hurry(s, F, v, calm * short, h, dt) : 1); s.often = often; s.k = spot ? 0 : max(0, go) / v * k / short;      // in a sharp turn, or thrown forward faster than anybody walks: quicker steps, and none longer than legs are
  if (active || s.mix > 0) { s.phase += (active ? 1 : .5) * often * dt; if (s.phase >= 1) { s.phase -= 1; s.round++; } }
  return { F, dt, goes, spot, active, go, aside };
}

// Where somebody faces comes from their way and from how they dodge, and the two together can whip round within a picture. A body has weight:
// it takes a moment to begin a turn and to end one, and nobody turns faster than people do. A pose of the whole body faces where it is told to.
function face(s, p, dt, whole) {
  const a = p.draw[0][3]; if (s.face === undefined) { s.face = a; s.spin = 0; return; } const off = atan2(sin(a - s.face), cos(a - s.face)); if (!dt) { if (abs(off) > .01) s.face = a; } else for (let left = dt; left > 1e-6; left -= 1 / 120) { const q = min(left, 1 / 120), to = clamp(atan2(sin(a - s.face), cos(a - s.face)) * 10, -4.5, 4.5); s.spin += clamp(to - s.spin, -45 * q, 45 * q); s.face += s.spin * q; }
  p.draw[0][3] = whole ? s.face + atan2(sin(a - s.face), cos(a - s.face)) * whole : s.face;
}

// Bumped, as in life/footwork.js: the upper body goes along with the push, the arms fly out, the knees give, and a second later they stand as before
function reel(p, c, n) {
  const { t, long, x, y, k } = p.jolt, u = t / long, w = k * (u < .14 ? ease(u / .14) : (1 - ease(clamp((u - .14) / .86, 0, 1))) * (1 - .35 * sin(clamp((u - .45) / .55, 0, 1) * PI))), f = x * c + y * n, e = y * c - x * n;
  about(f, 0, -e, .30 * w, w_); for (const j of TRUNK) spin(w_, j); for (const g of ARMS) { about(0, 0, g === ARMS[0] ? 1 : -1, .8 * w, w_); for (let j = g + 1; j < g + 10; j++) spin(w_, j); } return .045 * w;
}

// out: the table of person-batch.js. help: { ground(x, y, z), lend(rig) gives whoever has no run of their own that of a runner }
function own(R, state, p, now, help) {
  if (!R.run) help?.lend?.(R); const { F, dt, goes, spot, active, aside } = advance(state, p, now, R), s = state, h = p.height, c = cos(F.a), n = sin(F.a), run = ease(s.run), holds = !(p.d > HOLD) || !!p.leap || !!F.aside || !!F.recover, { walk } = R, r = R.run;
  // the movement itself. Longer strides move the arms and the shoulders more, too
  const far = clamp(s.k, .35, 1.4), wide = 1 + (far - 1) * .85; at.fill(0); if (run < 1) sample(walk, frame(walk, s), 1, wide, !holds); if (run > 0) sample(r, frame(r, s), run === 1 ? 1 : run, spot ? .9 : clamp(1 + (far - 1) * .6, .7, 1.25), !holds);
  if (holds) {
    hips(R); hang(R, REST); const K = run > .5 && r ? r : walk, share = r ? mix(walk.share, r.share, run) : walk.share;
    LEGS.forEach((g, i) => { land[i] = r ? mix(walk.land[i], r.land[i], run) : walk.land[i]; down[i].x = r ? mix(walk.down[i].x, r.down[i].x, run) : K.down[i].x; down[i].z = r ? mix(walk.down[i].z, r.down[i].z, run) : K.down[i].z; const o = SOLES[i], on = r ? mix(walk.down[i].share, r.down[i].share, run) : walk.down[i].share, less = on * (1 - (run > .5 ? clamp(1 / s.k, .62, 1) : clamp(1.22 - .22 * s.k, .88, 1))) / 2; land[i] += less; down[i].x -= less * K.far; sole(R, i, P[g + 2], Q, (g + 2) * 4, o); const u = (((s.phase - land[i]) % 1 + 1) % 1 - on + 2 * less) / (1 - on + 2 * less); o.stand = u < 0; o.up = max(0, o.up) + (u < 0 ? 0 : .012 * sin(PI * u) + LIFT * min(1, less / .04) * ease(min(1, min(u, 1 - u) / .14))); down[i].left = land[i] + on - 2 * less; const off = (s.off ||= [{}, {}])[i]; off.left = down[i].left; down[i].off = off.x = (down[i].x - (on - 2 * less) * (r ? mix(walk.far, r.far, run) : walk.far)) * s.k; if (!active) Object.assign(o, R.idle.stand[i], still); });
    if (dt || !F.legs) {
      if (!active && F.legs) for (const g of F.legs) if (!g.on && !g.long) lift(g, (aside > .3 ? .16 : .22) * min(1, sqrt(h)), 0);
      plan(F, { h, t: s.phase, gait: goes, period: 1 / s.often, k: s.k, step: (r ? mix(walk.far, r.far, run) : walk.far) * s.k / 2, leap: p.leap, person: p, distant: p.d > HOLD, soles: SOLES, land, down, share, secs: active ? undefined : 1, spot, quiet: true, path: true }, dt, help?.ground || ((x, y, z) => z));
    }
  } else { F.legs = null; F.rise = 0; }
  if (s.mix < 1) sample(R.idle, (now + p.n * .31) * R.idle.frames / R.idle.secs, 1 - ease(s.mix));
  // what the body adds: it leans into going faster and into a turn, the shoulders turn towards what they look at, the head all the way
  const look = clamp(p.draw[5]?.[0] ?? p.look ?? 0, -1.1, 1.1), quick = goes ? clamp((far - 1) * .16 * (1 - run * .5), -.02, .07) : 0, f = clamp((F.ax * c + F.ay * n) * .030, -.11, .13) + quick + (p.elder ? .07 : 0), e = clamp((F.ay * c - F.ax * n) * .034, -.13, .13); let sink = 0;
  if (abs(f) + abs(e) > .004) { about(f, 0, -e, hypot(f, e), w_); for (const j of TRUNK) spin(w_, j); about(f, 0, -e, hypot(f, e) * .5, w_); spin(w_, PELVIS); }
  if (abs(look) > .01) { const wake = 1 - s.mix * .3; about(0, 1, 0, look * .22 * wake, w_); for (const j of TRUNK) if (j > SPINE) spin(w_, j); about(0, 1, 0, look * .25, w_); spin(w_, NECK); about(0, 1, 0, look * .6, w_); spin(w_, HEAD); spin(w_, HEAD + 1); }
  if (p.jolt) sink = reel(p, c, n);
  else if (F.balance) for (const g of ARMS) {
    const side = g === ARMS[0] ? 1 : -1, lift = abs(F.balance) + side * F.balance * .25;
    about(-1, 0, 0, .85 * lift, w_);
    for (let j = g + 2; j < g + 10; j++) spin(w_, j);
    about(-.25, 0, side, lift, w_);
    for (let j = g + 1; j < g + 10; j++) spin(w_, j);
  }
  hips(R); const hop = F.rise || 0; hang(R, REST);
  if (holds) stand(R, F, s, h, c, n, dt, hop, sink, goes && !F.aside); else { P[PELVIS][1] += hop - sink; P[SPINE][1] += hop - sink; hang(R, REST); }
}
// whose skin is the same on a seat: the same shape (near by it is another than from afar), the same body, as broad to 5 in 100 (so that this list has an end), on as deep and as high a seat for their height
const front = (s) => s.perch?.front ?? .22, like = (R, s, p) => `${s.skin} ${built(R, s, p) ? [p.build, ...[p.body?.[1], p.body?.[3]].map((v) => Math.round((v || 1) * 20)), p.child] : ''} ${s.perch?.leans ? 'leans' : p.clip === 'sitForward' ? 'forward' : ''} ${[front(s), s.perch?.floor || 0, s.perch?.fall || 0, s.perch?.top || 0].map((v) => Math.round(v / p.height * 50))}`;
// What the table of life/gait.js adds: a whole pose such as sitting, or an arm that holds something. Both come and go softly.
const Q2 = new Float32Array(BONES * 4), at2 = new Float32Array(6), FEET = [[], []];
export function pose(out, row, state, p, now, motion, layer, help) {
  const R = rig(motion, state.person), s = state, h = p.height, dt = clamp(now - (s.then ?? now), 0, .25), fresh = s.then === undefined || now - s.then > .6, to = whole(p.clip), k = s.whole = fresh ? +to : clamp((s.whole || 0) + (to ? 4 : -4) * dt, 0, 1), own_ = parts(p.clip), S = s.parts ||= { L: 0, R: 0, H: 0 }; s.then = now; if (fresh || k === 1) s.face = undefined; face(s, p, dt, ease(k));
  if (k < 1) own(R, s, p, now, help); else { s.feet = null; s.mix = 0; }
  const m = base(p); for (const w in S) { S[w] = fresh ? +own_.includes(w) : clamp(S[w] + (own_.includes(w) ? 4 : -4) * dt, 0, 1); if (S[w] > 0 && k < 1) { if (own_.includes(w)) keep(s, w, m); part(R, own_.includes(w) ? m : s.held[w], Q, w, ease(S[w])); } }
  let lap = 0; if (k > 0) {
    const n = help?.shape?.n ?? s.skin; if (seated(p) === 1 && (!s.flesh || n !== s.skin)) { s.skin = n; s.flesh = R.flesh?.get(like(R, s, p)); }
    const e = ease(k), hip = table(R, m, Q2, at2, FEET); lap = settle(R, s, p, Q2, at2, FEET, hip); at2[1] += lay(s, p, dt); const look = clamp(p.draw[5]?.[0] ?? p.look ?? 0, -1.1, 1.1);
    if (abs(look) > .01) for (const [j, by] of [[NECK, .35], [HEAD, 1], [HEAD + 1, 1]]) { times(about(0, 1, 0, look * by, w_), 0, Q2, j * 4, b_); for (let n = 0; n < 4; n++) Q2[j * 4 + n] = b_[n]; }
    for (let j = 0; j < BONES * 4; j += 4) { const f = Q[j] * Q2[j] + Q[j + 1] * Q2[j + 1] + Q[j + 2] * Q2[j + 2] + Q[j + 3] * Q2[j + 3] < 0 ? -e : e; for (let n = 0; n < 4; n++) Q[j + n] = e < 1 ? Q[j + n] * (1 - e) + Q2[j + n] * f : Q2[j + n]; const l = 1 / hypot(Q[j], Q[j + 1], Q[j + 2], Q[j + 3]); for (let n = 0; n < 4; n++) Q[j + n] *= l; }
    for (let n = 0; n < 3; n++) { P[PELVIS][n] = mix(P[PELVIS][n], at2[n], e); P[SPINE][n] = mix(P[SPINE][n], at2[n] + at2[n + 3], e); } hang(R, REST);
    LEGS.forEach((g, i) => { const f = FEET[i], a = P[g + 2], [U, L] = R.long[i], w = e * f[3]; if (w < .01) return; for (let n = 0; n < 3; n++) A[n] = mix(a[n], f[n], w); const D = hypot(A[0] - P[g][0], A[1] - P[g][1], A[2] - P[g][2]); bend(R, g, U, L, clamp(D, .2, (U + L) * .998), D, 0); hang(R, [g + 1, g + 2, g + 3]); });
  }
  const what = help?.thing; if (what) grip(R, ARMS[what.side], what.grip); hang(R, TRUNK_);
  ARMS.forEach((g, i) => { const n = i ? 'R' : 'L', a = ease(S[n]) * (1 - ease(k)), e = ease(k), from = own_.includes(n) || k > 0 ? m : s.held?.[n]; if (a + e < .01) return; if (e > 0) { wrist(R, m, i, true, Q, P, A); A[1] = onLap(s, p, A[1] + lap, A[2], P[LEGS[i]], P[LEGS[i] + 1]); } if (a > 0) wrist(R, from, i, false, Q, P, H); for (let c = 0; c < 3; c++) G[c] = P[g + 3][c] * (1 - a - e) + (e > 0 ? A[c] * e : 0) + (a > 0 ? H[c] * a : 0); arm(R, g, G); });
  const B = built(R, s, p); let o = row * 428;
  if (B && !B.head) ARMS.forEach((g) => { turn(Q, CHEST * 4, [(B.out - 1) * R.joint[g][0], 0, 0], a_); const [x, y, z] = a_; turn(Q, CHEST * 4, [(B.out - 1) * R.joint[g + 1][0], 0, 0], a_); for (let j = g; j < g + 10; j++) { const d = j > g ? a_ : [x, y, z]; for (let k = 0; k < 3; k++) P[j][k] += d[k]; } });
  if (B?.head) for (let k = 0; k < 3; k++) P[HEAD + 1][k] = P[HEAD][k] + (P[HEAD + 1][k] - P[HEAD][k]) * B.head;
  for (let j = 0; j < BONES; j++) {
    const i = j * 4, x = Q[i], y = Q[i + 1], z = Q[i + 2], w = Q[i + 3], J = R.joint[j], p_ = P[j], m0 = 1 - 2 * (y * y + z * z), m1 = 2 * (x * y - z * w), m2 = 2 * (x * z + y * w), m4 = 2 * (x * y + z * w), m5 = 1 - 2 * (x * x + z * z), m6 = 2 * (y * z - x * w), m8 = 2 * (x * z - y * w), m9 = 2 * (y * z + x * w), m10 = 1 - 2 * (x * x + y * y); if (B) { o = broad(out, o, B[j], m0, m1, m2, m4, m5, m6, m8, m9, m10, J, p_); continue; }
    out[o++] = m0; out[o++] = m1; out[o++] = m2; out[o++] = p_[0] - m0 * J[0] - m1 * J[1] - m2 * J[2]; out[o++] = m4; out[o++] = m5; out[o++] = m6; out[o++] = p_[1] - m4 * J[0] - m5 * J[1] - m6 * J[2]; out[o++] = m8; out[o++] = m9; out[o++] = m10; out[o++] = p_[2] - m8 * J[0] - m9 * J[1] - m10 * J[2];
  }
  // the skin of this body, measured once for a seat, for everybody with this body, and once for each way to sit or lie on the ground (person-seat.js)
  if (help?.shape && k === 1) {
    if (!s.flesh && seated(p) === 1) { (R.flesh ||= new Map()).set(like(R, s, p), flesh(out, row, help.shape, P[LEGS[0]], P[LEGS[0] + 1], front(s) / h, s.ahead, s.perch?.tilt, s.perch?.top ? s.perch.top / h : .32)); return pose(out, row, state, p, now, motion, layer, help); }
    if (lying(p) && s.lies?.[p.clip] === undefined) { const l = s.lies ||= {}, first = !Object.keys(l).length; l[p.clip] = clamp((s.lie || 0) + touch(out, row, help.shape), -.03, .1); if (first) { s.lie = undefined; return pose(out, row, state, p, now, motion, layer, help); } }
  }
  out.set(p.draw[0], o); const blink = (now + p.n * .47) % (3.1 + motion.blink); out[o + 4] = h; out[o + 5] = p.grow; out[o + 6] = layer; out[o + 7] = clamp(min(blink / .061, (.192 - blink) / .087), 0, 1) + (p.tone2?.[3] > 2 ? 2 : 0);
}
// bends an arm until the wrist is at `to`. The hand keeps the way it points
function arm(R, g, to) {
  const a = g + 1, b = g + 2, J = R.joint, S = P[a], U = hypot(...J[b].map((v, k) => v - J[a][k])), L = hypot(...J[g + 3].map((v, k) => v - J[b][k])), E = P[b], W = P[g + 3], ux = E[0] - S[0], uy = E[1] - S[1], uz = E[2] - S[2], lx = W[0] - E[0], ly = W[1] - E[1], lz = W[2] - E[2], x = uy * lz - uz * ly, y = uz * lx - ux * lz, z = ux * ly - uy * lx, flex = hypot(x, y, z) / (U * L), D = hypot(to[0] - S[0], to[1] - S[1], to[2] - S[2]) || 1, reach = clamp(D, .16, (U + L) * .998);
  if (flex > .02) { spin(about(x, y, z, acos(clamp((reach * reach - U * U - L * L) / (2 * U * L), -1, 1)) - atan2(flex, (ux * lx + uy * ly + uz * lz) / (U * L))), b); hang(R, [b, g + 3]); }
  const ax = W[0] - S[0], ay = W[1] - S[1], az = W[2] - S[2], bx = to[0] - S[0], by = to[1] - S[1], bz = to[2] - S[2], sx = ay * bz - az * by, sy = az * bx - ax * bz, sz = ax * by - ay * bx, w = atan2(hypot(sx, sy, sz), ax * bx + ay * by + az * bz); if (w > 1e-5) { about(sx, sy, sz, w); spin(a_, a); spin(a_, b); } hang(R, FINGERS[g === ARMS[0] ? 0 : 1]);
}
const FINGERS = ARMS.map((g) => Array.from({ length: 9 }, (_, k) => g + 1 + k));
// Whoever is heavy or muscular gets the body of somebody average, made broader: a limb across its length, the trunk to the sides and to the
// front. Feet, hands and the height stay. p.body[1] is how broad life/wardrobe.js wants them.
function built(R, s, p) {
  if (s.built !== undefined) return s.built; if (p.child) return s.built = young(p.body?.[3] ?? 1); const b = (p.body?.[1] ?? 1) - 1, fat = p.build === 'heavy'; if (!fat && p.build !== 'muscular' || s.person.build === 'muscular') return s.built = null;
  const W = Array.from({ length: BONES }, () => [1, 0, 0, 0, 1, 0, 0, 0, 1]), trunk = (j, x, z) => { W[j] = [1 + x, 0, 0, 0, 1, 0, 0, 0, 1 + z]; }, limb = (j, k, e) => { const a = R.joint[k].map((v, n) => v - R.joint[j][n]), l = hypot(...a); W[j] = W[j].map((v, n) => (n % 4 ? 0 : 1 + e) - e * a[n % 3] * a[Math.floor(n / 3)] / l / l); };
  const [side, front, belly] = fat ? [.05 + b * .85, .06 + b * 1.1, .10 + b * 1.7] : [.02 + b * .9, .02 + b * .6, 0]; trunk(PELVIS, fat ? side * .9 : 0, fat ? belly * .8 : 0); trunk(SPINE, fat ? side : side * .3, belly); trunk(2, fat ? side : side * .5, belly); trunk(CHEST, side, front); trunk(NECK, side * .7, front * .7); if (fat) for (const j of [HEAD, HEAD + 1]) trunk(j, side * .35, side * .2);
  const arm = fat ? side * .9 : .05 + b * 1.3; for (const g of ARMS) { trunk(g, side, front); limb(g + 1, g + 2, arm); limb(g + 2, g + 3, arm * .6); } for (const g of LEGS) { limb(g, g + 1, fat ? side * .9 : b * .7); limb(g + 1, g + 2, fat ? side * .7 : b * .5); } W.out = 1 + side; return s.built = W;
}
// The children are modelled at about eleven. Smaller ones get a larger head for their height, as life/wardrobe.js has it.
function young(k) { const W = Array.from({ length: BONES }, () => ONE); W[HEAD] = W[HEAD + 1] = [k, 0, 0, 0, k, 0, 0, 0, k]; W.out = 1; W.head = k; return W; }
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function broad(out, o, w, a, b, c, d, e, f, g, h, i, J, at) {
  for (const [k, x, y, z] of [[0, a, b, c], [1, d, e, f], [2, g, h, i]]) { const u = x * w[0] + y * w[3] + z * w[6], v = x * w[1] + y * w[4] + z * w[7], t = x * w[2] + y * w[5] + z * w[8]; out[o++] = u; out[o++] = v; out[o++] = t; out[o++] = at[k] - u * J[0] - v * J[1] - t * J[2]; } return o;
}
// Fingers close around what they hold: towards the palm, which lies where the thumb is not
function grip(R, g, [a, b]) {
  const J = R.joint, h = g + 3, d = J[h + 3].map((v, k) => v - J[h][k]), t = J[h + 1].map((v, k) => v - J[h][k]), k = g === ARMS[0] ? 1 : -1, px = k * (d[1] * t[2] - d[2] * t[1]), py = k * (d[2] * t[0] - d[0] * t[2]), pz = k * (d[0] * t[1] - d[1] * t[0]);
  for (const [j, by] of [[3, a], [4, b], [5, a], [6, b]]) { about(d[1] * pz - d[2] * py, d[2] * px - d[0] * pz, d[0] * py - d[1] * px, by, w_); times(Q, h * 4, w_, 0, b_); for (let n = 0; n < 4; n++) Q[(h + j) * 4 + n] = b_[n]; }
}
// Straight after pose(): what they hold, at their wrist, turned with the chest or hanging straight down
export function carry(out, row, from, what) {
  const o = row * 428, p = P[ARMS[what.side] + 3], q = CHEST * 4, x = Q[q], y = Q[q + 1], z = Q[q + 2], w = Q[q + 3]; out.set(what.free ? [1, 0, 0, p[0], 0, 1, 0, p[1], 0, 0, 1, p[2]] : [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), p[0], 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), p[1], 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), p[2]], o);
  for (let i = 420; i < 428; i++) out[o + i] = out[from * 428 + i]; out[o + 426] = -1;
}
// what an arm did last, for as long as it takes to let go
function keep(s, w, m) { const l = s.held ||= {}; (l[w] ||= new Float32Array(m.length)).set(m); }
const TRUNK_ = TRUNK.filter((j) => j !== SPINE);

// Bends the legs so that the feet are where they belong. Feet as they are in the movement change nothing.
const TOE = [0, 0, .08], BELOW = LEGS.map((g) => [g + 1, g + 2, g + 3]), T = [{ q: [], was: {} }, { q: [], was: {} }], A = [], H = [], G = [], E = [];
// the foot of a step, turned as it has to be: its own roll stays
const set = (t, tilt) => { times(about(1, 0, 0, t.tilt - tilt, E), 0, t.q, 0, G); return times(about(0, 1, 0, t.d, E), 0, G, 0, G); };
// bends a leg until its ankle is at A. U, L: how long thigh and calf are, D: how far away A is, reach: how far the leg goes
function bend(R, j, U, L, reach, D, twist) {
  const hip = P[j]; for (let k = 0; k < 3; k++) A[k] = hip[k] + (A[k] - hip[k]) * reach / D;
  // the knee: a hinge, bent as the movement bends it
  const knee = P[j + 1], foot = P[j + 2], ux = knee[0] - hip[0], uy = knee[1] - hip[1], uz = knee[2] - hip[2], lx = foot[0] - knee[0], ly = foot[1] - knee[1], lz = foot[2] - knee[2]; turn(Q, j * 4, [1, 0, 0], H); let x = uy * lz - uz * ly, y = uz * lx - ux * lz, z = ux * ly - uy * lx; const flex = hypot(x, y, z) / (U * L), way = x * H[0] + y * H[1] + z * H[2] < 0 ? -1 : 1, bent = atan2(flex * way, (ux * lx + uy * ly + uz * lz) / (U * L)); if (flex > .06) { x *= way; y *= way; z *= way; } else [x, y, z] = H;
  const wish = acos(clamp((reach * reach - U * U - L * L) / (2 * U * L), -1, 1)); spin(about(x, y, z, wish - bent), j + 1); hang(R, [j + 1, j + 2]);
  // the whole leg turns until the ankle is there, and the knee follows the toes half of the way: the other half is in the ankle
  const ax = foot[0] - hip[0], ay = foot[1] - hip[1], az = foot[2] - hip[2], bx = A[0] - hip[0], by = A[1] - hip[1], bz = A[2] - hip[2], sx = ay * bz - az * by, sy = az * bx - ax * bz, sz = ax * by - ay * bx, by_ = atan2(hypot(sx, sy, sz), ax * bx + ay * by + az * bz); if (by_ > 1e-5) { about(sx, sy, sz, by_); spin(a_, j); spin(a_, j + 1); }
  if (abs(twist) > .002) { about(-bx, -by, -bz, twist); spin(a_, j); spin(a_, j + 1); }
}
function stand(R, F, s, h, c, n, dt, hop, sink, goes) {
  let need = 0;
  F.legs.forEach((g, i) => {
    const t = T[i], dx = g.x - F.x, dy = g.y - F.y, hip = P[LEGS[i]], [U, L] = R.long[i], j = LEGS[i] + 2, o = sole(R, i, P[j], Q, j * 4, t.was); t.x = (c * dx + n * dy) / h; t.z = (n * dx - c * dy) / h; t.y = (g.z - F.z) / h + g.up; t.d = atan2(sin(g.yaw - F.a), cos(g.yaw - F.a)); t.p = g.p; t.yaw = o.yaw; t.tilt = o.p;
    // A side step lands flat. The captured walk can already be rolling that shoe onto its edge. It takes a tenth of a second to get from one to the other
    const flat = g.flat = clamp((g.flat ?? 0) + (F.aside || g.hop ? 1 : -1) * dt * 10, 0, 1); t.sideStep = flat === 1; times(about(0, 1, 0, -o.yaw, E), 0, Q, j * 4, t.q);
    if (flat) { const q = t.q, to = (1 - flat) * (q[3] < 0 ? -1 : 1), w = to * q[3] + flat, l = hypot(to * q[0], to * q[1], to * q[2], w); q[0] *= to / l; q[1] *= to / l; q[2] *= to / l; q[3] = w / l; t.tilt *= 1 - flat; }
    // how high the ankle would be, and whether the leg reaches down to it
    const roll = g.on && goes ? clamp((-.05 - t.p) * 2, 0, .3) : 0;      // the foot behind rolls farther over its ball before the hips have to come down
    over(R, i, t.x, t.z, t.y, t.p - roll, t.d, set(t, t.p - roll), A); const r = hypot(A[0] - hip[0], A[2] - hip[2]), most = (U + L) * .985; need = max(need, (hip[1] + hop - sink - A[1] - sqrt(max(.05, most * most - r * r))) * (g.on ? 1 : 1 - ease(clamp(g.up / .07, 0, 1))));
  });
  need = min(need, .12); F.drop += (need - F.drop) * min(1, dt * (need > F.drop ? 24 : 8)); const move = hop - sink - F.drop; for (const j of [PELVIS, SPINE]) P[j][1] += move; hang(R, REST);
  F.legs.forEach((g, i) => {
    const t = T[i], j = LEGS[i], hip = P[j], [U, L] = R.long[i], most = (U + L) * .996; let tilt = t.p; const dist = () => { over(R, i, t.x, t.z, t.y, tilt, t.d, set(t, tilt), A); return hypot(A[0] - hip[0], A[1] - hip[1], A[2] - hip[2]); }; let D = dist();
    // too far for the leg: the heel comes up, and if that is not enough, the foot has to go, or the other one if this one has only just come down. In a walk it goes a little earlier than usual, with the swing it would have had anyway
    if (g.on && !(goes && t.p > -.05)) { if (D > most) { let a = -1.05, b = tilt; for (let k = 0; k < 7; k++) { tilt = (a + b) / 2; if (dist() > most) b = tilt; else a = tilt; } tilt = max(min(a, t.p), min(t.p, (g.tilt ?? t.p) - 9 * dt)); D = dist(); } if (dt && (D - most > .05 || D - most > .012 && F.legs[1 - i].on)) { g.p = tilt; const rest = ((down[i].left - s.phase) % 1 + 1) % 1; const o = F.legs[1 - i]; if (goes && rest < min(.3, (((down[i].left - land[i]) % 1 + 1) % 1) / 2)) { lift(g, 0, s.phase); g.early = true; } else if (!goes && g.since < .12 && o.on) lift(o, .18 * min(1, sqrt(h)), 0); else lift(g, .18, s.phase); } if (!goes) g.p = tilt; } g.tilt = tilt;
    // a leg in the air doesn't snap straight: it comes to its full length softly, and stands on it from where it was
    const soft = most * .97, give = D > soft ? D - soft - (most - soft) * (1 - Math.exp((soft - D) / (most - soft))) : 0, ends = g.on && goes && !g.long ? 1 - (((down[i].left - s.phase) % 1 + 1) % 1) / s.often / .06 : 0; g.soft = max(ends, clamp((g.soft || 0) * (g.on ? max(0, 1 - dt * 14) : 1) + (g.on ? 0 : dt * 24), 0, 1)); bend(R, j, U, L, clamp(D - give * g.soft, .3, most), D, clamp(t.d - t.yaw, -.9, .9) * .5);
    // the foot, flat or on its ball or heel, as the step has it; the toes stay on the ground while the heel lifts. In the air they start from how the movement holds them, also while the foot turns flat
    for (let k = 0; k < 4; k++) Q[(j + 2) * 4 + k] = G[k];
    if (t.sideStep) Q.set(g.on && tilt < 0 ? about(0, 1, 0, t.d) : G, (j + 3) * 4);
    else { spin(about(0, 1, 0, -t.yaw), j + 3); if (g.on && tilt < 0 && !goes) { turn(Q, (j + 3) * 4, [0, 0, 1], v_); spin(about(1, 0, 0, atan2(v_[1], v_[2])), j + 3); } else spin(about(1, 0, 0, t.was.p - tilt), j + 3); spin(about(0, 1, 0, t.d), j + 3); }
    hang(R, BELOW[i]);
    // and however far the heel is up, they lie on the ground and not in it
    const o = (j + 3) * 4, ball = P[j + 3][1] - R.joint[j + 3][1] - (g.z - F.z) / h; turn(Q, o, TOE, v_); const dips = asin(clamp(-v_[1] / TOE[2], -1, 1)), may = asin(clamp(ball / TOE[2], 0, 1)); if (dips > may) spin(about(v_[2], 0, -v_[0], may - dips), j + 3);
  });
}
