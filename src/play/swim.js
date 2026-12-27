// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Swimming, in metres and seconds, always at the surface. You wade in until the water carries you, and from then on your eyes ride a
// hand above it: softly over the waves, with a level horizon, and never below the surface. Beaches lead out again, low docks, boats and
// rafts can be climbed, and from anywhere one key brings you back to the nearest dry land. Knows nothing about any one city.
// Loads after the start. Without it, whoever falls in is put back on land as before, see dunk() in main.js.
import { SWITCH } from '../settings.js';
import { splatter } from '../world/splash.js';
import { beachAt, surge } from '../world/heave.js';
import { pools } from '../world/pool.js';
import { sea, swell } from '../world/swell.js';
import { stands } from './resume.js';

const { PI, abs, cos, exp, hypot, max, min, sin } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const SOLES = 1.66;                             // m, the eyes of somebody who stands, as in camera.js
const LOW = .31, STILL = .42;                          // m, how high they are above calm water while you swim, and with a steady camera
const CLEAR = .17;                                     // m, always at least this far above the water that is drawn here
const FLOAT = .95, STAND = .82;                        // m deep: from here on you swim, and where your feet find the ground again
const WET = .08, FORD = .35;                           // m deep: from here on it is wading, and as deep as wheels get through
const SHARE = .7, SLOW = 1.6, FAST = 11;               // how fast you swim against walking, and the least and most, km/h
const COMING = [.3, .6, .9];                           // s: so far ahead a swimmer sees the waves
const BODY = .32, STEP = .5;                           // m, half as wide as you are, and the highest step under water
const REACH = 1.3, OVER = 1.15;                        // m, how high above the water an edge can be to climb it, and how much taller a wall in between may be than that
const RIM = 95, PUSH = 3.7;                            // m from the end of the map, m/s: there a current turns you round
const CLIMB = 1.05;                                    // s
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

export class Swim {
  // steady: () => true while the camera is to stay as calm as it can
  constructor(rider, { steady = () => false } = {}) { this.r = rider; this.steady = steady; this.on = this.afloat = false; this.up = this.upV = this.off = this.offV = this.t = 0; this.phase = this.crawl = this.pull = 0; this.ledge = this.rise = this.had = null; this.look = 0; this.hit = 0; this.far = false; }

  // the still water at a place: the sea, a lake or a pool, or null on land. Open ground below the sea is under water, whatever the map calls it
  level(x, y, ponds = true) {
    const { sky, t } = this.r; for (const p of pools) if (x > p.b[0] && x < p.b[2] && y > p.b[1] && y < p.b[3] && inside(p.poly, x, y)) return p.z;
    if (sky.surf) { const [wear, away] = beachAt(sky.surf, x, y); if (wear > .02 && away > 0 && t.surface(x, y, sky.sea + 1) < sky.sea) return sky.sea; } return (ponds ? sky.lake?.(x, y, sky.ponds) : null) ?? sky.water(x, y) ?? (t.surface(x, y, sky.sea + 1) < sky.sea ? sky.sea : null);
  }
  // A lake height grid can follow the surface or the bank. Allow room for the swimmer's
  // feet in open water without changing the terrain or claiming a surveyed depth.
  lake(x, y, w) {
    const { sky } = this.r;
    return sky.swimming && sky.lake(x, y, sky.swimming) === w && sky.pond(x, y, w) === w;
  }
  // the ground under it. Off a beach it is as deep as the water looks, not as deep as the map says
  bed(x, y, w) { const { sky, t } = this.r, g = t.surface(x, y, w + .9); if (this.lake(x, y, w)) return min(g, w - SOLES + LOW); if (!sky.surf || g > w) return g; const [wear, away, deep] = beachAt(sky.surf, x, y); return wear > .02 && away > 0 && w === sky.sea ? max(g, w - deep) : g; }
  // how far waves lift the water here
  wave(x, y, w, s = 0) { const { sky } = this.r; return w !== sky.sea ? 0 : sky.surf ? surge(sky.surf, x, y, s) : swell(x, y, sea.t + s); }

