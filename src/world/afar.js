// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hand-made buildings from far away. From a kilometre off a whole window is smaller than a dot of the screen, but each was still drawn, up to
// 95,000 triangles for a tower 40 dots high. Here every corner moves to the first one that lies in the same cube of CELL metres, and what has no
// surface left is dropped. Such shapes stand in where a dot covers most of a cube: nothing moves by more than a dot or two. Thin rods stay as they are. The small
// buildings of one neighbourhood are then a single object, because a phone can only draw some hundred things in time. A large one keeps its simple shape to itself.
import * as THREE from 'three';
import { pack } from './slim.js';
import { OFF, first, handOver, pixel, upTo } from './small.js';

export const CELL = 1, TOWN = 700;      // metres: the cubes, and how long a neighbourhood may be
export const LARGE = 24000;               // corner numbers (three for a triangle): a building with more keeps its simple shape among its own corners
const WIDE = 2.5;                        // metres: the larger cubes for a large building two or three kilometres away
const WORTH = .6;                       // a simple shape with more than this share of the triangles is not worth its memory

// Numbers for threes of whole numbers, in the order they come: the same three always get the same one. Much faster than a Map, and there are millions.
function numbers(n) {
  const size = 4 << 31 - Math.clz32(n | 1), slot = new Int32Array(size).fill(-1), T = new Int32Array(n * 3); let next = 0;
  return (a, b, c) => { for (let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & size - 1; ; h = h + 1 & size - 1) { const q = slot[h]; if (q < 0) { T.set([a, b, c], next * 3); return slot[h] = next++; } if (T[q * 3] === a && T[q * 3 + 1] === b && T[q * 3 + 2] === c) return q; } };
}

// `g`: a slim shape in the city's metres, before pack(). Gives back its triangles from afar as numbers of its own corners, or null where little would be saved.
// Every cube takes the place of the first corner found in it, and of all corners with one look the one nearest to that.
function coarse(g, cell, most = g.index.count) {
  const P = g.attributes.position.array, L = g.attributes.look.array, I = g.index.array, steps = g.userData.steps, rods = g.userData.rods || [], end = steps ? upTo(steps, OFF) : I.length, n = P.length / 3;
  const cube = new Int32Array(n).fill(-1), corner = new Int32Array(n), cubes = numbers(n), corners = numbers(n), faces = numbers(end / 3), from = [], best = [], near = [], out = []; let r = 0, all = 0;
  const thin = (i) => { while (r < rods.length && rods[r][1] <= i) r++; return r < rods.length && rods[r][0] <= i; };
  for (let i = 0; i < end; i++) {
    const v = I[i]; if (cube[v] >= 0 || thin(i)) continue; const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], c = cube[v] = cubes(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell)); if (c === from.length) from.push(v);
    const f = from[c] * 3, d = (P[f] - x) ** 2 + (P[f + 1] - y) ** 2 + (P[f + 2] - z) ** 2, q = corner[v] = corners(c, L[v * 2], L[v * 2 + 1]); if (q === best.length || d < near[q]) { best[q] = v; near[q] = d; }
  }
  r = 0; for (let i = 0; i < end; i += 3) {
    const u = I[i], v = I[i + 1], w = I[i + 2]; if (thin(i)) { out.push(u, v, w); continue; }
    const a = cube[u], b = cube[v], c = cube[w]; if (a === b || b === c || a === c) continue;
    if ((a < b && a < c ? faces(a, b, c) : b < c ? faces(b, c, a) : faces(c, a, b)) < all) continue; all++; out.push(best[corner[u]], best[corner[v]], best[corner[w]]);      // the same surface once more, seen from the same side, is left out
  }
  return out.length < most * WORTH ? out : null;
}
// The simple shape with corners of its own: { pos, look, index }. For small buildings, which can then be joined.
export function simple(g, cell = CELL) {
  const index = coarse(g, cell); if (!index) return null; const P = g.attributes.position.array, L = g.attributes.look.array, to = new Map(), pos = [], look = [];
  index.forEach((v, i) => { let q = to.get(v); if (q === undefined) { to.set(v, q = to.size); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); look.push(L[v * 2], L[v * 2 + 1]); } index[i] = q; }); return { pos, look, index };
}
// The simple shape behind the full one, among the same corners: that takes a third of the memory. `far` in its userData says where it lies (see lighten), and `far.next` where
// an even simpler one does, for a dot that covers most of a larger cube. `most`: how large those cubes are; a building of thin walls and narrow strips says `s.cubes = 1` in its
// model and does without them, or it would be torn open.
export function aside(g, cell = CELL, most = cell * WIDE) {
  const I = g.index.array, n = I.length, one = coarse(g, cell), two = most > cell ? coarse(g, most, one?.length) : null; if (!one?.length && !two?.length) return g; const parts = [[one, OFF], [two, OFF * WIDE]].filter(([p]) => p?.length), both = new I.constructor(parts.reduce((s, [p]) => s + p.length, n)); both.set(I);
  let at = n, far; for (const [p, off] of parts) { both.set(p, at); const s = { start: at, count: p.length, off }; if (far) far.next = s; else far = s; at += p.length; } g.setIndex(new THREE.BufferAttribute(both, 1)); g.userData.far = far; return g;
}

// Joins the simple shapes of all landmarks, neighbourhood by neighbourhood, once they are all there, and lets each one step aside for them.
export function distant(models) {
  const towns = [], size = new THREE.Vector3();
  for (const { userData: u } of models) {
    if (!u.afar) continue; const box = new THREE.Box3(); for (const m of u.afar.meshes) { m.updateWorldMatrix(true, false); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); }
    if (box.getSize(size).x > 2 * TOWN || size.z > 2 * TOWN) continue;      // spread over the whole city, never far away
    let t = towns.find((q) => { box.clone().union(q.box).getSize(size); return Math.max(size.x, size.z) <= TOWN; }); if (t) t.box.union(box); else towns.push(t = { box: box.clone(), list: [] }); t.list.push(u.afar); u.afar = null;
  }
  return towns.map(join).filter(Boolean);
}
function join({ list, box }) {
  const all = { pos: [], look: [], index: [] }; for (const s of list) { const n = all.pos.length / 3; for (const v of s.pos) all.pos.push(v); for (const v of s.look) all.look.push(v); for (const v of s.index) all.index.push(v + n); }
  return all.index.length ? stand(all, list.flatMap((s) => s.meshes), box) : null;
}
// The simple shape as an object that takes the place of `meshes`, which fill `box`, wherever that is far away.
export function stand({ pos, look, index }, meshes, box) {
  const geo = new THREE.BufferGeometry(), all = new THREE.Mesh(geo, meshes[0].material), eye = new THREE.Vector3(), count = index.length, far = (r, camera) => box.distanceToPoint(eye.setFromMatrixPosition(camera.matrixWorld)) * pixel(r, camera) > OFF;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('look', new THREE.Uint16BufferAttribute(look, 2)); geo.setIndex(index); pack(all, 2 * TOWN); geo.computeBoundingSphere(); handOver(geo); all.name = 'afar'; all.receiveShadow = true;
  all.onBeforeRender = (r, s, camera, g) => first(g, far(r, camera) ? count : 0);
  for (const m of meshes) { const own = m.onBeforeRender, n = m.geometry.index.count; m.onBeforeRender = (r, s, camera, g, ...more) => { if (far(r, camera)) return first(g, 0); first(g, n); own.call(m, r, s, camera, g, ...more); }; }
  return all;
}
