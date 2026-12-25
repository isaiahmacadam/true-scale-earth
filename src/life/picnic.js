// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Picnics on a warm, sunny day: a few blankets on a lawn, with people who talk, laugh, eat and look at the view. Where, when and how
// many is in cities/<city>/people.json, what: picnic. The food in the middle is `meals`, which a gull may go for (play/lunch.js calls
// taken()): then one of them runs a few steps after it, the others wave, and all of them laugh about it. Nobody is ever touched.
// Families with children or old people have their food in the basket, so they are left alone. Loaded after the start.
import { WEAR } from '../world/figures.js';
import { dateOf } from './calendar.js';
import { KIND, Low } from './scenes.js';

const { cos, sin, hypot, atan2, min, max, abs, floor, round, PI } = Math, wrap = (a) => atan2(sin(a), cos(a)), clamp = (v, a, b) => min(b, max(a, v));
const SEAT = 1.02, APART = 6.5, SLOPE = .34, EVEN = .025; // m: from the middle to who sits there, between two blankets, how far the lawn may fall below one, and how uneven it may be
export const SLOTS = [[.02, 0], [.33, .30], [-.33, -.28], [.34, -.26], [-.32, .30]];      // where the plates stand, along the view and across it
const TONES = [[.62, .10, .08, 1], [.10, .22, .42, 1], [.12, .34, .22, 1], [.72, .46, .10, 1], [.34, .16, .32, 1]];
const FOODS = ['pizza', 'fries', 'hotdog', 'sushi', 'croissant', 'nanaimo', 'donut'], SNACK = ['donut', 'croissant', 'pizza', 'hotdog'];
const FLED = 26, NEAR = 14;                              // s, how long they mind their food after a theft, and m, from where they watch a gull

// One blanket and who belongs to it
export class Party {
  constructor(scene, x, y, a, { family, n }) {
    const { all } = scene, P = all.people, r = P.rnd; Object.assign(this, { scene, x, y, a, family, folk: [], guard: 0, time: r() * 20, turn: 0, talks: null, laugh: 0, chase: null, watch: null }); this.c = cos(a); this.s = sin(a);
    const h = (f, e) => this.high(...this.at(f, e)), up = (h(1.2, 0) - h(-1.2, 0)) / 2.4, side = (h(0, 1) - h(0, -1)) / 2; this.up = up; this.side = side; this.z = h(0, 0) + .024; let lift = 0; for (const f of [-1.3, -.65, 0, .65, 1.3]) for (const e of [-1.15, -.6, 0, .6, 1.15]) lift = max(lift, h(f, e) - this.level(f, e)); this.z += lift;
    // they sit along both sides, so that the view stays open, and whoever comes by sees faces
    const left = Math.ceil(n / 2); for (let i = 0; i < n; i++) {
      const one = i < left, m = one ? left : n - left, k = one ? i : i - left, f = (k - (m - 1) / 2) * (m > 2 ? .82 : .98) + (r() - .5) * .10, e = (one ? 1 : -1) * SEAT, [X, Y] = this.at(f, e), kid = family && i >= n - family.kids, old = family && !kid && r() < family.old;
      const p = scene.lay(kid ? 'child' : old ? 'elder' : 'gather', X, Y, atan2(y - Y, x - X) + (r() - .5) * .2, 'picnic'); p.wear &= ~(WEAR.coat | WEAR.skirt | WEAR.scarf); p.tone2[2] = p.wear; if (!kid) p.draw[5][1] = 0; p.z = this.level(f, e) + .02; Object.assign(p, { chat: !kid, home: { x: X, y: Y, z: p.z, a: p.a }, rest: r() < .4 ? 'picnicProp' : 'picnic', bite: 2 + r() * 14, haha: 0, quick: r(), party: this, lines: P.place.picnic_lines, food: null });
      this.folk.push(p); scene.things.push({ kind: 'under', x: X, y: Y, z: this.level(f, e) + .022, a: p.a, long: .46, wide: .40, tilt: 0 });
    }
    const flat = (f, e) => ({ x: this.at(f, e)[0], y: this.at(f, e)[1], z: this.level(f, e), a, tilt: Math.atan(up), rise: side }); scene.things.push({ kind: 'blanket', ...flat(0, 0), tone: TONES[floor(r() * TONES.length)] }, { kind: 'hamper', ...flat(0, 0) }); for (const [f, e, long, wide] of [[1.0, -.60, .50, .36], [1.02, .62, .46, .33], [.05, -.58, .30, .24]]) { const q = flat(f, e); scene.things.push({ kind: 'under', x: q.x, y: q.y, z: q.z + .022, a, long, wide, tilt: 0 }); }      // the dark below the basket, the box and the melon
    this.meals = []; const list = [...FOODS]; if (!family) SLOTS.forEach(([f, e], i) => { const kind = i ? list.splice(1 + floor(r() * (list.length - 1)), 1)[0] : 'pizza', q = flat(f, e); this.meals.push({ kind, x: q.x, y: q.y, z: q.z + .035, a: a + r() * 6, party: this }); });
    this.close();
  }
  // you walk round the blanket. A gull may land on it
  close() { for (const e of [.8, -.8]) this.scene.fence(this.at(-1.2, e), this.at(1.2, e), this.z - .25); }
  at(f, e) { return [this.x + this.c * f - this.s * e, this.y + this.s * f + this.c * e]; }
  high(x, y) { const T = this.scene.all.people.terrain; return T.surface(x, y, T.ground(x, y) + 1) + (this.scene.all.people.city.sward?.(x, y) ?? 0); }      // on the grass as it is drawn
  level(f, e) { return this.z + this.up * f + this.side * e; }
  // what they hold while they eat, for world/picnic.js to draw
  *held() { for (const p of this.folk) if (p.food && p.clip === 'picnicEat') { const [x, y, z] = this.scene.all.hand(p); yield { kind: 'food', what: p.food, x: x + cos(p.a) * .03, y: y + sin(p.a) * .03, z: z + .02, a: p.a, size: .9 }; } }