  // Asked after every step on land: is this water? Then it takes over from there, and the rider is not put back
  enter(dt, pond = null) {
    const r = this.r; if (this.on || r.raft || (!r.walk && (r.spec.move || pond !== null))) return false;
    const w = pond ?? this.level(r.x, r.y, false); if (w === null || (r.z > w + .05 && (pond === null || r.air || !this.lake(r.x, r.y, w)))) return false; const g = this.bed(r.x, r.y, w), deep = w - g;
    // A grid height near the waterline is no evidence of a ford. Use the shore recovery unless the bed is deep enough to swim.
    if (pond !== null && deep <= FLOAT) return false;
    if (deep < WET) return true;
    if (!r.walk && deep < FORD && !r.air) { r.v -= r.v * min(1, (.5 + 9 * deep) * dt); return true; }      // wheels roll on through the shallows, slower and slower
    this.start(w, g); return true;
  }
  start(w = this.level(this.r.x, this.r.y), g = this.bed(this.r.x, this.r.y, w)) {
    const r = this.r, fall = r.air ? min(0, r.vz) : 0; if (!r.good) r.good = r.refuge?.(r.x, r.y); if (!r.walk) { const v = clamp(r.v, -6, 6); this.had = r.spec; r.walk = true; r.wx = cos(r.a) * v; r.wy = sin(r.a) * v; } else this.had = null;
    this.on = true; this.inLake = this.lake(r.x, r.y, w); this.w = w; this.g = g; this.afloat = w - g > FLOAT; this.up = this.upV = 0; this.off = r.z - this.goal(); this.offV = max(-6, fall); this.phase = this.t = 0; this.crawl = 0; this.ledge = this.rise = null; this.look = 0;
    r.air = r.on = false; r.vz = r.climb = r.want = 0; r.lean = r.pitch = r.steer = 0; r.lift = r.raft = null; r.swims = true; this.clear(); if (w - g > .5 || fall < -2) this.splash?.(clamp(.25 - fall / 8, .25, 1), !!this.had); this.begun?.();
  }
  stop() { if (!this.on) return; const r = this.r; this.on = this.afloat = false; r.swims = false; this.ledge = this.rise = null; this.ended?.(); }

  // where the soles would be: on the ground, or hanging below the eyes of a swimmer
  goal() { return this.afloat ? this.w + (this.steady() ? STILL : LOW) - SOLES : max(this.g, this.w - SOLES + LOW); }
  // is a place shut for a swimmer: a quay, a dock, a hull, a step too high to walk up under water?
  shut(x, y) { const w = this.w; return this.r.t.surface(x, y, w + .9) > (this.inLake ? w : max(this.g, w - 1)) + STEP && !this.lake(x, y, w); }
  // away from everything that is solid, a little at a time
  clear() {
    const r = this.r; let nx = 0, ny = 0; for (let i = 0; i < 12; i++) { const a = i * PI / 6, u = cos(a), v = sin(a); if (this.shut(r.x + u * BODY, r.y + v * BODY)) { nx -= u; ny -= v; } } const l = hypot(nx, ny); if (l > .01) { nx /= l; ny /= l; r.x += nx * .04; r.y += ny * .04; const into = (r.wx || 0) * nx + (r.wy || 0) * ny; if (into < 0) { r.wx -= into * nx; r.wy -= into * ny; } }
    r.floor = max(this.g, this.w - SOLES + LOW); r.gather?.(); const [px, py] = r.collide(r.x, r.y, .34); r.x += px; r.y += py; const p = hypot(px, py); if (p > 1e-4) { const into = (r.wx * px + r.wy * py) / p; if (into < 0) { r.wx -= into * px / p; r.wy -= into * py / p; } }
  }

