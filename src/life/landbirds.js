// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The birds of the streets and parks: crows, pigeons, robins, starlings and juncos on the ground and on lamps, and swallows over the
// water in summer. A slow walker may come close, then they walk away; whoever is quick makes the whole flock fly up, circle and come
// down somewhere else. Which birds, when and where is in the city's wildlife.json, under "land". Nothing drawn here, see world/birds.js.
import { daylight, dayOfYear } from './calendar.js';
import { along, circling, forward, move, path, smooth, wings } from './flight.js';
import { Commute, Murmuration } from './roost.js';
import { TAU, clamp, ease, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, abs, sqrt, PI } = Math;

// sp: number of the species in world/birds.js; walk: m/s, hops: with both feet, runs: a few quick steps and a stop; shy: metres for a slow walker; apart: metres
// between two of them; fly: m/s; beat: wing beats a second; glide: share of the flight with still wings; perch: sits on lamps too; circles: how often a flight goes round first. Speeds and distances are guesses.
export const KIND = {
  crow: { sp: 0, walk: .38, shy: 5, apart: 1.9, fly: 11, beat: 3.6, glide: .06, perch: 1, circles: .2 },
  pigeon: { sp: 1, walk: .30, shy: 1.7, apart: .62, fly: 14, beat: 6.5, glide: .12, perch: .3, circles: .75 },
  robin: { sp: 2, walk: 1.1, runs: 1, shy: 5, apart: 4.5, fly: 10, beat: 6, glide: .1, circles: 0 },
  starling: { sp: 3, walk: .42, shy: 6, apart: .7, fly: 15, beat: 9, glide: .35, perch: .3, circles: .7 },
  junco: { sp: 4, walk: .55, hops: 1, shy: 4, apart: .9, fly: 8, beat: 9, glide: .2, circles: 0 },
  swallow: { sp: 5, fly: 9, beat: 6, glide: .5 },
};
const LAMP = { 22: 3.52, 23: 3.62 }, SPOTS = 170, FAR = 170, P = [0, 0, 0, 0];      // height of the lamps that something can sit on, by object kind

export class LandBirds {
  constructor(waters, place, man = {}) {
    this.w = waters; this.place = place; this.where = man.where; this.flocks = []; this.max = 40; this.at = [1e9, 0]; this.spots = { lawn: [], square: [], lamp: [], water: [] }; this.look = null; this.t = 0; this.sun = {};
    this.sky = [place.commute && new Commute(waters, place.commute, KIND.crow), ...(place.dances || []).map((d) => new Murmuration(waters, d, KIND.starling))].filter(Boolean); this.crows = this.sky.find((s) => s instanceof Commute);
  }
  get list() { return this.flocks.flatMap((f) => f.birds); }
  call() { return !!this.crows?.call(); }

  // sunrise and sunset in the middle of the month
  light(month) { if (this.sun.month !== month) { const s = this.where ? daylight(2026, dayOfYear(2026, month, 15), this.where) : {}; this.sun = { month, rise: s.rise ?? 6, set: s.set ?? 19 }; } return this.sun; }

