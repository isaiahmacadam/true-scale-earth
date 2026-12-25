// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What people say in passing: small, dry, kind and local. The words are in cities/<city>/lines.json, which explains its own fields; a
// city without that file stays silent. Here is only who speaks, when, and which line fits the place, the weather, the hour, the
// season, what you are doing and what goes on beside them. Loaded after the start.
import { dateOf } from './calendar.js';
import { Calls } from './calls.js';
import { Shouts } from './shouts.js';

const { cos, sin, hypot, abs, max, min, floor } = Math, REST = [40, 85], SOON = 12, KEEP = 200, AGAIN = 90, FAR = 13;      // seconds between two lines; the least of them, if something has just happened; how many lines are remembered; how many others must come before the same one again; metres to two people who talk to each other
export const YOU = ['aside', 'bumped', 'foot', 'bike', 'scooter', 'fast', 'still', 'jump', 'seaplane', 'helicopter'], NEAR = ['run', 'dogs', 'taichi', 'yoga', 'swim', 'music', 'frisbee', 'volleyball', 'beach', 'light', 'hill', 'walker', 'bike', 'goose', 'left', 'right', 'charged', 'glare', 'watching', 'friends', 'mistaken', 'dance', 'ask', 'cheer', 'photo', 'forgot', 'neighbour', 'dogs meet', 'hello', 'stubborn', 'brave', 'followed', 'ahead', 'mob'], WHO = ['walk', 'jog', 'dog', 'visit', 'elder', 'gather', 'cup', 'phone', 'umbrella', 'bare', 'pack', 'last'], SKY = ['clear', 'cloudy', 'fog', 'rain'];
const EVENT = new Set(['aside', 'bumped', 'jump', 'seaplane', 'helicopter', 'fast']);      // what you have just done, which somebody may remark on at once
export const SIGHT = 95;      // metres: this near a sight of the city, a line about it fits
const inside = ([a, b, c, d], x, y) => x >= a && y >= b && x <= c && y <= d;

// what the companion answers, and then the two in turn: a pause before each, longer where it trails off
export const answers = (l) => l.then === undefined ? [] : [l.then].flat(), read = (text) => 1.6 + text.length * .05, pause = (before, text) => /(\.\.\.|…)$/.test(before) || /^(\.\.\.|…)|(\.\.\.|…)$/.test(text) ? 1.5 : .8;
export const lasts = (l) => { let t = read(l.say), was = l.say; for (const a of answers(l)) { t += pause(was, a) + read(a); was = a; } return t; };

// does a line fit? now: { hour, month, weekday, sky, temp, at: [places], you: Set, near: Set, who, quiet, two, time }: two, there is somebody to answer; time, the seconds you stay near enough to read
export function fits(l, now) {
  return (!now.quiet || l.tone === 'warm') && (l.from === undefined || (l.from <= l.to ? now.hour >= l.from && now.hour < l.to : now.hour >= l.from || now.hour < l.to)) && (!l.sky || l.sky === now.sky) && (!l.months || l.months.includes(now.month)) && (!l.weekdays || l.weekdays.includes(now.weekday))
    && (!l.temp || (now.temp >= l.temp[0] && now.temp <= l.temp[1])) && (!l.at || l.at.some((a) => now.at.includes(a))) && (!l.you || l.you.some((y) => now.you.has(y))) && (!l.near || l.near.some((n) => now.near.has(n))) && (!l.who || l.who.some((w) => now.who.includes(w))) && (l.then === undefined || (now.two && lasts(l) <= now.time)) && ['aside', 'bumped'].every((y) => !now.you.has(y) || l.you?.includes(y));
}
// the more a line belongs to this moment, the likelier it is
export const weight = (l) => 1 + (l.you ? 6 : 0) + (l.near ? 6 : 0) + (l.at ? 4 : 0) + (l.sky === 'rain' ? 2 : 0) + (l.temp || l.weekdays ? 2 : 0) + (l.months ? 1.5 : 0) + (l.from !== undefined ? .5 : 0) + (Array.isArray(l.then) ? 3 : 0);

