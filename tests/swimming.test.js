// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Swimming on the real shore: walk in from every beach, swim, and walk out again; out of the water at docks; no quay lets you through,
// nobody gets stuck, the view stays above the water and calm, and the way back always ends on dry land.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
globalThis.matchMedia ||= () => ({ matches: false });
import { around, man } from './world.js'; import { parse } from '../src/city/format.js';
import { Rider } from '../src/play/rider.js'; import { Swim, SOLES } from '../src/play/swim.js'; import { dry, stands } from '../src/play/resume.js'; import { beaches } from '../src/world/beach.js'; import { Shore } from '../src/world/shore.js'; import { sea, settle } from '../src/world/swell.js'; import { deck, float, Shape, tide } from '../src/world/decks.js'; import { Rafts } from '../src/world/heave.js'; import { raft } from '../src/world/shoreside.js'; import { stroke } from '../src/world/swimmer.js';

const surf = (() => { const b = gunzipSync(readFileSync(new URL('../public/data/vancouver/beaches.bin', import.meta.url))); return beaches(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); })();
const { hypot, cos, sin, atan2, abs, max, min } = Math, DT = 1 / 60, KEYS = { go: 0, turn: 0, sharp: 0, fast: false, hop: false }, SPOTS = { 'English Bay': [-1650, 250], 'Kitsilano Beach': [-2403, -1000], 'Sunset Beach': [-1330, -590], 'Second Beach': [-2137, 1050], 'Third Beach': [-2615, 2130] };
const near = Object.values(SPOTS).concat([[-1418, 1254], [150, -1300], [-2700, -1215], [-2220, 1190], [-300, 900]]);
const W = await around((x, y, S) => near.some(([u, v]) => u > x - 260 && u < x + S + 260 && v > y - 260 && v < y + S + 260), ['beach-pools', 'second-beach-pool']); W.sky.surf = surf; const shore = new Shore(W.sky.sea); shore.chart(surf); settle(W.sky);
const rider = (x, y, o) => { const r = new Rider(W.city, W.T); r.sky = W.sky; r.walk = true; r.refuge = (x, y) => { const n = dry(r, W.streets, x, y); return n && [n.x, n.y, n.a]; }; r.swim = new Swim(r, o); r.place(x, y); r.pace = 6; return r; };
const run = (r, s, keys, each) => { for (let t = 0; t < s; t += DT) { sea.t += DT; shore.update(sea.t, r.x, r.y, sea.rough); r.update(DT, { ...KEYS, ...(typeof keys === 'function' ? keys(t) : keys) }); assert.ok(!r.lost, `put back at ${r.x.toFixed(0)}, ${r.y.toFixed(0)}`); if (each?.(t)) return t; } return s; };

for (const [name, [x, y]] of Object.entries(SPOTS)) test(`${name}: wade in, swim, and walk out again`, () => {
  // from the nearest path straight to the nearest open water
  const at = rider(x, y), n = dry(at, W.streets, x, y); assert.ok(n); let best = null; for (let a = 0; a < 6.28; a += .1) for (let d = 5; d < 200; d += 3) { const u = n.x + cos(a) * d, v = n.y + sin(a) * d; if (W.sky.water(u, v) !== null && at.swim.level(u, v) !== null && at.swim.bed(u, v, W.sky.sea) < W.sky.sea - 1) { if (!best || d < best[1]) best = [a, d]; break; } } assert.ok(best, 'no water');
  let done = null; for (const o of [0, .15, -.15, .3, -.3, .5, -.5]) {
    const r = rider(n.x, n.y); r.a = best[0] + o; let last = r.z, step = 0, wade = 0; const t = run(r, 150, { go: 1 }, () => { step = max(step, abs(r.z - last)); last = r.z; if (r.swim.on && !r.swim.afloat) wade += DT; return r.swim.afloat; }); if (t >= 150 || wade < 2) continue;      // off a rock
    assert.ok(step < .2, `a step of ${step}`); run(r, 12, { go: 1 }); assert.ok(r.swim.afloat); r.a += Math.PI; const out = run(r, 150, { go: 1 }, () => !r.swims && r.z > W.sky.sea + .6); if (out < 150) { done = { t, out }; break; }
  } assert.ok(done, 'found no way in and out again');
});

