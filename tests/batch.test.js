// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Batch, Stretches } from '../src/world/batch.js';
import { sendWhole } from '../src/core/numbers.js'; import { once } from '../src/city/coarse.js';
import { BLOCK, FAR, FINE, pieces, tuck, turn } from '../src/city/tuck.js';
import { coverShops } from '../src/world/shops.js';
import { Groves } from '../src/world/groves.js';

// a graphics card that keeps what it is given
function card() {
  let bound = null; return { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, createBuffer: () => ({}), getParameter: () => null, bindVertexArray() {}, bindBuffer: (t, b) => { bound = b; }, bufferData: (t, d) => { bound.data = typeof d === 'number' ? new Uint8Array(d) : new Uint8Array(d.slice().buffer); if (t === 2) bound.sent = (bound.sent || 0) + 1; }, getBufferSubData: (t, at, to) => { new Uint8Array(to.buffer).set(bound.data.subarray(at, at + to.byteLength)); }, bufferSubData: (t, at, d) => { assert.ok(at + d.byteLength <= bound.data.length, 'nothing is written past the end'); bound.data.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), at); if (t === 2) bound.parts = (bound.parts || 0) + 1; }, deleteBuffer: (b) => { b.data = null; } };
}
const scene = () => ({ list: [], add(m) { this.list.push(m); }, remove(m) { this.list = this.list.filter((q) => q !== m); } });
const square = (n = 1) => { const pos = [], idx = []; for (let k = 0; k < n; k++) { pos.push(0, 0, -k, 10, 0, -k, 10, 5, -k); idx.push(k * 3, k * 3 + 1, k * 3 + 2); } return tuck({ pos: new Float32Array(pos), nor: new Int8Array(n * 12).fill(9), idx: new Uint16Array(idx) }); };
const ATTRS = [['place', 'place', 4]];
// the corners that a mesh would draw, read back from the card and put in their place as its shader does
function drawn(m) {
  const P = new Int16Array(m.geometry.attributes.place.buffer.data.buffer), I = new m.Num(m.geometry.index.buffer.data.buffer), size = m.Num.BYTES_PER_ELEMENT, out = [];
  for (let k = 0; k < m._multiDrawCount; k++) out.push([...I.subarray(m._multiDrawStarts[k] / size, m._multiDrawStarts[k] / size + m._multiDrawCounts[k])].map((i) => { const k = Math.floor(i / BLOCK) * 4, at = m.table.subarray(k, k + 4); return [0, 1, 2].map((a) => P[i * 4 + a] * at[3] + at[a]); })); return out;
}
const looking = (x, y, tx, ty) => { const c = new THREE.PerspectiveCamera(60, 1, .1, 5000); c.position.set(x, 2, -y); c.lookAt(tx, 2, -ty); c.updateMatrixWorld(true); return c; };

test('pieces lie in one mesh, each where it belongs, and only those in sight are drawn, nearest first', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}); b.add(square(), 0, 900); b.add(square(), 0, 100); b.add(square(), 0, -300); assert.equal(s.list.length, 1); const m = s.list[0];
  m.onBeforeRender(null, null, looking(5, 0, 5, 50)); assert.deepEqual(drawn(m).map((t) => t[0]), [[0, 0, -100], [0, 0, -900]]); m.onBeforeRender(null, null, looking(5, 0, 5, -50)); assert.deepEqual(drawn(m).map((t) => t[0]), [[0, 0, 300]]);
});

