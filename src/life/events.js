// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Community events that you come across by luck: a run club, dog walkers who meet up, tai chi and yoga in the park, a cold swim on New
// Year's Day. Each city lists its own in cities/<city>/events.json, with the days, hours, season and places. On a day an event either
// happens at a place or it doesn't, so it is there for as long as its hours last. Loaded after the start. The people belong to
// life/people.js: they step aside for you like all the others, nothing here moves your view, and nothing makes a sound of its own.
import { WEAR, pack } from '../world/figures.js';
import { CLIPS } from './gait.js';
import { dateOf } from './calendar.js';
import { swell } from '../world/swell.js';
import { bed, Coast } from './scenes.js';

const { cos, sin, hypot, atan2, min, max, abs, floor, sqrt, sign, PI } = Math, wrap = (a) => atan2(sin(a), cos(a)), clamp = (v, a, b) => min(b, max(a, v)), Q = {};
const START = 135, END = 190, REST = 480;               // metres from you where an event begins and ends, and seconds until the same one can come again

// the same number between 0 and 1 for the same words, whoever asks and whenever
export function luck(words) { let h = 2166136261; for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 2 ** 32; }
// is this day one of its days? weekdays: 0 is Sunday. season: from and to, as month and date. dates: single days of the year
export function dayFor(e, year, day) {
  const d = dateOf(year, floor(day)), n = d.month * 100 + d.date; if (e.dates) return e.dates.some(([m, t]) => m === d.month && t === d.date);
  if (e.season) { const [a, b] = e.season.map(([m, t]) => m * 100 + t); if (a <= b ? n < a || n > b : n < a && n > b) return false; } return !e.weekdays || e.weekdays.includes(d.weekday);
}
export function happens(e, place, year, { day, hour, rain = 0, temp = 10 }) { return (e.rain || rain < .3) && temp >= (e.warm ?? -30) && (place.hours || e.hours).some(([a, b]) => hour >= a && hour < b) && dayFor(e, year, day) && luck(`${e.name} ${place.name} ${year} ${floor(day)}`) < (e.chance ?? 1); }

export class Events {
  constructor(scenes, { events }, year = new Date().getFullYear()) { this.scenes = scenes; this.list = events.filter((e) => KIND[e.what]); this.year = year; this.on = null; this.wait = 0; this.rests = new Map(); }
  get extra() { return this.on ? this.on.cast.length : 0; }      // people who come on top of those who are out anyway
  clear() { this.on = null; this.wait = 0; this.rests.clear(); }
  // a small scene at the same spot makes room for an event
  takes(site, now) { return this.list.some((e) => e.what !== 'run' && e.places.some((p) => hypot(p.at[0] - site.at[0], p.at[1] - site.at[1]) < 40 && happens(e, p, this.year, now))); }
  end() { const s = this.on; if (!s) return; this.rests.set(s.site, REST); this.scenes.end(s); this.on = null; }
  step(dt, me, now) {
    for (const [k, t] of this.rests) t > dt ? this.rests.set(k, t - dt) : this.rests.delete(k); if ((this.wait -= dt) > 0) return; this.wait = .9; const P = this.scenes.people, fresh = this.scenes.seen < 6;
    if (this.on) { const { site, event } = this.on, d = this.on.away?.(me) ?? hypot(site.at[0] - me.x, site.at[1] - me.y); if (this.on.over || d > END || (d > 60 && !happens(event, site, this.year, now))) this.end(); return; }
    if (me.ghost || !P.near?.some((w) => w.ok) || P.todo.length) return;
    for (const event of this.list) for (const place of event.places) {
      const d = hypot(place.at[0] - me.x, place.at[1] - me.y); if (d > START || this.rests.has(place) || !P.tileAt(...place.at) || !happens(event, place, this.year, now) || (event.what !== 'run' && d < 45 && !fresh)) continue; Object.assign(place, { on: null });
      const [a, b] = event.people, n = Math.round(a + (b - a) * clamp((P.max - 30) / 90, 0, 1)), s = new KIND[event.what](this.scenes, place, me, now, event, n, fresh); if (!s.cast.length) { s.leave?.(); this.rests.set(place, 30); continue; }
      s.site = place; s.event = event; for (const p of s.cast) { p.hush = true; p.lines ||= event.lines; } for (const o of s.dogs || []) o.hush = true; this.on = place.on = s; this.scenes.on.push(s); return;
    }
  }
}
const turnTo = (p, a, dt, fast = 4) => { p.a = wrap(p.a + clamp(wrap(a - p.a), -dt * fast, dt * fast)); };
const clear = (p, me, least) => { const x = p.x - me.x, y = p.y - me.y, d = hypot(x, y); if (d < least && d > .01 && !me.ghost && abs((p.z ?? me.z) - me.z) < 2.2) { p.x += x / d * (least - d); p.y += y / d * (least - d); } };

