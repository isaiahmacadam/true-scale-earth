// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the gull goes when it has had enough of everybody: a flat roof with a nest, and around it what it has brought home over time.
// Every piece has a day it came from, see KEEPS. In summer there is a chick in the nest; from September on it is as large as its
// parents, still brown, and comes down to the beach to ask whether there is anything to eat. The place is in cities/<city>/gull-life.json.
import { flit } from './flit.js';
import { strideLength } from '../world/gait.js';

const { cos, sin, hypot, min, max, abs, PI } = Math, wrap = (a) => Math.atan2(sin(a), cos(a)), ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
// what has to have happened, and how often, for a thing to lie there; its name in world/trinkets.js
export const KEEPS = { foil: ['took', 1], cork: ['took', 9], spoon: ['took', 25], shades: ['head', 1], coin: ['bus', 1], boat: ['ferry', 1], key: ['seaplane', 1], shell: ['worm', 2], bead: ['beaten', 1], puck: ['proud', 2], mitten: ['winter', 1], flag: ['july', 1] };
export const kept = (did) => Object.keys(KEEPS).filter((k) => (did[KEEPS[k][0]] || 0) >= KEEPS[k][1]);
// a chick from the middle of June to the end of August, then a young bird, and in spring it goes its own way
export const age = (month) => (month >= 6 && month <= 8 ? 'chick' : month >= 9 || month <= 3 ? 'young' : null);
const SEEN = 75, VISIT = 130, ASK = .85;                // m from which it is drawn; s between two visits; m it keeps from its parent

export class Home {
  // at: [east, north] of the roof. top(x, y): how high it is there. store: what has happened so far. flock(): life/gulls.js. on(what): 'fed'
  constructor({ at, store, flock, lunch, top, on = () => {}, call = () => {} }) { Object.assign(this, { at, store, flock, lunch, top, on, call }); this.did = store.get('gull.did', {}); this.kid = null; this.wait = 30; }
  // something happened that it may want to remember
  note(what) { this.did[what] = (this.did[what] || 0) + 1; this.store.set('gull.did', this.did); }
  // put: world/trinkets.js, drawn while somebody is close enough to see it
  draw(put, x, y) {
    if (!this.near(x, y, SEEN)) return; const z = this.z = this.top(...this.at) + .01; if (!(z > -50)) return; const [X, Y] = this.at; put('nest', { x: X, y: Y, z, a: .4 }, 1.7);
    kept(this.did).forEach((k, i) => { const n = Object.keys(KEEPS).indexOf(k), a = n * 2.4 + .5, d = .62 + (n % 3) * .17; put(k, { x: X + cos(a) * d, y: Y + sin(a) * d, z: z + .004, a: n * 1.9 }, k === 'boat' || k === 'mitten' ? 1.15 : 1.35); });
  }
  near(x, y, d) { return hypot(x - this.at[0], y - this.at[1]) < d; }

