// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Terrain } from '../src/city/terrain.js'; import { Crags } from '../src/city/profile.js'; import { Joints } from '../src/city/joints.js'; import { Patches, levels } from '../src/city/patches.js';

const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
const send = globalThis.postMessage; globalThis.postMessage = () => {}; const { lay } = await import('../src/city/tile.worker.js'), T = new Terrain(raw('terrain.bin'), man.extent); await globalThis.onmessage({ data: { init: { terrain: T.parts(), extent: man.extent, sea: man.seaLevel, own: man.ownDecks } } }); globalThis.postMessage = send;
const drawn = (g, only = () => true) => { const p = new Patches(); for (let q = 0; q < g.idx.length; q += 3) if (g.nor[g.idx[q] * 4 + 1] > 0 && only(g.mat[g.idx[q] * 4])) p.add(...[0, 1, 2].map((e) => { const k = g.idx[q + e] * 3; return [g.pos[k], -g.pos[k + 2], g.pos[k + 1]]; }), true); return (x, y) => Math.max(-Infinity, ...levels(p, x, y)); };

test('a road that comes on to a bridge meets it, for the eye, for feet and for wheels: at an underpass the land falls away in front of the deck', () => {
  // a place on the edge of the bridge, and the way out of it
  for (const [id, x, y, u, v] of [['3_8', -1140.57, 1164.08, -0.71, 0.71], ['3_17', -1336.22, 4757.45, 0.98, -0.21], ['4_2', -620.79, -937.67, 0.71, -0.71], ['1_8', -1980.01, 1102.98, -0.37, 0.93], ['4_17', -845.77, 4721.17, -0.71, 0.71], ['2_12', -1577.26, 2957.92, -0.49, 0.87], ['2_2', -1696.71, -1263.43, -0.71, -0.71]]) {
    const d = raw(`tiles/${id}.bin`), { x: ox, y: oy } = d.meta, at = drawn(lay(d, true).ground); T.crags = new Crags(); T.crags.add(ox, oy, d.crag); T.joints = new Joints(); T.joints.add(ox, oy, d.joints);
    const deck = T.deck(x, y), land = at(x + u * .15 - ox, y + v * .15 - oy); assert.ok(Math.abs(land - deck) < .06, `${id}: the road lies at ${land.toFixed(2)}, the bridge at ${deck.toFixed(2)}, at ${x}, ${y}`);
    // a walk is drawn a curb higher than the land that feet are asked for here
    for (let r = .15; r < 8; r += .25) { const X = x + u * r, Y = y + v * r, z = at(X - ox, Y - oy); if (T.rideable(X, Y)) continue; const w = T.surface(X, Y, z + .2); assert.ok(z - w > -.05 && z - w < .21, `${id}: drawn at ${z.toFixed(2)}, feet at ${w.toFixed(2)}, ${r} m out`); }
  }
});
// Quays, rides and stairs are checked on the land of tools/rock.mjs. Without what the bridges change it lay up to half a metre beside what people walk on
test('the checks of the whole city ask the same land as the game, whatever they ask first', async () => {
  const { landOf } = await import('../tools/rock.mjs'), L = landOf(raw('terrain.bin'), man, base); let n = 0;
  for (const [x, y] of [[1077.5, -1393], [-1577.72, 2958.25939], [-1140.57, 1164.08], [-845.77, 4721.17]]) {
    const id = [x, y].map((v, k) => Math.floor((v - man.grid[k]) / man.tile)).join('_'), d = raw(`tiles/${id}.bin`), { x: ox, y: oy } = d.meta; lay(d, false); T.crags = new Crags(); T.crags.add(ox, oy, d.crag); T.joints = new Joints(); const bare = [];
    for (let i = -12; i <= 12; i += .75) for (let j = -12; j <= 12; j += .75) if (Math.floor((x + i - man.grid[0]) / man.tile) + '_' + Math.floor((y + j - man.grid[1]) / man.tile) === id) bare.push([x + i, y + j, T.level(x + i, y + j)]);
    T.joints.add(ox, oy, d.joints); for (const [a, b, was] of bare) { const z = T.level(a, b); assert.ok(Math.abs(L.level(a, b) - z) < 1e-9, `${L.level(a, b)} instead of ${z} at ${a}, ${b}`); assert.equal(L.falls(a, b, 1, .06), T.falls(a, b, 1, .06)); n += +(Math.abs(z - was) > .05); }
  }
  assert.ok(n > 100, `the bridges matter at ${n} of these places`);
});

