// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Birds on their way to bed: the crows of the city, which fly to one roost in small flocks every evening of fall and winter and come
// back at sunrise, and starlings that turn over one place as one dense flock before dark. Where and when is in wildlife.json, under
// "land": "commute" and "dances". Nothing drawn here, see world/birds.js.
import { along, move, path, wings } from './flight.js';
import { TAU, clamp, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, sqrt, PI } = Math, P = [0, 0, 0], OUT = 430;       // m: from where to where a flock is there

export class Commute {
  constructor(waters, place, kind) { this.w = waters; this.p = place; this.K = kind; this.list = []; this.max = 70; this.t = 0; this.next = 0; this.asked = 0; }
  // Now, whatever the date and hour, and as on a busy evening; the moment itself sets the date
  call() { this.asked = 200; this.next = 0; this.fill = 5; return true; }
  // how busy it is, 0 to 1, and the way: 1 to the roost, -1 back into the city
  busy(month, hour, sun) {
    const { evening: [a, b], morning: [c, d], months } = this.p, k = months[month - 1], hill = (h, u, v) => h > u && h < v ? min(1, (h - u) * 5, (v - h) * 5) : 0, e = hill(hour, sun.set + a / 60, sun.set + b / 60), m = hill(hour, sun.rise + c / 60, sun.rise + d / 60); return e > m ? [k * e, 1] : [k * m, -1];
  }
  update(dt, me, { month, hour, sun }) {
    this.t += dt; this.asked = max(0, this.asked - dt); let [k, way] = this.busy(month, hour, sun); if (this.asked) k = max(k, 2.5); this.list = this.list.filter((b) => b.s < b.path.L && hypot(b.x - me.x, b.y - me.y) < OUT + 90);
    if (k > .05 && !this.was) this.fill = 5; this.was = k > .05; if (k > .05 && (this.next -= dt * k) < 0) { if (this.fill > 0) this.fill--; this.next = this.fill > 0 ? 0 : 600 / this.p.flocks * this.w.rnd(.4, 1.6); this.flock(me, way, this.fill > 0 ? this.w.rnd(.15, .6) : 0); }
    for (const b of this.list) {
      b.s += b.v * dt; along(b.path, max(0, b.s), P); const q = this.t * .35 + b.tone * 30; move(b, P[0] + b.off[0] + 1.8 * sin(q), P[1] + b.off[1] + 1.8 * cos(q * .83), P[2] + b.off[2] + .8 * sin(q * 1.31), dt); b.bank *= .5; b.pitch = clamp(b.vz / 11, -.2, .3); wings(b, this.K, dt, b.vz > .6);
    }
  }
  // one flock across the sky, on a line that passes the viewer at some distance. on: how far along it begins
  flock(me, way, on) {
    const W = this.w, [rx, ry] = this.p.roost, r = W.rnd(), n = min(this.max - this.list.length, r < .62 ? Math.round(W.rnd(2, 5)) : r < .9 ? Math.round(W.rnd(5, 12)) : Math.round(W.rnd(12, 30))); if (n < 1) return; const a = atan2(ry - me.y, rx - me.x) + (way < 0 ? PI : 0) + W.rnd(-.07, .07), c = cos(a), s = sin(a); let best = null, low = 1e9;
    for (let i = 0; i < 8; i++) { const o = W.rnd(-150, 150) * (.4 + .6 * W.rnd()), at = (d, q = 0) => [me.x + c * d - s * (o + q), me.y + s * d + c * (o + q)], p = path(W.sky, [at(-OUT), at(-140, W.rnd(-14, 14)), at(140, W.rnd(-14, 14)), at(OUT)], { high: W.rnd(22, 48), free: 6, wide: 8, climb: .28, step: 10 }); if (!p) continue; const top = max(...p.z); if (top < low) { low = top; best = p; } } if (!best) return;
    for (let i = 0; i < n; i++) { const w = W.rnd(TAU), q = 2.4 * sqrt(i + W.rnd()) + W.rnd(2); const b = { sp: 0, look: 0, size: W.rnd(.95, 1.05), tone: W.rnd(), path: best, s: best.L * on - W.rnd(0, 3) * sqrt(i), v: W.rnd(10.6, 11.6), off: [cos(w) * q * 1.4, sin(w) * q * 1.4, W.rnd(-2, 3)], x: 0, y: 0, z: 0, a, flap: W.rnd(6), pitch: 0, bank: 0, vz: 0 }; along(best, max(0, b.s), P); b.x = P[0] + b.off[0]; b.y = P[1] + b.off[1]; b.z = P[2] + b.off[2]; this.list.push(b); }
  }
}