  clear(x, y) { const S = this.w.sky; return S.top(x, y) - this.w.terrain.ground(x, y) < .5 && this.w.surface(x, y) === null; }
  lawn(x, y) { return !!this.w.city.soft?.(x, y) && !this.w.city.sand?.(x, y) && !this.w.kept(x, y) && this.clear(x, y) && !this.w.sky.deck(x, y); }
  hard(x, y) { const c = this.w.city; return c.step(x, y) > 0 && !c.soft?.(x, y) && !c.wood?.(x, y) && this.clear(x, y); }
  fits(f, x, y) { return f.on === 'lawn' ? this.lawn(x, y) : this.hard(x, y); }
  room(test, x, y, r) { if (!test.call(this, x, y)) return false; for (let k = 0; k < 6; k++) if (!test.call(this, x + cos(k * PI / 3) * r, y + sin(k * PI / 3) * r)) return false; return true; }
  // Looks for places to be, a few at a time so that no picture has to wait for it
  survey(x, y) { this.at = [x, y]; this.look = { x, y, i: 0, s: { lawn: [], square: [], lamp: [], water: [] } }; for (const t of this.w.city.near(x, y, 120)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const h = LAMP[o[i + 4]]; if (h && hypot(o[i] - x, o[i + 1] - y) < 120) this.look.s.lamp.push([o[i], o[i + 1], o[i + 2] + h]); } }
  search(n) {
    const W = this.w, { x, y, s } = this.look; for (; n-- > 0 && this.look.i < SPOTS; this.look.i++) {
      const i = this.look.i, a = i * 2.39996 + .7, r = 7 + 120 * sqrt(i / SPOTS), u = x + cos(a) * r, v = y + sin(a) * r;
      if (this.room(this.lawn, u, v, 3)) s.lawn.push([u, v]); else if (this.room(this.hard, u, v, 5)) s.square.push([u, v]); else if (this.place.birds.some((p) => p.where === 'water') && W.open(u, v, 24)) s.water.push([u, v]);
    }
    if (this.look.i >= SPOTS) { this.spots = s; this.look = null; if (this.wide) { this.fresh = 1.5; this.wide = false; } }
  }
  update(dt, me, { month = 6, hour = 13 }) {
    const W = this.w; this.t += dt; const sun = this.light(month), up = hour > sun.rise - .3 && hour < sun.set + .35, far = hypot(me.x - this.at[0], me.y - this.at[1]); for (const s of this.sky) s.update(dt, me, { month, hour, sun });
    if (far > 40 || (this.version !== W.city.version && this.t % 2 < dt)) { this.version = W.city.version; this.wide ||= far > 80; this.survey(me.x, me.y); } if (this.look) this.search(this.wide ? 16 : 5); this.fresh = max(0, (this.fresh || 0) - dt);
    this.flocks = this.flocks.filter((f) => { f.birds = f.birds.filter((b) => (b.d = hypot(b.x - me.x, b.y - me.y)) < FAR + (b.path ? 90 : 20) && !b.gone); return f.birds.length; });
    if (up && (this.fresh || W.rnd() < dt * .35)) this.settle(me, month); for (const f of this.flocks) { f.up = up; f.kind === 'swallow' ? this.hunt(f, dt) : this.flock(f, dt, me); }
  }
  // one flock more, where there is room for one
  settle(me, month) {
    const W = this.w, p = W.pick(this.place.birds), K = KIND[p.kind], want = p.months[month - 1], at = p.at && p.at.filter((q) => hypot(q[0] - me.x, q[1] - me.y) < 130); if (!K || (p.at && !at.length)) return;
    const here = this.flocks.filter((f) => f.p === p), most = p.at ? 2 : (p.often ?? 2) * want; if (here.length >= most || W.rnd() > want * 1.2) return; const n = max(1, Math.round(W.rnd(p.flock[0], p.flock[1]) * min(1.15, .5 + want * .5) * min(1, this.max / 34))); if (this.list.length + n > this.max) return;
    let s = null; const good = (q) => { const d = hypot(q[0] - me.x, q[1] - me.y); return d > (this.fresh ? 8 : 55) && !this.flocks.some((f) => hypot(f.x - q[0], f.y - q[1]) < (f.p === p ? 24 : 9)); };
    for (let i = 0; i < 12 && !s; i++) { let q; if (p.at) { const c = W.pick(at), a = W.rnd(TAU), r = W.rnd(c[2] || 20); q = [c[0] + cos(a) * r, c[1] + sin(a) * r]; if (!this.room(this.hard, ...q, 1.1)) continue; } else { const l = this.spots[p.where]; if (!l?.length) return; q = W.pick(l); } if (good(q)) s = q; } if (!s) return;
    const f = { p, kind: p.kind, K, x: s[0], y: s[1], z: s[2], on: p.where === 'lawn' ? 'lawn' : p.where, rest: W.rnd(20, 70), scares: 0, birds: [] }; for (let i = 0; i < n; i++) { const b = this.bird(f, i, n, month); if (b) f.birds.push(b); } if (f.birds.length) this.flocks.push(f);
  }
  bird(f, i, n, month) {
    const W = this.w, K = f.K, r = K.apart * sqrt(i + .3) * W.rnd(.75, 1.2), a = i * 2.4 + W.rnd(.9), b = { f, sp: K.sp, x: f.x + cos(a) * r, y: f.y + sin(a) * r, z: f.z || 0, a: W.rnd(TAU), v: 0, size: W.rnd(.95, 1.05), look: this.looks(f.kind, month), state: 'stand', t: W.rnd(3), peck: 0, yaw: 0, yawTo: 0, step: 0, hop: 0, flap: null, pitch: 0, bank: 0, tone: W.rnd(), d: 99 };
    if (f.kind === 'swallow') { Object.assign(b, { x: f.x, y: f.y, z: W.surface(f.x, f.y) + 3, flap: 0, r: W.rnd(9, 20), w: W.rnd(TAU), way: W.rnd() < .5 ? 1 : -1 }); return b; } if (f.on === 'lamp') { b.x = f.x; b.y = f.y; return i ? null : b; }
    if (!this.fits(f, b.x, b.y)) return null; b.z = W.terrain.surface(b.x, b.y, W.terrain.ground(b.x, b.y) + 1.2); return b;
  }
  // the coat: starlings are spotted in winter; one pigeon in a few is dark, brown or pied, as in every city flock (their shares are a guess)
  looks(kind, month) { const r = this.w.rnd(); return kind === 'starling' ? +(month > 2 && month < 9) : kind === 'pigeon' ? r < .55 ? 0 : r < .84 ? 1 : r < .93 ? 2 : 3 : kind === 'robin' || kind === 'junco' ? +(r < .45) : 0; }