// --- a way to run: along the mapped paths through a point, without roads to cross, longer than anybody sees
export class Way {
  constructor(P, [x, y], long, town) {
    this.town = town; let w = null, s = 0, best = 14; for (const v of P.near) { if (!this.good(v)) continue; for (let i = 0; i <= v.line.L; i += 2) { v.line.at(i, 0, Q); const d = hypot(Q.x - x, Q.y - y); if (d < best) { best = d; w = v; s = i; } } } this.L = 0; if (!w) return;
    const used = new Set([w]), back = this.trace(P, w, s, -1, long, used), on = this.trace(P, w, s, 1, long, used); let p = [...back.reverse().map((o) => ({ ...o, l: o.r, r: o.l })), ...on.slice(1)];
    for (let k = 0; k < 2; k++) p = p.map((o, i) => { const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)]; return { ...o, x: (a.x + o.x * 2 + b.x) / 4, y: (a.y + o.y * 2 + b.y) / 4 }; }); this.p = p; this.leg = p.length; this.measure();
  }
  measure() {
    const { p } = this; this.c = [0]; for (let i = 1; i < p.length; i++) this.c.push(this.c[i - 1] + hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y)); this.L = this.c.at(-1);
    this.gates = []; let g = null; p.forEach((o, i) => { if (!o.road) return; const s = this.c[i]; if (g && s - g.to < 3.2) { g.to = s; if (o.w.ctrl >= 0) g.w = o.w; } else this.gates.push(g = { w: o.w, from: s, to: s, x: o.x, y: o.y }); });
  }
  flip() { this.p = this.p.reverse().map((o) => ({ ...o, l: o.r, r: o.l })); this.measure(); }
  good(w) { return w.ok && (this.town || (w.kind !== 1 && !w.roads.length)); }
  // points a metre apart. l and r: the room on both sides, seen the way it was traced
  trace(P, w, s, dir, long, used) {
    const out = []; for (let left = long; left > 0;) {
      const L = w.line.L; for (; dir > 0 ? s <= L : s >= 0; s += dir) { w.line.at(s, 0, Q); const c = cos(Q.a), n = sin(Q.a), edge = (e) => { const d = e < 0 ? -1 : 1; let m = 0; while (m < abs(e) && P.city.step(Q.x + n * d * (m + .3), Q.y - c * d * (m + .3)) !== 0) m += .3; return min(m, abs(e)); }, a = edge(P.within(w, s, -9)), b = edge(P.within(w, s, 9)), road = w.roads.find((r) => s > r[0] - .5 && s < r[1] + .5), m = (road || (this.town && a + b < .7)) && min(1.3, -P.within(w, s, -2), P.within(w, s, 2)); if (m !== false && m !== undefined) out.push({ x: Q.x, y: Q.y, z: P.height(w, s), l: m, r: m, road, w }); else out.push({ x: Q.x, y: Q.y, z: P.height(w, s), l: dir > 0 ? a : b, r: dir > 0 ? b : a }); if (--left < 0) return out; }
      w.line.at(dir > 0 ? L : 0, 0, Q); const h = Q.a + (dir < 0 ? PI : 0), node = dir > 0 ? w.b : w.a, street = w.place && w.place !== 'seawall'; let best = null, least = Infinity;
      for (const v of P.net.wout[node]) { if (used.has(v) || !this.good(v)) continue; const d = v.a === node ? 1 : -1; v.line.at(d > 0 ? 0 : v.line.L, 0, Q); const t = abs(wrap(Q.a + (d < 0 ? PI : 0) - h)) + (v.place && v.place !== 'seawall' && !street ? .7 : v.place === 'seawall' ? -.25 : 0); if (t >= 1.9) continue;
        // Prefer a through route over a short dead end, even if the
        // dead end points a little straighter ahead at this fork.
        const end = d > 0 ? v.b : v.a;
        const dead = this.town && v.line.L < left && !P.net.wout[end].some(q => q !== v && !used.has(q) && this.good(q));
        const score = t + (dead ? PI : 0);
        if (score < least) { least = score; best = [v, d]; }
      }
      if (!best) return out; const over = dir > 0 ? s - L : -s; [w, dir] = best; used.add(w); s = dir > 0 ? over : w.line.L - over;
    } return out;
  }
  at(s, side, out) { const { p, c } = this; let i = 0, j = p.length - 2; while (i < j) { const m = (i + j + 1) >> 1; if (c[m] <= s) i = m; else j = m - 1; } const a = p[i], b = p[i + 1], l = c[i + 1] - c[i] || 1, t = (s - c[i]) / l, dx = (b.x - a.x) / l, dy = (b.y - a.y) / l, e = clamp(side, -min(a.l, b.l), min(a.r, b.r)); out.x = a.x + dx * t * l + dy * e; out.y = a.y + dy * t * l - dx * e; out.z = a.z + (b.z - a.z) * t; out.a = atan2(dy, dx); out.l = min(a.l, b.l); out.r = min(a.r, b.r); return out; }
}

