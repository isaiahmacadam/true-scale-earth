// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Keeps hand-made models small in memory. A corner takes 12 bytes instead of 52, 16 in a shape that is longer than REACH, and flat panels share their corners.
import * as THREE from 'three';

// Loose triangles (nine numbers each) to a shape. Triangles that follow each other in one plane share corners; an edge between two planes stays sharp.
const MUCH = 2000, p = [], n = [], idx = [];                         // room to work in, used again for every shape; what a very large one needed is given back
export function weld(pos) {
  let from = 0, X = 0, Y = 0, Z = 0, end = 0, m = 0;
  for (let i = 0; i < pos.length; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    if (x * X + y * Y + z * Z < .99999) { from = end; X = x; Y = y; Z = z; }
    for (let k = i; k < i + 9; k += 3) {
      let j = from = Math.max(from, end - 8); while (j < end && (p[j * 3] !== pos[k] || p[j * 3 + 1] !== pos[k + 1] || p[j * 3 + 2] !== pos[k + 2])) j++;
      if (j === end) { const o = end++ * 3; p[o] = pos[k]; p[o + 1] = pos[k + 1]; p[o + 2] = pos[k + 2]; n[o] = X; n[o + 1] = Y; n[o + 2] = Z; } idx[m++] = j;
    }
  }
  const g = new THREE.BufferGeometry(), whole = (A, from, size) => { const a = new A(size); for (let i = 0; i < size; i++) a[i] = from[i]; return a; }; g.setAttribute('position', new THREE.BufferAttribute(whole(Float32Array, p, end * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(whole(Float32Array, n, end * 3), 3)); g.setIndex(new THREE.BufferAttribute(whole(end > 65535 ? Uint32Array : Uint16Array, idx, m), 1)); if (end > MUCH) p.length = n.length = idx.length = 0; return g;
}

// Colour and surface (roughness, metal, glow, finish, see Kit.add) stand once in a list that all shapes share, for the whole city
// has only some thousands of them. A corner keeps the number of its look and its direction together in 4 bytes: 13 bits for the
// look and 19 for the direction, one of 723 x 723 points on an unfolded octahedron. That is finer than a byte for each axis: a glossy
// hull shows every step in the direction as a band, so take nothing away from it.
const WIDE = 128, MOST = 1 << 13, HALF = 361, SIDE = HALF * 2 + 1, list = new Map(), looks = new Float32Array(MOST * 8);
let map = null;
const LOOKS = { uLooks: { get value() { if (!map) { map = new THREE.DataTexture(looks, WIDE * 2, MOST / WIDE, THREE.RGBAFormat, THREE.FloatType); map.needsUpdate = true; } return map; } } };
export const look = (i) => { const k = (i & MOST - 1) * 8; return { color: [...looks.subarray(k, k + 3)], kit: [...looks.subarray(k + 4, k + 8)] }; };
export const lookCount = () => list.size;

function number(c, k) {
  const key = [c[0], c[1], c[2]].map((v) => Math.round(Math.sqrt(Math.max(0, v)) * 255)).join() + '|' + [k[0], k[1], k[2], k[3]].map((v) => Math.round(v * 1e4)).join(); let i = list.get(key); if (i !== undefined) return i;
  if (list.size === MOST) { let best = 1e9; for (let j = 0; j < MOST; j++) { let d = 0; for (let q = 0; q < 3; q++) d += Math.abs(looks[j * 8 + q] - c[q]); for (let q = 0; q < 4; q++) d += Math.abs(looks[j * 8 + 4 + q] - k[q]) * 2; if (d < best) { best = d; i = j; } } return i; }      // full: the one most like it
  i = list.size; list.set(key, i); looks.set([c[0], c[1], c[2], 1, k[0], k[1], k[2], k[3]], i * 8); if (map) map.needsUpdate = true; return i;
}

export function unfold(d) { const a = d % SIDE / HALF - 1, b = Math.floor(d / SIDE) / HALF - 1, z = 1 - Math.abs(a) - Math.abs(b), t = Math.max(-z, 0), x = a - (a < 0 ? -t : t), y = b - (b < 0 ? -t : t), l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
// a direction to its number: of the four points around it, the one that is nearest
export function fold(x, y, z) {
  const l = HALF / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); let a = x * l, b = y * l, best = -2, d = 0; if (z < 0) [a, b] = [(HALF - Math.abs(b)) * (a < 0 ? -1 : 1), (HALF - Math.abs(a)) * (b < 0 ? -1 : 1)];
  a = Math.floor(a + HALF); b = Math.floor(b + HALF); for (let k = 0; k < 4; k++) { const e = Math.min(a + (k & 1), SIDE - 1) + Math.min(b + (k >> 1), SIDE - 1) * SIDE, u = unfold(e), near = u[0] * x + u[1] * y + u[2] * z; if (near > best) { best = near; d = e; } } return d;
}
// The same for the material: `color`, `kit` and `normal` read what the corner's number stands for. three.js shades a shape without
// a `normal` attribute flat, facet by facet, unless both halves of the shader are told that there is one.
const ROUND = '#undef FLAT_SHADED\n';
const LOOK = `${ROUND}#undef HAS_NORMAL
#define HAS_NORMAL
attribute vec2 look; uniform sampler2D uLooks;
vec4 look_(int k){ int i = int(look.x) & ${MOST - 1}; return texelFetch(uLooks, ivec2((i & ${WIDE - 1}) * 2 + k, i / ${WIDE}), 0); }
vec3 unfold(){ int d = int(look.x) >> 13 | int(look.y) << 3; vec3 n = vec3(vec2(float(d % ${SIDE}), float(d / ${SIDE})) / ${HALF}. - 1., 0.); n.z = 1. - abs(n.x) - abs(n.y); float t = max(-n.z, 0.); n.x += n.x < 0. ? t : -t; n.y += n.y < 0. ? t : -t; return normalize(n); }
#define color look_(0).rgb
#define kit look_(1)
#define normal unfold()
`;
export const compact = (h) => ({ ...h, vPars: LOOK + (h.vPars || ''), fPars: h.fPars?.startsWith(ROUND) ? h.fPars : ROUND + (h.fPars || ''), uniforms: { ...h.uniforms, ...LOOKS } });      // what patch() needs for a material that draws slim shapes

export function slim(g) {
  const { normal: n, color: c, kit: k } = g.attributes; if (!c || !k) return g; const out = new Uint16Array(n.count * 2), N = n.array, C = c.array, K = k.array; let was = -1, i = 0, d = 0;
  const same = (a, b) => C[a * 3] === C[b * 3] && C[a * 3 + 1] === C[b * 3 + 1] && C[a * 3 + 2] === C[b * 3 + 2] && K[a * 4] === K[b * 4] && K[a * 4 + 1] === K[b * 4 + 1] && K[a * 4 + 2] === K[b * 4 + 2] && K[a * 4 + 3] === K[b * 4 + 3];
  for (let v = 0; v < n.count; v++) {
    if (was < 0 || !same(v, was)) i = number(C.subarray(v * 3, v * 3 + 3), K.subarray(v * 4, v * 4 + 4)); if (was < 0 || N[v * 3] !== N[was * 3] || N[v * 3 + 1] !== N[was * 3 + 1] || N[v * 3 + 2] !== N[was * 3 + 2]) d = fold(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]);
    was = v; out[v * 2] = i | (d & 7) << 13; out[v * 2 + 1] = d >> 3;
  }
  for (const name of ['normal', 'color', 'kit']) g.deleteAttribute(name); g.setAttribute('look', new THREE.BufferAttribute(out, 2)); return g;
}

// Parts are made one by one, and where they meet, or where a shape came as loose triangles, the same corner is there several times: same place, same look, same
// direction. Here all of them become one, almost a fifth of all corners. Nothing in the picture changes.
export function share(g) {
  const { position: p, look: l, ...more } = g.attributes, i = g.index; if (!i || !l || !(p.array instanceof Int16Array) || p.itemSize !== 4 || Object.keys(more).length) return g;
  const n = p.count, A = new Uint32Array(p.array.buffer, p.array.byteOffset, n * 2), B = new Uint32Array(l.array.buffer, l.array.byteOffset, n), size = 4 << 31 - Math.clz32(n | 1), shift = Math.clz32(size) + 1, slot = new Int32Array(size).fill(-1), to = new Uint32Array(n); let m = 0;
  for (let v = 0; v < n; v++) { const a = A[v * 2], b = A[v * 2 + 1], c = B[v]; for (let h = Math.imul(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791), 2654435761) >>> shift; ; h = h + 1 & size - 1) { const q = slot[h]; if (q < 0) { slot[h] = to[v] = m; A[m * 2] = a; A[m * 2 + 1] = b; B[m++] = c; break; } if (A[q * 2] === a && A[q * 2 + 1] === b && B[q] === c) { to[v] = q; break; } } }
  if (m === n) return g; const I = i.array, J = m < 65536 ? new Uint16Array(I.length) : I; for (let k = 0; k < I.length; k++) J[k] = to[I[k]];
  g.setAttribute('position', new THREE.BufferAttribute(p.array.slice(0, m * 4), 4, true)); g.setAttribute('look', new THREE.BufferAttribute(l.array.slice(0, m * 2), 2)); g.setIndex(new THREE.BufferAttribute(J, 1)); return g;
}