test('on a Mac the corner numbers go to the card as a whole, once for a picture, and draw the same', (t) => {
  let now = 1000; t.mock.method(performance, 'now', () => now); const eye = looking(5, 0, 5, 50), [part, whole, kept] = [{ whole: false }, { whole: true }, { whole: true, keep: true }].map((o) => { const s = scene(), b = new Batch(card(), s, ATTRS, {}, o); for (const y of [900, 100, 300]) b.add(square(), 0, y); s.list[0].onBeforeRender(null, null, eye); return { b, m: s.list[0], index: s.list[0].geometry.index.buffer }; });
  assert.deepEqual(drawn(whole.m), drawn(part.m)); assert.equal(part.index.parts, 3); assert.equal(whole.index.parts, undefined, 'never in parts: that is what the card has to be waited for'); assert.equal(whole.index.sent, 2, 'when it was made, and for the three pieces together');
  now += 30000; for (const { m } of [whole, kept]) m.onBeforeRender(null, null, eye); assert.equal(whole.m.own, null, 'let go of'); assert.ok(kept.m.own); assert.equal(whole.index.sent, 2);
  for (const o of [part, whole, kept]) { o.b.add(square(), 0, 200); o.m.onBeforeRender(null, null, eye); } assert.deepEqual(drawn(whole.m), drawn(part.m), 'and fetched again'); assert.deepEqual(drawn(kept.m), drawn(part.m)); assert.equal(drawn(whole.m).length, 4);
});
test('what three.js changes in part goes whole to the card of a Mac if it is a list of corner numbers', () => {
  const calls = [], gl = () => ({ ELEMENT_ARRAY_BUFFER: 2, STATIC_DRAW: 4, bufferData: (...a) => calls.push(['whole', ...a]), bufferSubData: (...a) => calls.push(['part', ...a]) }), list = new Uint16Array(9), run = (on) => { const g = gl(); sendWhole(g, on); calls.length = 0; g.bufferSubData(2, 4, list, 2, 3); g.bufferSubData(1, 4, list, 2, 3); g.bufferSubData(2, 0, list); return calls.map((c) => c.slice()); };
  assert.deepEqual(run(true), [['whole', 2, list, 4], ['part', 1, 4, list, 2, 3], ['part', 2, 0, list]]); assert.deepEqual(run(false)[0], ['part', 2, 4, list, 2, 3]);
});
test('a hidden piece is not drawn, and what a removed one leaves free is used again', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}), a = b.add(square(15000), 0, 100), c = b.add(square(), 0, 200), eye = looking(5, 0, 5, 50), m = s.list[0]; c.visible = false; m.onBeforeRender(null, null, eye); assert.equal(m._multiDrawCount, 1);
  a.remove(); c.visible = true; m.onBeforeRender(null, null, eye); assert.deepEqual(drawn(m).map((t) => t[0]), [[0, 0, -200]]); b.add(square(15000), 0, 300); assert.equal(s.list.length, 1);
});

test('a mesh whose last piece goes gives its buffers back, and the next piece opens a new one', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}), one = b.add(square(), 0, 100), two = b.add(square(), 0, 200), m = s.list[0], buffers = [m.geometry.attributes.place.buffer, m.geometry.index.buffer];
  one.remove(); assert.equal(s.list.length, 1); assert.ok(buffers.every((q) => q.data)); two.remove(); two.remove(); assert.equal(s.list.length + b.shelves.length, 0); assert.ok(buffers.every((q) => !q.data)); b.add(square(), 0, 100); assert.equal(s.list.length, 1);
});
test('a second mesh is opened when the first is full, also for one very large piece', () => { const s = scene(), b = new Batch(card(), s, ATTRS, {}); b.add(square(15000), 0, 0); b.add(square(15000), 0, 0); assert.equal(s.list.length, 2); b.add(square(30000), 0, 0); assert.equal(s.list.length, 3); });

test('a piece lies with its nearest neighbours, and not with one from the other side of the city', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}, { reach: 3000, room: 1024 }); b.add(square(280), 0, 0); b.add(square(280), 0, 5000); assert.equal(s.list.length, 2, 'too far apart for one buffer');
  b.add(square(), 0, 4800); b.add(square(), 0, 200); b.add(square(), 0, 20000); b.add(square(), 0, 90000); assert.deepEqual(s.list.map((m) => m.pieces.length), [2, 2, 2], 'a buffer with much room takes also what is far away'); assert.ok(s.list.slice(0, 2).every((m) => m.pieces.every((q) => Math.abs(q.box.min.z - m.pieces[0].box.min.z) < 600)));
});
test('for the last pieces no whole buffer is opened', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}), size = (m) => m.corners.size; b.add(square(15000), 0, 0, 9); const n = b.add(square(15000), 0, 0, 1) && size(s.list[1]); assert.ok(size(s.list[0]) > 65000 && n >= 45000); b.add(square(20000), 0, 0, 0); assert.ok(size(s.list[2]) < 61000 && size(s.list[2]) >= 60000);
});
test('free stretches grow together again', () => { const f = new Stretches(100), a = f.take(30), b = f.take(30), c = f.take(40); assert.equal(f.take(1), -1); f.give(a, 30); f.give(c, 40); f.give(b, 30); assert.deepEqual(f.free, [[0, 100]]); });

test('distant trees are joined over five by five tiles and drawn up again only where something changed', () => {
  let made = 0; const s = scene(), g = new Groves(s, { tileMesh: (l) => (made++, { n: l.length / 6, geometry: { dispose() {} } }) }), one = new Float32Array(6); for (let i = 0; i < 10; i++) g.set({ i, j: 0 }, one); g.update(); assert.deepEqual(s.list.map((m) => m.n), [5, 5]);
  g.set({ i: 6, j: 1 }, one); g.update(); g.update(); assert.equal(made, 3); assert.deepEqual(s.list.map((m) => m.n), [5, 6]);
});

