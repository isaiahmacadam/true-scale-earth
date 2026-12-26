// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever sits, sits on something: hips and thighs on the seat, the back in front of its back, the soles on the ground. Measured on the skin of
// every body and on what is drawn, for each kind of seat. SHOW=1 prints the numbers.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import * as THREE from 'three';
import { CLIPS, JOINT, bones } from '../src/life/gait.js'; import { Footwork } from '../src/life/footwork.js'; import { People } from '../src/life/people.js'; import { SEATS } from '../src/play/seats.js'; import { body, unpack } from '../src/world/bodies.js'; import { decode } from '../src/world/person-library.js'; import { pose } from '../src/world/person-motion.js'; import { ARMS, LEGS, rig } from '../src/world/person-rig.js'; import { KINDS, propModels } from '../src/world/props.js'; import { edgeModels } from '../src/world/edges.js'; import { logModels } from '../src/world/logs.js';

const { min, max, abs, floor } = Math, cm = (v) => (v * 100).toFixed(1), say = (...a) => process.env.SHOW && console.log(...a), mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const file = (n) => { const b = gunzipSync(readFileSync(`public/characters/${n}.bin`)); return decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n.endsWith('-motion')); };
// Skirts, robes and long coats don't come along to a seat (person-harbour.js), and nobody goes there in swimwear, on duty or as a child
const SITS = /street|outerwear|office|community|elder/, SKIRT = /^(female-adult-(06|09|10|11|15)|business-female-03|male-adult-(15|19))$/, catalog = JSON.parse(readFileSync('public/characters/catalog.json')), read = (person) => { const motion = file(person.name + '-motion'); return { person, motion, mesh: file(person.name + '-mid'), R: rig(motion, person) }; };
// and nobody in a suit, a skirt or a robe sits on the ground
const STIFF = /^(female-adult-(06|10|11|15)|business-.*|harbour|coal|ferry|male-adult-(15|19))$/, all_ = catalog.filter((p) => p.looks.some((l) => SITS.test(l[1])) && !(SKIRT.test(p.name) && STIFF.test(p.name))).map(read), cast = all_.filter((c) => !SKIRT.test(c.person.name)), easy = all_.filter((c) => !STIFF.test(c.person.name)), FEET = new Set(LEGS.flatMap((g) => [g + 2, g + 3])), HIPS = new Set([0, ...LEGS]), HANDS = new Set(ARMS.flatMap((g) => [3, 4, 5, 6, 7, 8, 9].map((k) => g + k)));
const who = (clip, more) => ({ n: 3, phase: .1, old: 0, blend: 0, height: 1, grow: 1, d: 5, clip, was: clip, v: 0, look: 0, x: 0, y: 0, z: 0, a: 0, draw: [[0, 0, 0, 0]], ...more }), out = new Float32Array(428);
// every point of the skin as the graphics card puts it: forward, up, and the joint that holds it
function* skin({ person, motion, mesh }, p, state) {
  pose(out, 0, Object.assign(state, { person }), p, 1, motion, 1, { shape: mesh }); const { n, position: X, joint: J, weight: W } = mesh;
  for (let i = 0; i < n; i++) { let all = 0, f = 0, y = 0; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k], o = J[i * 4 + k] * 12, on = (r) => (out[o + r] * X[i * 3] + out[o + r + 1] * X[i * 3 + 1] + out[o + r + 2] * X[i * 3 + 2]) / 16000 + out[o + r + 3]; if (!w) break; all += w; f += w * on(8); y += w * on(4); } yield [f / all * p.height, y / all * p.height, J[i * 4]]; }
}

// the lowest line of hips and thighs over the seat, cut every 2 cm from 4 cm behind the hip to `ahead`: how high it is above `floor(x)`
function above(c, p, state, seat, ahead = .14, from = -.04) {
  const F = [], Y = [], own = [], { index } = c.mesh, low = new Map(); for (const [f, y, j] of skin(c, p, state)) { F.push(f); Y.push(y + p.z); own.push(HIPS.has(j)); }
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3]; if (!own[a] || !own[b] || F[a] === F[b]) continue; for (let x = Math.ceil(min(F[a], F[b]) * 50); x <= max(F[a], F[b]) * 50; x++) if (x >= from * 50 && x <= ahead * 50) low.set(x, min(low.get(x) ?? 9, Y[a] + (Y[b] - Y[a]) * (x / 50 - F[a]) / (F[b] - F[a]))); }
  return mid([...low].map(([x, y]) => y - seat(x / 50)));
}

