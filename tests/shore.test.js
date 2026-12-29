// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { COMING, HIGH, Shore, SHORE, SURF } from '../src/world/shore.js'; import { Rafts, beachAt, rise } from '../src/world/heave.js'; import { sea } from '../src/world/swell.js'; import { COMMON } from '../src/core/shared.js'; import { breaking } from '../src/world/spray.js'; import { Beach, beaches } from '../src/world/beach.js'; import { parse } from '../src/city/format.js';
import { stones } from '../src/world/shoreside.js';
import { Pool } from '../src/world/scatter.js';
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
// strips of grass beside a street or a quay, near the sea and far from any sand
const LAWNS = { 'Beach Avenue': [-1576, 144], 'Coal Harbour quay': [-379, 668], 'Yaletown quay': [401, -1331], 'Plaza of Nations': [609, -1248] };
test('a strip of grass along a street stays grass, however small it is', { skip: !existsSync(new URL('beaches.bin', data)) }, () => {
  const { w, h, cell, x, y, px } = beaches(read('beaches.bin'), () => 1), to = (v, n) => Math.min(n - 1, Math.max(0, Math.round(v / cell)));      // past the edge of the map its last dots go on, as on the graphics card
  for (const [name, [a, b]] of Object.entries(LAWNS)) { const v = px[(to(b - y, h) * w + to(a - x, w)) * 4 + 3] / 255 * 16 - 8; assert.ok(v < -5, `${name}: sand ${v.toFixed(1)} m into the grass`); }
});
// How far along a line the nearest place to a point is
const along = ([x, y], l) => { let best = 1e9, d = 0, m = 0; l.slice(1).forEach(([c, e], i) => { const [a, b] = l[i], w = Math.hypot(c - a, e - b), t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (e - b)) / (w * w || 1))), far = Math.hypot(x - a - (c - a) * t, y - b - (e - b) * t); if (far < best - 1e-9) { best = far; d = m + w * t; } m += w; }); return d; };
// The low walls of a map, and what is wrong with them: every one has to stand on its own line, from end to end, and none beside it or twice
const runs = (at) => { const out = [[]]; for (let i = 0; i + 1 < at.length; i += 2) if (at[i] === -32768) out.push([]); else out.at(-1).push([at[i] / 5, at[i + 1] / 5]); return out.filter((l) => l.length); };
const length = (l) => l.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - l[i][0], y - l[i][1]), 0), away = ([x, y], l) => Math.min(...l.slice(1).map(([c, d], i) => { const [a, b] = l[i], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t); }));
function off(at, lines, near = .16) {
  const got = runs(at), out = got.length === lines.length ? [] : [`${got.length} walls, ${lines.length} on the map`];
  const sum = (a) => a.reduce((n, l) => n + length(l), 0); if (Math.abs(sum(got) - sum(lines)) > 4) out.push(`${sum(got).toFixed(1)} m in all, ${sum(lines).toFixed(1)} on the map`);
  lines.forEach((l, k) => { const g = got[k]; if (!g) return; const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), far = Math.max(gap(g[0], l[0]), gap(g.at(-1), l.at(-1)), ...g.map((p) => away(p, l)), ...l.map((p) => away(p, g))); if (far > near) out.push(`wall ${k}: ${far.toFixed(2)} m off its line`); const d = g.map((p) => along(p, l)); if (d.some((v, i) => i && v < d[i - 1] - .1)) out.push(`wall ${k}: goes back over itself`); if (Math.abs(length(g) - length(l)) > .02 * length(l) + .3) out.push(`wall ${k}: ${length(g).toFixed(1)} m, ${length(l).toFixed(1)} on the map`); });
  return out;
}
test('what stands on the beaches in summer stands on dry sand, the rafts swim, and the wall has its length', { skip: !existsSync(new URL('beaches.bin', data)) }, () => {
  const d = read('beaches.bin'), { w, cell, x, y, px } = beaches(d, () => 1), set = JSON.parse(readFileSync(new URL('../cities/vancouver/beaches.json', import.meta.url))), at = (a, b) => { const k = (Math.round((b - y) / cell) * w + Math.round((a - x) / cell)) * 4; return { far: px[k + 1] / 255 * 80 - 16, deep: px[k + 2] / 51, lawn: px[k + 3] / 255 * 16 - 8 }; };
  for (const { at: [a, b] } of set.summer.rafts) assert.ok(at(a, b).deep > .8, `raft at ${a}, ${b} in ${at(a, b).deep.toFixed(1)} m of water`);
  for (const [a, b] of set.summer.posts) { const q = at(a, b); assert.ok(q.far < -3 && q.lawn > 3, `chair at ${a}, ${b}: ${q.far.toFixed(1)} m from the water, ${q.lawn.toFixed(1)} m from the lawn`); }
  // an older map has no `walls` in its head and doesn't say where they stand: along the edge of the path, a third longer than the real ones
  if (d.meta.walls) assert.deepEqual(d.meta.walls, set.walls.map((s) => s.lines ? 'lines' : 'path'));
  assert.ok(d.wall?.length, 'the map has no low walls at all'); if (d.meta.walls) assert.deepEqual(off(d.wall, set.walls.flatMap((s) => s.lines || [])), []); else { const long = runs(d.wall).reduce((n, l) => n + length(l), 0); assert.ok(long > 300 && long < 460, `${Math.round(long)} m of wall`); }
});
test('a low wall that is moved, doubled, too long or drawn across the steps is found', () => {
  const { lines } = JSON.parse(readFileSync(new URL('../cities/vancouver/beaches.json', import.meta.url))).walls[0], pack = (l) => l.flatMap((q) => [...q.flatMap(([x, y]) => [Math.round(x * 5), Math.round(y * 5)]), -32768, 0]), wrong = (l) => off(pack(l), lines).length > 0;
  assert.deepEqual(off(pack(lines), lines), []); assert.ok(wrong(lines.map((l) => l.map(([x, y]) => [x + .4, y]))), 'moved'); assert.ok(wrong([...lines, lines[0]]), 'one more'); assert.ok(wrong(lines.slice(1)), 'one missing'); assert.ok(wrong([]), 'none at all');
  const [a, b, c, d] = lines; assert.ok(wrong([a, b, [...c, ...d]]), 'on across the steps'); assert.ok(wrong([a, b, [...c, [-2576.7, 2053.8]], d]), 'on into the steps'); assert.ok(wrong([a, b, c, [...d, ...[...d].reverse(), ...d]]), 'there and back'); assert.ok(wrong([a, b.slice(3), c, d]), 'too short');
  const twice = (l, i) => [...l.slice(0, i + 2), ...l.slice(i)]; assert.ok(wrong([a, twice(b, Math.min(70, b.length - 2)), c, twice(d, 2)]), 'two pieces of a wall twice'); for (const [k, l] of lines.entries()) for (let i = 0; i + 1 < l.length; i++) if (Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]) > .5) assert.ok(wrong(lines.map((q, j) => j === k ? twice(l, i) : q)), `piece ${i} of wall ${k} twice`);
});
test('a low wall ends only where it is known to end, and stands from the sand to its height above the path', () => {
  const set = JSON.parse(readFileSync(new URL('../cities/vancouver/beaches.json', import.meta.url))).walls[0], one = [[0, 0], [2, 0], [4, 0], [4, 2]], two = [[4, 9], [4, 11]], at = [one, two].flatMap((l) => [...l.flatMap(([x, y]) => [x * 5, y * 5]), -32768, 0]), hard = [];
  const line = Beach.prototype.walls.call({ t: { ground: (x, y) => y > 1 || x > 5 ? 3.5 : 2.8 }, city: { addWalls: (a) => hard.push(...a) } }, at, set); assert.ok(!('gaps' in set) && set.lines.length === 4);
  assert.equal(line.length, 4, 'every piece, and none across the opening'); assert.equal(hard.length, 4 * 6); const [, , , , high, z] = line[0]; assert.ok(Math.abs(z - 2.9) < 1e-6 && Math.abs(z + high - 3.6 - set.top) < 1e-6, `from ${z} to ${z + high}`);
});
test('the three granite stones share one top and neighbouring spans meet on a slope, stopping at the steps', () => {
  const shape = stones(), { position, normal } = shape.attributes, cap = [];
  for (let i = 0; i < position.count; i++) if (normal.getY(i) > .99) cap.push(position.getY(i));
  assert.ok(cap.length && cap.every((h) => h === 1), 'no repeated high and low stone within a span');
  const stone = new Pool({ add() {} }, shape, null, 8), row = { t: { ground: (x) => 3 + x / 10 }, city: { addWalls() {} }, set: {}, things: [], rafts: { set() {} }, stones: stone, reach: 1 };
  row.line = Beach.prototype.walls.call(row, [0, 0, 10, 0, 15, 0, 25, 0, -32768, 0, 50, 0, 60, 0], {});
  Beach.prototype.summer.call(row, 0, 0);
  const e = stone.m.instanceMatrix.array, top = (i, end) => e[16 * i + 13] + e[16 * i + 5] + end * e[16 * i + 9];
  assert.equal(stone.n, 4);
  for (const [i, z] of [[0, 3.85], [1, 3.95]]) {
    assert.ok(Math.abs(top(i, 1) - z) < 1e-5 && Math.abs(top(i + 1, -1) - z) < 1e-5, `join ${i} follows the path`);
  }
  assert.ok(Math.abs(top(2, 1) - 4.05) < 1e-5 && Math.abs(top(3, -1) - 4.75) < 1e-5, 'no slope across the opening');
});
test('in a gale the waves are bigger and break over, but none reaches the logs, and a usual day stays as it was', () => {
  const run = (rough) => { const s = new Shore(0), out = []; s.chart(beaches(small, () => 1)); s.heard = () => {}; for (let t = 0; t < 900; t += .2) { s.update(t, 100, 204, rough); if (t > 60) for (const w of s.list) if (!out.includes(w)) out.push(w); } return out; }, usual = run(1), gale = run(2.6), most = (l, k) => Math.max(...l.map((w) => w[k]));
  assert.ok(most(usual, 'size') <= 1.001, `${most(usual, 'size')}`); assert.ok(most(gale, 'size') > 1.6 && gale.filter((w) => w.size > 1.2).length > gale.length * .6, 'most waves break over');
  assert.ok(most(gale, 'size') * HIGH * 1.34 < 1.05, `runs ${most(gale, 'size') * HIGH * 1.34} m up, the logs lie from 1.1 m`); for (let i = 1; i < gale.length; i++) assert.ok(gale[i].at - gale[i - 1].at > 4, 'one after the other');
});
test('no wave is there or gone from one picture to the next, neither far out nor as a sheet on the sand, on a calm day and in a gale', () => {
  const w = 300, h = 24, px = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = (h - 5 - j) * 4; px.set([255, Math.round((Math.min(64, d) + 16) / 80 * 255), Math.round(Math.min(5, Math.max(0, d) * .06) * 51), 255], (j * w + i) * 4); }
  const map = { w, h, cell: 4, x: 0, y: 0, px, line: [{ x: 8, y: 76, s: 1 }] }, high = (v) => { let m = 0; for (let x = 10; x < 1190; x += 60) for (let y = 4; y < 76; y += 1) m = Math.max(m, rise(map, x, y, [v])); return m; }, plain = (v) => ({ x: v.x, y: v.y, w: v.w }), waves = SHORE.uSwash.value;
  for (const rough of [.6, 1, 2.6]) { const s = new Shore(0); s.chart(map); let n = 0; for (let t = 0; t < 500; t += 1 / 60) { const first = plain(waves[0]), had = s.n; s.update(t, 8, 76, rough); if (t < 1 || s.n === had) continue; n++; assert.ok(high(waves.at(-1)) < .001 && high(first) < .001, `${rough}: ${high(waves.at(-1))} and ${high(first)} m at ${t} s`); assert.ok(first.y * HIGH < .001, `${first.y * HIGH} m on the sand`); } assert.ok(n > 40); assert.ok(Math.max(...s.list.slice(1, 4).map((w, i) => Math.abs(w.size - waves[i + 1].y))) < 1e-6, 'full size on the way in'); }
});
test('drops fly where a crest falls over, towards the shore, and never on a usual day', () => {
  // a straight shore in the north, the bottom falling 6 cm for each metre
  const w = 12, h = 20, px = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = (h - 3 - j) * 4; px.set([255, Math.round((Math.max(-16, d) + 16) / 80 * 255), Math.round(Math.max(0, d) * .06 * 51), 255], (j * w + i) * 4); }
  const s = new Shore(0), seen = (rough) => { let n = 0; s.list = []; s.t = 0; s.chart({ w, h, cell: 4, x: 0, y: 0, px, line: [{ x: 8, y: 68, s: 1 }] }); for (let t = 0; t < 200; t += .1) { s.update(t, 8, 68, rough); if (t > 60) for (let y = 30; y < 68; y += .5) { const way = [0, 0], high = breaking(24, y, way); if (high) { n++; assert.ok(way[1] > .95, `${way}`); assert.ok(high < 2.4 && 68 - y < 31); } } } return n; };
  assert.equal(seen(1), 0); assert.ok(seen(2.6) > 40);
});
test('a wave is lit from the side that faces you: the slope the water is shaded with is the slope of the wave that is drawn', () => {
  const src = readFileSync(new URL('../src/world/shore.js', import.meta.url), 'utf8'), PACE = +src.match(/PACE = ([\d.]+)/)[1], up = src.match(/o\.x \+= (.+?);/)[1], fall = src.match(/o\.y \+= (.+?);/)[1], js = (t) => new Function('high', 'e', 'q', 'wide', 'r', 'PACE', `return ${t.replaceAll('${PACE}', 'PACE')}`);
  const at = (t, d, r = Math.sqrt(d + .05), wide = .4) => { const q = -10 + PACE * r; return js(t)(1, Math.exp(-q * q / (wide * wide)), q, wide, r, PACE); };
  for (const d of [11.2, 11.6, 12, 12.4]) assert.ok(Math.abs((at(up, d + .001) - at(up, d - .001)) / .002 + at(fall, d)) < 1e-3, `${d} m from the shore`);
  // `to` in water.js points out to sea, so what falls that way is taken off the slope
  assert.match(readFileSync(new URL('../src/world/water.js', import.meta.url), 'utf8'), /g -= vec2\(to\.x, -to\.y\) \* clamp\(w\.y/);
});
test('a low wave has no bright thread along its top: light dives into it there, and nothing jumps from its front to its back', () => {
  assert.match(COMING, /bulk = \(1\. - storm\) \* back \* back \* m \* m;/); assert.match(COMING, /else if \(storm < 1\.\) thick = mix\(q \*/);
  assert.match(readFileSync(new URL('../src/world/water.js', import.meta.url), 'utf8'), /float l = thick \+ \(2\. \* thick \* thick \+ \.5 \* bulk\) \* dive/);
});
test('what floats off a beach goes over the same waves that the water draws', () => {
  // the sums of the shader that give the height, word for word: whoever changes them changes rise() and beachAt() in heave.js too
  for (const part of ['grow = wear * (1. - smoothstep(7., 64. * .8, d)) * smoothstep(0., 3.5, d)', 'storm = smoothstep(1.2, 1.7, w.y), q = w.x - off + 2.9 * r + (hnoise(c * .08 + w.w * 5.) - .5) * mix(1.1, .5, storm) * smoothstep(0., 9., d), high = w.y * .30 * grow * (1. + .5 * storm), over = storm * smoothstep(.45, .9, high / (max(deep, .03 * d) + .12) + (hnoise(c * .06 + w.w * 3.) - .55) * 1.5 + (hnoise(c * .31 + w.w) - .5) * .5);', 'wide = q < 0. ? mix(.32 + r * .05, .20 + r * .03, storm) : .75 + r * .08, e = exp(-q * q / (wide * wide)); high *= 1. - over * (.12 + .5 * hnoise(c * .8 + vec2(w.w, w.x * .7)));', 'o.x += high * e;']) assert.ok(COMING.includes(part), part);
  assert.ok(SURF.includes('* vec4(1., 80., 5., 16.) - vec4(0., 16., 0., 8.)')); assert.ok(COMMON.includes('q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z)'));
  const w = 40, map = { w, h: 3, cell: 4, x: 0, y: 0, px: new Uint8Array(w * 3 * 4) }; for (let j = 0; j < 3; j++) for (let i = 0; i < w; i++) map.px.set([255, Math.min(255, Math.round((i * 4 + 16) / 80 * 255)), 128, 0], (j * w + i) * 4);
  const [wear, away, deep] = beachAt(map, 20, 4); assert.ok(wear === 1 && Math.abs(away - 20) < .2 && Math.abs(deep - 2.5) < .02);
  const crest = (age) => { let best = [0, 0]; for (let x = 1; x < 50; x += .1) { const h = rise(map, x, 4, [{ x: age, y: 1, z: 2, w: 5 }]); if (h > best[0]) best = [h, x]; } return best; }, a = crest(-14), b = crest(-9); assert.ok(a[0] > .1 && b[0] > .15 && a[0] < .31 && b[0] < .31 && b[1] < a[1] - 5, `${a} ${b}`);
  assert.equal(rise(map, 20, 4, [{ x: -9, y: 0, z: 2, w: 5 }]), 0);
});
test('a swimming raft lies on the water: it follows every wave, tips a little and never jumps', () => {
  const map = { w: 40, h: 40, cell: 4, x: -80, y: -80, px: new Uint8Array(6400) }; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) map.px.set([255, Math.min(255, Math.round((i * 4 + 16) / 80 * 255)), 128, 0], (j * 40 + i) * 4);
  const e = new Float32Array(32), pool = { n: 2, m: { instanceMatrix: { array: e } } }, r = new Rafts(pool, map), s = new Shore(0); s.chart({ ...map, line: [{ x: 0, y: 0, s: 1 }] }); e[16 + 12] = -40; e[16 + 14] = 8; r.set([{ x: -40, y: -8, a: 1.5, l: 13, w: 6 }]); assert.equal(r.list[0].i, 1);
  let last = null, lo = 9, hi = -9; for (let t = 50; t < 110; t += 1 / 60) { s.update(t, 0, 0); sea.t = t; r.update(t); const h = e[16 + 13]; if (last !== null) assert.ok(Math.abs(h - last) < .02); last = h; lo = Math.min(lo, h); hi = Math.max(hi, h); assert.ok(e[16 + 5] > .97); } assert.ok(hi - lo > .1 && hi - lo < .7, `${lo} ${hi}`); assert.equal(e[5], 0);
  r.update(500); assert.ok(Math.abs(e[16 + 13]) < .6); SHORE.uSwash.value.forEach((v) => v.set(-99, 0, 1, 0));
});
