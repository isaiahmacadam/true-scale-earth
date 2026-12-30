// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever sits, sits on something: hips and thighs on the seat, the back in front of its back, the soles on the ground. Measured on the skin of
// every body and on what is drawn, for each kind of seat. SHOW=1 prints the numbers.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import * as THREE from 'three';
import { CLIPS, JOINT, bones } from '../src/life/gait.js'; import { Footwork } from '../src/life/footwork.js'; import { People } from '../src/life/people.js'; import { BENCH, LOG, SEATS } from '../src/play/seats.js'; import { body, unpack } from '../src/world/bodies.js'; import { decode } from '../src/world/person-library.js'; import { pose } from '../src/world/person-motion.js'; import { ARMS, LEGS, rig } from '../src/world/person-rig.js'; import { KINDS, propModels } from '../src/world/props.js'; import { edgeModels } from '../src/world/edges.js'; import { logModels } from '../src/world/logs.js';

const { min, max, abs, floor } = Math, cm = (v) => (v * 100).toFixed(1), say = (...a) => process.env.SHOW && console.log(...a), mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const file = (n) => { const b = gunzipSync(readFileSync(`public/characters/${n}.bin`)); return decode(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), n.endsWith('-motion')); };
// Skirts, robes and long coats don't come along to a seat (person-harbour.js), and nobody goes there in swimwear, on duty or as a child
const SITS = /street|outerwear|office|community|elder/, SKIRT = /^(female-adult-(06|09|10|11|15)|business-female-03|male-adult-(15|19))$/, catalog = JSON.parse(readFileSync('public/characters/catalog.json')), read = (person) => { const motion = file(person.name + '-motion'); return { person, motion, mesh: file(person.name + '-mid'), R: rig(motion, person) }; };
// and nobody in a suit, a skirt or a robe sits on the ground
const STIFF = /^(female-adult-(06|10|11|15)|business-.*|harbour|coal|ferry|male-adult-(15|19))$/, all_ = catalog.filter((p) => p.looks.some((l) => SITS.test(l[1])) && !(SKIRT.test(p.name) && STIFF.test(p.name))).map(read), cast = all_.filter((c) => !SKIRT.test(c.person.name)), easy = all_.filter((c) => !STIFF.test(c.person.name)), FEET = new Set(LEGS.flatMap((g) => [g + 2, g + 3])), HIPS = new Set([0, ...LEGS]), HANDS = new Set(ARMS.flatMap((g) => [3, 4, 5, 6, 7, 8, 9].map((k) => g + k)));
const who = (clip, more) => ({ n: 3, phase: .1, old: 0, blend: 0, height: 1, grow: 1, d: 5, clip, was: clip, v: 0, look: 0, x: 0, y: 0, z: 0, a: 0, draw: [[0, 0, 0, 0]], ...more }), out = new Float32Array(428);
// every point of the skin as the graphics card puts it: forward, up, the joint that holds it, and to the side
function* skin({ person, motion, mesh }, p, state) {
  pose(out, 0, Object.assign(state, { person }), p, 1, motion, 1, { shape: mesh }); const { n, position: X, joint: J, weight: W } = mesh;
  for (let i = 0; i < n; i++) { let all = 0, f = 0, y = 0, x = 0; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k], o = J[i * 4 + k] * 12, on = (r) => (out[o + r] * X[i * 3] + out[o + r + 1] * X[i * 3 + 1] + out[o + r + 2] * X[i * 3 + 2]) / 16000 + out[o + r + 3]; if (!w) break; all += w; f += w * on(8); y += w * on(4); x += w * on(0); } yield [p.x + f / all * p.height, y / all * p.height, J[i * 4], x / all * p.height]; }
}

