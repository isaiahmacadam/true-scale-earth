// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Film mode, only for making films: open the game with ?film and the shots of a city (cities/<city>/shots.json) can be taken one
// picture at a time. The clock moves by exactly one picture, however long the drawing takes, so a slow computer makes the same
// film as a fast one. There is nothing on screen but the city, and nothing in it that a player would not see.
// The shutter is that of a camera: it stays open for a share of each picture, and what moves meanwhile is blurred. The picture is
// the average of several moments, taken in light and not in screen values. Never on while somebody plays.
// tools/film.mjs works it. A shot is what intro/shots.js reads, and may also have:
//   days: [[0, 95, 19], [3, 296, 17.4]]   the day of the year from each second on, and the hour if it differs from day to day        hours: [19, 21]   the hour at the start and at the end
//   weather, traffic, people    as in the settings                             soft: 0 to 1, how gently the camera sets off and stops
//   seed                        another number, other people in the picture
//   shutter, samples            its own shutter and number of moments          reach: metres that must be loaded, 1500 if left out
//   ride: "bike", "scooter" or "seaplane" instead of a path: a real ride with the game's own physics and camera, with
//   from: { x, y, z, a, v }, line: [[x, y], ...] to follow at speed (m/s), keys: [[0, { "go": 1 }], ...] held from each second on
import * as THREE from 'three';
import { Shot } from './shots.js';
import { VEHICLES } from '../play/vehicles.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const FPS = 30, SHUTTER = .5, SAMPLES = 8;        // pictures a second, share of each that the shutter is open (1/60 s), moments in it