// Runners dress in every bright color. They stand here in the order of the rainbow; every seventh one goes to the next runner, so that sixteen
// in a row all differ and whoever runs beside or behind somebody wears something quite different.
export const SHIRTS = ['#d8342b', '#f0642d', '#f39a1f', '#f2cf2a', '#b9d63a', '#4faf46', '#1f8a6d', '#27b5ad', '#45b4e6', '#2b72d9', '#27408f', '#6b48c4', '#a63fb0', '#e23e8c', '#f59ab4', '#f1efe8'].map(pack);
// Through town a run club stops at red lights like everybody else, and runs on the spot until it is green. Whoever got across waits there
// for the others in the same way. The last one uses every red light for a rest.
// A run club: a loose pack two or three abreast. The last one is always a bit behind, walks now and then, and never runs alone:
// somebody drops back to keep them company.
class Run {
  constructor(all, place, me, now, event, n, fresh) {
    this.all = all; this.cast = []; this.things = []; this.time = 0; const P = all.people, r = P.rnd, way = this.way = place.way || new Way(P, place.at, event.town ? 150 : 125, event.town); if (!place.way) { if (way.L < 110) return; const far = (s) => { way.at(s, 0, Q); return hypot(Q.x - me.x, Q.y - me.y); }; if (far(way.L - 1) > far(1)) way.flip(); } const from = way.at(3, 0, {}); if (hypot(from.x - me.x, from.y - me.y) < 45 && !fresh) return;          // they come from the farther end
    const first = floor(r() * SHIRTS.length); let gap = 0;
    for (let i = 0; i < n; i++) {      // `gap`: how far behind the first; the pack gets thinner towards its end
      const last = i === n - 1, mate = i === n - 2, s = (place.start || 1) - gap, o = way.at(max(0, s), 0, {}), p = all.put('jog', o.x, o.y, [o.x + cos(o.a), o.y + sin(o.a)], 'trot', 'run'); Object.assign(p, { moves: true, run: s, gap, home: last ? .45 : mate ? -.45 : [-.75, .1, .9][i % 3] + (r() - .5) * .35, lane: 0, v: 2.6, swing: r() * 6, last, mate, puff: 9 + r() * 5, zTo: o.z, notice: r() < .3 });
      p.lane = p.home; p.tone[2] = SHIRTS[(first + i * 7) % SHIRTS.length]; if (s < 0 || !fresh) p.grow = 0; this.cast.push(p); gap += i % 3 === 2 ? 1.5 + r() * 1.1 + i * .10 : .35 + r() * .5; if (i === n - 3) gap += 9;
      if (i === 4 && now.rain > .4) all.people.hold(p, 'umbrella');          // there is always one
    } this.pace = 2.55 + r() * .2;
  }
  // The next road on the way: may they cross? If not, how far it is to their place in the queue
  kerb(p) {
    const P = this.all.people, g = this.way.gates.find((o) => o.from > p.run), d = g ? this.stop(g) - p.run : 99; let n = 0; for (const q of this.cast) if (q.held === g) n++; p.held = null; if (!g || p.pass === g || d > 3 + p.v * p.v / 2.4 + n * .5) return 99;          // the longer the queue, the sooner they slow down
    g.light ||= this.light(g); if (P.may(g.light, g.x, g.y)) { p.pass = g; return 99; } p.held = g; return this.place(p, (q) => q.held === g, this.stop(g));
  }
  // Whoever has to wait stands in rows, as many abreast as the sidewalk has room for right there, and never on a road. first: where the first row stands
  place(p, waits, first) {
    let n = 0, s = first, l, r, many; for (const q of this.cast) { if (q === p) break; if (waits(q)) n++; }
    for (;; s -= .95) { for (const o of this.way.gates) if (s > this.stop(o) && s < o.to + .7) s = this.stop(o); [l, r] = this.wide(s); many = 1 + floor((l + r) / .72); if (n < many || s < 1) break; n -= many; }
    p.slot = many < 2 ? (r - l) / 2 : -l + (l + r) * min(n, many - 1) / (many - 1); return s - p.run;
  }
  dry(s, e) { return [0, .25].every((on) => { this.way.at(clamp(s + on, 0, this.way.L - .01), e, Q); return this.all.people.city.step(Q.x, Q.y) !== 0; }); }
  // the last spot before a road where the first row can stand
  stop(g) { if (g.stop === undefined) { g.stop = g.from - .5; while (g.stop > g.from - 3 && !this.dry(g.stop, 0)) g.stop -= .25; } return g.stop; }
  // how far to the left and right of the way they can stand there, off the road
  wide(s) {
    const known = this.rows ||= new Map(), k = s.toFixed(1); if (known.has(k)) return known.get(k); let l = .85, r = .85;
    for (const back of [0, .5]) { this.way.at(clamp(s - back, 0, this.way.L - .01), 0, Q); l = min(l, Q.l); r = min(r, Q.r); while (l > .05 && !this.dry(s - back, -l)) l -= .1; while (r > .05 && !this.dry(s - back, r)) r -= .1; } known.set(k, [max(0, l), max(0, r)]); return known.get(k);
  }
  // the light they run by; a crossing that the map has without one gets that of the junction beside it. Runners need less time than walkers
  light(g) { const { net } = this.all.people, long = g.to - g.from; let { ctrl, phase } = g.w; if (ctrl < 0 && long > 9) { ctrl = net.signalAt(g.x, g.y, 20); this.way.at(g.from, 0, Q); if (ctrl >= 0) phase = net.phaseOf(ctrl, Q.a); } return { kind: ctrl < 0 ? 0 : 1, ctrl, phase, line: { L: long * .75 } }; }
  away(me) { return min(...this.cast.map((p) => hypot(p.x - me.x, p.y - me.y))); }
  // a bike or scooter comes up from behind: they make room for it before it is there. bike: seconds this still counts
  behind(me) { if (me.walk || me.ghost || me.v < 3.2) return false; const c = cos(me.a), s = sin(me.a); return this.cast.some((p) => { const x = p.x - me.x, y = p.y - me.y, f = x * c + y * s; return f > 0 && f < 26 && abs(x * s - y * c) < 3 && cos(p.a - me.a) > .7; }); }
  // uphill, more than 4 in 100
  climbs(p) { const { way } = this, a = clamp(p.run, 0, way.L - 13), z = way.at(a, 0, Q).z; return way.at(a + 12, 0, Q).z - z > .5; }
  step(dt, me) {
    const { way, cast, all } = this, P = all.people, T = P.terrain, head = cast[0], tail = cast.at(-1), mate = cast.at(-2); this.time += dt; if (this.over) return; this.bike = this.behind(me) ? 1.5 : max(0, (this.bike || 0) - dt); const left = cast.find((p) => p.held && p.held.to < head.run)?.held, next = left && way.gates.find((o) => o.from > left.to), beyond = left && min(left.to + 9, next ? this.stop(next) : 1e9);          // a road that some of them still have to cross
    // Decide who is ahead before anyone moves. Two abreast can otherwise
    // both brake for each other, shoulder to shoulder across the whole road.
    for (const p of cast) p.beforeRun = p.run;
    for (const p of cast) {
      let want; if (p === head) want = this.pace; else if (p === tail) { const lag = head.run - p.run - (mate.gap - 9); p.puff -= dt; if (p.puff < 0) { p.walks = !p.walks && lag < 34; p.puff = p.walks ? 4 + P.rnd() * 3 : 9 + P.rnd() * 7; } want = p.walks ? 1.45 : lag > 26 ? 3.15 : lag < 9 ? 2.3 : 2.85; }
      else if (p === mate) want = tail.v + clamp((tail.run + .5 - p.run) * .8, -.8, .8); else want = this.pace + clamp((head.run - p.gap - .5 * sin(this.time * .13 + p.swing) - p.run) * .35, -.6, .7);
      p.slot = undefined; let room = this.kerb(p); const g = way.gates.find((o) => p.run > o.from - 1.5 && p.run < o.to + 1.5), on = g && p.run > g.from && p.run < g.to + 1; if (g && (on || p.held)) P.crossing.push({ x: p.x, y: p.y, vx: cos(p.a) * p.v, vy: sin(p.a) * p.v, r: .35 });
      let near = 9, side = 0; if (way.town || this.bike || p.file) for (const q of cast) if (q !== p && abs(q.beforeRun - p.run) < .7 && hypot(q.x - p.x, q.y - p.y) < .6) { const e = p.lane - q.lane; side = abs(e) > .02 ? sign(e) : p.n < q.n ? -1 : 1; if (q.beforeRun > p.run || (q.beforeRun === p.run && q.n < p.n)) near = min(near, q.v * .75); }          // nobody runs in somebody else: one drops back, both move apart
      p.apart = side ? clamp((p.apart || 0) + side * dt * 1.6, -.6, .6) : (p.apart || 0) * (1 - min(1, dt * .5));
      if (on) want = max(want, 2.5); else if (left && p.run > left.to) room = min(room, this.place(p, (q) => q.run > left.to, beyond)); if (p.flee > 0) { p.flee -= dt; want = 4.2; } if (room < 9) want = min(want, room < .12 ? 0 : sqrt(3 * room)); want = min(want, max(on ? 1 : .5, near), p.stop ?? 9);
      p.v += clamp(want - p.v, -(room < 9 || p.stop !== undefined ? 3 : 1.6) * dt, (p.flee > 0 ? 3.5 : 1.4) * dt); p.run += p.v * dt;
      if ((p.n + P.frame) % 3 === 0) this.dodge(p, me); const s = clamp(p.run, 0, way.L - .01), go = p.slot === undefined && g ? clamp(p.v, 0, 1) : 1;          // whoever sets off at a green light runs forward first, not sideways over the curb
      p.lane += clamp((p.slot !== undefined && room < 4 ? p.slot : (way.town && p.l + p.r > .6 ? -min(.75, p.l) + (min(.75, p.l) + min(.9, p.r)) * (p.home + .75) / 1.65 : p.home) + (p.off || 0) + p.apart) - p.lane, -.95 * dt * go, .95 * dt * go); way.at(s, p.lane, Q); { const X = Q.x - p.x, Y = Q.y - p.y, d = hypot(X, Y), k = d > 0 ? min(1, (p.v * 1.5 + .4) * dt / d) : 0; p.x += X * k; p.y += Y * k; clear(p, me, .95); if (p.file) P.around.keep(p, dt, 6); p.l = Q.l; p.r = Q.r; } way.at(min(way.L - .01, s + 1.4), p.lane, Q); turnTo(p, atan2(Q.y - p.y, Q.x - p.x), dt, 3.4);
      P.tread(p, dt, Q.z); all.idle(p, this.moving(p)); if (p.run < 0) p.grow = 0;
    }
    // at the end of the way they run on, out of sight; close to you they turn round and come back
    if (head.run >= way.L - .5) { if (hypot(head.x - me.x, head.y - me.y) < 70) this.back(); else for (const p of cast) if (p.run >= way.L - .5) p.gone = true; }
    if (cast.some((p) => p.gone)) { if (tail.gone || mate.gone || head.gone && cast.every((p) => p.gone || p.d > 60)) { this.over = true; return; } this.cast = cast.filter((p) => !p.gone); this.pace = 2.6; const h = this.cast[0]; for (const p of this.cast) p.gap = h.run - p.run; }
  }
  moving(p) { const wet = p.holds === 'umbrella' ? 'Umbrella' : ''; return p.v < .35 ? (p.last && p.v < .1 ? 'winded' : 'jogSpot' + wet) : p.v > 2.95 ? 'jog' + wet : p.v > 1.9 || wet ? 'trot' + wet : 'brisk'; }
  // the way back is the same way, on the other side of it: whoever is behind comes towards the first ones
  back() { const w = this.way, b = w.p.slice(-w.leg).reverse().map((o) => ({ ...o, l: o.r, r: o.l })); w.p = [...w.p, ...b.slice(1)]; w.measure(); }
  // round you, round others and round lamp posts: a step to the side in time
  dodge(p, me) {
    const P = this.all.people, c = cos(p.a), s = sin(p.a); let off = 0; const see = (x, y, wide, far = 5.5) => { const dx = x - p.x, dy = y - p.y, f = dx * c + dy * s, e = dx * s - dy * c; if (f > -.4 && f < far && abs(e - (off - (p.off || 0))) < wide) off = (p.off || 0) + (e > 0 ? e - wide - .1 : e + wide + .1); };
    if (p.d < 60) { for (const q of P.list) if (q !== p && q.d < 70) { const own = this.cast.includes(q); see(q.x + q.ox, q.y + q.oy, own ? .5 : .75, own ? 1.3 : 5.5); } const I = floor(p.x / 6), J = floor(p.y / 6), t = P.things; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const b of t.get(`${I + i},${J + j}`) || []) see(b.x, b.y, b.r + .4, 4); }
    // round you on the side where the path has more room
    if (!me.ghost) { const dx = me.x - p.x, dy = me.y - p.y, f = dx * c + dy * s, m = p.lane + dx * s - dy * c; if (f > (this.bike ? -14 : -.6) && f < 10 && abs(m - p.home - off) < 1.2) off = (m + (p.l ?? 1) > (p.r ?? 1) - m ? m - 1.25 : m + 1.25) - p.home; }
    // geese come before everything else: past them in a file, however many are in the pack
    p.stop = undefined; this.way.at(clamp(p.run, 0, this.way.L - .01), p.lane, Q); const e = P.around?.pack(p, cos(Q.a), sin(Q.a), -(p.l ?? 1), p.r ?? 1) ?? null; if (e !== null) { off = e - p.home; p.file = 2; } else if (p.file) p.file--;
    if (p === this.cast[0] && e === null) { const go = off - (p.off || 0); if (off && abs(off) > .45 && abs(go) > .3) this.side = off < 0 ? 'left' : 'right'; else if (!off) this.side = null; }          // on which side of somebody the first one goes past
    p.off = clamp(off, -2, 2);
  }
}

