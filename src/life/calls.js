// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What runners call out when they pass somebody ("On your left!"), and what is said when a goose has had enough of somebody. The words are in
// cities/<city>/lines.json: near left or right for the runners, with the side they really pass on, and charged, glare and watching for the
// goose. A call comes now and then, not each time, a little sooner when it is you who is passed. Run clubs have life/shouts.js.
import { answers, fits, pause, read } from './chatter.js';
const { cos, sin, hypot, max } = Math, REST = [30, 110], YOURS = 14, FAR = 17;      // seconds between two calls, never twice the same; the least when you are passed yourself; metres to whoever calls

export class Calls {
  constructor(chat) { this.chat = chat; this.clear(); }
  clear() { this.now = null; this.then = null; this.rest = 0; this.wait = 6; }
  // true while there is something to say here
  step(dt, me, when) {
    const { chat } = this, P = chat.people; this.rest += dt; const s = this.now; if (s) { if (P.says === s && !s.p.gone && s.p.d < FAR + 9 && (s.t += dt) < s.long) return true; if (P.says === s) P.says = null; this.now = null; }
    const g = P.scare; if (g) { P.scare = null; return this.scare(g, me, when); }
    if (this.then) { const q = this.then; if ((q.t -= dt) > 0) return true; this.then = null; const p = q.p || this.watcher(q.not, me), text = p && (q.text || this.word('watching', p, me, when)?.say); if (p && !p.gone && this.sees(p, me) && text) return this.say(p, text); return false; }
    if (chat.talk || P.says) return false; for (const p of P.list) { if (p.d > FAR) break; const c = p.call; if (!c) continue; if ((c.t += dt) > 1.6 || c.to.gone) { p.call = null; continue; } const you = c.to === me; if (this.rest < (you ? YOURS : this.wait) || p.d < .8 || (!you && !this.sees(p, me))) continue; p.call = null; if (this.pass(p, c, you, me, when)) return true; } return false;
  }
  sees(p, me) { return p.d < FAR && ((p.x - me.x) * cos(me.look) + (p.y - me.y) * sin(me.look)) > p.d * .5; }
  say(p, text, edge = false) { const { chat } = this; this.now = chat.people.says = { p, text, t: 0, long: read(text), edge }; chat.wait = max(chat.wait, 14); return true; }
  // a line for this moment. two: is there somebody to answer?
  word(what, p, me, when, two = false) { const { chat } = this, n = chat.moment(p, me, { ...when, two }); n.near.add(what); n.time = 99; n.own = null; if (p.run !== undefined) n.who = ['pack', 'jog']; return chat.choose(chat.lines.filter((q) => q.near?.includes(what) && !q.pass && fits(q, n)), true); }
  pass(p, { side, to }, you, me, when) {
    const l = this.word(side, p, me, when, !you && !to.child); if (!l) return false; this.rest = 0; this.wait = REST[0] + this.chat.people.rnd() * (REST[1] - REST[0]); this.chat.heard(l.say); const a = answers(l)[0]; if (a && !you) this.then = { p: to, text: a, t: pause(l.say, a) }; return this.say(p, l.say, you);      // it comes from behind you: the words stand at the edge of the picture
  }
  // Whoever the goose is after has the word at once. Afterwards somebody who saw it may have a remark, more often than not nobody does
  scare({ p, how }, me, when) {
    const { chat } = this, P = chat.people; chat.talk = null; chat.shouts.queue.length = 0; this.then = null; chat.wait = max(chat.wait, 14); if (P.rnd() < .4) this.then = { not: p, t: 2.6 }; if (p === me || p.gone || !this.sees(p, me)) return !!this.then;
    const l = this.word(how === 'glare' ? 'glare' : 'charged', p, me, when); if (!l) return false; chat.heard(l.say); return this.say(p, l.say);
  }
  watcher(not, me) { return this.chat.people.list.find((p) => p !== not && p.with !== not && p.d > 1.5 && p.d < 13 && !(p.flee > 0) && this.chat.talks(p) && this.sees(p, me) && (not.x === undefined || hypot(p.x - not.x, p.y - not.y) < 14)) || null; }
}