// Places in 8 bytes instead of 12: steps of at most 8 mm, counted from the middle of the shape, and the object itself carries them back to
// metres. Shapes longer than `reach` stay as they are. Corners of up to 65,535 are also counted in 2 bytes instead of 4.
export const REACH = 500;
export function pack(mesh, reach = REACH, once = true) {
  const g = mesh.geometry, p = g.attributes.position, i = g.index; if (i && i.array.BYTES_PER_ELEMENT > 2 && p.count < 65536) g.setIndex(new THREE.BufferAttribute(new Uint16Array(i.array), 1));
  if (p.normalized || p.isInterleavedBufferAttribute) return mesh; g.computeBoundingBox(); const f = g.userData.frame, c = f ? new THREE.Vector3(...f.o) : g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3()), half = f ? f.half : Math.max(s.x, s.y, s.z) / 2; if (!f && !(half > 0 && half * 2 <= reach)) return mesh;      // frame: from split.js
  const P = new Int16Array(p.count * 4), o = [c.x, c.y, c.z]; for (let k = 0; k < p.count; k++) for (let a = 0; a < 3; a++) P[k * 4 + a] = Math.round((p.array[k * 3 + a] - o[a]) / half * 32767);
  g.setAttribute('position', new THREE.BufferAttribute(P, 4, true)); if (once) share(g); g.computeBoundingBox(); g.computeBoundingSphere(); mesh.position.copy(c); mesh.scale.setScalar(half); mesh.updateMatrix(); return mesh;
}
