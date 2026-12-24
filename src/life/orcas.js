// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A family of orcas, now and then. They travel along a line through the bay, breathe a few times close together, and go down
// for a while. They hold their course at a distance and dive when a boat or a plane comes near. Nothing drawn here, see world/sealife.js.
import { swell } from '../world/swell.js';
import { clamp, ease, smooth, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, PI } = Math;
const SPEED = 2.1, NEAR = 1900, BREATHS = 4, BETWEEN = 15, DOWN = [55, 110], ROLL = 5.2, SHY = 70;       // m/s; metres; breaths in a row, seconds between them, seconds below, seconds one breath takes, how near a boat may come

export class Orcas {
  constructor(waters, place) {
    this.w = waters; this.place = place; this.list = []; this.events = []; this.t = 0; this.wait = 0; const r = place.route, P = this.path = []; let s = 0;
    // the line as points 20 m apart, rounded at its corners and pushed aside where a ship lies at anchor
    for (let i = 0; i < r.length - 1; i++) { const [a, b, c, d] = [r[max(0, i - 1)], r[i], r[i + 1], r[min(r.length - 1, i + 2)]], L = hypot(c[0] - b[0], c[1] - b[1]), n = Math.ceil(L / 20); for (let k = 0; k < n; k++) { const t = k / n, f = (q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); P.push([f(0), f(1)]); } }
    for (let i = 0; i < P.length; i++) { if (i) s += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P[i][2] = s; } this.long = s;
    for (let i = 0; i < P.length; i++) { const a = P[max(0, i - 4)], b = P[min(P.length - 1, i + 4)]; P[i][3] = atan2(b[1] - a[1], b[0] - a[0]); }          // the direction turns gently, without corners
  }
  // where the line is at s metres: x, y, direction
  along(s) { const P = this.path, q = clamp(s / this.long, 0, 1) * (P.length - 1); let i = min(P.length - 2, q | 0); while (i > 0 && P[i][2] > s) i--; while (i < P.length - 2 && P[i + 1][2] < s) i++; const a = P[i], b = P[i + 1], t = (s - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[3] + wrap(b[3] - a[3]) * t]; }
  nearest(x, y) { let best = this.path[0], d = 1e9; for (const p of this.path) { const e = hypot(p[0] - x, p[1] - y); if (e < d) { d = e; best = p; } } return { s: best[2], d }; }
  // How far they may swing towards a viewer at x, y, so that they pass at about `gap` metres and stay in deep, open water
  bend(x, y, n, gap = 130) {
    const [px, py, a] = this.along(n.s), off = cos(a) * (y - py) - sin(a) * (x - px), to = Math.sign(off); for (let much = Math.abs(off) - gap; much > 20; much -= 20) { this.pull = [n.s, much * to]; let ok = true; for (let s = n.s - 700; ok && s <= n.s + 700; s += 25) { const [u, v] = this.line(s); ok = this.w.open(u, v, 28) && this.w.depth(u, v) > 4.5; } if (ok) return; } this.pull = null;
  }
  // the line with that swing in it: x, y, direction, and how much longer the way is there than along the line itself
  line(s) { const p = this.along(s), k = this.pull; if (!k) return p; const at = (q) => { const [x, y, a] = this.along(q), o = k[1] * Math.exp(-(((q - k[0]) / 330) ** 2)); return [x - sin(a) * o, y + cos(a) * o]; }, u = at(s - 4), v = at(s + 4); return [...at(s), atan2(v[1] - u[1], v[0] - u[0]), hypot(v[0] - u[0], v[1] - u[1]) / 8]; }
  get here() { return this.list.length > 0; }

