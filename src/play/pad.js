// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A game controller, laid out as browsers call "standard": an Xbox controller, and most others. What a key does, a button does too.
// Left stick: moves, and how far it is pushed sets the speed. Right stick: looks around. Triggers: faster and slower.
// Browsers show a controller only after a button was pressed on it, and a page inside another page may be refused altogether.
import { FOOT } from '../settings.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const DEAD = .15, FULL = .95;                   // a worn stick rests a little off the middle, and may never quite reach the edge
export const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
// what the buttons do while you ride, as the key that does the same
export const DOES = { [B.A]: 'Pad', [B.B]: 'KeyB', [B.X]: 'KeyR', [B.Y]: 'KeyV', [B.VIEW]: 'KeyM', [B.RS]: 'KeyC', [B.UP]: 'KeyL', [B.DOWN]: 'KeyT', [B.LEFT]: 'KeyF', [B.RIGHT]: 'KeyN' };
export const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'left stick', 'right stick', 'up', 'down', 'left', 'right', 'Xbox'];

// a stick as direction and distance, still in the middle whichever way it rests: [x, y, how far]
export function stick(x = 0, y = 0) { const m = Math.hypot(x, y); if (m < DEAD) return [0, 0, 0]; const far = Math.min(1, (m - DEAD) / (FULL - DEAD)); return [x / m * far, y / m * far, far]; }
export const trigger = (v = 0) => clamp((v - .06) / .9, 0, 1);
const soft = (v) => v * (.3 + .7 * v * v);             // gentle near the middle, everything at the edge
// on foot: half the way walks, the rest runs
export const strut = (far) => far <= .5 ? FOOT.walk.go * Math.min(1, far / .42) : FOOT.walk.go + (FOOT.run.go - FOOT.walk.go) * clamp((far - .5) / .45, 0, 1);

export class Pad {
  // on: key(code), look(dx, dy), used() and gone(), awake() at any input, start() for the Menu button, and menu.read(pad, dt) while busy
  constructor(on) { this.on = on; this.g = null; this.was = []; this.hit = []; this.held = []; this.using = false; this.refused = false; this.calm = false; }
  // the controllers that the browser shows; the one in use, or the first with a layout we know
  find() {
    let all = []; try { all = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected && p.axes.length >= 2); this.refused = false; } catch { this.refused = true; }      // refused by the page that this one is shown in
    return all.find((p) => p.index === this.g?.index) || all.find((p) => p.mapping === 'standard') || all[0] || null;
  }
  // something else took over the controls: a button that is down does nothing more until it is let go. A stick that is still pushed steers on
  drop() { this.stale ||= this.held.some(Boolean); }
  // Once a picture, also while a menu, the map or a pause is on. busy: something on the screen takes the controller
  frame(dt, busy) {
    const had = !!this.g, g = this.g = this.find(); if (!g) { this.stale = false; if (had) { this.was = []; this.held = []; this.using = false; this.on.gone?.(); } this.hit = []; return; }
    this.held = g.buttons.map((b, i) => b.pressed || (i === B.LT || i === B.RT) && b.value > .5); this.hit = this.held.map((h, i) => h && !this.was[i]); this.was = this.held;
    this.left = stick(g.axes[0], g.axes[1]); this.right = stick(g.axes[2], g.axes[3]); this.down = [trigger(g.buttons[B.LT]?.value), trigger(g.buttons[B.RT]?.value)];
    if (this.hit.some(Boolean) || this.left[2] > .3 || this.right[2] > .3) { if (!this.using) { this.using = true; this.on.used?.(); } this.on.awake?.(); }
    // a stick or a button that is still down when a menu closes does nothing until it is let go
    if (busy) { this.stale = true; this.on.menu.read(this, dt); return; } if (this.stale) { if (this.held.some(Boolean)) { this.hit = []; return; } this.stale = false; }
    if (this.hit[B.MENU]) return this.on.start(); for (const i in DOES) if (this.hit[i]) this.on.key(DOES[i]);
    const [x, y] = this.right; if (x || y) this.on.look(soft(x) * 2.6 * dt, soft(y) * 1.7 * dt);
  }
  // what the sticks and triggers add to the wishes of the player, see input.js
  steer(i, walk, plane) {
    if (!this.g || this.stale || !this.left) return; const [x, y, far] = this.left, [slow, fast] = this.down; let go = fast - slow;
    // in an aircraft the throttle stays where the triggers leave it, and how far they are pressed says how fast it moves there
    if (plane) { const slide = plane.heli && this.held[B.LB]; i.turn += plane.up && !slide ? soft(x) : x; i.pitch -= soft(y); if (x) i.rim = true; if (go) i.lever = null; if (slide) { i.side = x; i.hard = Math.abs(x) > .92; } }
    else if (walk) { if (far) { i.go -= y / far; i.turn += x / far; i.pace = strut(far); } else if (go > .05) i.pace = strut(go); }
    else {
      i.turn += x * (.6 + .4 * x * x); const up = far ? -y / far : 0;
      if (fast && !slow) { i.want = Math.min(1, fast * 1.04); go = 1; }       // the trigger is a pedal: how far it is pressed is the speed, as with the stick
      else if (!fast && !slow && up > .3) { i.want = Math.min(1, far * 1.04) * clamp((up - .3) / .3, 0, 1); if (i.want) go = 1; } else if (!fast && up < -.6) go = -far;       // pushed up, the distance is the speed; pushed sideways it only steers
    }
    i.go += go; if (this.held[B.RB] || this.held[B.LS]) { i.fast = true; if (!plane && !walk && !slow) { i.go = 1; i.want = null; } } if (this.held[B.LB]) i.sharp = 1; if (this.held[B.A]) i.hop = true;
  }
  // Only where the browser offers it (not on an iPhone or iPad), softly, and never with a steady camera
  rumble(k) { if (!this.using || this.calm) return; try { this.g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 110, strongMagnitude: Math.min(.45, k * .5), weakMagnitude: Math.min(.3, k * .3) })?.catch?.(() => {}); } catch { /* this one cannot */ } }
  // for the settings: what is going on, in one line, to find out why a controller does nothing
  state() {
    if (this.refused) return 'The app or page around the game keeps controllers away from it. Open the game in Safari or Chrome instead.'; if (!navigator.getGamepads) return 'This browser does not support controllers.';
    if (!this.g) return 'None seen yet. Tap the game once, then press A on the controller.'; if (this.g.mapping !== 'standard') return 'Connected, but this browser does not know its buttons. Try Safari or Chrome.';
    const d = this.held.flatMap((h, i) => h ? [NAMES[i] || `button ${i}`] : []); return `Connected. ${d.length ? `Pressed: ${d.join(', ')}` : this.left?.[2] ? 'Left stick' : this.right?.[2] ? 'Right stick' : 'Press a button to see its name here.'}`;
  }
}
