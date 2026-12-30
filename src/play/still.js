// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The city while the game is paused: nobody moves, but the light, the season and the weather that somebody picks show at once, and
// everything is drawn for where the camera is. Used by the photo mode, and by the settings during a pause. Loaded when one of them asks.
import { U } from '../core/shared.js';
import { dateOf } from '../life/calendar.js';

const LEAD = 30;                                         // m/s
export class Still {
  constructor(g) { this.g = g; this.hour = g.sky.hour; this.day = g.sky.day; this.paint = this.beat = this.wait = this.settle = 0; this.torch = U.uBeam.value.w; this.phone = matchMedia('(pointer: coarse)').matches; }
  // pictures are still to come in which something changes: the sky is painted in small blocks, and the lights of a festive season arrive by themselves
  get busy() { return this.paint > 0; }
  dots() { const { renderer: r, camera: c } = this.g; return r.domElement.height / (2 * Math.tan(c.fov * Math.PI / 360)); }      // dots a metre, one metre away
  eye() { const { x, y, z } = this.g.camera.position, e = this.g.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; return { x, y: -z, z: y, fx: -e[8] / l, fy: e[10] / l }; }

  // Sun, sky, windows, lamps, trees and lawns of the hour and day in the state. live: everything moves by itself, only the light needs its due
  light(dt, live = false, now = false, me = this.g.rider) {
    const g = this.g, { sky, state: s, rider: r } = g, wet = s.weather === 'rain' ? s.rainAmount ?? 1 : 0, grey = { rain: 1, cloudy: .86 }[s.weather] ?? .3, fog = s.weather === 'fog' ? 1 : 0, dated = s.day !== this.day, shift = !live && (Math.abs(sky.rain - wet) > .005 || Math.abs(sky.cloud - grey) > .005 || sky.fog !== fog), turned = dated || shift || s.hour !== this.hour;
    if (turned || !live && [...g.moments?.dressed?.values() || []].includes(null)) this.paint = 40; if (!(this.paint-- > 0)) return false; this.hour = s.hour; this.day = s.day;
    if (!live) { sky.hour = s.hour; g.dated(s.day); if (shift) { const k = now ? 1 : Math.min(1, dt * 2.5), to = (a, b) => Math.abs(b - a) < .01 ? b : a + (b - a) * k; sky.rain = to(sky.rain, wet); sky.cloud = to(sky.cloud, grey); sky.fog = to(sky.fog, fog); g.rain.update(g.rain.v.value); } sky.update(shift ? dt : 0); }
    if (now || !(this.beat = (this.beat + 1) % 8)) g.shade.update(sky.shadeDir);      // the long shadows over the whole city cost the most, so they follow a few pictures later
    if (!turned) return true;
    const night = U.uNight.value, beam = U.uBeam.value, ride = g.garage.ride, dark = night > .2; g.lamps.update(this.dots());
    if (r.walk) beam.w = dark ? this.torch : 0; else { ride.shine?.(r); ride.display?.(r.v * 3.6, r.limit, night > .4, r); if (!dark) beam.w = 0; else if (r.spec.move) ride.beam?.(r, beam, U.uBeamDir.value); else beam.w = +!!s.lamp; }
    // clocks on towers, coloured lights, snow and whatever else goes by the hour or the date, in next to no time
    if (!live) this.near(me, s, this.dots());
    return true;
  }

  // rooms, doors, flags and all that goes by itself, in next to no time, and without a word
  near(me, s, px) { const g = this.g, was = g.ui.hush; g.ui.hush = true; try { for (const f of g.moving) f(1e-6, { day: g.sky.day, hour: s.hour, night: U.uNight.value, x: me.x, y: me.y, z: me.z, afloat: g.sealife?.boats, wind: g.rider.wind.from, on: s.planes, playing: true, sound: g.sound, ripples: g.ripples, lamps: g.lamps, sky: g.skyline, px }); } finally { g.ui.hush = was; } }
  // Where the camera will be soon, so that the city there is asked for in time. A phone has no memory to spare for what lies on the way
  lead([x, y]) { const v = Math.hypot(x, y), k = this.phone ? 0 : Math.min(1, LEAD / (v || 1)); return [x * k, y * k]; }
  // Nothing lives on, but everything is drawn for where the camera is now. me: whom the city lives around, v: how fast the camera flies. Once that is the camera, there are
  // cars and people wherever it goes, and they stand still as soon as it rests
  scene(dt, me = this.g.rider, v = [0, 0], at = me) {
    const g = this.g, s = g.state, e = this.eye(), px = this.dots(), when = { hour: s.hour, month: dateOf(new Date().getFullYear(), s.day).month }, P = g.crowd?.people, m = g.moments, away = me !== g.rider, go = away && (Math.hypot(me.x - this.x, me.y - this.y) > .02 || (this.settle -= 1) > 0), T = go ? 1e-4 : 0; if (away && Math.hypot(me.x - this.x, me.y - this.y) > .02) this.settle = 30; this.x = me.x; this.y = me.y;
    g.around(); if (m) { m.wait = 0; m.update(0, { playing: false, sound: g.sound, day: s.day, eye: g.camera.position, px }); } if ((this.wait -= dt) <= 0) { this.wait = .25; g.city.update(e.x, e.y, ...this.lead(v), Math.max(0, e.z - 60)); g.lamps.update(px); if (go) this.near(at, s, px); }
    if (g.ultra?.live) g.ultra.update(); if (g.drive.t) if (go) g.drive.update(T, me, { level: s.traffic, hour: s.hour, aloft: true, px, eye: e }); else g.drive.draw(e, g.drive.high); g.gulls.update(T, me, e, when); g.sealife?.update(T, me, e, when);
    if (P) { g.crowd.update(T, me, g.camera, px, { hour: s.hour, day: s.day, month: when.month, rain: g.sky.rain, sky: P.sky, level: s.people, cars: g.drive.cars, flying: away || !g.rider.walk && !!g.rider.spec.move, words: false }); if (go) for (const p of P.list) p.grow = 1; } g.glints.update(0, g.camera);
  }
  // for a pause without the photo mode, once a picture: works only while something changes
  step(dt) { if (this.light(dt)) this.scene(dt); }
}