test('the eyes stay above the water and move calmly, in a storm too, and with a steady camera even less', () => {
  const was = sea.rough; for (const rough of [.6, 1, 2.6]) for (const steady of [false, true]) for (const [x, y] of [[-1800, 60], [-1680, 215], [-2430, -960]]) {
    sea.rough = rough; const r = rider(-1650, 250, { steady: () => steady }); r.x = x; r.y = y; r.z = W.sky.sea - 1; r.swim.start(); run(r, 4, {}); if (!r.swim.afloat) continue; let low = 9, v = 0, a = 0, z = r.z, vz = 0; run(r, 60, (t) => ({ go: t > 40 ? 1 : 0 }), (t) => { if (!r.swim.afloat) return true; const e = r.z + SOLES, h = r.swim.wave(r.x, r.y, r.swim.w), n = (r.z - z) / DT; low = min(low, e - r.swim.w - h); v = max(v, abs(n)); if (t > .1) a = max(a, abs(n - vz) / DT); vz = n; z = r.z; });
    if (process.env.TABLE) console.log({ x, rough, steady, low, v, a }); assert.ok(low > .11, `${low} m above the water`); assert.ok(v < .75, `${v} m/s`); assert.ok(a < 3.2, `${a} m/s²`);
  } sea.rough = was;
});

test('falling off a quay: a splash, up again, and no wall lets you through', () => {
  let n = 0; const seen = []; for (const [x, y] of [[150, -1300], [-300, 900]]) for (let i = 0; i < 40; i++) {
    const a = i * 2.4, u = x + cos(a) * i * 5, v = y + sin(a) * i * 5; if (W.sky.water(u, v) === null) continue; const r = rider(u, v); r.z = W.sky.sea + 4; r.air = true; r.a = a * 3; const t = run(r, 3, {}, () => r.swims); if (!r.swims) continue; n++; assert.ok(t < 1.5); let low = 9; run(r, 1.5, {}, () => { low = min(low, r.z + SOLES - r.swim.w); }); assert.ok(low > .1, `${low}`);
    let was = [r.x, r.y], still = 0; run(r, 60, (t) => ({ go: 1, turn: sin(t + i) * .3 }), (t) => { if (Math.random() < .003) r.a += 2; if (!r.swims) return true; const g = W.T.surface(r.x, r.y, r.swim.w + .9); if (g > r.swim.w + .3) seen.push([r.x, r.y, g]); return false; });
  } assert.ok(n > 25, `${n} falls`); assert.equal(seen.length, 0, JSON.stringify(seen.slice(0, 4)));
});

test('climb out at a dock, and never through a wall or onto a high quay', () => {
  let out = 0, tried = 0; for (const [x, y] of [[150, -1300], [-300, 900]]) for (let i = 0; i < 300; i++) {
    const a = i * 2.4, d = i * .9, u = x + cos(a) * d, v = y + sin(a) * d; if (W.sky.water(u, v) === null || W.T.surface(u, v, 1.2) > -1) continue; const r = rider(u, v); r.z = W.sky.sea - 1; r.a = a; r.swim.start(); run(r, 1, {}); for (let k = 0; k < 8 && r.swim.on; k++) { r.a = k * .785; if (!r.swim.climb()) continue; tried++; const { to } = r.swim.rise; assert.ok(to.z < r.swim.w + 1.35); run(r, 1.2, {}); assert.ok(!r.swims && abs(r.z - to.z) < .1, `${r.z} instead of ${to.z}`); run(r, 1, {}); assert.ok(!r.swims && !r.air && abs(r.z - to.z) < .3, `fell off again at ${r.x}, ${r.y}`); out++; }
  } assert.ok(out > 5, `${out} of ${tried}`);
});

test('a swimming raft out in the bay: up onto it, over the waves with it, and off again into the water', () => {
  tide(); const e = new Float32Array(32), rafts = new Rafts({ n: 1, m: { instanceMatrix: { array: e } } }, surf), shape = new Shape(raft), [x, y] = [-1684, 222]; shape.work(); e[12] = x; e[14] = -y; rafts.set([{ x, y, a: .9, l: 13, w: 6 }]); const list = rafts.list, on = float({ near: (u, v, reach, see) => { if (hypot(u - x, v - y) < reach + 13) see(list[0].solid, shape, 'raft'); } }); let ups = 0, offs = 0;
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * 6.283, r = rider(-1650, 250); r.x = x + cos(a) * 11; r.y = y + sin(a) * 11; r.z = W.sky.sea - 1; r.a = a + Math.PI; r.swim.start(); const go = (s, keys, each) => run(r, s, keys, (t) => { rafts.update(sea.t); return each?.(t); }); go(20, { go: 1 }, () => r.swim.ledge); assert.ok(r.swim.on, 'swam through it'); if (!r.swim.climb()) continue; ups++; go(6, {}); assert.ok(!r.swims && deck(r.x, r.y, r.z + .5) > W.sky.sea + .2 && abs(r.z - deck(r.x, r.y, r.z + .5)) < .1, `not on it: ${r.z}`); go(20, { go: 1 }, () => r.swims); offs += r.swims;      // some walk into the slide
  } assert.ok(ups >= 8 && offs >= 5, `${ups} up and ${offs} off, of 12`); on.near = () => {};
});

