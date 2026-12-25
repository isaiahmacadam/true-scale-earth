// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The new people do everything that life/gait.js has a movement for, with hands and feet where the game expects them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { CLIPS, bones } from '../src/life/gait.js';
import { WEAR } from '../src/world/figures.js';
import { decode } from '../src/world/person-library.js';
import { carry, pose } from '../src/world/person-motion.js';
import { ARMS, HEAD, LEGS, rig } from '../src/world/person-rig.js';
import { parts, whole } from '../src/world/person-table.js';
import { THINGS, carried, thing } from '../src/world/person-things.js';
import { place } from './person-feet.js';

const catalog = JSON.parse(readFileSync('public/characters/catalog.json')), { hypot, max, min } = Math, cast = catalog.map((person) => { const b = gunzipSync(readFileSync(`public/characters/${person.name}-motion.bin`)), motion = decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), true); return { person, motion, R: rig(motion, person) }; });
const somebody = (clip, phase, more) => ({ n: 3, phase, old: 0, blend: 0, height: 1, grow: 1, d: 5, clip, was: clip, v: 0, look: 0, draw: [[0, 0, 0, 0]], ...more }), joint = (out, R, j) => place(out, 0, j, R.joint[j]);

test('hands and feet are where the table has them, for everybody and in every movement', () => {
  const out = new Float32Array(428);
  for (const { person, motion, R } of cast) for (const clip in CLIPS) if (whole(clip)) for (let t = 0; t < 1; t += .125) {
    pose(out, 0, { person }, somebody(clip, t), 1, motion, 1, {}); assert.ok(out.every(Number.isFinite), `${person.name}, ${clip}`); const old = bones(CLIPS[clip].pose(t)), what = `${person.name}, ${clip} at ${t}`;
    ARMS.forEach((g, i) => { const b = old[i ? 10 : 7].p, at = joint(out, R, g + 3), s = joint(out, R, g + 1), off = hypot(at[0] - b[0], at[1] - b[2], at[2] - b[1]), far = hypot(b[0] - s[0], b[2] - s[1], b[1] - s[2]), arm = hypot(...R.joint[g + 2].map((v, k) => v - R.joint[g + 1][k])) + hypot(...R.joint[g + 3].map((v, k) => v - R.joint[g + 2][k])); assert.ok(off < max(.005, far - arm + .01), `${what}: a hand is ${(off * 100).toFixed(1)} cm away`); });
    LEGS.forEach((g, i) => { const { r, p } = old[i ? 16 : 13], low = min(...[-.06, .13].map((x) => p[1] + r[3] * x - r[4] * .08)), now = min(...R.foot[i].map((v) => place(out, 0, g + 2, v.map((e, k) => e + R.joint[g + 2][k]))[2])); if (Math.abs(low) < .02) assert.ok(now > low - .03 && now < low + .06, `${what}: a foot is ${(100 * (now - low)).toFixed(1)} cm off the ground`); });
  }
});

test('sitting down, getting up, taking out a phone and putting it away are soft', () => {
  const ways = [['stand', 'sit', 'stand'], ['walk', 'walkPhone', 'walk'], ['standCup', 'talk', 'stand', 'wave', 'stand'], ['picnic', 'picnicEat', 'picnic'], ['stand', 'ready', 'bump', 'ready', 'stand'], ['jog', 'winded', 'stand']], out = new Float32Array(428);
  for (const { person, motion, R } of cast.filter((c, i) => i % 6 === 0)) for (const way of ways) {
    const s = { person }, p = somebody(way[0], .2), was = []; let i = 0;
    for (const clip of way) { if (clip !== p.clip) Object.assign(p, { was: p.clip, old: p.phase, clip, phase: 0, blend: 1 }); for (let k = 0; k < 90; k++, i++) {
      const c = CLIPS[clip]; p.v = c.far ? clip === 'jog' ? 2.6 : 1.3 : 0; p.phase = (p.phase + (c.secs ? 1 / 60 / c.secs : p.v / 60 / c.far)) % 1; p.blend = max(0, p.blend - 3.2 / 60); p.draw[0][0] += p.v / 60; pose(out, 0, s, p, i / 60, motion, 1, {});
      for (const [k, j, most] of [[0, 0, 45], [1, HEAD, 60], [2, ARMS[0] + 3, 150], [3, ARMS[1] + 3, 150]]) { const at = joint(out, R, j), w = was[k] ||= []; if (i > 5 && w.length > 1) { const jolt = hypot(...at.map((v, e) => v - 2 * w[1][e] + w[0][e])) * 1000; assert.ok(jolt < most, `${person.name}, ${way.join(' ')}, picture ${i}: joint ${j} jolts by ${jolt.toFixed(0)} mm`); } w.push(at); if (w.length > 2) w.shift(); }
    } }
  }
});