// the lowest line of hips and thighs over the seat, cut every 2 cm from 4 cm behind the hip to `ahead`: how high it is above `floor(x)`
function above(c, p, state, seat, ahead, from) {
  const F = [], Y = [], own = [], { index } = c.mesh, low = new Map(); for (const [f, y, j] of skin(c, p, state)) { F.push(f); Y.push(y + p.z); own.push(HIPS.has(j)); }
  const hip = p.x + state.ahead * p.height; ahead ??= max(p.x + .14, hip + .04); from ??= hip - .04;      // where the hips are once they have moved forward or back
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3]; if (!own[a] || !own[b] || F[a] === F[b]) continue; for (let x = Math.ceil(min(F[a], F[b]) * 50); x <= max(F[a], F[b]) * 50; x++) if (x >= from * 50 && x <= ahead * 50) low.set(x, min(low.get(x) ?? 9, Y[a] + (Y[b] - Y[a]) * (x / 50 - F[a]) / (F[b] - F[a]))); }
  return mid([...low].map(([x, y]) => y - seat(x / 50)));
}

// how high both soles are, and the lowest point of the hands over the seat and how deep a hand is in a thigh: a thigh is what lies below its upper side there and above its lower one
const soles = (c, p, state) => { const low = [9, 9]; for (const [, y, j] of skin(c, p, state)) if (FEET.has(j)) { const i = +(j >= LEGS[1]); low[i] = min(low[i], y + p.z); } return low; };
function hands(c, p, state) {
  const { index, joint: J, n } = c.mesh, V = [...skin(c, p, state, true)], T = [], thigh = (v) => HIPS.has(J[v * 4]) || LEGS.some((g) => J[v * 4] === g + 1); let low = 9, into = 0; for (let i = 0; i < index.length; i += 3) { const t = [index[i], index[i + 1], index[i + 2]]; if (t.every(thigh)) T.push(t.map((v) => V[v])); }
  for (let i = 0; i < n; i++) {
    if (!HANDS.has(J[i * 4])) continue; const [f, y, , x] = V[i]; if (f > -.3 && f < .24) low = min(low, y + p.z); let top = -9, under = 9;
    for (const [a, b, e] of T) { const d = (b[0] - e[0]) * (a[3] - e[3]) + (e[3] - b[3]) * (a[0] - e[0]); if (abs(d) < 1e-9) continue; const u = ((b[0] - e[0]) * (x - e[3]) + (e[3] - b[3]) * (f - e[0])) / d, v = ((e[0] - a[0]) * (x - e[3]) + (a[3] - e[3]) * (f - e[0])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const h = u * a[1] + v * b[1] + (1 - u - v) * e[1]; top = max(top, h); under = min(under, h); }
    if (y < top && y > under) into = max(into, min(top - y, y - under));
  } return [low, into];
}

// the drawn seats, read with rays from above and from the front
const drawn = { ...propModels(), ...logModels(), ...edgeModels() }, ray = new THREE.Raycaster(), hit = (name, from, to) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...to)); return ray.intersectObject(new THREE.Mesh(drawn[name], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))[0]?.point; };
// (a seat of steel rods is as high as the rod beside)
const top = (name, x, wide = .02) => { const l = []; for (const z of [-.5, -.25, .1, .35, .55]) { let best = -1; for (let d = -wide; d < wide + .001; d += .01) best = max(best, hit(name, [x + d, 2, z], [0, -1, 0])?.y ?? -1); l.push(best); } return mid(l) < 0 && wide < .05 ? top(name, x, .06) : mid(l); }, back = (name, y) => { let x = -9; for (const d of [-.03, -.015, 0, .015, .03]) x = max(x, hit(name, [.35, y + d, .1], [-1, 0, 0])?.x ?? -9); return x; };
// somebody on a seat outside, put there by people.js itself
const NEAR = { x: 0, y: 0, z: 0, half: 1, a: 0, key: '0.0,0.0' }, list = (kind) => { const [high, half, back] = SEATS[kind]; return { ...NEAR, high, half, log: !back, ...(back ? { ...BENCH, ...back } : LOG) }; };
// r: which of the ways to sit they choose, against the back, upright or forwards
const put = (b, height, r = .5) => { const P = Object.assign(Object.create(People.prototype), { rnd: () => r, walks: [0], seats: [b], terrain: { surface: () => 0 }, add: () => ({ ...who(''), height, holds: '', wear: 0, tone2: [0, 0, 0, 0] }), bare() {} }); let p; P.clipTo = (q, clip) => { p = q; q.clip = q.was = clip; }; P.bench(b); P.feet = new Footwork(P); return { P, p }; };

