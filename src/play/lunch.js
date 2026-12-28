// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a gull is after: who has something to eat, taking it, getting away with it and eating it in peace, and what everybody else
// thinks of that. A picnic (life/picnic.js) has its food on the blanket. Nobody is ever touched or hurt, all anyone loses is lunch. Children, old people, whoever is at work and everybody
// in a quiet area (people.json) are left alone. Nothing drawn here. Food, points and lines are in cities/<city>/gull.json.
import { PERCH } from '../life/gulls.js';
import { LOW } from './rider.js';

const { cos, sin, hypot, min, max, abs, PI } = Math, wrap = (a) => Math.atan2(sin(a), cos(a));
const SEE = 24, CONE = .95, REACH = .55, STRIKE = .85;     // m, how far a target is marked and how far to a side, in radians; m from the bill to the food: brushing past, and in a swoop at it
const EAT = 1.7, PEACE = 2.1, CHAIN = 45, MOST = 5;       // s to eat it, m without anybody near, s until the next one still counts double, and the highest that goes
const FORGET = .005, NOTE = .15;                          // how fast people calm down, each second, and how much each theft puts them on their guard
const LAMPS = new Set([8, 11, 22, 23]), ARM = [2.1, 8.63], MORE = { 4: .87, 7: .97, 34: .56, 35: .9 };  // object kinds that are lamps; m, how far out and how high the top of a street lamp is; m, bike racks, bollards and boulders, which only a tame gull sits on
export const LAMP_POST = { 8: .08, 11: .08 };              // object kind -> m, how thick the post of a street lamp is at eye height
const FREE = new Set(['walk', 'visit', 'gather', 'jog']);
export const HEAD = 1.74;                                 // m, the top of a head for somebody of height 1
const CROWN = .06;                                       // m, how far in front of the middle of the body that is: nobody holds their head straight above it
const SEATED = /^(sit|floor|sand|sun|book|chair)/;

export class Lunch {
  // people: life/people.js, or null while it is loading. flock: the other gulls. tell(what, ...): for the screen
  constructor({ place, rider, people, flock = () => null, pigeons = () => [], tell = () => {}, sound = () => {}, seed = 3 }) { Object.assign(this, { place, rider, people, flock, pigeons, tell, sound, seed }); this.on = false; this.said = []; this.crumbs = []; this.reset(); }
  reset() { this.score = 0; this.combo = 0; this.chain = 0; this.wary = 0; this.carry = null; this.eating = 0; this.target = null; this.rivals = []; this.fuss = []; this.bill = null; this.took = 0; }
  rnd = () => { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; };
  pick(l) { return l[Math.floor(this.rnd() * l.length)]; }
  // a line that fits and was not said lately
  line(list, { month, rain } = {}) { const l = (list || []).filter((q) => (!q.months || q.months.includes(month)) && (!q.sky || (q.sky === 'rain') === rain > .4)), fresh = l.filter((q) => !this.said.includes(q.say)); if (!l.length) return ''; const q = (fresh.find((q) => q.first) || this.pick(fresh.length ? fresh : l)).say; this.said.push(q); if (this.said.length > 12) this.said.shift(); return q; }

  start() { this.on = true; this.reset(); this.fresh = true; }
  stop() { this.on = false; if (this.people()) this.people().feast = 1; this.drop(); for (const e of this.rivals) this.calm(e); for (const q of this.fuss) this.settle(q); for (const p of this.people()?.list || []) this.empty(p); this.reset(); this.crumbs = []; }
  drop() { this.carry = null; this.eating = 0; }

  quiet(x, y) { this.calmly ??= Object.values(this.people()?.place.streets || {}).filter((s) => s.quiet && s.box).map((s) => s.box); return this.calmly.some((b) => x > b[0] && y > b[1] && x < b[2] && y < b[3]); }
  grown(p) { return FREE.has(p.role) && !p.child && !p.elder && !p.gone && !p.stay && !p.firm && !p.moves && p.spec === undefined && !p.w?.area?.quiet && !this.quiet(p.x, p.y); }
  spot(x, y) { return this.place.busy.find((b) => hypot(b.at[0] - x, b.at[1] - y) < b.reach); }

