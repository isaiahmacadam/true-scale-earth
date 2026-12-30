// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Playing as a gull. The one that you can be hangs out on a beach with a fry in its bill (hangout.js); go up to it and be it.
// This joins the parts: wings.js moves it, follow.js looks at it, lunch.js is what there is to do, world/gullview.js draws it like
// every other gull, ui/gull.js is the screen. Loaded after the start, and it puts itself into the list of vehicles.
import { GullScreen } from '../ui/gull.js';
import { billOf } from '../world/gull.js';
import { middle, poseOf } from '../world/gullview.js';
import { GRIP, Food } from '../world/lunch.js';
import { feel } from '../world/feel.js';
import { Follow } from './follow.js';
import { Hangout } from './hangout.js';
import { Homeward } from './homeward.js';
import { Lunch } from './lunch.js';
import { VEHICLES } from './vehicles.js';
import { free, pose, perch, soar } from './wings.js';
import { good, out, pond } from './way-out.js';

const { cos, sin, hypot, min, max, abs } = Math, wrap = (a) => Math.atan2(sin(a), cos(a)), BY = 3.2, STEP = .7, SIGHT = 220, CLOSE = 45;      // m, how near you have to be; m, how far you step aside from it; m from which nobody sees a gull any more, and within which you might turn round or look up to it at any moment
// what it can do, always in this order: antics/lessons.js ticks off what has been tried
const card = (up, fly, dive, land, call, out) => [[up, 'tap to hop, hold to fly'], [fly, 'fly and turn'], [dive, 'dive at a marked snack'], [land, 'slow down and land'], [call, 'squawk at everybody'], [out, 'be yourself again, once down']];
const KEYS = card(['Space'], ['W', 'A', 'D'], ['Shift'], ['S'], ['B'], ['V']), THUMB = card(['Flap'], ['Left thumb'], ['Swoop'], ['Thumb back'], ['Squawk'], ['Round button']), PAD = card(['A'], ['Left stick'], ['RB'], ['Stick back'], ['B'], ['Y']);
// its sign on the map, once you have passed it: only the shape, and nothing says what it is for
const MARK = 'M8.7-3.3 8.3-2.3 5.4-2.7Q5 .8 1.9 2.3V7.5H.6V2.7H-1V7.5H-2.3V2.4L-4.3 1.5-9 2.2Q-5.5-.8-1.9-1.9.9-2.6 1.6-4.3 2.3-6 4-5.8 5.5-5.6 5.8-4.1Z';

export class Seagull {
  // game: the parts of main.js. place: cities/<city>/gull.json. by(keys, thumbs, buttons): the words for what is in your hands
  constructor(game, place, { by, store }) {
    const { rider, garage, head, ui, skyline, gulls, sound } = game; Object.assign(this, { game, place, by, store, rider }); this.best = store.get('gull.best', 0); this.follow = new Follow(); this.screen = new GullScreen(ui.root); this.told = store.get('gull.told', 0); this.bite = 0;
    this.lunch = new Lunch({ place, rider, people: () => game.crowd?.people, flock: () => gulls.flock, pigeons: () => game.sealife?.birds?.life?.flocks || [], sound: (name) => sound.play?.(name, { x: rider.x, y: rider.y, z: rider.z }), tell: (...a) => this.tell(...a) });
    // the gull itself is one of the flock that moves by what is here
    this.g = { x: 0, y: 0, z: -99, a: 0, v: 0, vz: 0, size: 1.06, tone: .2, state: 'stand', open: 0, legs: 1, tread: 1, stride: 0, power: 0, beat: 0, bank: 0, pitch: 0, neck: .6, head: 0, peck: 0, mine: true, act: (g, dt) => this.act(g, dt) }; gulls.flock.list.push(this.g);
    const was = head.outside; head.outside = { update: (...a) => (rider.spec.bird ? this.follow : was).update(...a) };
    this.homes = place.spots.map(({ name, at: [x, y, a] }) => ({ name: `A gull at ${name}`, x, y, a, z: rider.t.surface(x, y, rider.t.ground(x, y) + 1.5) }));
    Object.assign(VEHICLES.gull = { label: 'Seagull', view: 'follow', reverse: 0 }, { bird: { card: () => by(KEYS, THUMB, PAD), start: () => `You are ${place.name || 'a gull'} now. ${by('Hold Space to take off.', 'Hold Flap to take off.', 'Hold A to take off.')}`, stay: () => rider.fl?.up ? `Land first: ${by('hold S', 'pull your left thumb back', 'pull the left stick back')}` : 'Come down to open ground first' },
      move: (r, dt, inp) => { const was = r.fl?.up, a = this.antics; r.kin = true; soar(r, dt, a ? a.move(r, dt, inp) : inp); a?.moved(r, was); }, call: () => this.antics?.call(), put: (r, x, y, a) => { perch(r, x, y, a, r.fl?.back); }, free: (r) => { free(r); (r.fl ||= {}).back = r.lost.z; }, fits: (r) => this.near(r), board: (r) => this.board(r), leave: (r) => this.leave(r) });
    this.hang = new Hangout({ floor: (x, y) => this.sand(x, y), tip: (g) => this.tip(g) }); this.way = new Homeward({ g: this.g, flock: () => gulls.flock, me: rider, home: () => this.stall.home, sees: (x, y, z) => this.sees(x, y, z), floor: (x, y) => this.sand(x, y) });
    garage.rides.gull = { g: { visible: true }, found: { mark: MARK, at: () => this.on ? null : this.g }, ask: 'Be the seagull', pose() {}, display() {}, beam() {}, moor: () => { this.hang.reset(); this.way.start(); } }; garage.list.push('gull'); this.home();
    import('../antics/antics.js').then(({ Antics }) => { this.antics = new Antics(this); }).catch((e) => console.error('antics', e));      // what makes it somebody
  }
  get on() { const r = this.rider; return !r.walk && r.spec === VEHICLES.gull; }
  get stall() { return this.rider.stall('gull'); }
  near(r) { const g = this.g; return !this.on && !this.way.on && hypot(g.x - r.x, g.y - r.y) < BY && abs(g.z - r.z) < 1.4; }
  // of its places the one nearest to you is where it is, and where it goes back to: homeward.js
  home() { const r = this.rider, q = this.stall, at = this.homes.reduce((a, b) => hypot(b.x - r.x, b.y - r.y) < hypot(a.x - r.x, a.y - r.y) ? b : a); if (q.home === at) return; q.home = at; if (!this.on) this.game.garage.settle('gull'); }
  sees(x, y, z) { const c = this.game.camera, v = c.position.clone().set(x, z, -y), d = v.distanceTo(c.position); if (d < CLOSE || d > SIGHT) return d < CLOSE; v.project(c); return v.z < 1 && abs(v.x) < 1.1 && abs(v.y) < 1.15; }