test('the list of seats has the height of what is drawn', () => {
  for (const kind in SEATS) { const [name] = KINDS[kind], y = top(name, 0), [high, , leans] = SEATS[kind]; say(name, cm(y), 'drawn', cm(high), 'in the list'); assert.ok(abs(y - high) < (leans ? .025 : .045), `${name}: ${cm(y)} cm drawn, ${cm(high)} in the list`); }
});

test('everybody sits on a bench or a log and not in it, with the feet on the ground and the back in front of its back', async () => {
  const { perch } = await import('../src/life/perch.js');
  for (const kind in SEATS) { const [name] = KINDS[kind], b = list(kind), wood = Array.from({ length: 15 }, (_, i) => top(name, -.18 + i * .03)), behind = [.55, .62, .69, .76, ...(b.log ? [] : [b.high + b.tall - .03])].map((y) => [y, back(name, y)]); for (const height of [.88, .91, .95, 1, 1.07]) for (const r of b.log ? [.5] : [.5, .8, .95]) {
    const hips = [], soles = [], backs = [], fronts = []; let clip; for (const c of cast) {
      const { P, p } = put(b, height, r); clip = p.clip; assert.ok(CLIPS[clip].seat, clip); const at = perch(p, P.seats, () => 0); let sole = 9, gap = 9; for (const [f, y, j] of skin(c, p, { perch: at })) { const z = y + p.z; if (FEET.has(j)) sole = min(sole, z); if (j < 4 && !b.log) for (const [h, x] of behind) if (x > -1 && abs(z - h) < .03) gap = min(gap, f - x); }
      const seat = (x) => wood[Math.round((x + .18) / .03)], on = above(c, p, { perch: at }, seat, ...(b.log ? [.14, -.04] : [])), edge = above(c, p, { perch: at }, seat, .22, .16); hips.push(on); fronts.push(edge); soles.push(sole); backs.push(gap); const what = `${c.person.name}, ${height} high on ${name}, ${clip}`;
      assert.ok(on > (b.log ? -.04 : -.03) && on < .03, `${what}: the hips are ${cm(on)} cm above the seat`); assert.ok(sole > -.015, `${what}: a foot is ${cm(-sole)} cm in the ground`); assert.ok(b.log || sole < .035, `${what}: the feet hang ${cm(sole)} cm above the ground`); assert.ok(b.log || gap > -.01, `${what}: the back is ${cm(-gap)} cm behind the front of its back`);
    }
    assert.ok(b.log || mid(fronts) > -.045, `${name}, ${height}: the front edge cuts ${cm(-mid(fronts))} cm into the thighs`); say(name.padEnd(10), height, clip, 'hips', cm(min(...hips)), cm(mid(hips)), cm(max(...hips)), '| front edge', cm(min(...fronts)), cm(mid(fronts)), cm(max(...fronts)), '| soles', cm(min(...soles)), cm(mid(soles)), cm(max(...soles)), '| room behind', cm(min(...backs)), cm(mid(backs)), cm(max(...backs)));
    if (/^sitBack/.test(clip)) assert.ok(mid(backs) < .035 && max(...backs) < .07, `${name}, ${height}: whoever leans back has ${cm(mid(backs))} cm of air behind them, and up to ${cm(max(...backs))} cm`); assert.ok(abs(mid(hips)) < .025, `${name}, ${height}: usually ${cm(mid(hips))} cm above the seat`);
  } }
});