  // --- who has something to eat. It is decided out of sight, so that nothing appears in a hand
  serve(p) {
    p.meal = null; if (!this.grown(p) || p.holds === 'umbrella' || p.role === 'jog' || SEATED.test(p.still || '')) return; const b = this.spot(p.x, p.y); if (this.rnd() > (b?.share ?? this.place.share)) return; const kind = this.pick(b?.food || Object.keys(this.place.foods).filter((k) => k !== 'fry'));
    p.meal = { kind, p, points: this.place.foods[kind].points }; this.people().bare(p, ['cup', 'phone']); p.holds = 'cup'; if (p.still) p.still = 'standCup';      // the way a cup is held suits a lunch too
  }
  empty(p) { if (p.meal) { p.meal = null; if (p.holds === 'cup') p.holds = ''; if (p.still === 'standCup') p.still = 'stand'; } p.meal = undefined; }
  hand(p) { const [x, y, z] = this.people().scenes.hand(p, 'R'), c = cos(p.a), s = sin(p.a); return { x: x + c * .05, y: y + s * .05, z: z + .05, a: p.a }; }
  where(m) { return m.p ? { ...this.hand(m.p), body: { x: m.p.x + m.p.ox, y: m.p.y + m.p.oy } } : m; }
  scraps(dt, P, r) {      // fries on the ground where people eat, dropped by somebody a little way off
    this.crumbs = this.crumbs.filter((c) => hypot(c.x - r.x, c.y - r.y) < 80); if (this.crumbs.length > 5 || !this.spot(r.x, r.y) || (this.next = (this.next ?? 0) - dt) > 0) return; this.next = 3; const near = P.list.filter((p) => p.d < 45 && p.d > (this.fresh ? 4 : 14) && this.grown(p) && p.ready === undefined), p = near.length && this.pick(near); if (!p) return;
    const a = this.rnd() * 6.3, x = p.x + cos(a) * .7, y = p.y + sin(a) * .7; if (!P.free(x, y, p.z, .2)) return; this.crumbs.push({ kind: 'fry', points: this.place.foods.fry.points, x, y, z: P.terrain.surface(x, y, p.z + .5) + .012, a });
  }

