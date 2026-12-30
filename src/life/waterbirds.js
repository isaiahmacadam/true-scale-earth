// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ducks and geese: small flocks that drift, feed, dive and doze on the water near the shore, and geese that graze on the lawns
// beside it. For ducks a slow walker may come close, then they swim away; whoever is fast makes them fly. Geese stay
// for everybody and fly when they feel like it. Nothing drawn here, see world/sealife.js.
import { exposed, swell } from '../world/swell.js';
import { TAU, clamp, ease, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min, abs, floor } = Math;
// species of world/animals.js: he and she; swim: m/s at leisure, dives: goes right under for its food, tips: feeds head down, shy: metres for a slow walker
export const KIND = { mallard: { as: [0, 1], swim: .34, shy: 3.2, tips: 1, apart: 1.5 }, goldeneye: { as: [2, 3], swim: .45, shy: 11, dives: 1, apart: 1.6 }, scoter: { as: [4, 5], swim: .4, shy: 13, dives: 1, apart: 1.3 }, goose: { as: [6, 6], swim: .32, shy: 3.6, tips: .5, apart: 1.9, bold: 1 } };
const SPOTS = 150, FAR = 160, FLY = { mallard: 14, goldeneye: 16, scoter: 15, goose: 13 };

// Geese don't move for anybody, on land or on the water: you go round them (life/geese.js). Only what could really run them over counts, a boat, or an
// aircraft right above them. Seconds until a flock feels like leaving, a guess, and how far away you are then, in metres, so that it can't be because of you
const STAY = [180, 600], ALONE = 22, QUICK = (K, land) => K.bold && land ? .3 : 2;

export class Waterbirds {
  constructor(waters, places, max = 34) { this.w = waters; this.places = places; this.flocks = []; this.max = max; this.at = [1e9, 0]; this.spots = {}; this.look = null; this.events = []; this.t = 0; }
  get list() { return this.flocks.flatMap((f) => f.birds); }