// Dog walkers who know each other: they stand in a ring and talk while the dogs chase each other around them. The smallest one leads.
class Dogs {
  constructor(all, place, me, now, event, n) {
    this.all = all; this.cast = []; this.dogs = []; this.things = []; this.time = 0; const P = all.people, r = P.rnd, [x, y] = place.at, turn = r() * 6; this.at = place.at; this.wide = place.wide || 7; n = min(n, 8);
    for (let i = 0; i < n; i++) { const a = turn + i / n * 2 * PI, R = .65 + n * .15 + r() * .15, X = x + cos(a) * R, Y = y + sin(a) * R; if (!all.free(X, Y)) continue; const p = all.put(r() < .25 ? 'elder' : 'gather', X, Y, [x, y], ['talk', 'listen', 'standPockets', 'talkMore', 'listen', 'stand'][i % 6]); p.chat = true; p.rest = p.clip; this.cast.push(p); }
    this.cast.slice(0, 7).forEach((p, i) => { const a = atan2(p.y - y, p.x - x), d = { with: p, free: true, x: x + cos(a) * 4, y: y + sin(a) * 4, z: p.z, a: a + PI / 2, v: 0, phase: r(), size: i ? .62 + r() * .6 : .40, coat: floor(r() * 6), tilt: 0, up: 0, late: i * .33 + .15, shy: i === 4, goal: [x + cos(a) * 4, y + sin(a) * 4] }; this.dogs.push(d); P.dogs.push(d); });
    this.round = r() * 6; this.way = r() < .5 ? 1 : -1; this.t = 4 + r() * 6; this.chase = true; this.trail = []; this.call = 9;
  }
  step(dt, me) {
    const { all, dogs } = this, P = all.people, T = P.terrain, r = P.rnd, [x, y] = this.at; if (!dogs.length) return; this.time += dt; this.t -= dt; this.call -= dt;
    if (this.t < 0) { this.chase = !this.chase; this.t = this.chase ? 14 + r() * 14 : 5 + r() * 6; if (this.chase) { this.way = r() < .5 ? 1 : -1; this.round = atan2(dogs[0].y - y, dogs[0].x - x); this.trail.length = 0; } else for (const d of dogs) { const a = r() * 6.3, R = 3.2 + r() * (this.wide - 3.4); d.goal = [x + cos(a) * R, y + sin(a) * R]; } }
    // one of them calls a dog now and then. It doesn't listen
    if (this.call < 0) { this.call = 16 + r() * 20; const p = this.cast[floor(r() * this.cast.length)]; this.calls = p; this.until = 3.5; } if (this.calls) { this.until -= dt; const p = this.calls, on = this.until > 0, d = dogs.find((o) => o.with === p); p.face = on && d ? atan2(d.y - p.y, d.x - p.x) : atan2(y - p.y, x - p.x); all.idle(p, on ? 'wave' : p.rest); if (!on) this.calls = null; }
    dogs.forEach((d, i) => {
      let gx, gy, fast; if (d.shy) { const p = d.with, a = atan2(p.y - y, p.x - x); gx = p.x + p.ox + cos(a + .5) * .75; gy = p.y + p.oy + sin(a + .5) * .75; fast = 1.6; }
      else if (!this.chase) { [gx, gy] = d.goal; fast = 1.5; }
      else if (!i) { const R = 3.6 + (this.wide - 3.8) * (.5 + .5 * sin(this.round * 1.7 + 1)); this.round += this.way * dt * 4.4 / R; gx = x + cos(this.round + this.way * .35) * R; gy = y + sin(this.round + this.way * .35) * R; fast = 5.2; this.trail.push([this.time, d.x, d.y]); while (this.trail.length > 2 && this.trail[0][0] < this.time - 3) this.trail.shift(); }
      else { const o = this.trail.find((q) => q[0] > this.time - d.late) || this.trail[0] || [0, d.x, d.y], e = (i % 3 - 1) * .5, c = atan2(o[2] - y, o[1] - x); gx = o[1] + cos(c) * e; gy = o[2] + sin(c) * e; fast = 6; }
      const dx = gx - d.x, dy = gy - d.y, l = hypot(dx, dy); d.v += clamp(min(fast, l * 2.6) - d.v, -12 * dt, 8 * dt); if (l > .12) d.a = wrap(d.a + clamp(wrap(atan2(dy, dx) - d.a), -dt * 6, dt * 6)); else d.v = 0; const c = l > 1.2 ? cos(d.a) : dx / (l || 1), s = l > 1.2 ? sin(d.a) : dy / (l || 1); d.x += c * d.v * dt; d.y += s * d.v * dt; d.phase += d.v * dt / (.75 * d.size + .35);
      for (const o of dogs) if (o !== d) { const X = d.x - o.x, Y = d.y - o.y, m = hypot(X, Y), least = .34 * (d.size + o.size); if (m < least && m > .01) { d.x += X / m * (least - m) * .5; d.y += Y / m * (least - m) * .5; } } const X = d.x - x, Y = d.y - y, m = hypot(X, Y); if (!d.shy && m < 2.9 && m > .01) { d.x += X / m * (2.9 - m) * min(1, dt * 6); d.y += Y / m * (2.9 - m) * min(1, dt * 6); }
      clear(d, me, 1); const z = T.surface(d.x, d.y, d.z + .7); d.z += (z - d.z) * min(1, dt * 10); d.up = 0; d.tilt = this.chase && d.v > 3 ? .05 * sin(d.phase * 6.28) : 0;
    });
  }
}

