// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keeps hand-made models small in memory. A corner takes 12 bytes instead of 52, 16 in a shape that is longer than REACH, and flat panels share their corners.
import * as THREE from 'three';
import { whole } from '../core/bits.js';

// Loose triangles (nine numbers each) to a shape. Triangles that follow each other in one plane share corners; an edge between two planes stays sharp.
const MUCH = 90000, room = (most) => [new Float64Array(most), new Float64Array(most), new Uint32Array(most / 3)], ours = room(MUCH);      // room to work in, used again for every shape; a very large one gets its own
export function weld(pos) {
  const [p, n, idx] = pos.length > MUCH ? room(pos.length) : ours; let from = 0, X = 0, Y = 0, Z = 0, end = 0, m = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    if (x * X + y * Y + z * Z < .99999) { from = end; X = x; Y = y; Z = z; }
    for (let k = i; k < i + 9; k += 3) {
      let j = from = Math.max(from, end - 8); while (j < end && (p[j * 3] !== pos[k] || p[j * 3 + 1] !== pos[k + 1] || p[j * 3 + 2] !== pos[k + 2])) j++;
      if (j === end) { const o = end++ * 3; p[o] = pos[k]; p[o + 1] = pos[k + 1]; p[o + 2] = pos[k + 2]; n[o] = X; n[o + 1] = Y; n[o + 2] = Z; } idx[m++] = j;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.subarray(0, end * 3)), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n.subarray(0, end * 3)), 3)); g.setIndex(new THREE.BufferAttribute(new (end > 65535 ? Uint32Array : Uint16Array)(idx.subarray(0, m)), 1)); return g;
}

