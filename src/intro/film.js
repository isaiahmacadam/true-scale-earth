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
//   drops: true                 a few water drops on the lens in blown rain and beside splashes, as a player has them (world/lens.js)
//   shutter, samples            its own shutter and number of moments          reach: metres that must be loaded, 1500 if left out
//   hold: [8, 10.5]             the camera on its path moves only between these two seconds and is still before and after
//   roll: 2                     a ride is already under way for so many seconds when the shot begins, so that it neither drops nor starts: 2 on the ground, 0 in the air
//   steady: true              a ride keeps exactly to its `speed`, up and down the slope
//   free: 260                 no car this many metres ahead in the lane of a ride
//   tone: '#e0a030'           the colour of the seaplane that is flown, one of those at the docks
//   lean: 0 to 1                how far the camera leans into its bends, as a bird does
//   ride: "walk", "bike", "scooter", "seaplane", "helicopter" or "motorboat" instead of a path: a real ride with the game's own physics and camera, with
//   from: { x, y, z, a, v }, line: [[x, y], ...] to follow at speed (m/s), keys: [[0, { "go": 1 }], ...] held from each second on
//   ease: true                                 the keys glide softly from one to the next instead: for calm flying
//   call: "orcas", or a site in special.json for its fireworks: they begin while the shot is made ready, `before` seconds ahead of it, and last `show` seconds (240)
//   near: [x, y]                                the orcas swim past this place instead of past the camera, so that a still camera can look at them from any side
//   follow: "ride", "orcas", "gull" or "boat"   the camera on its path turns with it, and with
//   beside: [ahead, left, up]                   it goes along instead, so many metres away from it; the path then only says where to look for
//                                               one. Two such places: it glides from the first to the second during the shot
//   bird: { do: 'walk' | 'start' | 'fly' | 'land', ... }   a gull that does exactly this, see extras.js; follow: "gull" keeps to it
//   downpour: [[n, wide, strong], ...]           more rain: so many drops in a box so many times 26 metres wide, each so much longer and brighter
//   splashes: [x, y, metres, n]                 so many drops that burst on the ground around x, y, for a downpour
//   indoors: 'central-library'                 the camera is inside this building of rooms.json: waits for its floors, and people read there
//   gull: [x, y, z, a, u, v, w]                 a gull glides here when the shot begins, heading for u, v, w; from then on it flies as they all do
//   gaze: [1, 2]   go: [3, 4]                   between these seconds the eyes turn from the path to it, and the camera flies from the path to it;
//   focus: 30                                  the lens while the eyes rest on it
//   aim: [ahead, left, up]                      looks past it by so much, so that it isn't in the middle
//   rig: [{ when, beside, aim, fov }, ...]      instead of beside, aim and fov: where the camera goes along at these seconds, and what it looks at
//   tall: { ... }                               what is different in an upright picture; tools/film.mjs puts it in
import { lettering } from '../world/shops.js';
import * as THREE from 'three';
import { Keys, Shot } from './shots.js';
import { Lens } from './lens.js';
import { screenCopy } from '../world/past.js';
import { pass, bird, splashes } from './extras.js';
import { VEHICLES } from '../play/vehicles.js';

const KMH = 3.6, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const FPS = 30, SHUTTER = .5, SAMPLES = 8;        // pictures a second, share of each that the shutter is open (1/60 s), moments in it