  board(r) {
    const { g } = this; this.game.ui.cut(); r.walk = false; r.city.high = true; this.way.on = false; perch(r, g.x, g.y, g.a, g.z); r.fl.spots = (r) => this.antics?.spots(r) ?? this.lunch.perches(r); this.follow.reset(); this.game.head.reset(r.a); this.lunch.start(); this.antics?.begin(); this.screen.show(true); feel(this.game);
  }
  // back on your own feet beside the gull, if a person can stand there
  leave(r) {
    const f = r.fl, { game } = this; if (!f || f.up || f.perch || f.wet !== null || abs(r.v) > 2) return false; const z = r.t.surface(r.x, r.y, r.z + .6); if (abs(z - r.z) > .5) return false;
    if (pond(r, r.x, r.y, z) !== null) { const to = out(r, r.x, r.y, z); if (!to) return false; const [x, y, h, a] = to; this.done(); game.ui.cut(); r.fl = null; r.walk = true; r.place(x, y, [x + cos(a), y + sin(a)], h); return true; }      // from a lake onto its shore, and the gull flies back to its beach
    for (let k = 0; k < 24; k++) { const a = r.a + Math.PI + (k % 2 ? 1 : -1) * Math.ceil((k % 12) / 2) * Math.PI / 6, d = STEP + (k > 11 ? .7 : 0), x = r.x + cos(a) * d, y = r.y + sin(a) * d, h = r.t.surface(x, y, z + .6); if (abs(h - z) > .45 || hypot(...r.collide(x, y, .36)) > .02 || !good(r, x, y, h)) continue; this.done(); game.ui.cut(); r.fl = null; r.walk = true; r.place(x, y, [r.x, r.y], h); return true; }
    return false;
  }
  done() { const l = this.lunch; if (!l.on) return; if (l.score > this.best) { this.best = l.score; this.store.set('gull.best', this.best); } l.stop(); this.antics?.end(); this.screen.show(false); this.rider.kin = this.rider.city.high = false; }