test('the end of the map turns you round softly', () => { const e = man.extent, r = rider(-1650, 250); r.x = e[0] + 60; r.y = 0; assert.ok(W.sky.water(r.x, r.y) !== null); r.z = W.sky.sea - 1; r.swim.start(); r.a = Math.PI; r.pace = 40; run(r, 60, { go: 1 }); assert.ok(r.x > e[0] + 12.5, `${r.x - e[0]} m from the end`); assert.ok(r.swim.far); });

test('the pools: you swim where they are deep', () => { const r = rider(-2660, -1220); run(r, 1, {}); assert.ok(r.swims, 'Kits pool'); assert.ok(abs(r.swim.w - 2.5) < .01); const q = rider(-2230, 1185); run(q, 1, {}); assert.ok(q.swims, 'Second Beach pool'); });

test('wheels roll through a hand of water, and deeper they stay behind', () => {
  const n = rider(-1650, 250), at = dry(n, W.streets, -1650, 250), r = rider(at.x, at.y); r.walk = false; r.a = atan2(60 - at.y, -1800 - at.x); r.v = 6; const t = run(r, 90, { go: 1 }, () => r.swims); assert.ok(t < 90 && r.walk && r.swim.had); assert.ok(r.good && stands(r, r.good[0], r.good[1], r.good[3]));
});

test('the key brings you to the sand of a beach close by, or to where you came from', () => {
  for (const [name, [x, y]] of Object.entries(SPOTS)) { const r = rider(x, y), n = dry(r, W.streets, x, y); r.good = null; let at = null; for (let d = 6; d < 200 && !at; d += 4) for (let a = 0; a < 6.28 && !at; a += .2) { const u = n.x + cos(a) * d, v = n.y + sin(a) * d; if (W.sky.water(u, v) !== null && r.swim.bed(u, v, W.sky.sea) < W.sky.sea - 1) at = [u, v]; } r.x = at[0]; r.y = at[1]; r.z = W.sky.sea - 1; r.swim.start(); r.good = null; const to = r.swim.ashore((x, y) => dry(r, W.streets, x, y)); assert.ok(to, name); const back = () => rider(to.x, to.y); const q = back(); run(q, 2, {}); assert.ok(!q.swims, `${name}: wet again`); assert.ok(hypot(to.x - r.x, to.y - r.y) < 130, `${name}: ${hypot(to.x - r.x, to.y - r.y)} m`); }
});

test('from every place in the water there is dry land to go back to', () => { const r = rider(-1650, 250), e = man.extent; let n = 0; for (let x = e[0] + 100; x < e[2]; x += 700) for (let y = e[1] + 100; y < e[3]; y += 700) { if (W.sky.water(x, y) === null) continue; n++; const d = dry(r, W.streets, x, y); assert.ok(d && W.sky.water(d.x, d.y) === null, `${x}, ${y}`); } assert.ok(n > 20); });

test('the strokes run round without a jump, and within an arm\'s length', () => { for (const l of ['BREAST', 'CRAWL', 'REST']) { let was = stroke.along(stroke[l], .999, []).slice(); for (let t = 0; t < 1; t += .001) { const p = stroke.along(stroke[l], t, []).slice(); p.forEach((v, i) => assert.ok(abs(v - was[i]) < .03, `${l} ${t} ${i}`)); assert.ok(hypot(p[0] - .07, p[1] - .185, p[2]) < .72, `${l} ${t}`); was = p; } } });

test('put somewhere else, you stand still, whatever pace you had', () => { const r = rider(-1650, 250); run(r, 1, { go: 1 }); assert.ok(hypot(r.wx, r.wy) > .5); r.place(-1650, 250); assert.equal(hypot(r.v, r.wx, r.wy), 0); });

test('no slit opens between a beach and the land behind it', () => {
  const slits = []; for (const [name, [x, y]] of Object.entries(SPOTS)) for (let v = y - 230; v < y + 230; v += .7) for (let u = x - 230; u < x + 230; u += .7) {
    if (W.sky.water(u, v) === null || W.city.shore(u, v) !== null) continue; const h = (a, b) => W.sky.water(u + a, v + b) === null ? W.T.surface(u + a, v + b, 9) : -9;
    if ((Math.min(h(.9, 0), h(-.9, 0)) > W.sky.sea + 1 || Math.min(h(0, .9), h(0, -.9)) > W.sky.sea + 1)) slits.push(`${name} ${u.toFixed(0)}, ${v.toFixed(0)}`);
  } assert.deepEqual(slits.slice(0, 20), [], `${slits.length} spots of water between sand and land`);
});
