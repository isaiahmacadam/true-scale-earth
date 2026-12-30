// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Moored and anchored boats near the viewer. Places, lengths and beams come from the laser scan (pipeline/14_marinas.py). All of them
// are always there, further off with fewer parts, so that nothing appears as you come closer. Every boat close by floats for itself: it rides on the water you see, wakes included, rolls at the pace of its size, and has only as
// much room as its ropes give it. Boats at anchor swing slowly.
import { Color } from 'three';
import { kitMaterial, special } from './kit.js';
import { Pool } from './scatter.js';
import { without } from './small.js';
import { slim } from './slim.js';
import { KINDS as BOATS, HULLS } from './boat-kinds.js';
import { Shape, float } from './decks.js';

const ALIVE = 260, SHADE = 80, TAU = Math.PI * 2, SAIL = 1, AIR = {};                        // m: up to here boats move, and cast shadows
// from how far away, in metres, a boat is drawn with fewer parts, and without those that would be smaller than a pixel
const SIMPLE = 110, PLAIN_FROM = 600, FAR = 1500;
export const PLAIN = [8, 9, 18].map((long, group) => BOATS.reduce((best, b, k) => (b[3] === group && (best < 0 || Math.abs(b[1] - long) < Math.abs(BOATS[best][1] - long)) ? k : best), -1));        // far off, one model of each group is enough
const share = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

// points stored as steps from one to the next, see packed() in pipeline/14_marinas.py: [x, y, x, y ...] in 1/50 m
export function points(b) { const n = b.length / 6, out = new Int32Array(n * 2); for (let k = 0; k < 2; k++) for (let i = 0, v = 0; i < n; i++) { const q = k * n + i, d = b[q] | b[q + 2 * n] << 8 | b[q + 4 * n] << 16; out[i * 2 + k] = v += (d >>> 1) ^ -(d & 1); } return out; }
// marinas.bin as the game uses it: boats as [east, north, bow, length, beam, group] and who lies at anchor
export function readBoats(d) {
  const n = d.ba.length, at = points(d.bxy), boats = new Array(n * 6), loose = new Uint8Array(n); for (let i = 0; i < n; i++) { boats[i * 6] = at[i * 2] / 50; boats[i * 6 + 1] = at[i * 2 + 1] / 50; boats[i * 6 + 2] = d.ba[i] / 256 * TAU; boats[i * 6 + 3] = d.bs[i * 2] / 10; boats[i * 6 + 4] = d.bs[i * 2 + 1] / 10; boats[i * 6 + 5] = d.bk[i] & 3; loose[i] = d.bk[i] >> 2; } return { boats, loose };
}
// which model a boat gets: always the same one for the same boat
export function modelOf(i, length, group) {
  let sum = 0, best = 0, gap = 1e9; for (let k = 0; k < BOATS.length; k++) { const b = BOATS[k]; if (b[3] !== group) continue; if (length >= b[4] && length < b[5]) sum += b[6]; if (Math.abs(b[1] - length) < gap) { gap = Math.abs(b[1] - length); best = k; } } let at = share(i, 1) * sum;
  for (let k = 0; k < BOATS.length; k++) { const b = BOATS[k]; if (b[3] === group && length >= b[4] && length < b[5] && (at -= b[6]) < 0) return k; } return best;
}

// how a model is stretched to the length and beam that pipeline/berths.py found room for
export function stretch(m, length, beam) { const [, L, B] = BOATS[m], sx = length / L, sz = Math.min(1.4 * sx, Math.max(.58 * sx, beam / B)); return [sx, Math.min(1.35, Math.sqrt(sx * sz)), sz]; }

