// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The personality of the gull one plays (play/seagull.js): what it says (voice.js), what it does when nobody asks anything of it
// (mind.js), and how the player learns what it can do (lessons.js). Loaded after the gull. The lines of a city are in
// cities/<city>/gull-life.json; without that file it is the same gull, only nobody comments on it.
import { Calls } from './calls.js';
import { BIG, Crow } from './crow.js';
import { Dance, pattering } from './dance.js';
import { Fame } from './fame.js';
import { asked, bearing, Mind } from './mind.js';
import { Home, homing } from './home.js';
import { Lessons } from './lessons.js';
import { Rides, riding } from './rides.js';
import { Voice } from './voice.js';

const LIFE = import.meta.glob('../../cities/*/gull-life.json');

export class Antics {
  constructor(seagull) {
    const { game, lunch, rider } = seagull; Object.assign(this, { s: seagull, game, lunch, rider, life: {} }); LIFE[`../../cities/${game.city.man?.id}/gull-life.json`]?.().then((m) => { this.life = m.default; this.remember(); this.settle(); }).catch(() => { /* nobody comments */ });
    this.calls = new Calls(game.sound); const flocks = () => game.sealife?.birds?.life; this.rides = new Rides({ cars: () => game.drive?.cars || [] }); const soft = (x, y) => game.city.soft?.(x, y) && !game.city.sand?.(x, y); this.mind = new Mind({ lunch, more: { ride: riding(this.rides), home: homing(() => this.home), dance: pattering(soft, () => game.sky.wet) }, pigeons: () => flocks()?.flocks || [], seed: 1 + Math.floor(Math.random() * 1e6) });
    this.voice = new Voice({ lunch, people: () => game.crowd?.people, flocks, gulls: () => game.gulls?.flock?.list || lunch.flock()?.list || [], play: (name, at) => this.calls.play(name, at), say: (k) => this.say(k) });
    this.dance = new Dance({ soft, got: () => { lunch.gain(2, 'Worm'); this.home?.note('worm'); if (this.home?.did.worm % 4 === 1) this.say('dance'); } });
    this.crow = new Crow({ lunch, birds: () => game.sealife?.birds?.life, on: (what, f) => { const name = f && lunch.place.foods[f.kind].name.toLowerCase(); if (what === 'beaten') this.home?.note('beaten'); else if (!this.alone) game.ui.hint(what === 'back' ? `You have your ${name} back` : `A crow took your ${name}`, 2600); if (what === 'stolen') this.say('crow'); else if (what === 'back') this.home?.note('beaten'); } });
    this.lessons = new Lessons({ ui: game.ui, name: seagull.place.name || 'Seagull', store: seagull.store, call: () => this.call() });
  }
  // its roof, and who lives there
  settle() {
    const { lunch } = this, at = this.life.home; if (at) this.home = new Home({ at, store: this.s.store, lunch, flock: () => this.game.gulls?.flock, top: (x, y) => this.game.city.roof(x, y, 1e9), on: (what, n) => { lunch.gain(n * 2, 'Shared with the little one'); this.say(what); }, call: (g) => this.calls.play('gull-answer', g) });
  }
  // what the city knows about it: the sheets and boards of cities/<city>/gull-life.json
  remember() {
    const { game, lunch, s } = this, { scene } = game, texts = this.life.sheets || []; if (texts.length) this.fame = new Fame({ busy: s.place.busy, texts, boards: this.life.boards, store: s.store, city: game.city, quiet: (x, y) => !!lunch.people() && lunch.quiet(x, y), ground: (x, y) => game.rider.t.surface(x, y, game.rider.t.ground(x, y) + .6), load: () => import('../world/posters.js').then(({ Posters }) => (list) => new Posters(scene, list)) });
  }
  // what has just happened, see tell() in play/seagull.js
  heard(what, a, b, c) {
    if (what === 'took' || what === 'head') this.home?.note(what); if (what === 'took') { const m = this.lunch.now.month; if (m === 12) this.home?.note('winter'); if (m === 7) this.home?.note('july'); }
    if (what === 'took') { this.fame?.add(this.rider.x, this.rider.y); this.prize = this.lunch.carry?.points >= BIG; }
    // got away with something big, or with one after the other: it has to tell the whole beach
    if ((what === 'points' && a >= BIG && (this.prize || c > 2)) && this.voice.laugh(this.rider)) { this.prize = false; this.home?.note('proud'); }
  }
  // whether it is being played or not
  around(dt, now) {
    this.small(dt, now); const r = this.rider, F = this.fame; if (!F) return; F.step(dt, r.x, r.y); if (!this.s.on || this.alone) return;
    // somebody sees it go by up there
    this.quip = (this.quip || 0) - dt; if (this.rides.t > 5 && this.quip < 0 && !this.lunch.quiet(r.x, r.y) && this.lunch.people()?.list.some((p) => p.d < 14 && this.lunch.grown(p))) { this.quip = 140; this.say('ride'); }
    // now and then somebody knows the face
    if ((this.seen = (this.seen ?? 25) - dt) > 0) return; this.seen = 4; const p = F.total >= 6 && F.near(r.x, r.y, 60) && this.lunch.people()?.list.find((p) => p.d > 1.5 && p.d < 7 && !p.meal && !p.gone && this.lunch.grown(p)); if (!p) return; p.heed = 2.5; this.seen = 110; this.say('known');
  }
  // the small things that lie about, and who belongs to them. They load when the first one is needed
  small(dt, now = {}) {
    const { game, rider: r, home: H, dance: D, crow: C } = this, on = this.s.on, month = this.lunch.now?.month ?? new Date(2026, 0, now.day || 1).getMonth() + 1; H?.step(dt, r, { month, night: now.night > .5 }, on); if (on) { D.step(dt, r, game.sky.wet, !!this.lunch.carry); const p = r.fl.perch; if (p?.ride && p !== this.rode && this.rides.t > 3) { this.rode = p; H?.note({ 'little ferry': 'ferry' }[p.ride] || p.ride); } }
    if (on || C.b) C.step(dt, r, { hour: game.state.hour, sun: game.sealife?.birds?.life.sun }); if (!H?.near(r.x, r.y, 80) && !(on && D.worm) && !this.things) return; this.bits ||= import('../world/trinkets.js').then(({ Trinkets }) => { this.things = new Trinkets(game.scene); }).catch(() => { /* nothing lies there */ }); const T = this.things; if (!T) return;
    T.begin(); H?.draw((k, at, size) => T.put(k, at, size), r.x, r.y); const w = on && D.where(this.s.tip(this.s.g)); if (w) T.put('worm', w, 1.2, w.tilt || 0); T.end();
  }
  // what others hold in their bills, drawn with the lunches
  held(F) { const t = this.crow.tip(); if (t) F.put(this.crow.food.kind, t, 1.05); }
  say(kind) { const t = this.lunch.line(this.life[kind], this.lunch.now); if (t && this.game.state.words) this.s.screen.say(t); }
  // what it can come down on; with a mind of its own only on what it has in mind
  spots(r) { return (this.alone && this.mind.only) || this.lunch.perches(r).concat(this.rides.spots(r)); }
  get alone() { return this.mind.alone; }
  // the wishes of this frame, the player's or its own
  move(r, dt, inp) { this.rides.step(dt, r); const o = this.mind.wish(r, dt, inp); this.lunch.alone = this.alone; if (o === inp && asked(inp)) this.inp = inp; else this.inp = null; return o; }
  moved(r, was) { if (this.inp) this.lessons.watch(r, this.inp, was); }
  call() { this.calls.fetch(); if (!this.s.on || !this.voice.call(this.rider)) return; this.crow.heard(this.rider); if (this.mind.will) this.mind.yield(this.rider.fl); this.mind.t = 0; this.lessons.did('call'); }
  begin() { if (this.game.state.sound) this.calls.fetch(); if (this.fame) this.lunch.wary = Math.max(this.lunch.wary, this.fame.wary); this.mind.reset(); this.mind.here = null; this.mind.next = undefined; }
  end() { this.begin(); this.lunch.alone = false; this.game.ui.root.classList.remove('is-own'); this.own = false; this.s.g.gape = 0; }
  update(dt, now) { this.mind.now = now; this.voice.step(dt); this.lessons.dress(); if (this.own !== this.alone) { this.own = this.alone; this.game.ui.root.classList.toggle('is-own', this.own); } }
  // on top of the pose of its flight
  bearing(g, dt) { bearing(this.mind, g, dt, this.rider.fl); this.rides.bearing(g); this.dance.bearing(g, dt); this.voice.bearing(g, this.rider.fl); }
}
