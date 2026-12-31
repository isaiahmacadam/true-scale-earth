// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The people of the city: they walk along the mapped sidewalks and paths, wait at crossings, stop for a talk, sit on benches, jog on
// the seawall and walk their dogs. They step aside for you, a bump is a small push, and nobody is ever hurt. How full a place is comes from
// cities/<city>/people.json, and the shapes from world/figures.js. Positions are metres: x east, y north, z up.
import { CLIPS } from './gait.js';
import { LIKELY, dress, warmth } from './wardrobe.js';
import { Figures, WEAR } from '../world/figures.js';
import { PEOPLE } from '../settings.js';
import { SEATS, along, seatsNear } from '../play/seats.js';
import { behind, way } from './perch.js';
import { Scenes } from './scenes.js';
import { Remeasure } from './remeasure.js';

//             0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16   17   18   19   20   21   22   23
const HOURS = {   // guesses in the usual shape of a day, not counts
  day:     [.05, .03, .02, .02, .03, .08, .22, .55, .95, .80, .72, .85, 1.0, .95, .80, .80, .90, 1.0, .75, .50, .38, .30, .20, .10],
  evening: [.35, .22, .12, .05, .04, .06, .12, .25, .40, .48, .58, .72, .88, .88, .85, .86, .90, 1.0, 1.0, 1.0, .98, .90, .75, .55],
  all:     [.12, .08, .05, .04, .06, .15, .32, .55, .72, .78, .85, .92, 1.0, 1.0, .98, .95, .95, .92, .80, .65, .52, .40, .28, .18],
};
const at = (l, h) => { const i = Math.floor(h) % 24, t = h % 1; return l[i] + (l[(i + 1) % 24] - l[i]) * t; };
// Estimated shares of ordinary arrivals, chosen 2026-12-26: one adult, two adults or one adult with a child.
const PARTIES = { alone: 80, adults: 17, family: 3 };
const ROW = 65536;      // stride between rows of four-metre squares, wider than the active crowd
const SPACE = .65, SIDESTEP = .55;      // preferred clearance in metres, maximum extra movement in m/s
const REACH = 150, BLOCKS = { 1: .3, 2: .4, 6: .4, 7: .25, 8: .3, 9: .35, 10: .35, 11: .3, 12: .7, 13: .35, 15: .2, 22: .3, 23: .3, 24: .3, 25: .3, 26: .3, 28: .25 };      // street furniture to walk around: kind -> radius
const Q = {}, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), { cos, sin, hypot, floor, abs, min, max, sign, PI } = Math;
const waiting = p => (p.with || p).hold > 0 || (p.with || p).wait > 0;
const walking = p => p.v > 0 && !p.still && !p.with?.queued && !(p.with || p).halt && !waiting(p);
const blocks = (s, x, y, z, r) => { if (s.top < z + .35 || s.bot > z + 1.6 || x + r < min(s.ax, s.bx) || x - r > max(s.ax, s.bx) || y + r < min(s.ay, s.by) || y - r > max(s.ay, s.by)) return false; const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return hypot(x - s.ax - dx * t, y - s.ay - dy * t) < r; };      // is this wall that close, at the height of a body?

