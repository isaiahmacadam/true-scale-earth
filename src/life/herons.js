// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Great blue herons: they stand in the shallows like a post, take a slow step, and strike. One or two along a stretch of shore, and
// they leave with a few slow wing beats when somebody comes near. Nothing drawn here, see world/sealife.js.
import { TAU, clamp, ease, wrap } from './waters.js';
const { cos, sin, hypot, atan2, max, min } = Math;
const TRIES = 700, FAR = 160, SHY = 11, CRUISE = 8.5, PERCH = { 31: .61, 32: .59, 33: .54, 34: .62, 35: 1.0 };      // height of logs and low boulders by object kind, as gulls use them

export class Herons {
  constructor(waters, place) { this.w = waters; this.place = place; this.list = []; this.spots = []; this.look = null; this.at = [1e9, 0]; this.events = []; this.t = 0; }
  // ankle to knee deep, with land close by
  shallow(x, y) { const W = this.w, z = W.terrain.surface(x, y, W.sea + 1), d = W.sea - z; return d > .04 && d < .36 && !W.stone(x, y) && !W.sky.dock(x, y) && !W.sky.deck(x, y); }
  // Looks for places to stand, a few at a time so that no picture has to wait for it; `spots` is swapped when all are found
  survey(x, y) { this.at = [x, y]; this.look = { x, y, i: 0, s: [], stones: null }; }
  search(n) {
    const W = this.w, S = W.sky, L = this.look, { x, y, s } = L, wet = (u, v) => W.surface(u, v) !== null; for (; n-- > 0 && L.i < TRIES && s.length < 40; L.i++) { const a = L.i * 2.39996, r = 14 + 120 * Math.sqrt(L.i / TRIES), u = x + cos(a) * r, v = y + sin(a) * r; if (this.shallow(u, v) && this.shallow(u + .4, v) && this.shallow(u, v + .4)) s.push([u, v, null]); }
    if (L.i < TRIES && s.length < 40) return; if (!L.stones) { L.stones = []; for (const t of W.city.near(x, y, 120)) for (let i = 0, o = t.objs || []; i < o.length; i += 5) if (PERCH[o[i + 4]] && hypot(o[i] - x, o[i + 1] - y) < 120) L.stones.push([o[i], o[i + 1], o[i + 2] + PERCH[o[i + 4]], o[i + 4]]); return; }
    for (let k = 0; k < 30 && L.stones.length; k++) { const [u, v, z, kind] = L.stones.pop(); if (kind >= 34 ? wet(u, v) && z > W.sea + .1 && z < W.sea + 1.4 : wet(u + 5, v) || wet(u - 5, v) || wet(u, v + 5) || wet(u, v - 5)) if (W.rnd() < .3) s.push([u, v, z]); } if (!L.stones.length) { this.spots = s; this.look = null; if (this.wide) { this.fresh = 1; this.wide = false; } }
  }
  update(dt, me, { month = 6, hour = 13 }) {
    const W = this.w; this.t += dt; const far = hypot(me.x - this.at[0], me.y - this.at[1]); if (far > 40 || (this.version !== W.city.version && this.t % 2 < dt)) { this.version = W.city.version; this.wide ||= far > 80; this.survey(me.x, me.y); } if (this.look) this.search(this.wide ? 60 : 15); this.fresh = max(0, (this.fresh || 0) - dt);
    for (const h of this.list) h.d = hypot(h.x - me.x, h.y - me.y); this.list = this.list.filter((h) => h.d < FAR + 60); const want = min(this.place.often, Math.floor(this.spots.length / 5)) * (this.place.months?.[month - 1] ?? 1);
    if (this.list.length < Math.round(want) && (this.fresh || W.rnd() < dt * .04)) { const p = this.spot(this.fresh ? 16 : 70); if (p) this.list.push({ x: p[0], y: p[1], z: 0, on: p[2], a: W.rnd(TAU), v: 0, vz: 0, neck: W.rnd() < .5 ? 0 : 1, neckTo: 0, yaw: 0, yawTo: 0, step: 0, flap: null, pitch: 0, size: W.rnd(.92, 1.06), state: 'stand', t: W.rnd(4, 20), stay: W.rnd(90, 300), d: 99 }); }
    for (const h of this.list) this.one(h, dt, hour);
  }
  spot(from, x, y, to = 1e9) { const W = this.w; for (let i = 0; i < 14 && this.spots.length; i++) { const p = W.pick(this.spots); if (W.alarm(p[0], p[1], W.sea, SHY) < .7 && W.threats.every((t) => hypot(t[0] - p[0], t[1] - p[1]) > from) && !this.list.some((h) => hypot(h.x - p[0], h.y - p[1]) < 18 && h.x !== x) && (x === undefined || (hypot(p[0] - x, p[1] - y) < to && hypot(p[0] - x, p[1] - y) > 25))) return p; } return null; }
  one(h, dt, hour) {
    const W = this.w; if (h.state === 'fly') return this.fly(h, dt); h.t -= dt; h.stay -= dt * (hour < 6 || hour > 21 ? .3 : 1); const ground = h.on ?? W.terrain.surface(h.x, h.y, W.sea + 1), alarm = W.alarm(h.x, h.y, ground, SHY), by = W.by; h.z = ground;
    if (alarm > 1 || h.stay < 0) { const p = this.spot(26, h.x, h.y, 170); if (p || alarm > 1) { h.state = 'fly'; h.goal = p || [h.x + cos(atan2(h.y - (by?.[1] ?? h.y), h.x - (by?.[0] ?? h.x))) * 190, h.y + sin(atan2(h.y - (by?.[1] ?? h.y), h.x - (by?.[0] ?? h.x))) * 190, W.sea + 25]; h.gone = !p; h.v = 1.6; h.vz = 2; h.flap = 1.5; h.aloft = 0; if (alarm > 1 && by) h.a = atan2(h.y - by[1], h.x - by[0]) + W.rnd(-.4, .4); return; } h.stay = 40; }
    if (h.state === 'strike') {         // a quick thrust, a moment below, and slowly up again with or without a fish
      h.neckTo = h.t > .55 ? 2 : .25; h.neck = ease(h.neck, h.neckTo, h.t > .55 ? 16 : 3, dt); h.yaw = ease(h.yaw, 0, 12, dt); if (!h.hit && h.neck > 1.8) { h.hit = true; if (h.on === null) this.events.push(['ring', h.x + cos(h.a) * .75, h.y + sin(h.a) * .75, .5]); } if (h.t < -1) { h.state = 'stand'; h.t = W.rnd(8, 30); h.hit = false; } return;
    }
    if (alarm > .5) { h.neckTo = 0; h.yawTo = by ? clamp(wrap(atan2(by[1] - h.y, by[0] - h.x) - h.a), -1.1, 1.1) : 0; } else if ((h.see = (h.see ?? 0) - dt) < 0) { h.see = W.rnd(3, 11); h.yawTo = W.rnd(-.8, .8); }
    h.neck = ease(h.neck, h.neckTo, 1.1, dt); h.yaw = ease(h.yaw, h.yawTo, 1.6, dt);
    if (h.state === 'walk') { h.a = wrap(h.a + clamp(wrap(h.way - h.a), -.7, .7) * dt); h.v = ease(h.v, .16, 2, dt); h.step += dt * 2.1; const x = h.x + cos(h.a) * h.v * dt, y = h.y + sin(h.a) * h.v * dt; if (this.shallow(x + cos(h.a) * .3, y + sin(h.a) * .3)) { h.x = x; h.y = y; } else h.t = min(h.t, 0); }
    if (h.t < 0) { const r = W.rnd(); h.v = 0; if (h.state === 'walk') { h.state = 'stand'; h.step = 0; h.neckTo = r < .5 ? .35 : 1; h.t = W.rnd(6, 26); } else if (h.on === null && r < .45) { h.state = 'walk'; h.way = h.a + W.rnd(-1.6, 1.6); h.neckTo = .4; h.t = W.rnd(3, 11); } else if (h.on === null && r < .7) { h.state = 'strike'; h.t = .95; } else { h.neckTo = r < .85 ? 1 : 0; h.t = W.rnd(8, 34); } }
  }
  fly(h, dt) {
    const S = this.w.sky, dx = h.goal[0] - h.x, dy = h.goal[1] - h.y, d = hypot(dx, dy), foot = h.goal[2] ?? this.w.terrain.surface(h.goal[0], h.goal[1], this.w.sea + 1), land = d < 24 && !h.gone; h.aloft += dt; h.v += clamp((land ? clamp(d * .5, 1.1, CRUISE) : CRUISE) - h.v, -5 * dt, 2.6 * dt); h.a = wrap(h.a + clamp(wrap(atan2(dy, dx) - h.a) * 1.4, land ? -3 : -.8, land ? 3 : .8) * dt); const c = cos(h.a), q = sin(h.a), clear = land ? -1e9 : max(S.top(h.x, h.y), S.broad(h.x + c * 9, h.y + q * 9), S.broad(h.x + c * 19, h.y + q * 19)) + 1.6, to = max(clear, land ? foot + min(6, max(0, d - .6) * .28) : this.w.sea + 7), vz = clamp((to - h.z) * 1.3, -1.8, clear > h.z ? 6 : 2.2);
    h.vz += clamp(vz - h.vz, -6 * dt, 6 * dt); h.x += c * h.v * dt; h.y += q * h.v * dt; h.z += h.vz * dt; if (land && d < 2) { h.x += dx * min(1, dt * 3); h.y += dy * min(1, dt * 3); } h.flap += dt * (h.vz > .4 || land ? 15.5 : 12.5); h.pitch = ease(h.pitch, land ? .35 : clamp(h.vz / max(h.v, 3), -.2, .4), 3, dt); h.neck = ease(h.neck, 1, 3, dt); h.yaw = ease(h.yaw, 0, 3, dt);
    if (land && d < .15 && Math.abs(h.z - foot) < .12) { h.x = h.goal[0]; h.y = h.goal[1]; h.on = h.goal[2] ?? null; h.z = foot; h.state = 'stand'; h.flap = null; h.v = 0; h.pitch = 0; h.step = 0; h.neckTo = 0; h.t = this.w.rnd(6, 20); h.stay = this.w.rnd(120, 320); }
  }
}
