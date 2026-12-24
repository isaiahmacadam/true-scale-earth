// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sound of the game: you, your vehicle and the signals. Where you are is in sound/around.js, the shared mix in
// sound/mixer.js, and what everything is made of in sound/recipes.js. It starts with the first tap, because phones allow no sound before.
import CookWorker from '../sound/cook.worker.js?worker';
import { Mixer, RESTING, side } from '../sound/mixer.js';
import { cook } from '../sound/kitchen.js';
import { Musician, Quietly } from '../sound/music.js';
import { Unlock, apple } from '../sound/unlock.js';

const KINDS = { 4: 'bus', 7: 'bus' }, HEAR = 6;   // kinds of vehicle that don't sound like a car; how many of them you hear one by one
const wide = (v) => .62 + v * .115;                       // metres from step to step at a speed in m/s

export class Sound extends Mixer {
  music = new Quietly(this);                               // music.on switches it off
  // Best called from inside a tap: without one a phone keeps the sound waiting.
  start() {
    if (!this.c) { if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* an older browser */ } const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; this.cook(); const c = new C(); c.onstatechange = () => { if (c !== this.c) return; const runs = c.state === 'running' && this.on; if (runs && !this.greeted) this.chime(); if (runs) this.media?.play(); else this.media?.rest(); }; this.open(c); this.parts(); }
    if (apple() && this.on) (this.media ||= new Unlock()).play(); if (this.c.state !== 'running') this.c.resume()?.catch?.(() => {});
  }
  // the worker makes the sounds; where it can't start, the game makes them itself
  cook() {
    if (this.kitchen) return; const own = () => { if (Object.keys(this.table).length) return; import('../sound/recipes.js').then(({ RECIPES }) => { this.kitchen = { postMessage: ({ key, name, variant }) => setTimeout(() => this.served({ key, d: cook(name, RECIPES[name], variant) })) }; this.asked.clear(); this.table = RECIPES; }); };
    try { this.kitchen = new CookWorker(); this.kitchen.onmessage = ({ data }) => this.served(data); this.kitchen.onerror = own; } catch { this.kitchen = {}; own(); } setTimeout(own, 8000);
  }
  // Can it be heard? A phone's sound can say "running" and stand still, after a call for example, so this looks at its clock.
  get alive() { return !!this.c && this.c.state === 'running' && this.on && performance.now() - (this.ticked || 0) < 700; }
  // what is always there and only changes in pitch and strength: the wind in your ears and the motor
  parts() {
    const c = this.c, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = true; s.start(0, Math.random() * 2); k.type = 'bandpass'; k.frequency.value = 420; k.Q.value = .5; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); this.wind = { k, g };
    const low = c.createBiquadFilter(), m = c.createGain(); low.type = 'lowpass'; low.frequency.value = 1500; m.gain.value = 0; low.connect(m).connect(this.out); this.motor = { m, o: [['triangle', 1, .6], ['sine', 2.02, .35]].map(([type, r, a]) => { const o = c.createOscillator(), q = c.createGain(); o.type = type; q.gain.value = a; o.connect(q).connect(low); o.start(); return [o, r]; }) };
  }
  // Called on every tap. A context that stays silent after three of them is given up for a new one, which an iPhone sometimes needs after a call.
  wake() {
    if (!this.c) return this.start(); const now = performance.now(), stuck = this.c.state === 'running' && now - (this.looked || 0) < 400 && now - (this.ticked || 0) > 2500; if (this.c.state === 'running' && !stuck) { this.deaf = 0; if (this.media && this.on) this.media.play(); return; }
    if (now - (this.tried || 0) > 700) this.deaf = (this.deaf || 0) + 1; this.tried = now; if (this.deaf > 3 || stuck) { this.deaf = 0; this.c.close?.().catch?.(() => {}); this.c = null; this.ticked = now; this.age++; } this.start();
  }
  set(on) { this.on = on; if (!on) this.media?.rest(); if (this.c) this.level(); }

  // me: { x, y, z, v, a, walk, fly, air, drive, dist, kind }; ear: where the camera is and looks; w: hour, day, weather, see Around
  update(dt, me, ear, w) {
    if (this.c) { this.looked = performance.now(); if (this.c.currentTime !== this.last) { this.last = this.c.currentTime; this.ticked = this.looked; } } if (this.asleep()) return; Object.assign(this.ear, ear); this.around?.update(dt, me, w); const v = me.fly ? 0 : Math.abs(me.v), s = Math.min(1.8, v / 16);
    this.gust = (this.gust || 1) + (Math.random() - .5) * dt * 2.5 + (1 - (this.gust || 1)) * dt; this.to(this.wind.g.gain, Math.min(.12, s * s * .08 / (1 + s * .5) * this.gust), .12); this.to(this.wind.k.frequency, 300 + s * 560, .12);
    const roll = !me.walk && !me.fly, scooter = me.kind === 'scooter', hum = roll ? Math.min(1, v / 2) * (me.drive * .8 + .2 * scooter) : 0; this.to(this.motor.m.gain, hum * (scooter ? .014 : .008), .1); for (const [o, r] of this.motor.o) this.to(o.frequency, (scooter ? 70 + v * 30 : 95 + v * 24) * r, .08);
    this.bed('freewheel', roll && !scooter && !me.air && v > 1 && !(me.drive > 0) ? .8 : 0, { slow: .05, rate: Math.min(3.5, Math.max(.3, v / 5)) });
    if (me.walk && !me.air) { if (this.stepped === undefined || me.dist < this.stepped) this.stepped = me.dist; if (me.dist - this.stepped > wide(v) && v > .3) { this.stepped = me.dist; this.foot(me.x, me.y, me.z, v, 1); } } else this.stepped = me.dist;
    this.mix(dt); for (const m of this.players) m.step(dt); this.music.step(dt, !w.playing ? w.calm ? 'title' : null : me.fly ? me.up ? 'air' : null : v < .6 && this.around?.overSea(ear) ? 'sea' : null, me.fly ? 1.5 : 1);
  }
  foot(x, y, z, v, gain) { const g = this.around?.under || 'asphalt'; this.play(`step-${g === 'asphalt' ? 'stone' : g}`, { x, y, z, bus: gain < 1 ? 'city' : undefined, gain: gain * Math.min(1, .55 + v * .08), rate: .92 + Math.random() * .16 }); }

  // The traffic hands over its cars every frame; the nearest ones are heard one by one, the rest is part of the city's hum.
  traffic(cars, time) {
    this.clock = time; if (!this.c) return; const e = this.ear, near = this.nearCars ||= []; if ((this.carT = (this.carT || 0) - 1) <= 0) { this.carT = 12; near.length = 0; for (const c of cars) { const d = Math.hypot(c.x - e.x, c.y - e.y); if (d < 160) near.push([d, c]); } near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, this.phone ? HEAR / 2 : HEAR); }
    const live = this.cars ||= new Map(); for (const [id, v] of live) if (!near.some((n) => n[1].id === id)) { v.stop(); live.delete(id); }
    for (const [, c] of near) { let v = live.get(c.id); if (!v) live.set(c.id, v = this.voice(KINDS[c.kind] || 'car', { x: c.x, y: c.y, z: c.z, gain: 0 })); const s = Math.min(1, c.v / 14); if (KINDS[c.kind] && c.v < .4 && v.was >= .4 && time > (v.aired || 0)) { v.aired = time + 6; this.play('air-brake', { x: c.x, y: c.y, z: c.z + .5, gain: .7 }); } v.was = c.v; v.set(c.x, c.y, c.z + .5, { gain: s < .08 ? 0 : s * .5, rate: .72 + s * .45 }); }
  }
  musician(at) { const m = new Musician(this, at); this.players.push(m); return m; }
  // A wave that somebody draws breaks at x, y: { x, y, size, up, back, dx, dy }, see Around.wave. The city's own waves then stop.
  wave(o) { if (!this.around || this.asleep()) return; this.around.drawn = this.around.now; this.around.wave(o); }
  // people nearby: a murmur without words, and now and then a dog. Their steps are not heard: only your own are.
  crowd(p, _, dogs) {
    if (!this.c || !p) return; if (dogs?.length && this.c.currentTime > (this.barked || 0)) { this.barked = this.c.currentTime + 14 + Math.random() * 40; const d = dogs[Math.random() * dogs.length | 0]; if (Math.hypot(d.x - this.ear.x, d.y - this.ear.y) < 90) this.play(d.size < .75 ? 'dog-small' : 'dog', { x: d.x, y: d.y, z: d.z + .5, gain: .5 + Math.random() * .4 }); }
    const v = this.talk ||= this.voice('crowd', { x: p.x, y: p.y, gain: 0 }); v.set(p.x, p.y, this.ear.z, { gain: Math.min(1, p.near * (.25 + Math.min(1, (p.chatting || 0) / 6) * .75)) });
  }

  land(v) { if (!this.c || v < .8 || RESTING.has('land')) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), a = Math.min(.5, v * .09); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .12); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g).connect(this.out); o.start(t); o.stop(t + .22); }
  splash(hard = 1) {
    if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; k.type = 'lowpass'; k.frequency.setValueAtTime(3800, t); k.frequency.exponentialRampToValueAtTime(260, t + .9);
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.2 + .5 * hard, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); s.connect(k).connect(g).connect(this.out); s.start(t); s.stop(t + 1.2);
  }
  bell() { if (!this.c) return; const c = this.c, t = c.currentTime; for (const [d, f] of [[0, 2093], [.14, 2093]]) for (const [m, a] of [[1, .16], [2.76, .07], [5.4, .03]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(a, t + d + .004); g.gain.exponentialRampToValueAtTime(.0004, t + d + 1.1 / m ** .5); o.connect(g).connect(this.signs); o.start(t + d); o.stop(t + d + 1.3); } }
  // a steam whistle: a breathy tone a little out of tune, with a hiss of steam around it; `at` is where it stands
  whistle(f, len = .5, near = 1, at = null) {
    if (!this.c) return; const c = this.c, t = c.currentTime, out = c.createGain(), end = t + len; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(near * .5, t + .05); out.gain.setValueAtTime(near * .5, end - .08); out.gain.exponentialRampToValueAtTime(.0004, end + .12); const p = c.createStereoPanner(); p.pan.value = at ? side(this.ear, at.x, at.y, {}).pan : 0; out.connect(p).connect(this.bus.city);
    for (const [m, a] of [[2, .30], [2.012, .16], [4.02, .07], [6.05, .025]]) { const o = c.createOscillator(), g = c.createGain(); o.type = m < 3 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * m * .955, t); o.frequency.linearRampToValueAtTime(f * m, t + .09); o.frequency.linearRampToValueAtTime(f * m * .988, end + .1); g.gain.value = a; o.connect(g).connect(out); o.start(t); o.stop(end + .15); }
    for (const [type, k, q, a] of [['bandpass', f * 2, 9, 1.1], ['highpass', 3200, .4, .16]]) { const n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.hiss; b.type = type; b.frequency.value = k; b.Q.value = q; g.gain.value = a; n.connect(b).connect(g).connect(out); n.start(t, Math.random()); n.stop(end + .15); }
  }
  // two soft notes: something is in the way
  warn() { if (!this.c) return; const c = this.c, t = c.currentTime; for (const d of [0, .16]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 740; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.07, t + d + .015); g.gain.exponentialRampToValueAtTime(.0004, t + d + .14); o.connect(g).connect(this.signs); o.start(t + d); o.stop(t + d + .16); } }
  chime() { if (!this.c) return; this.greeted = true; const c = this.c, t = c.currentTime; [523.25, 659.25, 783.99].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .09); g.gain.linearRampToValueAtTime(.09, t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0004, t + i * .09 + 1.2); o.connect(g).connect(this.signs); o.start(t + i * .09); o.stop(t + i * .09 + 1.3); }); }
}