  // the young one is a gull of the flock that moves itself, see `act` in life/gulls.js
  bring(kind, x, y, z, a, state) { const F = this.flock(); if (!F?.list) return null; const g = { x, y, z, a, v: 0, vz: 0, size: kind === 'chick' ? .5 : .98, tone: .6, young: kind === 'chick' ? 1.6 : 1, state, open: state === 'glide' ? 1 : 0, legs: 1, tread: 1, stride: 0, power: 0, beat: 0, bank: 0, pitch: 0, neck: .8, head: 0, peck: 0, gape: 0, t: 0, kind, act: () => {} }; F.list.push(g); this.kid = g; return g; }
  away() { const F = this.flock(), i = F?.list.indexOf(this.kid) ?? -1; if (i >= 0) F.list.splice(i, 1); this.kid = null; this.wait = VISIT; }
  step(dt, r, { month = 7, night } = {}, on = true) {
    const is = age(month), g = this.kid, f = r.fl, here = this.near(r.x, r.y, SEEN); if (g && g.kind !== is) { this.away(); return; } this.wait = max(0, this.wait - dt);
    if (!g) {
      if (!is || !this.at) return; if (here && this.z > -50) { const a = 4.27; this.bring(is, this.at[0] + cos(a) * (is === 'chick' ? .05 : .66), this.at[1] + sin(a) * (is === 'chick' ? .05 : .66), this.z + (is === 'chick' ? .05 : 0), 1, 'stand').roof = true; return; }
      // down on the beach it comes when its parent stands about with something to eat, or for long enough
      if (is !== 'young' || night || !on || this.wait || !f?.bird || f.up || f.perch || f.wet !== null || !this.near(r.x, r.y, 420) || this.lunch.quiet(r.x, r.y)) { this.about = 0; return; } this.about = (this.about || 0) + dt * (this.lunch.carry ? 3 : 1); if (this.about < 9) return; this.about = 0;
      const a = r.a + PI + .7, x = r.x + cos(a) * 30, y = r.y + sin(a) * 30; this.bring(is, x, y, max(r.z + 8, r.sky.top(x, y) + 2), a + PI, 'glide').v = 8; return;
    }
    g.t += dt; const d = hypot(r.x - g.x, r.y - g.y), to = Math.atan2(r.y - g.y, r.x - g.x); if (g.roof ? !this.near(r.x, r.y, SEEN + 15) : d > 110) { this.away(); return; } const parent = on && f?.bird && !f.up && abs(r.z - g.z) < 1;
    if (g.state === 'glide') this.wing(g, r, dt, d); else if (g.bye) { g.state = 'glide'; g.open = 1; g.legs = 0; } else if (!g.roof && (!parent || g.t > 34 || g.fed > 9) && d > .5) { g.bye = true; g.v = 4; g.vz = 2; } else this.ask(g, dt, d, to, parent);
  }
  wing(g, r, dt, d) {
    g.beat += dt * 2.9; g.power = ease(g.power, d > 14 && !g.bye ? .2 : 1, 3, dt); g.head = g.neck = g.gape = 0; if (g.bye) { flit(g, ...this.at, 40, dt, { top: 11, sky: r.sky }); g.legs = max(0, g.legs - dt * 3); if (d > 75) this.away(); return; }
    g.goal ||= [r.x + cos(r.a + .8) * 2.6, r.y + sin(r.a + .8) * 2.6]; const [x, y] = g.goal, z = r.t.surface(x, y, r.z + .6), left = flit(g, x, y, z, dt, { top: 9, sky: r.sky, slow: true }); if (left < 5) { g.legs = min(1, g.legs + dt * 3); g.pitch = ease(g.pitch, .3, 4, dt); } if (left < .1 || g.t > 25) { Object.assign(g, { state: 'stand', z, v: 0, vz: 0, bank: 0, pitch: 0, t: 0 }); }
  }
  // hunched, the bill up and open, two steps after whoever has something; and never full
  ask(g, dt, d, to, parent) {
    g.open = max(0, g.open - dt * 2.6); g.power = 0; const want = parent && d < 9 && !(g.fed < 5), L = this.lunch, off = wrap(to - g.a); g.a = wrap(g.a + min(2.6 * dt, max(-2.6 * dt, d < 14 ? off : 0))); g.head = ease(g.head, d < 14 ? min(1, max(-1, off)) : sin(g.t * .5) * .8, 5, dt);
    const go = want && !g.roof && d > ASK && abs(off) < .8 ? min(1.1, (d - ASK) * 1.5 + .15) : 0; g.v = ease(g.v, go, 6, dt); g.state = g.v > .03 ? 'walk' : 'stand'; if (g.v > .03) { g.x += cos(g.a) * g.v * dt; g.y += sin(g.a) * g.v * dt; g.stride = (g.stride + g.v * dt / strideLength(g.v) / g.size) % 1; }
    const nod = max(0, sin(g.t * 7.5)); g.neck = ease(g.neck, want ? .95 - .5 * nod : .7, 9, dt); g.pitch = ease(g.pitch, want ? .16 : 0, 5, dt); g.gape = want ? .25 + .75 * nod : 0; if (want && (g.cry = (g.cry ?? 1) - dt) < 0) { g.cry = 3.5 + (g.t * 7 % 4); this.call(g); }
    if (g.fed !== undefined) { g.fed += dt; g.peck = g.fed < 2 ? .5 + .5 * sin(g.fed * 12) : max(0, g.peck - dt * 5); return; } if (!want || !L.carry || d > ASK + .45 || this.lunch.rider.fl.still < .3) { g.near = 0; return; } if ((g.near = (g.near || 0) + dt) < 1.1) return;
    const { points } = L.carry; L.drop(); L.rivals.forEach((e) => L.calm(e)); L.rivals = []; g.fed = 0; this.on('fed', points);
  }
}

// what the mind (mind.js) makes of it: now and then it goes home, sits there for a while, and comes back down
export const homing = (home) => ({ weight: 1.1, most: 110, when: (m, r) => { const H = home(); return H && !H.near(r.x, r.y, 15) && H.near(...m.here, 260) && H.top(...H.at) > -50 && { p: { x: H.at[0] - 1.3, y: H.at[1] - .6, z: H.top(...H.at) }, for: m.rnd(25, 50) }; },
  step(m, r, f, dt, d) { if (f.up) { if (d.sat) return true; m.down(r, f, d.p); return false; } d.sat = (d.sat || 0) + dt; m.stay(r, f, dt, ['look', 'preen', 'nap', 'look', 'stretch']); if (d.sat < d.for) return false; m.off(); return false; } });
