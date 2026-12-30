// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two tiles meet in one line, and each is built by a thread that knows only its own file. Whatever stands on that line has to come out the same on both sides,
// or the ground is torn open there: by the marina at Coal Harbour a split of 46 cm ran through lawn, paving and bike path.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { bankOf, coarse, flatter, unpack } from '../src/city/coarse.js'; import { Crags } from '../src/city/profile.js'; import { Joints } from '../src/city/joints.js'; import { Terrain } from '../src/city/terrain.js'; import { Land } from '../src/city/land.js'; import { ramps } from '../src/city/seams.js'; import { Solid } from '../src/world/solid.js'; import { pack } from '../tools/distant-pack.mjs';

// Four made-up tiles round 400, 400, cut from one sheet with a height per metre, as pipeline/09_pack.py does it. `has` says where the sheet holds any
const N = 401, high = (i, j) => 2300 + (i * 37 + j * 91) % 900, TILES = [[0, 0], [400, 0], [0, 400], [400, 400]];
const load = (has, tiles) => { const c = new Crags(); for (const [x, y] of tiles) { const d = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0, a = 0; i < N; i++) { const h = has(x + i, y + j) ? high(x + i, y + j) : 0; d[j * N + i] = h - a & 65535; a = h; } c.add(x, y, d); } return c; };
// Asks along x = 400 and y = 400: every tile that touches a place, alone, and all of them in either order. Gives how many places have a height
function agree(has) {
  const orders = [TILES, TILES.toReversed(), [TILES[2], TILES[0], TILES[3], TILES[1]]].map((o) => load(has, o)), own = TILES.map((t) => load(has, [t])); let n = 0;
  for (let t = 0; t <= 800; t += .25) for (const [x, y] of [[400, t], [t, 400]]) {
    const a = Math.floor(t), f = t - a, p = x === 400 ? [[400, a], [400, a + 1]] : [[a, 400], [a + 1, 400]], known = has(...p[0]) && (!f || has(...p[1])), z = known ? (high(...p[0]) * (1 - f) + (f ? high(...p[1]) * f : 0)) / 100 - 20 : null; if (known) n++;
    const say = (c, who) => { const got = c.at(x, y); assert.ok(z === null ? got === null : got !== null && Math.abs(got - z) < 1e-9, `${who} at ${x}, ${y}: ${got}, not ${z}`); };
    TILES.forEach(([u, v], k) => { if (x >= u && x <= u + 400 && y >= v && y <= v + 400) say(own[k], `tile ${u}, ${v} alone`); }); orders.forEach((c, k) => say(c, `order ${k}`));
  }
  return n;
}

test('rock that goes on across the side of a tile has one height there, whichever tile is asked and in whatever order they came', () => {
  assert.equal(agree((i, j) => i > 380 && i < 420 && j > 100 && j < 121), 77);
});
test('at a corner all four tiles give the same height', () => {
  assert.equal(agree((i, j) => Math.abs(i - 400) < 7 && Math.abs(j - 400) < 7), 2 * 49);
  assert.equal(agree((i, j) => i >= 400 && i < 407 && j >= 400 && j < 407), 2 * 25);      // only one of the four has a whole cell
});
test('where only one side has a whole cell, or neither has, both still say the same', () => {
  assert.equal(agree((i, j) => i >= 400 && i < 408 && j > 200 && j < 211), 37);
  assert.equal(agree((i, j) => i <= 400 && i > 392 && j > 200 && j < 211), 37);
  assert.equal(agree((i, j) => i === 400 && (j === 90 || j > 200 && j < 211 && j !== 206)), 1 + 17 + 13);
});
test('beside the side of a tile nothing changes: there a whole cell is needed as before', () => {
  const c = load((i, j) => i >= 400 && i < 408 && j > 200 && j < 211, TILES); assert.equal(c.at(399.99, 205), null); assert.ok(c.at(400.01, 205) !== null); assert.equal(c.at(403, 210.5), null);
});

