// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How people find their way round what doesn't move for them: geese that stand on the path, and for whoever runs, somebody slower. They
// look a few metres ahead and choose the line that keeps clear of everything, seen from the path and not from where they face, so that
// nobody wavers. Two side by side go one behind the other where it gets narrow. Runners pass on the left if they can, and `p.call` says
// on which side, for life/calls.js. Places beside a path are metres to the right of its middle, as the walker sees it. Loaded after the start.
const { cos, sin, max, min, abs, hypot, PI } = Math, Q = {}, clamp = (v, a, b) => min(b, max(a, v));
export const CLEAR = .72, SLOW = .3, SEE = 9, LEAST = .5, PATIENCE = 90;          // metres kept from the middle of a goose; how much slower somebody has to be to be passed, m/s; how far ahead runners look; the least distance to a goose; how many looks, about 15 a second, somebody waits for a goose

export class Around {
  constructor(people) { this.people = people; }
  // geese ahead of x, y, as [metres ahead, metres to the right]
  geese(x, y, c, s, far, behind = .55, out = []) { for (const g of this.people.geese?.list || []) { const dx = g.x - x, dy = g.y - y, f = dx * c + dy * s, e = dx * s - dy * c; if (f > -behind && f < far && abs(e) < 4) out.push([f, e]); } return out; }
  // The best line between lo and hi. own: where they are, pref: where they would like to be. what: [side, metres to keep, how much that matters]. wide: how far a companion or a dog reaches to the left and right
  line(own, pref, lo, hi, what, [l, r] = [0, 0]) {
    let best = pref, least = 1e9; for (let o = lo; o <= hi + .01; o += .12) { let k = .35 * abs(o - pref) + .12 * abs(o - own); for (const [e, room, much] of what) { const near = max(0, o + l - e, e - o - r); if (near < room) k += much * (room - near) / room + (near < room * .6 ? much : 0); } if (k < least) { least = k; best = o; } } return best;
  }
  // Sets p.want and p.drag for somebody on a walk. False if there is nothing special ahead, then they go as always
  look(p, me) {
    const P = this.people, runs = p.role === 'jog' || p.flee > 0, L = p.w.line, far = runs ? SEE : 6;
    const blocked = p.blocked > P.time, mate = blocked && P.companions.get(p);
    if (!runs && !blocked && !P.geese?.flocks.length) { p.tuck = p.sidle = 0; return false; }
    L.at(clamp(p.s, 0, L.L), 0, Q); const a = Q.a + (p.dir < 0 ? PI : 0), c = cos(a), s = sin(a), x = p.x + p.ox, y = p.y + p.oy, own = (x - Q.x) * s - (y - Q.y) * c, geese = this.geese(x, y, c, s, far, p.tuck ? 2.2 : .55); let slow = null, first = far;
    const ahead = []; for (const q of P.list) { if (q === p || q.with === p || p.with === q) continue; const dx = q.x + q.ox - x, dy = q.y + q.oy - y, f = dx * c + dy * s, e = dx * s - dy * c; if (f < (mate && q.still ? -3 : -.5) || f > far || abs(e) > 3) continue; const v = q.v * cos(q.a - a); ahead.push([q, f, e, v]); if (runs && !q.still && v > .2 && v < p.pace - SLOW && f > 0 && f < first && abs(own + e - p.lat) < 1) { slow = q; first = f; } }
    if (!me.ghost && abs(me.z - p.z) < 2) { const dx = me.x - x, dy = me.y - y, f = dx * c + dy * s, e = dx * s - dy * c, v = abs(me.v) * cos(me.a - a); if (f > -.5 && f < far && abs(e) < 3) { ahead.push([me, f, e, v]); if (runs && v > -.2 && v < p.pace - SLOW && f > 0 && f < first && abs(own + e - p.lat) < 1) { slow = me; first = f; } } }
    p.tuck = geese.length ? 1 : 0; p.sidle = 0; if (!geese.length && !slow && !blocked) { p.passing = null; return false; }
    // geese count from afar, people once they are near, because they move. Whoever is passed is passed on the left, if there is room
    const what = geese.map(([, e]) => [own + e, CLEAR, 14]); p.drag = 9;
    for (const [q, f, e, v] of ahead) { if (q === slow) { what.push([own + e, .8, 9], [own + e + 1.1, 1.05, .8]); } else if (f < (v < 0 ? 5 : 3)) what.push([own + e, .6, 4]); if (f > .1 && abs(e) < .42 && f < (runs ? 1.5 : 1.1) && v < p.v && v > -.3) p.drag = min(p.drag, max(.35, v * .95)); }
    const I = Math.floor(x / 6), J = Math.floor(y / 6); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const b of P.things.get(`${I + i},${J + j}`) || []) { const dx = b.x - x, dy = b.y - y, f = dx * c + dy * s; if (f > -.3 && f < 4) what.push([own + dx * s - dy * c, b.r + .35, 8]); }
    const room = (at, side) => P.within(p.w, clamp(at, 0, L.L), side * 9 * p.dir) * p.dir, to = p.s + p.dir * min(far, 4), lo = max(room(p.s, -1), room(to, -1), -1.45), hi = min(room(p.s, 1), room(to, 1), 1.45), side = this.line(own, p.lat, min(lo, hi), hi, what, mate ? [0, mate.beside] : p.role === 'dog' ? [-.5, 0] : undefined);
    p.want = side - p.lat; p.quick = runs ? 1.3 : .9;
    // nobody walks into a goose: whoever hasn't got round it yet stops and steps to the side. If there is no way past, they turn back after a while
    for (const [f, e] of geese) if (f > 0 && f < .8 + p.v * .5 && abs(e) < .5) { p.drag = min(p.drag, f < .95 ? 0 : .6); if (abs(side - own) > .1) p.sidle = side > own ? 1 : -1; } p.stuck = p.drag < .05 && !p.sidle ? (p.stuck || 0) + 1 : 0; if (p.stuck > PATIENCE) this.back(p);
    if (slow && p.passing !== slow) { const e = own + ahead.find((o) => o[0] === slow)[2]; if (first < 6.5 && abs(side - e) > .55) { p.passing = slow; p.call = { side: side < e ? 'left' : 'right', to: slow, t: 0 }; if (slow !== me) slow.heard = { side: side < e ? 1 : -1, t: 2.5 }; } } return true;
  }
  // turns round on the spot and goes back the way they came, on the same side of the path
  back(p) { const side = p.lat + p.off; p.dir *= -1; p.ready = p.onward = null; p.stuck = 0; p.off = p.want = -side - p.lat; p.v = min(p.v, .3); for (const q of this.people.list) if (q.with === p) { q.dir = p.dir; q.v = p.v; } }
  // a step to the side while standing in front of a goose, and never closer to one than this, whatever else goes on. Whoever swings round at
  // the end of a path leaves its line for a moment, so here only counts where they really move: with a goose there they slow down
  keep(p, dt, fast = 1.6) { if (p.sidle) { p.x += sin(p.a) * p.sidle * .7 * dt; p.y -= cos(p.a) * p.sidle * .7 * dt; } for (const g of this.people.geese.list) { const x = p.x + p.ox - g.x, y = p.y + p.oy - g.y; if (abs(x) + abs(y) > 2.4) continue; const d = hypot(x, y) || .01, f = -x * cos(p.a) - y * sin(p.a); if (f > 0 && f < .6 + p.v * .4 && abs(x * sin(p.a) - y * cos(p.a)) < .55) p.v = max(min(p.v, .5), p.v - 9 * dt); if (d < LEAST) { const k = min(LEAST - d, max(fast, p.v > 1 ? 5 : 0) * dt) / d; p.x += x * k; p.y += y * k; } } }
  // The same for the runners of a club: how far to the side of their usual place in the pack, or null when no goose is in the way
  pack(p, c, s, lo, hi) { const g = this.geese(p.x, p.y, c, s, SEE); if (!g.length) return null; for (const [f, e] of g) if (f > 0 && f < .8 + p.v * .35 && abs(e) < .45) p.stop = f < .85 ? .15 : .8; return this.line(p.lane, p.home, lo, hi, g.map(([, e]) => [p.lane + e, CLEAR, 14])); }
}