test('corners that are there twice are kept once, and every triangle stays where it was', () => {
  const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1]), nor = new Int8Array(24), mat = new Uint8Array(24), all = new Uint32Array([0, 1, 2, 3, 5, 4, 2, 1, 0]); mat[4] = mat[12] = 7; const was = [...all].map((i) => [...pos.subarray(i * 3, i * 3 + 3), mat[i * 4]]);
  const g = once({ pos, nor, mat, idx: all.subarray(0, 6), mid: all.subarray(6), part: 5 }); assert.equal(g.pos.length, 12); assert.equal(g.part, 5); assert.deepEqual([...g.idx, ...g.mid].map((i) => [...g.pos.subarray(i * 3, i * 3 + 3), g.mat[i * 4]]), was);
  mat[4] = 9; assert.equal(once({ pos, nor, mat, idx: new Uint32Array([0, 1, 2, 3, 5, 4]) }).pos.length, 15, 'another surface keeps its own corner');
});

test('a tucked shape stays where it was to half a step, every triangle of it, and two tiles that meet leave no gap', () => {
  const rnd = (k) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, rim = Array.from({ length: 300 }, (_, k) => [rnd(k) * 90, rnd(k + 500) * -400]), at = (t, i) => { const k = Math.floor(i / BLOCK) * 4; return [0, 1, 2].map((a) => t.place[i * 4 + a] * t.table[k + 3] + t.table[k + a]); };
  const tile = (x, seed) => { const pos = rim.flatMap(([h, z]) => [x, h, z]); for (let k = 0; k < 900; k++) pos.push(rnd(k + seed) * 400, rnd(k + seed + .3) * 210, rnd(k + seed + .6) * -400); const idx = Uint32Array.from({ length: 1200 }, (_, k) => k), mat = Uint8Array.from({ length: 4800 }, (_, k) => (k >> 2) % 251); return { pos: new Float32Array(pos), nor: new Int8Array(4800), mat, idx: idx.subarray(0, 600), mid: idx.subarray(600) }; };
  for (const step of [FINE, FAR]) {
    const [a, b] = [tile(400, 1000), tile(0, 5000)].map((d) => { const pos = d.pos, t = tuck(d, step); assert.equal(t.place.length / 4 % BLOCK, 0); assert.equal(t.table.length / 4, t.place.length / 4 / BLOCK); [...t.idx, ...t.mid].forEach((q, i) => { at(t, q).forEach((v, a) => assert.ok(Math.abs(v - pos[i * 3 + a]) <= step / 2 + 1e-4)); assert.equal(t.mat[q * 4], i % 251); }); return t; });
    rim.forEach((_, i) => { const p = at(a, a.idx[i]), q = at(b, b.idx[i]); assert.deepEqual([p[0] - 400, p[1], p[2]], q); });
  }
});

test('directions keep to within one degree, and the straight ones come out exactly', () => {
  const back = (w) => { const n = [(w & 255) / 127 - 1, 0, (w >> 8) / 127 - 1]; n[1] = 1 - Math.abs(n[0]) - Math.abs(n[2]); const t = Math.max(-n[1], 0); n[0] += n[0] < 0 ? t : -t; n[2] += n[2] < 0 ? t : -t; const l = Math.hypot(...n); return n.map((v) => v / l); };      // as in the shader of world/batch.js
  for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) back(turn(...n)).forEach((v, a) => assert.ok(Math.abs(v - n[a]) < 1e-9, `${n}`));
  for (let i = 0; i < 4000; i++) { const y = 1 - (i + .5) / 2000, r = Math.sqrt(1 - y * y), n = [r * Math.cos(i * 2.4), y, r * Math.sin(i * 2.4)], b = back(turn(...n)); assert.ok(n[0] * b[0] + n[1] * b[1] + n[2] * b[2] > Math.cos(Math.PI / 180)); }
});
test('the inner side of a parapet is drawn only from above it, from near by and not into the shadows', () => {
  const pos = [0, 0, -50, 10, 0, -50, 10, 20, -50, 0, 20.5, -50, 10, 20.5, -50, 10, 20, -51], cut = (idx, rim) => pieces({ pos: new Float32Array(pos), nor: new Int8Array(24).fill(9), idx: new Uint32Array(idx), rim }), [d] = cut([0, 1, 2, 3, 4, 5], 3); assert.equal(d.idx.length, 3); assert.equal(d.edge.length, 3); assert.equal(d.lid, 20);
  assert.equal(cut([0, 1, 2])[0].edge, undefined);
  const s = scene(), b = new Batch(card(), s, ATTRS, {}, { rim: 200 }), p = b.add(tuck(d), 0, 0), m = s.list[0], from = (up, y) => { const c = looking(5, y, 5, 50); c.position.y = up; c.updateMatrixWorld(true); m.onBeforeRender(null, null, c); return drawn(m).map((t) => t.length); };
  assert.deepEqual(from(19.9, 0), [3], 'from the street'); assert.deepEqual(from(20.2, 0), [3, 3], 'from the roof, lower than the top of the parapet'); assert.deepEqual(from(21, 0), [3, 3], 'from above'); assert.deepEqual(from(21, -400), [3], 'from afar');
  const c = looking(5, 0, 5, 50); c.position.y = 30; c.updateMatrixWorld(true); m.pick(c, () => true); assert.deepEqual(drawn(m).map((t) => t.length), [3], 'in the shadows');
  p.from += 3; p.count = 0; assert.deepEqual(from(21, 0), [0, 3], 'whatever is left out of the wall, the parapet stays whole');
  for (let i = 0; i < 90; i++) b.add(tuck(cut([0, 1, 2, 3, 4, 5], 3)[0]), 0, 0); assert.equal(from(21, 0).length, 2 * 91, 'room for both of every piece');
});

