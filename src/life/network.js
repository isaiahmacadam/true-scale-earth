// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The road and sidewalk network: directed lanes, junction turns, signal timing and crossings.
// Distances are metres along a line, headings are radians counter-clockwise from east.
import { whole } from '../core/bits.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), square = (i, j) => (i + 4096) * 8192 + j + 4096;      // the number of a square, small enough to be looked up fast
const GRID = 60, STAND = 5, SHORT = .6, SOME = 400;      // SHORT: m between the stop line and whoever waits at it; SOME: streets or walks between two pauses

// One full signal cycle in seconds. The lit lenses in src/world/drive.js, the people and the cars all ask light().
export const CYCLE = 64, HALF = 32, GREEN = 26, YELLOW = 3.6;

// A polyline that can be read at any distance. The thousands of a city share one list: n corners from corner o on, and in `far` how many metres into the line each lies
export class Line {
  constructor(all, o = 0, n = all.length / 2, far = new Float32Array(n)) { this.all = all; this.o = o; this.n = n; this.far = far; far[o] = 0; for (let i = o + 1; i < o + n; i++) far[i] = far[i - 1] + Math.hypot(all[i * 2] - all[i * 2 - 2], all[i * 2 + 1] - all[i * 2 - 1]); this.L = far[o + n - 1]; }
  get p() { const { all, o, n } = this; return all.length === n * 2 ? all : all.subarray(o * 2, (o + n) * 2); }
  get c() { const { far, o, n } = this; return far.length === n ? far : far.subarray(o, o + n); }
  // writes x, y and the heading at distance s, moved `right` metres to the right of travel
  at(s, right, out) {
    const { all: p, far: c, n, o } = this; let i = o, j = o + n - 2; while (i < j) { const m = (i + j + 1) >> 1; if (c[m] <= s) i = m; else j = m - 1; }
    const dx = p[i * 2 + 2] - p[i * 2], dy = p[i * 2 + 3] - p[i * 2 + 1], l = Math.hypot(dx, dy) || 1, t = s - c[i]; out.x = p[i * 2] + dx * t / l; out.y = p[i * 2 + 1] + dy * t / l; out.a = Math.atan2(dy, dx); if (!right) return out;
    i -= o; const m = this.sides || this.side(), k = Math.max(0, Math.min(1, t / l)), h = 1 - k; out.x += (m[i * 2] * h + m[i * 2 + 2] * k) * right; out.y += (m[i * 2 + 1] * h + m[i * 2 + 3] * k) * right; return out;
  }
  // which way right is at every point: at a corner between its two sides, so that a lane beside the line has no gap there
  side() {
    const { p, n } = this, m = this.sides = new Float32Array(n * 2); let px = 0, py = 0; for (let i = 0; i < n; i++) {
      let x = px, y = py; if (i < n - 1) { const dx = p[i * 2 + 2] - p[i * 2], dy = p[i * 2 + 3] - p[i * 2 + 1], l = Math.hypot(dx, dy); if (l) { x = dy / l; y = -dx / l; } }
      if (!px && !py) { px = x; py = y; } const u = px + x, v = py + y, q = Math.max(.8, (u * u + v * v) / 2); m[i * 2] = u / q; m[i * 2 + 1] = v / q; px = x; py = y;
    } return m;
  }
}