// the value from each second on, the same gliding softly from one to the next, and a value that glides from the first to the last
export const from = (list, t) => { let v = list[0][1]; for (const [s, w] of list) if (t >= s) v = w; return v; };
export const glide = (list, t) => { const i = list.findIndex(([s]) => s > t); if (i < 1) return list.at(i)[1]; const [[a, v], [b, w]] = [list[i - 1], list[i]], k = smooth((t - a) / (b - a)), all = new Set([...Object.keys(v), ...Object.keys(w)]); return Object.fromEntries([...all].map((q) => [q, (v[q] || 0) + ((w[q] || 0) - (v[q] || 0)) * k])); };
export const along = (list, k) => { const x = clamp(k, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return list.length < 2 ? list[0] : list[i] + (list[i + 1] - list[i]) * (x - i); };
// The moments of picture n, in seconds from the start of the shot: while the shutter is open, and then the rest of the way to the next picture
export function moments(n, fps, shutter, samples) { const s = Math.max(1, samples); return Array.from({ length: s }, (_, k) => (n + (s > 1 ? shutter * k / s : 0)) / fps); }

// adds pictures up in light, then shows their average
export class Blur {
  constructor(renderer) {
    this.r = renderer; const { width: w, height: h } = renderer.domElement; this.shot = screenCopy(renderer, w, h); this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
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
  let warm = -1;      // the next picture if the last one was drawn too
  const r = g.rider, own = { rider: r.update, head: g.head.update, read: g.input.read }, base = 64; let s, path, rig = null, t = 0, wetter = null, blur = null, aim = 0, prey = null, going = false, heavy = [], lens = null;
  const light = (force) => {
    const day = s.days ? from(s.days, t) : s.day ?? 170, hour = s.days?.findLast(([at]) => t >= at)?.[2] ?? (s.hours ? along(s.hours, t / s.seconds) : s.hour ?? 14); if (day !== g.state.day) { g.set('day', day); force = true; } g.sky.day = day; g.state.hour = g.sky.hour = hour;
    if (force) { g.sky.rain = s.weather === 'rain' ? 1 : 0; g.sky.cloud = { rain: 1, cloudy: .86 }[s.weather] ?? .3; g.sky.fog = s.weather === 'fog' ? 1 : 0; } if (force) g.sky.update(0, true);        // an hour that glides is painted bit by bit, as in the game
  };
  const look = () => path.view(s.hold && !path.keys ? clamp((t - s.hold[0]) / (s.hold[1] - s.hold[0]), 0, 1) * s.seconds : t, s.soft ?? .5);        // hold: the camera moves only between these two seconds
  const eye = () => { const { at } = going ? { at: [g.camera.position.x, -g.camera.position.z, g.camera.position.y] } : path ? look() : { at: [r.x, r.y, r.z] }; return [at[0], at[1], Math.max(0, at[2] - 60)]; };
  // Everything around the camera is there: the ground nearby at full detail too
  const ready = async () => { const [x, y, up] = eye(); for (let i = 0; i < 20000; i++) { g.city.update(x, y, 0, 0, up); if (g.city.ready(x, y, s.reach || 1500) >= 1 && !g.city.busy && !g.city.queue?.length && !g.rooms?.whole?.list.some((q) => q.state === 'comes')) return; await wait(15); } console.error('film: the city never finished loading'); };
  // What the camera follows: the one nearest to it when the shot begins, and the same one from then on. a: the way it heads, which turns gently
  const subject = (dt, x, y) => {
    const near = (l, at) => l.reduce((b, o) => { const [u, v] = at(o), d = Math.hypot(u - (prey?.x ?? x), v - (prey?.y ?? y)); return d < b.d ? { d, o } : b; }, { d: 1e9 }).o, was = prey; let p;
    if (s.follow === 'ride') p = r; else if (s.follow === 'orcas') p = g.sealife?.life.orcas.list[0]; else if (s.follow === 'gull') p = was?.one && !was.one.gone ? was.one : near(g.gulls.flock.list.filter((q) => q.state === 'glide' && !q.spot), (q) => [q.x, q.y]); else { const b = near(g.sealife?.boats.filter((q) => was || q[3] > 2) || [], (q) => q); p = b && { x: b[0], y: b[1], z: b[2], a: was && Math.hypot(b[0] - was.x, b[1] - was.y) > .002 ? Math.atan2(b[1] - was.y, b[0] - was.x) : was?.to }; }
    if (!p) return prey; const to = p.a ?? 0, z = s.follow === 'orcas' ? g.skyline.sea : p.seen ?? p.mid ?? p.z, a = p.view !== undefined ? p.view : was?.a === undefined || p.a === undefined ? p.a : was.a + wrap(to - was.a) * (1 - Math.exp(-dt / 1.2)); return prey = { one: p, x: p.x, y: p.y, z, to: p.a, a };
  };
  const off = (q, by) => { const [ahead, left, up] = by[0].length ? by[0].map((v, i) => v + (by[1][i] - v) * smooth(t / s.seconds)) : by; const c = Math.cos(q.a ?? 0), n = Math.sin(q.a ?? 0); return [q.x + c * ahead - n * left, q.y + n * ahead + c * left, q.z + up]; };
  const free = () => {      // nobody ahead or close behind in the lane of the one who rides
    const T = g.drive?.t; if (!T) return; const [u, v] = [Math.cos(r.a), Math.sin(r.a)]; for (const c of T.cars) { const x = c.x - r.x, y = c.y - r.y, on = x * u + y * v; if (Math.cos(c.a - r.a) > 0 && Math.abs(y * u - x * v) < 2.4 && on > -40 && on < s.free) c.gone = true; }
  };
  const camera = (dt = 0) => {                         // on the path or beside something, with the player standing below it as somebody nobody sees
    let { at, to, fov } = (path && look()) || { fov: s.fov || base }; const c = g.camera, w = rig?.at(t), q = s.follow && going && subject(dt, ...(at || [r.x, r.y])); if (w) { fov = w[6]; if (q) { at = off(q, w.slice(0, 3)); to = off(q, w.slice(3, 6)); } } else if (q) { const k = s.gaze ? smooth((t - s.gaze[0]) / (s.gaze[1] - s.gaze[0])) : 1, m = s.go ? smooth((t - s.go[0]) / (s.go[1] - s.go[0])) : 1, mix = (a, b, x) => a ? a.map((v, i) => v + (b[i] - v) * x) : b, far = (p) => { const d = Math.hypot(...p.map((v, i) => v - at[i])) || 1; return p.map((v, i) => at[i] + (v - at[i]) / d * 9); }; if (k < 1) to = mix(far(to), far(off(q, s.go ? [0, 0, 0] : s.aim || [0, 0, 0])), k); else to = off(q, s.go ? (s.aim || [0, 0, 0]).map((v) => v * m) : s.aim || [0, 0, 0]); if (s.focus) fov += (s.focus - fov) * k * (1 - (s.go ? m : 0)); if (s.beside) at = mix(at, off(q, s.beside), m); } if (!at) return;
    if (!s.ride) { r.x = at[0]; r.y = at[1]; r.z = s.indoors ? at[2] - 1.6 : g.terrain.surface(at[0], at[1], 1e3); r.v = 0; } c.position.set(at[0], at[2], -at[1]); c.up.set(0, 1, 0); c.lookAt(to[0], to[2], -to[1]); if (s.lean && path && !s.beside) { const [a, b, d] = [-.35, 0, .35].map((k) => path.view(clamp(t + k, 0, s.seconds), s.soft ?? .5).at), way = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]); c.rotateZ(clamp(wrap(way(b, d) - way(a, b)) * 2.2 * s.lean * (Math.min(t, s.seconds - t, .5) * 2), -.7, .7)); } if (Math.abs(c.fov - fov) > .001) { c.fov = fov; c.updateProjectionMatrix(); }
  };
  const hands = function () {                          // on a ride: the keys of the shot, or along its line
    Object.assign(this, { go: 0, turn: 0, pitch: 0, sharp: 0, hard: false, fast: false, hop: false, glance: [0, 0] }, s.keys && (s.ease ? glide : from)(s.keys, t)); g.pilot.idle = 0; const l = s.line; if (!l) return this;
    if (r.walk) this.pace = (s.speed || 1.5) * KMH; else if (s.steady) r.v = s.speed; if (s.free) free(); while (aim < l.length - 1 && Math.hypot(l[aim][0] - r.x, l[aim][1] - r.y) < Math.max(4, r.v * .8)) aim++; const d = wrap(Math.atan2(l[aim][1] - r.y, l[aim][0] - r.x) - r.a); this.turn = clamp(-d * 2.4, -1, 1); this.go = r.walk || r.v < (s.speed || 7) ? 1 : 0; return this;
  };
  const call = async (what) => { for (let i = 0; i < 400 && !(what === 'orcas' ? g.sealife : g.moments.sites?.[what]); i++) { g.step(.02); await wait(20); } if (what === 'orcas') { g.step(.02); const all = g.sealife?.life.orcas; if (all) { all.t = 0; all.w.seed = (s.seed || 1) * 7919; }        // the same family in the same order every time
      if (!g.sealife?.life.call('orcas', s.near ? { x: s.near[0], y: s.near[1] } : undefined)) console.error('film: no orcas here'); } else g.moments.begin({ site: what, seed: s.seed || 3, colours: g.moments.list.find((m) => m.site === what)?.colours }, s.show || 240, 0); for (let i = 0; what !== 'orcas' && i < 400 && !g.moments.show.show; i++) await wait(20); };
  // Waits until the graphics card has drawn what it was given. A picture is the average of many: sent off in one piece they can take so long
  // that the system takes the card away from the page ("GPU Timeout Error" on a Mac), and the game starts again in the middle of a shot.
  const one = new Uint8Array(4), settle = () => { const gl = g.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); };
  const hide = () => { for (const k in g.garage.rides) if (!g.garage.rides[k].stays) g.garage.rides[k].g.visible = false; };

  return {
    // gets a shot ready: the place, the light, the weather, and some seconds for traffic and people to spread out
    async open(shot) {
      s = shot; g.drive?.closeup(); warm = -1; t = 0; aim = 0; prey = null; going = false; path = s.path ? new Shot(s) : null; rig = s.rig ? new Keys(s.rig.map((k) => [k.when, [...k.beside, ...k.aim, k.fov]]), s.soft ?? .5) : null; document.body.classList.add('is-film'); await Promise.all([g.loaded, g.across?.().then(() => g.peaks?.()), g.gulls.ready, lettering(), s.ride === 'motorboat' && Promise.resolve(g.boat).then((b) => b.man())]); r.update = own.rider; g.head.update = own.head; g.input.read = own.read; g.garage.quit(); g.moments.show?.stop(); for (const m of heavy) { g.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } heavy = (s.downpour || []).map(([n, wide, strong]) => g.rain.layer(n, wide, strong)); if (s.splashes) wetter = s.splashes;      // more drops than usual, in boxes as big as the shot needs
      if (s.lens) (lens ||= new Lens(g.finish)).set(...s.lens); else lens?.set(0, 10);
      for (let i = 0; i < 3000 && !g.crowd; i++) { g.step(.02); await wait(20); } g.begin(); Object.assign(g.state, { weather: s.weather || 'clear', traffic: s.traffic || 'light', people: s.people || 'light', lamp: !!s.ride && s.ride !== 'walk', words: false, auto: false, cycle: false, drops: !!s.drops, mode: 45 }); g.head.motion = 'gentle';
      await g.crowd.figures.ready; g.crowd.figures.closeup(); const folk = g.crowd.people; folk.clear(); folk.fresh = true; folk.seed = s.seed || 7; Object.assign(g.gulls.flock, { list: [], at: [1e9, 0], time: 0, seed: s.seed || 11 });        // the same people and gulls whatever was filmed before
      { const F = g.crowd.figures; own.guest ??= F.runner; F.runner = (s.pass || []).some((p) => p.who?.some((q) => q.star)) ? own.guest : undefined; }        // the guest of ?person=new comes only where a shot asks for it
      if (g.seagull) g.seagull.update = () => {};        // the gull that one can be, with its fry, stays out of the picture
      if (!s.ride) { r.walk = true; r.update = () => {}; g.head.update = camera; g.garage.show(null); camera(); }
      else {
        const f = { v: 0, ...s.from }, foot = s.ride === 'walk', spec = foot ? {} : VEHICLES[s.ride]; g.input.read = hands; if (!f.a && s.line) f.a = Math.atan2(s.line[1][1] - s.line[0][1], s.line[1][0] - s.line[0][0]);
        r.walk = foot; if (foot) g.garage.show(null); else { r.spec = spec; g.garage.last = s.ride; g.garage.show(s.ride); } if (spec.again) { spec.again(r, { gas: .5, up: true, ...(s.line && { x: s.line[0][0], y: s.line[0][1] }), ...f }); g.chase.reset(); g.chase.first = !!s.seat; } else { const [x, y] = s.line?.[0] || [f.x, f.y]; r.place(x, y, null, f.z); r.a = f.a; r.good = [x, y, f.a, r.z]; } r.v = f.v; g.head.reset(r.a); if (r.planes) r.planes.own = s.tone || (own.tone ??= r.planes.own);
        const look = own.head; g.head.update = function (dt, who, o) { return look.call(this, dt, who, { ...o, base: s.fov || base }); }; if (path || s.beside || rig) g.head.update = camera;
      }
      g.state.hour = ((s.hour ?? 14) + 6) % 24; g.step(1e-3); light(true); await ready(); if (s.call) await call(s.call); const go = r.update, start = [r.x, r.y, r.z, r.a, r.v]; r.update = () => {}; for (let k = 0; k < 3000 && s.indoors && !g.rooms?.whole?.list.some((q) => q.spec.file === s.indoors && q.state === 'here'); k++) { g.step(.02); await wait(20); } for (let k = 0; k < (s.before ?? 6) * 20; k++) { g.step(.05); if (k % 20 === 0) await ready(); } for (const p of s.pass || []) pass(g.crowd.people, p, r); if (s.pass) for (let k = 0; k < 30; k++) g.step(.05); r.update = go; [r.x, r.y, r.z, r.a, r.v] = start; for (let k = 0; k < 60 * (s.roll ?? (VEHICLES[s.ride] && !VEHICLES[s.ride].again ? 2 : 0)); k++) g.step(1 / 60); going = !!s.follow; if (s.gull) { const [x, y, z, a, ...to] = s.gull, F = g.gulls.flock; F.list.push(prey = { one: null, x, y, z, a, v: 8.5, vz: 0, bank: 0, flap: 0, beat: .2, power: 0, state: 'glide', wait: 0, size: 1.05, tone: .4, head: 0, headTo: 0, d: 20, glide: 0, spot: null, to }); prey = { one: prey, x, y, z, a, to: a }; } if (s.bird) { const F = g.gulls.flock, o = bird(s.bird, (x, y) => g.terrain.surface(x, y, 1e3)); F.list.push(o); if (going) prey = { one: o, x: o.x, y: o.y, z: o.mid, a: o.a, to: o.a }; } light(true); if (going) { g.step(.02); g.step(.02); } await ready();        // two steps show which way it goes
      if (wetter) { heavy.push(splashes(g.scene, g.rain, wetter, (x, y) => g.terrain.surface(x, y, 1e3))); wetter = null; } g.sky.wet = s.weather === 'rain' ? 1 : 0;
    },
    // takes picture n; the pictures of a shot must be taken in order. draw: false only moves on
    async take(n, { fps = FPS, shutter = s.shutter ?? SHUTTER, samples = s.samples ?? SAMPLES, draw = true, sure = false } = {}) {
      t = n / fps; if (sure || n % 10 === 0) await ready(); const all = draw ? moments(n, fps, shutter, samples) : [n / fps], end = (n + 1) / fps;
      for (const [k, at] of all.entries()) { t = at; light(); g.step(Math.max(1e-4, (all[k + 1] ?? (all.length > 1 ? at + shutter / samples / fps : end)) - at)); if (!s.ride) hide(); if (!draw) continue; if (warm !== n) { warm = n; for (let i = 0; i < 2; i++) { g.draw(); settle(); } }        // the water mirrors the picture of a moment ago (past.js): after a pause or a cut it needs one from here first
        if (s.lens?.length > 2) { const [o, m, o2, m2, a, b] = s.lens, k = smooth((t - a) / (b - a)); lens.set(o + (o2 - o) * k, m + (m2 - m) * k); } g.draw(); if (all.length > 1) (blur ||= new Blur(g.renderer)).take(all.length); settle(); }
      if (draw) warm = n + 1; if (all.length > 1) { const url = g.renderer.domElement.toDataURL('image/jpeg', .95); const left = end - all.at(-1) - shutter / samples / fps; if (left > 1e-5) g.step(left); return url; }
      return draw ? g.renderer.domElement.toDataURL('image/jpeg', .95) : null;
    },
    get at() { return { t, ...(path ? look() : { at: [r.x, r.y, r.z] }), tris: g.renderer.info.render.triangles }; },
  };
}
