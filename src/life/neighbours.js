// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The people who spend their day on a street where belongings lie along the walls (world/left.js): they sit beside their things, alone or
// two together, stand and talk in twos to fours, sort a bag, look after a dog, and one goes along with a cart. They are neighbours like
// everybody else: they talk, laugh and wave. No begging pose, no sad one, no drugs, no injuries, no crime. Nobody makes a joke or a remark
// about them, they are never bumped (`spared`), and whoever sits stays there, you go round. At least 1.8 m of sidewalk stays free.
// Only on streets that people.json calls `quiet`. Loaded when the first such belongings are near.
import { WEAR } from '../world/figures.js';
import { LEFT } from '../world/left.js';

const { cos, sin, hypot, atan2, floor, min, max, abs, PI } = Math, clamp = (v, a, b) => min(b, max(a, v));
const START = 105, END = 130, AWAY = 34;                  // m from you: where they begin and end, and how near nobody appears any more once you are there
const SHARE = .22, MOST = .45, IN = .10, FREE = 1.8;                 // groups for each thing that lies there, how many of all the people may be neighbours at most; m: how far whoever sits is nearer to the wall than the middle of the free place, and what stays free on the sidewalk
const SEATED = [['chat', .42], ['two', .32], ['alone', .26]], STANDING = [['stand', .7], ['sort', .3]];
const TOPS = [0x2c3138, 0x4a4438, 0x39414f, 0x5a3b36, 0x3f4a3d, 0x6b6459, 0x24262b, 0x55606b];
const DOGS = [[.05, .036, .026, 1], [.36, .22, .10, 1], [.60, .50, .36, 1], [.16, .085, .040, 1], [.12, .12, .125, 1]];
export const people = (kind, r) => ({ chat: 2 + floor(r * 2.4), stand: 2 + floor(r * r * 3), two: 2, alone: 1, sort: 1 })[kind];