// A dense flock that turns as one: each bird keeps its place in a cloud whose shape is always changing, and follows the turn a moment later than those ahead
export class Murmuration {
  constructor(waters, place, kind) { this.w = waters; this.p = place; this.K = kind; this.list = []; this.max = 170; this.t = waters.rnd(500); }
  on(month, hour, sun) { const [a, b] = this.p.evening; return this.p.months[month - 1] > 0 && hour > sun.set + a / 60 && hour < sun.set + b / 60; }
  centre(t, out) { const [x, y] = this.mid, r = this.p.round || 60; out[0] = x + r * sin(t * .170); out[1] = y + r * .8 * sin(t * .233 + 1); out[2] = this.high + 7 * sin(t * .19) + 4 * sin(t * .43 + 2) + this.gone * 3; const g = this.gone * this.gone * 1.6; out[0] += g * cos(this.off || 0); out[1] += g * sin(this.off || 0); return out; }
  update(dt, me, { month, hour, sun }) {
    const [x, y] = this.p.at, d = hypot(me.x - x, me.y - y), on = this.on(month, hour, sun); this.t += dt; if (d > 900 || (!on && this.gone > 14)) { this.list.length = 0; this.gone = 0; return; }
    if (!on && !this.list.length) return; if (on && !this.list.length && d < 850) this.begin(month, me); this.gone = on ? max(0, (this.gone || 0) - dt) : (this.gone || 0) + dt; this.drift(dt, me); const t = this.t, S = [15 + 7 * sin(t * .29), 10 + 5 * sin(t * .37 + 1), 4.5 + 2 * sin(t * .53 + 2)], spin = t * .13, m = min(this.list.length, this.max); this.list.length = m;
    for (const b of this.list) {
      const u = b.u, w = spin + u[2] * .9 * sin(t * .31) + .5 * sin(t * .23 + u[0] * 2), c = cos(w), s = sin(w), px = u[0] * S[0], py = u[1] * S[1], ox = px * c - py * s, oy = px * s + py * c; this.centre(t - .35 - u[0] * .32 - u[2] * .12, P); const j = t * 1.9 + b.tone * 50;
      move(b, P[0] + ox + .5 * sin(j), P[1] + oy + .5 * cos(j * .9), P[2] + u[2] * S[2] + u[0] * 2.4 * sin(t * .41) + .3 * sin(j * 1.3), dt); b.v = 13; b.pitch = clamp(b.vz / 13, -.4, .4); wings(b, this.K, dt, b.vz > 1);
    }
  }
  // It turns where somebody can see it: at its place, or up to `reach` metres from it towards the viewer, never right overhead
  near(me) { const [x, y] = this.p.at, d = hypot(me.x - x, me.y - y), k = clamp(d - 95, 0, this.p.reach || 0) / max(d, 1); return [x + (me.x - x) * k, y + (me.y - y) * k]; }
  // how high it has to stay there
  over([x, y]) { const S = this.w.sky, r = (this.p.round || 60) + 24; let top = 0; for (let u = -r; u <= r; u += 12) for (let v = -r; v <= r; v += 12) if (hypot(u, v) < r + 6) { const k = S.deck(x + u, y + v); top = max(top, S.broad(x + u, y + v), k ? k[1] : 0); } return max(top + 13, 24); }
  drift(dt, me) {
    const m = this.mid, to = this.near(me), d = hypot(to[0] - m[0], to[1] - m[1]); if (d > 1) { m[0] += (to[0] - m[0]) / d * min(d, 4 * dt); m[1] += (to[1] - m[1]) / d * min(d, 4 * dt); } if ((this.look = (this.look ?? 0) - dt) < 0) { this.look = 1.5; this.want = max(this.over(m), d > 8 ? this.over([m[0] + (to[0] - m[0]) / d * 8, m[1] + (to[1] - m[1]) / d * 8]) : 0); } this.high += clamp(this.want - this.high, -2 * dt, 5 * dt);
  }
  begin(month, me) {
    const W = this.w, [x, y] = this.mid = this.near(me); this.high = this.want = this.over(this.mid); this.off = W.rnd(TAU); this.gone = 0;
    for (let i = 0; i < this.max; i++) { const a = W.rnd(TAU), z = W.rnd(-1, 1), q = W.rnd() ** .42, h = sqrt(1 - z * z); this.list.push({ sp: 3, look: +(month > 2 && month < 9), size: W.rnd(.95, 1.05), tone: W.rnd(), u: [cos(a) * h * q, sin(a) * h * q, z * q], x, y, z: this.high, a: 0, flap: W.rnd(6), v: 13, pitch: 0, bank: 0, vz: 0 }); }
  }
}