export class Chatter {
  // said: the lines heard before, the newest last, so that they don't come again soon, not even tomorrow
  constructor(people, { places = {}, lines = [] }, { said = [], keep = () => {}, year = new Date().getFullYear() } = {}) { Object.assign(this, { people, places, lines, keep, year, talk: null, you: new Set(), wait: 8, did: new Map(), was: {}, shouts: new Shouts(this), calls: new Calls(this) }); const known = new Set(lines.flatMap((l) => [l.say, ...answers(l)])); this.said = said.filter((s) => known.has(s)); }
  // what you are doing and have just done
  watch(dt, me) {
    const { you, did, was } = this, v = abs(me.v); you.clear(); for (const [k, t] of did) t > dt ? did.set(k, t - dt) : did.delete(k);
    if (me.ghost) was.craft = me.craft; else { if (was.craft) did.set(was.craft, 25); was.craft = null; if (me.air && !was.air) was.up = 0; if (me.air) was.up += dt; else if (was.air && was.up > .3 && !me.walk) did.set('jump', 3); was.air = me.air; you.add(me.walk ? 'foot' : me.craft === 'scooter' ? 'scooter' : 'bike'); if (!me.walk && v > 9.5) did.set('fast', 2.5); }
    if (me.ghost && me.high < 2.5 && v < 2 && me.craft) you.add(me.craft); was.still = v < .3 && !me.ghost ? (was.still || 0) + dt : 0; if (was.still > 8) you.add('still'); for (const k of did.keys()) you.add(k);
  }
  step(dt, me, { hour, day }) {
    const P = this.people; this.watch(dt, me); if (me.mute) return;            // no words wanted now: nothing is said, and nothing counts as heard
    if (this.shouts.step(dt, me, { hour, day })) return;                      // a run club passing by has the word
    if (this.calls.step(dt, me, { hour, day })) return;                       // then a runner who passes somebody, and whoever a goose is after
    if (this.talk) { const k = this.talk, p = k.by[k.i % 2]; if (k.by.some((q) => q.gone || q.d > 18)) { this.talk = P.says = null; return; } k.t += dt; if (P.says) { P.says.t = k.t; if (k.t < P.says.long) return; P.says = null; k.t = 0; if (++k.i >= k.texts.length) this.talk = null; } else if (k.t >= pause(k.texts[k.i - 1], k.texts[k.i])) { k.t = 0; P.says = this.word(p, k.texts[k.i]); } return; }
    const aside = P.list.find((p) => p.asked && p.d < 4); this.wait -= dt; const soon = aside || [...this.you].some((y) => EVENT.has(y)); if (this.wait > (soon ? REST[0] - SOON : 0) || !P.list.length || (this.look = (this.look || 0) - dt) > 0) return; this.look = .4;
    const v = abs(me.v), landed = me.ghost || this.you.has('helicopter') || this.you.has('seaplane'), far = landed ? 16 : 7 + min(6, v * .8); if (v > 13 || (me.ghost && (me.high > 2.5 || v > 2))) return;
    const p = aside || this.who(me, far); if (!p) return; const two = this.other(p), l = this.pick(this.moment(p, me, { hour, day, aside, two })); for (const o of P.list) o.asked = false; if (!l) { this.look = 3; return; }
    this.talk = { texts: [l.say, ...answers(l)], by: [p, two || p], i: 0, t: 0 }; P.says = this.word(p, l.say); this.wait = REST[0] + P.rnd() * (REST[1] - REST[0]); this.heard(l.say);
  }
  // words for an encounter (life/meetings.js): the first of `by` begins, then they take turns. Nothing if all of it has been heard lately
  tell(what, by, me, when) { if (me.mute) return null; const n = this.moment(by[0], me, { ...when, two: true }); n.near.add(what); n.time = 99; n.own = null; const l = this.choose(this.lines.filter((q) => q.near?.includes(what) && fits(q, n))); if (!l) return null; this.shouts.queue.length = 0; this.wait = max(this.wait, REST[0]); this.heard(l.say); this.people.says = this.word(by[0], l.say); return this.talk = { texts: [l.say, ...answers(l)], by, i: 0, t: 0 }; }
  heard(text) { this.said.push(text); if (this.said.length > KEEP) this.said.shift(); this.keep(this.said); }
  word(p, text) { return { p, text, t: 0, long: read(text) }; }
  // somebody in front of you, near enough to be read. Children, officers and whoever belongs to a room keep to themselves
  hush() { this.talk = this.people.says = null; this.shouts.clear(); this.calls.clear(); }
  // The words are as large far away as near, so on foot two people may begin before you reach them: whoever stays in sight longest speaks
  who(me, far) {
    const c = cos(me.look), s = sin(me.look); let best = null, most = 0; for (const q of this.people.list) { if (q.d > FAR) break; if (q.d < 1.2 || !this.talks(q) || ((q.x - me.x) * c + (q.y - me.y) * s) / q.d < .6) continue; const two = this.other(q); if (q.d > far && !two) continue; const k = min(18, this.stay(q, me)) + (two ? 5 : 0) - q.d * .3 + 3; if (k > most) { most = k; best = q; } } return best;
  }
  talks(q) { return !q.child && q.run === undefined && !(q.flee > 0) && !q.scene && !['police', 'swim', 'play'].includes(q.role) && q.spec === undefined; }
  other(p) { return this.people.list.find((q) => q !== p && this.talks(q) && (q.with === p || p.with === q || (q.chat && p.chat)) && hypot(q.x - p.x, q.y - p.y) < 2.6) || null; }
  // how many seconds somebody stays in front of you and near, if both go on like this
  stay(p, me) { for (let t = 1; t <= 30; t++) { const x = p.x + cos(p.a) * (p.v || 0) * t - me.x - cos(me.a) * me.v * t, y = p.y + sin(p.a) * (p.v || 0) * t - me.y - sin(me.a) * me.v * t, d = hypot(x, y); if (d > 17 || (x * cos(me.look) + y * sin(me.look)) < d * .45) return t - 1; } return 30; }
  moment(p, me, { hour, day, aside, two }) {
    const P = this.people, d = dateOf(this.year, floor(day)), x = p.x, y = p.y, you = new Set(aside ? [aside.asked === 'bumped' ? 'bumped' : 'aside'] : this.you), near = new Set(), at = Object.keys(this.places).filter((k) => inside(this.places[k].box, x, y)); if (p.w?.place) at.push(p.w.place); const { neighbourhoods = [], finds = [] } = P.man || {};
    let hood = '', least = 1e9; for (const [n, a, b] of neighbourhoods) { const q = hypot(a - x, b - y); if (q < least) { least = q; hood = n; } } if (hood) at.push(hood); for (const [n, a, b] of finds) if (hypot(a - x, b - y) < SIGHT) at.push(n);
    for (const s of P.scenes.on) { const n = s.event ? (s.away?.(p) ?? hypot(s.site.at[0] - x, s.site.at[1] - y)) : hypot(s.site.at[0] - x, s.site.at[1] - y); if (n < 40) near.add(s.event?.what || s.site.what); } if (p.wait > 0) near.add('light'); if (P.geese?.list.some((g) => hypot(g.x - x, g.y - y) < 7)) near.add('goose');
    return { hour, month: d.month, weekday: d.weekday, sky: P.rain > .4 ? 'rain' : P.sky, temp: P.temp, at, you, near, who: [p.role, p.holds || '', p.holds === 'umbrella' ? '' : 'bare'], quiet: !!p.w?.area?.quiet, two: !!two, time: this.stay(p, me), own: p.lines };
  }
  // a line that fits and hasn't been heard for the longest time. People in an event have words of their own
  pick(now) {
    const told = now.you.has('aside') || now.you.has('bumped'); return this.choose(now.own && !told ? now.own.map((q) => q.say ? q : { say: q }) : this.lines.filter((q) => fits(q, now)), told);
  }
  // one of these, not one heard lately. told: somebody has to say something now
  choose(l, told = false) {
    const { said, people: P } = this; if (!l.length) return null;
    const fresh = l.filter((q) => !said.includes(q.say)); if (fresh.length) l = fresh; else { if (!told) { const old = l.filter((q) => said.indexOf(q.say) < said.length - AGAIN); if (!old.length) return null; l = old; } else l = l.filter((q) => q.say !== said.at(-1)); if (!l.length) return null; const first = min(...l.map((q) => said.indexOf(q.say))); return l.find((q) => said.indexOf(q.say) === first); }
    const hot = l.filter((q) => q.near || q.you?.some((y) => EVENT.has(y))); if (hot.length && P.rnd() < .65) l = hot;            // what is happening right now comes first
    let r = P.rnd() * l.reduce((s, q) => s + weight(q), 0); for (const q of l) if ((r -= weight(q)) <= 0) return q; return l.at(-1);
  }
}