// A class on the grass, everybody behind or in front of the teacher. Each move: a movement, from and to which moment of it, seconds.
const MOVES = {
  taichi: [['ready', 0, .5, 5], ['set', .02, .5, 6.5], ['set', .5, .98, 5.5], ['bump', .3, .5, 5], ['bump', .5, .98, 5], ['throwDisc', 0, .4, 6], ['throwDisc', .4, .62, 5], ['throwDisc', .62, .98, 5], ['ready', .5, .98, 5], ['stand', 0, .3, 4]],
  yoga: [['stand', 0, .6, 7], ['set', .1, .53, 6], ['set', .53, .56, 7], ['take', .05, .45, 5], ['take', .45, .55, 7], ['sandKnees', 0, .7, 8], ['book', 0, .02, 13], ['sandKnees', .1, .9, 8], ['sandSit', 0, .8, 11], ['sunbatheKnee', 0, .8, 11], ['sunbathe', 0, 1, 20], ['sandSit', 0, .6, 8]],
};
const MAT = [-.95, 0, .95].flatMap((f) => [-.46, 0, .46].map((e) => [f, e]));       // corners, edges and middle: the whole mat lies on the grass, not half on a path
const MATS = [[.16, .30, .34, 1], [.34, .16, .30, 1], [.12, .12, .13, 1], [.42, .22, .16, 1], [.20, .28, .18, 1], [.30, .32, .42, 1]];
class Lesson {
  constructor(all, place, me, now, event, n) {
    this.all = all; this.cast = []; this.things = []; this.walls = []; this.time = 0; this.kind = event.what; const P = all.people, r = P.rnd, T = P.terrain, [x, y] = place.at, a = this.a = atan2(place.look[1] - y, place.look[0] - x), yoga = this.kind === 'yoga', gap = yoga ? [2.7, 1.7] : [2.1, 2.0], moves = this.moves = MOVES[this.kind]; this.long = moves.reduce((t, m) => t + m[3], 0);
    const z0 = T.surface(x, y, T.ground(x, y) + 1), at = (f, e) => [x + cos(a) * f - sin(a) * e, y + sin(a) * f + cos(a) * e], wide = n > 11 ? 5 : 4, seat = (X, Y, face, role) => {
      const z = T.surface(X, Y, T.ground(X, Y) + 1); if (!all.free(X, Y) || abs(z - z0) > .6 || !(yoga ? MAT : [[0, 0]]).every(([f, e]) => P.city.lawn(X + cos(face) * f - sin(face) * e, Y + sin(face) * f + cos(face) * e))) return null; const p = all.put(role, X, Y, [X + cos(face), Y + sin(face)], 'stand', this.kind); p.holds = ''; P.bare(p, ['coat', 'skirt', 'umbrella']); p.turn = face; p.notice = false; p.late = .15 + r() * .8; this.cast.push(p);
      if (yoga) {        // the mat follows the slope of the lawn and lies on its highest spot
        const mat = bed(T, X, Y, face, P.city); p.tone2[0] = p.tone[0]; this.things.push({ kind: 'towel', ...mat.lie, tone: MATS[floor(r() * MATS.length)] }); p.moves = p.firm = true; p.z = mat.z + .008; p.tip = [mat.up, mat.side]; const b = (f) => [X + cos(face) * f, Y + sin(face) * f]; this.walls.push(...P.city.addWalls(new Float32Array([...b(-.8), ...b(.8), z + .8]), this, 0));
      } return p; };
    const lead = seat(...at(yoga ? 3.4 : 2.6, 0), yoga ? a + PI : a, yoga ? 'jog' : 'elder'); if (lead) lead.late = 0; for (let row = 0; row < 6 && this.cast.length < n; row++) for (let k = 0; k < wide && this.cast.length < n; k++) seat(...at(-row * gap[0] + (r() - .5) * .25, (k - (wide - 1) / 2 + (row % 2 ? .25 : -.25)) * gap[1] + (r() - .5) * .2), a + (yoga ? 0 : (r() - .5) * .12), yoga ? 'jog' : r() < .6 ? 'elder' : 'gather');
    const k = this.cast; if (k.length > 4) { const p = k[2 + floor(r() * (k.length - 2))]; p.lost = true; p.late = yoga ? 3 : 4.2; const q = k.at(-1); if (yoga && q !== p) q.sleeps = true; if (event.lost) p.lines = event.lost; } this.time = r() * this.long;
  }
  leave() { this.all.people.city.dropWalls(this.walls, this); this.walls = []; }
  step(dt) {
    const { moves, all } = this; this.time += dt; for (const p of this.cast) {
      let t = (this.time - p.late + this.long) % this.long, i = 0; while (t > moves[i][3]) { t -= moves[i][3]; i = (i + 1) % moves.length; } let [clip, from, to, long] = moves[i]; if (p.sleeps) { clip = 'sunbathe'; from = 0; to = 1; long = this.long; t = this.time % this.long; }
      if (p.clip !== clip) all.idle(p, clip); const u = clamp(t / long, 0, 1), secs = CLIPS[clip].secs; p.once = true; p.phase = max(0, min(.999, from + (to - from) * u * u * (3 - 2 * u)) - dt / secs); if (p.blend > 0) p.blend = min(1, p.blend + dt * 2.6);
      // for a moment one of them faces the other way
      const face = p.turn + (p.lost && this.kind === 'taichi' && (i === 5 || i === 6) ? PI : 0); p.face = face; if (p.moves) p.a = face;
    }
  }
}