export class People {
  // place: people.json. streets: for the name of a street. lines the walks up with what is really there, a few at a time.
  constructor({ net, city, terrain, skyline, streets, place, man, figures, seed = 7 }) {
    Object.assign(this, { net, city, terrain, skyline, streets, place, man, figures }); this.list = []; this.level = 'none'; this.max = 120; this.time = 0; this.seed = seed; this.at = [1e9, 0]; this.walks = []; this.todo = []; this.sum = 0; this.fresh = true; this.things = new Map(); this.version = -1; this.frame = 0; this.waiting = 0;
    this.companions = new WeakMap(); this.crossing = []; this.steps = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, v: 0 })); this.steps.length = 0; this.spare = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, v: 0 })); this.voices = { near: 0, x: 0, y: 0, chatting: 0 }; this.says = this.chatter = this.feet = this.around = this.director = this.geese = this.birds = this.gulls = this.scare = null; this.dogs = []; this.scenes = new Scenes(this, place.scenes); this.again = new Remeasure(this);
  }
  rnd = () => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  set(level) { if (level === this.level) return; this.level = level; this.fresh = true; if (level === 'none') this.clear(); }
  // after a race without anybody: they walk in from afar, and nobody stands beside you all at once
  back(level, me) { this.set(level); this.fresh = false; this.scenes.seen = 9; this.at = [me.x - 99, me.y]; }
  clear() { this.scenes.clear(); this.list.length = 0; this.feet?.manners.sit([]); this.dogs.length = 0; this.crossing.length = 0; this.steps.length = 0; this.voices.near = this.voices.chatting = 0; this.says = this.scare = null; this.chatter?.hush(); this.geese?.clear(); this.director?.clear(); }

  // --- the walks: is this one really free, where does it cross a road, and how busy is it?
  tileAt(x, y) { const e = this.man.grid || this.man.extent, s = this.man.tile; return this.city.tiles.get(`${floor((x - e[0]) / s)}_${floor((y - e[1]) / s)}`); }
  free(x, y, z, r = .28, walls = this.city.wallsNear(x, y)) { for (const s of walls) if (blocks(s, x, y, z, r)) return false; return true; }
  close(x, y, z, r) { const l = []; for (const s of this.city.wallsNear(x, y)) if (blocks(s, x, y, z, r)) l.push(s); return l; }
  survey(w) {
    const L = w.line.L, n = max(2, Math.ceil(L / 1.5)), T = this.terrain, sea = this.man.seaLevel ?? -1e9; w.done = true; w.ok = false; w.roads = [];
    for (let i = 0; i <= 1; i++) { w.line.at(L * i, 0, Q); if (!this.tileAt(Q.x, Q.y)) { w.done = false; return; } }
    // a bridge is tried from above when the way below leads into the water
    for (const from of [3, 1e3]) {
      let z = null, good = true, road = null, on = 0; w.roads = []; w.z = new Float32Array(n + 1); w.room = new Float32Array(n * 2 + 2);
      for (let i = 0; i <= n && good; i++) { const s = L * i / n; w.line.at(s, 0, Q); const h = T.surface(Q.x, Q.y, z === null ? T.ground(Q.x, Q.y) + from : z + 1); const X = Q.x, Y = Q.y, beside = this.close(X, Y, h, 2.2); if (h < sea + .3 || (z !== null && abs(h - z) > 1.0) || !this.free(X, Y, h, .28, beside)) { good = false; break; } z = w.z[i] = h; const nx = sin(Q.a), ny = -cos(Q.a); for (const side of [0, 1]) { const u = (side ? 1 : -1) * nx, v = (side ? 1 : -1) * ny; let k = 0; while (k < 1.5 && this.free(X + u * (k + .3), Y + v * (k + .3), h, .3, beside) && T.surface(X + u * (k + .5), Y + v * (k + .5), h + .7) > h - .6) k += .3; w.room[i * 2 + side] = k; } const r = this.city.step(Q.x, Q.y) === 0; if (r) { on++; road ? road[1] = s : w.roads.push(road = [s, s]); } else if (road && s - road[1] > 1.6) road = null; }
      if (!good) continue; if (w.kind !== 1 && on / (n + 1) > .45) w.roads = [[0, L]]; w.ok = true; break;
    }
    if (w.kind === 1) w.roads = [[min(.4, L * .1), L - min(.4, L * .1)]]; w.roads = w.roads.filter((r) => r[1] - r[0] > 1.5); w.along = w.kind !== 1 && w.roads.some((r) => r[1] - r[0] > 26); if (w.along) w.ok = false;       // that is no crossing but a walk in the road
    // The mapped crossing can start out on the asphalt. Measure back
    // along its approach so the queue stops at the actual kerb.
    const approach = (node, dir) => {
      if (w.kind === 1 || w.along || !this.net.wout[node].some(v => v.kind === 1)) return 0;
      let d = 0;
      while (d < L) {
        w.line.at(dir > 0 ? L - d : d, 0, Q);
        if (this.city.step(Q.x, Q.y) !== 0) break;
        d += .25;
      }
      return min(d, L);
    };
    w.startRoad = approach(w.a, -1); w.endRoad = approach(w.b, 1);
    w.line.at(L / 2, 0, Q); const name = this.streets.where(Q.x, Q.y)[0], P = this.place; let q = P.streets?.[name]; const sea_ = !q && (this.man.quays || []).some((k) => { const l = k.line; for (let i = 0; i < l.length - 1; i++) { const dx = l[i + 1][0] - l[i][0], dy = l[i + 1][1] - l[i][1], t = clamp(((Q.x - l[i][0]) * dx + (Q.y - l[i][1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(Q.x - l[i][0] - dx * t, Q.y - l[i][1] - dy * t) < 14) return true; } return false; });
    if (q?.box && (Q.x < q.box[0] || Q.y < q.box[1] || Q.x > q.box[2] || Q.y > q.box[3])) q = null; w.area = sea_ ? P.seawall : q || (name ? { busy: 1, peak: 'all' } : P.paths) || { busy: 1, peak: 'all' }; w.place = sea_ ? 'seawall' : name;
  }
  weight(w) { return w.ok && w.kind !== 1 && w.line.L > 5 ? w.line.L * w.area.busy * at(HOURS[w.area.peak] || HOURS.all, this.hour) : 0; }
  // whoever they gathered around is somewhere else now: a new crowd is there at once
  leave() { this.at = [1e9, 0]; }
  gather(me) {
    const moved = hypot(me.x - this.at[0], me.y - this.at[1]), v = (this.city.version || 0) + this.again.count; if (moved > 400) { this.clear(); this.fresh = true; }
    if (moved > 30 || (this.version !== v && this.frame % 30 === 0)) { this.at = [me.x, me.y]; this.version = v; this.near = this.net.around(this.net.wgrid, me.x, me.y, REACH + 20); this.todo = this.near.filter((w) => !w.done || this.again.late(w)); this.again.stand(); this.furnish(me); this.sum = -1; }
    for (let i = this.fresh ? 400 : 5; i > 0 && this.todo.length; i--) { this.again.walk(this.todo.pop()); this.sum = -1; }
    if (this.sum < 0 || this.frame % 240 === 0) { this.walks = this.near.filter((w) => w.ok); this.sum = this.walks.reduce((s, w) => s + this.weight(w), 0); }
  }
  furnish(me) {                                        // benches, and things to walk around, by squares of 6 m
    this.things.clear(); this.seats = seatsNear(this.city, this.terrain, me.x, me.y, REACH); for (const t of this.city.near(me.x, me.y, REACH)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { if (hypot(o[i] - me.x, o[i + 1] - me.y) > REACH) continue; const k = o[i + 4], r = BLOCKS[k]; if (r || SEATS[k]) { const c = `${floor(o[i] / 6)},${floor(o[i + 1] / 6)}`, b = { x: o[i], y: o[i + 1], r: r || .75 }; (this.things.get(c) || this.things.set(c, []).get(c)).push(b); } }
  }

  // --- who comes, and who has gone
  populate(me, dt) {
    // Moving to another street in one frame can put the new starting point
    // inside a party that was out of sight. As with a fresh crowd, leave the
    // landing clear. Somebody just ahead may also need a head start.
    if (!me.ghost && hypot(me.x - this.lastX, me.y - this.lastY) > 30 + abs(me.v) * dt) {
      for (const p of this.list) {
        if (p.moves || p.stay || p.firm || abs(p.z - me.z) >= 2.2) continue;
        if (!me.walk && !p.with) this.feet?.manners?.arrive?.(p, me);
        if (p.still) continue;
        if (hypot(p.x + p.ox - me.x, p.y + p.oy - me.y) < (me.walk ? .62 : me.wide || .85)) (p.with || p).gone = true;
      }
    }
    this.lastX = me.x; this.lastY = me.y;
    const share = PEOPLE[this.level] * (1 - .42 * this.rain), want = me.high > 90 ? 0 : Math.round(min(this.max, this.sum / 38 * share * (this.feast || 1) + (this.scenes.events?.extra || 0) + (this.scenes.neighbours?.extra || 0))); this.want = want;
    for (const p of this.list) { p.d = hypot(p.x - me.x, p.y - me.y); if (!p.with && !p.stay && (p.d > REACH + 25 || (this.list.length > want + (this.scenes.events?.on ? 0 : 8) && p.d > 60 && !p.seen))) p.gone = true; }
    for (const p of this.list) if (p.with) {
      if (p.with.gone) p.gone = true;
      else if (this.companions.get(p.with) !== p) this.join(p, me);
    }
    if (this.list.some((p) => p.gone)) { this.list = this.list.filter((p) => !p.gone); this.dogs = this.dogs.filter((d) => !d.with.gone); }
    for (let tries = this.fresh ? want * 6 : 3; tries > 0 && this.list.length < want && this.sum > 0; tries--) {
      let w = null, s = 0, d = 1e9, dx = 0, dy = 0;      // of three places the nearest one, so that most people are where you are
      for (let k = 0; k < 3; k++) { let r = this.rnd() * this.sum, v = this.walks[0]; for (const o of this.walks) { r -= this.weight(o); if (r <= 0) { v = o; break; } } if (!v?.area) return; const t = this.rnd() * v.line.L; v.line.at(t, 0, Q); const x = Q.x - me.x, y = Q.y - me.y, e = hypot(x, y); if (e < d && !(e < (this.fresh ? 5 : 40)) && this.vacant(v, t, Q.x, Q.y)) { w = v; s = t; d = e; dx = x; dy = y; } } if (!w) continue;
      const ahead = (dx * cos(me.look) + dy * sin(me.look)) / (d || 1) > .45;
      if (d > REACH || (!this.fresh && ahead && d < REACH * .6)) continue; this.arrive(w, s, me);
    }
    this.fresh = this.fresh && this.todo.length > 0;
  }
  // Choose among the usual three places before drawing a party. Otherwise
  // rejecting a walker on a crowded path amounts to rerolling who comes.
  vacant(w, s, x, y) {
    const z = this.height(w, s);
    for (const p of this.list) {
      const dx = x - p.x - p.ox, dy = y - p.y - p.oy;
      if (abs(p.z - z) < .8 && dx * dx + dy * dy < SPACE * SPACE) return false;
    }
    return true;
  }
  arrive(w, s, me) {
    const who = w.area.who || {}, r = this.rnd(); let sum = 0, role = 'walk'; for (const k of ['gather', 'rest', 'jog', 'dog', 'visit', 'elder', 'outreach', 'cleaner', 'police']) if (r < (sum += who[k] || 0)) { role = k; break; } if (role === 'walk' && r > .985) role = 'jog'; if (role === 'walk' && !who.gather && r > .955) role = 'gather';
    const seats = this.seats?.filter((b) => b.key !== this.mine && !this.list.some((p) => p.key === b.key)); if (seats?.length && !this.rain && this.temp > 3 && this.rnd() < (this.temp > 15 && seats.some((b) => b.log) ? .45 : .10)) { const b = seats[floor(this.rnd() * seats.length)], d = hypot(b.x - me.x, b.y - me.y); if (this.fresh || d > 60) return this.bench(b); }
    if (role === 'gather' || role === 'rest') return this.settle(role, w, s); const p = this.add(role, w, s, this.rnd() < .5 ? 1 : -1);
    const first = this.list.length - 1;
    if (role === 'dog') { p.lat = .3; this.dogs.push({ with: p, x: p.x + cos(p.a), y: p.y + sin(p.a), z: p.z, a: p.a, v: 0, phase: this.rnd(), size: .5 + this.rnd() * .55, coat: floor(this.rnd() * 6) }); }
    let companion = null;
    if (role === 'police' || role === 'outreach' || role === 'cleaner') companion = role;
    else if (role === 'walk' || role === 'visit' || role === 'elder') {
      const { alone, adults, family } = PARTIES, draw = this.rnd() * (alone + adults + family);
      if (draw >= alone) companion = draw < alone + adults ? role : 'child';
    }
    if (companion) {
      const q = this.add(companion, w, s, p.dir); q.with = p; q.pace = p.pace = min(p.pace, q.child ? 1.05 : q.pace); p.lat = -.36; q.beside = .68;
      // Start at the same offsets they will aim for, not two random ones.
      this.join(q, me);
    }
    // If either place is occupied, try the next arrival spot as a whole party.
    for (let i = first; i < this.list.length; i++) {
      const a = this.list[i];
      for (let j = 0; j < i; j++) {
        const b = this.list[j];
        if (abs(a.z - b.z) > .8 || hypot(a.x - b.x - b.ox, a.y - b.y - b.oy) >= (j < first ? .85 : .45)) continue;
        this.list.length = first;
        if (role === 'dog') this.dogs.pop();
        return;
      }
    }
  }
  // Start a new pair in formation, before either of them walks or reacts.
  join(q, me) {
    const p = q.with, { w, s } = p;
    this.companions.set(p, q);
    for (const [o, side] of [[p, p.lat], [q, p.lat + q.beside]]) {
      w.line.at(s, this.within(w, s, side * p.dir), Q);
      if (this.safeStep(o, Q.x, Q.y, me)) { o.x = o.px = Q.x; o.y = o.py = Q.y; }
    }
  }
  // what: what they take part in, such as run or volleyball. It decides instead of the role how likely each build is
  add(role, w, s, dir, what = role) {
    const likely = { ...LIKELY, ...this.place.builds }, o = dress(this.rnd, role, { temp: this.temp, rain: this.rain > .4, likely: likely[what] || likely.anyone }); w.line.at(s, 0, Q);
    const p = { ...o, role, w, s, dir, lat: (this.rnd() - .5) * 1.1, off: 0, x: Q.x, y: Q.y, z: this.height(w, s), a: Q.a + (dir < 0 ? PI : 0), v: 0, ox: 0, oy: 0, clip: '', was: '', phase: this.rnd(), old: 0, blend: 0, grow: this.fresh ? 1 : 0, look: 0, lookTo: 0, notice: this.rnd() < .4, wait: 0, n: this.count = (this.count || 0) + 1, d: 99, seen: false, still: null, draw: null };
    const l = p.lat * dir; p.x += sin(Q.a) * l; p.y -= cos(Q.a) * l; p.draw = [[0, 0, 0, 0], [0, 0, 0, 1], o.body, o.tone, o.tone2, [0, ...o.cut]]; this.pose(p, 0); this.list.push(p); return p;
  }
  bench(b) {                                           // one or two on a bench, facing the way it faces
    const two = this.rnd() < .35, a = b.a; const mid = (this.rnd() * 2 - 1) * max(0, b.half - .85); for (const k of two ? [mid - .42, mid + .42] : [mid + (this.rnd() - .5) * .8]) { const p = this.add(this.rnd() < .3 ? 'elder' : 'walk', this.walks[0], 0, 1); if (p.child) continue; p.holds = p.holds === 'phone' ? 'phone' : ''; p.key = b.key; p.still = way(b, two, p.holds === 'phone', p.height, this.rnd()); this.bare(p, ['umbrella', 'cup', 'pack', 'tote', 'coat', 'skirt']); p.set = behind(b, p.still, p.height); [p.x, p.y] = along(b, k); p.x -= cos(a) * p.set; p.y -= sin(a) * p.set; p.along = k; p.z = b.z + b.high - .47; p.a = p.face = a + (two ? -sign(k - mid) * .12 : 0); p.chat = two; this.clipTo(p, p.still, true); }
  }
  // somebody who belongs to a room (world/rooms.js): stays in one place, and is not asked to step aside
  settled(spec, x, y, z, a) {
    const w = this.near?.find((v) => v.ok); if (!w) return null; const p = this.add(spec.role || 'gather', w, 0, 1); this.bare(p, ['umbrella', 'phone', 'cup', 'pack', 'tote', 'hood', ...(spec.high ? ['coat', 'skirt'] : [])]); p.holds = ''; if (spec.holds) this.hold(p, spec.holds); if (spec.top) { p.tone[2] = parseInt(spec.top.slice(1), 16); p.cut[2] = 5; p.draw[5][3] = 5; } if (spec.k !== undefined) p.tone2[3] += 4;          // a person's own number, over 2 for those inside a building
    Object.assign(p, { stay: true, x, y, z, a, face: a, still: spec.clip, grow: 1 }); this.clipTo(p, spec.clip, true); this.pose(p, 0); return p;
  }
  bare(p, names) { for (const n of names) p.wear &= ~WEAR[n]; p.tone2[2] = p.wear; }
  hold(p, what) { p.holds = what; p.wear |= WEAR[what]; p.tone2[2] = p.wear; }
  settle(role, w, s) {                                 // a few people standing together, or somebody sitting by a wall
    // A circle of people talking at a junction can block both walks.
    // Gather farther along the same path and check the spot as usual.
    if (role === 'gather' && w.line.L > 4) {
      if (s < 2 && this.net.wout[w.a].length > 2) s = 2;
      if (s > w.line.L - 2 && this.net.wout[w.b].length > 2) s = w.line.L - 2;
    }
    if (w.roads.some((r) => s > r[0] - 3 && s < r[1] + 3)) return; const L = w.line, side = this.rnd() < .5 ? 1 : -1; L.at(s, 0, Q); const z = this.height(w, s), nx = sin(Q.a) * side, ny = -cos(Q.a) * side, base = { x: Q.x, y: Q.y }; let gap = 0; while (gap < 5 && this.free(base.x + nx * (gap + .3), base.y + ny * (gap + .3), z, .3)) gap += .3; const wall = gap < 5;
    if (w.area.quiet && wall && this.scenes.neighbours) return this.add('walk', w, s, side);      // along the wall, life/neighbours.js says who is there
    if (this.city.step(base.x + nx * min(gap, 1.4), base.y + ny * min(gap, 1.4)) === 0) return;
    if (role === 'rest') { if (!wall) return; const p = this.add('rest', w, s, 1); this.bare(p, ['umbrella', 'cup', 'phone', 'coat', 'skirt', 'tote', 'pack']); p.x = base.x + nx * (gap - .12); p.y = base.y + ny * (gap - .12); p.z = z; p.a = p.face = Math.atan2(-ny, -nx); p.still = 'floor'; this.clipTo(p, 'floor', true); return; }
    const n = w.area.quiet ? 2 + floor(this.rnd() * 4) : this.rnd() < .3 ? 1 : 2 + floor(this.rnd() * 2.4), o = wall ? max(.35, gap - .75) : .9, cx = base.x + nx * o, cy = base.y + ny * o, turn = this.rnd() * 6.3;
    if (this.list.some((p) => p.still && hypot(p.x - cx, p.y - cy) < 2.4)) return;
    for (let i = 0; i < n; i++) { const t = turn + i / n * 2 * PI, r = n < 2 ? 0 : .42 + n * .085, x = cx + cos(t) * r, y = cy + sin(t) * r; if (!this.free(x, y, z, .22)) continue; const p = this.add(this.rnd() < .15 ? 'elder' : 'gather', w, s, 1); p.x = x; p.y = y; p.z = this.terrain.surface(x, y, z + 1); p.a = p.face = n < 2 ? Math.atan2(-ny, -nx) + (this.rnd() - .5) : t + PI; if (n < 2 && p.holds === '') this.hold(p, 'phone'); if (n > 1 && p.holds === 'phone') { p.holds = ''; this.bare(p, ['phone']); } p.chat = n > 1; p.still = n < 2 ? this.standing(p) : p.holds ? this.standing(p) : ['talk', 'listen', 'talkMore', 'listen'][i % 4]; this.clipTo(p, p.still, true); }
  }
  height(w, s) { const z = w.z, t = clamp(s / w.line.L, 0, 1) * (z.length - 1), i = min(floor(t), z.length - 2); return z[i] + (z[i + 1] - z[i]) * (t - i); }

  within(w, s, side) { const i = min(w.z.length - 2, floor(clamp(s / w.line.L, 0, 1) * (w.z.length - 1))) * 2, R = w.room; return clamp(side, -min(R[i], R[i + 2]), min(R[i + 1], R[i + 3])); }      // as far to the side as the walls allow

  // --- crossings
  // May somebody start across? A light says so, or no car is about to arrive. A car that is already too close is always let through.
  may(w, x, y) {
    if (w.kind === 1 && w.ctrl >= 0) { const ok = this.signal ? this.signal(w) : null; if (ok === false) return false; if (ok !== true) { const [c, left] = this.net.light(w.ctrl, w.phase, this.time); if (c || left < w.line.L / 1.7) return false; } }
    for (const c of this.cars || []) { const dx = x - c.x, dy = y - c.y, along = dx * cos(c.a) + dy * sin(c.a), off = abs(-dx * sin(c.a) + dy * cos(c.a)); if (c.v > .8 && along > -2 && along < c.v * 4 + 3 && off < 9) return false; }
    const m = this.wheels; if (m && m.v > 1.5) { const dx = x - m.x, dy = y - m.y, along = dx * cos(m.a) + dy * sin(m.a), off = abs(-dx * sin(m.a) + dy * cos(m.a)); if (along > -1 && along < m.v * 2.6 + 2 && off < 5) return false; } return true;      // nor does anybody step out right before a bike
  }
  next(p) {                                            // the way on at the end of a walk: mostly straight ahead, back only at a dead end
    const { w, dir } = p, node = dir > 0 ? w.b : w.a, L = w.line; L.at(dir > 0 ? L.L : 0, 0, Q); const h = Q.a + (dir < 0 ? PI : 0); let best = null, sum = 0;
    for (const v of this.net.wout[node]) { if (v === w || !v.ok) continue; const d = v.a === node ? 1 : -1; v.line.at(d > 0 ? 0 : v.line.L, 0, Q); const t = abs(wrap(Q.a + (d < 0 ? PI : 0) - h)), k = (t < .6 ? 5 : t < 1.9 ? 1.4 : .1) * (v.kind === 1 ? .9 : 1) * (v.line.L < 4 && this.net.wout[d > 0 ? v.b : v.a].length < 2 ? .02 : 1) * (.4 + min(3, v.area.busy)); sum += k; if (this.rnd() * sum < k) best = [v, d]; } return best;
  }

  // --- one moment
  update(dt, me, { hour, day, rain, cars, climate = this.place.climate }) {
    this.wheels = me.walk || me.ghost ? null : me;      // you, while you ride
    if (this.level === 'none') return; this.frame++; this.time += dt; this.hour = hour; this.day = day; this.rain = rain; this.cars = cars; this.temp = warmth(climate || { coldest: 5, warmest: 20 }, day, hour); this.gather(me); if (!this.near) return; if (this.wet !== rain > .4) { this.wet = rain > .4; for (const p of this.list) if (this.wet ? !p.holds && !p.still && !p.child && p.role !== 'jog' && p.role !== 'dog' && p.n % 5 < 3 : p.holds === 'umbrella') { if (this.wet) this.hold(p, 'umbrella'); else { this.bare(p, ['umbrella']); p.holds = ''; if (p.still) p.still = 'stand'; } } }
    this.populate(me, dt); this.crossing.length = 0; this.steps.length = 0; this.scenes.step(dt, me, { hour, day, rain, temp: this.temp }); this.geese?.step(dt, this, me, { hour }); this.director?.step(dt, { me, hour, day, month: this.month, rain, P: this });
    let mx = 0, my = 0, mass = 0, chat = 0;
    for (const p of this.list) {
      const slow = p.d > 70 && !p.with && (p.n + this.frame) % 3; if (p.moves) { /* its scene moves it */ } else if (p.still) this.rest(p, dt); else if (slow) p.owed = (p.owed || 0) + dt; else { this.walk(p, dt + (p.owed || 0), me); p.owed = 0; }
    }
    for (const p of this.list) {
      if (p.with) continue;      // their companion reacts for both
      // Finish a stumble even when the rider has already left the street.
      if (p.stay && p.spec !== undefined) this.notice(p, me); else if (p.firm) { /* its scene keeps clear of you */ } else if (this.feet && (p.d < 10 + abs(me.v) * 3.4 || p.ox || p.oy || p.halt || p.mind?.sore > 0)) this.feet.react(p, dt, me);          // life/manners.js, loaded later
    }
    this.giveWay(me, dt);
    if (me.push && !me.ghost) this.feet?.manners?.yieldRoom(me);
    for (const p of this.list) {
      // A stopped queue needs a planted stance. The intended pace can
      // still be that of a companion who has already gone past.
      p.queued = p.heldBack && this.made(p, dt) < .12 * dt;
      if (p.d < 24 && !p.hush) { const k = 1 - p.d / 24; mx += p.x * k; my += p.y * k; mass += k; if (p.chat) chat++; }
      if (p.heed > 0) { p.heed -= dt; p.lookTo = clamp(wrap(Math.atan2(me.y - p.y, me.x - p.x) - p.a), -1.15, 1.15); } p.look += clamp(p.lookTo - p.look, -dt * 2.4, dt * 2.4); p.grow = min(1, p.grow + dt * 1.4); this.pose(p, dt);
    }
    for (const d of this.dogs) if (!d.free) this.trot(d, dt, me); const V = this.voices; V.near = min(1, mass / 9); V.chatting = chat; if (mass) { V.x = mx / mass; V.y = my / mass; }
    this.list.sort((a, b) => a.d - b.d); for (const p of this.list) { if (this.steps.length > 3 || p.d > 12) break; if (p.v > .3 && !p.hush) this.steps.push(Object.assign(this.spare[this.steps.length], { x: p.x + p.ox, y: p.y + p.oy, z: p.z, v: p.v })); }
    this.feet?.step(dt, this.list, me);                       // feet that hold the ground: life/footwork.js, loaded later
    this.chatter?.step(dt, me, { hour, day });             // now and then somebody nearby says something: life/chatter.js, loaded later
  }
  // Keep the last step on solid ground. Don't make a new crossing, slide through
  // a rail or undo a step out of the player's way. Scenes and seats stay put.
  safeStep(p, x, y, me, onRoad = false, braking = false) {
    if (me && !me.ghost && abs(p.z - me.z) < 2.2 && hypot(x - me.x, y - me.y) < (me.walk ? .62 : me.wide || .85)) return false;
    if (this.geese?.list.some(g => hypot(x - g.x, y - g.y) < .5)) return false;
    const returning = !me && hypot(x - p.x, y - p.y) < hypot(p.ox, p.oy);
    if (this.city.step(x, y) === 0) {
      if (this.city.step(p.x + p.ox, p.y + p.oy) !== 0) return false;
      // A path change can clear permission before the road surface ends.
      // Allow a dodge only if the walk itself is on the road, not just
      // the offset left by an earlier dodge beside a narrowing kerb.
      const dodging = !me && !p.queued && walking(p) && this.city.step(p.x, p.y) === 0;
      if (!onRoad && !(p.with || p).ready && !returning && !dodging) return false;
      if (this.cars?.some(c => {
        const d = hypot(c.x - x, c.y - y);
        if (d >= 4) return false;
        // A car waiting at the line can creep at a fraction of a cm/s.
        const crossing = onRoad && (p.with || p).ready, stopped = crossing && c.v < .01;
        if (braking && stopped) return false;
        // A car in the next lane can otherwise pin two walkers face to face.
        // Keep half a bus width plus walking room. Only someone already
        // shuffling across can pass here, and only beside stopped traffic.
        if (crossing && (braking || stopped && p.v <= .5) && abs((x - c.x) * sin(c.a) - (y - c.y) * cos(c.a)) > 2) return false;
        return !((returning || stopped) && d > hypot(c.x - p.x - p.ox, c.y - p.y - p.oy));
      })) return false;
    }
    const h = this.terrain.surface(x, y, p.z + .6);
    if (abs(h - p.z) > .35 || h <= (this.skyline?.water?.(x, y) ?? this.man.seaLevel ?? -1e9) + .2) {
      if (!returning || h > p.z + .35) return false;
      const here = this.terrain.surface(p.x + p.ox, p.y + p.oy, p.z + .6);
      if (here > min(p.z - .35, this.man.seaLevel ?? -1e9) || h < here) return false;
    }
    if (!this.free(x, y, p.z, .22)) return false;
    if (me) p.zTo = h;      // a probe of the space beside a pair leaves their heights alone
    return true;
  }
  // One allowance for the whole frame, even when several people meet or one side is blocked.
  makeRoom(p, dx, dy, me, passing, crossing) {
    if (p.still || p.moves || p.stay || p.firm || p.room <= 0) return;
    // Even a step onto the kerb would shift the queue. Keep room for
    // someone who has already started across on a clear signal.
    if (crossing && !passing && (!(p.with || p).ready || waiting(p)) && this.city.step(p.x + p.ox, p.y + p.oy) === 0) return;
    const k = min(1, p.room / hypot(dx, dy)); dx *= k; dy *= k;
    if (!this.safeStep(p, p.x + p.ox + dx, p.y + p.oy + dy, me, passing)) return;
    p.x += dx; p.y += dy; p.room -= hypot(dx, dy);
  }

  // If the drift cannot clear a late conflict, shorten just the forward
  // part of this step. Never reverse a step or cancel a dodge for the player.
  shorten(p, dx, dy, need, me) {
    if (p.still || p.moves || p.stay || p.firm || p.heldBack || p.jolt || p.leap) return;
    // Once the dodge stops moving, the forward step can still be cut
    // short. Keep the offset itself and check the ground under the body.
    if ((p.ox || p.oy) && (p.mind?.vx || p.mind?.vy)) return;
    const x = p.x + p.ox, y = p.y + p.oy;
    const c = cos(p.a), s = sin(p.a), toward = c * dx + s * dy;
    if (toward <= 0) return;
    const step = min(need / toward, (x - p.px) * c + (y - p.py) * s);
    // At a shuffle, brake here as well as in the final trim so a car
    // behind cannot keep the route advancing under a stopped walker.
    if (step > 0 && this.safeStep(p, x - step * c, y - step * s, me, true, p.v <= .5)) {
      p.x -= step * c; p.y -= step * s; p.heldBack = true;
      // A queue must not carry the route marker past the next kerb.
      if (p.w && !p.with) p.s = clamp(p.s - p.dir * step, 0, p.w.line.L);
    }
  }

  // Sweep once after steering, before the feet land. Look a step or two ahead
  // along the actual motion, including turns, companions and reactions to the player.
  giveWay(me, dt) {
    if (!(dt > 0)) return;
    // Each four-metre square holds indices into the list. Only look at
    // people already inserted, so every pair is seen once in either direction.
    const cells = this.cells ||= new Map(), prev = this.prev ||= [];
    const near = this.closePairs ||= [];
    cells.clear(); near.length = 0;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      p.room = SIDESTEP * dt; p.heldBack = false; p.ease = 9;
      p.sx = (p.x + p.ox - p.px) / dt; p.sy = (p.y + p.oy - p.py) / dt;
      // Finishing a dodge uses part of the same side step as passing somebody.
      if (p.mind && !p.mind.act) {
        const a = p.a + (p.veer || 0), used = abs(p.sx * sin(a) - p.sy * cos(a));
        if (used > .001) p.room = max(0, SIDESTEP - used) * dt;
      }
      const cell = floor((p.x + p.ox) / 4) + ROW * floor((p.y + p.oy) / 4);
      for (let v = -ROW; v <= ROW; v += ROW) for (let u = -1; u <= 1; u++) for (let j = cells.get(cell + v + u); j !== undefined; j = prev[j]) {
        const q = this.list[j], x = p.x + p.ox - q.x - q.ox, y = p.y + p.oy - q.y - q.oy;
        if (abs(x) > 4 || abs(y) > 4 || abs(p.z - q.z) > .8 || (p.still && q.still)) continue;
        const vx = p.sx - q.sx, vy = p.sy - q.sy;
        const t = clamp(-(x * vx + y * vy) / (vx * vx + vy * vy || 1), 0, 1.1);
        const dx = x + vx * t, dy = y + vy * t, d = hypot(dx, dy);
        // A bench or a group across the path calls for a route round
        // the whole obstruction, even outside the usual steering range.
        if (this.around && (p.still || q.still)) {
          const walker = p.still ? q : p;
          // Allow for knees in front of a seat, before heading into
          // the low wall that keeps a rider clear of them.
          if (d < SPACE || d < 1 && this.feet?.manners?.seats?.has(p.still ? p : q))
            (walker.with || walker).blocked = this.time + 2;
        }
        if (d >= SPACE) continue;
        // If the remaining side step cannot clear a collision, ease off before meeting.
        // Keep moving at least at a shuffle so two people can still get past.
        if (p.with !== q && q.with !== p && t > 0 && t < .65 && d + t * .65 < .50) {
          const pace = max(.3, (hypot(x, y) - .45) * 1.1);
          if (x * cos(p.a) + y * sin(p.a) < 0) p.ease = min(p.ease, pace);
          if (x * cos(q.a) + y * sin(q.a) > 0) q.ease = min(q.ease, pace);
        }
        const now = x * x + y * y, close = now < .6 * .6;
        // At the last moment use the actual gap. Otherwise drift towards a
        // clear pass over the time left, choosing the right if exactly head on.
        const last = close && (!t || (d > .001 && now < .5 * .5));
        const distance = last ? hypot(x, y) : d;
        const gap = close ? (.64 - distance) * .5 : (SPACE - distance) * dt / max(.1, t) * .9;
        let ux = distance < .001 ? sin(p.a) : (last ? x : dx) / distance;
        let uy = distance < .001 ? -cos(p.a) : (last ? y : dy) / distance;
        // Give two slow walkers nose to nose a way past one another.
        // Keep the side they are already on. Both see the same passing line.
        // Two walkers stopped on the same crossing can turn towards a
        // companion and lose their head-on angle. They still need to pass.
        const opposed = p.queued && q.queued && p.w === q.w && p.dir !== q.dir && (p.with || p).ready && (q.with || q).ready;
        const facing = cos(p.a - q.a) < (opposed ? 0 : -.7), slow = min(p.v, q.v) <= .35;
        if (close && facing && slow && p.v > 0 && q.v > 0) {
          const nx = sin(p.a) - sin(q.a), ny = cos(q.a) - cos(p.a);
          const k = (x * nx + y * ny < 0 ? -1 : 1) / hypot(nx, ny);
          ux = nx * k; uy = ny * k;
        }
        // A crossing hold can start while both are still at full pace.
        // Once they slow face to face, let only the oncoming walker pass
        // the one waiting. Anyone behind still queues on road cells.
        const crossing = slow && (waiting(p) || waiting(q));
        if (crossing && close && facing && now > 0) {
          const other = waiting(p) ? p : q, walker = other === p ? q : p;
          const partner = other.with || this.companions.get(other);
          if (partner && (walker.with || walker).ready && walking(walker)) {
            // Brake before turning, or trimming the whole step can undo
            // the turn too. Pass the nearer end of the pair, not the gap.
            const r = hypot(x, y), k = (walker === p ? 1 : -1) / r;
            if (r < .46) this.shorten(walker, -x * k, -y * k, .46 - r, me);
            const right = (walker.x - (other.x + partner.x) / 2) * sin(walker.a) - (walker.y - (other.y + partner.y) / 2) * cos(walker.a);
            // Two parts around the person and one away from them.
            const turn = right >= 0 ? 2 : -2, d = r * Math.sqrt(5);
            ux = (x - turn * y) / d; uy = (y + turn * x) / d;
          }
        }
        const both = walking(p) && walking(q) && (!p.queued && !q.queued || facing && p.queued && q.queued);
        this.makeRoom(p, ux * gap, uy * gap, me, both || crossing && facing && walking(p), crossing);
        this.makeRoom(q, -ux * gap, -uy * gap, me, both || crossing && facing && walking(q), crossing);
        if (close) {
          near.push(p, q);
          const ax = q.x + q.ox - p.x - p.ox, ay = q.y + q.oy - p.y - p.oy, r = hypot(ax, ay);
          if (r < .46 && r > 0) {
            this.shorten(p, ax / r, ay / r, .46 - r, me);
            this.shorten(q, -ax / r, -ay / r, .46 - r, me);
          }
        }
      }
      prev[i] = cells.get(cell); cells.set(cell, i);
    }
    // A third person can still steer one walker back into the other.
    // Revisit close pairs in reverse order and trim only motion that closed the gap.
    for (let i = near.length - 2; i >= 0; i -= 2) {
      const p = near[i], q = near[i + 1];
      const x = q.x + q.ox - p.x - p.ox, y = q.y + q.oy - p.y - p.oy, r = hypot(x, y);
      if (r >= .45) continue;
      const shared = p.mind && p.mind === q.mind ? dt : 0;
      this.trim(p, x, y, r, me, shared);
      this.trim(q, -x, -y, r, me, shared);
    }
  }
  trim(p, x, y, r, me, shared = 0) {
    if (p.still || p.moves || p.stay || p.firm || p.jolt || p.leap) return;
    let dx = p.x + p.ox - p.px, dy = p.y + p.oy - p.py;
    // Companions take the same step aside for the rider. Keep that
    // step intact and brake only the stride towards each other.
    if (p.mind?.act && (p.mind.vx || p.mind.vy)) {
      if (!shared) return;
      dx -= p.mind.vx * shared; dy -= p.mind.vy * shared;
    }
    const closing = x * dx + y * dy;
    if (closing <= 0) return;
    const k = min(1, (.45 - r) * r / closing), a = p.x - dx * k, b = p.y - dy * k;
    if (this.safeStep(p, a + p.ox, b + p.oy, me, true, true)) { p.x = a; p.y = b; }
  }
  // Where the edge closes in, wait for the dodge to unwind before carrying
  // the offset forward. Look as far as the next stride and ground sample.
  edgeAhead(p, dt) {
    const d = max(.25, p.v * (1.5 * dt + .07)), x = p.x + p.ox + cos(p.a) * d, y = p.y + p.oy + sin(p.a) * d;
    return (this.city.step(x, y) === 0 && !(p.with || p).ready && this.city.step(p.x, p.y) !== 0)
      || this.terrain.surface(x, y, p.z + .6) < p.z - .35;
  }
  walk(p, dt, me) {
    if (p.ox || p.oy || p.edge) {
      const q = this.companions.get(p);
      p.edge = !!(p.ox || p.oy) && (this.edgeAhead(p, dt) || !!q && this.edgeAhead(q, dt));
      if (p.edge || p.with?.edge) { p.v = 0; return; }
    }
    if (p.with) return this.follow(p, dt); const { w } = p, L = w.line.L, s0 = p.s; let go = p.pace, held = false;
    // Estimate a shorter stride into a strong wind, before checking whether a crossing is clear.
    if (this.tailwind) go *= 1 + clamp(this.tailwind(p) * .01, -.2, 0);
    // the kerb: stop short of the road until it is clear. Whoever let somebody pass there looks again
    let crossing = false;
    for (const r of w.roads) {
      const edge = p.dir > 0 ? r[0] : r[1], d = (edge - p.s) * p.dir;
      if (p.halt && p.ready === r && d > -.1) p.ready = null;
      if (d > -.1 && d < 1.3 && p.ready !== r) {
        w.line.at(edge, 0, Q);
        if (this.may(w, Q.x, Q.y) && !(p.hold > 0)) p.ready = r;
        else {
          held = true;
          if (!(p.hold > 0) && p.wait === 0) p.hold = .3 + this.rnd() * .9;
          p.hold -= dt;
          if (d < .45 + (p.n % 5) * .16) go = 0;
        }
      }
      if (p.s > r[0] - 1.5 && p.s < r[1] + 1.5 && (p.ready === r || held)) crossing = true;
      if (p.ready === r && p.v > .5) go = max(go, 1.35);
    }
    // A kerb at the very start of a path can leave a late pause running
    // past its edge. That timer never belongs to the next crossing.
    if (!held) p.hold = 0;
    // The road can start at the first point of the next path. Pick that
    // path once, while we can still stop (3 m/s², plus one frame).
    const end = p.dir > 0 ? L - p.s : p.s, brake = p.v * p.v / 6 + p.v * dt;
    const back = (p.dir > 0 ? w.endRoad : w.startRoad) || 0;
    const look = max(1.3, brake + .3);
    let clear = null, stop = false;
    if (end - back < look && !p.onward?.[0].ok) p.onward = this.next(p);
    if (end - back < look && p.onward) {
      const [way, dir] = p.onward, road = dir > 0 ? way.roads[0] : way.roads.at(-1);
      if (road) {
        const edge = dir > 0 ? road[0] : road[1], d = way.kind === 1 ? end - back : end + (dir > 0 ? edge : way.line.L - edge);
        if (d < look) {
          // Choosing the route is final. Permission to enter it can change until the last step.
          way.line.at(edge, 0, Q);
          if (!p.halt && this.may(way, Q.x, Q.y)) clear = road;
          else {
            held = true;
            if (d < max(.45 + (p.n % 5) * .16, brake + .2)) { go = 0; stop = true; }
          }
          crossing = true;
        }
      }
    }
    if (crossing) this.crossing.push({ x: p.x, y: p.y, vx: cos(p.a) * p.v, vy: sin(p.a) * p.v, r: .35 });
    // others and lamp posts in the way: pass on the right, or slow down behind somebody
    if (p.sway !== undefined) { p.want = p.sway; p.drag = 9; }        // in an encounter: life/meetings.js, loaded later
    else if ((p.d < (this.geese?.list.length ? 110 : 60) || p.blocked > this.time) && (p.n + this.frame) % 4 === 0 && !this.around?.look(p, me)) {      // round geese, and past whoever is slower: life/around.js, loaded later
      p.quick = SIDESTEP;
      const c = cos(p.a), s = sin(p.a); let push = 0; const round = (x, y, r) => { const dx = x - p.x - p.ox, dy = y - p.y - p.oy, f = dx * c + dy * s, e = dx * s - dy * c, w = r + .5 - abs(e); if (f > -.3 && f < 3 && w > -.3) push = p.off - sign(e || 1) * max(0, w); }; p.drag = 9;
      for (const q of this.list) {
        if (q === p || q.with === p || abs(p.z - q.z) > 1) continue;
        const dx = q.x + q.ox - p.x - p.ox, dy = q.y + q.oy - p.y - p.oy;
        const f = dx * c + dy * s, e = dx * s - dy * c;
        if (f < -.45 || f > 8 || abs(e) > 2) continue;
        const facing = cos(q.a - p.a), closing = p.v - q.v * facing;
        if (q.still) { if (f < 3 && abs(e) < .75) push = e > 0 ? -.8 : .8; }
        else if (facing < -.3) {
          if (f < 1 + closing * 1.9 && abs(e) < 1.5) push = .42 - p.lat;
        } else if (closing > .1 && f < 1 + closing * 2 && abs(e) < .8) {
          push = e > 0 ? -.65 : .65;
          if (f < 1.4) p.drag = max(.35, q.v * .95);
        }
      }
      if (!me.ghost && abs(me.v) < .9 && abs(me.z - p.z) < 2) round(me.x, me.y, .45);
      const I = floor(p.x / 6), J = floor(p.y / 6); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const b of this.things.get(`${I + i},${J + j}`) || []) round(b.x, b.y, b.r);
      p.want = push; if (push && !this.free(p.x + c * .6 + s * push * .7, p.y + s * .6 - c * push * .7, p.z, .3)) p.want = -push;
    }
    const quick = p.quick || .9; p.off += clamp((p.want || 0) - p.off, -dt * quick, dt * quick); go = p.halt ? 0 : min(go, p.drag ?? 9) * (p.hurry || 1) * (p.slow ?? 1); let push = 2.2; if (p.flee > 0) { p.flee -= dt; if (!held && !p.halt) { go = min(p.rush, p.drag ?? 9); push = 5; } } if (p.freeze > 0) { p.freeze -= dt; go = 0; push = 6; }      // away from a goose, or not one step more: life/geese.js
    const mate = this.companions.get(p);
    if (mate) {
      // Leave the companion their walking pace to catch up after a delay.
      const gap = hypot(p.x - mate.x, p.y - mate.y);
      mate.behind = gap > 1.5 && (p.x - mate.x) * cos(p.a) + (p.y - mate.y) * sin(p.a) > 0;
      if (mate.behind) go = min(go, max(0, p.pace - (gap - 1.5) * 2));
    }
    go = min(go, p.ease ?? 9); p.v += clamp(go - p.v, -dt * max(3, push), dt * push);
    if (stop && p.v * dt > end) p.v = end / dt;
    p.wait = held && p.v < .1 ? p.wait + dt : 0;
    p.s += p.dir * p.v * dt;
    if (p.s < 0 || p.s > L) {
      const over = p.s < 0 ? -p.s : p.s - L, n = p.onward || this.next(p);
      p.onward = null; p.ready = clear;
      if (n) { p.w = n[0]; p.dir = n[1]; p.s = p.dir > 0 ? min(over, p.w.line.L) : max(0, p.w.line.L - over); }
      else {
        // A dead end can be the far kerb. Stop to turn before crossing back.
        p.dir *= -1; p.s = clamp(p.s, 0, L); p.v = 0;
      }
    }
    this.steer(p, dt, (p.lat + p.off), s0); if (p.tuck) this.around.keep(p, dt);
  }
  follow(p, dt) {
    const o = p.with; p.w = o.w; p.s = o.s; p.dir = o.dir;
    const pace = p.behind && !o.halt && !(o.wait > 0 || o.hold > 0) ? max(o.v, p.pace) : o.v;
    p.v += clamp(min(pace, p.ease ?? 9) - p.v, -dt * 4, dt * (p.flee > 0 ? 5 : 2.4));
    if (p.flee > 0) p.flee -= dt;
    // Where it gets narrow, one behind the other until both are past the goose.
    const yet = p.tucked && this.geese?.list.some((g) => Math.hypot(g.x - p.x, g.y - p.y) < 1.7) ? 1 : 0, t = p.tucked = clamp((p.tucked || 0) + clamp(Math.max(o.tuck || 0, yet) - (p.tucked || 0), -dt * .6, dt * 1.4), 0, 1);
    if (t) p.s = clamp(o.s - o.dir * .95 * t, 0, o.w.line.L);
    if (yet && Math.hypot(o.x - p.x, o.y - p.y) > 2) o.v = min(o.v, .3);
    this.steer(p, dt, o.lat + o.off + p.beside * (1 - t)); if (t) this.around.keep(p, dt);
  }
  // walks towards a point a little further along, so that corners become curves
  steer(p, dt, side) {
    const { line } = p.w, gap = min(1.5, .5 + p.v * .7), s = clamp(p.s + p.dir * gap, 0, line.L), more = gap - abs(s - p.s); line.at(s, this.within(p.w, s, side * p.dir), Q); const h = Q.a + (p.dir < 0 ? PI : 0), tx = Q.x + cos(h) * more, ty = Q.y + sin(h) * more, d = hypot(tx - p.x, ty - p.y); if (p.v > .05) p.a = wrap(p.a + clamp(wrap(Math.atan2(ty - p.y, tx - p.x) - p.a), -dt * 3.4, dt * 3.4));
    // Shorten the step while turning back. Catch up along the heading at walking speed.
    const c = cos(p.a), u = sin(p.a), ahead = ((tx - p.x) * c + (ty - p.y) * u) / (d || 1);
    const v = p.v * clamp(d / gap, .4, 1.5) * clamp(ahead, .2, 1);
    p.x += c * v * dt; p.y += u * v * dt;
    // Turning back on the spot needs a planted step. The walk follows
    // forward distance, so it can freeze just before the foot comes down.
    this.tread(p, dt, this.height(p.w, p.s)); this.clipTo(p, ahead > 0 && p.v > .12 && !p.queued ? this.moving(p) : p.does || this.standing(p));
  }
  // Up and down with the ground, by the clock and not by the picture, so that nobody hangs above a curb on a slow device either. They look a moment
  // ahead, as feet do. line: how high their way runs here; where the ground has a hole in it, that counts, if there is ground at that height beside it.
  tread(p, dt, line) {
    p.foot = undefined; p.felt = (p.felt || 0) + dt; if (p.zTo === undefined || p.felt > (p.d < 45 ? .05 : .25)) { p.felt = 0; const go = p.v * .07; let z = this.terrain.surface(p.x + p.ox + cos(p.a) * go, p.y + p.oy + sin(p.a) * go, p.z + .7); if (abs(z - p.z) > .9 && abs(line - p.z) < abs(z - p.z) && this.firm(p.x + p.ox, p.y + p.oy, line)) z = line; p.zTo = z; }
    const gap = p.zTo - p.z, most = max(1.6, p.v * 1.2, abs(gap) * 12) * dt; p.z += clamp(gap, -most, most);
  }
  firm(x, y, z) { let n = 0; for (let k = 0; k < 8; k++) if (abs(this.terrain.surface(x + cos(k * PI / 4) * 2, y + sin(k * PI / 4) * 2, z + .5) - z) < .6) n++; return n > 2; }
  rest(p, dt) { p.v = 0; p.foot ??= this.terrain.surface(p.x, p.y, p.z + .7); if (p.face !== undefined) p.a = wrap(p.a + clamp(wrap(p.face - p.a), -dt * 2, dt * 2)); }

  notice(p, me) { const t = wrap(Math.atan2(me.y - p.y, me.x - p.x) - p.a); p.lookTo = p.notice && p.d < 4 && abs(t) < 1.5 ? clamp(t, -.9, .9) : 0; }
  // --- what the body does
  // From about 7 km/h on, people run, whatever the reason, and they only drop back to a walk well below that. A walk played faster is no hurry.
  runs(p) { const v = p.v / Math.sqrt(p.height || 1); return p.role !== 'jog' && !p.elder && p.role !== 'dog' && v > (/^jog/.test(p.clip) ? 1.72 : 2.02); }
  moving(p) { if (p.cart) return 'slowPush'; if (this.runs(p)) return p.holds === 'umbrella' ? 'jogUmbrella' : 'jog'; if (p.role === 'jog') return p.pace < 2.95 ? 'trot' : 'jog'; if (p.elder) return p.holds === 'umbrella' ? 'slowUmbrella' : 'slow'; if (p.role === 'dog') return 'walkLead'; return { umbrella: 'walkUmbrella', phone: 'walkPhone', cup: 'walkCup', pockets: p.n % 2 ? 'walkPockets' : 'easyPockets' }[p.holds] || (p.wear & WEAR.tote ? 'walkCarry' : p.pace > 1.42 ? 'brisk' : p.build === 'heavy' ? 'broad' : ['walk', 'easy', 'neat'][p.n % 3]); }      // everybody has a walk of their own
  standing(p) { return p.cart ? 'standPush' : { umbrella: 'standUmbrella', phone: 'standPhone', cup: 'standCup', pockets: 'standPockets' }[p.holds] || (p.role === 'dog' ? 'standLead' : 'stand'); }
  clipTo(p, clip, now) { if (p.clip === clip) return; p.once = false; p.was = p.clip || clip; p.old = p.phase; p.clip = clip; if (CLIPS[clip].secs && !CLIPS[p.was].secs) p.phase = (p.n * .37) % 1; p.blend = now || p.was === clip ? 0 : 1; }
  pose(p, dt) {
    if (!p.clip) this.clipTo(p, this.standing(p), true); const c = CLIPS[p.clip], [at_, move, , , , look] = p.draw; p.phase += p.once ? min(dt / c.secs, .999 - p.phase) : c.secs ? dt / c.secs * (p.stay ? 1 : .8 + (p.n % 5) * .1) : this.made(p, dt) / (c.far * p.height * (p.stride || 1)); if (p.phase > 1) p.phase -= floor(p.phase); p.blend = max(0, p.blend - dt * 3.2);
    at_[0] = p.x + p.ox; at_[1] = p.z; at_[2] = -(p.y + p.oy); at_[3] = p.a; move[0] = Figures.row(p.clip, p.phase); move[1] = p.blend ? Figures.row(p.was, p.old) : 0; move[2] = p.blend * p.blend * (3 - 2 * p.blend); move[3] = p.grow; look[0] = p.look; if (p.veer) { at_[3] += p.veer; look[0] -= p.veer; } p.px = at_[0]; p.py = -at_[2];
  }
  // metres forward since the last picture, so that the legs go as fast as the body
  made(p, dt) { const x = p.x + p.ox - (p.px ?? p.x), y = p.y + p.oy - (p.py ?? p.y), a = p.a + (p.veer || 0), d = x * cos(a) + y * sin(a); return p.px === undefined || hypot(x, y) > 2 ? p.v * dt : max(0, d); }
  // barks at whoever called out: stands, turns there, and its front feet leave the ground a little
  bark(d, dt, me) { d.heed -= dt; d.v = 0; d.a = wrap(d.a + clamp(wrap(Math.atan2(me.y - d.y, me.x - d.x) - d.a), -dt * 6, dt * 6)); d.tilt = d.heed > 0 ? .2 * max(0, sin(this.time * 15)) : 0; }
  trot(d, dt, me) { if (d.heed > 0) return this.bark(d, dt, me); const p = d.with, c = cos(p.a), s = sin(p.a), out = .75 + .25 * sin(this.time * .31 + p.n), [tx, ty] = d.goal || [p.x + p.ox + c * out - s * .55, p.y + p.oy + s * out + c * .55], dx = tx - d.x, dy = ty - d.y, l = hypot(dx, dy); d.v += (min(3.2, l * 2.2) * (l > .12 ? 1 : 0) - d.v) * min(1, dt * 6); if (l > .12) d.a = wrap(d.a + clamp(wrap(Math.atan2(dy, dx) - d.a), -dt * 5, dt * 5)); else if (d.goal) d.a = wrap(d.a + clamp(wrap(d.goal[2] - d.a), -dt * 4, dt * 4)); if (l > 6) { d.x = tx; d.y = ty; } d.x += dx / (l || 1) * d.v * dt; d.y += dy / (l || 1) * d.v * dt; const X = d.x - me.x, Y = d.y - me.y, D = hypot(X, Y) || .01; if (D < .8 && !me.ghost) { d.x += X / D * (.8 - D); d.y += Y / D * (.8 - D); } d.z += (this.terrain.surface(d.x, d.y, d.z + .7) - d.z) * min(1, dt * 8); d.phase += d.v * dt / (.62 * d.size + .2); }
}
