// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rider's head. The view follows the way you travel; the arrow keys, the mouse, a finger or the right stick turn the
// head on top of that. Every turn starts and stops softly, and while you ride the head eases back to straight ahead.
import { HEAD } from '../settings.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180, SIDE = HEAD.side * RAD, GLANCE = [SIDE, HEAD.up * RAD, HEAD.down * RAD];   // held arrow keys: sideways, up, down
const TURN = 3.95, BACK = 3.7;                         // how briskly the head moves: about 1.2 s to the side, a little longer back
const CALM = 2;                                        // the same for a glance that nobody asked for
const WALK_TURN = 1.9;                                 // rad/s, turning with the arrow keys on foot
// a critically damped move towards a goal: no jump at the start, no overshoot at the end
const glide = (o, k, to, w, dt) => { const v = `${k}V`, d = o[k] - to, q = (o[v] + w * d) * dt, e = Math.exp(-w * dt); o[v] = (o[v] - w * q) * e; o[k] = to + (d + q) * e; };
// on foot the eyes go where the stairs lead: this far up or down on a steep flight, hardly at all on a ramp
const STAIRS = 4.5 * RAD, STEP = .7;
const BREATH = [.02, 1.1 * RAD];                       // one deep breath while taking in the view (quiet.js): how far the eyes rise, in metres, and look up
const SOFT = 11, DIRECT = 26;                           // how closely the head follows: a finger or a stick softly, the mouse at once, because a view that lags behind the hand is what makes people queasy
const REST = 1.1, PATIENT = 3, RETURN = .55;                         // seconds before the head starts back, longer while the mouse looks around freely, and how long the turn takes

export class Head {
  constructor(camera) { this.camera = camera; this.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'gentle'; this.reset(); }
  reset(a) { this.yaw = this.pitch = 0; this.yawTo = this.pitchTo = 0; this.idle = 9; this.pull = 0; this.a = a; this.roll = this.slope = 0; this.z = null; this.fov = 0; this.t = 0; this.stride = this.steps = 0; this.side = this.sideV = this.tip = this.tipV = this.lead = this.leadV = this.yawV = this.pitchV = this.spin = this.spinV = 0; this.dip = this.dipV = this.knock = this.knockV = 0; this.top = 0; this.rise = this.riseV = this.chest = this.chestV = 0; this.follow = SOFT; }

  // turn the head by a pointer or stick movement, in radians. direct: by the mouse
  look(dx, dy, rider, direct) {
    this.follow = direct ? DIRECT : SOFT; if (rider.walk) { rider.a = wrap(rider.a - dx); this.a = rider.a; } else this.yawTo = clamp(this.yawTo - dx, -SIDE, SIDE);
    this.pitchTo = clamp(this.pitchTo - dy, -1.15, 1.2); this.idle = 0; this.pull = 0;
  }

  // the climb over the next steps of the way, as an angle for the eyes. Follows the ground from step to step, so that a kerb, a wall or an edge counts for nothing.
  stairs(rider) {
    const c = Math.cos(rider.a), s = Math.sin(rider.a); let z = rider.z; for (let i = 1; i <= 3; i++) { const n = rider.t.surface(rider.x + c * STEP * i, rider.y + s * STEP * i, z + .5); if (!(Math.abs(n - z) < STEP * .95)) return 0; z = n; }
    const climb = (z - rider.z) / (STEP * 3); return Math.sign(climb) * STAIRS * smooth(.1, .5, Math.abs(climb));
  }