  update(dt, now = {}) {
    const P = this.people(), r = this.rider, f = r.fl; if (!this.on || !P || !f?.bird) return; this.now = now; const { list } = P, busy = this.spot(r.x, r.y); P.feast = busy ? 1.8 : 1; f.bodies = list.filter((p) => p.d < 5 && !p.gone);
    for (const p of list) if (p.meal === undefined && (this.fresh || p.d > 26 || p.grow < .3)) this.serve(p); this.scraps(dt, P, r); if (list.length) this.fresh = false;
    this.wary = max(0, this.wary - FORGET * dt); if (this.combo && (this.chain -= dt) < 0) { this.combo = 0; this.tell('chain'); } this.took += dt;
    const c = cos(r.a), s = sin(r.a), ahead = f.up ? .36 : .3, bill = [r.x + c * ahead, r.y + s * ahead, r.z + (f.up ? .2 : f.pecks > 0 ? .06 : .3)], was = this.bill && hypot(bill[0] - this.bill[0], bill[1] - this.bill[1]) < 3 ? this.bill : bill; this.bill = bill;
    for (const p of list) this.mind(p, dt, r, f); this.calmed(dt);
    // what lies ahead: the best of it is marked, and a swoop goes for it
    let best = null, most = -1e9; if (!this.carry) for (const m of this.meals(list)) {
      const at = this.where(m), x = at.x - r.x, y = at.y - r.y, d = hypot(x, y); if (d > SEE + (m === this.target ? 3 : 0)) continue; const off = abs(wrap(Math.atan2(y, x) - r.a)), near = this.gap(was, bill, at);
      if (near < (f.dive?.ref === m ? STRIKE : REACH) && (f.up ? r.v > 2 || f.dive : !m.p)) { if ((m.p || m.party)?.guard > 0 && !(m.party && f.dive)) this.shooed(m.p || m.party); else if (f.up || (f.pecks = (f.pecks || 0) + dt) > .3) { this.take(m); break; } continue; }
      if (off > CONE + (m === this.target ? .3 : 0) || d < 1.2 || !f.up) continue; const k = m.points * .25 - d * .16 - off * 5 + (m === this.target ? 2 : 0) - ((m.p || m.party)?.guard > 0 ? 6 : 0); if (k > most) { most = k; best = m; }
    }
    if (f.pecks && ![...this.meals([])].some((q) => hypot(q.x - bill[0], q.y - bill[1]) < REACH)) f.pecks = 0;
    if (f.dive?.ref && f.dive.ref !== best && !this.carry && this.alive(f.dive.ref)) best = f.dive.ref; this.target = best; f.prey = best && { ref: best, at: () => this.alive(best) ? this.where(best) : null, missed: () => this.tell('missed') };
    this.meal(dt, r, f, list); this.chase(dt, r, f); this.pests(dt, r); this.hat(dt, r, f);
  }
  *meals(list) { for (const p of list) { if (p.d > SEE + 4) break; if (p.meal) yield p.meal; } yield* this.crumbs; for (const s of this.people().scenes?.on || []) if (s.meals && hypot(s.site.at[0] - this.rider.x, s.site.at[1] - this.rider.y) < 90) for (const m of s.meals) { m.points ??= this.place.foods[m.kind]?.points || 1; yield m; } }
  alive(m) { return m.party ? m.party.meals.includes(m) : m.p ? m.p.meal === m && !m.p.gone : this.crumbs.includes(m); }
  gap(a, b, at) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = x * x + y * y + z * z, t = l ? min(1, max(0, ((at.x - a[0]) * x + (at.y - a[1]) * y + (at.z - a[2]) * z) / l)) : 0; return hypot(a[0] + x * t - at.x, a[1] + y * t - at.y, a[2] + z * t - at.z); }

  take(m) {
    const f = this.rider.fl, food = this.place.foods[m.kind]; if (f.dive) f.dive = null; f.pecks = 0; if (m.p || m.party) f.flee = 1.1; else if (f.up) f.flee = .5;
    if (m.kind === 'fry') { this.crumbs = this.crumbs.filter((c) => c !== m); this.sound('gull-gulp'); this.gain(food.points, food.name, false); return; }
    const p = m.p; this.carry = { kind: m.kind, points: m.points, t: 0, from: p }; this.eating = 0; this.took = 0; this.sound('gull-snatch'); this.wary = min(1, this.wary + NOTE);
    const own = (this.rnd() < .7 || food.lines?.some((q) => q.first && !this.said.includes(q.say))) && this.line(food.lines, this.now), say = own || this.line(this.place.lines, this.now); if (m.party) m.party.taken(m, this.rider); else { p.meal = null; p.holds = ''; this.react(p, 'shoo', 2.4); } this.tell('took', food, say); this.rival = 2.2 + this.rnd() * 2;
  }
  // somebody turns to the gull and waves both arms, and a moment later goes on with the day
  react(p, clip, t) { if (SEATED.test(p.still || '')) return; let q = this.fuss.find((e) => e.p === p); if (!q) this.fuss.push(q = { p, still: p.still, face: p.face }); q.t = t; q.clip = p.still = clip; p.face = Math.atan2(this.rider.y - p.y, this.rider.x - p.x); this.people().clipTo(p, clip); }
  calmed(dt) { for (const q of this.fuss) { q.t -= dt; if (q.clip === 'shoo' && hypot(this.rider.x - q.p.x, this.rider.y - q.p.y) > 1.2) q.p.face = Math.atan2(this.rider.y - q.p.y, this.rider.x - q.p.x); if (q.t <= 0) this.settle(q); } this.fuss = this.fuss.filter((q) => q.t > 0); }
  settle({ p, still, face }) { p.still = still === 'standCup' && !p.meal ? 'stand' : still; p.face = face; if (p.still) this.people().clipTo(p, p.still); }

  // --- whoever has heard about you: seen from the front, they hold on to it. From behind nobody notices
  mind(p, dt, r, f) {
    if (p.guard > 0) { p.guard -= dt; if (!p.meal) p.guard = 0; } if (!p.meal) return; const d = hypot(p.x - r.x, p.y - r.y); if (d > 16) { p.alert = undefined; return; } if (d > 9 || !f.up || p.guard > 0) return;
    if (p.alert === undefined) p.alert = this.rnd() < this.wary * .95; if (p.alert && abs(wrap(Math.atan2(r.y - p.y, r.x - p.x) - p.a)) < 1.25) { p.guard = 2.6; this.react(p, 'guard', 2.6); }
  }
  shooed(p) { const f = this.rider.fl; if (this.off > this.took - 1.5 && this.off <= this.took) return; this.off = this.took; f.dive = null; f.flee = .8; this.sound('gull-shoo'); this.tell('shooed', this.line(this.place.guard, this.now)); p.guard = max(p.guard, 1.5); }

  // --- eating: standing still, with nobody close. High up on a lamp it counts twice
  meal(dt, r, f, list) {
    if (!this.carry) { this.eating = 0; return; } const p = f.perch, wait = f.up ? 'land' : p?.p ? 'head' : f.still < .15 ? 'still' : list.some((q) => { return q.d < 6 && hypot(q.x + q.ox - r.x, q.y + q.oy - r.y) < PEACE && abs(q.z - r.z) < 2; }) ? 'people' : null; this.wait = wait;
    if (wait) { this.eating = max(0, this.eating - dt * .5); return; } this.eating += dt / EAT; if (this.eating < 1) return;
    const { points, kind } = this.carry, high = p && p.lamp; this.drop(); if (!this.alone) this.combo = min(MOST, this.combo + 1); this.chain = CHAIN; this.sound('gull-gulp'); this.gain(points * this.combo * (high ? 2 : 1), this.place.foods[kind].name, true, high); for (const e of this.rivals) this.calm(e); this.rivals = [];
  }
  gain(n, name, meal, high) { if (this.alone) return; this.score += n; this.tell('points', n, name, meal && this.combo, high); }

  // --- other gulls want it as well. They are a little slower than you, and give up after a while
  chase(dt, r, f) {
    if (this.carry && this.rival !== null && (this.rival -= dt) < 0) { this.rival = null; const F = this.flock(); const near = (F?.list || []).filter((g) => !g.act && g.state === 'glide' && !g.spot && hypot(g.x - r.x, g.y - r.y) < 100).sort((a, b) => hypot(a.x - r.x, a.y - r.y) - hypot(b.x - r.x, b.y - r.y)).slice(0, this.carry.points > 8 ? 2 : 1); for (const [i, g] of near.entries()) { const e = { g, F, t: 15, i, food: null }; g.act = (q, t) => this.hunt(e, t); this.rivals.push(e); } if (near.length) this.tell('rivals', near.length); }
    this.rivals = this.rivals.filter((e) => { if (e.t > 0 && (e.food || this.carry)) return true; this.calm(e); return false; });
  }
  hunt(e, dt) {
    const g = e.g, r = this.rider; e.t -= dt; const F = r.fl, a = e.i * 2.4 + e.t * 1.3, ring = !F?.up && !e.food ? max(0, 2.6 - (15 - e.t) * .12) : 0, tx = e.food ? g.x + cos(e.a) * 30 : r.x + cos(a) * ring, ty = e.food ? g.y + sin(e.a) * 30 : r.y + sin(a) * ring, tz = e.food ? g.z + 4 : r.z + .35 + ring * .5, x = tx - g.x, y = ty - g.y, d = hypot(x, y) || .01, off = wrap(Math.atan2(y, x) - g.a), turn = min(2.6, max(-2.6, off * 2.5));
    const top = this.life(g), want = e.food ? 10 : min(10.6, 5 + d * .8), vz = min(4, max(-4, (max(tz, top) - g.z) * 1.4)); g.a = wrap(g.a + turn * dt); g.v += min(4 * dt, max(-5 * dt, want - g.v)); g.x += cos(g.a) * g.v * dt; g.y += sin(g.a) * g.v * dt; g.vz += (vz - g.vz) * min(1, dt * 3); g.z += g.vz * dt; g.state = 'glide'; g.power += (1 - g.power) * min(1, dt * 3); g.beat += dt * 3.3; g.bank += (min(.7, max(-.7, -turn * .5)) - g.bank) * min(1, dt * 3); g.pitch += ((.1 + min(.3, max(-.3, g.vz * .05))) - g.pitch) * min(1, dt * 3); g.legs = 0; g.open = 1; g.neck = 0; g.head = 0;
    if (e.food || !this.carry || !this.on) return; e.near = hypot(r.x - g.x, r.y - g.y, r.z + .2 - g.z) < 1.1 ? (e.near || 0) + dt : 0; if (e.near > .35) { e.food = this.carry.kind; e.a = g.a; e.t = 5; const name = this.place.foods[e.food].name; this.drop(); this.tell('robbed', name); this.sound('gull-brag'); }
  }
  life(g) { const F = this.flock(); return F?.sky ? max(F.sky.top(g.x, g.y), F.sky.broad(g.x + cos(g.a) * 10, g.y + sin(g.a) * 10)) + .8 : -1e9; }
  calm({ g, F }) { if (!g.act) return; g.act = undefined; delete g.act; if (F?.shore?.length) F.route(g); else { g.to = [g.x + 90, g.y, g.z + 10]; g.spot = null; } g.state = 'glide'; g.glide = 0; }

  // --- small pleasures: a square full of pigeons, and somebody's hat
  pests(dt, r) { this.coo = max(0, (this.coo || 0) - dt); for (const f of this.pigeons()) { if (f.kind !== 'pigeon') continue; const n = f.scares, was = f.seen ?? n; f.seen = n; if (n > was && !this.coo && hypot(f.x - r.x, f.y - r.y) < 16 && !this.quiet(f.x, f.y)) { this.coo = 12; this.gain(3, 'Pigeons startled'); } } }
  // places to come down on that walk about: the heads of grown-ups who don't mind
  // what to come down on around here: railings, lamps, stones and logs, and heads
  perches(r, reach = 11) {
    const l = this.heads(r); for (const t of r.city.near(r.x, r.y, reach)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) {
      const k = o[i + 4], arm = k === 8 || k === 11, h = arm ? ARM[1] : PERCH[k] ?? MORE[k]; if (!h || abs(o[i] - r.x) > reach || abs(o[i + 1] - r.y) > reach) continue; let x = o[i], y = o[i + 1]; if (arm) { x += cos(o[i + 3]) * ARM[0]; y += sin(o[i + 3]) * ARM[0]; } const wide = (LOW[k]?.[1] || 0) * abs(t.scales?.[i / 5] ?? 1); if (wide > .5) { const c = -sin(o[i + 3]), s = cos(o[i + 3]), q = max(.15 - wide, min(wide - .15, (r.x - x) * c + (r.y - y) * s)); x += c * q; y += s * q; } l.push({ x, y, z: o[i + 2] + h, lamp: LAMPS.has(k) });
    } return l;
  }
  heads(r) { const l = []; for (const p of this.people()?.list || []) { if (p.d > 14) break; if (!this.grown(p) || SEATED.test(p.still || '') || p.holds === 'umbrella' || p.hatted || p.guard > 0) continue; const o = { p, at: () => p.gone || p.hatted > 1.7 ? null : { x: o.x, y: o.y, z: o.z }, get x() { return p.x + p.ox + cos(p.a) * CROWN * p.height; }, get y() { return p.y + p.oy + sin(p.a) * CROWN * p.height; }, get z() { return p.z + HEAD * p.height; } }; l.push(o); } return l; }
  hat(dt, r, f) {
    const p = f.perch?.p; if (!p) { if (this.under) { this.react(this.under, 'shoo', 1.8); this.under = null; } return; } if (!this.under) { this.under = p; p.hatted = 0; this.gain(5, 'Nice hat'); this.tell('head', this.line(this.place.head, this.now)); const keep = p.meal; this.react(p, keep ? 'standCup' : 'stand', 9); p.face = p.a; } p.hatted += dt;
  }
}
