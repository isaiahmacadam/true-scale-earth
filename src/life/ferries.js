// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small passenger ferries that go back and forth between their stops by themselves. Where they go, when, and what is painted on them
// belongs to the city: see models/false-creek-ferries.js there. They come alongside the dock, one boat at a time, keep to the right on
// the water, ride on the waves, and close to you they push the water aside, so that moored boats rock.
import * as THREE from 'three';
import { kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { KINDS, letters, littleFerry, print } from '../world/little-ferries.js';
import { ride, stand } from '../world/fleet.js';
import { Shape, float } from '../world/decks.js';
import { BOARDING } from '../world/marina.js';
import { swell } from '../world/swell.js';
import { Way } from './air.js';

const CRUISE = 3.1, WAIT = 22, EASE = 26, SEEN = 1400;    // m/s (6 knots), s at a stop, m to get up to speed, m
const CLOSE = 110, READ = 70, LANE = 4.5, OFF = 52;       // m: full model up to here, its letters, half the space between two directions, how far off a boat waits for a free dock
const GAP = .28;                                          // m of water, and the fenders, between a boat and the dock
const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

// The way from one stop to the next. A stop is [east, north, heading], a place on the edge of the dock: a boat with that heading has the
// dock on its left. `flip` puts it the other way round. It leaves forward and away from the dock, keeps to the right of the middle line,
// and comes in along the dock. Where the way out or in lies behind it, it turns on a short arc beside the dock.
function leg(A, B, line, beam) {
  const by = ([x, y, a, flip], ahead, off) => { const h = flip ? a + Math.PI : a, o = off + beam / 2 + GAP; return [x + Math.cos(h) * ahead + Math.sin(a) * o, y + Math.sin(h) * ahead - Math.cos(a) * o]; };
  const mid = line.map((p, i) => { const a = dir(line[i - 1] || A, line[i + 1] || B); return [p[0] + Math.sin(a) * LANE, p[1] - Math.cos(a) * LANE]; }), back = ([x, y, a, flip], p, way) => Math.cos(dir([x, y], p) - a) * (flip ? -1 : 1) * way < .1, out = back(A, line[0], 1), home = back(B, line.at(-1), -1);
  return new Way([by(A, 0, 0), ...(out ? [by(A, 4.5, 1.6), by(A, 5.5, 6.5), by(A, 1, 10)] : [by(A, 7, 1.6), by(A, 14, 6)]), ...mid, ...(home ? [by(B, -1, 10), by(B, -5.5, 6.5), by(B, -4.5, 1.6)] : [by(B, -14, 6), by(B, -7, 1.6)]), by(B, 0, 0)], 3);
}

export class Ferries {
  // stops: { name: [east, north, heading] }; lines: { 'a b': [[east, north], ...] }, the middle of the water between two stops
  // boats: [{ stops: [name, ...], kind, tone, slot: which name is painted on it, at: where it starts, 0 to 1 }]; hours: [first, last]
  constructor({ stops, lines, boats, hours = [0, 24], words }, sea) {
    this.group = new THREE.Group(); this.sea = sea; this.t = 0; this.hours = hours; this.docks = {}; const mat = kitMaterial({ key: 'small', slim: true }), ink = typeof document === 'undefined' ? null : {}, kinds = [...new Set(boats.map((b) => b.kind))];
    this.draw = Object.fromEntries(kinds.map((kind) => {
      const own = boats.filter((b) => b.kind === kind), n = own.length, make = (g, m, name, size) => { g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(n * size), size)); const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.receiveShadow = true; this.group.add(q); return q; };
      const full = make(slim(littleFerry(kind, false)), mat, 'tone', 4), low = make(slim(littleFerry(kind, true)), mat, 'tone', 4); full.castShadow = true; const text = words[own[0].firm]; let paint = null; if (ink) { paint = make(letters(kind), ink[own[0].firm] ||= print(text), 'slot', 1); paint.renderOrder = 2; } return [kind, { full, low, paint }];
    }));
    for (const [x, y] of Object.values(stops)) BOARDING.push([x, y, 3]);      // no rail where people get on
    this.boats = boats.map(({ stops: S, kind, tone = '#ffffff', slot = 0, at = 0 }, k) => {
      const round = [...S.keys(), ...[...S.keys()].slice(1, -1).reverse()].map((i) => S[i]), between = (a, b) => lines[`${a} ${b}`] || [...lines[`${b} ${a}`]].reverse(), n = round.length;
      // at every stop the boat lies the way that needs the least turning, and turns to the left where it goes back, so that two lanes don't cross
      const berths = round.map((name, i) => { const [x, y, a] = stops[name], before = between(round[(i + n - 1) % n], name).at(-1), after = between(name, round[(i + 1) % n])[0], o = dir(before, [x, y]), q = dir([x, y], after); return [x, y, a, Math.cos(a - o) + Math.cos(a - q) + .2 * (Math.sin(a - o) + Math.sin(q - a)) < 0]; });
      const legs = round.map((name, i) => { const j = (i + 1) % n, w = leg(berths[i], berths[j], between(name, round[j]), KINDS[kind].B); w.from = name; w.to = round[j]; w.ends = [berths[i], berths[j]].map(([, , a, flip]) => flip ? a + Math.PI : a); return w; }), c = new THREE.Color(tone);
      return { legs, kind, size: KINDS[kind], tone: [c.r, c.g, c.b, 1], slot, start: at, k, leg: 0, s: 0, rest: 0, x: 0, y: 0, a: null, v: 0, late: 0, gone: false, state: new Float32Array(6), seed: k * .37 };
    });
    this.spread(); const shapes = Object.fromEntries(kinds.map((k) => [k, new Shape(() => littleFerry(k, true), .15)]));
    float({ near: (x, y, reach, see) => { for (const b of this.boats) if (!b.gone && b.a !== null && Math.hypot(b.x - x, b.y - y) < b.size.L / 2 + reach) see(b, shapes[b.kind], b); } });      // solid, and they take along who stands on them
  }
  // where every boat is in the middle of the day
  spread() { this.docks = {}; for (const b of this.boats) { let go = b.start * b.legs.reduce((n, l) => n + l.length, 0); b.leg = 0; while (go > b.legs[b.leg].length) go -= b.legs[b.leg++].length; b.s = go; b.rest = 0; b.a = null; b.gone = false; const p = b.legs[b.leg].pose(b.s, 4); b.x = p.x; b.y = p.y; } }
  open(h) { return h === undefined || h >= this.hours[0] && h < this.hours[1]; }
  // the clock was moved: all boats out, or all away for the night
  clock(h) { const last = this.hour; this.hour = h; if (h === undefined || last !== undefined && Math.abs(h - last) < .3) return; this.spread(); if (!this.open(h)) for (const b of this.boats) this.home(b); }
  home(b) { b.gone = true; b.rest = b.v = 0; if (b.s > 0) b.leg = (b.leg + 1) % b.legs.length; b.s = 0; b.a = null; for (const d in this.docks) if (this.docks[d] === b) delete this.docks[d]; }
  // Is another boat in the way? One that goes the same way or lies still is followed. Where two would meet within 9 seconds, the later
  // one in the list waits until the other is past. Who leaves a dock goes before who waits for it
  blocked(b, a) {
    const c = Math.cos(a), s = Math.sin(a); for (const o of this.boats) {
      if (o === b || o.gone || this.docks[o.legs[o.leg].to] === b && !o.rest) continue; const x = o.x - b.x, y = o.y - b.y, d = Math.hypot(x, y); if (d > 34) continue; const ahead = x * c + y * s, side = Math.abs(y * c - x * s), along = Math.cos((o.a ?? 0) - a) > .3;
      if (ahead > 1 && d < 15 && side < 3.4 && (along || o.rest > 0)) return 2; if (o.k > b.k || o.rest > 0) continue;
      const u = Math.cos(o.a ?? 0) * o.v - c * CRUISE, v = Math.sin(o.a ?? 0) * o.v - s * CRUISE, t = -(x * u + y * v) / (u * u + v * v || 1); if (t > 0 && t < 9 && Math.hypot(x + u * t, y + v * t) < 5.5) return 1;
    } return 0;
  }
  update(dt, w = {}) {
    this.t += dt; this.clock(w.hour); const open = this.open(w.hour), wave = (x, y) => swell(x, y) + (w.ripples?.height(x, y) ?? 0), you = (b) => Math.hypot(b.x - (w.x ?? 1e9), b.y - (w.y ?? 0)); for (const k in this.draw) for (const m of Object.values(this.draw[k])) if (m) m.count = 0;
    for (const b of this.boats) {
      const way = b.legs[b.leg]; let speed = 0;
      if (b.gone) { if (!open || this.docks[way.from]) continue; b.gone = false; b.rest = WAIT; this.docks[way.from] = b; const p = way.pose(0, 4); b.x = p.x; b.y = p.y; }       // the first boat of the morning
      else if (b.rest > 0) { b.rest -= dt; if (b.rest <= 0) { if (!open) { b.rest = 1; if (you(b) > 200) { this.home(b); continue; } } else if (b.s > 0) { b.leg = (b.leg + 1) % b.legs.length; b.s = 0; } } }
      else {
        const left = way.length - b.s; if (left < OFF + 14 && !this.docks[way.to]) this.docks[way.to] = b; if (b.s > 36 && this.docks[way.from] === b && way.from !== way.to) delete this.docks[way.from];
        const end = this.docks[way.to] === b ? left : left - OFF; speed = end < .3 && end !== left ? 0 : CRUISE * Math.min(1, .12 + b.s / EASE, .12 + Math.max(0, end) / EASE); const wait = speed && this.blocked(b, way.pose(b.s, 4).a); if (wait === 1) b.late += dt; else b.late = 0; if (wait === 2 || wait === 1 && b.late < 15) speed = 0;       // nobody waits forever for one who crosses
         b.v += Math.max(-dt * 1.2, Math.min(dt * .6, speed - b.v)); speed = b.v; b.s += speed * dt; if (b.s >= way.length) { b.s = way.length; b.rest = WAIT; b.v = 0; }
      }
      const now = b.legs[b.leg], p = now.pose(b.s, 4), near = Math.min(b.s, now.length - b.s); if (near < 5) p.a += turn(now.ends[+(b.s > near)], p.a) * (1 - near / 5);       // flat against the dock
      b.a = b.a === null ? p.a : b.a + turn(p.a, b.a) * Math.min(1, dt * 1.6); b.x = p.x; b.y = p.y; w.afloat?.push([b.x, b.y, this.sea, speed]);
      const d = you(b), low = b.simple = d > CLOSE - (b.simple ? .5 : 0); if (d > SEEN) continue;
      const c = Math.cos(b.a), s = Math.sin(b.a), { L, B } = b.size, u = L * .42, v = B * .45, f = L / 7.6;
      if (d < 70 && w.ripples && speed > .4) { const k = speed / CRUISE; w.ripples.follow(w.x, w.y); w.ripples.press(b.x + c * 2.4 * f, b.y + s * 2.4 * f, 1.1, .16 * k, dt); w.ripples.press(b.x - c * 1.5 * f, b.y - s * 1.5 * f, 1.3, .12 * k, dt); w.ripples.churn(b.x - c * 3.9 * f, b.y - s * 3.9 * f, .7, dt * 1.6 * k); }
      ride(b.state, 0, dt, swell(b.x + c * u, b.y + s * u), swell(b.x - c * u, b.y - s * u), wave(b.x - s * v * 2, b.y + c * v * 2), wave(b.x + s * v * 2, b.y - c * v * 2), L, B, this.t, b.seed); b.z = this.sea + b.state[0]; b.up = b.p = b.state[2] + .012 * speed / CRUISE; b.bank = b.q = b.state[4];
      const D = this.draw[b.kind], put = (m, name, value) => { const a = m.geometry.attributes[name]; a.array.set(value, m.count * a.itemSize); a.needsUpdate = true; stand(m.instanceMatrix.array, m.count++ * 16, b.x, b.y, b.z, b.a, b.up, b.bank, 1, 1, 1); m.instanceMatrix.needsUpdate = true; };
      put(low ? D.low : D.full, 'tone', b.tone); if (D.paint && d < READ) put(D.paint, 'slot', [b.slot]);
    }
    for (const k in this.draw) for (const m of Object.values(this.draw[k])) if (m) m.visible = m.count > 0;
  }
}