  update(dt, rider, { base, dragging, patient, glance = [0, 0], alone = false, air = 0 }) {
    // alone: nobody is at the controls. Then a glance on foot turns the head as it does on wheels, and the walker goes straight on.
    const k = (s) => 1 - Math.exp(-dt / s), ride = !rider.walk, v = Math.abs(rider.v), lively = this.motion !== 'off'; this.t += dt;
    if (this.a === undefined || Math.abs(wrap(rider.a - this.a)) > 1.6) this.a = rider.a;
    // ease back once the pointer rests, on wheels and on foot, but never while standing still or holding the button
    this.idle = dragging ? 0 : this.idle + dt; if (v > (ride ? 1.4 : .3) && this.idle > (patient ? PATIENT : REST)) { this.pull = Math.min(1, this.pull + dt / .5); const q = k(RETURN) * this.pull; this.yawTo -= this.yawTo * q; this.pitchTo -= this.pitchTo * q; } else this.pull = 0;
    glide(this, 'yaw', this.yawTo, this.follow, dt); glide(this, 'pitch', this.pitchTo, this.follow, dt);
    // arrow keys turn the head while they are held; on foot, left and right turn the whole walker
    const neck = ride || alone, len = neck ? Math.max(1, Math.hypot(...glance)) : 1, across = -glance[0] / len, tilt = ride && rider.spec.view && !rider.spec.eyes && !this.still ? 0 : glance[1] / len;     // in an aircraft, up and down move its nose and never the head, unless the game is paused
    // up held at the top for a while: the head goes on a little higher, to see the top of a tower
    const raised = tilt * GLANCE[tilt > 0 ? 1 : 2]; this.top = tilt <= 0 ? 0 : this.top > 0 || this.tip > raised - 1.5 * RAD ? this.top + dt : 0;
    glide(this, 'side', neck ? across * GLANCE[0] : 0, alone ? CALM : neck && across ? TURN : BACK, dt); glide(this, 'tip', raised + (this.top > HEAD.pause ? HEAD.higher * RAD : 0), tilt ? TURN : BACK, dt);
    if (ride && rider.spec.view && this.outside) { this.a = rider.a; this.z = null; this.fov = 0; return this.outside.update(this.camera, this, rider, dt, base); }
    glide(this, 'rise', ride || !lively || tilt || rider.air || rider.swims ? 0 : v > .3 ? this.stairs(rider) : this.rise, 2.4, dt);
    glide(this, 'spin', neck ? 0 : across * WALK_TURN, 9, dt); if (!ride && this.spin) { rider.a = wrap(rider.a + this.spin * dt); this.a = rider.a; }
    // the eyes lead into a corner, more as it tightens; the neck takes the lean and the bumps out of the picture
    const to = ride && rider.v > .5 ? clamp(rider.v / rider.spec.wheelbase * Math.tan(rider.steer) * .42, -.38, .38) : 0; glide(this, 'lead', to, 4.6, dt); this.a = wrap(this.a + wrap(rider.a - this.a) * (ride ? k(.13) : 1)); this.roll += ((ride && lively ? rider.lean * .28 : 0) - this.roll) * k(.12); this.slope += ((ride ? rider.pitch : 0) - this.slope) * k(.28);
    this.z = this.z === null || rider.swims || Math.abs(rider.z - this.z) > 1.5 ? rider.z : this.z + (rider.z - this.z) * k(rider.air ? .015 : ride ? .07 : .1);
    let up = 0, side = 0, nod = 0; const fast = ride ? smooth(12.5, 20.5, v) : 0;
    // steps grow longer and the bounce lighter with speed, so a sprint stays easy on the eyes
    if (!ride && lively) { this.stride += ((v > .4 && !rider.swims ? 1 : 0) - this.stride) * k(.18); const run = smooth(2.2, 5, v) - .55 * smooth(5, 11, v), f = this.steps += v * dt * Math.PI / (.62 + .165 * v); up = rider.air ? 0 : (Math.abs(Math.sin(f)) - .64) * (.022 + .018 * run) * this.stride; side = Math.sin(f) * .010 * this.stride; }
    // a knock, and brick or stone under the wheels: the frame moves, and arms and neck pass on only a little of it. No shaking, at any speed
    glide(this, 'knock', ride && lively ? rider.bump * .03 : 0, 9, dt); up -= this.knock; if (ride && lively && rider.sway) { up += rider.sway.up * .3; nod = rider.sway.nod * .15; }
    // knees and elbows take the landing
    if (rider.landed) { this.dipV -= rider.landed * (lively ? .55 : .2); rider.landed = 0; } { const n = 4, h = dt / n; for (let i = 0; i < n; i++) { this.dipV += (-210 * this.dip - 20 * this.dipV) * h; this.dip += this.dipV * h; } } up += this.dip;
    glide(this, 'chest', lively ? air : 0, 5, dt); up += this.chest * BREATH[0];
    const c = Math.cos(rider.a), s = Math.sin(rider.a), [eye, ahead] = rider.spec.eye || [1.62, -.44], h = ride ? eye : 1.66 - (rider.low || 0), back = ride ? ahead - fast * .03 : 0, over = ride ? -rider.lean * h * .5 : 0, turn = this.yaw + this.side, near = 1 - Math.min(1, Math.abs(turn) / SIDE), yaw = this.a + (ride ? clamp(turn + this.lead * near, -SIDE, SIDE) : turn), C = this.camera;
    const x = rider.x + c * back - s * over + Math.sin(yaw) * side, y = rider.y + s * back + c * over - Math.cos(yaw) * side; C.position.set(x, this.z + h + up - fast * .05, -y);
    C.rotation.set((ride ? this.slope * .7 - .15 + fast * .03 : 0) + clamp(this.pitch + this.tip + this.rise + this.chest * BREATH[1], -1.2, 1.25) + nod, yaw - Math.PI / 2, this.roll * Math.cos(turn), 'YXZ');
    // a wider view at speed makes the fast boost feel fast
    this.fov += ((!lively ? 0 : ride ? 5 * smooth(8, 16.7, v) + 9 * smooth(15.5, 20.8, v) + 8 * smooth(20, 27.5, v) : 6 * smooth(4, 11, v)) - this.fov) * k(.25); const f = base + this.fov; if (Math.abs(C.fov - f) > .02) { C.fov = f; C.updateProjectionMatrix(); }
  }
}