  // A gull has taken this one. by: where it is, { x, y }. Returns false if it was gone already
  taken(meal, by) {
    const i = this.meals.indexOf(meal); if (i < 0) return false; this.meals.splice(i, 1); this.guard = FLED; this.watch = by; this.talks = null; this.laugh = 0; this.fright = 2.6;
    // whoever sits nearest to the way it goes jumps up, but not over the others and not over the food
    const go = [cos(by.a ?? atan2(by.y - this.y, by.x - this.x)), sin(by.a ?? atan2(by.y - this.y, by.x - this.x))], grown = this.folk.filter((p) => !p.child && !p.elder); let best = null, most = -9;
    for (const p of grown) { const f = (p.home.x - this.x) * this.c + (p.home.y - this.y) * this.s, e = (p.home.y - this.y) * this.c - (p.home.x - this.x) * this.s, out = [Math.sign(f || 1) * .55, Math.sign(e)], l = hypot(...out), X = (this.c * out[0] - this.s * out[1]) / l, Y = (this.s * out[0] + this.c * out[1]) / l, k = X * go[0] + Y * go[1] + abs(f) * .3; if (k > most && this.clear(p.home.x + X * 1.6, p.home.y + Y * 1.6)) { most = k; best = { p, X, Y }; } }
    if (best && !this.chase) { const { p, X, Y } = best; let far = 1.4; const tx = X * .6 + go[0] * .5, ty = Y * .6 + go[1] * .5, l = hypot(tx, ty) || 1; for (let d = 2; d < 5; d += .5) if (this.clear(p.home.x + X * .9 + tx / l * (d - .9), p.home.y + Y * .9 + ty / l * (d - .9))) far = d; else break; p.moves = true; p.food = null; this.chase = { p, t: 0, way: [[p.home.x + X * .9, p.home.y + Y * .9], [p.home.x + X * .9 + tx / l * (far - .9), p.home.y + Y * .9 + ty / l * (far - .9)]], i: 0, state: 'up' }; }
    return true;
  }
  clear(x, y) { return this.scene.all.free(x, y) && !this.scene.parties.some((q) => q !== this && hypot(q.x - x, q.y - y) < 2.2); }

