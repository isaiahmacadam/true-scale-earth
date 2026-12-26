// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two tiles meet in one line, and each is built by a thread that knows only its own file. Whatever stands on that line has to come out the same on both sides,
// or the ground is torn open there: by the marina at Coal Harbour a split of 46 cm ran through lawn, paving and bike path.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { coarse } from '../src/city/coarse.js'; import { Crags } from '../src/city/profile.js'; import { Terrain } from '../src/city/terrain.js';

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

// The real city: the ground of two neighbours as it is drawn, exact, simpler and as the light copy for afar
const base = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
const PAVED = new Set([0, 26, 27, 28, 29, 30]), GROUND = new Set([...Array(12).keys(), 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
// the edges of all upper sides that lie along one side of a tile, as [from, to, height, height] without the kerb
function along({ pos, nor, mat }, idx, side) {
  const out = [], [u, v, w, s] = side === 'east' ? [0, 2, 400, -1] : side === 'west' ? [0, 2, 0, -1] : side === 'north' ? [2, 0, -400, 1] : [2, 0, 0, 1];
  for (let q = 0; q < idx.length; q += 3) for (let e = 0; e < 3; e++) { const a = idx[q + e], b = idx[q + (e + 1) % 3], c = idx[q + (e + 2) % 3]; if (pos[a * 3 + u] !== w && pos[a * 3 + u] !== -w || pos[b * 3 + u] !== pos[a * 3 + u] || Math.abs(pos[c * 3 + u] - pos[a * 3 + u]) < 1e-4 || !GROUND.has(mat[a * 4]) || nor[a * 4 + 1] <= 0) continue; const k = PAVED.has(mat[a * 4]) ? 0 : .15, l = [[pos[a * 3 + v] * s, pos[a * 3 + 1] - k], [pos[b * 3 + v] * s, pos[b * 3 + 1] - k]].sort((p, r) => p[0] - r[0]); if (l[1][0] > l[0][0]) out.push([l[0][0], l[1][0], l[0][1], l[1][1]]); }
  return out;
}
test('both sides of a tile border are drawn as one line, also where one is exact and the other isn\'t, and it is where people ride', async () => {
  const T = new Terrain(raw('terrain.bin'), man.extent), send = globalThis.postMessage; globalThis.postMessage = () => {}; const { lay } = await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: T.parts(), extent: man.extent, sea: man.seaLevel, own: man.ownDecks } } }); globalThis.postMessage = send;
  const land = (id) => { const d = raw(`tiles/${id}.bin`), g = lay(d, true).ground, light = coarse({ ...g, idx: g.mid }); T.crags.add(d.meta.x, d.meta.y, d.crag); return { x: d.meta.x, y: d.meta.y, kinds: { exact: [g, g.idx], simpler: [g, g.mid], light: [light, light.idx] } }; };
  for (const [p, q, a, b] of [['5_7', '6_7', 'east', 'west'], ['3_8', '3_9', 'north', 'south'], ['5_15', '5_16', 'north', 'south']]) {      // the marina at Coal Harbour, the edge of Stanley Park, and lawns that end at different places
    const P = land(p), Q = land(q), place = (t) => a === 'east' ? [Q.x, P.y + t] : [P.x + t, Q.y];
    for (const [k, one] of Object.entries(P.kinds)) for (const [l, two] of Object.entries(Q.kinds)) {
      const A = along(...one, a), B = along(...two, b), at = (E, t) => E.filter((e) => e[0] <= t && e[1] >= t).map((e) => e[2] + (e[3] - e[2]) * (t - e[0]) / (e[1] - e[0])); let n = 0;
      for (let t = .13; t < 400; t += .5) { const [x, y] = place(t), z = T.surface(x, y, T.ground(x, y)), near = (l) => l.filter((h) => Math.abs(h - z) < .06), u = near(at(A, t)), v = near(at(B, t)); if (!at(A, t).length || !at(B, t).length || T.deck(x, y) !== null) continue; assert.ok(u.length && v.length, `${p} and ${q}, ${k} beside ${l}: at ${x}, ${y} people are at ${z}, drawn are ${at(A, t)} and ${at(B, t)}`); assert.ok(Math.min(...u.flatMap((h) => v.map((i) => Math.abs(h - i)))) < .004, `${p} ${k} and ${q} ${l} are apart at ${x}, ${y}: ${u} and ${v}`); n++; }
      assert.ok(n > 100, `only ${n} places between ${p} and ${q}`);
    }
  }
});