// How one boat moves, as [heave, its speed, pitch, its speed, roll, its speed]. bow, stern, left and right: how high the water stands
// there. A boat is a weight on a soft spring: it follows long waves, and short ones only make it nod. The wind makes it `lively`,
// 1 on a usual day, and holds it at an angle, `lean`.
export function ride(s, o, dt, bow, stern, left, right, L, B, t, seed, lean = 0, lively = 1) {
  const h = Math.min(.05, dt), up = 5.2 / Math.sqrt(1 + L * .12), nod = 5.6 / Math.sqrt(1 + L * .16), roll = TAU / (1.3 + B * .42), gust = Math.sin(t * roll * .97 + seed * 9) * (.35 + .65 * Math.sin(t * .13 + seed * 40) ** 2) * .011 * lively + lean;
  s[o + 1] += ((bow + stern + left + right) / 4 - s[o]) * up * up * h; s[o + 1] *= Math.exp(-h * up * .9); s[o] += s[o + 1] * h;
  s[o + 3] += ((bow - stern) / L * .9 - s[o + 2]) * nod * nod * h; s[o + 3] *= Math.exp(-h * nod * .7); s[o + 2] += s[o + 3] * h;
  s[o + 5] += ((left - right) / B * .8 + gust - s[o + 4]) * roll * roll * h; s[o + 5] *= Math.exp(-h * roll * .3); s[o + 4] += s[o + 5] * h; if (s[o + 4] > .3) s[o + 4] = .3; else if (s[o + 4] < -.3) s[o + 4] = -.3;
}
// writes a place, a heading, bow up, right side down and three scales as a matrix
export function stand(e, o, x, y, z, a, p, q, sx, sy, sz) {
  const c = Math.cos(a), s = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), cq = Math.cos(q), sq = Math.sin(q), ux = -c * sp, uz = s * sp;       // up before the roll; the right side is (s, 0, c)
  e[o] = c * cp * sx; e[o + 1] = sp * sx; e[o + 2] = -s * cp * sx; e[o + 4] = (ux * cq + s * sq) * sy; e[o + 5] = cp * cq * sy; e[o + 6] = (uz * cq + c * sq) * sy; e[o + 8] = (s * cq - ux * sq) * sz; e[o + 9] = -cp * sq * sz; e[o + 10] = (c * cq - uz * sq) * sz; e[o + 12] = x; e[o + 13] = z; e[o + 14] = -y;
}

// What a boat looks like beyond its paint. Behind its glass there is a cabin: on some boats the curtains are drawn, and at night people
// are at home on a few. Lamps on a dock hang low: they shine up at the sides that face them, less and less with height. By day the sun
// comes back from the water and plays on the hull. The water leaves a dark line. vHome: a number from 0 to 1 for each boat.
export const HOME = .14, DRAWN = .32;      // so many are at home, and up to here the curtains are drawn
special('boat', {
  finish: `float up_ = vOwn.y, cell_ = floor(vOwn.x * 1.7), own_ = h21(vec2(cell_, floor(vOwn.w * 977.)));
    if (vKit.z > .4) {
      pane_ = 1.; lit_ = 0.; float cloth_ = step(${HOME}, vOwn.w) * step(vOwn.w, ${DRAWN}) * step(.12, own_), fold_ = .93 + .07 * sin(vOwn.x * 40. + vOwn.z * 40.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .33, .28) * fold_, cloth_);
      if (vOwn.w < ${HOME}) { lit_ = uNight * (.35 + .65 * own_) * fold_; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .40, .19), uNight); }
    } else diffuseColor.rgb *= mix(vec3(.50, .49, .40), vec3(1.), smoothstep(.02, .20 + .08 * own_, up_));`,
  normal: `if (vOwn.y < 9.) {
      vec2 at_ = cityUV(vW); if (uNight > .02 && inCity(at_)) { vec4 m_ = texture2D(uLamps, at_); float i_ = max(m_.r, 1e-4), over_ = vW.y - m_.g / i_; vec3 to_ = vec3(m_.b / i_, 0., -m_.a / i_); to_ = normalize(to_ + vec3(0., -.35 * length(to_) - .05, 0.)); emi += diffuseColor.rgb * lampHue(vW.xz) * lampSum(m_.r) * max(dot(N, to_), 0.) * exp(-max(over_, 0.) * .38) * smoothstep(-.4, .9, over_) * uNight; }
      float play_ = (1. - smoothstep(.1, 1.5, vOwn.y)) * smoothstep(.03, .2, uSun.y) * (1. - uCover); if (play_ > .01) { vec3 s_ = normalize(vec3(uSun.x, 0., uSun.z)); play_ *= max(dot(N, s_), 0.) * cityShadow(vW + N * 3.2); vec2 q_ = vec2(dot(vW.xz, vec2(-s_.z, s_.x)) * 1.6, vW.y * 2.6); float r_ = 1. - abs(vnoise(q_ + vec2(uTime * .35, uTime * .5)) + vnoise(q_ * 1.7 - vec2(uTime * .45, uTime * .3)) - 1.); emi += diffuseColor.rgb * uSunCol * play_ * r_ * r_ * r_ * r_ * .16; } }`,
});
export const boatMaterial = () => kitMaterial({ key: 'boat', slim: true, vMain: 'vOwn = vec4(position, 0.);\n#ifdef USE_INSTANCING\nvOwn.w = tone.w;\n#endif' });

