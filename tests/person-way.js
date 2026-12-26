// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sends one of the new people along a way, picture by picture, without a city around them, for the tests of legs and feet.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decode } from '../src/world/person-library.js';
import { LEGS, borrow, rig } from '../src/world/person-rig.js';
import { pose } from '../src/world/person-motion.js';
import { place } from './person-feet.js';

const { cos, sin, max, min } = Math, load = (name, moves) => { const b = gunzipSync(readFileSync(`public/characters/${name}.bin`)); return decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), moves); };
export const catalog = JSON.parse(readFileSync('public/characters/catalog.json')), motions = new Map(catalog.map((c) => [c, load(c.name + '-motion', true)]));
export const runner = (person) => { const r = catalog.find((c) => c.run && c.woman === person.woman && c.build === 'slender'); return rig(motions.get(r), r); };

// Moves somebody by hand. at(t): speed ahead, to the side, turning, and a hop. more.clips(v): what they do at a speed. In every picture see() gets the hips, knees and ankles
export function go(person, HZ, secs, at, see, more = {}) {
  const motion = motions.get(person), R = rig(motion, person), p = { n: 3, phase: .3, height: 1, grow: 1, d: 5, clip: 'stand', v: 0, look: 0, pace: 1.35, draw: [[0, 0, 0, 0]], ...more }, s = { person }, out = new Float32Array(428), DT = 1 / HZ; let x = 0, y = 0, a = .4;
  for (let i = 0; i < secs * HZ; i++) {
    const [v, side = 0, turn = 0, leap = null] = at(i * DT); a += turn * DT; x += (cos(a) * v - sin(a) * side) * DT; y += (sin(a) * v + cos(a) * side) * DT;
    p.v = max(0, v); p.leap = leap; p.clip = v < .12 ? 'stand' : more.clips ? more.clips(v) : v > 2 ? 'jog' : more.clip || 'walk'; p.draw[0] = [x, 0, -y, a]; pose(out, 0, s, p, i * DT, motion, 1, { lend: (Q) => borrow(Q, runner(person)) });
    const [X, , Z, A] = p.draw[0]; see(LEGS.map((g, k) => [g, g + 1, g + 2].map((j) => place(out, 0, j, R.joint[j]))), i * DT, R, s, (q) => [X + cos(A) * q[0] + sin(A) * q[1], -Z + sin(A) * q[0] - cos(A) * q[1], q[2]], out, p);
  }
}

// Whoever walks in the street breaks into a run, and drops back, at the speeds of runs() in life/people.js
export const street = (height, walk = 'neat') => { let runs = false; return (v) => (runs = v / Math.sqrt(height) > (runs ? 1.72 : 2.02)) ? 'jog' : walk; };

// The skin of the feet, soles, toes and shoes, and how far its lowest point is above the ground in a finished pose, in metres. foot: only the left (0) or the right one (1)
const skins = new Map();
function sole(person) {
  let skin = skins.get(person); if (!skin) { const m = load(person.name + '-mid'), P = m.position; skins.set(person, skin = [...new Set(m.index)].filter((i) => P[i * 3 + 1] / 16000 < .12 && LEGS.some((g) => m.joint[i * 4] === g + 2 || m.joint[i * 4] === g + 3)).map((i) => [P[i * 3] / 16000, P[i * 3 + 1] / 16000, P[i * 3 + 2] / 16000, [0, 1, 2, 3].filter((k) => m.weight[i * 4 + k]).map((k) => [m.joint[i * 4 + k] * 12 + 4, m.weight[i * 4 + k] / 65535]), LEGS.findIndex((g) => m.joint[i * 4] === g + 2 || m.joint[i * 4] === g + 3)])); }
  return skin;
}
export function lowest(person, out, height, foot) {
  let low = 9; for (const [x, y, z, w, i] of sole(person)) { if (foot !== undefined && i !== foot) continue; let up = 0; for (const [o, k] of w) up += k * (out[o] * x + out[o + 1] * y + out[o + 2] * z + out[o + 3]); low = min(low, up * height); } return low;
}
// Where the points of a shoe are on the map in a finished pose, [x, y], as far as they are within 12 mm of the ground. map: from see() of go()
export function close(person, out, height, map) {
  const along = (o, x, y, z) => out[o] * x + out[o + 1] * y + out[o + 2] * z + out[o + 3], sum = (w, d, x, y, z) => { let n = 0; for (const [o, k] of w) n += k * along(o + d, x, y, z); return n * height; };
  return sole(person).map(([x, y, z, w]) => sum(w, 0, x, y, z) < .012 ? map([sum(w, 4, x, y, z), -sum(w, -4, x, y, z), 0]) : null);
}