  // open ground to graze on: grass or sand, no tree or building, not too steep
  lawn(x, y) { const W = this.w; return !!W.city.soft?.(x, y) && !W.kept(x, y) && W.surface(x, y) === null && W.sky.top(x, y) - W.terrain.ground(x, y) < .5 && !W.sky.deck(x, y); }
  // Looks for places to be, a few at a time so that no picture has to wait for it; `spots` is swapped when all are found
  survey(x, y) { this.at = [x, y]; this.look = { x, y, i: 0, s: { calm: [], shore: [], lawn: [] } }; }
  search(n) {
    const W = this.w, { x, y, s } = this.look, wet = (u, v) => W.surface(u, v) !== null; for (; n-- > 0 && this.look.i < SPOTS; this.look.i++) {
      const i = this.look.i, a = i * 2.39996, r = 10 + 120 * Math.sqrt(i / SPOTS), u = x + cos(a) * r, v = y + sin(a) * r; if (W.open(u, v, 4)) {
        let near = false; for (let d = 8; d <= 48 && !near; d += 10) for (let k = 0; k < 6 && !near; k++) near = !wet(u + cos(k * TAU / 6) * d, v + sin(k * TAU / 6) * d); if (!near) continue; if (W.level(u, v) === W.sea) s.shore.push([u, v]); if (exposed(u, v) < .4 || W.level(u, v) !== W.sea) s.calm.push([u, v]);
      } else if (this.lawn(u, v) && this.lawn(u + 4, v) && this.lawn(u, v + 4) && this.lawn(u - 4, v) && this.lawn(u, v - 4)) for (let k = 0; k < 16; k++) if (wet(u + cos(k * TAU / 8) * (k < 8 ? 25 : 50), v + sin(k * TAU / 8) * (k < 8 ? 25 : 50))) { s.lawn.push([u, v]); break; }
    }
    if (this.look.i >= SPOTS) { this.spots = s; this.look = null; if (this.wide) { this.fresh = 1.2; this.wide = false; } }
  }
  update(dt, me, { month = 6, hour = 13 }) {
    const W = this.w; this.t += dt; const far = hypot(me.x - this.at[0], me.y - this.at[1]); if (far > 40 || (this.version !== W.city.version && this.t % 2 < dt)) { this.version = W.city.version; this.wide ||= far > 80; this.survey(me.x, me.y); } if (this.look) this.search(this.wide ? 12 : 4);
    this.fresh = max(0, (this.fresh || 0) - dt); this.flocks = this.flocks.filter((f) => { f.birds = f.birds.filter((b) => (b.d = hypot(b.x - me.x, b.y - me.y)) < (b.lost > 3 ? 25 : FAR + 60)); return f.birds.length; });
    if (this.fresh || W.rnd() < dt * .12) this.settle(me, month); for (const f of this.flocks) this.flock(f, dt, me, hour);
  }
  // one flock more, where there is room for one
  settle(me, month) {
    const W = this.w, p = W.pick(this.places), want = p.months[month - 1], here = this.flocks.filter((f) => f.p === p).length, spots = this.spots[p.where]; if (!spots || spots.length < 6 || here >= 2 * want || (here && W.rnd() > .4) || W.rnd() > want) return;
    const n = Math.round(W.rnd(p.flock[0], p.flock[1]) * min(1.2, .6 + want * .4)); if (this.list.length + n > this.max) return; let s = null; for (let i = 0; i < 8 && !s; i++) { const q = W.pick(spots), d = hypot(q[0] - me.x, q[1] - me.y); if (d > (this.fresh ? 9 : 70) && !this.flocks.some((f) => hypot(f.x - q[0], f.y - q[1]) < 14)) s = q; } if (!s) return;
    const K = KIND[p.kind], f = { p, kind: p.kind, K, x: s[0], y: s[1], on: p.where === 'lawn' ? 'land' : 'water', goal: null, rest: W.rnd(5, 40), birds: [] }; this.flocks.push(f);
    for (let i = 0; i < n; i++) { const r = K.apart * Math.sqrt(i + .4) * W.rnd(.8, 1.25), a = i * 2.4 + W.rnd(.8), x = f.x + cos(a) * r, y = f.y + sin(a) * r, b = { f, x, y, z: 0, a: W.rnd(TAU), v: 0, ox: x - f.x, oy: y - f.y, sp: K.as[floor(W.rnd() * 2)], size: W.rnd(.95, 1.05), neck: 0, neckTo: 0, yaw: 0, yawTo: 0, pitch: 0, flap: null, step: W.rnd(6), deep: 0, state: 'idle', t: W.rnd(6), on: f.on, d: 99, tone: W.rnd() }; if (this.fits(b, x, y)) f.birds.push(b); } if (!f.birds.length) this.flocks.pop();
  }
  fits(b, x, y) { return b.on === 'land' ? this.lawn(x, y) : this.w.level(x, y) !== null && (b.state !== 'under' || this.w.depth(x, y) > .65); }
  flock(f, dt, me, hour) {
    const W = this.w, land = f.on === 'land', K = f.K, night = hour < 6 || hour > 21; f.rest -= dt; const z = land ? W.terrain.ground(f.x, f.y) : W.sea, alarm = W.alarm(f.x, f.y, z, K.shy + 3, QUICK(K, land), K.bold), by = W.by;
    if (K.bold && (f.stay = (f.stay ?? W.rnd(...STAY)) - dt) < 0 && !night) { if (hypot(f.x - me.x, f.y - me.y) < ALONE || f.birds.some((b) => b.state === 'fly')) f.stay = 5; else { f.stay = W.rnd(...STAY); this.part(f); } }
    if (alarm > 1 && (f.scare = (f.scare || 0) - dt) < 0) { f.scare = 1.2; const away = atan2(f.y - by[1], f.x - by[0]); f.goal = this.spot(f, 8, 30, away) || f.goal; f.hurry = 3; } else if (f.rest < 0) { f.rest = W.rnd(14, 60) * (night ? 4 : 1); f.goal = this.spot(f, 5, 26); }
    f.hurry = max(0, (f.hurry || 0) - dt); if (f.goal) { const dx = f.goal[0] - f.x, dy = f.goal[1] - f.y, d = hypot(dx, dy), v = (land ? .3 : K.swim) * (f.hurry ? 2.6 : 1); if (d < .6) f.goal = null; else { f.x += dx / d * min(d, v * dt); f.y += dy / d * min(d, v * dt); } }
    for (const b of f.birds) this.bird(b, f, dt, me, night);
  }
  spot(f, r0, r1, away = null) { const W = this.w; return W.find(f.x, f.y, r0, r1, f.on === 'land' ? (x, y) => this.lawn(x, y) && this.lawn((x + f.x) / 2, (y + f.y) / 2) : (x, y) => W.level(x, y) === W.level(f.x, f.y) && W.way(f.x, f.y, x, y, 3), 8, away); }
  mark(kind, b, k = 1) { if (b.d < 90) this.events.push([kind, b.x, b.y, b.size * .5 * k]); }