  step(dt, bird) {
    const { all } = this.scene, r = all.people.rnd; this.time += dt; this.guard = max(0, this.guard - dt); this.fright = max(0, (this.fright || 0) - dt);
    if (bird) this.watch = bird; else if (!this.fright && !this.chase && !this.eye) this.watch = null; const w = this.eye || this.watch, d = w ? hypot(w.x - this.x, w.y - this.y) : 1e9, see = w && (d < NEAR || this.fright || this.chase);
    // one tells something, the others listen, and now and then all of them laugh
    if ((this.turn -= dt) < 0) { const l = this.folk.filter((p) => !p.child && p !== this.talks && p !== this.chase?.p); if (this.talks && r() < .42) { this.laugh = 2.6 + r() * 1.6; this.turn = this.laugh + .5; for (const p of this.folk) p.haha = r() * .5; } else this.turn = 3.5 + r() * 5; this.talks = l.length ? l[floor(r() * l.length)] : null; } this.laugh = max(0, this.laugh - dt);
    for (const p of this.folk) {
      if (p === this.chase?.p) continue; p.v = 0; p.haha -= dt; p.bite -= dt; let clip = p.rest; const calm = !this.fright && !(this.guard && see && d < 7);
      if (this.fright > .3 * p.quick && this.fright < 2.6 - .3 * p.quick && !p.child) clip = p.quick < .62 ? 'picnicShoo' : 'picnic';
      else if (this.guard && see && d < 7 && !p.child && !p.elder && this.meals.length && !this.chase) clip = 'picnicGuard';
      else if (this.laugh > 0 && p.haha < 0) clip = 'picnicLaugh';
      else if (p.busy > 0) { p.busy -= dt; clip = p.busy > 0 ? p.now : p.rest; if (p.busy <= 0) { p.food = null; if (p.now === 'picnicSip') all.people.bare(p, ['cup']); if (p.now === 'picnicTake') { p.now = 'picnicEat'; p.busy = 14; p.food = SNACK[floor(r() * SNACK.length)]; clip = p.now; } p.bite = 8 + r() * 16; } }
      else if (p === this.talks) clip = 'picnicTalk';
      else if (p.bite < 0 && calm && this.folk.filter((q) => q.busy > 0).length < 2) { p.now = r() < .55 ? 'picnicTake' : 'picnicSip'; p.busy = p.now === 'picnicTake' ? 1.75 : 6; if (p.now === 'picnicSip') { p.wear |= WEAR.cup; p.tone2[2] = p.wear; } clip = p.now; }
      if (clip !== p.clip) { if (p.busy > 0 && clip !== p.now) { p.busy = 0; p.food = null; all.people.bare(p, ['cup']); } if (clip === p.now && clip !== p.clip && p.busy > 0) all.act(p, clip), p.once = clip !== 'picnicEat'; else all.idle(p, clip); }
      const o = see ? w : clip === 'picnicTalk' || clip === 'picnicEat' ? null : this.talks || (this.time % 19 > 13 ? { x: this.x + this.c * 60, y: this.y + this.s * 60 } : null), t = o && o !== p ? wrap(atan2(o.y - p.y, o.x - p.x) - p.a) : 0; p.lookTo = clamp(t, -1.15, 1.15);
    }
    if (this.chase) this.after(dt, w);
  }
  // up, a few steps after it with both arms in the air, a last word, and back to the others, who are laughing by now
  after(dt, w) {
    const { all } = this.scene, q = this.chase, { p } = q, T = all.people.terrain, to = w || { x: this.x + this.c * 30, y: this.y + this.s * 30 }; q.t += dt; const go = ([x, y], fast) => { const dx = x - p.x, dy = y - p.y, l = hypot(dx, dy); if (w && hypot(w.x - p.x, w.y - p.y) < 1.7 && hypot(w.x - p.x - dx / (l || 1) * .3, w.y - p.y - dy / (l || 1) * .3) < hypot(w.x - p.x, w.y - p.y)) fast = -.3; p.v += clamp(min(fast, l * 4 + .3) - p.v, -9 * dt, 7 * dt); if (l > .05) { this.scene.turn(p, atan2(dy, dx), dt, 9); const k = clamp(p.v * dt / l, 0, 1); p.x += dx * k; p.y += dy * k; } return l < .12; }, face = (o, fast = 6) => { p.v = max(0, p.v - 9 * dt); this.scene.turn(p, atan2(o.y - p.y, o.x - p.x), dt, fast); }, next = (s) => { q.state = s; q.t = 0; };
    p.lookTo = q.state === 'back' || q.state === 'sit' ? 0 : clamp(wrap(atan2(to.y - p.y, to.x - p.x) - p.a), -1, 1);
    if (q.state === 'up') { face(to); all.idle(p, 'shoo'); if (q.t > .45) next('run'); }
    else if (q.state === 'run') { all.idle(p, 'chase'); if (go(q.way[q.i], 3.6) && ++q.i > 1 || q.t > 4) next('shoo'); }
    else if (q.state === 'shoo') { face(to); all.idle(p, 'shoo'); if (q.t > 1.7) { next('stand'); this.laugh = 5; for (const o of this.folk) o.haha = .1 + o.quick * .9; } }
    else if (q.state === 'stand') { face(to, 2); all.idle(p, 'stand'); if (q.t > 1.6) { next('back'); q.i = 0; } }
    else if (q.state === 'back') { all.idle(p, 'easy'); if (go(q.i ? [p.home.x, p.home.y] : q.way[0], 1.25)) { if (q.i++) next('sit'); } else if (q.t > 14) next('sit'); }
    else { p.x += (p.home.x - p.x) * min(1, dt * 5); p.y += (p.home.y - p.y) * min(1, dt * 5); p.v = 0; this.scene.turn(p, p.home.a, dt, 5); if (q.t > .7) { all.idle(p, 'picnic'); } if (q.t > 1.1) { p.z = p.home.z; this.chase = null; p.bite = 6; } }
    const near = hypot(p.x - p.home.x, p.y - p.home.y), z = near < .5 ? p.home.z : T.surface(p.x, p.y, p.z + .7); p.z += (z - p.z) * min(1, dt * 10);
  }
}