// The same made-up tiles as land, over a level grid at 5 m
const LEVEL = 2500, over = (crags) => Object.assign(Object.create(Land.prototype), { w: 210, h: 210, cell: 4, extent: [-20, -20, 820, 820], cm: new Uint16Array(210 * 210).fill(LEVEL), crags, path: null });
test('where rock ends it goes over into the ground around it without a step, and on both sides of a border alike', () => {
  const has = (i, j) => i >= 400 && i < 408 && j > 200 && j < 211, whole = over(load(has, TILES)), own = TILES.map((t) => over(load(has, [t]))), at = (i, j) => (has(i, j) ? high(i, j) : LEVEL) / 100 - 20;
  for (let y = 199.5; y < 212; y += .25) {
    const j = Math.floor(y), g = y - j, line = at(400, j) * (1 - g) + at(400, j + 1) * g; assert.ok(Math.abs(whole.level(400, y) - line) < 1e-9, `${whole.level(400, y)} at 400, ${y}, not ${line}`); assert.equal(own[0].level(400, y), own[1].level(400, y));
    for (const x of [399, 400, 407, 408]) for (const e of [-1e-7, 1e-7]) assert.ok(Math.abs(whole.level(x + e, y) - whole.level(x, y)) < 1e-5, `a step at ${x}, ${y}: ${whole.level(x + e, y)} beside ${whole.level(x, y)}`);
  }
  for (let x = 399.5; x < 409; x += .25) for (const y of [200, 201, 210, 211]) for (const e of [-1e-7, 1e-7]) assert.ok(Math.abs(whole.level(x, y + e) - whole.level(x, y)) < 1e-5, `a step at ${x}, ${y}`);
  assert.equal(whole.level(300, 300), 5);
});
test('beside rock whose heights are partly missing the ground follows the bend of the grid, so nobody steps up or down on flat land', () => {
  const has = (i, j) => i >= 397 && i < 409 && j > 200 && j < 211 && (i * 5 + j * 3) % 7 !== 0, bent = Uint16Array.from({ length: 210 * 210 }, (_, k) => LEVEL + (k % 210 % 3) * 60 + ((k / 210 | 0) % 4) * 35), whole = Object.assign(over(load(has, TILES)), { cm: bent }), own = TILES.map((t) => Object.assign(over(load(has, [t])), { cm: bent })); let most = 0;
  for (let i = 395; i < 411; i++) for (let j = 199; j < 213; j++) for (const s of [.25, .5, .75]) for (const [x, y, e, f] of [[i, j + s, 1e-7, 0], [i + s, j, 0, 1e-7]]) {
    const z = whole.level(x, y); for (const k of [-1, 1]) assert.ok(Math.abs(whole.level(x + e * k, y + f * k) - z) < 1e-5, `a step at ${x}, ${y}: ${whole.level(x + e * k, y + f * k)} beside ${z}`); if (x === 400) assert.equal(own[0].level(x, y), own[1].level(x, y));
    if (!has(i, j) && !has(e ? i : i + 1, e ? j + 1 : j)) assert.ok(Math.abs(z - whole.grid(x, y)) < 1e-9, `${z} at ${x}, ${y}, not ${whole.grid(x, y)}`); else most = Math.max(most, Math.abs(z - whole.grid(x, y)));
  }
  assert.ok(most > 1, 'no rock was asked');
});
test('the light falls on a slope of rock as if the tile went on, though the thread knows only its own half', () => {
  const c = new Crags(), d = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0, a = 0; i < N; i++) { const h = 3000 + i * 30 + j * 20; d[j * N + i] = h - a & 65535; a = h; } c.add(0, 0, d);
  const lean = bankOf(over(c), 0, 0), l = 1 / Math.hypot(.3, .2, 1); for (const [x, y] of [[200, 200], [400, 200], [0, 200], [200, 400], [399.7, 100], [400, 400], [0, 0]]) lean(x, y).forEach((v, k) => assert.ok(Math.abs(v - [-.3 * l, -.2 * l, l][k]) < 1e-6, `${lean(x, y)} at ${x}, ${y}`));
});