  bird(b, f, dt, me, night) {
    const W = this.w, K = f.K, land = b.on === 'land', water = W.surface(b.x, b.y), sea = (water ?? W.sea) + (water === W.sea ? swell(b.x, b.y) : 0), alarm = W.alarm(b.x, b.y, b.z, K.shy, QUICK(K, land), K.bold), by = W.by; b.t -= dt; b.step += dt * (b.v > .04 ? 2.5 + b.v * (land ? 16 : 7) : 0);
    if (b.state === 'fly') return this.fly(b, f, dt, me);
    // its water is gone, for instance when a beach was loaded after the bird: off to open water
    if (!land && W.level(b.x, b.y) === null && !W.stone(b.x, b.y) && !W.sky.dock(b.x, b.y)) { if ((b.lost = (b.lost || 0) + dt) > 1 && this.off(b, f, [b.x - cos(b.a), b.y - sin(b.a), 0, 0])) { b.lost = 0; return; } } else b.lost = 0;
    if (b.state === 'under') {          // down for a mussel, and up again a little further on
      b.deep += clamp((b.t > 2.2 ? b.floor : 0) - b.deep, -1.5 * dt, 1.1 * dt) * min(1, .15 + b.gone * 1.5); b.gone += dt; const most = max(.3, min(W.depth(b.x, b.y), W.depth(b.x + cos(b.a) * 1.5, b.y + sin(b.a) * 1.5)) - .3); if (b.deep > most) b.deep = max(most, b.deep - 2.5 * dt); b.floor = min(b.floor, most);
      b.pitch = ease(b.pitch, b.t > 2.2 ? (b.deep < b.floor - .5 ? -1.0 : -.15) : .55, 2.4, dt); b.v = ease(b.v, .7, 2, dt); this.move(b, dt); b.z = sea - b.deep; if (b.t < 0 && b.deep < .06) { b.state = 'idle'; b.t = W.rnd(6, 22); b.deep = 0; b.neck = .2; this.mark('ring', b); } return;
    }
    if (b.due !== undefined && (b.due -= dt) < 0) { b.due = undefined; if (this.off(b, f, b.from)) return; }          // it feels like leaving
    // who comes quickly, or too close: up and away. A goose lets a slow boat pass and only swims aside
    if ((alarm > 1.9 && !(K.bold && !land && by[3] < 4)) || (by && by[3] > 6 && alarm > 1)) { if ((b.hold = (b.hold ?? b.tone * .5) - dt) < 0 && this.off(b, f, by)) return; } else b.hold = b.tone * .5;
    const hurry = f.hurry > 0 || alarm > 1; if (alarm > 1 && by) { const a = atan2(b.y - by[1], b.x - by[0]); b.ox += cos(a) * dt * .9; b.oy += sin(a) * dt * .9; }
    const dx = f.x + b.ox - b.x, dy = f.y + b.oy - b.y, d = hypot(dx, dy), feeding = b.state === 'feed' || b.state === 'tip' || b.state === 'nap', top = (land ? .34 : K.swim) * (hurry ? land ? 2.8 : 2.4 : 1), go = feeding && !hurry && d < 4 ? 0 : clamp((d - .35) * .8, 0, 1) * top;
    if (hurry && feeding) { b.state = 'idle'; b.t = 2; } b.v = ease(b.v, go, 1.6, dt); if (d > .35 && go > .02) b.a = wrap(b.a + clamp(wrap(atan2(dy, dx) - b.a) * 1.8, -1.8, 1.8) * dt); else if (!land) b.a = wrap(b.a + sin(this.t * .21 + b.tone * 20) * dt * .10);
    for (const o of f.birds) if (o !== b && o.state !== 'fly') { const ex = b.x - o.x, ey = b.y - o.y, e = hypot(ex, ey); if (e < K.apart * .45 && e > .01) { b.ox += ex / e * dt * .25; b.oy += ey / e * dt * .25; } }
    this.move(b, dt);
    if (b.t < 0) this.next(b, f, night, land); const tip = b.state === 'tip'; b.pitch = ease(b.pitch, tip ? -1.42 : 0, 2.6, dt);
    b.neckTo = b.state === 'nap' ? -1 : b.state === 'feed' ? 1 : tip ? .75 : hurry ? 0 : b.v > .05 ? .03 : -.12; b.neck = ease(b.neck, b.neckTo + (b.state === 'feed' ? .06 * sin(this.t * 5 + b.tone * 30) : 0), 2.4, dt); if ((b.see = (b.see ?? 0) - dt) < 0) { b.see = W.rnd(1.2, 5); b.yawTo = W.rnd(-.9, .9); } b.yaw = ease(b.yaw, b.state === 'feed' ? b.yawTo * .4 : b.yawTo, 4, dt);
    b.z = land ? W.terrain.surface(b.x, b.y, b.z + 1) : sea - (tip ? .02 : 0);
  }
  next(b, f, night, land) {
    const W = this.w, K = f.K, r = W.rnd(); if (b.state !== 'idle') { b.state = 'idle'; b.t = W.rnd(3, 14); return; }
    if (night || r < .06) { b.state = 'nap'; b.t = W.rnd(20, 70) * (night ? 3 : 1); } else if (land) { b.state = r < .82 ? 'feed' : 'idle'; b.t = W.rnd(5, 22); } else if (K.dives && r < .75) { const deep = W.depth(b.x, b.y); if (deep > 1.6 && b.d > 6) { b.state = 'under'; b.gone = 0; b.t = W.rnd(9, 20); b.floor = min(2.6, deep - .4); this.mark('ring', b, 1.3); } else b.t = 4; } else if (K.tips && r < .06 + .6 * K.tips) { b.state = r < .36 && f.kind === 'mallard' ? 'tip' : 'feed'; b.t = W.rnd(2.5, 7); if (b.state === 'tip') this.mark('ring', b, .7); } else { b.t = W.rnd(5, 18); const a = W.rnd(TAU), q = K.apart * Math.sqrt(W.rnd(f.birds.length + 1)); b.ox = cos(a) * q; b.oy = sin(a) * q; }
  }
  // At the edge of its water or lawn a bird turns to the nearest side that is free, and stays as it is where none is
  move(b, dt) {
    if (b.v < .005) return; const x = b.x + cos(b.a) * b.v * dt, y = b.y + sin(b.a) * b.v * dt; if (this.fits(b, x, y) || this.w.stone(b.x, b.y)) { b.x = x; b.y = y; return; }
    b.v = 0; b.ox *= .7; b.oy *= .7; for (let k = 1; k < 9; k++) for (const s of [1, -1]) { const a = b.a + s * k * Math.PI / 8; if (this.fits(b, b.x + cos(a) * .5, b.y + sin(a) * .5) && this.fits(b, b.x + cos(a) * 1.2, b.y + sin(a) * 1.2)) { b.a = wrap(b.a + s * min(k * Math.PI / 8, 1.8 * dt)); return; } }
  }