// Short lists don't get a second list in Views. Fit one sphere around them each
// time the boats move, then test it separately for the eye and each shadow map.
function cullBoats({ m }) {
  let last, version;
  m.frustumCulled = true;
  m.intersectsFrustum = (frustum) => {
    if (!m.count) return true;      // Views took over the colour draw. The full list still casts shadows.
    const at = m.instanceMatrix;
    if (at !== last || at.version !== version) { m.computeBoundingSphere(); last = at; version = at.version; }
    return frustum.intersectsObject(m);
  };
}

export class Fleet {
  constructor(scene, man) {
    const b = this.b = man.boats || [], n = b.length / 6, count = BOATS.map(() => 0), mat = boatMaterial(); this.loose = man.loose || new Uint8Array(n); this.z = man.seaLevel; this.at = [1e9, 0, 0]; this.reach = 1; this.t = 0; this.live = []; this.state = new Float32Array(n * 6);
    this.model = Uint8Array.from({ length: n }, (_, i) => { const m = modelOf(i, b[i * 6 + 3], b[i * 6 + 5]); count[m]++; return m; }); this.paint = HULLS.map((h) => { const c = new Color(h); return [c.r, c.g, c.b, 1]; });
    this.count = count; this.all = []; this.ready = import('./boats.js').then((m) => this.build(scene, mat, m.BOATS)); float({ near: (...a) => this.around(...a) });
  }
  // the models come a moment after the start: nobody has to wait for them to see the city
  build(scene, mat, makes) {
    this.makes = makes;
    const { count } = this, pool = (geo, k, cast) => new Pool(scene, slim(geo), mat, Math.max(1, k), { cast, share: true }), low = makes.map(([make]) => make(true)), full = makes.map(([make]) => make(false)); this.ties = full.map((g) => g.userData.ties);
    this.near = full.map((g, k) => pool(g, count[k], true)); this.mid = low.map((g, k) => pool(g, count[k], false));
    this.near.forEach(cullBoats);
    this.far = [.7, 1.6].map((size) => PLAIN.map((k, group) => k < 0 ? null : pool(without(low[k], size), count.reduce((a, c, m) => a + (BOATS[m][3] === group ? c : 0), 0), false))); this.all = [...this.near, ...this.mid, ...this.far.flat()].filter(Boolean); this.at = [1e9, 0, 0];
  }
  // for decks.js: the boats around a place, as solid as they are drawn. Those that move are where they are now
  around(x, y, reach, see) {
    if (!this.makes) return;
    const b = this.b, key = (u, v) => Math.floor(u / 32) * 4096 + Math.floor(v / 32); if (!this.squares) { this.squares = new Map(); this.poses = new Map(); this.shapes = this.makes.map(([make]) => new Shape(() => make(true))); for (let i = 0; i < b.length; i += 6) { const k = key(b[i], b[i + 1]), l = this.squares.get(k); if (l) l.push(i); else this.squares.set(k, [i]); } }
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const i of this.squares.get(key(x + u * 32, y + v * 32)) || []) if (Math.hypot(b[i] - x, b[i + 1] - y) < b[i + 3] * .75 + reach) see(this.pose(i), this.shapes[this.model[i / 6]], `boat ${i}`);
  }
  pose(i) { let p = this.poses.get(i); if (!p) { const b = this.b, [sx, sy, sz] = stretch(this.model[i / 6], b[i + 3], b[i + 4]); this.poses.set(i, p = { x: b[i], y: b[i + 1], z: this.z, a: b[i + 2], p: 0, q: 0, sx, sy, sz }); } return p; }
  // colour of the hull, and what vHome says
  look(i) { const c = this.paint[Math.floor(share(i, 2) * this.paint.length)]; c[3] = share(i, 4); return c; }
  // sorts all boats by how far they are from the eye, nearest first, so that those that move are the first ones in every pool
  update(x, y, up = 0) {
    if (!this.near || Math.hypot(x - this.at[0], y - this.at[1], up - this.at[2]) < 15) return; this.at = [x, y, up]; this.fresh = true; for (const p of this.all) p.begin(); this.live.length = 0; const r = this.reach, b = this.b, near = [], rest = [];
    for (let i = 0; i < b.length; i += 6) { const d = Math.hypot(b[i] - x, b[i + 1] - y, up - this.z); (d < ALIVE ? near : rest).push([d, i]); } near.sort((p, q) => p[0] - q[0]);
    for (const list of [near, rest]) for (const [d, i] of list) {
      const e = d / r, g = b[i + 5], own = this.model[i / 6], m = e < PLAIN_FROM ? own : PLAIN[g], pool = e < SIMPLE ? this.near[m] : e < PLAIN_FROM ? this.mid[m] : this.far[e < FAR ? 0 : 1][g], [sx, sy, sz] = stretch(m, b[i + 3], b[i + 4]), slot = pool.n;
      if (pool.put(b[i], b[i + 1], this.z, b[i + 2], sx, sy, sz, this.look(i), 0, d < SHADE * r) && list === near) this.live.push({ i, pool, o: slot * 16, sx, sy, sz, c: Math.cos(b[i + 2]), s: Math.sin(b[i + 2]), far: d > 110, seed: share(i, 3) });
    }
    for (const p of this.all) { p.end(); p.moving = 0; } for (const l of this.live) l.pool.moving = Math.max(l.pool.moving, l.o + 16);
  }
  // what the wind does to a boat: masts catch far more of it than cabins. Looked up twice a second for each one.
  blown(l, wind, x, y, a) {
    const w = wind.at(x, y, 5, AIR), v = Math.hypot(w.x, w.y), side = v > 0 ? (w.x * Math.sin(a) - w.y * Math.cos(a)) / v : 0; l.lean = Math.max(-.06, Math.min(.06, side * v * v * (this.b[l.i + 5] === SAIL ? .0011 : .0003))); l.lively = Math.min(2.2, .35 + v * .16);
  }
  // every frame: wave(x, y) is how far the water stands above the still sea, wind the one of the city (see wind.js), if there is one
  sway(dt, wave, wind = null) {
    this.t += dt; this.turn = !this.turn; const { b, state: s, t, z } = this;
    for (const l of this.live) {
      if (l.far && !this.fresh && (l.i / 6 & 1) === +this.turn) continue; const { i, seed } = l, o = i, L = b[i + 3], B = b[i + 4], loose = this.loose[i / 6], step = l.far ? dt * 2 : dt; let x = b[i], y = b[i + 1], a = b[i + 2], c = l.c, n = l.s;
      if (loose) { const w = .2 * Math.sin(t * TAU / (70 + 40 * seed) + seed * 50) + .05 * Math.sin(t * .21 + seed * 9), k = L / 2 + 2.5; a += w; x += c * k; y += n * k; c = Math.cos(a); n = Math.sin(a); x -= c * k; y -= n * k; }        // round its anchor
      else { const u = .1 * Math.sin(t * .31 + seed * 60) + .05 * Math.sin(t * .77 + seed * 21), v = .06 * Math.sin(t * .43 + seed * 33); x += c * u - n * v; y += n * u + c * v; a += .008 * Math.sin(t * .37 + seed * 17); }      // as far as the ropes let it
      if (wind && (l.lean === undefined || (t * 2 + seed | 0) !== ((t - step) * 2 + seed | 0))) this.blown(l, wind, x, y, a);
      const p = L * .42, q = B * .45; ride(s, o, step, wave(x + c * p, y + n * p), wave(x - c * p, y - n * p), wave(x - n * q, y + c * q), wave(x + n * q, y - c * q), L, B, t, seed, l.lean, l.lively); const solid = this.poses?.get(i); if (solid) { solid.x = x; solid.y = y; solid.z = z + s[o]; solid.a = a; solid.p = s[o + 2]; solid.q = s[o + 4]; } stand(l.pool.m.instanceMatrix.array, l.o, x, y, z + s[o], a, s[o + 2], s[o + 4], l.sx, l.sy, l.sz);
    }
    this.fresh = false; for (const p of this.all) if (p.moving) { const m = p.m.instanceMatrix; if (!m.updateRanges.length) m.addUpdateRange(0, p.moving); m.needsUpdate = true; }       // a new list still on its way to the graphics card goes whole
  }
}