// The skin was measured once, on the shape that somebody had just then: whoever had been far away sat up to 24 mm in the boards when you came near. The plainest shape, seen from 33 m on, may be a little less exact
test('whoever leans back stays in front of the boards when you come near or go away', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const kind in SEATS) { const [name] = KINDS[kind], b = list(kind), least = [9, 9, 9]; if (b.log) continue; const boards = Array.from({ length: Math.floor((b.tall - .09) / .03) + 1 }, (_, i) => b.high + .09 + i * .03).map((y) => [y, back(name, y)]).filter(([, x]) => x > -1);
    for (const c of all_) for (const height of c.person.woman ? [.91, 1] : [.97, 1.07]) { const { P, p } = put(b, height), state = { perch: perch(p, P.seats, () => 0) }; c.R.flesh?.clear();
      for (const [i, level] of ['far', 'near', 'mid'].entries()) { let gap = 9; const at = { ...c, mesh: c[level] ||= file(`${c.person.name}-${level}`) }; for (const [f, y, j] of skin(at, p, state)) if (j < 4) for (const [h, x] of boards) if (abs(y + p.z - h) < .015) gap = min(gap, f - x); least[i] = min(least[i], gap); assert.ok(gap > (level === 'far' ? -.016 : -.01), `${c.person.name}, ${height} high on ${name}, ${level}: the back is ${cm(-gap)} cm behind the front of its back`); } c.R.flesh.clear(); }
    say(name, 'room behind, far, near and in between', least.map(cm).join(' ')); }
});

test('a chair or a high stool in a room carries people as well', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const high of [.43, .47, .58, .725]) for (const clip of ['sit', 'sitTalk', 'sitPhone']) { const hips = []; for (const c of cast.filter((_, i) => i % 3 === 0)) { const p = who(clip, { z: high - .47, high }), on = above(c, p, { perch: perch(p) }, () => high); let sole = 9; for (const [, y, j] of skin(c, p, { perch: perch(p) })) { if (FEET.has(j)) sole = min(sole, y + p.z); } hips.push(on); assert.ok(abs(on) < .04, `${c.person.name}, ${clip} on ${high} m: ${cm(on)} cm`); assert.ok(sole > -.015 && (high > .5 || sole < .035), `${c.person.name}, ${clip} on ${high} m: soles at ${cm(sole)} cm`); } say('room', high, clip, cm(min(...hips)), cm(max(...hips))); }
});

// The feet are set by life/footwork.js first, except in a crowd of more than 48 who sit: with ground 15 cm higher before the bench they floated 13.8 cm, and dropped as you walked away
test('the feet of whoever sits stay where they are when you come near or go away', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const kerb of [.15, 0, -.1]) for (const [high, clip] of [[.47, 'sit'], [.47, 'sitTalk'], [.63, 'sitPhone'], [.725, 'sit'], [.45, 'sitBack'], [.45, 'sitForward']]) for (const height of [.9, 1.04]) for (const c of cast.filter((_, i) => i % 6 === 0)) {
    const at = [true, false].map((live) => { const surface = (x) => (x > .31 ? kerb : 0), p = who(clip, { d: 34.1, height, z: high - .47, ox: 0, oy: 0, key: NEAR.key }), P = { seats: [{ ...NEAR, high, ...BENCH, ...SEATS[0][2] }], terrain: { surface }, frame: 1 }; if (live) { new Footwork(P).step(1 / 60, [p]); assert.ok(p.live, 'nobody sets their feet 34 m away'); } return soles(c, p, { perch: perch(p, P.seats, (x, y, z) => (abs(surface(x) - z) < .32 ? surface(x) : z)) }); });
    for (const i of [0, 1]) assert.ok(abs(at[0][i] - at[1][i]) < .01, `${c.person.name}, ${clip} on ${high} m, ground at ${kerb}: a sole at ${cm(at[0][i])} cm with life/footwork.js and ${cm(at[1][i])} cm without it`);
  }
});

