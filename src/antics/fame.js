// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The city remembers. Where lunches go missing, sheets of paper appear on the lamp posts around, more of them the more often it
// happens, and at last a café puts up a board. They stay from one day to the next, and hang there for whoever walks by as well.
// Nothing ever appears before anybody's eyes. What is written on them is in cities/<city>/gull-life.json.

const { cos, sin, hypot, min, max, floor } = Math, FROM = 3, MOST = 14, UNSEEN = 65, BOARD = 14;      // thefts until the first sheet; sheets in one place; m within which none appears or goes; thefts until the board comes
const LAMP_POST = { 8: .08, 11: .08 };                   // object kind -> m, how thick the post of a street lamp is at eye height. Here and not in play/lunch.js, see tests/gull-again.test.js
const HIGH = 1.62, REACH = 170, APART = 16;            // m: the middle of a sheet above the ground, how far from the middle of a place they hang, and how far from each other

export const sheetsFor = (n) => n < FROM ? 0 : min(MOST, 1 + floor((n - FROM) * .75));
const mix = (x, y) => { const v = sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - floor(v); };

export class Fame {
  // busy: the places in gull.json. store: what the browser keeps. city: near(x, y, r). load(): world/posters.js
  constructor({ busy, texts = [], boards = [], store, city, quiet = () => false, ground = null, load }) { Object.assign(this, { busy, texts, boards, store, city, quiet, ground, load }); this.n = store.get('gull.fame', {}); this.shown = []; this.t = 0; }
  get total() { return Object.values(this.n).reduce((a, b) => a + b, 0); }
  // one more lunch gone here
  add(x, y) { const b = this.busy.find((b) => hypot(b.at[0] - x, b.at[1] - y) < b.reach); if (!b) return; this.n[b.name] = min(999, (this.n[b.name] || 0) + 1); this.store.set('gull.fame', this.n); }
  // how much people are on their guard before anything has happened today
  get wary() { return min(.35, this.total * .012); }

  // the posts of a place that carry one, always the same ones, spread out
  posts(b) {
    const l = [], out = []; for (const t of this.city.near(b.at[0], b.at[1], REACH)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) { const r = LAMP_POST[o[i + 4]]; if (r && hypot(o[i] - b.at[0], o[i + 1] - b.at[1]) < REACH && !this.quiet(o[i], o[i + 1])) l.push({ x: o[i], y: o[i + 1], z: o[i + 2] + HIGH, a: o[i + 3] + Math.PI, r, k: mix(o[i], o[i + 1]) }); }
    l.sort((p, q) => p.k - q.k); for (const p of l) if (out.length < MOST && out.every((q) => hypot(p.x - q.x, p.y - q.y) > APART)) out.push(p); return out;
  }
  // all that should hang around here now
  wanted(x, y) {
    const l = []; for (const b of this.busy) { const n = this.n[b.name] || 0; if (n < FROM || hypot(b.at[0] - x, b.at[1] - y) > REACH + 260) continue; const paper = this.texts.map((t, i) => [t, i]).filter(([t]) => t.sheet !== 'board' && n >= (t.from || 0)); if (paper.length) for (const [k, p] of this.posts(b).slice(0, sheetsFor(n)).entries()) l.push({ ...p, i: paper[k % paper.length][1], id: `${p.x},${p.y}` }); const i = this.texts.findIndex((t) => t.sheet === 'board'), at = this.boards.find((q) => q.place === b.name); if (n >= BOARD && at && i >= 0) l.push({ i, x: at.at[0], y: at.at[1], a: at.at[2], z: this.ground ? this.ground(at.at[0], at.at[1]) : 0, r: 0, id: 'board ' + b.name }); }
    return l;
  }
  // looks after them every second or so; seen from (x, y)
  step(dt, x, y) {
    if ((this.t -= dt) > 0) return; this.t = 1.2; const jump = !this.at || hypot(this.at[0] - x, this.at[1] - y) > 90; this.at = [x, y]; if (this.total < FROM) return; if (!this.shown.length && !this.busy.some((b) => (this.n[b.name] || 0) >= FROM && hypot(b.at[0] - x, b.at[1] - y) < REACH + 260)) return;
    const want = this.wanted(x, y), far = (p) => jump || hypot(p.x - x, p.y - y) > UNSEEN, keep = this.shown.filter((p) => !far(p) || want.some((q) => q.id === p.id && q.i === p.i)), next = [...keep, ...want.filter((q) => far(q) && !keep.some((p) => p.id === q.id))]; if (next.length === this.shown.length && next.every((q) => this.shown.some((p) => p.id === q.id && p.i === q.i))) return;
    this.shown = next; if (this.view) this.view.put(next); else if (!this.loading && this.load) { this.loading = true; this.load().then((V) => { this.view = V(this.texts); this.view.put(this.shown); }).catch((e) => console.error('posters', e)); }
  }
  near(x, y, r) { return this.shown.some((p) => hypot(p.x - x, p.y - y) < r); }
}