// the drawn seats, read with rays from above and from the front
const drawn = { ...propModels(), ...logModels(), ...edgeModels() }, ray = new THREE.Raycaster(), hit = (name, from, to) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...to)); return ray.intersectObject(new THREE.Mesh(drawn[name], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))[0]?.point; };
// (a seat of steel rods is as high as the rod beside)
const top = (name, x, wide = .02) => { const l = []; for (const z of [-.5, -.25, .1, .35, .55]) { let best = -1; for (let d = -wide; d < wide + .001; d += .01) best = max(best, hit(name, [x + d, 2, z], [0, -1, 0])?.y ?? -1); l.push(best); } return mid(l) < 0 && wide < .05 ? top(name, x, .06) : mid(l); }, back = (name, y) => { let x = -9; for (const d of [-.03, -.015, 0, .015, .03]) x = max(x, hit(name, [.35, y + d, .1], [-1, 0, 0])?.x ?? -9); return x; };
// somebody on a seat outside, put there by people.js itself
const NEAR = { x: 0, y: 0, z: 0, half: 1, a: 0, key: '0.0,0.0' }, list = (kind) => { const [high, half, back] = SEATS[kind]; return { ...NEAR, high, half, log: !back, ...(back ? { front: .24, fall: 0, back: .25 } : { front: .24, fall: .09 }) }; };
const put = (b, height) => { const P = Object.assign(Object.create(People.prototype), { rnd: () => .5, walks: [0], seats: [b], terrain: { surface: () => 0 }, add: () => ({ ...who(''), height, holds: '', wear: 0, tone2: [0, 0, 0, 0] }), bare() {} }); let p; P.clipTo = (q, clip) => { p = q; q.clip = q.was = clip; }; P.bench(b); P.feet = new Footwork(P); return { P, p }; };

test('the list of seats has the height of what is drawn', () => {
  for (const kind in SEATS) { const [name] = KINDS[kind], y = top(name, 0), [high, , leans] = SEATS[kind]; say(name, cm(y), 'drawn', cm(high), 'in the list'); assert.ok(abs(y - high) < (leans ? .025 : .045), `${name}: ${cm(y)} cm drawn, ${cm(high)} in the list`); }
});

test('everybody sits on a bench or a log and not in it, with the feet on the ground and the back in front of its back', async () => {
  const { perch } = await import('../src/life/perch.js');
  for (const kind in SEATS) { const [name] = KINDS[kind], b = list(kind), wood = Array.from({ length: 13 }, (_, i) => top(name, -.12 + i * .03)), behind = [.55, .62, .69, .76].map((y) => [y, back(name, y)]); for (const height of [.88, .95, 1, 1.07]) {
    const hips = [], soles = [], backs = [], fronts = []; for (const c of cast) {
      const { P, p } = put(b, height); assert.ok(CLIPS[p.clip].seat, p.clip); const at = perch(p, P.seats, () => 0); let sole = 9, gap = 9; for (const [f, y, j] of skin(c, p, { perch: at })) { const z = y + p.z; if (FEET.has(j)) sole = min(sole, z); if (j < 4 && !b.log) for (const [h, x] of behind) if (x > -1 && abs(z - h) < .03) gap = min(gap, f - x); }
      const seat = (x) => wood[Math.round((x + .12) / .03)], on = above(c, p, { perch: at }, seat), edge = above(c, p, { perch: at }, seat, .22, .16); hips.push(on); fronts.push(edge); soles.push(sole); backs.push(gap); const what = `${c.person.name}, ${height} high on ${name}`;
      assert.ok(on > (b.log ? -.04 : -.03) && on < .03, `${what}: the hips are ${cm(on)} cm above the seat`); assert.ok(sole > -.015, `${what}: a foot is ${cm(-sole)} cm in the ground`); assert.ok(b.log || sole < .035, `${what}: the feet hang ${cm(sole)} cm above the ground`); assert.ok(b.log || gap > -.01, `${what}: the back is ${cm(-gap)} cm behind the front of its back`);
    }
    assert.ok(b.log || mid(fronts) > -.045, `${name}, ${height}: the front edge cuts ${cm(-mid(fronts))} cm into the thighs`); say(name.padEnd(10), height, 'hips', cm(min(...hips)), cm(mid(hips)), cm(max(...hips)), '| front edge', cm(min(...fronts)), cm(mid(fronts)), cm(max(...fronts)), '| soles', cm(min(...soles)), cm(mid(soles)), cm(max(...soles)), '| room behind', cm(min(...backs))); assert.ok(abs(mid(hips)) < .025, `${name}, ${height}: usually ${cm(mid(hips))} cm above the seat`);
  } }
});

