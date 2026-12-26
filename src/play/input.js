// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keyboard, touch and controller (pad.js), reduced to: go (-1..1), turn (-1..1), pitch (-1..1, in an aircraft), look, and a few actions.
// W A S D ride, Q and E turn sharply, the arrow keys only turn the head, Space jumps.
// In an aircraft the up and down arrows move the nose, and the thumb stick does too.
// The mouse looks around as well: mouse.js.
import { area, at } from '../ui/screen.js'; import { fingers } from '../ui/fingers.js'; import { FOOT } from '../settings.js'; import { Mouse } from './mouse.js';
const TRAVEL = 56;                                     // points from the middle of the thumb stick to full
export const PAST = 1.28;                               // and how far past that a sharp turn begins
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rest = (v) => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86;
// Rolling an aircraft with a thumb: small moves make small banks, the steepest bank takes the full way
export const lean = (x) => x * (.3 + .7 * x * x);
// How far the thumb is from where it landed sets the speed: 0 to 1 is up to the ring. On foot the first part walks, the rest runs,
// and past the ring is a sprint. On wheels the ring is the speed of the mode.
export const RUN = .55;
const mix = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
export const stride = (far) => { const f = rest(far); return f <= RUN ? FOOT.walk.go * f / RUN : far <= PAST ? mix(FOOT.walk.go, FOOT.run.go, (f - RUN) / (1 - RUN)) : mix(FOOT.run.go, FOOT.run.boost, (far - PAST) / .35); };
export const gait = (far) => far > PAST ? FOOT.run.fast : rest(far) > RUN ? FOOT.run.label : FOOT.walk.label;
// near an edge of the screen the stick needs less travel, so that a thumb which lands low can still brake
const reach = (x, y) => { const fit = (room, k) => clamp((room - 4) / k, 24, TRAVEL); return { l: fit(x, 1.4), r: TRAVEL, u: fit(y, 1.05), d: fit(area.h - y, 1.05) }; };

export class Input {
  constructor(el, on) {
    this.el = el; this.on = on; this.keys = new Set(); this.spent = new Set(); this.go = 0; this.turn = 0; this.pitch = 0; this.flip = false; this.fast = false; this.stick = null; this.drag = null; this.thumb = true; this.rim = false; this.touch = matchMedia('(pointer: coarse)').matches; this.tilt = null; this.glance = [0, 0]; this.walk = false; this.side = 0; this.side = 0;
    this.lever = null;                                  // the throttle under the thumb, 0 to 1, also after letting go; null while a keyboard or a controller flies
    this.pace = null;                                   // on foot, km/h asked for by the thumb; on wheels `want`, the share of the top speed; null without a thumb
    this.want = null;
    this.mouse = new Mouse(el, { look: (dx, dy) => this.on.look?.(dx, dy, true), took: (is) => this.on.took?.(is), escape: () => this.on.key?.('Escape') });
    const block = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
    addEventListener('keydown', (e) => { if (e.code !== 'Escape' && e.target.matches?.('input,select,textarea') || e.metaKey || e.ctrlKey || e.altKey) return; const own = !!e.target.closest?.('button'), { code } = e; if (!e.repeat) this.spent.delete(code);
      // Space and Enter belong to the button that has the focus, until they are let go: also when it is gone by then. Held, they press it once
      if (!e.repeat && own && ['Space', 'Enter'].includes(code)) return void this.spent.add(code); if (this.spent.has(code)) { if (!(own && code === 'Space')) e.preventDefault(); return; }
      if (block.has(code) && !own) e.preventDefault(); this.keys.add(code); if (!e.repeat) this.on.key?.(code); });
    // a key that is down when something else takes over the controls does nothing more until it is pressed again, however often it repeats
    const drop = () => { for (const c of this.keys) this.spent.add(c); this.keys.clear(); }, clear = () => { this.keys.clear(); this.spent.clear(); }; addEventListener('keyup', (e) => { if (/^Meta/.test(e.code)) return clear(); this.keys.delete(e.code); this.spent.delete(e.code); }); for (const n of ['letgo', 'blur', 'pagehide']) addEventListener(n, drop);       // a Mac never tells that a key was let go while Command is down
    // the left thumb gets the stick, wherever it lands on the left; every other finger looks around, and the mouse does it in its own way
    fingers(el, {
      down: (f) => {
        if (f.type === 'mouse') return this.mouse.down(f); const [x, y] = at(f); if (f.type === 'touch') { this.touch = true; this.on.touch?.(); if (!this.stick && x < area.w * .45) { this.stick = { id: f.id, x, y, dx: 0, dy: 0, far: 0, side: 0, way: [0, 0], ...reach(x, y) }; this.on.stick?.(this.stick); return; } }
        if (this.thumb || this.walk) this.drag = { id: f.id, x, y };
      },
      move: (f) => {
        if (f.type === 'mouse') return this.mouse.move(f); const s = this.stick, d = this.drag, [X, Y] = at(f); if (s?.id === f.id) {
          const most = TRAVEL * 1.7; s.x = clamp(s.x, X - most, X + most); s.y = clamp(s.y, Y - most, Y + most);       // the stick comes along with a thumb that wanders off
          const x = (X - s.x) / (X < s.x ? s.l : s.r), y = (Y - s.y) / (Y < s.y ? s.u : s.d), l = Math.hypot(x, y); s.far = l; s.side = x; s.way = l ? [x / l, y / l] : [0, 0]; s.dx = clamp(x, -1, 1); s.dy = clamp(y, -1, 1); s.gait = this.walk ? gait(l) : ''; this.on.stick?.(s);
        } else if (d?.id === f.id) { const mx = X - d.x, my = Y - d.y; d.x = X; d.y = Y; this.on.look?.(mx * .0054, my * .0054); }
      },
      up: (f) => { if (this.stick?.id === f.id) { this.stick = null; this.on.stick?.(null); } if (this.drag?.id === f.id) this.drag = null; if (this.mouse.held && f.id === this.mouse.id) this.mouse.up(); },
    });
  }
  // a finger or the mouse holds the view right now
  get holds() { return !!(this.drag || this.mouse.held); }
  rumble(k) { this.pad?.rumble(k); }

