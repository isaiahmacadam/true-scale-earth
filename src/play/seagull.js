// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Playing as a gull. One that is not afraid of you stands at a few places by the water with a fry in its bill; go up to it and be it.
// This joins the parts: wings.js moves it, follow.js looks at it, lunch.js is what there is to do, world/gullview.js draws it like
// every other gull, ui/gull.js is the screen. Loaded after the start, and it puts itself into the list of vehicles.
import { GullScreen } from '../ui/gull.js';
import { GRIP, Food } from '../world/lunch.js';
import { Follow } from './follow.js';
import { Lunch } from './lunch.js';
import { VEHICLES } from './vehicles.js';
import { free, pose, perch, soar } from './wings.js';

const { cos, sin, hypot, min, max, abs } = Math, wrap = (a) => Math.atan2(sin(a), cos(a)), BY = 3.2, STEP = .7;      // m, how near you have to be; m, how far you step aside from it
const KEYS = [[['W'], 'beat your wings'], [['A', 'D'], 'turn, tighter with Q and E'], [['Space'], 'take off and climb'], [['S'], 'slow down and land'], [['Shift'], 'swoop at what is marked'], [['←', '→'], 'look around'], [['V'], 'be yourself again, on the ground']], THUMB = [[['Left thumb'], 'fly, turn, pull back to land'], [['Flap'], 'take off and climb'], [['Swoop'], 'go for what is marked']], PAD = [[['Left stick'], 'fly, turn, pull back to land'], [['A'], 'take off and climb'], [['RB'], 'swoop at what is marked'], [['Right stick'], 'look around'], [['Y'], 'be yourself again, on the ground']];

export class Seagull {
  // game: the parts of main.js. place: cities/<city>/gull.json. by(keys, thumbs, buttons): the words for what is in your hands
  constructor(game, place, { by, store }) {
    const { rider, garage, head, ui, skyline, gulls, sound } = game; Object.assign(this, { game, place, by, store, rider }); this.best = store.get('gull.best', 0); this.follow = new Follow(); this.screen = new GullScreen(ui.root); this.told = store.get('gull.told', 0); this.clock = 0; this.bite = 0;
    this.lunch = new Lunch({ place, rider, people: () => game.crowd?.people, flock: () => gulls.flock, pigeons: () => game.sealife?.birds?.life?.flocks || [], sound: (name) => sound.play?.(name, { x: rider.x, y: rider.y, z: rider.z }), tell: (...a) => this.tell(...a) });
    // the gull itself is one of the flock that moves by what is here
    this.g = { x: 0, y: 0, z: -99, a: 0, v: 0, vz: 0, size: 1.06, tone: .2, state: 'stand', open: 0, legs: 1, tread: 1, stride: 0, power: 0, beat: 0, bank: 0, pitch: 0, neck: .6, head: 0, peck: 0, mine: true, act: (g, dt) => this.act(g, dt) }; gulls.flock.list.push(this.g);
    const was = head.outside; head.outside = { update: (...a) => (rider.spec.bird ? this.follow : was).update(...a) };
    this.homes = place.spots.map(({ name, at: [x, y, a] }) => ({ name: `A gull at ${name}`, x, y, a, z: rider.t.surface(x, y, rider.t.ground(x, y) + 1.5) }));
    Object.assign(VEHICLES.gull = { label: 'Seagull', view: 'follow', reverse: 0 }, { bird: { card: () => by(KEYS, THUMB, PAD), start: () => `You are ${place.name || 'a gull'} now. ${by('Space to take off.', 'Hold Flap to take off.', 'Hold A to take off.')}`, stay: () => rider.fl?.up ? `Land first: ${by('hold S', 'pull your left thumb back', 'pull the left stick back')}` : 'Come down to open ground first' },
      move: (r, dt, inp) => { r.kin = true; soar(r, dt, inp); }, put: (r, x, y, a) => { perch(r, x, y, a, r.fl?.back); }, free: (r) => { free(r); (r.fl ||= {}).back = r.lost.z; }, fits: (r) => this.near(r), board: (r) => this.board(r), leave: (r) => this.leave(r) });
    garage.rides.gull = { g: { visible: true }, found: { secret: true }, ask: 'Be the seagull', pose() {}, display() {}, beam() {}, moor: (at) => Object.assign(this.g, { x: at.x, y: at.y, z: at.z, a: at.a, v: 0, vz: 0, state: 'stand', open: 0, legs: 1, tread: 1, power: 0, bank: 0, pitch: 0 }) }; garage.list.push('gull'); this.home();
  }
  get on() { const r = this.rider; return !r.walk && r.spec === VEHICLES.gull; }
  get stall() { return this.rider.stall('gull'); }
  near(r) { const g = this.g; return !this.on && hypot(g.x - r.x, g.y - r.y) < BY && abs(g.z - r.z) < 1.4; }
  // of its places the one nearest to you is where it stands. It never moves while you could see it go
  home() { const r = this.rider, q = this.stall, at = this.homes.reduce((a, b) => hypot(b.x - r.x, b.y - r.y) < hypot(a.x - r.x, a.y - r.y) ? b : a); if (q.home === at) return; q.home = at; if (!q.left && !this.on) this.game.garage.settle('gull'); }