test('the hands of whoever sits are above the seat and not in their thighs, also while they talk', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const clip of ['sit', 'sitTalk', 'sitPhone', 'sitBack', 'sitBackTalk', 'sitBackPhone', 'sitForward']) { const lows = [], deep = []; for (const [i, c] of cast.entries()) for (let f = i % 4; f < 32; f += 4) { const p = who(clip, { phase: f / 32 }), [low, into] = hands(c, p, { perch: perch(p, [], () => 0) }); lows.push(low - .47); deep.push(into); assert.ok(low > .5, `${c.person.name}, ${clip} at ${f}: a hand is ${cm(low - .47)} cm above the seat`); assert.ok(into < .03, `${c.person.name}, ${clip} at ${f}: a hand is ${cm(into)} cm in a thigh`); } say(clip, 'hands over the seat', cm(min(...lows)), 'into a thigh', cm(mid(deep)), cm(max(...deep))); assert.ok(mid(deep) < .01, `${clip}: usually ${cm(mid(deep))} cm in a thigh`); }
});

// Shoes reach from 26 to 93 cm before the hips. The ground was looked at in one place, and toes were 22 cm deep in a pavement that rises
test('no toe is in ground that rises before the seat', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const [what, surface] of [['a slope', (x) => max(0, x - .3) * .3], ['a kerb under the toes', (x) => (x > .55 ? .15 : 0)], ['a slope to the side', (x, y) => .1 + y * .3], ['a slope down', (x) => -.2 * x], ['a step down', (x) => (x > .31 ? -.1 : 0)], ['a kerb ahead of the toes', (x) => (x > .8 ? .15 : 0)]]) for (const kind of [0, 32]) { const b = list(kind), lows = [], tall = []; for (const c of cast.filter((_, i) => i % 4 === 0)) for (const height of [.88, 1.07]) {
    const p = who('sit', { height, z: b.high - .47, key: NEAR.key }); let low = 9; for (const [f, y, j, x] of skin(c, p, { perch: perch(p, [b], surface) })) if (FEET.has(j)) low = min(low, y + p.z - (/ahead/.test(what) ? 0 : surface(f, x))); lows.push(low); if (height > 1) tall.push(low); assert.ok(low > -.03, `${c.person.name}, ${height}, ${KINDS[kind][0]} before ${what}: a shoe is ${cm(-low)} cm in the ground`); } if (!kind && !/slope/.test(what)) assert.ok(max(...tall) < .02, `${what}: the shoes of tall people are ${cm(max(...tall))} cm above the ground`); say(what, KINDS[kind][0], 'shoes over the ground', cm(min(...lows)), cm(max(...lows))); }
});

// Both shoes once stood as high as the higher side, and on ground that slopes along the bench the other one hung in the air
test('each shoe finds its own ground where that is higher on one side', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const [what, surface] of [['a slope', (x, y) => y * .25], ['a kerb along the middle', (x, y) => (y > .03 ? .08 : 0)]]) for (const clip of ['sit', 'sitBack', 'sitForward']) for (const c of cast.filter((_, i) => i % 5 === 0)) {
    const p = who(clip, { height: 1.02, z: SEATS[0][0] - .47, key: NEAR.key }), air = [9, 9]; for (const [f, y, j, x] of skin(c, p, { perch: perch(p, [list(0)], surface) })) if (FEET.has(j)) { const i = +(j >= LEGS[1]); air[i] = min(air[i], y + p.z - surface(f, x)); }
    for (const a of air) assert.ok(a > -.03 && a < .05, `${c.person.name}, ${clip}, ${what}: a shoe is ${cm(a)} cm above the ground`);
  }
});

test('no shoe is in a kerb, wherever it begins', async () => {
  const { perch } = await import('../src/life/perch.js'); let least = 9; for (const kind of [0, 32]) { const b = list(kind); for (let from = .36; from < .97; from += .025) for (const c of cast.filter((c, i) => i % 9 === 0 || c.person.name === 'female-adult-08')) for (const height of [.88, .92, 1.07]) {
    const surface = (x) => (x > from ? .15 : 0), p = who('sit', { height, z: b.high - .47, key: NEAR.key }); let low = 9; for (const [f, y, j] of skin(c, p, { perch: perch(p, [b], surface) })) if (FEET.has(j)) low = min(low, y + p.z - surface(f)); least = min(least, low); assert.ok(low > -.015, `${c.person.name}, ${height}, ${KINDS[kind][0]}, a kerb ${cm(from)} cm ahead: a shoe is ${cm(-low)} cm in it`); } } say('kerbs', cm(least));
});