  // optional tilt steering; iOS asks for permission, which must follow a tap
  async enableTilt(on) {
    if (this.tiltFn) { removeEventListener('deviceorientation', this.tiltFn); this.tiltFn = null; this.tilt = null; } if (!on) return true; const D = globalThis.DeviceOrientationEvent; if (!D) return false;
    if (D.requestPermission) { try { if (await D.requestPermission() !== 'granted') return false; } catch { return false; } }
    this.tiltFn = (e) => { const v = [e.gamma, e.beta, -e.gamma, -e.beta][area.lies / 90] ?? null; if (v !== null) this.tilt = Math.max(-1, Math.min(1, (Math.abs(v) < 2.5 ? 0 : v - Math.sign(v) * 2.5) / 24)); }; addEventListener('deviceorientation', this.tiltFn); return true;
  }
  // plane: the state of the flight, or false on the ground
  read(dt = .016, walk = false, plane = false) {
    this.walk = walk; this.pace = this.want = null; if (this.keys.has('KeyW') || this.keys.has('KeyS')) this.lever = null;
    const k = (...c) => c.some((x) => this.keys.has(x)) ? 1 : 0; let go = k('KeyW') - k('KeyS'), turn = k('KeyD', 'KeyE') - k('KeyA', 'KeyQ'); this.sharp = k('KeyQ', 'KeyE'); this.hard = plane && ((k('KeyQ') && k('KeyA')) || (k('KeyE') && k('KeyD'))); this.rim = false; this.glance[0] = k('ArrowRight') - k('ArrowLeft'); this.glance[1] = k('ArrowUp') - k('ArrowDown'); this.side = k('KeyE') - k('KeyQ'); this.hop = !!k('Space') || !!this.hopping; this.fast = !!k('ShiftLeft', 'ShiftRight') || !!this.boost; let pitch = 0; if (plane) { pitch = this.glance[1]; this.glance[1] = 0; }
    if (this.stick) { const s = this.stick, x = rest(s.dx); if (plane) { pitch -= rest(s.dy); turn += plane.up ? lean(x) : x; this.rim = true; } else if (walk) { if (rest(s.far)) { go -= s.way[1]; turn += s.way[0]; } this.pace = stride(s.far); }
      else { const up = -s.way[1]; if (up > -.3) { this.want = Math.min(1, Math.max(0, rest(s.far))) * clamp(up / .35, 0, 1); go += this.want ? 1 : 0; } else go -= rest(s.dy); turn += x * (.6 + .4 * x * x); if (Math.abs(s.side) > PAST) this.sharp = 1; } }       // steering is fine near the middle, everything at the edge
    if (this.boost && !plane && go > -.1) { go = 1; this.want = null; }       // boost alone is enough to ride
    if (plane && !plane.heli && this.lever !== null) go += push(this.lever, plane); if (this.tilt !== null) turn += this.tilt;
    this.go = go; this.turn = turn; this.pitch = pitch; this.pad?.steer(this, walk, plane); ({ go, turn, pitch } = this);
    this.go = Math.max(-1, Math.min(1, go)); this.turn = Math.max(-1, Math.min(1, turn)); this.pitch = Math.max(-1, Math.min(1, pitch)) * (this.flip ? -1 : 1); return this;
  }
}

// What the throttle lever asks for, as the W and S keys would: on the water it pushes harder the higher it stands and brakes at
// the bottom, in the air it holds the key until the throttle has come to where the lever is.
export function push(lever, fl) { if (!fl.up) return lever < .05 ? -1 : lever < .15 ? 0 : (lever - .15) / .85; const d = lever - (fl.gas ?? .5); return Math.abs(d) < .03 ? 0 : clamp(d * 8, -1, 1); }

// Holds the speed that the thumb asks for: top in km/h is what a thumb at the ring gets. Too fast is left to roll out, with a little help.
export function hold(inp, v, top) { if (inp.want === null || inp.go < 0) return; const d = inp.want * top / 3.6 - v; inp.go = inp.want < .02 ? 0 : d > 0 ? clamp(d / .8, 0, 1) : d < -.8 ? -.12 : 0; }
