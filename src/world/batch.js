// One drawing order for a whole city's worth of one kind of shape. Every tile brings its own walls and streets, and asking the
// graphics card for each of them apart costs more time than drawing them. Here they lie one after another in a few large
// buffers, and one order names all the pieces that are in sight, nearest first.
import * as THREE from 'three';
import { shadesBox } from './small.js';

// three.js looks up a place in the world for every piece. Ours are already where they belong, so that work is left out.
THREE.ShaderChunk.batching_pars_vertex = ''; THREE.ShaderChunk.batching_vertex = '#ifdef USE_BATCHING\nmat4 batchingMatrix = mat4(1.);\n#endif';

const ROOM = 1 << 16;                                         // corners in one buffer: as many as a number of two bytes can name
const GL = { Float32Array: [5126, 4], Uint32Array: [5125, 4], Uint16Array: [5123, 2], Int8Array: [5120, 1], Uint8Array: [5121, 1] };

// Free stretches of a buffer: the first one that is long enough is used, and what is given back joins its neighbours.
export class Stretches {
  constructor(size) { this.free = [[0, size]]; this.size = size; }
  take(n) { const i = this.free.findIndex(([a, b]) => b - a >= n); if (i < 0) return -1; const s = this.free[i], at = s[0]; s[0] += n; if (s[0] === s[1]) this.free.splice(i, 1); return at; }
  give(at, n) { if (!n) return; this.free.push([at, at + n]); this.free.sort((p, q) => p[0] - q[0]); for (let i = this.free.length - 1; i > 0; i--) if (this.free[i - 1][1] === this.free[i][0]) { this.free[i - 1][1] = this.free[i][1]; this.free.splice(i, 1); } }
}

const M = new THREE.Matrix4(), V = new THREE.Vector3(), frustum = new THREE.Frustum();

// One set of buffers and the mesh that draws from them. `like` is one piece's arrays, `attrs` as in Batch.
class Shelf extends THREE.Mesh {
  constructor(gl, attrs, like, mat, corners, numbers) {
    super(new THREE.BufferGeometry(), mat); this.isBatchedMesh = true; this._colorsTexture = null; this.gl = gl; this.pieces = []; this.corners = new Stretches(corners); this.numbers = new Stretches(numbers); this.frustumCulled = false; this.matrixAutoUpdate = false; this.boundingSphere = new THREE.Sphere();
    for (const [k, src, n, norm] of attrs) this.geometry.setAttribute(k, this.buffer(like[src].constructor.name, n, corners, norm)); this.Num = corners > ROOM ? Uint32Array : Uint16Array; this.geometry.setIndex(this.buffer(this.Num.name, 1, numbers, false, gl.ELEMENT_ARRAY_BUFFER)); this._multiDrawStarts = new Int32Array(0); this._multiDrawCounts = new Int32Array(0); this._multiDrawCount = 0;
  }
  // Three.js remembers what it has connected, so its connections are set aside while ours are made.
  apart(target, b, work) { const { gl } = this, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING), old = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bindVertexArray(null); gl.bindBuffer(target, b); work(gl); gl.bindBuffer(target, null); gl.bindBuffer(gl.ARRAY_BUFFER, old); gl.bindVertexArray(was); }
  buffer(kind, n, count, norm = false, target = this.gl.ARRAY_BUFFER) { const { gl } = this, [type, size] = GL[kind], b = gl.createBuffer(); this.apart(target, b, () => gl.bufferData(target, count * n * size, gl.STATIC_DRAW)); return Object.assign(new THREE.GLBufferAttribute(b, type, n, size, count, norm), { target }); }
  fill(a, at, data) { this.apart(a.target, a.buffer, (gl) => gl.bufferSubData(a.target, at * a.itemSize * a.elementSize, data)); }
  // which pieces to draw for this camera
  pick(camera, wanted) {
    frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); V.setFromMatrixPosition(camera.matrixWorld); let n = 0;
    for (const p of this.pieces) { p.now = p.visible && frustum.intersectsBox(p.box) && (!wanted || wanted(p)); if (p.now) p.away = p.box.distanceToPoint(V); } this.pieces.sort((a, b) => a.away - b.away);
    for (const p of this.pieces) if (p.now) { this._multiDrawStarts[n] = p.from * this.Num.BYTES_PER_ELEMENT; this._multiDrawCounts[n++] = p.count; } this._multiDrawCount = n;
  }
  onBeforeRender(r, s, camera) { this.pick(camera); }
  onBeforeShadow(r, o, camera, light) { this.pick(light, (p) => shadesBox(p.box, camera, light)); }
}

// `attrs` lists [name in the shader, name in the data, numbers per corner, whether they are shares of one]; the first is the place.
// `room` is how many corners a buffer holds, `each` how many numbers there usually are for each of them.
export class Batch {
  constructor(gl, scene, attrs, mat, { cast = false, order = 0, room = ROOM, each = 3 } = {}) { Object.assign(this, { gl, scene, attrs, mat, cast, order, room, each }); this.shelves = []; }
  // Adds the shape `d`, which stands at x, y. What comes back can be hidden (visible) and taken out again (remove).
  add(d, x, y) {
    const pos = d.pos.slice(), n = pos.length / 3, m = d.idx.length, box = new THREE.Box3(); for (let i = 0; i < pos.length; i += 3) { pos[i] += x; pos[i + 2] -= y; box.expandByPoint(V.set(pos[i], pos[i + 1], pos[i + 2])); }
    let shelf, at = -1, from = -1; for (shelf of this.shelves) { at = shelf.corners.take(n); if (at < 0) continue; from = shelf.numbers.take(m); if (from >= 0) break; shelf.corners.give(at, n); at = -1; }
    if (at < 0) { shelf = new Shelf(this.gl, this.attrs, d, this.mat, Math.max(this.room, n), Math.max(Math.ceil(this.room * this.each), m)); shelf.castShadow = this.cast; shelf.receiveShadow = true; shelf.renderOrder = this.order; this.scene.add(shelf); this.shelves.push(shelf); at = shelf.corners.take(n); from = shelf.numbers.take(m); }
    for (const [k, src] of this.attrs) shelf.fill(shelf.geometry.attributes[k], at, src === this.attrs[0][1] ? pos : d[src]); const idx = new shelf.Num(m); for (let i = 0; i < m; i++) idx[i] = d.idx[i] + at; shelf.fill(shelf.geometry.index, from, idx);
    const p = { box, from, count: m, visible: true, away: 0, remove: () => { shelf.pieces = shelf.pieces.filter((q) => q !== p); shelf.corners.give(at, n); shelf.numbers.give(from, m); } }; shelf.pieces.push(p); if (shelf.pieces.length > shelf._multiDrawStarts.length) { shelf._multiDrawStarts = new Int32Array(shelf.pieces.length + 32); shelf._multiDrawCounts = new Int32Array(shelf.pieces.length + 32); } return p;
  }
}
