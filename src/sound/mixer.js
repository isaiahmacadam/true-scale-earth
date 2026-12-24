// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The one mix that everything in the city shares. Anyone can play a sound at a place:
//
//   sound.play('ship-horn', { x, y, z })                 once. x, y, z are city metres; vx, vy if it moves, wait if it comes later
//   const v = sound.voice('skytrain', { x, y, z })       a sound that goes on
//   v.set(x, y, z, { gain: .6, rate: 1.1 })              every frame: where it is now, how loud (0 to 1), how fast it runs
//   v.stop()                                             when it is gone
//   sound.musician({ x, y, z })                          someone who plays the guitar there, see music.js
//   sound.learn('foghorn', { ...recipe })                a sound of your own, written like those in recipes.js
//
// It can be called at any time, also before the player has tapped. Direction, distance, buildings in between, bridges, the
// change of pitch when something passes, and the volume settings are done here. Only the loudest few are really played.
import { RATE, cook } from './kitchen.js';

const SPEED = 343, SLOTS = { laptop: 14, phone: 8 }, OPEN = 19000, SILENT = .0006;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const VARIANTS = 4;                                      // single sounds come in a few versions, so that no two gulls in a row are the same

// How loud something is at a distance, 0 to 1: full up to `near`, then falling as in open air, and gone at `reach`.
export function fade(d, near = 5, reach = 200) { if (d >= reach) return 0; const e = d / reach; return near / Math.max(near, d) * (1 - e * e) ** 2; }
// How much treble gets through: air takes it away over distance, walls and bridges much more.
export const treble = (d, hidden) => clamp(OPEN / (1 + d / 160), 350, OPEN) * (1 - .93 * hidden);
// Left and right for a listener who looks along `a` (radians, counter-clockwise from east): -1 left to 1 right, and whether it is behind.
export function side(ear, x, y, out) { const dx = x - ear.x, dy = y - ear.y, l = Math.hypot(dx, dy) || 1, c = Math.cos(ear.a), s = Math.sin(ear.a); out.pan = (dx * s - dy * c) / l * Math.min(1, l / 4) * .85; out.back = Math.max(0, -(dx * c + dy * s) / l) * Math.min(1, l / 4); return out; }

const S = { pan: 0, back: 0 };
// A running target keeps converging on its own, including between frames.
const targets = new WeakMap();

class Voice {
  constructor(mixer, name, at, loop) { this.m = mixer; this.name = name; this.r = null; this.loop = loop; this.x = at.x; this.y = at.y; this.z = at.z ?? 0; this.vx = at.vx || 0; this.vy = at.vy || 0; this.gain = at.gain ?? 1; this.rate = at.rate ?? 1; this.bus = at.bus; this.loud = 0; this.hidden = 0; this.look = loop ? Math.random() * .3 : 0; this.last = null; this.shift = 1; this.node = null; this.dead = false; }
  set(x, y, z, { gain, rate } = {}) { this.x = x; this.y = y; this.z = z ?? this.z; if (gain !== undefined) this.gain = gain; if (rate !== undefined) this.rate = rate; return this; }
  stop() { this.dead = true; }
}

// Quiet is the default. Keep continuous ambience and unconvincing calls out until auditioned. Use ?hear=gull,crow or ?hear=all to listen.
export const RESTING = new Set(['breeze', 'leaves', 'needles', 'hum', 'lap', 'surf', 'crowd', 'cafe', 'bar', 'cafe-talk', 'guitar', 'cuckoo', 'peep', 'ting', 'gull', 'gull-long', 'crow', 'dog', 'dog-small', 'creak', 'drip', 'song', 'chirp', 'door-bell', 'back-up', 'train-leaves', 'ball-hit',
  'gull-flap', 'gull-snatch', 'gull-gulp', 'gull-brag', 'gull-shoo', 'gull-feet',
  'tyre-stone', 'tyre-boards', 'freewheel', 'motor']);

export class Mixer {
  constructor() {
    this.on = true; this.c = null; this.volume = { all: 1, ride: 1, city: 1, nature: 1 }; this.voices = []; this.players = []; this.beds = new Map(); this.buffers = new Map(); this.asked = new Set(); this.variants = new Map(); this.own = {}; this.table = {}; this.ear = { x: 0, y: 0, z: 0, a: 0 };
    this.woken = new Set(new URLSearchParams(globalThis.location?.search).get('hear')?.split(','));
    this.phone = !!globalThis.matchMedia?.('(pointer: coarse)').matches; this.slots = this.phone ? SLOTS.phone : SLOTS.laptop; this.tick = 0; this.cover = 0; this.echo = 0;
  }
  asleep() { return !this.c || (this.c.state !== 'running' && !this.c.startRendering); }          // a test records from a context that stands still between steps
  rests(name) { return RESTING.has(name) && !this.woken.has(name) && !this.woken.has('all'); }
  recipe(name) { return this.rests(name) ? undefined : this.own[name] || this.table[name]; }
  learn(name, recipe) { this.own[name] = recipe; }

