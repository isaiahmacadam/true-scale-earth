// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A mind of its own. Whoever plays the gull and lets go of everything sees it glide on; after a while there is a wing beat more, a
// glance to a side, a faint turn; then it looks at what goes on below and bends towards it; and in the end it goes about its own
// business: takes somebody's lunch, eats it on a lamp, preens, naps, swims, bothers pigeons. There is no moment at which that begins:
// `will` grows from 0 to 1, and everything it does by itself is as strong as that. Any wish of the player's ends it in the same frame.
//
// It has no rules of its own for flying: it hands the same wishes to wings.js as a player's hands would. So it can do nothing that
// a player couldn't, and nobody is safer or less safe from it. What it does is in DEEDS; a deed is a step() that sets the wishes for
// this frame and says true when it is over.
const { cos, sin, hypot, min, max, abs, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const SOFT = 10, FREE = 75;      // s without a wish: the first small movements, and when it has a day of its own
const BOLD = .72, ROUND = 170;          // how much will it takes to do something about what it sees; m it stays from where it was left
const NONE = Object.freeze({ go: 0, turn: 0, hop: false, fast: false, sharp: false, glance: [0, 0] });

// is there any wish? Looking to a side is none: you may look around while it lives its life
export const asked = (inp) => !!(inp.go || inp.turn || inp.hop || inp.fast || inp.stick || inp.glance?.[1]);

export class Mind {
  // lunch: play/lunch.js. pigeons(): flocks on the ground. more: further deeds, see DEEDS
  constructor({ lunch, pigeons = () => [], more = {}, seed = 7 }) { Object.assign(this, { lunch, pigeons, seed, deeds: { ...DEEDS, ...more } }); this.now = {}; this.reset(); }
  rnd = (a = 1, b) => { this.seed = (this.seed * 16807) % 2147483647; const v = this.seed / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
  pick(l) { return l[Math.floor(this.rnd() * l.length)]; }
  reset() { this.t = 0; this.will = 0; this.deed = null; this.last = []; this.calm = null; this.mood = { act: '', t: 0 }; this.sway = this.rnd(9); this.over = 0; this.look = null; this.only = undefined; }
  // it does as it likes: what it takes now is its own affair, and no points for anybody
  get alone() { return this.will >= BOLD; }

  // the wishes for this frame: the player's, or its own
  wish(r, dt, inp) {
    const f = r.fl; if (!f?.bird) return inp; if (asked(inp)) { if (this.will) this.yield(f); return inp; }
    this.t += dt; this.will = smooth(SOFT, FREE, this.t); if (!this.will) return inp;
    if (!this.here || this.t - dt <= SOFT) this.here = [r.x, r.y]; const o = this.o = { ...NONE, glance: [inp.glance?.[0] || 0, 0] }; this.dt = dt; this.sway += dt;
    if (this.alone) this.live(r, f, dt); else f.up ? this.muse(r, f, dt) : this.idle(r, f, dt); if (f.up) this.shun(r, f, dt); this.near = undefined; if (f.tap) o.hop = true; return o;      // when it leaves by itself it holds on: a short press would only be a hop
  }
  yield(f) { if (this.deed && f.dive) f.dive = null; this.reset(); this.here = null; }

  // --- in the air, little by little: slow turns, a few more wing beats, up and down a little, and then towards what it sees
  muse(r, f, dt) {
    const w = this.will, s = this.sway; if ((this.next = (this.next ?? 1.5) - dt) < 0) { this.next = this.rnd(3.5, 8) * mix(1, .7, w); const k = this.rnd(); if (k < .45 && f.idle && !(f.flap > 0)) f.flap = this.rnd(.5, 1.3); else this.pose(k < .75 ? 'glance' : 'peer', this.rnd(1, 2.2)); this.look = w > .22 ? this.sight(r) : null; }
    const wander = sin(s * .23) * .6 + sin(s * .61 + 1.7) * .4; if (f.idle && f.hold !== undefined) f.hold += sin(s * .19 + 2) * .5 * w * dt;
    if (this.look) { const x = this.look.x - r.x, y = this.look.y - r.y, d = hypot(x, y); if (d < 7 || d > 60) this.look = null; else return this.steer(r, f, this.look.x, this.look.y, mix(.12, .55, w)); } const X = this.here[0] - r.x, Y = this.here[1] - r.y, back = smooth(50, 120, hypot(X, Y)) * min(1, w * 5), off = wrap(Math.atan2(Y, X) - r.a); this.o.turn = this.free(f) ? clamp(wander * mix(.06, .34, w) - off * back * .4, -.5, .5) : 0;
  }
  // something worth a look, ahead rather than behind: somebody with a lunch, other gulls on the sand, a flock of pigeons
  sight(r) { let best = null, most = .3; const see = (x, y, k) => { const d = hypot(x - r.x, y - r.y), off = abs(wrap(Math.atan2(y - r.y, x - r.x) - r.a)); if (d < 10 || d > 55 || off > 1.9 || this.lunch.quiet?.(x, y)) return; const v = k * (1 - d / 70) * (1 - off / 2.6) * this.rnd(.7, 1.3); if (v > most) { most = v; best = { x, y }; } }; for (const p of this.people()) { if (p.d > 55) break; if (p.meal) see(p.x, p.y, 1.3); } for (const q of this.pigeons()) see(q.x, q.y, .8); return best; }
  people() { return this.lunch.people()?.list || []; }

  // wings.js knows the way around what stands there; while it takes it, nothing pulls the other way
  free(f) { if (f.veer || f.away || f.over || f.home) this.over = 1.1; else this.over = max(0, this.over - this.dt); return !this.over; }
  // it never turns towards a wall or a tree that is as high as itself
  walled(r, a, far = 1e9) { for (const d of [5, 10, 16]) if (d < far && r.sky.top(r.x + cos(a) * d, r.y + sin(a) * d) > r.z - .8) return true; return false; }
  // and one straight ahead it goes round, on the side that is open
  shun(r, f, dt) { if (f.dive || f.aim || f.flee > 0) { this.round = 0; return; } if (this.walled(r, r.a, this.near)) { const l = [.6, 1.2].filter((a) => !this.walled(r, r.a + a)).length, q = [.6, 1.2].filter((a) => !this.walled(r, r.a - a)).length; this.side = this.round > 0 && this.side ? this.side : l === q ? this.side || 1 : l > q ? 1 : -1; this.round = .7; if (!l && !q) this.o.hop = true; } else this.round = (this.round || 0) - dt; if (this.round > 0) { this.o.turn = -this.side; this.o.go = 0; this.o.fast = false; this.o.glance[1] = 0; } }
  steer(r, f, x, y, k = 1) { const off = wrap(Math.atan2(y - r.y, x - r.x) - r.a), d = this.near = hypot(x - r.x, y - r.y), low = f.up && !f.aim && d > 6;
    if (low && d < 11 && abs(off) > 1.1 && k > .5) this.out = 1.5; if (f.up && !f.aim && (this.out = (this.out || 0) - this.dt) > 0) { this.o.turn = 0; return off; }      // too close to come round: out a little, and then again
    if (low && abs(off) > .2 && this.free(f) && [.4, .9].some((q) => this.walled(r, r.a + Math.sign(off) * min(q, abs(off)), d - 2))) { this.o.turn = 0; return off; } this.o.turn = this.free(f) ? clamp(-off * 1.3, -1, 1) * k : 0; return off; }
  // to a point at a height, at a glide; far too high it slants down, far too low it climbs
  fly(r, f, x, y, z, k = .8) { const off = this.steer(r, f, x, y, k), up = z - r.z; if (f.idle) f.hold += clamp(z - f.hold, -2.4 * this.dt, 2.4 * this.dt); if (up > 5 || (up > 1.6 && this.climb)) { this.o.hop = this.climb = true; } else { this.climb = false; if (up < -7 && abs(off) < .5) this.o.glance[1] = -.3; } return off; }

  // --- on its feet: looks, then a few steps, then more
  idle(r, f, dt) { const w = this.will; this.stay(r, f, dt, w > .35 ? w > .5 ? ['look', 'look', 'preen', 'stretch', 'stroll', 'peck'] : ['look', 'peck', 'stroll'] : ['look', 'glance']); }
  stay(r, f, dt, list) {
    const m = this.mood, on = f.perch ? 'perch' : f.wet !== null ? 'water' : 'ground', not = { perch: ['stroll', 'peck', 'paddle'], water: ['stroll', 'nap'], ground: ['paddle'] }[on]; if ((m.t -= dt) < 0 || !m.act || not.includes(m.act)) { const l = list.filter((a) => !not.includes(a) && a !== m.act); const act = l.length ? this.pick(l) : on === 'water' ? 'paddle' : 'look'; this.pose(act, { look: this.rnd(2, 5), glance: this.rnd(1, 2), preen: this.rnd(3, 6), stretch: 1.7, stroll: this.rnd(1.5, 4), peck: this.rnd(1, 2.4), paddle: this.rnd(3, 6), nap: this.rnd(9, 18), beg: 2.5 }[act] || 2); m.turn = this.rnd(-1, 1); }
    if (m.act === 'stroll') { this.o.go = 1; this.o.want = .34; this.o.turn = m.turn * .4; } else if (m.act === 'paddle') { this.o.go = 1; this.o.want = .6; this.o.turn = m.turn * .35; }
  }
  pose(act, t) { const m = this.mood; m.act = act; m.t = m.for = t; m.side = this.rnd() < .5 ? -1 : 1; m.at = 0; }

  // --- a life of its own: one deed after another, and not the same again at once
  live(r, f, dt) {
    let d = this.deed; if (d) { d.t += dt; if (d.t > d.most || (d.p && !d.sat && d.t > 26) || this.deeds[d.kind].step(this, r, f, dt, d)) { this.last = [d.kind, ...this.last].slice(0, 2); this.only = undefined; this.deed = d = null; } }
    if (!d) this.choose(r, f);
  }
  choose(r, f) {
    const far = this.here && hypot(this.here[0] - r.x, this.here[1] - r.y) > ROUND, list = []; let sum = 0; for (const [kind, k] of Object.entries(this.deeds)) { if (far && kind !== 'back') continue; if (this.last.includes(kind) && !k.again) continue; const d = k.when(this, r, f); if (!d) continue; const w = d.weight ?? k.weight; sum += w; list.push([w, kind, d, k]); if (k.first) { list.splice(0, list.length - 1); sum = w; break; } }
    let v = this.rnd() * sum; const it = list.find(([w]) => (v -= w) < 0) || list.at(-1); if (it) this.deed = { t: 0, ...it[2], kind: it[1], most: it[2].most || it[3].most || 25 };
  }
  // a dry, open place around here for which ok(x, y) holds, not where people are to be left in peace
  find(r, ok, near = 14, far = 75, tries = 26) { for (let i = 0; i < tries; i++) { const a = r.a + this.rnd(-1, 1) * (i < tries / 2 ? 1.4 : PI), d = this.rnd(near, far), x = r.x + cos(a) * d, y = r.y + sin(a) * d; if (hypot(x - this.here[0], y - this.here[1]) < ROUND && !this.lunch.quiet?.(x, y) && ok(x, y)) return { x, y }; } return null; }
  // down at a point on the ground or the water, over everything in between. True once it is there
  down(r, f, p) { this.only = []; if (!f.up) return true; const d = hypot(p.x - r.x, p.y - r.y); if (p.down || (d < 6 + max(0, r.z - p.z) * 1.1 && r.z - p.z < 11)) { p.down = true; this.steer(r, f, p.x, p.y, d > 1.5 ? 1 : 0); this.o.go = -1; } else this.fly(r, f, p.x, p.y, p.z + 6, 1); return false; }
  // up on a perch
  onto(r, f, p) { this.only = [p]; if (f.perch) return true; const at = p.at ? p.at() : p; if (!at) return true; const d = hypot(at.x - r.x, at.y - r.y), off = this.fly(r, f, at.x, at.y, at.z + 1, 1); if (f.aim || (d < 8.5 && abs(off) < 1 && r.z > at.z - .4)) { this.o.go = -1; this.o.hop = false; this.o.glance[1] = 0; } return false; }
  lamps(r) { return this.lunch.perches(r, 60).filter((p) => p.lamp && !this.lunch.quiet?.(p.x, p.y) && [0, 1.6, 3.1, 4.7].every((a) => r.sky.top(p.x + cos(a) * 5, p.y + sin(a) * 5) < p.z)); }
  off() { this.o.hop = true; }
}

// nothing solid on the straight line down to somebody
const sees = (r, p) => { const d = hypot(p.x - r.x, p.y - r.y); for (let s = 2; s < d - 1; s += 2) { const x = mix(r.x, p.x, s / d), y = mix(r.y, p.y, s / d); if (r.sky.top(x, y) > mix(r.z, p.z + 1, s / d) - .4) return false; } return true; };
const wet = (r, x, y) => r.sky.water(x, y) !== null && !r.sky.dock?.(x, y) && !r.sky.deck(x, y), clear = (r, x, y) => r.sky.top(x, y) < r.t.ground(x, y) + 1 && !r.sky.deck(x, y);
// when(): what it needs for it, or nothing. weight: how much it likes it. most: s until it loses interest. first: before anything else
export const DEEDS = {
  // with something in its bill: up on a lamp, away from people, and eat
  dine: { first: true, again: true, most: 30, when: (m, r) => m.lunch.carry && { p: m.lamps(r).sort((a, b) => hypot(a.x - r.x, a.y - r.y) - hypot(b.x - r.x, b.y - r.y)).find((p) => hypot(p.x - r.x, p.y - r.y) > 12) },
    step(m, r, f, dt, d) { if (!m.lunch.carry) { if (f.up || (d.after ??= m.rnd(7, 16)) < 0) { if (!f.up) m.off(); return true; } d.most = 99; d.after -= dt; m.stay(r, f, dt, ['preen', 'look', 'look', 'nap']); return false; } if (!f.up) { if (m.lunch.wait === 'people' || m.lunch.wait === 'head') { m.off(); d.p = null; return d.t > 12; } return false; } if (d.p) { m.onto(r, f, d.p); return false; } d.g ||= m.find(r, (x, y) => clear(r, x, y) && !wet(r, x, y), 15, 60) || m.find(r, (x, y) => wet(r, x, y)); if (!d.g) return true; d.g.z ??= r.t.ground(d.g.x, d.g.y); m.down(r, f, d.g); return false; } },
  // too far from where it was left: back, in a wide turn
  back: { again: true, weight: 1, most: 30, when: (m, r) => hypot(m.here[0] - r.x, m.here[1] - r.y) > ROUND && {}, step(m, r, f) { if (!f.up) { m.off(); return false; } m.fly(r, f, ...m.here, r.t.ground(...m.here) + 14, .7); return hypot(m.here[0] - r.x, m.here[1] - r.y) < 50; } },
  // somebody's lunch: over there at a height, from behind if it can, and down on it
  lunch: { weight: 9, most: 34, when: (m, r) => { const l = m.people().filter((p) => p.d < 110 && p.d > 5 && p.meal && !(p.guard > 0) && m.lunch.grown(p) && r.sky.top(p.x, p.y) < p.z + 2.5 && !r.sky.deck(p.x, p.y)); return l.length && { p: m.pick(l.slice(0, 5)), tries: 0 }; },
    step(m, r, f, dt, d) {
      if (m.lunch.carry) return true; if (!f.up) { m.off(); return false; } if (f.dive) { d.dived = true; return false; } if (d.dived) { d.dived = false; if (++d.tries > 2) return true; } const { p } = d; if (!p.meal || p.gone || p.guard > 0) return true; const g = hypot(p.x - r.x, p.y - r.y), off = m.fly(r, f, p.x, p.y, p.z + 5.5, 1);
      const t = m.lunch.target; if (f.prey && t && !(t.p?.guard > 0) && f.since > 1.2 && !(f.flee > 0) && g > 7 && r.z - p.z < g * .9 + 2 && sees(r, p)) { m.o.fast = !f.quick; m.o.hop = false; } return false;
    } },
  // a lamp with a view: sits there, looks, preens, and sleeps a little
  rest: { weight: 2.6, most: 80, when: (m, r, f) => { if (f.perch) return { for: m.rnd(10, 26) }; const l = m.lamps(r).filter((p) => hypot(p.x - r.x, p.y - r.y) > 10); return l.length && { p: m.pick(l), for: m.rnd(20, 48) }; },
    step(m, r, f, dt, d) { if (f.up) { if (!d.p || d.sat) return true; m.onto(r, f, d.p); return false; } d.sat = (d.sat || 0) + dt; m.stay(r, f, dt, m.now.night || d.sat > 9 ? ['nap', 'nap', 'look', 'preen'] : ['look', 'preen', 'look', 'stretch']); if (d.sat < d.for) return false; m.off(); return false; } },
  // sand or grass: a walk, a peck, a look at everybody
  stroll: { weight: 2.2, most: 70, when: (m, r, f) => { if (!f.up && f.wet === null && !f.perch) return { for: m.rnd(8, 18) }; const p = m.find(r, (x, y) => (r.city.soft?.(x, y) || r.city.sand?.(x, y)) && clear(r, x, y) && !wet(r, x, y) && !m.people().some((q) => hypot(q.x - x, q.y - y) < 2.5)); return p && { p: { ...p, z: r.t.ground(p.x, p.y) }, for: m.rnd(18, 36) }; },
    step(m, r, f, dt, d) { if (f.up) { if (!d.p || d.sat) return true; m.down(r, f, d.p); return false; } d.sat = (d.sat || 0) + dt; m.stay(r, f, dt, ['stroll', 'stroll', 'peck', 'look', 'preen', 'stretch']); if (d.sat < d.for) return false; m.off(); return false; } },
  // the water: down on it, paddle about, wash
  swim: { weight: 1.6, most: 70, when: (m, r, f) => { if (!f.up && f.wet !== null && !f.perch) return { for: m.rnd(8, 16) }; const p = m.find(r, (x, y) => wet(r, x, y) && wet(r, x + 5, y) && wet(r, x - 5, y) && wet(r, x, y + 5) && wet(r, x, y - 5)); return p && { p: { ...p, z: r.sky.water(p.x, p.y) }, for: m.rnd(18, 36) }; },
    step(m, r, f, dt, d) { if (f.up) { if (!d.p || d.sat) return true; m.down(r, f, d.p); return false; } d.sat = (d.sat || 0) + dt; m.stay(r, f, dt, ['paddle', 'paddle', 'preen', 'look', 'peck']); if (d.sat < d.for) return false; m.off(); return false; } },
  // pigeons: low over them, only because it can
  pigeons: { weight: 2.4, most: 20, when: (m, r) => { const l = m.pigeons().filter((q) => q.kind === 'pigeon' && hypot(q.x - r.x, q.y - r.y) < 80 && !m.lunch.quiet?.(q.x, q.y) && !q.birds.some((b) => b.path)); return l.length && { q: m.pick(l) }; }, step(m, r, f, dt, d) { if (!f.up) { m.off(); return false; } const { q } = d; if (q.birds.some((b) => b.path)) return true; m.fly(r, f, q.x, q.y, (q.z || q.birds[0]?.z || 0) + 1.6, 1); return hypot(q.x - r.x, q.y - r.y) < 2; } },
  // nothing in particular: a wide round over everybody
  roam: { weight: 1.2, again: true, most: 16, when: (m, r) => ({ a: m.rnd(PI * 2), h: m.rnd(9, 20), way: m.rnd() < .5 ? 1 : -1 }), step(m, r, f, dt, d) { if (!f.up) { m.off(); return false; } d.a += d.way * dt * .22; m.fly(r, f, m.here[0] + cos(d.a) * 55, m.here[1] + sin(d.a) * 55, r.t.ground(...m.here) + d.h, .6); return d.t > 13; } },
};

// What its body does meanwhile, on top of the pose from wings.js: `g` is its entry in the flock
export function bearing(m, g, dt, f) {
  const { mood: q, will } = m, b = m.body ||= { k: 0, head: 0, neck: .5, peck: 0, open: 0, pitch: 0 }; q.at = (q.at || 0) + dt; const t = q.at, s = q.side || 1, on = will > 0 && q.t > 0 && !f.dive && !f.aim && !(f.flee > 0); if (f.up && will > 0 && !m.alone) q.t -= dt;
  let head = 0, neck = .55, peck = 0, open = 0, pitch = 0; switch (on ? q.act : '') {
    case 'glance': head = s * .55 * mix(.6, 1, will); break; case 'peer': head = s * .8; peck = f.up ? .16 : 0; break;
    case 'look': { const n = Math.floor(t / 1.15); head = sin(n * 2.4 + s * 1.3) * 1.15; neck = .35 + .3 * (n % 3 === 1); break; }
    case 'preen': head = s * (2.15 + .12 * sin(t * 9)); neck = .8; peck = .1 + .07 * sin(t * 15); break;
    case 'nap': head = s * 2.45; neck = 1; peck = .02; break;
    case 'stretch': open = .62 * sin(min(1, t / 1.6) * PI) ** .6; neck = .1; break;
    case 'peck': peck = (t % .75) > .4 ? 1 : 0; neck = .5; break;
  }
  const rate = (v) => 1 - Math.exp(-v * dt); b.k += ((on ? 1 : 0) - b.k) * rate(on ? 5 : 9); if (b.k < .004) { b.head = g.head; b.neck = g.neck; b.peck = 0; b.open = 0; return; } const quick = q.act === 'look' || q.act === 'peck' ? 14 : 5; b.head += (head - b.head) * rate(quick); b.neck += (neck - b.neck) * rate(4); b.peck += (peck - b.peck) * rate(16); b.open += (open - b.open) * rate(7);
  g.head = mix(g.head, b.head, b.k); if (!f.up) { g.neck = mix(g.neck, b.neck, b.k); g.open = max(g.open, b.open * b.k); } g.peck = max(g.peck, b.peck * b.k);
}