  step(dt, inp) { this.r.lost = null; for (let left = min(dt, .1); left > 1e-6 && this.on; left -= .025) this.move(min(left, .025), inp); if (this.on && (this.look -= dt) <= 0) { this.look = .12; this.ledge = this.rise ? null : this.edge(); } }
  move(dt, inp) {
    const r = this.r; this.t += dt; if (this.rise) return this.haul(dt); const f = inp.go, s = inp.turn, l = max(1, hypot(f, s)), c = cos(r.a), n = sin(r.a), deep = this.w - this.g, pace = clamp(r.pace * SHARE, SLOW, FAST);
    // wading gets harder with every hand of water; swimming is steady, and both arms and legs give it a soft pulse
    const v = (this.afloat ? (f < 0 ? min(pace, 2.5) : f > 0 ? pace : min(pace, 3)) : min(r.pace, 14) * mix(.9, .42, smooth(0, FLOAT, deep))) / 3.6, beat = this.afloat && !this.steady() ? 1 + .08 * this.pull : 1, hold = this.afloat ? 1.5 : 5, k = 1 - exp(-dt * hold);
    r.wx = (r.wx || 0) + ((c * f + n * s) / l * v * beat - (r.wx || 0)) * k; r.wy = (r.wy || 0) + ((n * f - c * s) / l * v * beat - (r.wy || 0)) * k;
    const e = r.city.man.extent, rim = (d) => PUSH * clamp((RIM - d) / (RIM - 14), 0, 1) ** 2, cx = rim(r.x - e[0]) - rim(e[2] - r.x), cy = rim(r.y - e[1]) - rim(e[3] - r.y); this.far = hypot(cx, cy) > .6;
    const x = r.x, y = r.y, mx = (r.wx + cx) * dt, my = (r.wy + cy) * dt; r.x += mx; r.y += my; if (this.shut(r.x, r.y) && !this.shut(x, y)) { if (!this.shut(x + mx, y)) r.y = y; else if (!this.shut(x, y + my)) r.x = x; else { r.x = x; r.y = y; r.wx *= .5; r.wy *= .5; } }
    this.clear(); r.x = clamp(r.x, e[0] + 12, e[2] - 12); r.y = clamp(r.y, e[1] + 12, e[3] - 12); r.v = hypot(r.wx, r.wy); r.dist += r.v * dt;
    const was = this.goal(), w = this.level(r.x, r.y); if (w !== null) this.w = w; this.inLake = this.lake(r.x, r.y, this.w); this.g = this.bed(r.x, r.y, this.w); const now = this.w - this.g; if (now < STAND && r.sky.pond?.(r.x, r.y, r.z) != null) return this.land();
    if (now < WET * .5 || (w === null && this.g > this.w - .3)) return this.land();
    if (this.afloat ? now < STAND : now > FLOAT) this.afloat = !this.afloat; const to = this.goal(); if (abs(to - was) > .02) this.off += was - to;      // the change between standing and swimming is a soft one
    // which stroke: it changes over with the speed, and rests when you do
    const speed = r.v * 3.6, going = f > 0 && this.afloat; this.crawl += ((going && pace > 7 ? 1 : 0) - this.crawl) * min(1, dt * 2.2); this.phase += dt * (going ? mix(.42 + .05 * speed, .62 + .035 * speed, this.crawl) : .28); const q = this.phase % 1; this.pull = going ? mix(sin((q - .3) * 2 * PI), sin(q * 4 * PI) * .4, this.crawl) : 0;
    this.ride(dt, to);
  }
  // Up and down with the waves, always above the water that is drawn. A swimmer sees a wave coming and rises before it is there, so that even
  // a steep one near the beach lifts softly, and sinks after it. With a steady camera they stay up there and wait for the next one
  ride(dt, to) {
    const r = this.r, h = this.wave(r.x, r.y, this.w), calm = this.steady(), soon = this.afloat ? max(h, ...COMING.map((s) => this.wave(r.x, r.y, this.w, s))) : 0, goal = soon * (calm ? .8 : .9), W = !calm ? 3.6 : goal > this.up ? 2.6 : .35; this.upV += ((goal - this.up) * W * W - 2 * W * this.upV) * dt; this.up += this.upV * dt;
    const S = 5.2; this.offV += (-this.off * S * S - 2 * S * this.offV) * dt; this.off += this.offV * dt; const eye = to + SOLES + this.up + this.off, least = this.w + h + CLEAR, K = .07, d = clamp(.5 + (eye - least) / (2 * K), 0, 1);
    r.z = mix(least, eye, d) + K * d * (1 - d) - SOLES; r.base = r.floor = min(r.z, max(this.g, this.w - SOLES + LOW)); this.h = h;
  }
  // out of the water, onto ground that you can stand on
  land(z = this.g) { const r = this.r, up = r.z; this.stop(); r.base = r.floor = z; r.z = up > z && up < z + .4 ? up : max(up, z - .3); r.air = r.on = false; r.vz = 0; }