  // where it can walk: not in the water, and not into one of the big logs that lie on the beach
  sand(x, y) {
    const { gulls, city } = this.game, z = gulls.flock.floor(x, y); if (z !== null) for (const s of city.wallsNear(x, y)) { if (s.top < z + .1 || s.bot > z + .6) continue; const u = s.bx - s.ax, v = s.by - s.ay, t = min(1, max(0, ((x - s.ax) * u + (y - s.ay) * v) / (u * u + v * v || 1))); if (hypot(x - s.ax - u * t, y - s.ay - v * t) < .62) return null; } return z;
  }
  // the entry in the flock: it follows you while you are it, and otherwise waits, looks at whoever comes, and shows what it has
  act(g, dt) {
    if (this.on) { pose(this.rider, g, dt); g.patter = 0; const l = this.lunch, f = this.rider.fl; this.bite += dt; g.peck = f.up ? 0 : f.pecks > 0 ? min(1, g.peck + dt * 7) : l.eating > 0 ? .5 + .5 * sin(this.bite * 11) : max(0, g.peck - dt * 6); this.antics?.bearing(g, dt); return; }
    if (this.way.on) return this.way.step(dt); const r = this.rider, d = hypot(r.x - g.x, r.y - g.y); if (d > 130) return;
    // the exact ground arrives after the gull: until then its feet would be a hand's breadth down in the grass, or metres down in the sand
    const z = r.t.surface(g.x, g.y, g.z + .8); if (abs(z - g.z) < .8 && g.v < .01) g.z = z; else { const s = this.sand(g.x, g.y); if (s > g.z) g.z = s; } this.hang.step(g, dt, r, this.stall.home, this.place.reach || 14, this.near(r) && !(r.spec.move && !r.walk));
  }
  // where something hangs from the tip of a gull's bill
  tip(g, kind = 'fry') { const [d, l, h] = billOf(poseOf(g)), c = cos(g.a), n = sin(g.a); return { x: g.x + (c * d - n * l) * g.size, y: g.y + (n * d + c * l) * g.size, z: middle(g) + h * g.size + (GRIP[kind] || 0), a: g.a + g.head * .8 + Math.PI / 2 }; }

  update(dt, now) {
    const { lunch: l, rider: r, game, g } = this, on = this.on; if (!on) r.bare = undefined; if (l.on && !on) this.done();      // taken away by a trip across the map
    if (!on && (this.wait = (this.wait || 0) - dt) < 0) { this.wait = 1; if (hypot(g.x - r.x, g.y - r.y) > 90) this.home(); } if (on) l.update(dt, { month: new Date(2026, 0, now.day).getMonth() + 1, rain: game.sky.rain });
    const by = !on && hypot(g.x - r.x, g.y - r.y) < 45, F = this.food || (on || by ? this.food = new Food(game.scene) : null); if (F) {
      F.begin(); if (on) { for (const p of game.crowd?.people.list || []) { if (p.d > 55) break; if (p.meal) F.put(p.meal.kind, l.hand(p)); } for (const c of l.crumbs) F.put('fry', c, 1.6); if (l.carry) F.put(l.carry.kind, this.tip(g, l.carry.kind), 1.05); for (const e of l.rivals) if (e.food) F.put(e.food, this.tip(e.g, e.food), 1.05); this.antics?.held(F); } else if (by) F.put('fry', this.hang.fry || this.tip(g), 1.25); F.end();
    }
    this.antics?.around(dt, now); if (!on) return; this.antics?.update(dt, now); const t = l.target, at = t && l.where(t); this.screen.update(l, this.advice(), at && { ...at, name: this.place.foods[t.kind].name, points: t.points, warned: t.p?.guard > 0 }, game.camera);
  }
  advice() {
    const { lunch: l, by } = this; if (!l.carry) return l.wary > .6 ? 'People are watching the sky. Come from behind, or wait a little.' : l.target && l.target.p && this.told < 3 ? by('Shift swoops at it', 'Tap Swoop to go for it', 'RB swoops at it') : '';
    const name = l.place.foods[l.carry.kind].name; if (l.rivals.length && l.wait) return `${name}: other gulls want it, get away`; return { land: `${name} in your bill. Eat it away from people, best up on a lamp.`, people: 'Too many people here to eat in peace', head: 'Not on somebody\'s head', still: 'Hold still to eat' }[l.wait] || `Eating: ${name.toLowerCase()}${this.rider.fl.perch?.lamp ? ', up here it counts twice' : ''}`;
  }
  tell(what, a, b, c, d) {
    this.antics?.heard(what, a, b, c);
    const { state } = this.game, ui = this.lunch.alone ? { hint() {} } : this.game.ui, say = (t) => { if (t && state.words) this.screen.say(t); }; if (what === 'took') { this.told++; this.store.set('gull.told', this.told); say(b); } else if (what === 'shooed') { say(a); if (!this.shown) { this.shown = true; ui.hint('They saw you coming. Come from behind.', 3000); } } else if (what === 'head') say(a);
    else if (what === 'robbed') ui.hint(`Another gull took your ${a.toLowerCase()}`, 2600); else if (what === 'rivals') ui.hint(a > 1 ? 'Two gulls want that too. Fly!' : 'Another gull wants that too. Fly!', 2600); else if (what === 'points' && (c || a > 1)) ui.hint(`${b} +${a}${c > 1 ? `, ${c} in a row` : ''}${d ? ', twice for the view' : ''}`, 2200);
  }
}
