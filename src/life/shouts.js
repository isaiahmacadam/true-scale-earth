// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a run club calls out as it passes. The words are in cities/<city>/lines.json (who: pack or last) and in events.json, if a club
// has some of its own. Each time they come past there is one line, at most two, and now and then a longer call with an answer.
// The pack is loud and cheerful. The last one answers late, when they come by. "Walker!" and "Bike back!" go down the line from runner
// to runner, and only when there is somebody walking ahead of them or a bike behind them.
import { answers, fits, read } from './chatter.js';

const { cos, sin, abs, min, max } = Math, NEAR = 15, CALL = 26, AWAY = 45, AGAIN = 110, DOWN = 4;      // metres to whoever calls out; to whoever warns of a bike; metres after which they are gone, and seconds after which they may call again if you stay with them; how many pass a call down the line

export class Shouts {
  constructor(chat) { this.chat = chat; this.queue = []; this.clear(); }
  clear() { this.on = this.says = this.before = null; this.queue.length = 0; this.rest = 9; }
  start(s) { const r = this.chat.people.rnd; Object.assign(this, { on: s, left: 2, goose: false, sided: false, time: 0, met: false, called: false, rang: false, seen: false, before: null, alone: r() < .6, chant: r() < .15, warns: this.warns === undefined ? r() < .5 : !this.warns }); this.queue.length = 0; }      // warns: somebody on foot is called out every other time, so never twice in a row and never missing for long
  // true while one of them is speaking
  step(dt, me, when) {
    const { chat, queue } = this, P = chat.people, k = this.says; this.rest += dt; if (k) { if (P.says === k && !k.p.gone && k.p.d < CALL + 8 && (k.t += dt) < k.long) return true; if (P.says === k) P.says = null; this.says = null; this.rest = 0; }
    const s = P.scenes.on.find((o) => o.event?.what === 'run' && !o.over && o.cast?.length > 2); if (!s) { this.on = null; queue.length = 0; return false; }
    const away = s.away(me), v = abs(me.v); if (this.on !== s || (this.met && (away > AWAY || (this.time += dt) > AGAIN))) this.start(s); if (away > AWAY) return false; this.met = true;
    if (chat.talk || P.says || v > 13 || (me.ghost && (me.high > 2.5 || v > 2))) return false;
    // The tail can be well behind the pack. Keep a bike warning alive
    // across the gap while the bike is still coming up behind them.
    if (queue.length) { const q = queue[0]; if ((q.left -= dt) < 0 && (q.by !== 'up' || !s.bike)) { queue.length = 0; return false; } const p = this.rest >= q.wait && this.voice(q.by, me); if (!p) return false; queue.shift(); return this.say(p, q.text, q.long); }
    if (this.left < 1 || this.rest < 1) return false;
    if (s.bike > 0 && !this.rang) { const p = this.voice('back', me), l = p && this.call('bike', p, me, when); if (l) { this.rang = this.called = true; return this.pass(p, l, 'up'); } }
    if (!this.goose && this.geese(s)) { const p = this.voice('front', me); if (p) { this.goose = true; const l = this.call('goose', p, me, when); if (l) { this.called = this.seen = true; return this.pass(p, l, 'down'); } } }
    if (!this.seen && this.walker(s, me)) { const p = this.voice('front', me); if (p) { this.seen = true; const l = this.warns && this.call('walker', p, me, when); if (l) { this.called = true; return this.pass(p, l, 'down'); } } }
    if (!this.sided && s.side && this.seen && !this.called) { const p = this.voice('front', me); if (p) { this.sided = true; const l = P.rnd() < .5 && this.call(s.side, p, me, when); if (l) { this.called = true; chat.heard(l.say); return this.pass(p, l, 'down', this.late(s.side, me, when), 1); } } }
    if (!this.called) { const p = this.voice('front', me); if (p) { this.called = true; const l = this.pick(p, 'pack', me, when); if (l) return this.shout(p, l); } }
    if (this.alone) { const p = this.voice('last', me); if (p) { this.alone = false; const l = this.pick(p, 'last', me, when); if (l) return this.shout(p, l); } } return false;
  }
  say(p, text, long = read(text)) { const { chat } = this; this.before = p; this.says = chat.people.says = { p, text, t: 0, long }; chat.wait = max(chat.wait, 15); return true; }
  // a line, and what is answered: the last answer comes from the last runner, any before it from the pack. beside: all of them from the pack
  shout(p, l) { const a = answers(l); this.left -= a.length + 1; if (a.length) this.alone = false; a.forEach((text, i) => this.queue.push(i < a.length - 1 || l.beside ? { text, by: 'pack', wait: .4, left: 7 } : { text, by: 'last', wait: 1.1, left: 28 })); this.chat.heard(l.say); return this.say(p, l.say); }
  // a call that goes down the line. It is a warning and not a joke, so it may come again each time; its answer doesn't
  pass(p, l, by, late, times = DOWN) { this.left--; for (let i = 1; i < times; i++) this.queue.push({ text: l.say, by, wait: .12, left: 4, long: 1 }); const a = late || answers(l)[0]; if (a && !this.chat.said.includes(a)) { this.left--; this.alone = false; this.chat.heard(a); this.queue.push({ text: a, by: 'last', wait: 1.1, left: 28 }); } return this.say(p, l.say, 1.1); }
  // who of them calls next: you must be able to see and read them
  voice(by, me) {
    const c = cos(me.look), s = sin(me.look), far = by === 'last' ? 13 : by === 'back' || by === 'up' ? min(CALL, 10 + abs(me.v) * 1.3) + (by === 'up' ? 5 : 0) : NEAR, was = this.before; let best = null;
    for (const p of this.on.cast) {
      if (!!p.last !== (by === 'last') || p.run < 0 || p.grow < .9 || p.d > far || p.d < 1.2 || ((p.x - me.x) * c + (p.y - me.y) * s) / p.d < .55 || (by !== 'last' && by !== 'back' && by !== 'front' && p === was)) continue;
      if (by === 'up' && p.run < was.run + .8 || by === 'down' && p.run > was.run - .8) continue; if (!best || (by === 'back' || by === 'up' ? p.run < best.run : p.run > best.run)) best = p;
    } return best;
  }
  // somebody on foot whom the first of them is about to reach: you, or one of the others
  // Look as far as the first greeting carries. Otherwise both lines can
  // be spoken for before the walker ahead is close enough to call out.
  walker(s, me) { const h = s.cast[0], c = cos(h.a), n = sin(h.a), ahead = (x, y) => { const f = (x - h.x) * c + (y - h.y) * n; return f > 2 && f < NEAR && abs((x - h.x) * n - (y - h.y) * c) < 1.4; }; return (me.walk && !me.ghost && ahead(me.x, me.y)) || this.chat.people.list.some((q) => q.run === undefined && q.v > .3 && ahead(q.x, q.y)); }
  // geese on their way, a little ahead of the first of them
  geese(s) { const h = s.cast[0], c = cos(h.a), n = sin(h.a); return !!this.chat.people.geese?.list.some((g) => { const f = (g.x - h.x) * c + (g.y - h.y) * n; return f > 2 && f < 15 && abs((g.x - h.x) * n - (g.y - h.y) * c) < 1.8; }); }
  now(p, who, me, when) { const s = this.on, n = this.chat.moment(p, me, when); if (p.held && p.v < .6) n.near.add('light'); if (s.climbs?.(p)) n.near.add('hill'); return Object.assign(n, { who: [who], two: true, time: 99 }); }
  // "On your left!" belongs to all runners, so a club takes the short ones of those who run alone. What the last one says to it comes from their own lines
  late(side, me, when) { const p = this.on.cast.at(-1), n = this.now(p, 'last', me, when); n.near.add(side); return this.chat.choose(this.chat.lines.filter((q) => q.who?.includes('last') && q.near?.includes(side) && fits(q, n)))?.say; }
  call(what, p, me, when) { const side = what === 'left' || what === 'right', n = this.now(p, side ? 'jog' : 'pack', me, when); n.near.add(what); const l = this.chat.lines.filter((q) => (side ? q.say.length < 18 && q.who?.includes('jog') : q.pass) && q.near?.includes(what) && fits(q, n));
    // The optional passing remark is said once. Warnings relayed down the
    // line must still be available every time somebody is in the way.
    return side ? this.chat.choose(l) : l[Math.floor(this.chat.people.rnd() * l.length)];
  }
  pick(p, who, me, when) {
    const n = this.now(p, who, me, when), { event } = this.on, own = (n.quiet ? [] : (who === 'last' ? event.behind : event.lines) || []).map((q) => q.say ? q : { say: q }), all = this.chat.lines.filter((q) => q.who?.includes(who) && !q.pass && fits(q, n)), long = (q) => answers(q).length > 1;
    if (this.chant && who === 'pack' && abs(me.v) < 3.5) { this.chant = false; const l = this.chat.choose(all.filter(long)); if (l) return l; }
    if (own.some((q) => q.then) && this.chat.people.rnd() < .6) { const l = this.chat.choose(own); if (l) return l; }      // what only this club says
    return this.chat.choose([...all.filter((q) => !long(q)), ...own]);
  }
}
