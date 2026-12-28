// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One drawing order for a whole city's worth of one kind of shape. Every tile brings its own walls and streets, and asking the
// graphics card for each of them apart costs more time than drawing them. Here they lie one after another in a few large
// buffers, and one order names all the pieces that are in sight, nearest first.
import * as THREE from 'three';
import { shadesBox } from './small.js';
import { BLOCK } from '../city/tuck.js';
import { APPLE } from '../core/order.js';

// Shapes come tucked (see city/tuck.js): `place` holds steps from the middle of the corner's block and the direction. The number of the corner tells
// the block, so a piece starts at a multiple of BLOCK. three.js would look up a matrix here for every piece.
THREE.ShaderChunk.batching_pars_vertex = `#ifdef USE_BATCHING
attribute vec4 place; uniform highp sampler2D batchingTexture;
vec3 turn_(int w){ vec3 n = vec3(w & 255, 0, w >> 8 & 255) / 127. - 1.; n.y = 1. - abs(n.x) - abs(n.z); float t = max(-n.y, 0.); n.x += n.x < 0. ? t : -t; n.z += n.z < 0. ? t : -t; return normalize(n); }
#define position place.xyz
#define normal turn_(int(place.w))
#endif`;
THREE.ShaderChunk.batching_vertex = `#ifdef USE_BATCHING
vec4 at_ = texelFetch(batchingTexture, ivec2(gl_VertexID / ${BLOCK}, 0), 0); mat4 batchingMatrix = mat4(at_.w, 0., 0., 0., 0., at_.w, 0., 0., 0., 0., at_.w, 0., at_.xyz, 1.);
#endif`;

const LONG = 1500, LOW = .06;                               // metres away, and metres up for each of them
const ROOM = (1 << 16) - BLOCK;                               // corners in one buffer: as many as a number of two bytes can name. The very last number means the start of a new strip
const REST = 20000;                                          // ms without a change, then a shelf lets go of its own copy of the numbers
const GL = { Uint32Array: [5125, 4], Uint16Array: [5123, 2], Int16Array: [5122, 2], Int8Array: [5120, 1], Uint8Array: [5121, 1] };

// Free stretches of a buffer: the first one that is long enough is used, and what is given back joins its neighbours.
export class Stretches {
  constructor(size) { this.free = [[0, size]]; this.size = size; }
  take(n) { const i = this.free.findIndex(([a, b]) => b - a >= n); if (i < 0) return -1; const s = this.free[i], at = s[0]; s[0] += n; if (s[0] === s[1]) this.free.splice(i, 1); return at; }
  left() { return this.free.reduce((n, [a, b]) => n + b - a, 0); }
  give(at, n) { if (!n) return; this.free.push([at, at + n]); this.free.sort((p, q) => p[0] - q[0]); for (let i = this.free.length - 1; i > 0; i--) if (this.free[i - 1][1] === this.free[i][0]) { this.free[i - 1][1] = this.free[i][1]; this.free.splice(i, 1); } }
}

const M = new THREE.Matrix4(), V = new THREE.Vector3(), frustum = new THREE.Frustum();