// The first swim of the year: everybody hops on the sand to keep warm, runs in together, splashes about and runs back out. Some turn
// round as soon as their feet are wet. One is in the water all the while and doesn't see what the fuss is about.
class Swim extends Coast {
  constructor(all, place, me, now, event, n) {
    super(all, place); const { W } = this, P = all.people, r = P.rnd, T = P.terrain; let deep = 3; const bed = (u, v) => { const [x, y] = this.map(u, v); return T.shore?.(x, y) ?? T.ground(x, y); }; while (deep < 14 && bed(deep, 0) > this.sea - .8) deep += .5; this.runners = []; const dry = (u, v) => { const [x, y] = this.map(u, v); return all.free(x, y) && this.height(u, v) > this.sea + .15; };
    for (let i = 0; i < n * 14 && this.runners.length < n; i++) {
      const v = (r() * 2 - 1) * min(W - 3, 5 + n * .55), u = -3.5 - r() * 5; if (!dry(u, v) || !dry(u / 2, v) || this.runners.some((p) => hypot(p.home[0] - u, p.home[1] - v) < 1)) continue; const p = this.lay('swim', ...this.map(u, v), place.a, 'hop');
      Object.assign(p, { home: [u, v], goal: [u, v], fast: 0, quick: 2.4 + r() * 1.5, slow: r() * 1.3, timid: this.runners.length % 5 === 3, far: deep * (.45 + r() * .55), firm: true }); if (r() < .22) { p.wear |= WEAR.scarf; p.tone2[2] = p.wear; } this.runners.push(p);
    }
    for (let i = 0, k = 0; i < 60 && k < 3 + n / 4; i++) { const v = (r() * 2 - 1) * W * .7, u = -11 - r() * 4; if (!dry(u, v) || this.cast.some((p) => { const [x, y] = this.map(u, v); return hypot(p.x - x, p.y - y) < .9; })) continue; const p = this.lay('gather', ...this.map(u, v), place.a + (r() - .5) * .3, 'standPockets'); p.firm = p.moves = false; p.watch = true; p.face = p.a; p.late = r(); p.lines = event.watching; k++; }
    if (this.runners.length) { const p = this.old = this.lay('swim', ...this.map(deep + 4, 2), place.a + PI, 'tread'); Object.assign(p, { fast: 0, stroke: 'breast', out: deep + 4, along: 2 }); p.wear &= ~WEAR.long; p.tone2[2] = p.wear; this.swimmers.push(p); } this.go('wait', 12 + r() * 10);
  }
  go(state, t) { this.state = state; this.t = t; for (const p of this.runners) p.goal = state === 'in' ? [p.timid ? .5 : p.far, p.home[1] + (this.all.people.rnd() - .5) * 2] : state === 'out' ? p.home : p.goal; }
  step(dt, me) {
    const { all, runners } = this, P = all.people, T = P.terrain, r = P.rnd; this.time += dt; this.t -= dt;
    if (this.t < 0) this.state === 'wait' ? this.go('ready', 3) : this.state === 'ready' ? this.go('in', 5) : this.state === 'in' ? this.go('splash', 9 + r() * 6) : this.state === 'splash' ? this.go('out', 9) : this.go('wait', 26 + r() * 20); const since = (this.state === 'in' ? 5 : 9) - this.t;
    for (const p of runners) {
      const back = p.timid && p.wet && this.state !== 'wait' && this.state !== 'ready', [x, y] = this.map(...(back ? p.home : p.goal)), dx = x - p.x, dy = y - p.y, l = hypot(dx, dy), depth = max(0, this.sea - p.z), go = this.state !== 'wait' && this.state !== 'ready' && l > .3 && (this.state === 'splash' || since > p.slow || back); if (this.state === 'in' && l < .4) p.wet = true; if (this.state === 'ready') p.wet = false;
      p.fast += clamp((go ? min((back ? 3.6 : p.quick) * (1 - .55 * min(1, depth)), l * 2.5) : 0) - p.fast, -8 * dt, 6 * dt); if (go) { this.turn(p, atan2(dy, dx), dt, 6); p.x += dx / l * min(l, p.fast * dt); p.y += dy / l * min(l, p.fast * dt); } else if (l < .5) this.turn(p, this.site.a + (this.state === 'splash' ? sin(this.time * .7 + p.n) * 2 : 0), dt, 3); clear(p, me, 1);
      p.v = p.fast; const z = max(T.surface(p.x, p.y, (T.shore?.(p.x, p.y) ?? T.ground(p.x, p.y)) + 1), this.sea - .95); p.z += (z - p.z) * min(1, dt * 9); all.idle(p, p.fast > .4 ? 'jog' : this.state === 'ready' ? 'ready' : this.state === 'splash' && !back ? p.n % 3 ? 'splash' : 'hop' : ['hop', 'stand', 'clap', 'hop', 'wave'][floor(p.n + this.time / 7) % 5]);
    }
    for (const p of this.cast) if (p.watch) all.idle(p, (this.state === 'in' || this.state === 'out') && since > p.late * 2 ? 'clap' : 'standPockets');
    if (this.old) { const p = this.old, [x, y] = this.map(p.out, 2 + sin(this.time * .05) * 5); p.x = x; p.y = y; p.z = this.sea + swell(x, y); if (me.ghost && hypot(me.x - x, me.y - y) < 60) { p.gone = true; this.cast = this.cast.filter((q) => q !== p); this.swimmers = []; this.old = null; } }
  }
}
export const KIND = { run: Run, dogs: Dogs, taichi: Lesson, yoga: Lesson, swim: Swim };