export class Neighbours {
  constructor(people) { this.people = people; this.walls = new Map(); this.known = new Set(); this.groups = []; this.things = []; this.sides = []; this.size = 0; this.cart = null; this.wait = 0; this.pause = 0; }
  get count() { return this.groups.reduce((n, g) => n + g.cast.length, 0); }
  get extra() { return Math.round(this.count * .5); }      // half of them come on top of those who walk by
  clear() { this.walls.clear(); this.known.clear(); this.groups.length = this.things.length = 0; this.cart = null; this.wait = this.pause = 0; }
  step(dt, me, now) {
    if (me.ghost) return; this.pause -= dt; if ((this.wait -= dt) < 0) { this.wait = .6; this.look(me, now); } for (const g of this.groups) this.live(g, dt, me);
    if (this.cart) { if (this.cart.with.gone) { this.cart = null; this.pause = 90; } else this.roll(this.cart); } this.things = this.groups.flatMap((g) => g.things); if (this.cart) this.things.push(this.cart);
  }
  // which walls are near, and who is there
  look(me, now) {
    if (!this.people.near?.some((w) => w.ok) || this.people.todo.length) return;
    if (LEFT.size !== this.size) { this.size = LEFT.size; this.sides = [...LEFT].flatMap(([key, all]) => [...new Set(all.map((o) => o.a.toFixed(1)))].map((a) => [`${key} ${a}`, all.filter((o) => o.a.toFixed(1) === a)])); }      // a corner building has two sidewalks
    for (const [key, list] of this.sides) {
      const d = min(...list.map((o) => hypot(o.x - me.x, o.y - me.y)));
      if (!this.walls.get(key) && d < START) { const way = this.way(list[list.length >> 1]); this.walls.set(key, way); if (way) { this.fill(key, list, way, me, now, !this.known.has(key)); this.known.add(key); } }
      else if (d > END && this.walls.delete(key)) this.groups = this.groups.filter((g) => { if (g.key === key) for (const p of g.cast) p.gone = true; return g.key !== key; });
    }
    if (!this.cart && this.pause < 0 && this.groups.length) this.push(me);
  }
  // the sidewalk in front of a wall, if it is in a neighbourhood where the city keeps quiet
  way({ x, y }) {
    const Q = {}; let best = null, least = 12; for (const w of this.people.near) { if (!w.ok || w.kind === 1 || !w.area.quiet) continue; for (let s = 0; s <= w.line.L; s += 3) { w.line.at(s, 0, Q); const d = hypot(Q.x - x, Q.y - y); if (d < least) { least = d; best = { w, s }; } } } return best;
  }
  fill(key, list, way, me, { hour, rain }, first) {
    const P = this.people, r = P.rnd, few = (hour < 7 || hour >= 22 ? .45 : 1) * (1 - .45 * rain) * (P.level === 'light' ? .55 : 1) , n = list.filter((o) => o.what !== 'seat').length * SHARE * few, wait = list.map((o, i) => [r() - (o.what === 'seat' ? .8 : 0), o]).sort((a, b) => a[0] - b[0]).map((e) => e[1]); let left = floor(n) + (r() < n % 1 ? 1 : 0);      // free places first
    while (left > 0 && wait.length && this.count < P.max * MOST) {
      const o = wait.shift(), d = hypot(o.x - me.x, o.y - me.y); if (d < (first ? 4 : AWAY) || this.groups.some((g) => hypot(g.x - o.x, g.y - o.y) < 5.5)) continue; const g = this.gather(o, list, way); if (g) { g.key = key; this.groups.push(g); left--; }
    }
  }
  // Things on the next frontage can reach across the end of this one.
  // Check their width along their own wall, including at a corner.
  occupied(x, y, standing = false) {
    for (const list of LEFT.values()) for (const q of list) {
      const dx = x - q.x, dy = y - q.y;
      if (q.what === 'seat' || abs(dx) > q.half + .45 || abs(dy) > q.half + .45) continue;
      if (standing && hypot(dx, dy) < .72) return true;
      const c = cos(q.a), s = sin(q.a);
      if (abs(dy * c - dx * s) < q.half && abs(dx * c + dy * s) < .45) return true;
    }
    return false;
  }
  // One group: at a free place somebody sits by the wall, anywhere else they stand in front of the things that lie there.
  // u runs along the wall from the middle of the place, d away from it
  gather(o, list, way) {
    const P = this.people, all = P.scenes, r = P.rnd, c = cos(o.a), s = sin(o.a), at = (u, d) => [o.x - s * u + c * d, o.y + c * u + s * d], seat = o.what === 'seat', [lo, hi] = this.gap(o, list), mid = (lo + hi) / 2, room = (o.walk || 4.2) - o.d - FREE - .25; let k = r(); const kinds = seat ? SEATED : STANDING; let kind = kinds.find(([, share]) => (k -= share) < 0)?.[0] || kinds[0][0]; if (seat && hi - lo < .7) return null; if (kind === 'chat' && room < 1) kind = 'two'; if (kind === 'two' && hi - lo < 1.3) kind = 'alone'; if (kind === 'stand' && room < 1.3) kind = 'sort';
    const g = { kind, x: o.x, y: o.y, cast: [], things: [], turn: 1 + r() * 3, who: 0, waved: r() < .6 }, n = people(kind, r()), side = r() < .5 ? 1 : -1;
    const sit = (u) => { const [X, Y] = at(u, -IN); if (this.occupied(X, Y) || !P.free(X, Y, this.ground(X, Y), .2)) return; const p = all.put('rest', X, Y, at(u, 3), r() < .62 ? 'floor' : 'picnic'); this.dress(p, way, true); p.a += (r() - .5) * .3; p.face = p.a; p.sits = p.still; p.phase = r(); g.cast.push(p); g.things.push({ kind: 'under', x: X + c * .12, y: Y + s * .12, z: this.ground(X, Y) + .03, a: o.a, long: .56, wide: .42, tilt: 0 }); };
    const stand = (u, d, look, clip) => {
      const [X, Y] = at(u, d);
      if (d > room || this.occupied(X, Y, true) || !P.free(X, Y, this.ground(X, Y), .3) || P.list.some((q) => q.still && hypot(q.x - X, q.y - Y) < .5)) return;
      const p = all.put(r() < .22 ? 'elder' : 'gather', X, Y, look, clip); this.dress(p, way, false); p.sits = null; p.phase = r(); g.cast.push(p);
    };
    const own = clamp(-.2 * side, lo + .35, hi - .35); if (kind === 'alone') sit(mid); else if (kind === 'two') { sit(mid - .38); sit(mid + .38); }
    else if (kind === 'chat') { sit(own); const f = at(own, .2); for (let i = 1; i < n; i++) stand(own + (i === 1 ? -.42 : i === 2 ? .50 : 1.2) * side, i === 3 ? .62 : .95 + r() * .15, f, 'listen'); }
    else if (kind === 'stand') { const turn = r() * 6.3, R = .36 + n * .07, m = [(r() - .5) * .6, min(1.25, room - R)]; for (let i = 0; i < n; i++) { const t = turn + i / n * 2 * PI; stand(m[0] + cos(t) * R, m[1] + sin(t) * R, at(...m), 'listen'); } }
    else stand(0, .74, [o.x, o.y], 'stand');
    if (!g.cast.length) return null; for (const p of g.cast) p.chat = g.cast.length > 1;
    // one dog in sight is enough. It lies in front of whoever it belongs to
    if (g.cast[0].sits && kind !== 'chat' && !this.groups.some((q) => q.dog)) { const [X, Y] = at(mid + .1, .85); g.dog = { kind: 'dozer', x: X, y: Y, z: this.ground(X, Y), a: o.a + side * (1.2 + r() * .5), size: .62 + r() * .22, tone: DOGS[floor(r() * DOGS.length)], breath: r() * 6 }; g.things.push(g.dog); }
    return g;
  }
  // how much of a free place is really free, along the wall from its middle to both sides
  gap(o, list) { let lo = -.75, hi = .75; for (const q of list) { if (q === o || q.what === 'seat') continue; const x = q.x - o.x, y = q.y - o.y, u = y * cos(o.a) - x * sin(o.a), d = x * cos(o.a) + y * sin(o.a); if (d > .6) continue; if (u < 0) lo = max(lo, u + q.half + .06); else hi = min(hi, u - q.half - .06); } return [lo, hi]; }
  ground(x, y) { const T = this.people.terrain; return T.surface(x, y, T.ground(x, y) + 1); }
  // clothes that have been worn for a while, warm ones even on a mild day. They count as people of this street, wherever the next path runs
  dress(p, way, low) {
    const P = this.people, r = P.rnd; P.bare(p, ['umbrella', 'phone', 'cup', 'skirt', 'tote', ...low ? ['coat', 'pack'] : []]); p.holds = ''; p.w = way.w; p.s = way.s; p.spared = true; p.notice = r() < .5; if (P.temp < 24) { p.tone[2] = TOPS[floor(r() * TOPS.length)]; p.draw[3][2] = p.tone[2]; }
    if (P.temp < 24 && (low || r() < .8)) { p.cut[0] = 0; if (r() < .85) { p.cut[1] = 0; p.cut[2] = [0, 4, 4, 1][floor(r() * 4)]; } p.draw[5].splice(1, 3, ...p.cut); }      // long trousers and long sleeves
    if (P.temp < 17 && !(p.wear & (WEAR.cap | WEAR.beanie | WEAR.turban | WEAR.scarfHead | WEAR.hood))) { const k = r(); if (k < .30) { if (p.wear & WEAR.curly) { P.bare(p, ['curly']); p.wear |= WEAR.short; } p.wear |= WEAR.beanie; } else if (k < .45) { P.bare(p, ['bun', 'curly', 'long']); p.wear |= WEAR.short | WEAR.hood; } p.tone2[2] = p.wear; }
  }
  // they take turns: one talks, the others listen, and now and then somebody laughs. Who is alone looks at the street, sorts a bag, or waves
  live(g, dt, me) {
    const all = this.people.scenes, n = g.cast.length; if (g.dog) { g.dog.breath += dt; g.dog.puff = 1 + .018 * sin(g.dog.breath * 1.9); } if ((g.turn -= dt) > 0) return; const r = this.people.rnd; g.turn = 3 + r() * 5;
    const near = g.cast.find((p) => p.d < 7 && !p.sits); if (near && !g.waved && abs(me.v) < 3 && !me.loud) { g.waved = true; g.turn = 1.9; near.heed = 3; all.idle(near, 'wave'); return; }
    if (g.kind === 'sort') { const p = g.cast[0], down = p.clip !== 'take' && r() < .6; if (down) { all.act(p, 'take'); g.turn = 1.6; } else all.idle(p, 'stand'); return; }
    if (n < 2) { const p = g.cast[0]; if (!p.sits) all.idle(p, 'standPockets'); if (p.d < 6 && r() < .5) p.heed = 2 + r() * 2; return; }
    g.who = (g.who + 1 + floor(r() * (n - 1))) % n; const fun = r() < .22; g.cast.forEach((p, i) => { const on = i === g.who; all.idle(p, p.sits ? on ? p.sits === 'floor' ? 'floorTalk' : 'picnicTalk' : fun && p.sits === 'picnic' ? 'picnicLaugh' : p.sits : on ? i % 2 ? 'talkMore' : 'talk' : i % 3 === 2 ? 'standPockets' : 'listen'); }); if (fun) g.turn = min(g.turn, 3.8);
  }
  // somebody goes along with a cart, slowly, out of sight of you at first
  push(me) {
    const P = this.people, ways = P.near.filter((w) => w.ok && w.kind !== 1 && w.area.quiet && w.line.L > 20), Q = {}; this.pause = 4; if (!ways.length) return; const w = ways[floor(P.rnd() * ways.length)], s = w.line.L * (.1 + .8 * P.rnd()); w.line.at(s, 0, Q); const d = hypot(Q.x - me.x, Q.y - me.y); if (d < 25 || d > 90) return;
    const p = P.add('walk', w, s, P.rnd() < .5 ? 1 : -1); this.dress(p, { w, s }, false); P.bare(p, ['pack']); p.cart = true; p.pace = .72; p.lat = 0; this.cart = { kind: 'cart', with: p, x: p.x, y: p.y, z: p.z, a: p.a, size: 1, tone: [.10, .11, .13, 1] };
  }
  // the cart is ahead of the hands, follows the ground, and turns a little later than who pushes it
  roll(c) { const p = c.with, a = p.a + (p.veer || 0), h = p.height, R = .43 * h + .50; c.x = p.x + p.ox + cos(a) * R; c.y = p.y + p.oy + sin(a) * R; c.a = a; const T = this.people.terrain, z = (d) => T.surface(c.x + cos(a) * d, c.y + sin(a) * d, p.z + .5), f = z(.38), b = z(-.38); c.z = (f + b) / 2; c.tilt = abs(f - b) < .3 ? atan2(f - b, .76) : 0; }
}