// the land with and without what the bridges of a tile change
function around(id) { const d = raw(`tiles/${id}.bin`), { x: ox, y: oy } = d.meta, g = lay(d, true).ground, at = drawn(g, (m) => m !== 17), deck = drawn(g, (m) => m === 17); T.crags = new Crags(); T.crags.add(ox, oy, d.crag); const j = new Joints(), own = (x, y) => { T.joints = null; const z = T.level(x, y); T.joints = j; return z; }; j.add(ox, oy, d.joints); T.joints = j; return { own, z: (x, y) => T.level(x, y), drawn: (x, y) => at(x - ox, y - oy), floor: (x, y) => deck(x - ox, y - oy), x: ox, y: oy, j }; }
test('the land never jumps between two places a hair apart: near Expo Boulevard feet fell 31 cm where nothing is seen', () => {
  for (const id of ['7_2', '3_17', '3_11']) { const l = around(id); for (const k of l.j.cells.keys()) { const u = Math.floor((k + 32768) / 65536), x = l.x + u * 8, y = l.y + (k - u * 65536) * 8; for (let t = .1; t < 8; t += .2) for (const [a, b, c, d] of [[x, y + t, 1e-4, 0], [x + t, y, 0, 1e-4]]) { const e = Math.abs(l.z(a + c, b + d) - l.z(a - c, b - d)); assert.ok(e < .005, `${id}: ${e.toFixed(2)} m at ${a}, ${b}`); } } }
  const l = around('7_2'); assert.ok(Math.abs(l.z(439.9999, -1023) - l.z(440.0001, -1023)) < .001);
});
test('no road gets a bump where the reach of one point ends: on the way to the Second Narrows it was 20 cm high', () => { const l = around('4_0'); for (let y = -1994; y < -1988; y += .25) assert.ok(Math.abs(l.z(-814.75, y + .25) - l.z(-814.75, y)) < .02, `${y}`); });
test('a wrong height at the corner of a deck does not pull the path down with it: near Stanley Park Drive it fell 71 cm', () => { const l = around('2_12'); for (let y = 2970.54; y < 2975; y += .25) { const e = l.drawn(-1566.69, y + .25) - l.drawn(-1566.69, y); assert.ok(Math.abs(e) < .09, `${e.toFixed(2)} m at ${y}`); } });
test('where the height of a deck steps up beside a corner the land meets both sides: an alley stood 29 cm above the bridge', () => { const l = around('7_13'); for (const [x, y] of [[506.63, 3287.15], [506.766, 3287.388], [507, 3287.78], [507.25, 3288.2]]) { const e = l.drawn(x - .034, y + .02) - l.floor(x + .034, y - .02); assert.ok(Math.abs(e) < .18, `${e.toFixed(2)} m at ${x}, ${y}`); } });
test('beside a bridge a steep path gets no steeper by much: near Stanley Park Drive feet fell 44 cm within 25 cm', () => { const l = around('2_12'); for (let x = -1490; x < -1487; x += .25) for (const y of [3046.5, 3047, 3047.5]) { const f = (q) => q(x, y) - q(x + .25, y); assert.ok(f(l.z) < f(l.own) + .12, `${f(l.z).toFixed(2)} instead of ${f(l.own).toFixed(2)} m at ${x}, ${y}`); } });
test('a path that runs far below a bridge stays where it is: beside Pipeline Road it rose 13 cm', () => { const l = around('3_11'); for (let y = 2427; y < 2434; y += .5) for (const x of [-1155.5, -1154.5, -1153.5]) assert.ok(Math.abs(l.z(x, y) - l.own(x, y)) < .002, `${x}, ${y}`); });
test('on the side of a tile the land stays as it was, since the next one does not know of the bridge', () => {
  const list = Int16Array.of(100, 10000, 300, 0, 0, 100, 10050, 300, 0, 0), j = new Joints(); j.add(0, 0, list); assert.ok(Math.abs(j.at(3.5, 200.5, 0) - .25) < .06); for (const y of [195, 200, 200.5, 204]) { assert.ok(Math.abs(j.at(0, y, 0)) < 1e-9); assert.equal(j.at(-.5, y, 0), 0); }
  const count = () => [...j.cells.values()].flat().length, n = count(); j.add(0, 0, list); assert.equal(count(), n, 'a tile that comes again counts once');
});
test('leaving out the parts that no change reaches gives the same heights, also in tiles before the first one', () => {
  const list = Int16Array.from([[60, 90, .4, .7, 5], [61, 90, 0, .7, 5], [150.02, 203.98, -.3, 2, 4], [12, 4, .85, -2, 6], [396, 398, .06, 1, 5]].flatMap(([x, y, up, a, own]) => [x * 50, y * 50, up * 1000, a * 1000, own * 50])), a = new Joints(), b = new Joints(); for (const j of [a, b]) { j.add(400, 0, list); j.add(0, -400, list); } for (const l of b.cells.values()) l.near = 65535;
  let moved = 0, spared = 0; for (const l of a.cells.values()) if (l.near !== 65535) spared++; for (const [X, Y] of [[400, 0], [0, -400]]) for (let x = 0; x < 400; x += .49) for (let y = 0; y < 400; y += 1.003) { const z = b.at(X + x, Y + y, 5); if (z) moved++; if (a.at(X + x, Y + y, 5) !== z) assert.fail(`${X + x}, ${Y + y}`); } assert.ok(moved > 500 && spared > 50, `${moved}, ${spared}`);
});
test('beside a ramp or a wall the land stays where it is', () => { const j = new Joints(); j.add(0, 0, Int16Array.of(10000, 10000, 0, 0, 0)); assert.equal(j.at(201, 200, 0), 0); });
