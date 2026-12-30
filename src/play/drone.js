// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A small camera drone that takes off from where the player stands, while the city lives on below. It flies level wherever the camera
// is tilted, as real ones do, glides to a stop when nobody steers, and goes through no wall, roof or bridge, and through no car, train,
// boat, person or lamp either (meets.js). The player waits on the spot and carries on from there. All of it loads with the first flight.
// It shares its flight and its way home with the photo mode.
import { Quad } from './quad.js';
import { Photo, cap, el } from './photo.js';
import { Aloft } from './aloft.js';
import { Meets } from './meets.js';
import { feel } from '../world/feel.js';
import { Rotors } from '../sound/rotors.js';
import { Battery, LOW } from './battery.js';
import './drone.css';

const START = 24, TILT = -.2, HURRY = 5,                    // m, radians and seconds: how high it goes by itself at the start, how far the camera then looks down, and how long that may take
  FIRST = 45000, AGAIN = 12000,                           // ms: how long the list of keys stays, on the first flight and later
  AHEAD = 90, SWING = 60;                                 // m and m/s: from high up you see what lies ahead, so the city lives around a place that far in front, and that place moves no faster

let rotors = null;                                        // its sound, one for all flights
const battery = new Battery();                            // and its battery, which charges between them
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Drone extends Photo {
  // why it can't take off yet, or nothing
  static empty() { const s = battery.wait; return s ? `The drone is charging, ready in ${s} second${s === 1 ? '' : 's'}` : ''; }
  camera(from, home, space, calm) { return new Quad(from, home, Object.assign(space, { wind: this.g.rider.wind, meets: new Meets(this.g, feel(this.g)) }), calm); }
  build() {
    const bar = this.bars = el(`<div class="photobars drone"><div class="photobar"><b data-d="v"></b><span data-d="h"></span><span data-d="at"></span><i class="cell" role="img"><u></u></i><button data-f="done">Come back${cap('V', 'B')}</button></div></div>`), of = (k) => bar.querySelector(`[data-d=${k}]`);
    this.signs = { v: of('v'), h: of('h'), at: of('at') }; this.cell = bar.querySelector('.cell'); battery.begin(); this.warned = battery.left < LOW; bar.querySelector('button').onclick = () => this.leave(); this.show(bar, this.riser(['Space', 'C']));
    this.g.city.high = true; this.flies = true; this.small = matchMedia('(pointer: coarse)').matches; this.rises = HURRY; this.told = 0; this.play(true); this.soul = Object.assign(Object.create(this.g.rider), { nobody: true, kin: true, sees: true, walk: false, air: false, v: 0, spec: { wide: 0 }, fl: null, a: this.f.a }); this.front = [0, 0]; this.follow(0); const { trees } = this.g; this.woods = new Aloft(trees, trees.reachU.value); rotors ||= new Rotors(this.g.sound); rotors.begin();
  }
  hello(touch, pad) { return `${pad ? 'B' : touch ? 'The green button' : 'V'} brings you back to where you are now`; }
  // What the keys, the thumbs or the controller do, on a list at the side as in an aircraft. It stays longer on the first flight
  tell(by, first) {
    this.g.ui.card(by(
      [[['W', 'A', 'S', 'D'], 'fly'], [['←', '→', 'Mouse'], 'look around'], [['E', 'Space'], 'go up'], [['Q', 'C'], 'go down'], [['Shift'], 'faster'], [['V'], 'come back']],
      [[['Left thumb'], 'fly'], [['Right thumb'], 'look around'], [['Arrows'], 'up, down and faster']],
      [[['Left stick'], 'fly'], [['Right stick'], 'look around'], [['RT', 'LT'], 'go up and down'], [['press left stick'], 'faster'], [['B'], 'come back']]), first ? FIRST : AGAIN);
  }
  // everything goes on all the time
  play(on) { const { sound, state } = this.g; this.live = on; if (state.sound) on ? sound.c?.resume() : sound.c?.suspend(); }
  as(f) { return f(); }
  // P and Esc pause as on the street, and the flight goes on from the same spot. The other keys end it, also out of a pause
  key(c) {
    if (this.back) return; const { ui, pause } = this.g; if (c === 'Escape' && ui.open) return ui.panel(null);
    if (c === 'KeyP' || c === 'Escape') pause(this.flies); else if (['KeyV', 'KeyF', 'KeyG', 'KeyB'].includes(c)) this.leave(); else if (!this.flies && ['Enter', 'Space', 'Pad'].includes(c)) pause(false);
  }
  leave() { if (!this.flies) this.g.pause(false); this.g.pause(false); }
  // The pause while it flies: the drone and the city stand still. main.js calls it, and shows the same line as on the street
  halt(on) { this.flies = !on; this.play(!on); this.lift = 0; this.awake(); this.g.ui.root.classList.remove('resting'); }
  get rests() { return !this.flies && !this.back && !this.frozen.busy; }      // nothing changes: fewer pictures will do, as in the pause on the street
  look(dx, dy) { if (this.flies) super.look(dx, dy); }

  // The city lives around a place below, further ahead the higher it flies
  follow(dt) {
    const { f, soul: m, front: o } = this, far = Math.min(AHEAD, f.high()), x = Math.cos(f.a) * far - o[0], y = Math.sin(f.a) * far - o[1], d = Math.hypot(x, y), k = d > 1e-6 ? Math.min(1, SWING * dt / d) : 0;
    o[0] += x * k; o[1] += y * k; m.x = f.x + o[0]; m.y = f.y + o[1]; m.z = f.z; m.a = f.a;
  }
  get me() { return this.soul; }
  get at() { return this.soul; }
  get close() { const { f } = this, r = this.g.rider; return Math.hypot(f.x - r.x, f.y - r.y) < 40; }
  lead() { return [this.f.v[0], this.f.v[1]]; }      // as an aircraft: what lies on the way is asked for in time

  step(dt) {
    if (this.back) return this.wait(dt); if (!this.flies) { if (this.frozen.light(dt, false, false, this.at)) this.frozen.scene(dt, this.me, [0, 0], this.at); return; } const w = this.wish(), { f } = this; w.up = clamp(w.up + this.held('Space') - this.held('KeyC'), -1, 1); this.lights(w.up);
    if (this.rises > 0) { this.rises = w.ahead || w.side || w.up || f.high() >= START - .3 ? 0 : this.rises - dt; if (this.rises) { w.up = clamp((START - f.high()) / 8, .2, 1); if (!w.tip) f.tip += (TILT - f.tip) * (1 - Math.exp(-dt / 1.1)); } }
    if (Object.values(w).some(Boolean)) this.awake(); f.step(dt, w); this.follow(dt); this.woods.on(this.small ? 'phone' : this.g.pace.name, dt); this.place(); this.run(dt); rotors.update(dt, f.v, f.spin[0], f.breeze, Math.abs(f.shove)); this.read(dt); this.still += dt; this.g.ui.root.classList.toggle('resting', this.still > 6); this.drain(dt);
  }
  // Near the end it says so, and once the battery is empty the view goes back to the player as it always does: nobody has to fly home. In a pause none of it is used
  drain(dt) {
    if (battery.use(dt, this.f.v, this.f.breeze)) return this.leave();
    if (battery.left < LOW && !this.warned) { this.warned = true; this.awake(); this.g.ui.hint('The battery is getting low. The drone comes back to you by itself', 5000); }
  }
  // the camera of the game, and the small map, whose arrow is the drone
  place() { super.place(); const { f, g } = this; g.map.mini(g.ui.miniCv, f.x, f.y, f.a); }
  // the buttons on screen show which keys are held
  lights(up) { const [rise, sink] = this.rise.children; rise.classList.toggle('held', up > 0); sink.classList.toggle('held', up < 0); }
  end() { battery.end(); this.g.city.high = false; this.woods.off(); rotors.end(); super.end(); if (battery.flat) this.g.ui.hint(`The battery is empty, so you are back. The drone charges for ${battery.wait} seconds`, 5000); return null; }
  // how fast, how high and where
  read(dt) {
    if ((this.told -= dt) > 0) return; this.told = .2; const { f, signs: s, g } = this, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    if (g.ui.open === 'sky' && g.state.cycle) g.ui.tick?.();      // the street's clock display rests during a flight
    const v = Math.hypot(...f.v) * 3.6; set(s.v, `${v < 3 ? 0 : Math.round(v)} km/h`);      // rocking in the wind is not flying
    set(s.h, `${Math.round(f.high())} m high`); set(s.at, g.hood(f.x, f.y));
    const full = Math.ceil(battery.left * 20) * 5; if (full !== this.full) { this.full = full; this.cell.style.setProperty('--full', full / 100); this.cell.classList.toggle('low', battery.left < LOW); this.cell.ariaLabel = `Battery ${full} percent`; }
  }
}