test('a wall cut through a shop keeps its parapet, whether the back, the front or neither is left out', () => {
  // each triangle at a height of its own: the back of the shop 0, the shared wall 20, the plain front 40, the parapet 60
  const all = { back: [0, 2], wall: [20, 0], front: [40, 1] }, eye = looking(5, 0, 5, 50); eye.position.y = 90; eye.updateMatrixWorld(true);
  for (const parts of [['front', 'wall', 'back'], ['wall', 'back'], ['front', 'wall'], ['back'], ['front'], []]) {
    const rows = [...parts.map((k) => all[k]), [60, 0]], n = rows.length * 3, pos = new Float32Array(rows.flatMap(([y]) => [0, y, -50, 10, y, -50, 10, y + 5, -50])), nor = new Int8Array(rows.flatMap(([, mark]) => [0, 0, 127, mark, 0, 0, 127, mark, 0, 0, 127, mark]));
    const s = scene(), b = new Batch(card(), s, ATTRS, {}), add = () => { const [d] = pieces({ pos, nor, fac: new Int16Array(n * 4), idx: Uint32Array.from({ length: n }, (_, i) => i), rim: n - 3 }), k = tuck(d); return Object.assign(b.add(k, 0, 0), { all: k.idx.length, plain: k.plain, backs: k.backs }); };
    const first = add(), p = add(), m = s.list[0], seen = (look) => { look(); return drawn(m).flat().map(([, y]) => y).filter((y) => y % 20 === 0).filter((_, i) => i % 2 === 0).sort((a, b) => a - b); }, near = () => m.onBeforeRender(null, null, eye), dark = () => m.pick(eye, () => true); first.visible = false;
    const want = (gone, more) => [...parts.filter((k) => k !== gone).map((k) => all[k][0]), ...more].sort((a, b) => a - b);
    for (const [shell, gone] of [[null, 'back'], [[], 'front'], [null, 'back']]) { coverShops({ stone: [p], shell }); assert.deepEqual(seen(near), want(gone, [60]), `${parts} without the ${gone}`); assert.deepEqual(seen(dark), want(gone, []), `${parts} without the ${gone}, in the shadows`); }
  }
});
test('walls cut into pieces are the same triangles, each once, in small boxes', () => {
  const pos = [], nor = [], fac = [], idx = []; for (let i = 0; i < 900; i++) { const x = (i * 37) % 400, z = (i * 91) % 380, k = pos.length / 3; for (const [a, b] of [[0, 0], [8, 0], [8, 9], [0, 9]]) { pos.push(x + a, b, z); nor.push(0, 0, 127, 0); fac.push(i % 251, a, b, 1); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const all = { pos: Float32Array.from(pos), nor: Int8Array.from(nor), fac: Uint8Array.from(fac), idx: Uint32Array.from(idx) }, say = (d) => Array.from({ length: d.idx.length / 3 }, (_, t) => [0, 1, 2].map((c) => { const v = d.idx[t * 3 + c]; return [...d.pos.subarray(v * 3, v * 3 + 3), ...d.nor.subarray(v * 4, v * 4 + 4), ...d.fac.subarray(v * 4, v * 4 + 4)].join(); }).join('|')), list = pieces(all, 500);
  assert.ok(list.length >= 8 && list.length < 30, `${list.length} pieces`); assert.ok(list.every((p) => p.pos.length / 3 <= 500)); assert.deepEqual(list.flatMap(say).sort(), say(all).sort()); assert.equal(pieces(all, 1e5).length, 1);
});