  // Makes the family swim in, seen from x, y: a little before the place where their line passes closest. soon: seconds until the first breath
  call(x, y, { soon = 4, before = 130 } = {}) {
    const W = this.w, n = this.nearest(x, y); if (n.d > NEAR) return false; this.bend(x, y, n); this.s = max(5, n.s - before); this.phase = 'breathe'; this.count = 0; this.next = this.t + soon; this.side = 0;
    this.list = this.place.group.map(([who, long], i) => { const bull = who === 'bull', calf = who === 'calf'; return { who, size: long / 6.6, male: bull ? 1 : 0, calf: calf ? 1 : 0, along: calf ? -1.5 : i === 0 ? 0 : -6 - i * 4.5 + W.rnd(-2, 2), across: calf ? 3 : i === 0 ? 0 : (i % 2 ? -1 : 1) * W.rnd(6, 15), late: calf ? .7 : i * W.rnd(.5, 1.1), x: 0, y: 0, z: -9, a: 0, deep: 6, pitch: 0, arch: 0, bend: 0, beat: W.rnd(6), at: null }; }); return true;
  }
  update(dt, me) {
    const W = this.w; this.t += dt; const P = this.place;
    if (!this.list.length) { if ((this.wait -= dt) < 0) { this.wait = 600; if (this.t > 60 && this.nearest(me.x, me.y).d < 900 && W.rnd() < P.chance) this.call(me.x, me.y, { soon: 40, before: 420 }); } return; }
    const [cx, cy, ca, more = 1] = this.line(this.s); this.s += SPEED * dt / max(.5, more); if (this.s > this.long - 10 || hypot(cx - me.x, cy - me.y) > NEAR + 400) { this.list = []; return; }
    // a boat or a low plane: they turn aside and stay down
    let close = null; for (const t of W.threats) if (t[2] < W.sea + 25 && hypot(t[0] - cx, t[1] - cy) < SHY + t[3] * 1.5) close = t; if (close) { const off = sin(ca) * (close[0] - cx) - cos(ca) * (close[1] - cy); this.sideTo = off > 0 ? 35 : -35; if (this.phase === 'breathe') { this.phase = 'down'; this.next = this.t + W.rnd(40, 70); } } else this.sideTo = ease(this.sideTo || 0, 0, .02, dt); this.side = ease(this.side, this.sideTo || 0, .12, dt);
    if (this.t > this.next) { if (this.phase === 'down') { this.phase = 'breathe'; this.count = 0; this.next = this.t + 7; } else if (this.count < BREATHS) { this.count++; for (const o of this.list) o.at = this.t + o.late; this.next = this.t + BETWEEN + W.rnd(-2, 3); } else { this.phase = 'down'; this.next = this.t + W.rnd(...DOWN); } }
    for (const o of this.list) this.one(o, dt);
  }
  one(o, dt) {
    const W = this.w, k = o.size, [px, py, pa] = this.line(this.s + o.along), wob = 1.6 * sin(this.t * .11 + o.late * 7), side = o.across + this.side + wob, x = px - sin(pa) * side, y = py + cos(pa) * side, was = o.at; if (!o.x) { o.x = x; o.y = y; o.a = pa; }
    const dx = x - o.x, dy = y - o.y, d = hypot(dx, dy); if (d > .02) o.a = wrap(o.a + clamp(wrap(atan2(dy, dx) - o.a), -.5 * dt, .5 * dt)); o.x += dx * min(1, dt * 1.5); o.y += dy * min(1, dt * 1.5);
    // one breath: up at a slant, the head and the back fin break the surface, the back rolls over, and down again
    const rest = o.rest = ease(o.rest ?? o.deep, max(1.1 * k, min(this.phase === 'down' ? 9 : 3.4 * k + .5, W.depth(o.x, o.y) - 1.4 * k)), .4, dt), long = ROLL * (.72 + .28 * k), q = was === null ? -1 : (this.t - was) / long; let deep = rest, pitch = 0, arch = 0;
    if (q >= 0 && q < 1) { const lift = smooth(q / .42) * (1 - smooth((q - .56) / .44)); deep = rest + (.42 * k - rest) * lift; pitch = .30 * sin(clamp(q / .5, 0, 1) * PI) - .30 * sin(clamp((q - .5) / .5, 0, 1) * PI) ; arch = .55 * smooth((q - .30) / .2) * (1 - smooth((q - .72) / .28));
      if (q > .30 && !o.blown) { o.blown = true; const h = 2.1 * k; this.events.push(['breath', o.x + cos(o.a) * h, o.y + sin(o.a) * h, k], ['foam', o.x + cos(o.a) * 1.2 * k, o.y + sin(o.a) * 1.2 * k, k]); } if (q > .80 && !o.gone) { o.gone = true; this.events.push(['foam', o.x - cos(o.a) * k, o.y - sin(o.a) * k, k * .9], ['wide', o.x, o.y, k]); } } else if (q >= 1) { o.at = null; o.blown = o.gone = false; }
    o.deep = q >= 0 && q < 1 ? deep : ease(o.deep, rest, 2, dt); o.pitch = ease(o.pitch, pitch, 5, dt); o.arch = ease(o.arch, arch, 6, dt); o.beat += dt * 2.3 / Math.sqrt(k); o.bend = .16 * sin(o.beat) * (1 - .6 * o.arch); o.z = W.sea + swell(o.x, o.y) * clamp(1.5 - o.deep, 0, 1) - o.deep; o.d = 0;
  }
}