  // Is there an edge in front of you to climb onto: a dock, a raft, the deck of a boat, a low quay?
  edge() {
    const r = this.r, w = this.w; if (w - this.g < .5) return null; const top = (x, y) => max(r.t.surface(x, y, w + REACH + .02), r.city.decks?.deck(x, y, w + REACH + .02) ?? -1e9);
    for (const o of [0, .35, -.35, .7, -.7, 1.05, -1.05]) { const c = cos(r.a + o), s = sin(r.a + o); for (let d = .5; d <= 1.7; d += .2) { const z = top(r.x + c * d, r.y + s * d); if (z < w + .1 || z > w + REACH) continue; for (const in_ of [.4, .65]) { const x = r.x + c * (d + in_), y = r.y + s * (d + in_), q = top(x, y); if (abs(q - z) < .35 && this.room(x, y, q)) return { x, y, z: q }; } break; } }
    return null;
  }
  // room to stand there, and nothing but the edge itself on the way
  room(x, y, z) {
    const r = this.r, top = (u, v) => max(r.t.surface(u, v, z + .5), r.city.decks?.deck(u, v, z + .5) ?? -1e9); for (const [p, q] of [[.26, 0], [-.26, 0], [0, .26], [0, -.26]]) if (abs(top(x + p, y + q) - z) > .3) return false; if (r.t.surface(x, y, z + .5) > z - .1 && !stands(r, x, y, z, .26)) return false;
    const mx = x - r.x, my = y - r.y; for (const s of r.city.wallsNear(x, y)) {
      if (s.kind === 3 || s.top < z + .35 || s.bot > z + 1.6) continue; const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (hypot(x - s.ax - dx * t, y - s.ay - dy * t) < .27) return false;
      const D = mx * dy - my * dx; if (s.top > z + OVER && abs(D) > 1e-9) { const a = ((s.ax - r.x) * dy - (s.ay - r.y) * dx) / D, b = ((s.ax - r.x) * my - (s.ay - r.y) * mx) / D; if (a > 0 && a < 1 && b > 0 && b < 1) return false; }
    } return true;
  }
  // The nearest dry land: where you came from, a beach close by, or the nearest street or path. Never just any rock, because from there may be no way on
  ashore(street) {
    const r = this.r, { sky, t } = r, q = [], g = r.good, far = (o) => hypot(o.x - r.x, o.y - r.y); if (g && stands(r, g[0], g[1], g[3] ?? t.surface(g[0], g[1], this.w + 20))) q.push({ x: g[0], y: g[1], z: g[3] }); const n = street?.(r.x, r.y); if (n) q.push({ x: n.x, y: n.y });
    if (sky.surf) for (let d = 4; d < 130; d += 3) { let hit = null; for (let i = 0; i < 40 && !hit; i++) { const a = i / 40 * 2 * PI, x = r.x + cos(a) * d, y = r.y + sin(a) * d, [wear, away] = beachAt(sky.surf, x, y); if (wear < .4 || away > -2.5 || away < -13) continue; const z = t.surface(x, y, sky.sea + 4); if (z > sky.sea + .45 && z < sky.sea + 3 && stands(r, x, y, z, 1.5)) hit = { x, y, z }; } if (hit) { q.push(hit); break; } }
    const to = q.sort((a, b) => far(a) - far(b))[0]; return to && { ...to, a: Math.atan2(to.y - r.y, to.x - r.x) };
  }
  climb() { const r = this.r; if (!this.on || this.rise) return false; const to = this.edge(); if (!to) return false; this.ledge = null; this.rise = { t: 0, from: [r.x, r.y, r.z], to }; r.wx = r.wy = r.v = 0; this.hauled?.(); if (this.steady()) this.haul(CLIMB); return true; }
  // first up, then over the edge, in one soft move
  haul(dt) {
    const r = this.r, h = this.rise, { from, to } = h; h.t = min(1, h.t + dt / CLIMB); const e = (t) => { const k = clamp(t, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); }, u = e((h.t - .22) / .78); r.x = mix(from[0], to.x, u); r.y = mix(from[1], to.y, u); r.z = mix(from[2], to.z, e(h.t / .8)); r.base = r.floor = r.z; if (h.t < 1) return;
    this.stop(); r.base = r.floor = r.own = r.z = to.z; r.air = false; r.on = r.t.surface(to.x, to.y, to.z + .3) < to.z - .1; r.vz = 0; if (!r.on) r.good = [r.x, r.y, r.a, r.z];
  }
}

