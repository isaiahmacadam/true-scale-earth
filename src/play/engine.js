// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The engine of the seaplane, the rotor and turbine of the helicopter, and the water under the floats, made from the same hiss as the wind. Starts with the sound of the game.
export class Engine {
  constructor(sound) { this.s = sound; }
  build() {
    const c = this.s.c, out = c.createGain(); out.gain.value = 0; out.connect(this.s.out); const low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420; low.connect(out); this.osc = [['sawtooth', 1, .5], ['triangle', 2.01, .35], ['sine', .5, .5]].map(([type, k, a]) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = a; o.connect(g).connect(low); o.start(); return [o, k]; });
    const noise = (type, f, q) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.s.hiss; s.loop = true; s.start(0, Math.random() * 2); k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k).connect(g).connect(this.s.out); return { k, g }; }; this.rush = noise('bandpass', 700, .5); this.water = noise('lowpass', 900, .5); this.grind = noise('bandpass', 1900, 1.6); this.rumble = noise('lowpass', 240, .7); this.out = out; this.low = low;
    // the helicopter: every blade that comes past is a soft beat of air, with the thin whine of a turbine above it
    const beat = c.createOscillator(), depth = c.createGain(); beat.type = 'sine'; beat.start(); depth.gain.value = 0; this.chop = noise('lowpass', 420, .8); beat.connect(depth).connect(this.chop.g.gain); this.beat = beat; this.depth = depth; this.whine = ['triangle', 'sine'].map((type, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(this.s.out); o.start(); return [o, g, i ? 1.503 : 1]; });
  }
  // power 0..1, speed in m/s, on the water or not, heard from inside or outside; shake: how close to letting go a wing is that
  // is too slow, scrape: how hard the floats scrape over the ground, both 0..1. heli: rotor and turbine instead of a propeller;
  // lift: how much the rotor carries, in weights, and hard: how steeply it turns, which makes the blades slap
  update(on, power = 0, v = 0, wet = false, inside = false, { shake = 0, gust = 0, scrape = 0, soft = false, heli = false, lift = 1, hard = 0 } = {}) {
    if (!this.s.c || (!on && !this.running)) return; this.running = on;
    if (this.out?.context !== this.s.c) this.build();
    const t = this.s.c.currentTime, set = (p, x) => this.s.to(p, x, .15), f = heli ? 20 + power * 26 : 52 + power * 58 + v * .16;
    // Pull the machinery back gently under the piano. Gusts, ground contact and stall warnings stay clear.
    const room = 1 - .32 * this.s.music.level ** 2;
    { const h = on && heli ? Math.min(1, power) : 0, in_ = room * (inside ? .75 : 1); set(this.beat.frequency, 3 + h * 20); set(this.chop.k.frequency, 260 + h * 240 + hard * 420); set(this.chop.g.gain, h * h * (.10 + .05 * lift + .07 * hard) * in_); set(this.depth.gain, h * h * (.08 + .04 * lift + .09 * hard) * in_); for (const [o, g, k] of this.whine) { set(o.frequency, (180 + h * 640) * k); set(g.gain, h * .007 * in_); } }
    set(this.out.gain, on ? (heli ? .02 + power * .03 : .035 + power * .085) * (inside ? .8 : 1) * room : 0); for (const [o, k] of this.osc) set(o.frequency, f * k * (1 - .05 * shake)); set(this.low.frequency, (inside ? 260 : 380) + power * 620); set(this.rush.g.gain, on ? Math.min(.16, (v / 72) ** 2 * .2) * (1 - .5 * shake) + shake * .05 + gust * (.05 + .03 * Math.sin(t * 2.3)) : 0); set(this.rush.k.frequency, 420 + v * 9 - shake * 260 + gust * 180); set(this.water.g.gain, on && wet ? Math.min(.3, Math.abs(v) / 26 * .3) : 0); set(this.grind.g.gain, on ? scrape * (soft ? .05 : .22) * (.88 + .12 * Math.sin(t * 2.9)) : 0); set(this.grind.k.frequency, 1300 + Math.min(1, Math.abs(v) / 30) * 1500); set(this.rumble.g.gain, on ? scrape * .5 : 0);
  }
}