// The places for whoever sits went to the nearest on the map, and in a library those are on every floor: somebody across the hall dropped by 5 cm. And who leaned away took a walker's place
test('in a crowd those on your own floor keep their height, and nobody who sits takes the feet of whoever walks', () => {
  const { P, p } = put(list(0), .88), me = { x: 0, y: 0, z: 9, a: 0, v: 0, walk: true }, on = (d, z, more) => ({ ...p, d, z, live: undefined, perch: undefined, raised: undefined, ox: 0, oy: 0, ...more }); P.frame = 1;
  const others = Array.from({ length: 60 }, (_, i) => on(10 + i * .1, 4.5)), mine = Array.from({ length: 30 }, (_, i) => on(20 + i, 9)), behind = Array.from({ length: 40 }, (_, i) => on(10 + i * .1, 9, { seen: false })); P.feet.step(1 / 60, [...others, ...mine], me); assert.ok(mine.every((q) => q.live), `${mine.filter((q) => !q.live).length} on your floor have no height of their own`); assert.equal(others.filter((q) => q.live).length, 18);
  for (const q of mine) q.live = undefined; P.feet.step(1 / 60, [...others, ...behind, ...mine], me); assert.ok(mine.every((q) => q.live), 'those behind you came first'); assert.equal(behind.filter((q) => q.live).length, 18); assert.ok(others.every((q) => !q.live));
  const lean = Array.from({ length: 30 }, () => on(1, 9, { x: 1, y: 0 })), walker = on(2, 9, { clip: 'stand', was: 'stand', x: 2 }); for (let i = 0; i < 20; i++) P.feet.step(1 / 60, [...lean, walker], me); assert.ok(lean.every((q) => q.shrink > .1), 'nobody leans away'); assert.ok(walker.feet, 'nobody sets the feet of whoever stands behind them');
});

test('the hands of broad people lie on their thighs', async () => {
  const { perch } = await import('../src/life/perch.js'), deep = cast.map((c) => { const p = who('sit', { build: 'heavy', body: [1, 1.2], phase: .6 }); return hands(c, p, { perch: perch(p, [], () => 0) })[1]; }); say('broad', 'into a thigh', cm(mid(deep)), cm(max(...deep))); assert.ok(mid(deep) < .01, `usually ${cm(mid(deep))} cm in a thigh`);
});

// between the thighs of a broad person and a table there is no room for hands: 79 points of them were inside the wood
test('at a table the hands are on it and not in it', async () => {
  const { perch } = await import('../src/life/perch.js'); for (const [high, table, edge] of [[.47, .75, .24], [.725, 1.055, .32]]) for (const clip of ['sit', 'sitTalk', 'sitPhone']) { const lows = []; for (const c of all_.filter((c, i) => i % 6 === 0 || c.person.name === 'ferry')) for (const [build, by, height] of [['', 1, .9], ['heavy', 1.3, 1.04]]) for (const phase of [.1, .35, .6, .85]) {
    const p = who(clip, { build, body: [1, by], height, phase, z: high - .47, high, on: { high, back: .195, table } }); let low = 9; for (const [f, y, j] of skin(c, p, { perch: perch(p) })) if (HANDS.has(j) && f > edge) low = min(low, y + p.z - table); if (low < 9) lows.push(low); assert.ok(low > 0, `${c.person.name} ${build}, ${clip} at ${phase}: a hand is ${cm(-low)} cm below the top of the table`); } assert.ok(lows.length); say('table', table, clip, 'hands over it', cm(min(...lows)), cm(max(...lows))); assert.ok(mid(lows) < .04, `${clip}: usually ${cm(mid(lows))} cm over the table`); }
});