// The real city: the ground of two neighbours as it is drawn, exact, simpler and as the light copy for afar, worked out here or packed into a file while the game is built
const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
const PAVED = new Set([0, 26, 27, 28, 29, 30]), GROUND = new Set([...Array(12).keys(), 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
// what is drawn along a side of a tile, on the line or `deep` metres inside: [from, to, height, height, kerb]. The heights are without the kerb that everything but a street lies on
function along({ pos, nor, mat }, idx, side, deep) {
  const out = [], across = side < 2 ? (i) => pos[i * 3] : (i) => -pos[i * 3 + 2], on = side < 2 ? (i) => -pos[i * 3 + 2] : (i) => pos[i * 3], D = (i) => side % 2 ? 400 - across(i) : across(i);
  for (let q = 0; q < idx.length; q += 3) {
    const c = [idx[q], idx[q + 1], idx[q + 2]], d = c.map(D), m = mat[c[0] * 4], k = PAVED.has(m) ? 0 : .15; if (Math.min(...d) > deep || Math.max(...d) <= deep || !GROUND.has(m) || nor[c[0] * 4 + 1] <= 0) continue; const cut = [];
    for (let e = 0; e < 3; e++) { const w = (e + 1) % 3, a = c[e], b = c[w]; if (d[e] === deep) cut.push([on(a), pos[a * 3 + 1] - k]); else if (d[w] !== deep && d[e] < deep !== d[w] < deep) { const f = (deep - d[e]) / (d[w] - d[e]); cut.push([on(a) + (on(b) - on(a)) * f, pos[a * 3 + 1] + (pos[b * 3 + 1] - pos[a * 3 + 1]) * f - k]); } }
    if (cut.length > 1) { const [u, v] = cut.sort((p, r) => p[0] - r[0]); if (v[0] > u[0]) out.push([u[0], v[0], u[1], v[1], k]); }
  }
  return out;
}
const WEST = 0, EAST = 1, SOUTH = 2, NORTH = 3;
// of all that is drawn there the one nearest to height z, as [height, kerb]
const nearest = (E, t, z) => E.reduce((b, e) => { if (e[0] > t || e[1] < t) return b; const h = e[2] + (e[3] - e[2]) * (t - e[0]) / (e[1] - e[0]); return b === null || Math.abs(h - z) < Math.abs(b[0] - z) ? [h, e[4]] : b; }, null);
// How far, in metres, two sides may be apart, and the ground from the feet: on the line, and 10 cm inside, where an edge through a lawn may lie 6.5 cm too high. The light copy takes corners within 5 cm for one, 600 m away and more, and the lowest leaves some out, 1.5 km away, and may cut across others by 10 cm
const APART = { exact: .02, simpler: .02, light: .07, packed: .07, lowest: .15, 'packed lowest': .15 }, OFF = { ...APART, exact: .03, simpler: .03 }, INSIDE = { exact: .08, simpler: .14 };
test('both sides of a tile border are drawn as one line, however light each of them is, and people and wheels go where it is drawn', async () => {
  const T = Object.assign(new Terrain(raw('terrain.bin'), man.extent), { joints: new Joints() }), city = new Solid(man), send = globalThis.postMessage; T.step = (x, y) => city.step(x, y); globalThis.postMessage = () => {}; const { lay } = await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: T.parts(), extent: man.extent, sea: man.seaLevel, own: man.ownDecks } } }); const none = new Uint8Array(0); globalThis.postMessage = send;
  const known = new Map(), land = (id) => {
    if (known.has(id)) return known.get(id); const d = raw(`tiles/${id}.bin`), l = lay(d, true), g = l.ground, one = coarse({ ...g, idx: g.mid }), light = flatter(one); T.crags.add(d.meta.x, d.meta.y, d.crag); T.joints.add(d.meta.x, d.meta.y, d.joints);
    const { arrays, hubs } = pack(one, T, d.meta.x, d.meta.y), packed = flatter(unpack({ meta: { hubs }, froad: none, falley: none, fpier: none, frail: none, ...arrays }, T, d.meta.x, d.meta.y).light);
    city.tiles.set(id, { road: l.road, ramps: ramps(d.ramp) }); const o = { x: d.meta.x, y: d.meta.y, kinds: { exact: [g, g.idx], simpler: [g, g.mid], light: [light, light.idx], lowest: [light, light.mid], packed: [packed, packed.idx], 'packed lowest': [packed, packed.mid] } }; known.set(id, o); return o;
  };
  // the marina at Coal Harbour, the edge of Stanley Park, lawns that end at different places, a low wall beside a path, and rock that ends right behind the line
  for (const [p, q, a, b] of [['5_7', '6_7', EAST, WEST], ['3_8', '3_9', NORTH, SOUTH], ['5_15', '5_16', NORTH, SOUTH], ['6_2', '7_2', EAST, WEST], ['2_2', '3_2', EAST, WEST]]) {
    const P = land(p), Q = land(q), place = (t, e = 0) => a === EAST ? [Q.x + e, P.y + t] : [P.x + t, Q.y + e], lines = [[P, a], [Q, b]].map(([t, s]) => Object.entries(t.kinds).map(([k, one]) => [k, along(...one, s, 0)])); let n = 0; const gaps = {};
    // every 25 cm, and just before and after every bend of either: at a low wall a split can be 10 cm wide.
    const bends = new Set(lines.flat().flatMap(([, E]) => E.flatMap((e) => [e[0] + .001, e[1] - .001])));
    for (const t of [...Array.from({ length: 1600 }, (_, k) => .13 + k * .25), ...bends]) {
      const [x, y] = place(t), z = T.level(x, y); if (T.deck(x, y) !== null) continue; const all = lines.map((l) => l.map(([k, E]) => [k, nearest(E, t, z)?.[0]]));
      // where the exact ground is there, the others have some too: a strip along a house may go, no more. coarse.test.js asks inside the tiles
      all.forEach((l, i) => { if (lines[i][0][1].some((e) => e[0] < t - .02 && e[1] > t + .02)) for (const [k, h] of l) { const g = gaps[`${k} ${i ? q : p}`] ||= [0, 0, x, y]; g[1]++; if (h === undefined) { g[0]++; g[2] = x; g[3] = y; } } });
      // one that is missing says nothing about the others, but only places where all are there count as looked at
      const [A, B] = all.map((l) => l.filter(([, h]) => h !== undefined)); n += +(A.length === all[0].length && B.length === all[1].length);
      for (const [k, u] of A) for (const [l, v] of B) assert.ok(Math.abs(u - v) < Math.max(APART[k], APART[l]), `${p} ${k} and ${q} ${l} are apart at ${x}, ${y}: ${u} and ${v}`);
      for (const l of [A, B]) for (const [k, h] of l) assert.ok(Math.abs(h - z) < OFF[k], `${k} is drawn at ${h} at ${x}, ${y}, and people are at ${z}`);
    }
    assert.ok(n > 200, `only ${n} places between ${p} and ${q}`); for (const [k, [none, of, x, y]] of Object.entries(gaps)) assert.ok(none / of < (/lowest/.test(k) ? .06 : .01), `${k} has no ground at ${none} of ${of} places along its side, such as ${x}, ${y}`);
    // a hand and a foot inside, with the kerb and all that feet and wheels ask
    for (const [t, side, e] of [[P, a, -.1], [Q, b, .1], [P, a, -.25], [Q, b, .25]]) for (const k in INSIDE) {
      const E = along(...t.kinds[k], side, Math.abs(e)); let m = 0;
      for (const u of [...Array.from({ length: 1600 }, (_, k) => .13 + k * .25), ...E.flatMap((e) => [e[0] + .001, e[1] - .001])]) {
        const [x, y] = place(u, e), h = T.deck(x, y) === null && nearest(E, u, T.level(x, y)); if (!h || Math.abs(T.step(x, y) - h[1]) > .001 || T.ground(x, y) !== T.level(x, y)) continue; m++;
        const z = T.surface(x, y, h[0] + .5); assert.ok(Math.abs(h[0] + h[1] - z) < INSIDE[k], `${k} is drawn at ${h[0] + h[1]} at ${x}, ${y}, and people stand at ${z}`);
      }
      assert.ok(m > 200, `only ${m} places beside ${p} and ${q}`);
    }
  }
});
