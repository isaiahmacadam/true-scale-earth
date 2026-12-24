// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Photo mode, from the settings: everything stands still, and the camera floats a little way off to find a picture. It is no way to
// get around: it stays within REACH of the player, goes through no wall, floor or roof, and closing it carries on from where the player
// stands. The player is never touched. Loaded when somebody opens it.
import { Float, lens, framing } from './float.js';
import { PAST } from './input.js';
import { B } from './pad.js';
import { dateOf } from '../life/calendar.js';
import './photo.css';

const RAD = Math.PI / 180, IDLE = 6, el = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
const hm = (h) => { const m = Math.floor(h * 60 + 1e-6); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export class Photo {
  constructor(g) {
    this.g = g; const c = g.camera, r = g.rider, d = c.getWorldDirection(new g.THREE.Vector3()), ui = g.ui, touch = g.input.touch, pad = g.input.pad.using;
    this.f = new Float({ x: c.position.x, y: -c.position.z, z: c.position.y, a: Math.atan2(-d.z, d.x), tip: Math.asin(d.y), fov: c.fov }, [r.x, r.y, r.z + 1.6], this.space(), g.state.motion === 'off'); this.lift = 0; this.wait = 0; this.still = 0;
    ui.panel(null); ui.pause(false); ui.shutAll(); ui.card(null); ui.root.classList.add('photo');
    const bar = this.bar = el(`<div class="photobar"><label>Lens <input type="range" min="0" max="1" step=".005" aria-label="Lens"><output></output></label><button data-f="copy">Copy framing</button><button data-f="save" hidden>Save picture</button><button data-f="done">Done</button></div>`), rise = this.rise = el('<div class="rise"><button aria-label="Up"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg></button><button aria-label="Down"><svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg></button></div>'), q = (k) => bar.querySelector(`[data-f=${k}]`);
    ui.root.append(bar, rise); const i = this.slide = bar.querySelector('input'); i.oninput = () => { this.f.zoomTo(lens.at(+i.value)); this.awake(); }; i.onpointerup = () => i.blur();      // so that the keys fly again
    q('copy').onclick = () => this.copy(); q('save').onclick = () => this.save(); q('done').onclick = () => g.pause(false);
    [...rise.children].forEach((b, k) => { const set = (v) => { this.lift = v; b.classList.toggle('held', !!v); this.awake(); }; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); set(k ? -1 : 1); }; b.onlostpointercapture = b.onpointercancel = () => set(0); });
    // a page inside another page may have to ask that one to save a file, and is not always allowed to
    if (self === top) q('save').hidden = false; else globalThis.claude?.use?.('downloads').then((d) => { this.files = d; q('save').hidden = !d; }).catch(() => {});
    this.move = () => this.awake(); for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, this.move, { capture: true, passive: true });
    ui.hint(pad ? 'Left stick moves, right stick looks, RT and LT go up and down, LB and RB change the lens, B closes' : touch ? 'Left thumb moves, right thumb looks' : 'W A S D moves, E and Q go up and down, arrow keys look, Z and X change the lens', 7000);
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
  key(c) { const pad = this.g.input.pad.using; if (c === 'Enter' && this.bar.contains(document.activeElement)) return; if (['Escape', 'KeyP', 'Enter'].includes(c) || pad && c === 'KeyB') this.g.pause(false); else if (pad && c === 'Pad' && !this.bar.querySelector('[data-f=save]').hidden) this.save(); else if (pad && c === 'KeyR') this.copy(); }

  // once a picture, instead of the player's head
  step(dt) {
    const g = this.g, i = g.input, k = (...c) => +c.some((x) => i.keys.has(x)), s = i.stick, p = i.pad, w = { ahead: k('KeyW') - k('KeyS'), side: k('KeyD') - k('KeyA'), up: k('KeyE') - k('KeyQ') + this.lift, turn: k('ArrowRight') - k('ArrowLeft'), tip: k('ArrowUp') - k('ArrowDown'), zoom: k('KeyZ') - k('KeyX'), fast: k('ShiftLeft', 'ShiftRight') };
    if (s) { w.ahead -= s.dy; w.side += s.dx; if (s.far > PAST) w.fast = 1; }
    if (p.using && p.g && p.left && !p.stale) { const [x, y, far] = p.left; w.side += x * far; w.ahead -= y * far; w.up += p.down[1] - p.down[0]; w.zoom += p.held[B.RB] - p.held[B.LB]; w.fast = Math.max(w.fast, (far - .7) / .3); }
    if (Object.values(w).some(Boolean)) this.awake(); const f = this.f, c = g.camera; f.step(dt, w);
    c.position.set(f.x, f.z, -f.y); c.rotation.set(f.tip, f.a - Math.PI / 2, 0, 'YXZ'); 
    if (Math.abs(c.fov - f.fov) > .001) { c.fov = f.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    this.scene(dt, this.dots()); const v = lens.of(f.fov); if (document.activeElement !== this.slide) this.slide.value = v; const mm = `${Math.round(lens.mm(f.fov))} mm`; if (mm !== this.mm) this.bar.querySelector('output').textContent = this.mm = mm;
    this.still += dt; g.ui.root.classList.toggle('resting', this.still > IDLE);
  }
  // nothing lives on, but everything is drawn for where the camera is now
  scene(dt, px) {
    const g = this.g, { x, y, z, a } = this.f, eye = { x, y, z, fx: Math.cos(a), fy: Math.sin(a) }, { hour, day } = g.state, when = { hour, month: dateOf(new Date().getFullYear(), day).month }, P = g.crowd?.people;
    g.around(); if ((this.wait -= dt) <= 0) { this.wait = .25; g.city.update(x, y, 0, 0, Math.max(0, z - 60)); g.lamps.update(px); }
    if (g.drive.t) g.drive.draw(eye, g.drive.high); g.gulls.update(0, g.rider, eye, when); g.sealife?.update(0, g.rider, eye, when);
    if (P) g.crowd.update(0, g.rider, g.camera, px, { hour, day: g.state.day, month: P.month, sky: P.sky, level: g.state.people, cars: g.drive.cars, flying: !g.rider.walk && !!g.rider.spec.move, words: false }); g.glints.update(0, g.camera);
  }

  dots() { return this.g.renderer.domElement.height / (2 * Math.tan(this.f.fov * RAD / 2)); }      // dots a metre, one metre away
  say(t) { this.g.ui.hint(t, 2600); }
  name() { const g = this.g; return `${g.streets.where(this.f.x, this.f.y)[0] || g.city.man.name}, ${hm(g.state.hour)}`; }
  // the place, direction and lens of the camera as one line of text: a shot as intro/shots.js reads them, with one point
  async copy() {
    const t = framing(this.f, { name: this.name(), day: this.g.state.day, hour: this.g.state.hour, weather: this.g.state.weather, wide: this.g.camera.aspect }); this.text = t;
    try { await navigator.clipboard.writeText(t); return this.say('Framing copied'); } catch { /* not allowed here, so the old way */ }
    const e = Object.assign(document.createElement('textarea'), { value: t, readOnly: true, className: 'framing' }); this.g.ui.root.append(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* nor that */ } if (ok) { e.remove(); return this.say('Framing copied'); }
    this.left?.remove(); this.left = e; e.onblur = () => e.remove(); this.say('Copy this line'); }      // it stays on the screen, to be copied by hand
  // the picture without anything on it, with every dot that the screen has
  async save() {
    const g = this.g, R = g.renderer; R.setPixelRatio(Math.max(R.getPixelRatio(), Math.min(devicePixelRatio || 1, 3))); g.lamps.update(this.dots()); g.draw(); const made = new Promise((go) => R.domElement.toBlob(go, 'image/jpeg', .94)); g.resize(); g.draw();
    const data = await made, filename = `${this.name().replace(/[^\p{L}\d]+/gu, '-')}.jpg`; if (!data) return this.say('The picture could not be saved'); try { if (this.files) await this.files.save({ filename, data }); else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } this.say('Picture saved'); } catch { this.say('The picture was not saved'); }
  }
  end() { for (const n of ['pointermove', 'pointerdown', 'keydown']) removeEventListener(n, this.move, { capture: true }); this.bar.remove(); this.rise.remove(); this.left?.remove(); const ui = this.g.ui; ui.root.classList.remove('photo', 'resting'); ui.cut(); this.g.lamps.update(this.g.lamps.px); return null; }
}