test('what is measured on a body is kept for a few widths, not for everybody who comes by', async () => {
  const { perch } = await import('../src/life/perch.js'), c = cast[0]; c.R.flesh?.clear(); for (let i = 0; i < 300; i++) { const p = who('sit', { n: i, build: 'heavy', body: [1, 1.08 + .24 * i / 300, 1, .97 + .06 * (i * .618 % 1)] }); pose(out, 0, { person: c.person, perch: perch(p, [], () => 0) }, p, 1, c.motion, 1, { shape: c.mesh }); } say('measured', c.R.flesh.size); assert.ok(c.R.flesh.size > 0 && c.R.flesh.size < 25, `${c.R.flesh.size} entries for 300 people`);
});

test('whoever is put on a seat in a room knows which one it is', async () => {
  const { Insides } = await import('../src/world/inside.js'), { Rooms } = await import('../src/world/rooms.js'), seat = { key: 'a', high: .58, back: .2, table: .75, a: 0 }, spec = { k: 0, u: 0, v: 0, q: 0, way: 0, seat: 0, high: .58, clip: 'sit' };
  for (const [Kind, r] of [[Insides, { folk: [], b: { people: [spec], seats: [seat], levels: [0], H: { a: 0 }, at: () => [0, 0] } }], [Rooms, { folk: [], room: { people: [spec], seats: [seat], f: { z: 0 }, map: () => [0, 0], heading: () => 0 } }]]) { const me = Object.assign(Object.create(Kind.prototype), { crowd: () => ({ people: { near: [1], list: [], settled: (s, x, y, z) => ({ z }) } }), camera: { position: { x: 0, y: 1.5, z: 0 } }, seats: { on: null } }); me.host(r, { hour: 12 }); assert.equal(r.folk.length, 1, Kind.name); assert.equal(r.folk[0].on, seat, `${Kind.name}: nobody says which seat`); assert.equal(r.folk[0].key, 'a'); }
});

test('whoever is broad or wears a pack moves forward on a chair, and leans against its back', async () => {
  const { perch } = await import('../src/life/perch.js'); let least = 9; for (const c of cast) for (const [build, by] of [['', 1], ['heavy', 1.12], ['heavy', 1.2]]) for (const height of [.9, 1.05]) { const p = who('sit', { build, body: [1, by], height, high: .47, on: { back: .195 } }); let gap = 9; for (const [f, y, j] of skin(c, p, { perch: perch(p) })) if (j < 4 && y > .57 && y < .89) gap = min(gap, f + .195); least = min(least, gap); assert.ok(gap > -.035, `${c.person.name} ${build} ${by}: ${cm(-gap)} cm in the back of the chair`); } say('chair', 'least room behind', cm(least));
});

test('whoever sits or lies on the ground touches it and doesn\'t sink in', () => {
  for (const clip of ['floor', 'floorTalk', 'picnic', 'picnicLaugh', 'picnicProp', 'sandSit', 'sandKnees', 'sunbathe', 'sunbatheKnee', 'book']) { const all = []; for (const c of easy) { let low = 9; for (const [, y, j] of skin(c, who(clip), {})) if (HIPS.has(j) || j < 3) low = min(low, y); all.push(low); assert.ok(low > -.035 && low < .045, `${c.person.name}, ${clip}: ${cm(low)} cm above the ground`); } say(clip, cm(min(...all)), cm(mid(all)), cm(max(...all))); }
});

