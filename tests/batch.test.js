import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Batch, Stretches } from '../src/world/batch.js';
import { once } from '../src/city/coarse.js';
import { Groves } from '../src/world/groves.js';

// a graphics card that keeps what it is given
function card() {
  let bound = null; return { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, createBuffer: () => ({}), getParameter: () => null, bindVertexArray() {}, bindBuffer: (t, b) => { bound = b; }, bufferData: (t, size) => { bound.data = new Uint8Array(size); }, bufferSubData: (t, at, d) => { assert.ok(at + d.byteLength <= bound.data.length, 'nothing is written past the end'); bound.data.set(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), at); } };
}
const scene = () => ({ list: [], add(m) { this.list.push(m); }, remove(m) { this.list = this.list.filter((q) => q !== m); } });
const square = (n = 1) => { const pos = [], idx = []; for (let k = 0; k < n; k++) { pos.push(0, 0, -k, 10, 0, -k, 10, 5, -k); idx.push(k * 3, k * 3 + 1, k * 3 + 2); } return { pos: new Float32Array(pos), nor: new Int8Array(n * 12).fill(9), idx: new Uint16Array(idx) }; };
const ATTRS = [['position', 'pos', 3], ['normal', 'nor', 4, 1]];
// the corners that a mesh would draw, read back from the card
function drawn(m) {
  const P = new Float32Array(m.geometry.attributes.position.buffer.data.buffer), I = new m.Num(m.geometry.index.buffer.data.buffer), size = m.Num.BYTES_PER_ELEMENT, out = [];
  for (let k = 0; k < m._multiDrawCount; k++) out.push([...I.subarray(m._multiDrawStarts[k] / size, m._multiDrawStarts[k] / size + m._multiDrawCounts[k])].map((i) => [...P.subarray(i * 3, i * 3 + 3)])); return out;
}
const looking = (x, y, tx, ty) => { const c = new THREE.PerspectiveCamera(60, 1, .1, 5000); c.position.set(x, 2, -y); c.lookAt(tx, 2, -ty); c.updateMatrixWorld(true); return c; };

test('pieces lie in one mesh, each where it belongs, and only those in sight are drawn, nearest first', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}); b.add(square(), 0, 900); b.add(square(), 0, 100); b.add(square(), 0, -300); assert.equal(s.list.length, 1); const m = s.list[0];
  m.onBeforeRender(null, null, looking(5, 0, 5, 50)); assert.deepEqual(drawn(m).map((t) => t[0]), [[0, 0, -100], [0, 0, -900]]); m.onBeforeRender(null, null, looking(5, 0, 5, -50)); assert.deepEqual(drawn(m).map((t) => t[0]), [[0, 0, 300]]);
});

test('a hidden piece is not drawn, and what a removed one leaves free is used again', () => {
  const s = scene(), b = new Batch(card(), s, ATTRS, {}), a = b.add(square(15000), 0, 100), c = b.add(square(), 0, 200), eye = looking(5, 0, 5, 50), m = s.list[0]; c.visible = false; m.onBeforeRender(null, null, eye); assert.equal(m._multiDrawCount, 1);
  a.remove(); c.visible = true; m.onBeforeRender(null, null, eye); assert.deepEqual(drawn(m).map((t) => t[0]), [[0, 0, -200]]); b.add(square(15000), 0, 300); assert.equal(s.list.length, 1);
});

test('a second mesh is opened when the first is full, also for one very large piece', () => { const s = scene(), b = new Batch(card(), s, ATTRS, {}); b.add(square(15000), 0, 0); b.add(square(15000), 0, 0); assert.equal(s.list.length, 2); b.add(square(30000), 0, 0); assert.equal(s.list.length, 3); });

test('free stretches grow together again', () => { const f = new Stretches(100), a = f.take(30), b = f.take(30), c = f.take(40); assert.equal(f.take(1), -1); f.give(a, 30); f.give(c, 40); f.give(b, 30); assert.deepEqual(f.free, [[0, 100]]); });

test('distant trees are joined over three by three tiles and drawn up again only where something changed', () => {
  let made = 0; const s = scene(), g = new Groves(s, { tileMesh: (l) => (made++, { n: l.length / 6, geometry: { dispose() {} } }) }), one = new Float32Array(6); for (let i = 0; i < 6; i++) g.set({ i, j: 0 }, one); g.update(); assert.deepEqual(s.list.map((m) => m.n), [3, 3]);
  g.set({ i: 4, j: 1 }, one); g.update(); g.update(); assert.equal(made, 3); assert.deepEqual(s.list.map((m) => m.n), [3, 4]);
});

test('corners that are there twice are kept once, and every triangle stays where it was', () => {
  const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1]), nor = new Int8Array(24), mat = new Uint8Array(24), all = new Uint32Array([0, 1, 2, 3, 5, 4, 2, 1, 0]); mat[4] = mat[12] = 7; const was = [...all].map((i) => [...pos.subarray(i * 3, i * 3 + 3), mat[i * 4]]);
  const g = once({ pos, nor, mat, idx: all.subarray(0, 6), mid: all.subarray(6), part: 5 }); assert.equal(g.pos.length, 12); assert.equal(g.part, 5); assert.deepEqual([...g.idx, ...g.mid].map((i) => [...g.pos.subarray(i * 3, i * 3 + 3), g.mat[i * 4]]), was);
  mat[4] = 9; assert.equal(once({ pos, nor, mat, idx: new Uint32Array([0, 1, 2, 3, 5, 4]) }).pos.length, 15, 'another surface keeps its own corner');
});