// A mesh of tucked shapes that draws several stretches of its corner numbers in one order. A piece has a box on the map (`box`), where its numbers
// start (`from`), how many there are (`count`) and whether it is wanted (`visible`). table: where the blocks lie.
export class Pieces extends THREE.Mesh {
  constructor(geo, mat, table, pieces = []) {
    super(geo, mat); this.isBatchedMesh = true; this._colorsTexture = null; this.pieces = pieces; this.matrixAutoUpdate = false; this.boundingSphere = geo.boundingSphere || new THREE.Sphere(); this.room(pieces.length); this._multiDrawCount = 0;
    this.table = table; this._matricesTexture = new THREE.DataTexture(table, table.length / 4, 1, THREE.RGBAFormat, THREE.FloatType); this._matricesTexture.needsUpdate = true;      // three.js hands it to the shader under this name
  }
  // A second row tells each block of ground corners where its tile's markings
  // begin below it. The same sampler reads both, including on a phone.
  markings(block, blocks, x, y, strokes) {
    this.ink ||= new Map();
    if (strokes) this.ink.set(block, { blocks, x, y, strokes });
    else if (!this.ink.delete(block)) return;
    const width = Math.max(256, this.table.length / 4), row = width * 4;
    let size = row * 2;
    for (const p of this.ink.values()) size += p.strokes.length;
    const height = this.ink.size ? Math.ceil(size / row) : 1;
    const data = new Float32Array(height * row); data.set(this.table);
    let start = 2 * row;
    for (const [first, p] of this.ink) {
      for (let k = first; k < first + p.blocks; k++) data.set([p.x, p.y, start / 4, 0], row + k * 4);
      data.set(p.strokes, start);
      p.strokes = data.subarray(start, start + p.strokes.length); start += p.strokes.length;
    }
    this.table = data.subarray(0, this.table.length);
    const texture = this._matricesTexture;
    texture.dispose(); texture.image = { data, width, height }; texture.needsUpdate = true;
    return this.ink.get(block)?.strokes;
  }
  room(n) { n *= 2; if (!(this._multiDrawStarts?.length >= n)) { this._multiDrawStarts = new Int32Array(n + 32); this._multiDrawCounts = new Int32Array(n + 32); } }      // two stretches at most for each piece
  // The inner sides and tops of parapets are a stretch of their own (`edge`): nobody sees them from below the lowest of these roofs (`lid`, m), so a street costs nothing. They throw no shadow, the wall outside does.
  // which pieces to draw for this camera. A piece may have a simpler version of itself (`less`): it does where the eye looks flat along it from afar
  pick(camera, wanted) {
    frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); V.setFromMatrixPosition(camera.matrixWorld); let n = 0;
    for (const p of this.pieces) { p.now = p.visible && frustum.intersectsBox(p.box) && (!wanted || wanted(p)); if (p.now) p.away = p.box.distanceToPoint(V); } this.pieces.sort((a, b) => a.away - b.away);
    for (const p of this.pieces) if (p.now) { const q = p.less && p.away > LONG && V.y - p.box.min.y < p.away * LOW ? p.less : p; this._multiDrawStarts[n] = q.from * this.Num.BYTES_PER_ELEMENT; this._multiDrawCounts[n++] = q.count; if (p.edge && !wanted && V.y > p.lid && p.away < this.rim) { this._multiDrawStarts[n] = p.edge.from * this.Num.BYTES_PER_ELEMENT; this._multiDrawCounts[n++] = p.edge.count; } } this._multiDrawCount = n;
  }
  onBeforeRender(r, s, camera) { this.pick(camera); }
  onBeforeShadow(r, o, camera, light) { this.pick(light, (p) => shadesBox(p.box, camera, light)); }
}

// One set of buffers and the mesh that draws from them. `like` is one piece's arrays, `attrs` as in Batch.
// whole: the corner numbers are kept here as well, and sent as a whole when some of them have changed: see core/numbers.js. As long as the shelf changes now and then, or for good (`keep`).
class Shelf extends Pieces {
  constructor(gl, attrs, like, mat, corners, numbers, { whole, keep, rim } = {}) {
    super(new THREE.BufferGeometry(), mat, new Float32Array(Math.ceil(corners / BLOCK) * 4)); this.gl = gl; this.corners = new Stretches(corners); this.numbers = new Stretches(numbers); this.frustumCulled = false;
    for (const [k, src, n, norm] of attrs) this.geometry.setAttribute(k, this.buffer(like[src].constructor.name, n, corners, norm)); this.geometry.attributes.position = this.geometry.attributes.normal = this.geometry.attributes.place; this.Num = corners > ROOM ? Uint32Array : Uint16Array; this.geometry.setIndex(this.buffer(this.Num.name, 1, numbers, false, gl.ELEMENT_ARRAY_BUFFER));
    this.whole = whole; this.keep = keep; this.rim = rim; this.own = whole ? new this.Num(numbers) : null; this.fresh = false; this.last = 0;
  }
  // Three.js remembers what it has connected, so its connections are set aside while ours are made.
  apart(target, b, work) { const { gl } = this, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING), old = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bindVertexArray(null); gl.bindBuffer(target, b); work(gl); gl.bindBuffer(target, null); gl.bindBuffer(gl.ARRAY_BUFFER, old); gl.bindVertexArray(was); }
  buffer(kind, n, count, norm = false, target = this.gl.ARRAY_BUFFER) { const { gl } = this, [type, size] = GL[kind], b = gl.createBuffer(); this.apart(target, b, () => gl.bufferData(target, count * n * size, gl.STATIC_DRAW)); return Object.assign(new THREE.GLBufferAttribute(b, type, n, size, count, norm), { target }); }
  // everything back to the graphics card
  drop() { this.geometry.dispose(); this._matricesTexture.dispose(); for (const a of new Set([...Object.values(this.geometry.attributes), this.geometry.index])) this.gl.deleteBuffer(a.buffer); }
  fill(a, at, data) { this.apart(a.target, a.buffer, (gl) => gl.bufferSubData(a.target, at * a.itemSize * a.elementSize, data)); }
  // the numbers of one piece. Whoever changes a shelf that has let go of its copy waits for the graphics card once
  number(at, data) {
    const a = this.geometry.index; if (!this.whole) return this.fill(a, at, data); if (!this.own) { this.own = new this.Num(a.count); this.apart(a.target, a.buffer, (gl) => gl.getBufferSubData(a.target, 0, this.own)); }
    this.own.set(data, at); this.fresh = true; this.last = performance.now();
  }
  pick(camera, wanted) {
    if (this.fresh) { const a = this.geometry.index; this.fresh = false; this.apart(a.target, a.buffer, (gl) => gl.bufferData(a.target, this.own, gl.STATIC_DRAW)); } else if (this.own && !this.keep && performance.now() - this.last > REST) this.own = null;
    super.pick(camera, wanted);
  }
}