  board(r) {
    const { g } = this; this.game.ui.cut(); r.walk = false; this.stall.left = null; perch(r, g.x, g.y, g.a, g.z); r.fl.spots = (r) => this.lunch.perches(r); this.follow.reset(); this.game.head.reset(r.a); this.lunch.start(); this.screen.show(true);
  }
  // back on your own feet beside the gull, if a person can stand there
  leave(r) {
    const f = r.fl, { game } = this; if (!f || f.up || f.perch || f.wet !== null || abs(r.v) > 2) return false; const z = r.t.surface(r.x, r.y, r.z + .6); if (abs(z - r.z) > .5) return false;
    for (let k = 0; k < 24; k++) { const a = r.a + Math.PI + (k % 2 ? 1 : -1) * Math.ceil((k % 12) / 2) * Math.PI / 6, d = STEP + (k > 11 ? .7 : 0), x = r.x + cos(a) * d, y = r.y + sin(a) * d, h = r.t.surface(x, y, z + .6); if (abs(h - z) > .45 || h < r.sky.sea + .3 || hypot(...r.collide(x, y, .36)) > .02) continue; const here = { name: 'The gull', x: r.x, y: r.y, a: r.a, z: r.z }; this.done(); game.ui.cut(); this.stall.left = here; r.fl = null; r.walk = true; r.place(x, y, [r.x, r.y], h); return true; }
    return false;
  }
  done() { const l = this.lunch; if (!l.on) return; if (l.score > this.best) { this.best = l.score; this.store.set('gull.best', this.best); } l.stop(); this.screen.show(false); this.rider.kin = false; }

  // the entry in the flock: it follows you while you are it, and otherwise waits, looks at whoever comes, and shows what it has
  act(g, dt) {
    if (this.on) { pose(this.rider, g, dt); const l = this.lunch, f = this.rider.fl; this.bite += dt; g.peck = f.up ? 0 : f.pecks > 0 ? min(1, g.peck + dt * 7) : l.eating > 0 ? .5 + .5 * sin(this.bite * 11) : max(0, g.peck - dt * 6); return; }
    this.clock += dt; const r = this.rider, x = r.x - g.x, y = r.y - g.y, d = hypot(x, y), to = d < 14 ? wrap(Math.atan2(y, x) - g.a) : sin(this.clock * .4) * .8; if (abs(to) > 1.3 && d < 14) g.a = wrap(g.a + Math.sign(to) * dt * 2); g.head += (max(-1.1, min(1.1, to)) - g.head) * min(1, dt * 4); g.neck += ((d < 9 ? .95 : .55) - g.neck) * min(1, dt * 2); g.peck = 0; g.v = g.vz = 0;
    // the ground of a street arrives after the gull: until then its feet would be a hand's breadth down in the grass
    if (d < 90) { const z = r.t.surface(g.x, g.y, g.z + .8); if (abs(z - g.z) < .8) g.z = z; }
  }
  // where something hangs from the tip of a gull's bill
  tip(g, kind = 'fry') { const up = g.state === 'glide' || g.state === 'rise' || g.state === 'land', a = g.a + (up ? 0 : g.head * .8), [d, h] = up ? [.34, sin(g.pitch) * .3] : g.state === 'swim' ? [.27, .13] : [.26 + g.peck * .07, .25 + g.neck * .06 - g.peck * .28]; return { x: g.x + cos(a) * d * g.size, y: g.y + sin(a) * d * g.size, z: g.z + h * g.size + (GRIP[kind] || 0), a: a + Math.PI / 2 }; }

