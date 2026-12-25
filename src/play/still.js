// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The city while the game is paused: nobody moves, but the light, the season and the weather that somebody picks show at once, and
// everything is drawn for where the camera is. Used by the photo mode, and by the settings during a pause. Loaded when one of them asks.
import { U } from '../core/shared.js';
import { dateOf } from '../life/calendar.js';

export class Still {
  constructor(g) { this.g = g; this.hour = g.sky.hour; this.day = g.sky.day; this.paint = this.beat = this.wait = 0; this.torch = U.uBeam.value.w; }
  // pictures are still to come in which something changes: the sky is painted in small blocks, and the lights of a festive season arrive by themselves
  get busy() { return this.paint > 0; }
  dots() { const { renderer: r, camera: c } = this.g; return r.domElement.height / (2 * Math.tan(c.fov * Math.PI / 360)); }      // dots a metre, one metre away
  eye() { const { x, y, z } = this.g.camera.position, e = this.g.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; return { x, y: -z, z: y, fx: -e[8] / l, fy: e[10] / l }; }

  // Sun, sky, windows, lamps, trees and lawns of the hour and day in the state. live: everything moves by itself, only the light needs its due
  light(dt, live = false, now = false) {
    const g = this.g, { sky, state: s, rider: r } = g, wet = +(s.weather === 'rain'), grey = { rain: 1, cloudy: .86 }[s.weather] ?? .3, dated = s.day !== this.day, shift = !live && (Math.abs(sky.rain - wet) > .005 || Math.abs(sky.cloud - grey) > .005), turned = dated || shift || s.hour !== this.hour;
    if (turned || !live && [...g.moments?.dressed?.values() || []].includes(null)) this.paint = 40; if (!(this.paint-- > 0)) return false; this.hour = s.hour; this.day = s.day;
    if (!live) { sky.hour = s.hour; g.dated(s.day); if (shift) { const k = now ? 1 : Math.min(1, dt * 2.5), to = (a, b) => Math.abs(b - a) < .01 ? b : a + (b - a) * k; sky.rain = to(sky.rain, wet); sky.cloud = to(sky.cloud, grey); g.rain.update(g.rain.v.value); } sky.update(shift ? dt : 0); }
    if (now || !(this.beat = (this.beat + 1) % 8)) g.shade.update(sky.shadeDir);      // the long shadows over the whole city cost the most, so they follow a few pictures later
    if (!turned) return true;
    const night = U.uNight.value, beam = U.uBeam.value, ride = g.garage.ride, dark = night > .2; g.lamps.update(this.dots());
    if (r.walk) beam.w = dark ? this.torch : 0; else { ride.shine?.(r); ride.display?.(r.v * 3.6, r.limit, night > .4, r); if (!dark) beam.w = 0; else if (r.spec.move) ride.beam?.(r, beam, U.uBeamDir.value); else beam.w = +!!s.lamp; }
    // clocks on towers, coloured lights, snow and whatever else goes by the hour or the date, in next to no time
    if (!live) for (const f of g.moving) f(1e-6, { day: sky.day, hour: s.hour, night, x: r.x, y: r.y, z: r.z, afloat: g.sealife?.boats, wind: r.wind.from, on: s.planes, playing: true, sound: g.sound, ripples: g.ripples, lamps: g.lamps, sky: g.skyline, px: this.dots() });
    return true;
  }

  // nothing lives on, but everything is drawn for where the camera is now
  scene(dt) {
    const g = this.g, s = g.state, e = this.eye(), px = this.dots(), when = { hour: s.hour, month: dateOf(new Date().getFullYear(), s.day).month }, P = g.crowd?.people, m = g.moments;
    g.around(); if (m) { m.wait = 0; m.update(0, { playing: false, sound: g.sound, day: s.day, eye: g.camera.position, px }); } if ((this.wait -= dt) <= 0) { this.wait = .25; g.city.update(e.x, e.y, 0, 0, Math.max(0, e.z - 60)); g.lamps.update(px); }
    if (g.ultra?.live) g.ultra.update(); if (g.drive.t) g.drive.draw(e, g.drive.high); g.gulls.update(0, g.rider, e, when); g.sealife?.update(0, g.rider, e, when);
    if (P) g.crowd.update(0, g.rider, g.camera, px, { hour: s.hour, day: s.day, month: when.month, sky: P.sky, level: s.people, cars: g.drive.cars, flying: !g.rider.walk && !!g.rider.spec.move, words: false }); g.glints.update(0, g.camera);
  }
  // for a pause without the photo mode, once a picture: works only while something changes
  step(dt) { if (this.light(dt)) this.scene(dt); }
}