export class Picnic extends Low {
  constructor(all, site, me, { day }) {
    super(all, site); const P = all.people, r = P.rnd, T = P.terrain, a = atan2(site.look[1] - site.at[1], site.look[0] - site.at[0]), end = [0, 6].includes(dateOf(new Date().getFullYear(), floor(day)).weekday), [few, many] = site.blankets, n = round((end ? many : few) * clamp(P.max / 80, .5, 1)); this.parties = []; const still = this.things;
    const height = (x, y) => T.surface(x, y, T.ground(x, y) + 1), fit = (x, y, b) => { if (hypot(x - me.x, y - me.y) < 4.5 || this.parties.some((q) => hypot(q.x - x, q.y - y) < APART)) return false; const c = cos(b), s = sin(b), z = []; for (const f of [-1.5, 0, 1.5]) for (const e of [-1.4, 0, 1.4]) { const X = x + c * f - s * e, Y = y + s * f + c * e; if (!P.city.lawn(X, Y) || !all.free(X, Y)) return false; z.push(height(X, Y)); } if (max(...z) - min(...z) > SLOPE) return false;
      // even as well, because a blanket is drawn flat: no hollow and no hump of more than a few centimetres below it
      const mid = z[4], up = (z[7] - z[1]) / 3, side = (z[5] - z[3]) / 2.8; for (const f of [-1.3, -.65, 0, .65, 1.3]) for (const e of [-1.15, -.6, 0, .6, 1.15]) if (abs(height(x + c * f - s * e, y + s * f + c * e) - mid - up * f - side * e) > EVEN) return false; return true; };
    const put = (x, y, b) => { const family = this.parties.length % 3 === 2 && { kids: 1 + floor(r() * 2), old: .35 }; this.parties.push(new Party(this, x, y, b, { family, n: family ? 2 + family.kids : this.parties.length ? 3 + floor(r() * 2.4) : 4 })); };
    // the first blanket lies where the city's file says, if there is room, the others around it
    if (fit(...site.at, a)) put(...site.at, a); for (let i = 0; i < 260 && this.parties.length < n; i++) { const t = r() * 2 * PI, d = Math.sqrt(r()) * site.reach, x = site.at[0] + cos(t) * d, y = site.at[1] + sin(t) * d, b = a + (r() - .5) * .7; if (fit(x, y, b)) put(x, y, b); }
    Object.defineProperty(this, 'things', { get: () => [...still, ...this.parties.flatMap((q) => [...q.meals.map((m) => ({ kind: 'food', what: m.kind, x: m.x, y: m.y, z: m.z, a: m.a, size: 1.15 })), ...q.held()])] });
  }
  get meals() { return this.parties.flatMap((q) => q.meals); }
  step(dt, me) { const bird = me.ghost && !me.loud && !me.nobody && hypot(me.x - this.site.at[0], me.y - this.site.at[1]) < 90 ? me : null; if (!bird !== !this.open) { this.open = !!bird; if (bird) this.leave(); else for (const q of this.parties) q.close(); } for (const q of this.parties) q.step(dt, bird && hypot(bird.x - q.x, bird.y - q.y) < NEAR && me.high < 9 ? bird : null); }
}
KIND.picnic = Picnic;
