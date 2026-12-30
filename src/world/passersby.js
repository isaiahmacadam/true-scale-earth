// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Brings the people of a city onto the screen: who is in view, how finely each is drawn, their dogs, and the few words somebody says.
import { Vector3 } from 'three';
import { People } from '../life/people.js';
import { Figures } from './figures.js';
import { Dogs } from './dogs.js';
import { Play } from './play.js';
import { LEFT } from './left.js';
import { area } from '../ui/screen.js';

const v = new Vector3(), HEARD = 'tsc.heard', SEEN = 'tsc.seen';
const heard = (k = HEARD) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } }, keep = (l, k = HEARD) => { try { localStorage.setItem(k, JSON.stringify(l)); } catch { /* private mode */ } };
export class Passersby {
  constructor(scene, parts) { this.people = new People(parts); this.figures = new Figures(scene, parts, this.people); this.dogs = new Dogs(scene); this.play = new Play(scene); const e = parts.man.own('events.json'); if (e) Promise.all([import('../life/events.js'), e()]).then(([{ Events }, { default: list }]) => { this.people.scenes.events = new Events(this.people.scenes, list); }).catch((e) => console.error('events', e)); const l = parts.man.own('lines.json'); if (l) Promise.all([import('../life/chatter.js'), l()]).then(([{ Chatter }, { default: file }]) => { this.people.chatter = new Chatter(this.people, file, { said: heard(), keep: (l) => keep(l) }); }).catch((e) => console.error('lines', e)); const c = parts.man.own('encounters.json'); import('../life/around.js').then(({ Around }) => { this.people.around = new Around(this.people); }).catch((e) => console.error('around', e)); if (c) Promise.all([import('../life/director.js'), import('../life/meetings.js'), c()]).then(([{ Director }, { Meetings }, { default: file }]) => { this.people.director = new Director(file, { seen: heard(SEEN), keep: (l) => keep(l, SEEN) }); new Meetings(this.people); }).catch((e) => console.error('encounters', e)); this.lawns = (parts.place.scenes || []).filter((s) => s.what === 'picnic').map((s) => s.at); this.serve = () => import('./picnic.js').then(({ serve }) => { serve(scene, this.play); this.people.scenes.seen = 0; }).catch((e) => console.error('picnic', e)); import('../life/footwork.js').then(({ Footwork }) => { this.people.feet = new Footwork(this.people); }).catch((e) => console.error('feet', e)); this.shown = true; this.me = {}; this.say = Object.assign(document.createElement('div'), { className: 'says off' }); this.say.setAttribute('aria-hidden', 'true'); document.getElementById('ui').prepend(this.say); }
  // most: [near, middle, everybody], from the graphics level
  limit([near, mid, all]) { this.figures.most = [near, mid]; this.people.max = all; }
  // dt 0: nobody moves, they are only drawn again for a camera that moved
  update(dt, rider, camera, px, { hour, day, month, rain, sky, level, cars, flying, words }) {
    if (!this.figures.cast) return;      // nobody takes part before they can be drawn: you would bump into people you can't see
    const P = this.people, m = this.me, e = camera.matrixWorld.elements; P.set(level); P.month = month; P.sky = sky; m.x = rider.x; m.y = rider.y; m.z = rider.z; m.a = rider.a; m.v = rider.v; m.walk = rider.walk; m.look = Math.atan2(e[10], -e[8]); m.ghost = flying; m.loud = flying && !rider.spec.bird && !rider.nobody; m.nobody = !!rider.nobody; m.air = rider.air; m.wide = rider.walk ? 0 : rider.spec.wide; m.mute = !words; m.craft = rider.walk ? null : rider.spec.label?.toLowerCase(); m.high = flying ? rider.z - P.terrain.ground(rider.x, rider.y) : 0; if (dt) { m.push = null; P.update(dt, m, { hour, day, rain, cars }); if (m.push && !flying) this.yield(rider, m.push); }
    if (this.lawns.some(([x, y]) => Math.hypot(x - m.x, y - m.y) < 400)) { this.lawns = []; this.serve(); }      // what picnics need comes when the first lawn is near
    if (LEFT.size && !this.asked) { this.asked = true; Promise.all([import('../life/neighbours.js'), import('./belongings.js')]).then(([{ Neighbours }, { bring }]) => { bring(this.dogs.pool.m.parent, this.play); P.scenes.neighbours = new Neighbours(P); }).catch((e) => console.error('neighbours', e)); }      // the people beside the things along the walls
    const cx = e[12], cy = e[13], cz = e[14], f = -1; for (const p of P.list) {      // in front of the camera and inside its picture, with room for the shoulders
      v.set(p.draw[0][0], p.draw[0][1] + .9, p.draw[0][2]); p.far = Math.hypot(v.x - cx, v.y - cy, v.z - cz); v.applyMatrix4(camera.matrixWorldInverse); const z = f * v.z, half = Math.tan(camera.fov * Math.PI / 360); p.seen = z > -1.5 && Math.abs(v.x) < z * half * camera.aspect + 2 && Math.abs(v.y) < z * half + 2;
    }
    const d = P.list.map((p) => p.d); P.list.forEach((p) => { p.d = p.far; }); this.figures.draw(P.list, px); P.list.forEach((p, i) => { p.d = d[i]; }); this.dogs.draw(P.dogs); this.play.draw(P.scenes.things, m); this.speak(camera, words);
  }
  // you and somebody touched (life/manners.js): you lose a little speed, the bike wobbles once, and nobody who sits is ridden over
  yield(r, { x, y, keep }) { const l = Math.hypot(x, y); if (l > 1e-4) { const k = Math.min(1, .5 / l), [a, b] = r.collide(r.x + x * k, r.y + y * k, .34); r.x += x * k + a; r.y += y * k + b; } if (keep < 1) { r.v *= keep; if (r.walk) { r.wx *= keep; r.wy *= keep; } else { r.wob = Math.max(r.wob, .06); r.down = r.clock; } } }
  // rings and a little foam around whoever swims near you
  stir(ripples, dt) {
    const m = this.me; for (const s of this.people.scenes.on) for (const p of s.swimmers || []) { if (p.d > 60) continue; ripples.follow(m.x, m.y); const c = Math.cos(p.a), n = Math.sin(p.a), go = p.fast / .85; ripples.press(p.x + c * .3, p.y + n * .3, .5, .035 + .03 * go, dt); if (p.stroke === 'crawl' && go > .3) ripples.churn(p.x - c * .8, p.y - n * .8, .45, dt * 1.1); }
  }
  // what there is to hear, for play/sound.js, once a frame: voices and steps, a musician, and what happens in the scenes
  hear(sound) {
    const P = this.people, on = P.scenes.on; sound.crowd?.(P.voices, P.steps, P.dogs.filter((d) => !d.hush)); for (const [kind, at] of P.scenes.heard) sound.play?.(kind, at);
    for (const s of on) if (s.player && !s.sound) s.sound = sound.musician?.({ x: s.player.x, y: s.player.y, z: s.player.z }) || null; this.bands = (this.bands || []).filter((s) => on.includes(s) || (s.sound?.stop?.(), false)); for (const s of on) if (s.sound && !this.bands.includes(s)) this.bands.push(s);
  }
  speak(camera, words) {
    const s = words ? this.people.says : null; if (s !== this.now) { this.now = s; if (s) this.say.textContent = s.text; } let on = false;
    if (s) { v.set(s.p.draw[0][0], s.p.draw[0][1] + 1.72 * s.p.height + .22, s.p.draw[0][2]).project(camera); on = v.z < 1 && v.z > 0 && Math.abs(v.x) < .92 && Math.abs(v.y) < .92; if (on) this.say.style.transform = `translate(${((v.x + 1) / 2 * area.w).toFixed(1)}px, ${((1 - v.y) / 2 * area.h).toFixed(1)}px) translate(-50%, -100%)`; }
    // somebody calls from behind you: their words stand at the edge of the picture on their side
    if (s?.edge && !on) { const e = camera.matrixWorld.elements, a = s.p.draw[0]; const right = (a[0] - e[12]) * e[0] + (a[2] - e[14]) * e[2] > 0; on = true; this.say.style.transform = `translate(${area.w * (right ? .97 : .03)}px, ${area.h * .55}px) translate(${right ? -100 : 0}%, -100%)`; }
    this.say.classList.toggle('off', !on);
  }
}