test('a chair or a high stool in a room carries people as well', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const high of [.43, .47, .58, .725]) for (const clip of ['sit', 'sitTalk', 'sitPhone']) { const hips = []; for (const c of cast.filter((_, i) => i % 3 === 0)) { const p = who(clip, { z: high - .47, high }), on = above(c, p, { perch: perch(p) }, () => high); let sole = 9; for (const [, y, j] of skin(c, p, { perch: perch(p) })) { if (FEET.has(j)) sole = min(sole, y + p.z); } hips.push(on); assert.ok(abs(on) < .04, `${c.person.name}, ${clip} on ${high} m: ${cm(on)} cm`); assert.ok(sole > -.015 && (high > .5 || sole < .035), `${c.person.name}, ${clip} on ${high} m: soles at ${cm(sole)} cm`); } say('room', high, clip, cm(min(...hips)), cm(max(...hips))); }
});

test('whoever sits or lies on the ground touches it and doesn\'t sink in', () => {
  for (const clip of ['floor', 'floorTalk', 'picnic', 'picnicLaugh', 'picnicProp', 'sandSit', 'sandKnees', 'sunbathe', 'sunbatheKnee', 'book']) { const all = []; for (const c of easy) { let low = 9; for (const [, y, j] of skin(c, who(clip), {})) if (HIPS.has(j) || j < 3) low = min(low, y); all.push(low); assert.ok(low > -.035 && low < .045, `${c.person.name}, ${clip}: ${cm(low)} cm above the ground`); } say(clip, cm(min(...all)), cm(mid(all)), cm(max(...all))); }
});

test('the simple figures of phones and of the distance sit as well', async () => {
  await unpack(); const g = body(0), X = g.attributes.position, B = g.attributes.aBone, W = g.attributes.aPart;
  const measure = (m, h, z, high) => { const low = new Array(5).fill(9); let sole = 9; for (let i = 0; i < X.count; i++) { if (W.getX(i)) continue; const share = B.getZ(i), y = [0, 0]; for (const [b, w] of [[B.getX(i), 1 - share], [B.getY(i), share]]) if (w) { const o = b * 12; for (const [e, r] of [[0, 0], [1, 4]]) y[e] += w * (m[o + r] * X.getX(i) + m[o + r + 1] * X.getY(i) + m[o + r + 2] * X.getZ(i) + m[o + r + 3]); } const b = share > .5 ? B.getY(i) : B.getX(i), k = floor((y[0] * h + .06) / .04), up = y[1] * h + z; if ((b < 2 || b === 11 || b === 14) && k >= 0 && k < 5) low[k] = min(low[k], up - high); if (b === 13 || b === 16) sole = min(sole, up); } return [mid(low), sole]; };
  const flat = (clip) => bones(CLIPS[clip].pose(.1)).flatMap(({ r, p }, i) => { const j = JOINT[i]; return [0, 1, 2].flatMap((k) => [r[k * 3], r[k * 3 + 1], r[k * 3 + 2], p[k] - r[k * 3] * j[0] - r[k * 3 + 1] * j[1] - r[k * 3 + 2] * j[2]]); });
  for (const clip of ['sit', 'sitTalk', 'sitPhone']) { const [on, sole] = measure(flat(clip), 1, 0, .47); say('simple', clip, cm(on), cm(sole)); assert.ok(abs(on) < .02 && abs(sole) < .02, `${clip}: ${cm(on)} cm above the seat, soles at ${cm(sole)} cm`); }
  for (const kind in SEATS) for (const height of [.88, 1, 1.07]) { const b = list(kind), { P, p } = put(b, height); P.frame = 1; P.feet.step(1 / 60, [p]); assert.ok(p.live, 'nobody sets their feet'); const [on, sole] = measure(p.live, height, p.z, b.high); say('simple', KINDS[kind][0], height, cm(on), cm(sole)); assert.ok(abs(on) < .025, `${KINDS[kind][0]}, ${height}: ${cm(on)} cm above the seat`); assert.ok(sole > -.02 && sole < (b.log ? .17 : .04), `${KINDS[kind][0]}, ${height}: soles at ${cm(sole)} cm`); }
});