export class Network {
  constructor(d) { if (d) whole(this.building(d)); }
  // the same with pauses, for a city whose streets come while pictures are drawn
  *building(d) {
    const u = d.meta.unit, F = (a) => { const f = new Float32Array(a.length); for (let i = 0; i < f.length; i++) f[i] = a[i] * u; return f; }, each = function* (list, make) { let n = 0; for (const v of list) { make(v); if (!(++n % SOME)) yield; } yield; }; this.nodes = F(d.nodes); this.edges = []; this.grid = new Map(); this.signals = [];
    for (let i = 0; i < d.signals.length; i += 3) this.signals.push({ x: d.signals[i], y: d.signals[i + 1], axis: d.signals[i + 2], shift: (i / 3 * 23.7) % CYCLE });
    this.out = Array.from({ length: d.nodes.length / 2 }, () => []); this.ctrl = d.ctrl; const at = this.meet(d.rec), there = F(d.pts), N = there.length / 2, back = new Float32Array(N * 2), far = new Float32Array(N), rear = new Float32Array(N); for (let i = 0, j = N - 1; i < N; i++, j--) { back[j * 2] = there[i * 2]; back[j * 2 + 1] = there[i * 2 + 1]; }
    for (let i = 0, o = 0; i < d.rec.length; i += 12) {   // widths, lanes and the first lane's place for each direction, in centimetres
      if (!(i % (12 * SOME))) yield;
      const [a_, b_, right, left, lanes, off, lanesBack, offBack, lw, kmh, flags, n] = d.rec.subarray(i, i + 12), a = at[a_], b = at[b_], from = o; o += n;
      const base = { w: right / 100, half: Math.max(left, right) / 100, lanes, off: off / 100, lw: lw / 100, kmh, oneway: !!(flags & 1), deck: !!(flags & 2), link: !!(flags & 4) }, paint = (k) => (d.stop?.[i / 6 + k] || 0) * d.meta.stop, f = this.add({ ...base, paint: paint(0), a, b, line: new Line(there, from, n, far) }); if (!base.oneway) { const r = this.add({ ...base, paint: paint(1), w: left / 100, lanes: lanesBack, off: offBack / 100, a: b, b: a, line: new Line(back, N - o, n, rear) }); f.rev = r; r.rev = f; }
    }
    yield; this.join(); yield; yield* each(this.edges, (e) => this.prepare(e)); yield* each(this.edges, (e) => { e.next = e.inner ? [] : this.exits(e); }); this.ends(); yield;
    this.poles = this.placeSignals(); this.turns = new Map(); yield;
    // walking
    this.wnodes = F(d.wnodes); this.walks = []; this.wout = Array.from({ length: d.wnodes.length / 2 }, () => []); this.wgrid = new Map(); const paths = F(d.wpts), along = new Float32Array(paths.length / 2);
    for (let i = 0, o = 0; i < d.wrec.length; i += 6) { if (!(i % (6 * SOME))) yield; const [a, b, kind, c, ph, n] = d.wrec.subarray(i, i + 6), w = { id: this.walks.length, a, b, kind, ctrl: c, phase: ph, line: new Line(paths, o, n, along) }; o += n; this.walks.push(w); this.wout[a].push(w); this.wout[b].push(w); this.cell(this.wgrid, w.line, w); }
    return this;
  }
  add(e) { e.id = this.edges.length; e.L = e.line.L; const q = {}; e.line.at(0, 0, q); const s = {}; e.line.at(Math.min(7, e.L / 2), 0, s); e.h0 = Math.atan2(s.y - q.y, s.x - q.x); e.line.at(e.L, 0, q); e.line.at(Math.max(e.L - 7, e.L / 2), 0, s); e.h1 = Math.atan2(q.y - s.y, q.x - s.x); this.edges.push(e); this.out[e.a].push(e); this.cell(this.grid, e.line, e); return e; }
  // writes v into every square that a place of its line lies in, one each 20 m
  cell(grid, line, v) {
    const { all: p, far: c, o, n } = line, end = o + n - 2; for (let s = 0, i = o; s <= line.L; s += 20) {
      while (i < end && c[i + 1] <= s) i++; const x = p[i * 2], y = p[i * 2 + 1], dx = p[i * 2 + 2] - x, dy = p[i * 2 + 3] - y, l = Math.hypot(dx, dy) || 1, t = s - c[i], k = square(Math.floor((x + dx * t / l) / GRID), Math.floor((y + dy * t / l) / GRID)), here = grid.get(k); if (!here) grid.set(k, [v]); else if (here.at(-1) !== v) here.push(v);
    }
  }
  around(grid, x, y, r) { const s = new Set(), q = Math.ceil(r / GRID), I = Math.floor(x / GRID), J = Math.floor(y / GRID); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) for (const v of grid.get(square(I + i, J + j)) || []) s.add(v); return [...s]; }

  // The map sometimes cuts a road in two, with one end on top of the other but not joined. There the road goes on.
  meet(rec) {
    const N = this.nodes, at = Int32Array.from({ length: N.length / 2 }, (_, i) => i), roads = new Uint8Array(at.length); for (let i = 0; i < rec.length; i += 12) for (const n of [rec[i], rec[i + 1]]) if (roads[n] < 9) roads[n]++;
    const ends = [...at].filter((n) => roads[n] === 1).sort((a, b) => N[a * 2] - N[b * 2]); ends.forEach((a, i) => { for (let j = i + 1; j < ends.length && N[ends[j] * 2] - N[a * 2] < .5; j++) { const b = ends[j]; if (at[a] === a && at[b] === b && Math.abs(N[b * 2 + 1] - N[a * 2 + 1]) < .5) { at[b] = a; break; } } }); return at;
  }
  // e.alone: the road just goes on, and nobody comes in from the side.
  // e.dead: a street that leads nowhere but to its own end. e.on: where a car goes from here, never into such a street.
  ends() {
    const into = new Map(); for (const e of this.edges) if (!e.inner) (into.get(e.z) || into.set(e.z, []).get(e.z)).push(e);
    for (const e of this.edges) {
      e.alone = e.arms.length < 2 && !(into.get(e.z) || []).some((f) => f !== e && f !== e.arms[0]?.rev);
      // Trust the painted line near this junction, before the turn begins. Leave room for a car after
      // the previous junction unless the road starts here and nobody can come in from behind.
      const at = e.L - e.paint - SHORT;
      if (!e.paint || at <= e.L - e.t1 - 14 || at <= e.t0) continue;
      if (at > e.t0 + STAND || !e.inner && e.sig >= 0 && !(into.get(this.zone[e.a]) || []).some((f) => f !== e.rev)) e.stop = Math.min(at, e.L - e.t1 - .3);
    }
    const from = new Map(), left = new Map(), todo = []; for (const e of this.edges) { if (e.inner) continue; e.dead = false; left.set(e, e.next.length); for (const t of e.next) (from.get(t.e) || from.set(t.e, []).get(t.e)).push(e); if (!e.next.length) todo.push(e); }
    while (todo.length) { const e = todo.pop(); e.dead = true; for (const f of from.get(e) || []) { const n = left.get(f) - 1; left.set(f, n); if (!n) todo.push(f); } }
    for (const e of this.edges) e.on = e.next.some((t) => t.e.dead) ? e.next.filter((t) => !t.e.dead) : e.next;
  }

  // Wide roads meet in several close nodes. Treat such a group as one junction, so nobody stops in the middle of it. The same goes for a
  // street between two junctions on which no car has room to stand.
  join() {
    const own = this.zone = Int32Array.from(this.out, (_, i) => i), root = (i) => { while (own[i] !== i) i = own[i]; return i; }, size = new Map();
    for (const e of [...this.edges].sort((a, b) => a.L - b.L)) { const same = this.ctrl[e.a] >= 0 && this.ctrl[e.a] === this.ctrl[e.b]; if (e.L > (same ? 34 : 17) && (e.L >= 35 || e.L - this.reach(e.a, e.h0) - this.reach(e.b, e.h1) - (this.ctrl[e.b] < 0 ? 1.6 : 4.6) > STAND)) continue; const a = root(e.a), b = root(e.b); if (a === b) continue; if ((size.get(a) || 0) + (size.get(b) || 0) + e.L > 95) continue; own[b] = a; size.set(a, (size.get(a) || 0) + (size.get(b) || 0) + e.L); }
    this.inside = new Map(); for (let i = 0; i < own.length; i++) { own[i] = root(i); (this.inside.get(own[i]) || this.inside.set(own[i], []).get(own[i])).push(i); }
    for (const e of this.edges) e.inner = own[e.a] === own[e.b] && e.L < 35;
  }
  exits(e) {                                           // streets you can reach through the junction at the end of e
    const seen = new Set([e.b]), todo = [e.b], out = []; while (todo.length) { const n = todo.pop(); for (const f of this.out[n]) { if (f === e.rev) continue; if (f.inner) { if (!seen.has(f.b)) { seen.add(f.b); todo.push(f.b); } } else out.push({ e: f, turn: wrap(f.h0 - e.h1) }); } }
    return out.filter((t) => Math.abs(t.turn) < 2.5);
  }

  // how far from a node its junction goes, for somebody who comes with heading h
  reach(n, h) { let r = 1.5; for (const f of this.out[n]) { const d = Math.abs(Math.sin(f.h0 - h)); if (d > .42) r = Math.max(r, f.half / d + .8); } return Math.min(r, 14); }
  prepare(e) {                                         // where turns begin and end, who has priority, where to stop
    e.t0 = this.reach(e.a, e.h0); e.t1 = this.reach(e.b, e.h1); const room = e.L - 1; if (e.t0 + e.t1 > room) { const k = Math.max(room, .4) / (e.t0 + e.t1); e.t0 *= k; e.t1 *= k; }
    const c = e.sig = Math.max(...this.inside.get(this.zone[e.b]).map((n) => this.ctrl[n])); e.z = this.zone[e.b]; e.arms = this.inside.get(e.z).flatMap((n) => this.out[n]).filter((f) => !f.inner && f !== e.rev);
    e.phase = c < 0 ? 0 : this.phaseOf(c, e.h1); e.stop = Math.max(.5, e.L - e.t1 - (c >= 0 ? 4.6 : 1.6));
  }
  phaseOf(c, h) { const d = Math.abs(Math.sin(h - this.signals[c].axis)); return d < .7071 ? 0 : 1; }
  // 0 green, 1 yellow, 2 red, and the seconds until that changes
  light(c, phase, t) { const s = ((t + this.signals[c].shift + (phase ? HALF : 0)) % CYCLE + CYCLE) % CYCLE; return s < GREEN ? [0, GREEN - s] : s < GREEN + YELLOW ? [1, GREEN + YELLOW - s] : [2, CYCLE - s]; }

  // the traffic light that belongs to a place, or -1
  signalAt(x, y, within = 40) { let best = -1, d = within; this.signals.forEach((s, i) => { const q = Math.hypot(s.x - x, s.y - y); if (q < d) { d = q; best = i; } }); return best; }
  // may people start across? Only when there is time left to reach the other side, at 1.2 m/s
  mayWalk(w, t) { if (w.ctrl < 0) return true; const [c, left] = this.light(w.ctrl, w.phase, t); return c === 0 && left + YELLOW > w.line.L / 1.2; }

  lane(e, k) { return e.off + k * e.lw; }
  // where buses stop: every shelter belongs to the street that it stands beside, on the right
  shelter(x, y) {
    let best = null, far = 6.5; const q = {}; for (const e of this.around(this.grid, x, y, 30)) { if (e.inner || e.L < 40) continue; let s = 0, d = 1e9; for (let i = 0; i <= e.L; i += 3) { e.line.at(i, 0, q); const h = Math.hypot(q.x - x, q.y - y); if (h < d) { d = h; s = i; } } e.line.at(s, 0, q); const out = (x - q.x) * Math.sin(q.a) - (y - q.y) * Math.cos(q.a) - e.w; if (out > -1.5 && out < far && d < e.w + 7) { far = out; best = [e, s]; } }
    if (!best) return; const [e, s] = best, at = Math.min(Math.max(s + 1, e.t0 + 15), e.stop - .8), l = e.stops ||= []; if (at > e.t0 + 13 && !l.some((o) => Math.abs(o - at) < 16)) { l.push(at); l.sort((a, b) => a - b); }
  }
  // the curve from one lane, through a junction, into another
  turn(e, k, f, m) {
    const id = `${e.id},${k},${f.id},${m}`; let t = this.turns.get(id); if (t) return t; const A = {}, B = {}; e.line.at(e.L - e.t1, this.lane(e, k), A); f.line.at(f.t0, this.lane(f, m), B);
    const d = Math.hypot(B.x - A.x, B.y - A.y), g = Math.abs(wrap(B.a - A.a)), h = d * (g > .3 ? .5 : .36), ax = A.x + Math.cos(A.a) * h, ay = A.y + Math.sin(A.a) * h, bx = B.x - Math.cos(B.a) * h, by = B.y - Math.sin(B.a) * h, n = Math.max(3, Math.min(14, Math.ceil(d / 1.4))), p = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, q = u * u * u; p[i * 2] = a * A.x + b * ax + c * bx + q * B.x; p[i * 2 + 1] = a * A.y + b * ay + c * by + q * B.y; }
    const line = new Line(p), angle = wrap(B.a - A.a); t = { id, from: e, to: f, lane: k, into: m, line, L: line.L, angle, v: Math.abs(angle) < .25 ? 99 : Math.max(2.6, Math.sqrt(2.3 * line.L / Math.abs(angle))), hits: new Map() }; this.turns.set(id, t); return t;
  }
  // Do two turns cross or merge? 0 when they don't, otherwise how far along b the last place is that a needs too:
  // a car on b that has its tail beyond it is out of the way.
  conflict(a, b) {
    if (a === b || (a.from === b.from && a.lane === b.lane)) return 0; let v = a.hits.get(b.id); if (v !== undefined) return v; v = a.to === b.to && a.into === b.into ? b.L : 0; const P = a.line.p, Q = b.line.p;
    for (let j = Q.length - 2; j >= 0 && !v; j -= 2) for (let i = 0; i < P.length; i += 2) if ((P[i] - Q[j]) ** 2 + (P[i + 1] - Q[j + 1]) ** 2 < 5.8) { v = Math.min(b.L, b.line.c[j / 2] + 1.5); break; } a.hits.set(b.id, v); return v;
  }

  placeSignals() {                                     // a pole at the far right corner of every approach, facing the drivers
    const out = []; for (const e of this.edges) { if (e.sig < 0 || e.inner) continue; const c = Math.cos(e.h1), s = Math.sin(e.h1), n = e.b, x = this.nodes[n * 2], y = this.nodes[n * 2 + 1], ahead = this.out[n].find((f) => Math.abs(wrap(f.h0 - e.h1)) < .5), far = Math.max(e.t1, ahead ? ahead.t0 : 0) + (ahead ? .9 : 1.6), w = Math.max(e.w, ahead ? ahead.w : 0) + .9; out.push({ x: x + c * far + s * w, y: y + s * far - c * w, a: e.h1, ctrl: e.sig, phase: e.phase, wide: w > 6.5 }); } return out;
  }
}
