// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { Shore, SHORE } from '../src/world/shore.js'; import { beaches } from '../src/world/beach.js'; import { parse } from '../src/city/format.js';
const data = new URL('../public/data/vancouver/', import.meta.url), read = (n) => { const b = gunzipSync(readFileSync(new URL(n, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
// a map of five by three cells, the shore in the middle column, the numbers along a row stored as differences like in the file
const row = (...v) => v.map((a, i) => a - (v[i - 1] ?? 0) & 255), all = (r) => new Uint8Array([...r, ...r, ...r]);
const small = { meta: { w: 5, h: 3, cell: 4, x: 100, y: 200 }, beach: all([0, 255, 255, 255, 255]), far: all(row(25, 38, 51, 64, 77)), deep: all(row(0, 0, 0, 14, 28)), lawn: all(row(100, 200, 255, 255, 255)), line: new Int16Array([108, 204, 100]) };
test('the map of the beaches comes out as it was stored, and closed water makes the waves small', () => {
  const b = beaches(small, () => 1), c = beaches(small, () => 0); assert.deepEqual([...b.px.subarray(24, 36)], [255, 38, 0, 200, 255, 51, 0, 255, 255, 64, 14, 255]);
  assert.equal(b.line[0].s, 1); assert.ok(c.line[0].s > .3 && c.line[0].s < .4 && c.px[24] < 95);
});
test('beyond the map of the beaches there is no beach: its outermost dots, which the graphics card repeats without end, say so', () => {
  for (const d of [small, ...existsSync(new URL('beaches.bin', data)) ? [read('beaches.bin')] : []]) {
    const { w, h, px } = beaches(d, () => 1), at = (i, j) => [...px.subarray((j * w + i) * 4, (j * w + i) * 4 + 4)];
    for (let i = 0; i < w; i++) for (const j of [0, h - 1]) assert.deepEqual(at(i, j), [0, 255, 255, 0]); for (let j = 0; j < h; j++) for (const i of [0, w - 1]) assert.deepEqual(at(i, j), [0, 255, 255, 0]);
  }
});
test('waves come every few seconds, one after the other, and each is heard once', () => {
  const s = new Shore(0), heard = []; s.chart(beaches(small, () => 1)); for (let t = 0; t < 120; t += .05) { s.heard = (w) => heard.push([t, w]); s.update(t, 100, 204); }
  assert.ok(heard.length > 10 && heard.length < 26, `${heard.length}`); for (let i = 1; i < heard.length; i++) assert.ok(heard[i][0] - heard[i - 1][0] > 4.5);
  for (const [, w] of heard) assert.ok(w.size > 0 && w.size <= 1 && w.up > 0 && w.back > w.up); assert.ok(SHORE.uSwash.value.every((v) => Number.isFinite(v.x)));
});
// a place on the sand of each beach that everybody in Vancouver knows
const KNOWN = { 'English Bay': [-1634, 195], 'Kitsilano Beach': [-2359, -994], 'Sunset Beach': [-1278, -640], 'Second Beach': [-2121, 1061], 'Third Beach': [-2593, 2128] };
test('every known beach has waves, shallows and sand that runs on below the water', { skip: !existsSync(new URL('beaches.bin', data)) }, () => {
  const { w, h, cell, x, y, px } = beaches(read('beaches.bin'), () => 1), man = JSON.parse(readFileSync(new URL('city.json', data))), T = man.tile, tiles = new Map();
  const tile = (i, j) => { const k = `${i}_${j}`; if (!tiles.has(k)) { const f = read(`tiles/${k}.bin`).fore; if (f.length) for (let r = 0; r <= T; r++) for (let c = 1; c <= T; c++) f[r * (T + 1) + c] += f[r * (T + 1) + c - 1]; tiles.set(k, f); } return tiles.get(k); };
  const sand = (a, b) => { const i = Math.floor((a - man.grid[0]) / T), j = Math.floor((b - man.grid[1]) / T), f = tile(i, j), v = f.length ? f[(b - man.grid[1] - j * T) * (T + 1) + a - man.grid[0] - i * T] : 0; return v ? [(v & 1023) / 100 - 1, v & 1024] : null; };
  for (const [name, [a, b]] of Object.entries(KNOWN)) {
    let edge = 0, wet = 0, runs = 0; const i0 = Math.round((a - x) / cell), j0 = Math.round((b - y) / cell);
    for (let j = j0 - 30; j < j0 + 30; j++) for (let i = i0 - 30; i < i0 + 30; i++) { const k = (j * w + i) * 4; if (i < 0 || j < 0 || i >= w || j >= h || px[k] < 128) continue; const far = px[k + 1] / 255 * 80 - 16; if (Math.abs(far) < 2.1) edge++; if (far > 3 && far < 7) { wet++; const s = sand(x + i * cell, y + j * cell); if (s && s[1] && s[0] < man.seaLevel) runs++; } }
    assert.ok(edge > 20, `${name}: waves along ${edge * cell} m`); assert.ok(runs > wet * .6, `${name}: sand below the water at ${runs} of ${wet} places`);
  }
});
test('what stands on the beaches in summer stands on dry sand, the rafts swim, and the wall has its length', { skip: !existsSync(new URL('beaches.bin', data)) }, () => {
  const d = read('beaches.bin'), { w, cell, x, y, px } = beaches(d, () => 1), set = JSON.parse(readFileSync(new URL('../cities/vancouver/beaches.json', import.meta.url))), at = (a, b) => { const k = (Math.round((b - y) / cell) * w + Math.round((a - x) / cell)) * 4; return { far: px[k + 1] / 255 * 80 - 16, deep: px[k + 2] / 51, lawn: px[k + 3] / 255 * 16 - 8 }; };
  for (const { at: [a, b] } of set.summer.rafts) assert.ok(at(a, b).deep > .8, `raft at ${a}, ${b} in ${at(a, b).deep.toFixed(1)} m of water`);
  for (const [a, b] of set.summer.posts) { const q = at(a, b); assert.ok(q.far < -3 && q.lawn > 3, `chair at ${a}, ${b}: ${q.far.toFixed(1)} m from the water, ${q.lawn.toFixed(1)} m from the lawn`); }
  if (d.wall) { let long = 0; for (let i = 0; i + 3 < d.wall.length; i += 2) if (d.wall[i] !== -32768 && d.wall[i + 2] !== -32768) long += Math.hypot(d.wall[i + 2] - d.wall[i], d.wall[i + 3] - d.wall[i + 1]) / 5; assert.ok(long > 300 && long < 460, `${Math.round(long)} m of wall`); }
});