// What the game shows of it: the words, the button, the water that you stir and your own arms
const PER = SWITCH.key.replace('Key', '');
export class Swimming extends Swim {
  // game: the parts of main.js. dunk: the short fade that puts you back. splash: drops thrown up. by(keys, thumbs, buttons): the words for what is in your hands
  constructor(game, { by, store, dunk, splash, dry }) {
    super(game.rider, { steady: () => game.state.motion === 'off' }); Object.assign(this, { game, by, store, dunk, burst: splash, dry }); this.stroke = 0; this.told = 0; this.edgeTold = false;
    const b = this.button = document.createElement('button'); b.className = 'hud offer climb off'; b.innerHTML = 'Climb out <kbd class="kb">Space</kbd><kbd class="pb">A</kbd>'; b.onclick = () => this.climb(); game.ui.q('.aboard').after(b);
  }
  enter(dt, pond) { return !this.game.pilot.on && super.enter(dt, pond); }      // the autopilot is put back on its way instead
  get deep() { return this.on && !this.rise && this.w - this.g > .45; }
  get word() { return !this.afloat ? 'Wading' : this.crawl > .5 ? 'Swim fast' : 'Swim'; }
  splash(k, had) { const { r, game } = this, z = this.w; if (k > .3 || had) { this.burst.at(r.x, r.y, z); game.sound.splash?.(max(.4, k)); game.input.rumble(.8 * k); } game.ripples.follow(r.x, r.y); game.ripples.knock(r.x, r.y, .8, -4 * k); game.ripples.churn(r.x, r.y, 1.4, .7 * k); }
  begun() { const { game } = this; game.forget?.(); if (this.had) { this.kind = game.garage.land; game.garage.show(null); } game.ui.ways(game.garage, true); game.ui.root.classList.add('swims'); this.arms ||= import('../world/swimmer.js').then((m) => { this.arms = new m.Arms(game.scene); }).catch(() => {}); }
  ended() { this.game.ui.root.classList.remove('swims'); this.button.classList.add('off'); this.shown = false; if (this.had) { this.had = null; this.game.garage.show(this.game.garage.last === this.kind ? null : this.game.garage.last); } this.arms?.show?.(false); }
  hauled() { this.game.ripples.churn(this.r.x, this.r.y, 1, .5); splatter(this.r.x, this.r.y, this.w + .3, .35); }

  // To the nearest dry land, on what you rode when you fell in
  home() {
    const { r } = this, to = !this.rise && this.on && this.ashore(this.dry); if (!to) return; const had = this.had && this.kind; r.wx = r.wy = r.v = 0; this.dunk({ ...to, wet: false, say: 'Back on dry land', then: () => { this.stop(); if (had && r.walk) this.game.garage.use(had); this.game.ui.ways(this.game.garage, true); } });
  }

  // no arms in a photo, where the camera leaves the swimmer; back in the ride they come again
  hide() { this.arms?.show?.(false); }

  // once for every picture, after the camera has moved
  update(dt, playing, away) {
    const { game, r, by } = this, { ripples, camera } = game, arms = this.arms?.show ? this.arms : null; if (!this.on) return; const c = cos(r.a), s = sin(r.a);
    if (this.deep && !this.told++) game.ui.hint(this.store.get('swam', 0) > 2 ? by(`${PER} brings you back to land`, 'The button below brings you back to land', 'Y brings you back to land') : by(`Shift swims faster, ${PER} brings you back to land`, 'Push further to swim faster', 'RB swims faster, Y brings you back to land'), 6500);
    if (this.told === 1) { this.told++; this.store.set('swam', this.store.get('swam', 0) + 1); }
    if (this.far && this.t - (this.warned ?? -99) > 20) { this.warned = this.t; game.ui.hint(`The current carries you back. ${by(`${PER} brings you to land.`, 'The button below brings you to land.', 'Y brings you to land.')}`, 4000); }
    const ready = !!this.ledge && playing; if (ready !== this.shown) { this.shown = ready; this.button.classList.toggle('off', !ready); }
    // the body parts the water, the legs leave a little foam behind, and at a crawl every hand goes in with a splash
    if (ripples.each && dt > 0) {
      ripples.follow(r.x, r.y); const v = r.v; if (this.afloat) ripples.press(r.x + c * .1, r.y + s * .1, .55, .02 + .012 * v, dt); else if (v > .3) ripples.press(r.x, r.y, .5, .015 * v, dt); if (v > .5) ripples.churn(r.x - c * 1.5, r.y - s * 1.5, .55, dt * (this.afloat ? .25 + 1.5 * this.crawl : .5) * v);
      const beat = Math.floor(this.phase * 2 + .02); if (beat !== this.stroke) { this.stroke = beat; if (this.crawl > .5 && v > 1.2) { const side = beat % 2 ? 1 : -1, x = r.x + c * .75 + s * .2 * side, y = r.y + s * .75 - c * .2 * side; ripples.knock(x, y, .5, -.5); ripples.churn(x, y, .5, .3); splatter(x, y, this.w + .1, .12); } }
    }
    if (arms) { arms.show(!away && (this.afloat || !!this.rise)); arms.pose(dt, { camera, a: r.a, water: this.w + (this.h || 0) + ripples.height(r.x + c * .5, r.y + s * .5), phase: this.phase, crawl: this.crawl, going: r.v > .35 && !this.rise ? clamp(((r.wx || 0) * c + (r.wy || 0) * s) / .9, 0, 1) : 0, climb: this.rise?.t || 0 }); }
  }
}