  // Builds the mix in a context: the browser's own, or one that a test records from.
  open(c) {
    this.c = c; this.reflections = this.wet = null; this.echo = this.cover = 0; this.buffers.clear(); this.asked.clear(); this.beds.clear(); for (const v of this.voices) v.node = null; this.voices = this.voices.filter((v) => v.loop);
    const gain = (v, to = null) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    // everything → volume → a limiter that catches sudden peaks → the loudspeaker
    const guard = c.createDynamicsCompressor(); guard.threshold.value = -9; guard.knee.value = 6; guard.ratio.value = 12; guard.attack.value = .004; guard.release.value = .22; guard.connect(c.destination); this.end = guard;   // `end` is what really goes out, for measuring
    let into = guard;
    if (this.phone) { const low = c.createBiquadFilter(), high = c.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 170; high.type = 'peaking'; high.frequency.value = 1400; high.Q.value = .5; high.gain.value = 3; low.connect(high).connect(gain(1.1, guard)); into = low; }   // a phone can't play the deep half, so it gets more of the middle
    this.all = gain(0, into); this.level(1.2);
    this.bus = {}; this.dull = {}; for (const k of ['ride', 'city', 'nature']) { const g = gain(this.volume[k] ** 1.6), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = OPEN; f.Q.value = .4; g.connect(f).connect(this.all); this.bus[k] = g; this.dull[k] = f; }
    // The piano already has its own decay. Leave room between notes, especially in the recording.
    this.bus.music = gain(0, this.all);
    this.out = this.bus.ride; this.signs = gain(1, this.all);              // `out` is where the player's own vehicle plays, `signs` is for chimes and warnings
    if (!this.phone) {                                     // the short echo under a bridge and between tall buildings
      const e = c.createConvolver(), n = Math.round(c.sampleRate * .9), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate; l += (Math.random() * 2 - 1 - l) * .35; d[i] = l * Math.exp(-t * 6.5) * Math.min(1, t / .012); } } e.buffer = b; this.wet = gain(0, e); e.connect(gain(.6, this.all)); this.bus.ride.connect(this.wet); this.bus.city.connect(this.wet);
    }
    const n = c.sampleRate * 3 | 0, m = c.sampleRate * .25 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), w = new Float32Array(n + m); let l = 0; for (let i = 0; i < w.length; i++) { const v = Math.random() * 2 - 1; l = l * .96 + v * .04; w[i] = v * .35 + l * 2.2; } for (let i = 0; i < n; i++) { const t = i / m * Math.PI / 2; d[i] = i < m ? w[i] * Math.sin(t) + w[n + i] * Math.cos(t) : w[i]; } this.hiss = b;   // plain noise for whoever makes a sound out of it, such as the seaplane's engine
  }
  level(slow = .1) { this.to(this.all?.gain, this.on ? 1.35 * this.volume.all ** 1.6 : 0, slow); }
  to(p, v, slow = .1) { if (p && targets.get(p) !== v) { targets.set(p, v); p.setTargetAtTime(v, this.c.currentTime, slow); } }
  // which: all, ride, city or nature; v: 0 to 1
  setVolume(which, v) { this.volume[which] = clamp(+v || 0, 0, 1); if (!this.c) return; if (which === 'all') this.level(); else this.to(this.bus[which].gain, this.volume[which] ** 1.6, .1); }

  // what the worker sends: first the list of all sounds, then samples
  served({ table, key, d }) { if (table) this.table = table; else this.keep(key, d); }

  // the finished samples, or null while they are being made
  buffer(name, variant = 0) {
    const key = `${name}/${variant}`, b = this.buffers.get(key); if (b || this.asked.has(key)) return b || null; const r = this.recipe(name); if (!r) return null; this.asked.add(key);
    if (this.own[name]) this.keep(key, cook(name, r, variant)); else this.kitchen?.postMessage({ key, name, variant }); return this.buffers.get(key) || null;
  }
  keep(key, d) { if (!this.c || !this.asked.has(key)) return; const b = this.c.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); this.buffers.set(key, b); }

  // One note of an instrument whose sounds are called kind-midi: `at` when, `len` how long the finger stays, g 0 to 1 how strong.
  // The nearest sound there is gets tuned to the note. sample() says whether it is there yet, and asks for it if not.
  sample(kind, m) { const all = this.keys?.[kind] || Object.keys(this.table).filter((k) => k.startsWith(`${kind}-`)).map((k) => +k.slice(kind.length + 1)); if (!all.length) return null; (this.keys ||= {})[kind] = all; let best = all[0]; for (const k of all) if (Math.abs(k - m) < Math.abs(best - m)) best = k; const b = this.buffer(`${kind}-${best}`); return b && [b, 2 ** ((m - best) / 12), this.recipe(`${kind}-${best}`)]; }
  note(kind, m, at, len, g, out) {
    const [b, rate, r] = this.sample(kind, m) || []; if (!b) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), slow = r.loop; s.buffer = b; s.loop = !!slow; s.playbackRate.value = rate; f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = Math.min(OPEN / 2, 900 + g * g * 7000); a.gain.setValueAtTime(slow ? 0 : g, at); if (slow) a.gain.setTargetAtTime(g, at, 1.1);
    a.gain.setTargetAtTime(0, at + len, slow ? 1.2 : .12); s.connect(f).connect(a).connect(out); s.start(at, slow ? Math.random() * b.duration : 0); s.stop(at + len + (slow ? 7 : .8)); s.onended = () => a.disconnect();
  }

  voice(name, at) { const v = new Voice(this, name, at, true); this.voices.push(v); return v; }
  play(name, at) {
    const r = this.recipe(name); if (!r || this.asleep()) return null;
    const v = new Voice(this, name, at, false), d = this.away(v); v.r = r; if (d >= (v.r.reach || 200)) return null;
    v.variant = Math.random() * VARIANTS | 0;
    if (v.variant === this.variants.get(name)) v.variant = (v.variant + 1) % VARIANTS;
    this.variants.set(name, v.variant);
    v.at = this.c.currentTime + Math.min(12, d / SPEED) + (at.wait || 0); this.buffer(name, v.variant); this.voices.push(v); return v;             // far things are heard later, as in real life
  }
  // a sound that is all around you rather than at a place: rain, wind, the hum of the city
  bed(name, gain, { rate = 1, slow = .4, pan = 0, cut = OPEN } = {}) {
    let b = this.beds.get(name); if (!b) { if (gain < .004) return; const buf = this.buffer(name); if (!buf) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = cut; g.gain.value = 0; p.pan.value = pan; s.playbackRate.value = rate; s.connect(f).connect(g).connect(p).connect(this.bus[this.recipe(name).bus]); s.start(0, Math.random() * buf.duration); this.beds.set(name, b = { s, f, g, p, quiet: 0 }); }
    if (gain < .004) { this.to(b.g.gain, 0, slow); if (!b.quiet) b.quiet = this.c.currentTime + slow * 8 + .1; else if (this.c.currentTime > b.quiet) { b.s.stop(); b.p.disconnect(); this.beds.delete(name); } return; }
    b.quiet = 0; b.want = gain; this.to(b.g.gain, gain, slow); this.to(b.s.playbackRate, rate, .08); this.to(b.p.pan, pan, .3); this.to(b.f.frequency, cut, .2);
  }

  away(v) { return Math.hypot(v.x - this.ear.x, v.y - this.ear.y, v.z - this.ear.z); }
  // Is something in between? 0 free, 1 fully hidden. The game puts the real answer here.
  between() { return 0; }

  // Fifteen times a second: where everything is, what is loudest, and what is really played.
  mix(dt) {
    this.tick += dt; if (this.tick < 1 / 15) return; const step = this.tick, t = this.c.currentTime; this.tick = 0; const list = this.voices;
    for (const v of list) {
      // Scheduled sounds and expired tails must not steal a channel from a sound we can hear now.
      if (!v.loop) {
        // A late footfall is worse than missing one. Give longer city sounds more time on a cold worker.
        if (v.node ? t > v.node.end : t > v.at + (v.r.bus === 'ride' ? .35 : 2)) v.dead = true;
        if (v.dead || t < v.at) { v.loud = v.rank = 0; continue; }
      }
      if (!v.loop && (v.vx || v.vy) && v.node) { v.x += v.vx * step; v.y += v.vy * step; } const d = this.away(v), r = v.r ||= this.recipe(v.name); v.d = d; if (!r) { v.loud = v.rank = 0; continue; } if (v.loop) { if (v.last !== null) { const u = (d - v.last) / step, k = Math.abs(u) > 140 ? 1 : SPEED / (SPEED + u); v.shift += (clamp(k, .75, 1.35) - v.shift) * Math.min(1, step * 5); } v.last = d; }
      const plain = v.dead ? 0 : v.gain * fade(d, r.near, r.reach); if (plain > (v.loop ? SILENT : 0) && (v.look -= step) <= 0) { v.look = .3; v.want = this.between(this.ear, v); if (!v.node) v.hidden = v.want; } v.hidden += ((v.want || 0) - v.hidden) * Math.min(1, step * 5); v.loud = plain * (1 - .72 * v.hidden) * 10 ** ((r.level ?? -26) / 20); v.rank = v.loud * (1 + (r.keep || 0) * 3) * (v.node ? 1.25 : 1);     // what plays already gives way only to something clearly louder
    }
    list.sort((a, b) => b.rank - a.rank); let n = 0;
    for (const v of list) {
      if (v.dead || (!v.loop && t < v.at)) continue;
      if (v.loud <= SILENT * .05 || n >= this.slots) {
        if (v.node) this.cut(v);
        if (!v.loop) v.dead = true;
        continue;
      }
      if (!v.node) { const b = v.r.live || this.buffer(v.name, v.loop ? 0 : v.variant); if (!b) continue; this.wire(v, b); }
      n++; const q = v.node; side(this.ear, v.x, v.y, S);
      this.to(q.g.gain, v.gain * fade(v.d, v.r.near, v.r.reach) * (1 - .72 * v.hidden), .07); this.to(q.p.pan, S.pan, .06); this.to(q.f.frequency, treble(v.d, v.hidden) * (1 - .45 * S.back), .08); if (v.loop && !v.r.live) this.to(q.s.playbackRate, clamp(v.rate * v.shift, .25, 4), .07);
    }
    if (list.some((v) => v.dead)) this.voices = list.filter((v) => { if (v.dead && v.node) this.cut(v); return !v.dead; });
    const atrium = this.around?.atrium;
    if (atrium || this.reflections) this.hall(atrium, t);
    // under a bridge or a roof the open city sounds duller, and your own sounds come back from the walls
    this.to(this.dull.nature.frequency, OPEN * (1 - .8 * this.cover), .25); this.to(this.dull.city.frequency, OPEN * (1 - (atrium ? .91 : .7) * this.cover), .25); if (this.wet) this.to(this.wet.gain, this.echo, .3);
  }
  // Two soft early reflections off the atrium walls, even on phones without the long reverb.
  // Only the rider feeds these. Outside sounds stay behind the glass and the piano keeps its own space.
  hall(inside, t) {
    let h = this.reflections;
    if (!h && inside) {
      const c = this.c, send = c.createGain(), low = c.createBiquadFilter();
      send.gain.value = 0; low.frequency.value = 4100; low.Q.value = .5;
      this.bus.ride.connect(send).connect(low);
      for (const [seconds, side, level] of [[.029, -.58, .29], [.053, .53, .21]]) {
        const delay = c.createDelay(.06), pan = c.createStereoPanner(), g = c.createGain();
        delay.delayTime.value = seconds; pan.pan.value = side; g.gain.value = level;
        low.connect(delay).connect(pan).connect(g).connect(this.all);
        if (this.wet) g.connect(this.wet);
      }
      h = this.reflections = { send };
    }
    if (!h) return;
    this.to(h.send.gain, inside ? 1 : 0, .16);
    if (inside) h.last = t;
    else if (t - h.last > 1.5) {
      this.bus.ride.disconnect(h.send); h.send.disconnect(); this.reflections = null;
    }
  }
  wire(v, b) {
    const c = this.c, t = c.currentTime, live = v.r.live, s = live ? c.createGain() : c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); if (!live) { s.buffer = b; s.loop = v.loop; s.playbackRate.value = clamp(v.rate, .25, 4); } f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = treble(v.d, v.hidden); side(this.ear, v.x, v.y, S); p.pan.value = S.pan; g.gain.value = v.loop ? 0 : v.gain * fade(v.d, v.r.near, v.r.reach) * (1 - .72 * v.hidden);
    s.connect(f).connect(g).connect(p).connect(this.bus[v.bus || v.r.bus] || this.bus.city); if (!live) s.start(t, v.loop ? Math.random() * b.duration : 0); v.node = { s, f, g, p, end: t + b.duration / v.rate + .1 };
  }
  cut(v, slow = .08) { const q = v.node; if (!q) return; v.node = null; if (v.r.live) { this.to(q.g.gain, 0, slow || .01); setTimeout(() => q.p.disconnect(), 900); return; } if (slow) { this.to(q.g.gain, 0, slow); q.s.stop(this.c.currentTime + slow * 7); } else q.s.stop(); q.s.onended = () => q.p.disconnect(); }
}
