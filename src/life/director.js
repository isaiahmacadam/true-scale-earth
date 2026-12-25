// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One quiet director for the small encounters of a city: a goose that has had enough, a gull and a sandwich, two dogs who know each
// other. If each of them rolled its own dice, a busy beach would never rest. So all of them ask here. Near you there is one at a time,
// then a pause, and no two pauses are alike. What you have seen lately doesn't come again, not even tomorrow: what you haven't seen for
// the longest time comes first. Which encounters a city has, and when, is in cities/<city>/encounters.json. How one plays out is in the
// part of the game that owns the animals or people, which signs up here with cast(). Loaded after the start.
const { max, min, log, cos, sin, hypot } = Math;
export const PAUSE = [45, 80, 300], FIRST = [20, 55], TRIES = 2, KEEP = 60, REST = 24, KIND = 200;      // seconds: the shortest pause, what luck adds on average, the longest; the first pause after you arrive; how many encounters are tried at a time, however long the list is; how many are remembered; how many others come first before one comes again, fewer where the list is short; the least seconds until something of the same kind
const inside = ([a, b], h) => a <= b ? h >= a && h < b : h >= a || h < b;

// may this one happen at this hour, in this month and weather?
export const suits = (e, { hour, month, rain = 0 }) => (!e.months || e.months.includes(month)) && (!e.hours || e.hours.some((h) => inside(h, hour))) && (e.rain === undefined || e.rain === rain > .4);

export class Director {
  // seen: names of what was seen before, the newest last. keep: called with that list whenever it grows
  constructor({ encounters = [] } = {}, { seen = [], keep = () => {}, rnd = Math.random } = {}) { Object.assign(this, { all: encounters, keep, rnd, kinds: new Map(), on: null, time: 0, last: new Map(), order: [], next: 0 }); const names = new Set(encounters.map((e) => e.name)); this.seen = seen.filter((n) => names.has(n)); this.clear(); }
  // You are somewhere else: whatever went on there is over, and there is a moment to look around first
  clear() { this.on = null; this.wait = FIRST[0] + this.rnd() * (FIRST[1] - FIRST[0]); }
  // Signs up a kind of encounter. offer(how, world) looks whether there is somebody for it right now, and answers with nothing, or with a
  // function that begins it and returns the scene. A scene has `over`, true once it is through
  cast(what, offer) { this.kinds.set(what, offer); }
  pause() { const [a, more, b] = PAUSE; return min(b, a - log(max(1e-6, this.rnd())) * more); }
  // what could come next: nothing of the last few, and first what was seen longest ago or never
  line(now) {
    const { seen } = this, l = this.all.filter((e) => this.kinds.has(e.what) && suits(e, now)), rest = new Set(seen.slice(-min(REST, Math.floor(l.length * .6)))), age = (e) => seen.lastIndexOf(e.name) + this.rnd() * (seen.length ? 5 : 1) / (e.often ?? 1);
    return l.filter((e) => !rest.has(e.name)).map((e) => [age(e), e]).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
  }
  // world: { me, hour, month, rain, ... }, passed on to whoever offers something
  step(dt, world) {
    this.time += dt; if (this.on) { this.on.step?.(dt, world); if (!this.on.over) return; this.on = null; this.wait = this.pause(); return; } if ((this.wait -= dt) > 0) return; const { me } = world; if (me.mute || Math.abs(me.v) > 10 || (me.ghost && me.high > 12)) return;          // too fast or too high to notice anything
    if (this.next >= this.order.length) { this.order = this.line(world); this.next = 0; this.wait = .5; }
    for (let i = 0; i < TRIES && this.next < this.order.length; i++) { const e = this.order[this.next++]; if (this.time - (this.last.get(e.what) ?? -1e9) < KIND) continue; const go = this.kinds.get(e.what)(e.how, world), scene = go && go(); if (!scene) continue; this.on = scene; this.last.set(e.what, this.time); this.seen.push(e.name); if (this.seen.length > KEEP) this.seen.shift(); this.keep(this.seen); this.order = []; this.next = 0; return; }
  }
}
// can you see what happens at x, y, near enough to make something of it?
export const inSight = (me, x, y, near = 3, far = 26) => { const dx = x - me.x, dy = y - me.y, d = hypot(dx, dy); return d >= near && d <= far && dx * cos(me.look) + dy * sin(me.look) > d * .6; };