  flock(f, dt, me) {
    const W = this.w; f.rest -= dt; let near = 0, by = null; for (const t of W.threats) for (const b of f.birds) { if (b.path || b.z > t[2] + 9) continue; const q = (f.K.shy + t[3] * .85) / max(.1, hypot(t[0] - b.x, t[1] - b.y, (t[2] - b.z) * .8)); if (q > near) { near = q; by = t; } }
    if (near > 1 && !f.birds.some((b) => b.path)) { if ((f.tried = (f.tried ?? 0) - dt) < 0) { f.tried = .4; f.scares++; this.leave(f, by, f.scares > 3); } } else if ((f.rest < 0 || !f.up) && f.birds.every((b) => !b.path)) { f.rest = W.rnd(35, 110); this.leave(f, null, !f.up || W.rnd() < .25); }
    for (const b of f.birds) b.path ? this.fly(b, f, dt) : b.act ? b.act(dt) : f.on === 'lamp' ? this.sit(b, dt) : this.walk(b, f, dt, by, near);
  }
  // Up together, and down again at another place, or away over the roofs. A flock that finds no way stays where it is.
  leave(f, by, away) {
    const W = this.w, S = W.sky, K = f.K, z0 = max(...f.birds.map((b) => b.z)), from = [f.x, f.y], dir = by ? atan2(f.y - by[1], f.x - by[0]) : W.rnd(TAU); let p = null, to = null, on = f.on;
    for (let i = 0; i < 9 && !(p?.top < z0 + 18) && !away; i++) {
      on = K.perch && W.rnd() < K.perch * .5 && f.birds.length < 2 && this.spots.lamp.length ? 'lamp' : f.on === 'lamp' ? f.p.where === 'lamp' ? 'lamp' : 'lawn' : f.on; const here = f.p.at && f.on !== 'lamp', l = on === 'lamp' ? this.spots.lamp : this.spots[on === 'lawn' ? 'lawn' : 'square'];
      if (here) { const c = f.p.at.reduce((a, b) => hypot(a[0] - f.x, a[1] - f.y) < hypot(b[0] - f.x, b[1] - f.y) ? a : b), a = W.rnd(TAU), r = W.rnd(c[2] || 20); to = [c[0] + cos(a) * r, c[1] + sin(a) * r]; if (!this.room(this.hard, ...to, 1.1)) { to = null; continue; } } else if (l.length) to = W.pick(l); else break;
      const d = hypot(to[0] - f.x, to[1] - f.y); if (d < (here ? 7 : 14) || d > 100 || W.threats.some((t) => hypot(t[0] - to[0], t[1] - to[1]) < K.shy + 6 + t[3]) || this.flocks.some((o) => o !== f && hypot(o.x - to[0], o.y - to[1]) < 5)) { to = null; continue; }
      const end = to[2] ?? W.terrain.surface(to[0], to[1], W.terrain.ground(to[0], to[1]) + 1.2), mid = [(f.x + to[0]) / 2, (f.y + to[1]) / 2], round = W.rnd() < K.circles, r = W.rnd(9, 19), wide = min(3, .5 + sqrt(f.birds.length) * .55), high = round ? W.rnd(7, 15) : 2.5 + d * .06;
      const q = round ? path(S, circling(from, to, [mid[0] + W.rnd(-6, 6), mid[1] + W.rnd(-6, 6)], max(r, d * .55), W.rnd() < .5 ? 1 : 0, W.rnd() < .5 ? 1 : -1), { from: z0, to: end, high, wide }) : path(S, [from, [mid[0] + W.rnd(-.15, .15) * d, mid[1] + W.rnd(-.15, .15) * d], to], { from: z0, to: end, high, wide, free: 1 }); if (q && q.top < (p?.top ?? z0 + 45)) { p = q; Object.assign(p, { end, to, on }); }
    }
    if (p) ({ to, on } = p); else { to = null; for (let k = 0; k < 9 && !p; k++) { const a = dir + (k + 1 >> 1) * (k % 2 ? 1 : -1) * PI / 4.5, c = cos(a), s = sin(a), o = W.rnd(-22, 22); p = path(S, [from, [f.x + c * 40 - s * o * .4, f.y + s * 40 + c * o * .4], [f.x + c * 120 - s * o, f.y + s * 120 + c * o], [f.x + c * 270, f.y + s * 270]], { from: z0, high: 16, free: 3 }); } if (!p) return false; }
    const n = f.birds.length, taken = []; for (const [i, b] of f.birds.entries()) {
      let end = null; if (to) { for (let k = 0; k < 12 && !end; k++) { const r = on === 'lamp' ? 0 : K.apart * sqrt(i * .7 + W.rnd(1.5) + k * .5), a = i * 2.4 + W.rnd(1.2) + k, x = to[0] + cos(a) * r, y = to[1] + sin(a) * r; if (on === 'lamp' ? !i : (on === 'lawn' ? this.lawn(x, y) : this.hard(x, y)) && !taken.some((t) => hypot(t[0] - x, t[1] - y) < K.apart * .4)) end = [x, y]; } end ||= [to[0], to[1]]; taken.push(end); }
      const q = .55 * sqrt(n) * sqrt(W.rnd()) + .2, w = W.rnd(TAU); Object.assign(b, { path: p, s: -.01, wait: (by ? min(.5, hypot(b.x - by[0], b.y - by[1]) * .035) : W.rnd(.9)) + W.rnd(.22), off: [b.x - p.xy[0][0], b.y - p.xy[0][1], b.z - p.z[0]], mid: [cos(w) * q, sin(w) * q, W.rnd(-.15, 1) * min(1.2, q)], end: end && [end[0] - p.xy.at(-1)[0], end[1] - p.xy.at(-1)[1], (on === 'lamp' ? p.end : W.terrain.surface(end[0], end[1], W.terrain.ground(end[0], end[1]) + 1.2)) - p.z.at(-1)], v: 0 });
    }
    if (to) { f.x = to[0]; f.y = to[1]; f.on = on; f.z = p.end; f.rest = W.rnd(25, 90); } return true;
  }
  fly(b, f, dt) {
    const K = f.K, p = b.path, L = p.L; if (b.wait > 0) { b.wait -= dt; b.peck = ease(b.peck, 0, 8, dt); return; } const left = b.end ? L - b.s : 1e9; b.v = min(K.fly * (.94 + b.tone * .12), max(1.6, b.v + 9 * dt), b.end ? max(1.1, sqrt(max(0, left - .3) * 9)) : 1e9); b.s += forward(b.v, b.steep || 0, dt); if (b.flap === null) b.flap = b.tone * 6;
    const u = min(1, max(0, b.s) / 13), e = b.end ? smooth((b.s - L + 13) / 13) : 0, a = 1 - smooth(u), m = max(0, 1 - a - e); along(p, min(b.s, b.end ? L : 1e9), P); b.steep = P[3]; const x = P[0] + b.off[0] * a + b.mid[0] * m + (b.end?.[0] || 0) * e, y = P[1] + b.off[1] * a + b.mid[1] * m + (b.end?.[1] || 0) * e, z = P[2] + b.off[2] * a + max(0, b.mid[2] + .25 * sin(this.t * 1.7 + b.tone * 40)) * m + (b.end?.[2] || 0) * e;
    move(b, x, y, z, dt); const slow = left < 9 || b.s < 8; b.pitch = ease(b.pitch, left < 5 ? .55 : clamp(b.vz / max(b.v, 3), -.4, .7), 6, dt); wings(b, K, dt, slow || b.vz > .8);
    if (b.end && b.s >= L - .02) { b.path = null; b.flap = null; b.z = P[2] + b.end[2]; b.v = 0; b.pitch = 0; b.bank = 0; b.state = 'stand'; b.t = this.w.rnd(.4, 2.5); } else if (!b.end && b.s > L) b.gone = true;
  }
  sit(b, dt) { this.gaze(b, dt); b.peck = ease(b.peck, 0, 4, dt); }
  gaze(b, dt) { if ((b.see = (b.see ?? 0) - dt) < 0) { b.see = this.w.rnd(.5, 2.6); b.yawTo = b.state === 'peck' ? 0 : this.w.rnd(-1.1, 1.1); } b.yaw = ease(b.yaw, b.yawTo, 11, dt); }