  // A flock leaves because it wants to: one goes first, and the others follow within two seconds. False where there is no water to go to
  part(f) {
    const W = this.w, b = f.birds[0]; if (!b) return false; const p = W.find(b.x, b.y, 55, 130, (x, y) => W.open(x, y, 8), 24) || W.find(b.x, b.y, 45, 140, (x, y) => W.open(x, y, 5), 24); if (!p) return false; f.to = [...p, this.t]; f.birds.forEach((o, i) => { o.due = i ? W.rnd(.3, 2.2) : 0; o.from = [o.x * 2 - p[0], o.y * 2 - p[1], 0, 0]; }); return true;
  }

  // The whole flock looks for the same stretch of water, away from what scared it
  off(b, f, by) {
    const W = this.w, away = atan2(b.y - by[1], b.x - by[0]); if (!f.to || this.t - f.to[2] > 9) { const p = W.find(b.x, b.y, 55, 130, (x, y) => W.open(x, y, 8), 16, away) || W.find(b.x, b.y, 45, 140, (x, y) => W.open(x, y, 5), 20); if (!p) return false; f.to = [...p, this.t]; }
    b.state = 'fly'; b.goal = [f.to[0] + b.ox * 1.6, f.to[1] + b.oy * 1.6]; if (!W.open(...b.goal)) b.goal = f.to.slice(0, 2); b.flap = b.tone * 6; b.v = max(b.v, 2.5); b.vz = 2.2; b.aloft = 0; b.a = wrap(away + (b.tone - .5) * .7); b.deep = 0; if (b.on === 'water') this.mark('ring', b, 1.6); b.on = 'water'; return true;
  }
  fly(b, f, dt) {
    const W = this.w, S = W.sky, dx = b.goal[0] - b.x, dy = b.goal[1] - b.y, d = hypot(dx, dy), sea = (S.water(b.x, b.y) ?? -1e9), fast = FLY[f.kind], land = d < 26; b.aloft += dt; b.v += clamp((land ? clamp(d * .42, 2.2, fast) : fast) - b.v, -9 * dt, 5.5 * dt); b.a = wrap(b.a + clamp(wrap(atan2(dy, dx) - b.a) * 1.7, land ? -3.2 : -1.3, land ? 3.2 : 1.3) * dt);
    const c = cos(b.a), q = sin(b.a), floor_ = land ? -1e9 : max(S.top(b.x, b.y), S.broad(b.x + c * 10, b.y + q * 10), S.broad(b.x + c * 22, b.y + q * 22)) + 1.8, goal = max(floor_, land ? W.sea + d * .16 : W.sea + 4.5 + b.tone * 2.5), vz = clamp((goal - b.z) * 1.5, -2.6, floor_ > b.z ? 7 : 3); b.vz += clamp(vz - b.vz, -8 * dt, 9 * dt); b.x += c * b.v * dt; b.y += q * b.v * dt; b.z += b.vz * dt; b.flap += dt * (f.kind === 'goose' ? 27 : 44) * (land && b.v < fast * .8 ? .85 : 1); b.pitch = ease(b.pitch, land ? .32 : clamp(b.vz / max(b.v, 3), -.3, .5), 4, dt); b.neck = ease(b.neck, 0, 4, dt);
    // just above the water it glides down the last bit, and only then it swims
    if (sea < -1e8) b.down = false; else if (d < 2.4 && b.z < sea + .45 || b.aloft > 25 && b.z < sea + 1) b.down = true;
    if (b.down) { b.vz = -1.3; b.v = max(1.1, b.v - 4 * dt); }
    if (b.down && b.z < sea + .06) { b.down = false; b.vz = 0; b.state = 'idle'; b.flap = null; b.t = W.rnd(2, 6); b.z = sea; b.v = 1.1; f.on = 'water'; f.x = f.to?.[0] ?? b.x; f.y = f.to?.[1] ?? b.y; f.goal = null; f.rest = W.rnd(20, 60); b.ox = b.x - f.x; b.oy = b.y - f.y; this.mark('ring', b, 2.2); }
  }
}