// where the numbers from `at` on (six for each box, x y z of its corners) put a box on the map for a shape that stands at x, y
export const boxAt = (s, at, x, y) => new THREE.Box3(new THREE.Vector3(s[at] + x, s[at + 1], s[at + 2] - y), new THREE.Vector3(s[at + 3] + x, s[at + 4], s[at + 5] - y));

// `attrs` lists [name in the shader, name in the data, numbers per corner, whether they are shares of one]; one of them is `place`.
// `room` is how many corners a buffer holds, `each` how many numbers there usually are for each of them,
// `keep` whether its pieces come and go all the time, `whole` whether this is one of Apple's devices, see Shelf,
// `rim` from how many metres on the edge of a flat roof is less than a dot wide, see rims() in city/flats.js,
// `reach` how many metres apart two neighbours in a buffer may lie, unless a quarter of it is still free: a small gap is not worth a tile from the other side of the city.
export class Batch {
  constructor(gl, scene, attrs, mat, { cast = false, order = 0, room = ROOM, each = 3, reach = Infinity, keep = false, whole = APPLE, rim = 450 } = {}) { Object.assign(this, { gl, scene, attrs, mat, cast, order, room, each, reach, keep, whole, rim }); this.shelves = []; this.sum = this.ever = 0; }
  // The buffers, first the one that holds the piece nearest to this box: neighbours are seen together, and throw their shadows together
  near(box) { const x = box.min.x + box.max.x, z = box.min.z + box.max.z, far = (s) => { let d = Infinity; for (const { box: b } of s.pieces) d = Math.min(d, Math.hypot(b.min.x + b.max.x - x, b.min.z + b.max.z - z) / 2); return d; }; return this.shelves.map((s) => [far(s), s]).filter(([d, s]) => d <= this.reach || s.corners.left() > s.corners.size / 4).sort(([a], [b]) => (a > this.reach) - (b > this.reach) || a - b).map(([, s]) => s); }
  // Adds the tucked shape `d`, which stands at x, y. What comes back can be hidden (visible) and taken out again (remove). An empty shelf is given up.
  // `rest` is how many more are still to come: for the last ones no whole buffer is opened.
  add(d, x, y, rest = Infinity) {
    const n = d.place.length / 4, k = d.idx.length, h = k + (d.mid?.length || 0), m = h + (d.edge?.length || 0), box = boxAt(d.span, 0, x, y);
    let shelf, at = -1, from = -1; for (shelf of this.near(box)) { at = shelf.corners.take(n); if (at < 0) continue; from = shelf.numbers.take(m); if (from >= 0) break; shelf.corners.give(at, n); at = -1; }
    this.sum += n; this.ever++; const room = Math.max(n, Math.min(this.room, Math.ceil((n + rest * this.sum / this.ever) / BLOCK) * BLOCK));
    if (at < 0) { shelf = new Shelf(this.gl, this.attrs, d, this.mat, room, Math.max(Math.ceil(room * this.each), m), this); shelf.castShadow = this.cast; shelf.receiveShadow = true; shelf.renderOrder = this.order; this.scene.add(shelf); this.shelves.push(shelf); at = shelf.corners.take(n); from = shelf.numbers.take(m); }
    for (const [k, src] of this.attrs) shelf.fill(shelf.geometry.attributes[k], at, d[src]); for (let i = 0; i < d.table.length; i += 4) shelf.table.set([d.table[i] + x, d.table[i + 1], d.table[i + 2] - y, d.table[i + 3]], at / BLOCK * 4 + i); shelf._matricesTexture.needsUpdate = true;
    const idx = new shelf.Num(m); for (let i = 0; i < m; i++) idx[i] = (i < k ? d.idx[i] : i < h ? d.mid[i - k] : d.edge[i - h]) + at; shelf.number(from, idx);
    const p = { box, from, markings: (data) => shelf.markings(at / BLOCK, n / BLOCK, x, y, data), count: k, less: h > k ? { from: from + k, count: h - k } : null, edge: m > h ? { from: from + h, count: m - h } : null, lid: d.lid, visible: true, away: 0, remove: () => { shelf.pieces = shelf.pieces.filter((q) => q !== p); shelf.corners.give(at, n); shelf.numbers.give(from, m); if (!shelf.pieces.length && this.shelves.includes(shelf)) { this.shelves = this.shelves.filter((q) => q !== shelf); this.scene.remove(shelf); shelf.drop(); } } }; shelf.pieces.push(p); shelf.room(shelf.pieces.length); return p;
  }
}