  // on the ground: a few steps, a peck, a look around; away from whoever comes closer
  walk(b, f, dt, by, near) {
    const W = this.w, K = f.K, wary = near > .55; b.t -= dt; this.gaze(b, dt);
    if (wary && by) { if (b.state !== 'go' || !b.shy) { const a = atan2(b.y - by[1], b.x - by[0]) + W.rnd(-.7, .7); b.to = [b.x + cos(a) * 3, b.y + sin(a) * 3]; b.state = 'go'; b.t = W.rnd(.8, 2); b.shy = true; } } else if (b.t < 0) {
      const r = W.rnd(); b.shy = false; if (b.state !== 'go' && r < .5) { const a = W.rnd(TAU), q = K.apart * sqrt(W.rnd(f.birds.length + 1.5)) * 1.25; b.to = [f.x + cos(a) * q, f.y + sin(a) * q]; b.state = 'go'; b.t = K.runs ? W.rnd(.5, 1.3) : W.rnd(1, 4); } else if (r < .85 || K.runs) { b.state = K.runs && r < .6 ? 'stand' : 'peck'; b.t = K.runs ? W.rnd(1, 3.5) : W.rnd(.8, 4); } else { b.state = 'stand'; b.t = W.rnd(.8, 4); }
    }
    let go = 0; if (b.state === 'go') { const dx = b.to[0] - b.x, dy = b.to[1] - b.y, d = hypot(dx, dy); if (d < .12) b.t = min(b.t, 0); else { const off = wrap(atan2(dy, dx) - b.a); b.a = wrap(b.a + clamp(off * 6, -7, 7) * dt); go = K.walk * (b.shy ? 1.9 : 1) * max(0, cos(off)); } }
    b.v = ease(b.v, go, 9, dt); if (b.v > .02) { const x = b.x + cos(b.a) * b.v * dt, y = b.y + sin(b.a) * b.v * dt; if (this.fits(f, x, y) && !f.birds.some((o) => o !== b && !o.path && hypot(o.x - x, o.y - y) < .2 && hypot(o.x - x, o.y - y) < hypot(o.x - b.x, o.y - b.y))) { b.x = x; b.y = y; } else { b.v = 0; b.state = 'stand'; b.t = min(b.t, .6); b.shy = false; } b.step += dt * (3 + b.v * 17) / (K.hops ? 1.6 : 1); }
    b.hop = K.hops && b.v > .06 ? abs(sin(b.step)) * .035 : 0; const z = W.terrain.surface(b.x, b.y, b.z + .4); b.z = abs(z - b.z) > .5 ? z : ease(b.z, z, 16, dt); b.peck = ease(b.peck, b.state === 'peck' && b.v < .1 ? .55 + .45 * sin(this.t * (6 + 3 * b.tone) + b.tone * 30) : 0, 13, dt);
  }
  // swallows: each on a round of its own over the water, low, up, and low again
  hunt(f, dt) {
    const W = this.w, z = W.surface(f.x, f.y) ?? W.sea; for (const b of f.birds) { b.w += dt * b.way * 9 / b.r; const k = b.tone * 9, q = 1 + .28 * sin(b.w * .37 + k), x = f.x + cos(b.w) * b.r * q, y = f.y + sin(b.w * 1.0) * b.r * q * .82 + sin(b.w * .5 + k) * 2.5; b.v = 9; move(b, x, y, z + .9 + 5 * (.5 + .5 * sin(b.w * 1.3 + k)) ** 2, dt); b.pitch = clamp(b.vz / 9, -.4, .4); wings(b, f.K, dt, b.vz > .5); } if (!f.up || (f.rest -= dt * .3) < 0) { for (const b of f.birds) b.gone = b.d > 60 || !f.up; }
  }
}