// Colour and surface (roughness, metal, glow, finish, see Kit.add) stand once in a list that all shapes share, for the whole city
// has only some thousands of them. A corner keeps the number of its look and its direction together in 4 bytes, as one number: the
// look, one of 9216, plus 9216 times the direction, one of 681 x 681 points on an unfolded octahedron. That fills the 4 bytes to
// the last percent. It is finer than a byte for each axis: a glossy hull shows every step in the direction as a band, so take
// nothing away from it, and the test for directions keeps its quarter of a degree.
const WIDE = 128, MOST = 9216, MISSES = 512, HALF = 340, SIDE = HALF * 2 + 1, list = new Map(), looks = new Float32Array(MOST * 8), names = new Array(MOST), users = new Int16Array(MOST), free = [];
let map = null, next = 0, alike = new Map();
const LOOKS = { uLooks: { get value() { if (!map) { map = new THREE.DataTexture(looks, WIDE * 2, MOST / WIDE, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true; } return map; } } };
export const look = (i) => { const k = i * 8; return { color: [...looks.subarray(k, k + 3)], kit: [...looks.subarray(k + 4, k + 8)] }; };
export const PLACES = MOST, lookCount = () => list.size, lookMost = () => next, lookMisses = () => alike.size;      // how many there are room for, how many are taken now, the most that were ever taken at the same time, and how many are remembered that found it full
export const apart = (a, b) => { const n = a + b * 65536; return [n % MOST, Math.floor(n / MOST)]; };      // the two halves of a corner's number, as slimming() writes them, to its look and its direction

// The places in the list that one building has. What stands only while somebody is near borrows them (see passing in later.js): they are counted by their users and come back
// with giveBack, or the list would fill up on a long ride. `keep`: a place for good, for everybody else. A look that found the list full has another one that stands in for it
// (`like`), and the building stays with that one until it is left, also if there is room again before it is finished: or one wall would have two colours.
export class Lent extends Set { constructor(keep = false) { super(); this.keep = keep; this.like = new Map(); } }
let asked = null; export const asking = (names, lent) => { asked = names && { names, lent }; };      // for a check: `names` gets every look that somebody asks for, whether it is in the list already or not, and `lent` borrows all of them, also for those who would keep theirs
const tone = (v) => Math.sqrt(Math.max(0, v)) * 255;
function number(c, k, lent) {
  const key = [c[0], c[1], c[2]].map((v) => Math.round(tone(v))).join() + '|' + [k[0], k[1], k[2], k[3]].map((v) => Math.round(v * 1e4)).join(); if (asked) { asked.names.add(key); ({ lent } = asked); } let i = lent.like.get(key) ?? list.get(key) ?? alike.get(key);
  if (i === undefined) if (free.length || next < MOST) { i = free.pop() ?? next++; list.set(key, i); names[i] = key; users[i] = 0; looks.set([c[0], c[1], c[2], 1, k[0], k[1], k[2], k[3]], i * 8); if (map) map.needsUpdate = true; } else { i = nearest(c, k); if (alike.size >= MISSES) alike.delete(alike.keys().next().value); alike.set(key, i); }      // the oldest one goes: a list that stays full would remember every colour that ever asked
  if (names[i] !== key) lent.like.set(key, i); if (lent.keep) users[i] = -1; else if (users[i] >= 0 && !lent.has(i)) { lent.add(i); users[i]++; } return i;
}
// full: the one most like it. Its finish and how far it stands out come first, for with another one it would look like something else. Asked once for each look, for it takes a while
function nearest(c, k) {
  const [r, g, b] = [c[0], c[1], c[2]].map(tone), out = Math.floor(k[0] / 2), fin = Math.floor(k[3]); let best = Infinity, i = 0;
  for (let j = 0, o = 0; j < MOST; j++, o += 8) { const d = (Math.floor(looks[o + 4] / 2) === out ? 0 : 1e4) + (Math.floor(looks[o + 7]) === fin ? 0 : 1e4) + Math.abs(tone(looks[o]) - r) + Math.abs(tone(looks[o + 1]) - g) + Math.abs(tone(looks[o + 2]) - b) + 100 * (Math.abs(looks[o + 4] - k[0]) + Math.abs(looks[o + 5] - k[1]) + Math.abs(looks[o + 6] - k[2]) + Math.abs(looks[o + 7] - k[3])); if (d < best) { best = d; i = j; } } return i;
}
export function giveBack(lent) { let any = false; for (const i of lent) if (users[i] > 0 && !--users[i]) { list.delete(names[i]); free.push(i); any = true; } lent.clear(); lent.like.clear(); if (any) alike.clear(); }

export function unfold(d) { const a = d % SIDE / HALF - 1, b = Math.floor(d / SIDE) / HALF - 1, z = 1 - Math.abs(a) - Math.abs(b), t = Math.max(-z, 0), x = a - (a < 0 ? -t : t), y = b - (b < 0 ? -t : t), l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
// a direction to its number: of the four points around it, the one that is nearest. The same sums as in unfold(), without a list for each: this runs for every corner of every building
export function fold(x, y, z) {
  const l = HALF / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); let a = x * l, b = y * l, best = -2, d = 0; if (z < 0) { const was = a; a = (HALF - Math.abs(b)) * (a < 0 ? -1 : 1); b = (HALF - Math.abs(was)) * (b < 0 ? -1 : 1); }
  a = Math.floor(a + HALF); b = Math.floor(b + HALF); for (let k = 0; k < 4; k++) { const e = Math.min(a + (k & 1), SIDE - 1) + Math.min(b + (k >> 1), SIDE - 1) * SIDE, p = e % SIDE / HALF - 1, q = Math.floor(e / SIDE) / HALF - 1, w = 1 - Math.abs(p) - Math.abs(q), t = Math.max(-w, 0), u = p - (p < 0 ? -t : t), v = q - (q < 0 ? -t : t), long = Math.hypot(u, v, w), near = u / long * x + v / long * y + w / long * z; if (near > best) { best = near; d = e; } } return d;
}
// The same for the material: `color`, `kit` and `normal` read what the corner's number stands for. three.js shades a shape without
// a `normal` attribute flat, facet by facet, unless both halves of the shader are told that there is one.
const ROUND = '#undef FLAT_SHADED\n';
const LOOK = `${ROUND}#undef HAS_NORMAL
#define HAS_NORMAL
attribute vec2 look; uniform sampler2D uLooks;
uint look_n(){ return uint(look.x) | uint(look.y) << 16; }
vec4 look_(int k){ int i = int(look_n() % ${MOST}u); return texelFetch(uLooks, ivec2((i & ${WIDE - 1}) * 2 + k, i / ${WIDE}), 0); }
vec3 unfold(){ int d = int(look_n() / ${MOST}u); vec3 n = vec3(vec2(float(d % ${SIDE}), float(d / ${SIDE})) / ${HALF}. - 1., 0.); n.z = 1. - abs(n.x) - abs(n.y); float t = max(-n.z, 0.); n.x += n.x < 0. ? t : -t; n.y += n.y < 0. ? t : -t; return normalize(n); }
#define color look_(0).rgb
#define kit look_(1)
#define normal unfold()
`;
export const compact = (h) => ({ ...h, vPars: LOOK + (h.vPars || ''), fPars: h.fPars?.startsWith(ROUND) ? h.fPars : ROUND + (h.fPars || ''), uniforms: { ...h.uniforms, ...LOOKS } });      // what patch() needs for a material that draws slim shapes

// The next three also come with pauses, for a model that is put together while somebody rides (see bits.js): so many corners at a time
const BIT = 8192;
// What only borrows its places gets a shape of its own, and the one it was made from keeps its colours: a model may use that one again on the next visit, when the
// places of this visit have long gone to somebody else.
export const slim = (g, lent) => whole(slimming(g, lent));
const another = (g) => { const o = new THREE.BufferGeometry(); o.attributes = { ...g.attributes }; o.index = g.index; o.groups = [...g.groups]; o.drawRange = { ...g.drawRange }; o.userData = { ...g.userData }; for (const k of ['boundingBox', 'boundingSphere']) o[k] = g[k]?.clone() ?? null; return o; };
export function* slimming(g, lent = new Lent(true)) {
  const { normal: n, color: c, kit: k } = g.attributes; if (!c || !k) return g; const out = new Uint16Array(n.count * 2), N = n.array, C = c.array, K = k.array; let was = -1, i = 0, d = 0;
  const same = (a, b) => C[a * 3] === C[b * 3] && C[a * 3 + 1] === C[b * 3 + 1] && C[a * 3 + 2] === C[b * 3 + 2] && K[a * 4] === K[b * 4] && K[a * 4 + 1] === K[b * 4 + 1] && K[a * 4 + 2] === K[b * 4 + 2] && K[a * 4 + 3] === K[b * 4 + 3];
  for (let v = 0; v < n.count; v++) {
    if (v % BIT === BIT - 1) yield; if (was < 0 || !same(v, was)) i = number(C.subarray(v * 3, v * 3 + 3), K.subarray(v * 4, v * 4 + 4), lent); if (was < 0 || N[v * 3] !== N[was * 3] || N[v * 3 + 1] !== N[was * 3 + 1] || N[v * 3 + 2] !== N[was * 3 + 2]) d = fold(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
    was = v; const all = i + d * MOST; out[v * 2] = all & 65535; out[v * 2 + 1] = all >>> 16;
  }
  const to = lent.keep ? g : another(g); for (const name of ['normal', 'color', 'kit']) to.deleteAttribute(name); to.setAttribute('look', new THREE.BufferAttribute(out, 2)); return to;
}

// Parts are made one by one, and where they meet, or where a shape came as loose triangles, the same corner is there several times: same place, same look, same
// direction. Here all of them become one, almost a fifth of all corners. Nothing in the picture changes.
export const share = (g) => whole(sharing(g));
export function* sharing(g) {
  const { position: p, look: l, ...more } = g.attributes, i = g.index; if (!i || !l || !(p.array instanceof Int16Array) || p.itemSize !== 4 || Object.keys(more).length) return g;
  const n = p.count, A = new Uint32Array(p.array.buffer, p.array.byteOffset, n * 2), B = new Uint32Array(l.array.buffer, l.array.byteOffset, n), size = 4 << 31 - Math.clz32(n | 1), shift = Math.clz32(size) + 1, slot = new Int32Array(size).fill(-1), to = new Uint32Array(n); let m = 0;
  for (let v = 0; v < n; v++) { if (v % BIT === BIT - 1) yield; const a = A[v * 2], b = A[v * 2 + 1], c = B[v]; for (let h = Math.imul(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791), 2654435761) >>> shift; ; h = h + 1 & size - 1) { const q = slot[h]; if (q < 0) { slot[h] = to[v] = m; A[m * 2] = a; A[m * 2 + 1] = b; B[m++] = c; break; } if (A[q * 2] === a && A[q * 2 + 1] === b && B[q] === c) { to[v] = q; break; } } }
  if (m === n) return g; yield; const I = i.array, J = m < 65536 ? new Uint16Array(I.length) : I; for (let k = 0; k < I.length; k++) J[k] = to[I[k]];
  g.setAttribute('position', new THREE.BufferAttribute(p.array.slice(0, m * 4), 4, true)); g.setAttribute('look', new THREE.BufferAttribute(l.array.slice(0, m * 2), 2)); g.setIndex(new THREE.BufferAttribute(J, 1)); return g;
}

// Places in 8 bytes instead of 12: steps of at most 8 mm, counted from the middle of the shape, and the object itself carries them back to
// metres. Shapes longer than `reach` stay as they are. Corners of up to 65,535 are also counted in 2 bytes instead of 4.
export const REACH = 500;
export const pack = (mesh, reach, once) => whole(packing(mesh, reach, once));
export function* packing(mesh, reach = REACH, once = true) {
  const g = mesh.geometry, p = g.attributes.position, i = g.index; if (i && i.array.BYTES_PER_ELEMENT > 2 && p.count < 65536) g.setIndex(new THREE.BufferAttribute(new Uint16Array(i.array), 1));
  if (p.normalized || p.isInterleavedBufferAttribute) return mesh; if (!g.boundingBox) yield* bounds(g); const f = g.userData.frame, c = f ? new THREE.Vector3(...f.o) : g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3()), half = f ? f.half : Math.max(s.x, s.y, s.z) / 2; if (!f && !(half > 0 && half * 2 <= reach)) return mesh;      // frame: from split.js
  const P = new Int16Array(p.count * 4), o = [c.x, c.y, c.z]; for (let k = 0; k < p.count; k++) { if (k % BIT === BIT - 1) yield; for (let a = 0; a < 3; a++) P[k * 4 + a] = Math.round((p.array[k * 3 + a] - o[a]) / half * 32767); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 4, true)); if (once) yield* sharing(g); yield* bounds(g); mesh.position.copy(c); mesh.scale.setScalar(half); mesh.updateMatrix(); return mesh;
}

// The box around a shape and the ball around that box, the same that three.js finds, but read straight from the numbers and not corner by corner
export function* bounds(g) {
  const p = g.attributes.position, { array: P, itemSize: w, count: n } = p; if (!n || p.isInterleavedBufferAttribute || g.morphAttributes.position) { g.computeBoundingBox(); return g.computeBoundingSphere(); }
  const one = p.normalized ? 32767 : 1; let a = Infinity, b = a, c = a, A = -a, B = A, C = A; for (let i = 0; i < n * w; i += w) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < a) a = x; if (x > A) A = x; if (y < b) b = y; if (y > B) B = y; if (z < c) c = z; if (z > C) C = z; }
  yield; const box = g.boundingBox ||= new THREE.Box3(), ball = g.boundingSphere ||= new THREE.Sphere(); box.min.set(a / one, b / one, c / one); box.max.set(A / one, B / one, C / one); const { x: X, y: Y, z: Z } = box.getCenter(ball.center);
  let far = 0; for (let i = 0; i < n * w; i += w) { const x = P[i] / one - X, y = P[i + 1] / one - Y, z = P[i + 2] / one - Z, d = x * x + y * y + z * z; if (d > far) far = d; } ball.radius = Math.sqrt(far);
}
