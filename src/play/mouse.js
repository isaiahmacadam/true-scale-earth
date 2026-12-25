// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looking around with the mouse. Holding a button and dragging always does it, as on any map, and never takes the pointer. With "Lock camera
// to mouse" in the settings the view follows every movement and no button is needed: the pointer is gone then, and both buttons have no use
// yet. Whatever needs the pointer gets it, a menu, the map, a pause or photo mode, and it is taken again when that closes. Where the head goes
// and how far is up to camera.js, by the same rules as for a finger.
const TURN = .0024,                                     // radians a point: from straight ahead to the side in a third of a laptop's screen
  JUMP = 160,                                          // some browsers report a leap of hundreds of points while they hold the pointer: never turn further at once
  ESCAPE = 400,                                        // ms: a browser that lets go of the pointer for Escape may or may not tell the page about the key
  FADE = 150,                                          // ms: after this long, about a third of a movement still counts, see Reach
  TRIES = 8;                                           // refused this often in a row, the pointer can't be had here: inside another page, for example
const most = (v) => Math.min(JUMP, Math.max(-JUMP, v || 0));

export class Mouse {
  // on: look(dx, dy) in radians; took(yes) when the pointer comes or goes; escape() when the browser let go of it for an Escape that the page never hears about
  constructor(el, on) {
    this.el = el; this.on = on; this.lock = this.caught = this.free = this.ask = this.asked = this.gave = this.fresh = false; this.held = null; this.no = 0; this.left = -1e9;
    const d = globalThis.document, hear = (n, f) => d?.addEventListener?.(n, f, { capture: true, passive: n !== 'contextmenu' }); hear('pointerlockchange', () => this.changed(d.pointerLockElement === el)); hear('pointerlockerror', () => this.refused());
    // until the pointer is taken, and where it can't be, the view follows it all the same as long as it is over the city
    hear('mousemove', (e) => { if (!this.lock || !this.caught && !(this.free && e.target === el)) return; if (this.fresh) { this.fresh = false; return; } const x = most(e.movementX), y = most(e.movementY); if (x || y) this.on.look?.(x * TURN, y * TURN); });
    // browsers give the pointer away only after a click or a key, so each one asks again
    hear('pointerdown', (e) => { if (e.pointerType === 'mouse') this.ask = true; }); hear('keydown', (e) => { if (e.code !== 'Escape') this.ask = true; }); hear('contextmenu', (e) => { if (this.lock && e.target === el) e.preventDefault(); });
  }
  // the switch in the settings
  allow(on) { this.lock = this.ask = on; this.held = null; this.no = 0; if (!on) this.give(); }

  // in a pause and in photo mode dragging works as ever
  down(f) { if (f.button || this.lock && this.free) return; this.id = f.id; this.held = { x: f.clientX, y: f.clientY }; }
  move(f) {
    const h = this.held; if (!h) return; if (f.buttons === 0) { this.held = null; return; }       // let go where the page could not see it, over a menu of the browser
    const x = f.clientX - h.x, y = f.clientY - h.y; h.x = f.clientX; h.y = f.clientY; if (x || y) this.on.look?.(x * TURN, y * TURN);
  }
  up() { this.held = null; }

  take() { this.ask = false; if (!this.el.requestPointerLock) return void (this.no = TRIES); this.asked = true; try { this.el.requestPointerLock()?.catch?.(() => this.refused()); } catch { this.refused(); } }
  refused() { if (this.asked) this.no++; this.asked = false; }
  give() { if (this.caught && !this.gave) { this.gave = true; document.exitPointerLock(); } }
  changed(is) {
    this.asked = false; if (is === this.caught) return; const own = this.gave; this.caught = this.fresh = is; this.gave = false; if (is) this.no = 0; this.on.took?.(is);
    if (!is && !own && document.hasFocus?.() !== false) { this.on.escape?.(); this.left = performance.now(); }      // not when another window came in front
  }
  // once a picture, also while something is open. free: nothing needs the pointer
  keep(free) { if (free && !this.free) this.ask = true; this.free = free; if (!free) this.give(); else if (this.lock && this.ask && !this.asked && !this.caught && this.no < TRIES) this.take(); }
  // the Escape key, if the page hears it: the pointer comes back, and the key does what it always does. True if that has been done already, see changed()
  escape() { const done = performance.now() - this.left < ESCAPE; this.left = -1e9; if (!done) this.give(); return done; }
}

// Does a hand reach for the mouse, or does it only rest on it? How far the pointer got lately, in points: older movements fade, trembling cancels out.
// While you ride, a hand that lies on the mouse or the trackpad always moves it a little, and that is no wish to see the pointer.
export class Reach {
  constructor() { this.x = this.y = null; this.dx = this.dy = 0; this.t = 0; }
  move(x, y, t) { const k = Math.exp(-Math.max(0, t - this.t) / FADE); if (this.x !== null) { this.dx = this.dx * k + x - this.x; this.dy = this.dy * k + y - this.y; } this.x = x; this.y = y; this.t = t; return Math.hypot(this.dx, this.dy); }
  still() { this.dx = this.dy = 0; }
}
export const MEANT = { riding: 24, standing: 6 };       // points: from here on somebody reaches for the mouse

// What looks around, in words: the mouse always does, the arrow keys if they are switched on
export const eyes = ({ lock, arrows }, verb) => { const m = lock ? 'the mouse' : 'dragging with the mouse'; return arrows ? `Arrow keys or ${m} ${verb}` : `${m[0].toUpperCase()}${m.slice(1)} ${verb}s`; };
