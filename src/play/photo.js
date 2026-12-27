// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Photo mode, from the settings: everything stands still until somebody lets it play, and the camera floats off to find a picture, with Shift
// over the whole map. It is no way to get around: it goes through no wall, floor or roof, and closing it carries on from where the player
// stands. The player is never touched. The light can be that of any other hour, only for the picture. Loaded when somebody opens it.
import { Float, lens, framing } from './float.js';
import { PAST } from './input.js';
import { B } from './pad.js'; import { eyes } from './mouse.js';
import { Still } from './still.js';
import { seasonsOf } from './seasons.js';
import { clock, daylight, stillLight } from '../life/calendar.js'; import { CEILING } from './height.js'; import { FULL } from '../world/blocks.js';
import './photo.css';

const IDLE = 6, PER = 3,             // seconds until the buttons fade, and hours of the day that pass in a second of holding a key
  MOST = 9.5e6,                                          // dots of a saved picture: more would not fit into the memory of many a graphics card
  LEASH = 40, HOME = 250, PATIENCE = 6, DIM = .3,        // m: this far from the player the cars and people around the player stay as they are, beyond it they are those around the camera; how much of the city is there again before the player goes on; and s: how long that may take, and until the picture is dark
  STILL = .4, AT_REST = { go: 0, turn: 0, pitch: 0, sharp: 0, fast: false, hop: false, lever: null, glance: [0, 0] },      // m/s: slower than this is standing still; and hands off for a boat that only rides the waves
  cap = (key, button) => `<kbd class="kb">${key}</kbd><kbd class="pb">${button}</kbd>`, el = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };

export { cap, el };
export class Photo {
  constructor(g) {
    this.g = g; const c = g.camera, r = g.rider, d = c.getWorldDirection(new g.THREE.Vector3()), ui = g.ui;
    this.f = this.camera({ x: c.position.x, y: -c.position.z, z: c.position.y, a: Math.atan2(-d.z, d.x), tip: Math.asin(d.y), fov: c.fov }, [r.x, r.y, r.z + 1.6], this.space(), g.state.motion === 'off'); this.inn = !!(g.rooms?.inside || g.rooms?.whole?.here); this.lift = 0; this.still = 0; this.hour = g.state.hour; this.date = g.state.day; this.pass = 0; this.frozen = new Still(g);
    g.swim?.hide(); ui.panel(null); ui.pause(false); ui.shutAll(); ui.card(null); ui.note(); ui.root.classList.add('photo'); this.swift = false; this.build(ui);
    this.move = () => this.awake(); for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, this.move, { capture: true, passive: true });
    ui.hint(this.hello(g.input.touch, g.input.pad.using), 9000);
  }
  camera(...from) { return new Float(...from); }
  // up, down and fast, in sight on every device
  riser(also = ['', '']) {      // also: a second key for up and for down
    const [up, down] = also.map((k) => k && `<kbd class="kb">${k}</kbd>`), rise = this.rise = el(`<div class="rise"><button aria-label="Up"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>${cap('E', 'RT')}${up}</button><button aria-label="Down">${cap('Q', 'LT')}${down}<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg></button><button data-f="swift" aria-pressed="false" aria-label="Fly fast"><svg viewBox="0 0 24 24"><path d="M5 6l6 6-6 6M13 6l6 6-6 6"/></svg>${cap('Shift', 'LS')}</button></div>`);
    this.dash = rise.lastChild; this.dash.hidden = !!this.f.space.indoors; this.dash.onclick = () => this.hurry(!this.swift); [...rise.children].slice(0, 2).forEach((b, k) => { const set = (v) => { this.lift = v; b.classList.toggle('held', !!v); this.awake(); }; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); set(k ? -1 : 1); }; b.onlostpointercapture = b.onpointercancel = () => set(0); });
    return rise;
  }
  // a button that was clicked must not take the keys
  show(...parts) { for (const e of parts) e.addEventListener('click', (c) => { if (c.detail) document.activeElement?.blur(); }); this.g.ui.root.append(...parts); }
  build(ui) {
    const { g } = this, bar = this.bar = el(`<div class="photobar"><label class="lens">Lens ${cap('Z', 'LB')}<input type="range" min="0" max="1" step=".005" aria-label="Lens">${cap('X', 'RB')}<output></output></label><button data-f="best" hidden aria-pressed="false">Best quality${cap('G', '▼')}</button><button data-f="copy">Copy framing</button><button data-f="save" hidden>Save picture</button><button data-f="done">Done</button></div>`), rise = this.riser(), day = this.day = el(`<div class="photobar day"><button data-f="play"><svg viewBox="0 0 24 24"><path/></svg><span></span>${cap('Space', 'Y')}</button><button data-f="season"><span></span>${cap('N', '▲')}</button><label><i>Time</i> ${cap('C', '◀')}<input type="range" min="0" max="23.98" step=".02" aria-label="Time of day">${cap('V', '▶')}<output></output></label></div>`), q = (k) => bar.querySelector(`[data-f=${k}]`);
    const bars = this.bars = el('<div class="photobars"></div>'); bars.append(day, bar); this.show(bars, rise);
    const i = this.slide = bar.querySelector('input'); i.oninput = () => { this.f.zoomTo(lens.at(+i.value)); this.awake(); }; i.onpointerup = () => i.blur();      // so that the keys fly again
    const t = this.dial = day.querySelector('input'); t.oninput = () => { this.hour = +t.value; this.awake(); }; t.onpointerup = () => t.blur();
    this.live = false; this.knob = day.querySelector('button'); this.knob.onclick = () => this.play(!this.live); this.play(false);
    const S = this.seasons = seasonsOf(g.city.man.seasons, this.date); this.part = S.now; this.leaf = day.querySelector('[data-f=season]'); this.leaf.hidden = S.all.length < 2; this.leaf.onclick = () => this.turn(1); this.turn(0); this.since = [this.hour, this.date];
    // on a phone or a tablet the finest level could take more memory than the browser gives a page
    this.fine = q('best'); this.fine.hidden = !!g.spare || matchMedia('(pointer: coarse)').matches; this.fine.onclick = () => this.finest(!this.best); this.best = false; this.rest = this.slow = 0;
    q('copy').onclick = () => this.copy(); q('save').onclick = () => this.save(); q('done').onclick = () => g.pause(false);
    // a page inside another page may have to ask that one to save a file, and is not always allowed to
    if (self === top) q('save').hidden = false; else globalThis.claude?.use?.('downloads').then((d) => { this.files = d; q('save').hidden = !d; }).catch(() => {});
  }
  hello(touch, pad) {
    return pad ? 'Left stick moves, right stick looks. Press the left stick to fly fast, B closes.' : touch ? 'Left thumb moves, right looks. The double arrow is faster.' : `W A S D moves, ${eyes({ arrows: true }, 'look').replace('A', 'a')}. Hold Shift to fly fast.`;
  }
  // what the camera meets on its way
  space() {
    const { city, terrain: t, skyline: s, rooms } = this.g, r = rooms?.inside?.room, low = r ? this.g.camera.position.y + .9 : 1e9;
    // in a room only its four walls count: the furniture is there for feet, and as high as a person
    const own = r && [[0, 0], [r.W, 0], [r.W, r.D], [0, r.D]].map((c) => r.map(...c)), shell = own?.map(([ax, ay], i) => { const [bx, by] = own[(i + 1) % 4]; return { ax, ay, bx, by, bot: -1e9, top: 1e9, kind: 0 }; });
    return { walls: (x, y) => shell || city.wallsNear(x, y, true), roof: (x, y, z) => city.roof(x, y, z), surface: (x, y, z) => t.surface(x, y, z), deck: (x, y) => s.deck(x, y)?.[0] ?? null, water: (x, y) => { const w = s.water(x, y); return w === null ? null : w + Math.max(0, s.wave(x, y)); }, ceiling: low, indoors: !!r, extent: city.man.extent, top: city.man.ceiling || CEILING, there: (x, y) => city.there(x, y) };
  }
  awake() { this.still = 0; }
  // something else took over the controls: a button that is still held does nothing more
  drop() { this.lift = 0; for (const b of [...this.rise.children].slice(0, 2)) b.classList.remove('held'); }
  // fast until it is pressed again, for thumbs and controllers; with the keyboard Shift is held
  hurry(on) { this.swift = on; this.dash.setAttribute('aria-pressed', on); this.awake(); }
  // Whom the city lives around: the player, and further away the camera. There it is nobody: no car brakes for a camera and no gull flies up.
  get me() {
    const { f } = this, r = this.g.rider, d = Math.hypot(f.x - r.x, f.y - r.y), k = 1 - LEASH / d; if (!(k > 0)) return r; const m = this.soul ||= Object.assign(Object.create(r), { nobody: true, kin: true, walk: false, air: false, v: 0, spec: { wide: 0 }, fl: null });
    m.x = r.x + (f.x - r.x) * k; m.y = r.y + (f.y - r.y) * k; m.z = r.z + (f.z - r.z) * k; m.a = f.a; return m;
  }
  // The same for rooms, doors and lobbies, which are built when somebody comes near. A building in which the player stands stays, or there would be no floor to come back to
  get at() { return this.inn ? this.g.rider : this.me; }
  look(dx, dy) { this.f.look(dx, dy); this.awake(); }
  key(c) { const pad = this.g.input.pad.using; if (this.back) return; if (['Enter', 'Space'].includes(c) && this.bars.contains(document.activeElement)) return; if (c === 'Space' || c === 'KeyP' || pad && c === 'KeyV') this.play(!this.live); else if (c === 'KeyN' && !pad || pad && c === 'KeyL') this.turn(1); else if ((c === 'KeyG' || pad && c === 'KeyT') && !this.fine.hidden) this.finest(!this.best); else if (['Escape', 'Enter'].includes(c) || pad && c === 'KeyB') this.g.pause(false); else if (pad && c === 'Pad' && !this.bar.querySelector('[data-f=save]').hidden) this.save(); else if (pad && c === 'KeyR') this.copy(); }

  // is one of these keys down
  held = (...c) => +c.some((x) => this.g.input.keys.has(x));
  get pads() { const p = this.g.input.pad; return p.using && p.g && p.left && !p.stale; }
  // where keys, thumbs or sticks want the camera to go, as float.js reads it
  wish() {
    const { stick: s, pad: p } = this.g.input, k = this.held, w = { ahead: k('KeyW') - k('KeyS'), side: k('KeyD') - k('KeyA'), up: k('KeyE') - k('KeyQ') + this.lift, turn: k('ArrowRight') - k('ArrowLeft'), tip: k('ArrowUp') - k('ArrowDown'), zoom: 0, fast: 0, swift: +this.swift || k('ShiftLeft', 'ShiftRight') };
    if (s) { w.ahead -= s.dy; w.side += s.dx; if (s.far > PAST) w.fast = 1; }
    if (this.pads) { const [x, y, far] = p.left; w.side += x * far; w.ahead -= y * far; w.up += p.down[1] - p.down[0]; w.fast = Math.max(w.fast, (far - .7) / .3); if (p.hit[B.LS]) this.hurry(!this.swift); }
    this.dash.classList.toggle('held', !!w.swift); return w;
  }
  // the camera of the game goes where this one is
  place() { const { f } = this, c = this.g.camera; c.position.set(f.x, f.z, -f.y); c.rotation.set(f.tip + f.lean, f.a - Math.PI / 2, -f.bank, 'YXZ'); if (Math.abs(c.fov - f.fov) > .001) { c.fov = f.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }

  // once a picture, instead of the player's head
  step(dt) {
    if (this.back) return this.wait(dt); const g = this.g, w = this.wish(), k = this.held, p = g.input.pad; let later = k('KeyV') - k('KeyC'); w.zoom = k('KeyX') - k('KeyZ');
    if (this.pads) { w.zoom += p.held[B.RB] - p.held[B.LB]; later += p.held[B.RIGHT] - p.held[B.LEFT]; }
    if (later || Object.entries(w).some(([n, v]) => v && n !== 'swift')) this.awake(); this.pass += (later * PER - this.pass) * (1 - Math.exp(-dt / .4)); if (later || Math.abs(this.pass) > .05) this.hour = (this.hour + this.pass * dt + 24) % 24; const f = this.f; f.step(dt, w); this.sharpen(dt); this.place();
    if (this.live) this.run(dt); else this.as(() => { const { me, at } = this; this.frozen.light(dt, false, false, at); this.frozen.scene(dt, me, f.v, at); }); const v = lens.of(f.fov); if (document.activeElement !== this.dial) this.dial.value = this.hour; const now = clock(this.hour); if (now !== this.now) this.day.querySelector('output').textContent = this.now = now; if (document.activeElement !== this.slide) this.slide.value = v; const mm = `${Math.round(lens.mm(f.fov))} mm`; if (mm !== this.mm) this.bar.querySelector('output').textContent = this.mm = mm;
    this.still += dt; g.ui.root.classList.toggle('resting', this.still > IDLE);
  }
  // The Ultra level only for the photo. It takes a moment to build, so that is said first
  finest(on) {
    this.awake(); this.best = on; this.fine.setAttribute('aria-pressed', on); this.fine.classList.toggle('on', on); this.eased = false; this.rest = 0; if (!on) return this.g.finest(false); this.say('A moment, for the best picture'); setTimeout(() => { if (this.best && !this.over) this.g.finest(true); }, 120);
  }
  // As sharp as the screen can show once the camera rests, and quick while it moves. If everything plays and that is too much, the usual level comes back until the next pause
  sharpen(dt) {
    if (!this.best) return; const { f } = this, now = [f.x, f.y, f.z].map((v) => v.toFixed(2)).join() + [f.a, f.tip].map((v) => v.toFixed(3)).join() + f.fov.toFixed(1) + this.hour.toFixed(2) + this.date; this.rest = now !== this.seen || this.live || this.frozen.busy ? 0 : this.rest + dt; this.seen = now;
    if (!this.live) { this.slow = 0; if (this.eased) { this.eased = false; this.g.finest(true); } } else if (!this.eased && (this.slow = Math.max(0, this.slow + (dt > .045 ? dt : -dt))) > 2.5) { this.eased = true; this.g.finest(false); return this.say('Usual quality while everything moves'); }
    if (this.g.pace.name === 'ultra' && !this.eased) this.g.finest(true, this.rest > .4);
  }
  // The next season, or the one before. A picture by day stays one by day, though the sun sets early in winter; the first season comes back with its own date.
  turn(by) {
    const { all } = this.seasons, n = all.length; if (!n) return; this.awake(); if (by) {
      if (this.hour !== this.set) this.since = [this.hour, this.date];      // the hour that somebody chose, and on which day
      this.part = (this.part + by + n) % n; const [hour, day] = this.since, { sky } = this.g, light = (d) => daylight(sky.year, d, sky.on); this.date = all[this.part][1]; this.hour = this.set = this.date === day ? hour : stillLight(hour, light(day), light(this.date)); this.pass = 0; }
    this.leaf.querySelector('span').textContent = all[this.part][0]; this.leaf.setAttribute('aria-label', `Season: ${all[this.part][0]}`);
  }
  // Why nothing can move just now, in a few words, or nothing: whoever rides or flies would have to go on too
  why() { const r = this.g.rider; return r.fl?.up ? 'Land first, then the city can move' : r.air || Math.abs(r.v) > STILL ? 'Stand still first, then the city can move' : ''; }
  play(on) {
    const no = on && this.why(), g = this.g, r = g.rider; this.awake(); if (no) return this.say(no); const was = this.live; this.live = on; if (on) { const b = r.lift?.b; this.boat = b && { b, x: b.x, y: b.y }; r.v = r.wx = r.wy = 0; if (g.state.sound) g.sound.c?.resume(); } else if (was) g.sound.c?.suspend();
    const b = this.knob; b.querySelector('path').setAttribute('d', on ? 'M8.5 5v14M15.5 5v14' : 'M8 5l11 7-11 7z'); b.querySelector('span').textContent = on ? 'Pause' : 'Play'; b.setAttribute('aria-label', on ? 'Pause' : 'Play'); b.classList.toggle('shut', !on && !!this.why()); b.classList.toggle('on', on);
  }
  // One moment in which everything lives on but the player, who stays on the spot. The hour is that of the photo, and the game gets its own back.
  run(dt) {
    const g = this.g, r = g.rider, { x, y, a, good } = r, ship = this.boat; g.ui.hush = true;
    try { this.as(() => { if (!r.walk && r.fl?.wet != null && !r.spec.bird) { r.update(dt, AT_REST); if (r.fl.sprays) r.fl.sprays.length = 0; } g.live(dt); this.frozen.light(dt, true); }); } finally { g.ui.hush = false; r.x = x; r.y = y; r.a = a; r.v = 0; r.good = good; r.lost = null; }
    if ((this.frozen.wait -= dt) <= 0) { this.frozen.wait = .25; g.city.update(this.f.x, this.f.y, ...this.lead(), Math.max(0, this.f.z - 60)); g.lamps.update(this.frozen.dots()); }
    if (ship && Math.hypot(ship.b.x - ship.x, ship.b.y - ship.y) > .3) { this.play(false); this.say('This boat moves on, so everything stands still'); }
  }
  lead() { return this.frozen.lead(this.f.v); }
  // the hour and the date of the photo, only as long as f runs: the game keeps its own
  as(f) { const s = this.g.state, { hour, day } = s; s.hour = this.hour; s.day = this.date; try { return f(); } finally { this.hour = s.hour; this.date = s.day; s.hour = hour; s.day = day; } }

  say(t) { this.g.ui.hint(t, 2600); }
  name() { const g = this.g; return `${g.streets.where(this.f.x, this.f.y)[0] || g.city.man.name}, ${clock(this.hour)}`; }
  // the place, direction and lens of the camera as one line of text: a shot as intro/shots.js reads them, with one point
  async copy() {
    const t = framing(this.f, { name: this.name(), day: this.date, hour: this.hour, weather: this.g.state.weather, wide: this.g.camera.aspect }); this.text = t;
    try { await navigator.clipboard.writeText(t); return this.say('Framing copied'); } catch { /* not allowed here, so the old way */ }
    const e = Object.assign(document.createElement('textarea'), { value: t, readOnly: true, className: 'framing' }); this.g.ui.root.append(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* nor that */ } if (ok) { e.remove(); return this.say('Framing copied'); }
    this.left?.remove(); this.left = e; e.onblur = () => e.remove(); this.say('Copy this line'); }      // it stays on the screen, to be copied by hand
  // The picture without anything on it, with every dot that the screen has. In the best quality it is at least as wide as a 4K screen, whatever the window
  async save() {
    const g = this.g, R = g.renderer; const [w, h] = R.domElement.shape.split(',').slice(1), k = Math.min(devicePixelRatio || 1, 3), wide = this.best && !this.eased ? Math.min(Math.max(k, 3840 / w), Math.sqrt(MOST / (w * h))) : k; R.setPixelRatio(Math.max(R.getPixelRatio(), wide)); if (g.finish) g.finish.share = 1; g.lamps.update(this.frozen.dots()); g.draw(); const made = new Promise((go) => R.domElement.toBlob(go, 'image/jpeg', .94)); R.domElement.shape = ''; g.resize(); g.camera.fov = this.f.fov; g.camera.updateProjectionMatrix(); g.draw();
    const data = await made, filename = `${this.name().replace(/[^\p{L}\d]+/gu, '-')}.jpg`; if (!data) return this.say('The picture could not be saved'); try { if (this.files) await this.files.save({ filename, data }); else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } this.say('Picture saved'); } catch { this.say('The picture was not saved'); }
  }
  // so near the player that everything around the player is still there
  get close() { return this.me === this.g.rider; }
  // Closing far away from the player: a short dark moment first, until the streets there are back. True while that lasts
  home() {
    if (this.back) return this.back > 0; if (this.close) return false; this.play(false); this.back = PATIENCE; this.asked = DIM; this.g.ui.fade(true); this.g.crowd?.people.leave(); return true;
  }
  wait(dt) { if (this.g.telling) return; const { city, rider: r } = this.g; this.back -= dt; if ((this.asked -= dt) <= 0) { this.asked = .25; city.update(r.x, r.y, 0, 0, r.fl?.up ? r.z : 0); } if (this.back > 0 && !(this.back < PATIENCE - DIM && city.ready(r.x, r.y, HOME) === 1 && city.near(r.x, r.y, HOME).every((t) => t.ref.full || !city.close(t.ref, FULL)))) return; this.back = -1; this.g.pause(false); }
  end() { this.live = false; this.over = true; if (this.best) this.g.finest(false); for (const n of ['pointermove', 'pointerdown', 'keydown']) removeEventListener(n, this.move, { capture: true }); this.bars.remove(); this.rise.remove(); this.frozen.light(0, false, true); this.left?.remove(); const ui = this.g.ui; ui.root.classList.remove('photo', 'resting'); ui.q('.hint').classList.add('off'); ui.cut(); this.g.lamps.update(this.g.lamps.px); return null; }
}