test('the simple figures of phones and of the distance sit as well', async () => {
  await unpack(); const g = body(0), X = g.attributes.position, B = g.attributes.aBone, W = g.attributes.aPart;
  const measure = (m, h, z, high, rest = [], set = 0) => { const low = new Array(5).fill(9); let sole = 9, gap = 9; for (let i = 0; i < X.count; i++) { if (W.getX(i)) continue; const share = B.getZ(i), y = [0, 0]; for (const [b, w] of [[B.getX(i), 1 - share], [B.getY(i), share]]) if (w) { const o = b * 12; for (const [e, r] of [[0, 0], [1, 4]]) y[e] += w * (m[o + r] * X.getX(i) + m[o + r + 1] * X.getY(i) + m[o + r + 2] * X.getZ(i) + m[o + r + 3]); } const b = share > .5 ? B.getY(i) : B.getX(i), k = floor((y[0] * h + .06) / .04), up = y[1] * h + z; if ((b < 2 || b === 11 || b === 14) && k >= 0 && k < 5) low[k] = min(low[k], up - high); if (b === 13 || b === 16) sole = min(sole, up); if (b < 4) for (const [at, x] of rest) if (abs(up - at) < .03) gap = min(gap, y[0] * h - set - x); } return [mid(low), sole, gap]; };
  const flat = (clip) => bones(CLIPS[clip].pose(.1)).flatMap(({ r, p }, i) => { const j = JOINT[i]; return [0, 1, 2].flatMap((k) => [r[k * 3], r[k * 3 + 1], r[k * 3 + 2], p[k] - r[k * 3] * j[0] - r[k * 3 + 1] * j[1] - r[k * 3 + 2] * j[2]]); });
  for (const clip of ['sit', 'sitTalk', 'sitPhone', 'sitBack', 'sitBackTalk', 'sitBackPhone', 'sitForward']) { const [on, sole] = measure(flat(clip), 1, 0, .47); say('simple', clip, cm(on), cm(sole)); assert.ok(abs(on) < .02 && abs(sole) < .02, `${clip}: ${cm(on)} cm above the seat, soles at ${cm(sole)} cm`); }
  for (const kind in SEATS) for (const height of [.88, 1, 1.07]) for (const r of SEATS[kind][2] ? [.5, .8, .95] : [.5]) { const b = list(kind), { P, p } = put(b, height, r), rest = b.log ? [] : [.55, .62, .69, .76].map((y) => [y, back(KINDS[kind][0], y)]); P.frame = 1; P.feet.step(1 / 60, [p]); assert.ok(p.live, 'nobody sets their feet'); const [on, sole, gap] = measure(p.live, height, p.z, b.high, rest, p.set); say('simple', KINDS[kind][0], height, p.clip, cm(on), cm(sole), b.log ? '' : cm(gap)); if (!b.log) assert.ok(gap > -.02 && (gap < .04 || !/^sitBack/.test(p.clip)), `${KINDS[kind][0]}, ${height}, ${p.clip}: ${cm(gap)} cm from the back`); assert.ok(abs(on) < .025, `${KINDS[kind][0]}, ${height}: ${cm(on)} cm above the seat`); assert.ok(sole > -.02 && sole < (b.log ? .17 : .04), `${KINDS[kind][0]}, ${height}: soles at ${cm(sole)} cm`); }
  // and they stay as they are when you walk up to them, also in a crowd: at 34 m they dropped by 14 cm, with paving 15 cm higher before the bench
  for (const [height, crowd] of [[.88, 1], [1.04, 1], [.88, 40]]) { const at = [33.9, 34.1, 90].map((d) => { const b = list(0), { P, p } = put(b, height); P.frame = 1; P.terrain = { surface: (x) => (x > .31 ? .15 : 0) }; p.d = d; const all = [...Array.from({ length: crowd - 1 }, () => ({ ...p, d: 20, perch: undefined })), p]; P.feet.step(1 / 60, all); assert.ok(p.live, `${d} m away nobody sets their feet`); return measure(p.live, height, p.z, b.high); }); say('simple', height, crowd, at.map((a) => a.map(cm).join(' ')).join(' | ')); for (const [on, sole] of at) assert.ok(abs(on) < .025 && abs(sole - .15) < .02, `${height}: ${cm(on)} cm above the seat, soles at ${cm(sole)} cm on paving of 15 cm`); }
});