test('fingers begin and bend at the hand, so that a hand which holds something stays a hand', () => {
  const out = new Float32Array(428);
  for (const { person, motion, R } of cast) for (const [i, g] of ARMS.entries()) {
    for (let j = g + 4; j < g + 10; j++) assert.ok(hypot(...R.joint[j].map((v, k) => v - R.joint[g + 3][k])) < .15, `${person.name}: joint ${j}`);
    pose(out, 0, { person }, somebody('walkCarry', .3), 1, motion, 1, { thing: { side: i, grip: [1.2, 2.3] } });
    // the tips of the fingers come closer to the palm than their knuckles are, and nothing flies away
    const wrist = joint(out, R, g + 3), tip = place(out, 0, g + 9, R.joint[g + 9].map((v, k) => v + (v - R.joint[g + 8][k]))); const off = hypot(...tip.map((v, k) => v - wrist[k])); assert.ok(off > .02 && off < .125, `${person.name}: fingertips ${(off * 100).toFixed(1)} cm from the wrist`);
  }
});

test('what somebody carries is in their hand', () => {
  const out = new Float32Array(856), { person, motion, R } = cast[10];
  for (const kind in THINGS) {
    const clip = { phone: 'walkPhone', cup: 'standCup', umbrella: 'walkUmbrella', tote: 'walkCarry' }[kind], p = somebody(clip, .4, { wear: WEAR[kind] | WEAR.short }); assert.equal(carried(p), kind); pose(out, 0, { person }, p, 1, motion, 1, { thing: THINGS[kind] }); carry(out, 1, 0, THINGS[kind]);
    const m = thing(kind, 0x336699), hand = joint(out, R, ARMS[THINGS[kind].side] + 3); let near = 9, low = 9; for (let i = 0; i < m.n; i++) { const at = place(out, 1, 0, [0, 1, 2].map((k) => m.position[i * 3 + k] / 16000)); near = min(near, hypot(at[0] - hand[0], at[1] - hand[1], at[2] - hand[2])); low = min(low, at[2]); }
    assert.ok(near < .12, `${kind}: ${near.toFixed(2)} m from the wrist`); assert.ok(low > .1, `${kind} drags on the ground`); assert.equal(m.position.length, 3 * m.n); assert.ok(m.index.every((v) => v < m.n)); assert.equal(thing(kind, 0x336699), m);
  }
  assert.equal(carried(somebody('sitTalk', 0, { wear: WEAR.phone })), undefined);
});

test('heavy people are broader at the same height', () => {
  const { person, motion, R } = cast[10], [a, b] = ['average', 'heavy'].map((build) => { const out = new Float32Array(428); pose(out, 0, { person }, somebody('stand', .1, { build, body: [1, 1.2, 1, 1] }), 1, motion, 1, {}); return out; });
  const waist = (out) => place(out, 0, 1, [.14, 1.1, .05])[1] - place(out, 0, 1, [-.14, 1.1, .05])[1], up = (out) => joint(out, R, HEAD)[2]; assert.ok(-waist(b) > -waist(a) * 1.12); assert.ok(Math.abs(up(a) - up(b)) < .002);
});
