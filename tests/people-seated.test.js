// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever sits or lies on the ground is on it: no hand or foot in the sand, and none in the air that should rest. Measured on the skin of all new people.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { CLIPS, JOINT, bones } from '../src/life/gait.js';
import { Footwork } from '../src/life/footwork.js';
import { bed } from '../src/life/scenes.js';
import { decode } from '../src/world/person-library.js';
import { pose } from '../src/world/person-motion.js';
import { ARMS, LEGS, rig } from '../src/world/person-rig.js';

const root = new URL('../public/characters/', import.meta.url), { min, max } = Math, read = (name, motion) => { const b = gunzipSync(readFileSync(new URL(`${name}.bin`, root))); return decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), motion); };
const cast = JSON.parse(readFileSync(new URL('catalog.json', root))).filter((p) => !p.looks.every((l) => l[1] === 'work' || l[1] === 'duty')).map((person) => { const motion = read(`${person.name}-motion`, true); return { person, motion, mesh: read(`${person.name}-mid`), R: rig(motion, person) }; });
const HANDS = new Set(ARMS.flatMap((g) => [3, 4, 5, 6, 7, 8, 9].map((k) => g + k))), FEET = new Set(LEGS.flatMap((g) => [g + 2, g + 3]));
// the lowest point of the hands and of the feet, in metres above the ground
function low({ person, motion, mesh }, clip, phase) {
  const out = new Float32Array(428), least = { hand: 9, foot: 9 }; pose(out, 0, { person }, { n: 3, phase, old: 0, blend: 0, height: 1, grow: 1, d: 5, clip, was: clip, v: 0, look: 0, draw: [[0, 0, 0, 0]] }, 1, motion, 1, {});
  for (let i = 0; i < mesh.n; i++) {
    let first = 0, y = 0; for (let k = 0; k < 4; k++) { const w = mesh.weight[i * 4 + k] / 65535, o = mesh.joint[i * 4 + k] * 12 + 4; if (mesh.weight[i * 4 + k] > mesh.weight[i * 4 + first]) first = k; y += w * (out[o] * mesh.position[i * 3] / 16000 + out[o + 1] * mesh.position[i * 3 + 1] / 16000 + out[o + 2] * mesh.position[i * 3 + 2] / 16000 + out[o + 3]); }
    const j = mesh.joint[i * 4 + first], part = HANDS.has(j) ? 'hand' : FEET.has(j) ? 'foot' : null; if (part) least[part] = min(least[part], y);
  } return least;
}

test('nobody who sits or lies on the ground has hands or feet in it', () => {
  for (const clip of Object.keys(CLIPS).filter((c) => /^(sun|sand|book|dig|picnic|floor)/.test(c))) for (const who of cast.filter((c) => c.person.name.includes('child') ? /dig|picnic/.test(clip) : clip !== 'dig')) for (const t of [0, .25, .5, .75]) { const { hand, foot } = low(who, clip, t), what = `${who.person.name}, ${clip} at ${t}`; assert.ok(hand > -.055 && foot > -.055, `${what}: a hand at ${(100 * hand).toFixed(1)} cm, a foot at ${(100 * foot).toFixed(1)} cm`); if (clip !== 'book') assert.ok(foot < .1, `${what}: feet ${(100 * foot).toFixed(1)} cm above the ground`); }          // with a book the feet swing
});

test('whoever plays the guitar has a hand on its neck', () => {
  const n = Math.hypot(.62, .34), along = [-.02 / n, .34 / n, -.62 / n], at = [.185, 1.06, .10];          // the guitar of world/play.js
  for (const clip of ['strum', 'strumRest']) for (let t = 0; t < 1; t += .1) { const b = bones(CLIPS[clip].pose(t))[7], palm = [0, 1, 2].map((i) => b.p[i] - .07 * b.r[i * 3 + 1] - at[i]), u = palm.reduce((s, v, i) => s + v * along[i], 0), off = Math.hypot(...palm.map((v, i) => v - u * along[i])); assert.ok(u > .2 && u < .6 && off < .10, `${clip} at ${t.toFixed(1)}: ${(100 * off).toFixed(0)} cm from the neck, ${max(0, u).toFixed(2)} m along it`); }
});

test('a towel lies along the slope of the beach, and so does whoever lies on it', () => {
  const T = { ground: () => 0, surface: (x, y) => 2 + .07 * x - .04 * y }, feet = new Footwork({ terrain: T, frame: 1 });
  for (const a of [0, .7, 2.4, -1.3]) {
    const b = bed(T, 5, -3, a), corner = (f, e) => { const q = b.at(f, e); return q.z - T.surface(q.x, q.y); }; for (const f of [-.95, 0, .95]) for (const e of [-.46, 0, .46]) assert.ok(Math.abs(corner(f, e) - .012) < .002, `towel ${(100 * corner(f, e)).toFixed(1)} cm above the sand`); assert.ok(Math.abs(b.lie.tilt - Math.atan(b.up)) < 1e-9);
    for (const clip of ['sunbathe', 'book', 'sandSit']) { const p = { x: 5, y: -3, z: b.z, a, d: 5, ox: 0, oy: 0, height: 1, clip, was: clip, phase: .2, old: 0, blend: 0, tip: [b.up, b.side], n: 1 }; feet.step(1 / 30, [p], null); assert.ok(p.live, 'near you they follow the slope');
      const flat = bones(CLIPS[clip].pose(.2)); flat.forEach((q, i) => { const o = i * 12, J = JOINT[i], [x, y, z] = [0, 4, 8].map((r) => p.live[o + r] * J[0] + p.live[o + r + 1] * J[1] + p.live[o + r + 2] * J[2] + p.live[o + r + 3]), X = p.x + Math.cos(a) * x + Math.sin(a) * z, Y = p.y + Math.sin(a) * x - Math.cos(a) * z, up = p.z + y - T.surface(X, Y); assert.ok(Math.abs(up - .012 - q.p[1]) < .02, `${clip}: bone ${i} is ${(100 * (up - q.p[1])).toFixed(1)} cm off`); }); }
  }
});
