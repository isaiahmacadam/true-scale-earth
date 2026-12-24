// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Photo mode, from the settings: everything stands still, and the camera floats a little way off to find a picture. It is no way to
// get around: it stays within REACH of the player, goes through no wall, floor or roof, and closing it carries on from where the player
// stands. The player is never touched. The light can be that of any other hour, only for the picture. Loaded when somebody opens it.
import { Float, lens, framing } from './float.js';
import { PAST } from './input.js';
import { B } from './pad.js';
import { U } from '../core/shared.js';
import { clock, dateOf } from '../life/calendar.js';
import './photo.css';

const RAD = Math.PI / 180, IDLE = 6, PER = 3,             // seconds until the buttons fade, and hours of the day that pass in a second of holding a key
  cap = (key, button) => `<kbd class="kb">${key}</kbd><kbd class="pb">${button}</kbd>`, el = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };

export class Photo {
  constructor(g) {
    this.g = g; const c = g.camera, r = g.rider, d = c.getWorldDirection(new g.THREE.Vector3()), ui = g.ui, touch = g.input.touch, pad = g.input.pad.using;
    this.f = new Float({ x: c.position.x, y: -c.position.z, z: c.position.y, a: Math.atan2(-d.z, d.x), tip: Math.asin(d.y), fov: c.fov }, [r.x, r.y, r.z + 1.6], this.space(), g.state.motion === 'off'); this.lift = 0; this.wait = 0; this.still = 0; this.hour = g.state.hour; this.pass = 0; this.lit = this.hour; this.paint = this.beat = 0; this.torch = U.uBeam.value.w;
    ui.panel(null); ui.pause(false); ui.shutAll(); ui.card(null); ui.root.classList.add('photo');
    const bar = this.bar = el(`<div class="photobar"><label class="lens">Lens ${cap('Z', 'LB')}<input type="range" min="0" max="1" step=".005" aria-label="Lens">${cap('X', 'RB')}<output></output></label><button data-f="copy">Copy framing</button><button data-f="save" hidden>Save picture</button><button data-f="done">Done</button></div>`), rise = this.rise = el(`<div class="rise"><button aria-label="Up"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>${cap('E', 'RT')}</button><button aria-label="Down">${cap('Q', 'LT')}<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg></button></div>`), day = this.day = el(`<div class="photobar day"><label>Time ${cap('C', '◀')}<input type="range" min="0" max="23.98" step=".02" aria-label="Time of day">${cap('V', '▶')}<output></output></label></div>`), q = (k) => bar.querySelector(`[data-f=${k}]`);
    const bars = this.bars = el('<div class="photobars"></div>'); bars.append(day, bar); ui.root.append(bars, rise); for (const e of [bars, rise]) e.addEventListener('click', (c) => { if (c.detail) document.activeElement?.blur(); });      // a button that was clicked must not take the keys
    const i = this.slide = bar.querySelector('input'); i.oninput = () => { this.f.zoomTo(lens.at(+i.value)); this.awake(); }; i.onpointerup = () => i.blur();      // so that the keys fly again
    const t = this.dial = day.querySelector('input'); t.oninput = () => { this.hour = +t.value; this.awake(); }; t.onpointerup = () => t.blur(); bars.onkeydown = (e) => { if (e.code === 'Escape' && e.target.matches('input')) g.pause(false); };      // the keys of the game rest while a slider was reached by Tab, but Escape always closes
    q('copy').onclick = () => this.copy(); q('save').onclick = () => this.save(); q('done').onclick = () => g.pause(false);
    [...rise.children].forEach((b, k) => { const set = (v) => { this.lift = v; b.classList.toggle('held', !!v); this.awake(); }; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); set(k ? -1 : 1); }; b.onlostpointercapture = b.onpointercancel = () => set(0); });
    // a page inside another page may have to ask that one to save a file, and is not always allowed to
    if (self === top) q('save').hidden = false; else globalThis.claude?.use?.('downloads').then((d) => { this.files = d; q('save').hidden = !d; }).catch(() => {});
    this.move = () => this.awake(); for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, this.move, { capture: true, passive: true });
    ui.hint(pad ? 'Left stick moves, right stick looks, RT and LT go up and down, D-pad left and right change the time, B closes' : touch ? 'Left thumb moves, right thumb looks' : 'W A S D moves, arrow keys look, E and Q go up and down, C and V change the time', 9000);
  }
  // what the camera meets on its way
  space() {
    const { city, terrain: t, skyline: s, rooms } = this.g, r = rooms?.inside?.room, low = r ? this.g.camera.position.y + .9 : 1e9;
    // in a room only its four walls count: the furniture is there for feet, and as high as a person
    const own = r && [[0, 0], [r.W, 0], [r.W, r.D], [0, r.D]].map((c) => r.map(...c)), shell = own?.map(([ax, ay], i) => { const [bx, by] = own[(i + 1) % 4]; return { ax, ay, bx, by, bot: -1e9, top: 1e9, kind: 0 }; });
    return { walls: (x, y) => shell || city.wallsNear(x, y), roof: (x, y, z) => city.roof(x, y, z), surface: (x, y, z) => t.surface(x, y, z), deck: (x, y) => s.deck(x, y)?.[0] ?? null, water: (x, y) => { const w = s.water(x, y); return w === null ? null : w + Math.max(0, s.wave(x, y)); }, ceiling: low, indoors: !!r, extent: city.man.extent };
  }
  awake() { this.still = 0; }
  look(dx, dy) { this.f.look(dx, dy); this.awake(); }
  key(c) { const pad = this.g.input.pad.using; if (c === 'Enter' && this.bars.contains(document.activeElement)) return; if (['Escape', 'KeyP', 'Enter'].includes(c) || pad && c === 'KeyB') this.g.pause(false); else if (pad && c === 'Pad' && !this.bar.querySelector('[data-f=save]').hidden) this.save(); else if (pad && c === 'KeyR') this.copy(); }

  // once a picture, instead of the player's head
  step(dt) {
    const g = this.g, i = g.input, k = (...c) => +c.some((x) => i.keys.has(x)), s = i.stick, p = i.pad, w = { ahead: k('KeyW') - k('KeyS'), side: k('KeyD') - k('KeyA'), up: k('KeyE', 'Space') - k('KeyQ') + this.lift, turn: k('ArrowRight') - k('ArrowLeft'), tip: k('ArrowUp') - k('ArrowDown'), zoom: k('KeyX') - k('KeyZ'), fast: k('ShiftLeft', 'ShiftRight') }; let later = k('KeyV') - k('KeyC');
    if (s) { w.ahead -= s.dy; w.side += s.dx; if (s.far > PAST) w.fast = 1; }
    if (p.using && p.g && p.left && !p.stale) { const [x, y, far] = p.left; w.side += x * far; w.ahead -= y * far; w.up += p.down[1] - p.down[0]; w.zoom += p.held[B.RB] - p.held[B.LB]; later += p.held[B.RIGHT] - p.held[B.LEFT]; w.fast = Math.max(w.fast, (far - .7) / .3); }
    if (later || Object.values(w).some(Boolean)) this.awake(); this.pass += (later * PER - this.pass) * (1 - Math.exp(-dt / .4)); if (later || Math.abs(this.pass) > .05) this.hour = (this.hour + this.pass * dt + 24) % 24; const f = this.f, c = g.camera; f.step(dt, w);
    c.position.set(f.x, f.z, -f.y); c.rotation.set(f.tip, f.a - Math.PI / 2, 0, 'YXZ'); 
    if (Math.abs(c.fov - f.fov) > .001) { c.fov = f.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    this.light(); this.scene(dt, this.dots()); const v = lens.of(f.fov); if (document.activeElement !== this.dial) this.dial.value = this.hour; const now = clock(this.hour); if (now !== this.now) this.day.querySelector('output').textContent = this.now = now; if (document.activeElement !== this.slide) this.slide.value = v; const mm = `${Math.round(lens.mm(f.fov))} mm`; if (mm !== this.mm) this.bar.querySelector('output').textContent = this.mm = mm;
    this.still += dt; g.ui.root.classList.toggle('resting', this.still > IDLE);
  }
  // sun, sky, windows and lamps of the hour that was picked. The game keeps its own hour, so nothing has to be put back but the light
  light(hour = this.hour, now = false) {
    const g = this.g, { sky, rider: r } = g, turned = hour !== this.lit; if (turned) this.paint = 40; if (!(this.paint-- > 0)) return;      // the sky is painted in small blocks, so it goes on for some pictures
    this.lit = hour; sky.hour = hour; sky.update(0); if (now || !(this.beat = (this.beat + 1) % 8)) g.shade.update(sky.shadeDir);      // the long shadows over the whole city cost the most, so they follow a few pictures later
    if (!turned) return;
    const night = U.uNight.value, beam = U.uBeam.value, ride = g.garage.ride, dark = night > .2; g.lamps.update(this.dots());
    if (r.walk) beam.w = dark ? this.torch : 0; else { ride.shine?.(r); ride.display?.(r.v * 3.6, r.limit, night > .4, r); if (!dark) beam.w = 0; else if (r.spec.move) ride.beam?.(r, beam, U.uBeamDir.value); else beam.w = +!!g.state.lamp; }
    // clocks on towers, coloured lights and whatever else goes by the hour, in next to no time
    for (const f of g.moving) f(1e-6, { day: sky.day, hour, night, x: r.x, y: r.y, z: r.z, afloat: g.sealife?.boats, wind: r.wind.from, on: g.state.planes, playing: true, sound: g.sound, ripples: g.ripples, lamps: g.lamps, sky: g.skyline, px: this.dots() });
  }
  // nothing lives on, but everything is drawn for where the camera is now
  scene(dt, px) {
    const g = this.g, { x, y, z, a } = this.f, eye = { x, y, z, fx: Math.cos(a), fy: Math.sin(a) }, { day } = g.state, hour = this.hour, when = { hour, month: dateOf(new Date().getFullYear(), day).month }, P = g.crowd?.people;
    g.around(); for (const l of g.moments?.lightsUp || []) l.update(x, y, z); if ((this.wait -= dt) <= 0) { this.wait = .25; g.city.update(x, y, 0, 0, Math.max(0, z - 60)); g.lamps.update(px); }
    if (g.drive.t) g.drive.draw(eye, g.drive.high); g.gulls.update(0, g.rider, eye, when); g.sealife?.update(0, g.rider, eye, when);
    if (P) g.crowd.update(0, g.rider, g.camera, px, { hour, day: g.state.day, month: P.month, sky: P.sky, level: g.state.people, cars: g.drive.cars, flying: !g.rider.walk && !!g.rider.spec.move, words: false }); g.glints.update(0, g.camera);
  }

  dots() { return this.g.renderer.domElement.height / (2 * Math.tan(this.f.fov * RAD / 2)); }      // dots a metre, one metre away
  say(t) { this.g.ui.hint(t, 2600); }
  name() { const g = this.g; return `${g.streets.where(this.f.x, this.f.y)[0] || g.city.man.name}, ${clock(this.hour)}`; }
  // the place, direction and lens of the camera as one line of text: a shot as intro/shots.js reads them, with one point
  async copy() {
    const t = framing(this.f, { name: this.name(), day: this.g.state.day, hour: this.hour, weather: this.g.state.weather, wide: this.g.camera.aspect }); this.text = t;
    try { await navigator.clipboard.writeText(t); return this.say('Framing copied'); } catch { /* not allowed here, so the old way */ }
    const e = Object.assign(document.createElement('textarea'), { value: t, readOnly: true, className: 'framing' }); this.g.ui.root.append(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* nor that */ } if (ok) { e.remove(); return this.say('Framing copied'); }
    this.left?.remove(); this.left = e; e.onblur = () => e.remove(); this.say('Copy this line'); }      // it stays on the screen, to be copied by hand
  // the picture without anything on it, with every dot that the screen has
  async save() {
    const g = this.g, R = g.renderer; R.setPixelRatio(Math.max(R.getPixelRatio(), Math.min(devicePixelRatio || 1, 3))); g.lamps.update(this.dots()); g.draw(); const made = new Promise((go) => R.domElement.toBlob(go, 'image/jpeg', .94)); g.resize(); g.draw();
    const data = await made, filename = `${this.name().replace(/[^\p{L}\d]+/gu, '-')}.jpg`; if (!data) return this.say('The picture could not be saved'); try { if (this.files) await this.files.save({ filename, data }); else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } this.say('Picture saved'); } catch { this.say('The picture was not saved'); }
  }
  end() { for (const n of ['pointermove', 'pointerdown', 'keydown']) removeEventListener(n, this.move, { capture: true }); this.bars.remove(); this.rise.remove(); this.light(this.g.state.hour, true); this.left?.remove(); const ui = this.g.ui; ui.root.classList.remove('photo', 'resting'); ui.cut(); this.g.lamps.update(this.g.lamps.px); return null; }
}
