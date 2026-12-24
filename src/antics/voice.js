// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gull opens its bill, and everybody has an opinion: heads turn, pigeons leave, dogs answer, other gulls agree. Sound travels, so
// those farther off notice a little later. Whoever is startled at lunch may drop a bit of it. Nothing drawn here.
const { hypot, max, min, abs, cos, sin } = Math, wrap = (a) => Math.atan2(sin(a), cos(a));
const AGAIN = 1.05, PROUD = 70, FAR = { people: 26, dogs: 17, gulls: 45, pigeon: 15, birds: 9 };      // s between two squawks, and between two of the long ones; m within which each of them minds
export const LONG = 1.15;      // s one squawk lasts

export class Voice {
  // people(): life/people.js. flocks(): life/landbirds.js, or null. gulls(): the other gulls. say(list): somebody says one of these lines
  constructor({ lunch, people, flocks = () => null, gulls = () => [], play = () => {}, say = () => {}, rnd = Math.random }) { Object.assign(this, { lunch, people, flocks, gulls, play, say, rnd }); this.t = 9; this.later = []; this.answering = []; this.fed_up = 0; this.quiet = 0; this.long = LONG; this.proud = 0; }
  call(r) {
    if (this.t < max(AGAIN, this.long * .9)) return false; this.t = 0; this.long = LONG; this.play('gull-call', r); this.fed_up = min(6, this.fed_up + 1); const after = (d, act) => this.later.push({ t: d / 60 + .12 + this.rnd() * .3, act }), P = this.people(), l = this.lunch;
    let near = 0; for (const p of P?.list || []) { if (p.d > FAR.people) break; if (p.gone || l.quiet(p.x, p.y)) continue; near++; if (this.rnd() < 1.15 - p.d / 32) after(p.d, () => { p.heed = 1.1 + this.rnd() * 1.4; }); if (p.meal && p.d < 5 && !(p.guard > 0) && l.grown(p) && this.rnd() < .22) after(p.d, () => this.spill(p)); }
    for (const d of P?.dogs || []) { const D = hypot(d.x - r.x, d.y - r.y); if (d.free || D > FAR.dogs || l.quiet(d.x, d.y)) continue; after(D + 12, () => { d.heed = 1 + this.rnd() * .8; this.play(d.size > .8 ? 'dog' : 'dog-small', d); }); }
    const L = this.flocks(); for (const f of L?.flocks || []) { const D = hypot(f.x - r.x, f.y - r.y); if (f.kind === 'swallow' || D > (f.kind === 'pigeon' ? FAR.pigeon : FAR.birds) || abs((f.birds[0]?.z ?? r.z) - r.z) > 14 || f.birds.some((b) => b.path)) continue; after(D, () => { if (!f.birds.some((b) => b.path)) { f.scares++; L.leave(f, [r.x, r.y], f.scares > 3); } }); }
    const others = this.gulls().filter((g) => !g.act && hypot(g.x - r.x, g.y - r.y) < FAR.gulls).sort((a, b) => hypot(a.x - r.x, a.y - r.y) - hypot(b.x - r.x, b.y - r.y)).slice(0, 3); for (const [i, g] of others.entries()) this.later.push({ t: .7 + i * .5 + this.rnd() * .6, act: () => { if (g.act) return; this.answering.push({ g, t: 0 }); if (g.state === 'stand' || g.state === 'swim') g.headTo = max(-1.1, min(1.1, wrap(Math.atan2(r.y - g.y, r.x - g.x) - g.a))); this.play('gull-answer', g); } });
    if (this.fed_up > 3 && near && !this.quiet) { this.quiet = 50; this.later.push({ t: .9, act: () => this.say('noise') }); } return true;
  }
  // the long call, head thrown back, for the rare great moment
  laugh(r) { if (this.proud > 0) return false; this.proud = PROUD; this.t = 0; this.long = 3; this.play('gull-laugh', r); return true; }
  spill(p) { const l = this.lunch, P = this.people(), a = this.rnd() * 6.3, x = p.x + cos(a) * .6, y = p.y + sin(a) * .6; if (!l.on || !p.meal || l.crumbs.length > 7 || !P.free(x, y, p.z, .2)) return; l.crumbs.push({ kind: 'fry', points: l.place.foods.fry.points, x, y, z: P.terrain.surface(x, y, p.z + .5) + .012, a }); }
  step(dt) {
    this.t += dt; this.proud = max(0, this.proud - dt); this.quiet = max(0, this.quiet - dt); this.fed_up = max(0, this.fed_up - dt * .3); if (this.later.length) { const due = this.later.filter((e) => (e.t -= dt) <= 0); if (due.length) { this.later = this.later.filter((e) => e.t > 0); for (const e of due) e.act(); } }
    for (const e of this.answering) { e.t += dt; e.g.gape = e.t < LONG ? open(e.t) : 0; } if (this.answering.length) this.answering = this.answering.filter((e) => e.t < LONG);
  }
  // its own body while it calls: the head goes down, then up and forward with the bill wide open
  bearing(g, f) { const t = this.t, L = this.long; g.gape = t < L ? L > LONG ? .35 + .65 * max(0, sin(t * 21)) ** .6 : open(t) : 0; if (t > L) return; const k = sin(min(1, t / L) * Math.PI) ** .5, low = max(0, 1 - abs(t - .14) / .14); g.neck += (0 - g.neck) * k; g.head *= 1 - k; if (!f.up) g.peck = max(g.peck, low * .4); g.pitch = max(g.pitch, (f.up ? .12 : .24) * k * (1 - low)); }
}
// three notes, the first the longest
const open = (t) => { const at = (a, b) => t > a && t < b ? sin((t - a) / (b - a) * Math.PI) ** .45 : 0; return max(at(.12, .56), at(.6, .8) * .85, at(.84, LONG) * .8); };