  update(dt, now) {
    const { lunch: l, rider: r, game, g } = this, on = this.on; if (l.on && !on) this.done();      // taken away by a trip across the map
    if (!on && (this.wait = (this.wait || 0) - dt) < 0) { this.wait = 1; if (hypot(g.x - r.x, g.y - r.y) > 90) this.home(); } if (on) l.update(dt, { month: new Date(2026, 0, now.day).getMonth() + 1, rain: game.sky.rain });
    const by = !on && hypot(g.x - r.x, g.y - r.y) < 45, F = this.food || (on || by ? this.food = new Food(game.scene) : null); if (F) {
      F.begin(); if (on) { for (const p of game.crowd?.people.list || []) { if (p.d > 55) break; if (p.meal) F.put(p.meal.kind, l.hand(p)); } for (const c of l.crumbs) F.put('fry', c, 1.6); if (l.carry) F.put(l.carry.kind, this.tip(g, l.carry.kind), 1.05); for (const e of l.rivals) if (e.food) F.put(e.food, this.tip(e.g, e.food), 1.05); } else if (by) F.put('fry', this.tip(g), 1.25); F.end();
    }
    if (!on) return; const t = l.target, at = t && l.where(t); this.screen.update(l, this.advice(), at && { ...at, name: this.place.foods[t.kind].name, points: t.points, warned: t.p?.guard > 0 }, game.camera);
  }
  advice() {
    const { lunch: l, by } = this; if (!l.carry) return l.wary > .6 ? 'People are watching the sky. Come from behind, or wait a little.' : l.target && l.target.p && this.told < 3 ? by('Shift swoops at it', 'Tap Swoop to go for it', 'RB swoops at it') : '';
    const name = l.place.foods[l.carry.kind].name; if (l.rivals.length && l.wait) return `${name}: other gulls want it, get away`; return { land: `${name} in your bill. Eat it away from people, best up on a lamp.`, people: 'Too many people here to eat in peace', head: 'Not on somebody\'s head', still: 'Hold still to eat' }[l.wait] || `Eating: ${name.toLowerCase()}${this.rider.fl.perch?.lamp ? ', up here it counts twice' : ''}`;
  }
  tell(what, a, b, c, d) {
    const { ui, state } = this.game, say = (t) => { if (t && state.words) this.screen.say(t); }; if (what === 'took') { this.told++; this.store.set('gull.told', this.told); say(b); } else if (what === 'shooed') { say(a); if (!this.shown) { this.shown = true; ui.hint('They saw you coming. Come from behind.', 3000); } } else if (what === 'head') say(a);
    else if (what === 'robbed') ui.hint(`Another gull took your ${a.toLowerCase()}`, 2600); else if (what === 'rivals') ui.hint(a > 1 ? 'Two gulls want that too. Fly!' : 'Another gull wants that too. Fly!', 2600); else if (what === 'points' && (c || a > 1)) ui.hint(`${b} +${a}${c > 1 ? `, ${c} in a row` : ''}${d ? ', twice for the view' : ''}`, 2200);
  }
}