// the value from each second on, and a value that glides from the first to the last
export const from = (list, t) => { let v = list[0][1]; for (const [s, w] of list) if (t >= s) v = w; return v; };
export const along = (list, k) => { const x = clamp(k, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return list.length < 2 ? list[0] : list[i] + (list[i + 1] - list[i]) * (x - i); };
// The moments of picture n, in seconds from the start of the shot: while the shutter is open, and then the rest of the way to the next picture
export function moments(n, fps, shutter, samples) { const s = Math.max(1, samples); return Array.from({ length: s }, (_, k) => (n + (s > 1 ? shutter * k / s : 0)) / fps); }

// adds pictures up in light, then shows their average
class Blur {
  constructor(renderer) {
    this.r = renderer; const { width: w, height: h } = renderer.domElement; this.shot = new THREE.FramebufferTexture(w, h); this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const quad = (frag, more) => { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D t; uniform float k; varying vec2 u; void main(){ vec3 c = texture2D(t, u).rgb; ${frag} gl_FragColor = vec4(c, 1.); }`, ...more })); m.frustumCulled = false; s.add(m); return { s, u: m.material.uniforms }; };
    this.add = quad('c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)) * k;', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }); this.show = quad('c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));'); this.cam = new THREE.OrthographicCamera(); this.n = 0;
  }
  take(of) {
    const r = this.r, auto = r.autoClear; r.copyFramebufferToTexture(this.shot); this.add.u.t.value = this.shot; this.add.u.k.value = 1 / of; r.autoClear = false; r.setRenderTarget(this.sum); if (!this.n++) { r.setClearColor(0, 1); r.clear(); } r.render(this.add.s, this.cam); r.setRenderTarget(null);
    if (this.n >= of) { this.n = 0; this.show.u.t.value = this.sum.texture; r.render(this.show.s, this.cam); } r.autoClear = auto;
  }
  dispose() { this.shot.dispose(); this.sum.dispose(); }
}

export function film(g) {
  const r = g.rider, own = { rider: r.update, head: g.head.update, read: g.input.read }, base = 64; let s, path, t = 0, blur = null, aim = 0;
  const light = (force) => {
    const day = s.days ? from(s.days, t) : s.day ?? 170, hour = s.days?.findLast(([at]) => t >= at)?.[2] ?? (s.hours ? along(s.hours, t / s.seconds) : s.hour ?? 14); if (day !== g.state.day) { g.set('day', day); force = true; } g.sky.day = day; g.state.hour = g.sky.hour = hour;
    if (force) { g.sky.rain = s.weather === 'rain' ? 1 : 0; g.sky.cloud = { rain: 1, cloudy: .86 }[s.weather] ?? .3; } if (force) g.sky.update(0, true);        // an hour that glides is painted bit by bit, as in the game
  };
  const eye = () => { const { at } = path ? path.view(t, s.soft ?? .5) : { at: [r.x, r.y, r.z] }; return [at[0], at[1], Math.max(0, at[2] - 60)]; };
  // Everything around the camera is there: the ground nearby at full detail too
  const ready = async () => { const [x, y, up] = eye(); for (let i = 0; i < 4000; i++) { g.city.update(x, y, 0, 0, up); if (g.city.ready(x, y, s.reach || 1500) >= 1 && !g.city.busy && !g.city.queue?.length) return; await wait(15); } console.error('film: the city never finished loading'); };
  const camera = () => {                               // on the path, with the player standing below it as somebody nobody sees
    const { at, to, fov } = path.view(t, s.soft ?? .5), c = g.camera; r.x = at[0]; r.y = at[1]; r.z = g.terrain.surface(at[0], at[1], 1e3); r.v = 0; c.position.set(at[0], at[2], -at[1]); c.up.set(0, 1, 0); c.lookAt(to[0], to[2], -to[1]); if (Math.abs(c.fov - fov) > .001) { c.fov = fov; c.updateProjectionMatrix(); }
  };
  const hands = function () {                          // on a ride: the keys of the shot, or along its line
    Object.assign(this, { go: 0, turn: 0, pitch: 0, sharp: 0, hard: false, fast: false, hop: false, glance: [0, 0] }, s.keys && from(s.keys, t)); g.pilot.idle = 0; const l = s.line; if (!l) return this;
    while (aim < l.length - 1 && Math.hypot(l[aim][0] - r.x, l[aim][1] - r.y) < Math.max(4, r.v * .8)) aim++; const d = wrap(Math.atan2(l[aim][1] - r.y, l[aim][0] - r.x) - r.a); this.turn = clamp(-d * 2.4, -1, 1); this.go = r.v < (s.speed || 7) ? 1 : 0; return this;
  };
  const hide = () => { for (const k in g.garage.rides) if (!g.garage.rides[k].stays) g.garage.rides[k].g.visible = false; };

  return {
    // gets a shot ready: the place, the light, the weather, and some seconds for traffic and people to spread out
    async open(shot) {
      s = shot; t = 0; aim = 0; path = s.ride ? null : new Shot(s); document.body.classList.add('is-film'); await g.loaded; r.update = own.rider; g.head.update = own.head; g.input.read = own.read; g.garage.quit();
      for (let i = 0; i < 3000 && !g.crowd; i++) { g.step(.02); await wait(20); } g.begin(); Object.assign(g.state, { weather: s.weather || 'clear', traffic: s.traffic || 'light', people: s.people || 'light', lamp: !!s.ride, words: false, auto: false, cycle: false, mode: 45 }); g.head.motion = 'gentle';
      const folk = g.crowd.people; folk.clear(); folk.fresh = true; folk.seed = s.seed || 7;        // the same people whatever was filmed before
      if (path) { r.walk = true; r.update = () => {}; g.head.update = camera; g.garage.show(null); camera(); }
      else {
        const f = { v: 0, ...s.from }, spec = VEHICLES[s.ride]; g.input.read = hands; if (!f.a && s.line) f.a = Math.atan2(s.line[1][1] - s.line[0][1], s.line[1][0] - s.line[0][0]);
        r.walk = false; r.spec = spec; g.garage.last = s.ride; g.garage.show(s.ride); if (spec.again) { spec.again(r, { gas: .5, up: true, ...f }); g.chase.reset(); g.chase.first = !!s.seat; } else { const [x, y] = s.line?.[0] || [f.x, f.y]; r.place(x, y, null, f.z); r.a = f.a; r.good = [x, y, f.a, r.z]; } r.v = f.v; g.head.reset(r.a);
        const look = own.head; g.head.update = function (dt, who, o) { return look.call(this, dt, who, { ...o, base: s.fov || base }); };
      }
      light(true); await ready(); const go = r.update, start = [r.x, r.y, r.z, r.a, r.v]; r.update = () => {}; for (let k = 0; k < (s.before ?? 6) * 20; k++) { g.step(.05); if (k % 20 === 0) await ready(); } r.update = go; [r.x, r.y, r.z, r.a, r.v] = start; light(true); await ready(); g.sky.wet = s.weather === 'rain' ? 1 : 0;
    },
    // takes picture n; the pictures of a shot must be taken in order. draw: false only moves on
    async take(n, { fps = FPS, shutter = s.shutter ?? SHUTTER, samples = s.samples ?? SAMPLES, draw = true, sure = false } = {}) {
      t = n / fps; if (sure || n % 10 === 0) await ready(); const all = draw ? moments(n, fps, shutter, samples) : [n / fps], end = (n + 1) / fps;
      for (const [k, at] of all.entries()) { t = at; light(); g.step(Math.max(1e-4, (all[k + 1] ?? (all.length > 1 ? at + shutter / samples / fps : end)) - at)); if (path) hide(); if (!draw) continue; g.draw(); if (all.length > 1) (blur ||= new Blur(g.renderer)).take(all.length); }
      if (all.length > 1) { const url = g.renderer.domElement.toDataURL('image/jpeg', .95); const left = end - all.at(-1) - shutter / samples / fps; if (left > 1e-5) g.step(left); return url; }
      return draw ? g.renderer.domElement.toDataURL('image/jpeg', .95) : null;
    },
    get at() { return { t, ...(path ? path.view(t, s.soft ?? .5) : { at: [r.x, r.y, r.z] }), tris: g.renderer.info.render.triangles }; },
  };
}
