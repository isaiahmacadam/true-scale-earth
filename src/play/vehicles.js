// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What makes each vehicle move, in SI units. The rider code reads only these numbers, so a scooter
// or a boat is a new entry here plus a model, not a rewrite.
import { CEILING } from './height.js';
export const G = 9.81, AIR = 1.2;

export const VEHICLES = {
  // `label` is what the player reads, `fits` says where it can be used (left out: anywhere on land)
  bike: {
    label: 'E-bike',
    mass: 107,            // kg: 32 kg bike, 75 kg rider
    cda: .58,             // m²: drag coefficient times frontal area, upright rider
    crr: .008,            // rolling resistance on asphalt
    wheelbase: 1.12, wheel: .345,
    push: 270,            // N: most the motor and legs can press on the road from a standstill
    boostPush: { 60: 390, 100: 720 },             // the same while boost is held
    power: { 30: 620, 45: 1300, 60: 2600, 100: 15000 },   // W for each speed mode and boost; 45 and up are stronger than any real share bike, 100 is pure fun
    brake: .56, grip: .72,                    // share of weight the brakes and tyres can hold when dry
    wetGrip: .68,                             // what is left of both in the rain
    hop: .62,             // m, how high a jump lifts the wheels: a keen rider manages about half of this
    reverse: 1.4,         // m/s, walking it backwards
    eye: [1.62, -.44],    // m, the rider's eyes: above the ground, and ahead of the middle
  },
  scooter: {
    label: 'Scooter',
    mass: 96,             // kg: 21 kg stand-up scooter, 75 kg rider
    cda: .62, crr: .013,  // standing up, on small tyres
    wheelbase: .98, wheel: .127,
    push: 250, boostPush: { 60: 370, 100: 680 },
    power: { 30: 640, 45: 1350, 60: 2700, 100: 15500 },
    brake: .5, grip: .66, wetGrip: .62,       // small tyres hold a little less, above all in the rain
    hop: .56, reverse: 1.3, eye: [1.72, -.5],
  },
  // An eight-seat floatplane of our own design. The numbers are typical for its size, between the two kinds that fly here. How it
  // flies is in flight.js, which is loaded after the start and puts itself in here. Until then nobody can get in.
  seaplane: {
    label: 'Seaplane',
    fits: () => false, leave: () => false, view: 'chase',      // boarded at a dock, and seen from behind
    mass: 2900, wing: 29, // kg with people on board, m² of wing
    lift: 4.3,            // most the wing can lift with the flaps right out, as a coefficient: twice a real one, so that it can fly very slowly
    cd0: .05, cdi: .042,  // drag of the body, and drag that comes with lift
    thrust: 10500, power: 560000, bite: 82,     // N at a standstill, W that the propeller turns into thrust, and m/s at which its blades have lost half their grip on the air
    boostThrust: 24000, boostPower: 2.7e6,     // the same with boost held: far more than any real one, just for fun
    off: 30, free: 43,              // m/s, 108 km/h: the wing carries it off the water from here, with the nose up
    slow: 20.8, cruise: 46,      // m/s: 75 and 165 km/h
    fast: 72, boost: 146,           // m/s, 260 and 525 km/h: where the air holds as much as the propeller pulls, in level flight. No limits: a dive goes past them
    skim: 54,             // m/s, up to this speed it can touch down on the water
    nose: 24, dive: 30, nimble: 17,   // degrees the nose goes up and down, and degrees a second while the key is held
    loop: 75, swift: 42,  // the same with Space held
    bank: 32, steep: 52, hard: 72,    // degrees in a turn, in a sharp turn, and with both keys of a side
    ceiling: CEILING,     // m above the sea, where the last of the climb fades out, see `thin`
    roam: 250,            // m past the edge of the map, where it turns back
    hull: [[3.4, 0, 1.6], [0, 0, 1.6], [.4, 5, 2.6], [.4, -5, 2.6], [-4.4, 0, 1.8]],      // m ahead, m to the right, m across: the room it takes up on a street
    seat: [1.05, 2.56, -.36],         // m, the pilot's eyes: ahead of the wing, above the water, to the right
  },
  // A six-seat helicopter of our own design, on floats, so that it can stand on land and on water. Much easier to fly than any
  // real one: it holds itself level and hovers when nothing is pressed. How it flies is in hover.js, which is loaded after the
  // start and puts itself in here. Until then nobody can get in.
  helicopter: {
    label: 'Helicopter',
    fits: () => false, leave: () => false, view: 'chase', far: [15.5, 5.4],      // m behind and above, for the view from outside
    mass: 2400, most: 1.7,            // kg with people on board, and the most the rotor lifts, in weights
    climb: 8, sink: 6.8,            // m/s, up and down with the throttle right open and closed
    tilt: 24, lean: 33, back: 21, rear: 34,     // degrees it tilts ahead, with boost, back, and back with Space
    bank: 40, steep: 61, hard: 78, edge: 83,    // degrees at speed: in a turn, with Q or E, with both keys of a side, and with Space on top
    yaw: 84,                          // degrees a second it turns on the spot
    halt: .9, kick: 1.5,              // m/s² it slows down with by itself when nothing is pressed; how much harder boost pushes
    fast: 56, boost: 90,              // m/s, about the fastest it gets without and with boost held
    ceiling: 2000, roam: 200,         // m above the sea, and m past the edge of the map
    hull: [[1.6, 0, 1.6], [-1.2, 0, 1.6], [-5, 0, 1]],
    seat: [1.42, 2.0, .38], gaze: .25, // m, the pilot's eyes: on the right, as in most helicopters; how far they look down, in radians
  },
  // The motorboat puts itself in here once it has loaded: its numbers are in boating.js
};

// Force along the direction of travel. throttle -1..1, v m/s, slope in radians (uphill positive).
export function drive(spec, { v, throttle, slope, limit, wet = 0, air = v }) {
  const w = spec.mass * G, grip = 1 - (1 - spec.wetGrip) * wet, max = limit / 3.6; let f = 0;
  if (throttle > 0) { const fade = Math.min(1, Math.max(0, (max - v) / .8)); f += throttle * fade * Math.min(spec.boostPush[limit] || spec.push, spec.power[limit] / Math.max(v, .5)); }
  const braking = throttle < 0 && v > .05 ? spec.brake * grip * w * -throttle : 0;
  f -= Math.sign(v) * (.5 * AIR * spec.cda * air * air + (Math.abs(v) > .02 ? spec.crr * w * Math.cos(slope) : 0) + braking); f -= w * Math.sin(slope);
  return f / spec.mass;                                // m/s²
}

// Tightest steering angle that the tyres can hold and that a rider would lean into at this speed.
export function maxSteer(spec, v, wet = 0) { const a = Math.min(spec.grip * (1 - (1 - spec.wetGrip) * wet), .5) * G; return Math.min(.62, Math.atan(a * spec.wheelbase / Math.max(v * v, .01))); }
