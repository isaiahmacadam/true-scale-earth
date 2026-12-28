// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Leaves out what is too small to see. A model's parts lie in memory from the largest to the smallest (see Kit.build), so
// drawing only the first ones leaves out bolts, rails and thin rods where each would cover less than a pixel.
import * as THREE from 'three';
import { U } from '../core/shared.js';

// how large a closed part looks, in metres: the side of a square with a quarter of its surface, or four times the width of a
// rod if that is less; loose panels always stay
export function sizeOf(g) {
  if (g.userData.panel) return Infinity; const p = g.attributes.position.array, i = g.index.array; let a = 0;
  for (let t = 0; t < i.length; t += 3) { const q = i[t] * 3, r = i[t + 1] * 3, s = i[t + 2] * 3, ux = p[r] - p[q], uy = p[r + 1] - p[q + 1], uz = p[r + 2] - p[q + 2], vx = p[s] - p[q], vy = p[s + 1] - p[q + 1], vz = p[s + 2] - p[q + 2]; a += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; }
  return Math.min(Math.sqrt(a) / 2, (g.userData.thick ?? Infinity) * 4);
}

// how many corners to draw so that everything of at least `size` metres is there; `steps` is [[size, corners up to its end], ...]
export function upTo(steps, size) { let a = 0, b = steps.length; while (a < b) { const m = (a + b) >> 1; if (steps[m][0] >= size) a = m + 1; else b = m; } return a ? steps[a - 1][1] : 0; }

// a second geometry on the same corners, without the parts below `size`
export function without(geo, size) { const g = new THREE.BufferGeometry(); g.attributes = { ...geo.attributes }; g.index = new THREE.BufferAttribute(geo.index.array.slice(0, upTo(geo.userData.steps, size)), 1); g.boundingSphere = geo.boundingSphere; return g; }

export const simplest = (far, dot) => !far || dot <= far.off ? null : far.next && dot > far.next.off ? far.next : far;      // which of the simple shapes stands in where a dot covers that many metres
export const OFF = .8;      // metres one dot of the screen covers where the simple shapes of afar.js take over
const eye = new THREE.Vector3(), box = new THREE.Box3(), SPECK = 1.5;
// metres covered by one pixel at the nearest point of a box, and the way there
export function away(mesh, camera) { box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld); return box.distanceToPoint(eye.setFromMatrixPosition(camera.matrixWorld)); }
export const pixel = (renderer, camera) => 2 / (camera.projectionMatrix.elements[5] * (renderer.tall || renderer.domElement.height));

// Does the shadow of a box fall where the shadow map is used, within `reach` of the viewer? Further off the shadow from the city's
// height map takes over. The box is moved along the light, step by step, until it is below the ground it stands on.
export function shades(mesh, camera, light, reach) { if (mesh.boundingBox) return shadesBox(box.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld), camera, light, reach);      // many copies: all of them together
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); return shadesBox(box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld), camera, light, reach); }
// Metres from the eye in which a shadow can be seen: the map of `light` ends at `to` metres ahead of the eye, and the corners of the picture are further away than its middle
const within = (camera, light) => { const p = camera.projectionMatrix.elements; return Math.min(U.uSunFar.value + 20, (light.to ?? 190) * Math.hypot(1, 1 / p[0], 1 / p[5])); };
export function shadesBox(box, camera, light, reach = within(camera, light)) {
  eye.setFromMatrixPosition(camera.matrixWorld); const e = light.matrixWorld.elements, h = box.max.y - box.min.y, far = Math.min(700, h / Math.max(.05, e[9])), n = Math.ceil(far / 80), d = far / n;
  for (let i = 0; i <= n; i++) { if (box.distanceToPoint(eye) < reach + d / 2) return true; eye.x += e[8] * d; eye.y += e[9] * d; eye.z += e[10] * d; } return false;
}

// The sun has one shadow map for what lies near the viewer and one for what is farther (`from` and `to`, metres ahead of the eye, see
// sky.js). Does the shadow of something small, `size` metres around x, y, z, show in the map that `light` looks at?
export function inMap(x, y, z, size, eye, light) {
  const v = light.matrixWorldInverse.elements, p = light.projectionMatrix.elements, e = eye.matrixWorldInverse.elements, l = light.matrixWorld.elements;
  if (Math.abs((v[0] * x + v[4] * y + v[8] * z + v[12]) * p[0] + p[12]) > 1 + size * p[0] || Math.abs((v[1] * x + v[5] * y + v[9] * z + v[13]) * p[5] + p[13]) > 1 + size * p[5]) return false;
  const here = -(e[2] * x + e[6] * y + e[10] * z + e[14]), there = here + (e[2] * l[8] + e[10] * l[10]) * (2 * size + 1) / Math.max(.05, l[9]);      // metres ahead of the eye: the thing, and the end of its shadow on the ground
  return Math.max(here, there) + size > (light.from ?? -Infinity) && Math.min(here, there) - size < (light.to ?? Infinity);
}

// Draws only the first `n` corners of a shape. With none, a range that ends before it starts: three.js then leaves the call out,
// while a range of 0 would still go to the graphics card.
export const first = (g, n) => n ? g.setDrawRange(0, n) : g.setDrawRange(1, -1);

// Two-sided buildings include open sheets. Keep both sides in the map, but put the missing
// depth guard on the building itself, so a shoe beside it can still cast right down to the ground.
// Three sets modelViewMatrix afresh before each shadow and colour draw. Only its light-space
// depth changes, never the outline, world position, or the depth of a moving object beside it.
export function guardSheet(renderer, mesh, camera, light) {
  if (light.sheetGuard) mesh.modelViewMatrix.elements[14] -= light.sheetGuard;
}
function cast(mesh, camera, light) {
  if (!shades(mesh, camera, light)) return false;
  if (mesh.material.side === THREE.DoubleSide) guardSheet(null, mesh, camera, light);
  return true;
}

// Lets a large model leave out its small parts by itself, in its shadow as well.
export function lighten(mesh) {
  if (!mesh.geometry.userData.steps) return mesh; if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();      // far: a simple shape behind the full one, see afar.js. Without steps it stands alone, see packed.js
  mesh.onBeforeRender = (r, s, camera, g) => { const { steps, far } = g.userData, dot = away(mesh, camera) * pixel(r, camera), less = simplest(far, dot) || !steps && far; if (less) g.setDrawRange(less.start, less.count); else first(g, upTo(steps, dot)); };
  mesh.onBeforeShadow = (r, o, camera, light, g) => { const { steps, far } = g.userData; first(g, cast(mesh, camera, light) ? !steps ? far.count : upTo(steps, Math.max(.05, light.dot || 0, away(mesh, camera) * pixel(r, camera) * 2)) : 0); };
  mesh.onAfterShadow = () => { const g = mesh.geometry; g.setDrawRange(0, g.userData.far?.start || g.index.count); }; return mesh;
}

// A phone on the lowest level. There the simple shape of a building does close by as well, and it is the phone that has the least to spare. No computer has so small a screen.
export const device = { small: Math.min(globalThis.screen?.width ?? 1e4, globalThis.screen?.height ?? 1e4) < 500 };
export const onPhone = () => device.small && !U.uLevel.value;

// The shadow of a building as plain blocks, for phones: [[corners seen from above, counter-clockwise, from, up to], ...]. The blocks themselves are never seen.
// They stand a little inside the walls, so that no shadow lies on the building's own face.
export function shadowOnly(s, blocks) {
  const pos = [], index = []; for (const [ring, z0, z1] of blocks) {
    const n = ring.length, a = pos.length / 3; for (const z of [z0, z1]) for (const [x, y] of ring) pos.push(x, z, -y);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(a + i, a + j, a + n + j, a + i, a + n + j, a + n + i); } for (const t of THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(...p)), [])) index.push(...t.map((i) => a + n + i));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeBoundingBox(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), all = index.length; m.castShadow = true; m.name = 'shadow';
  m.onBeforeRender = () => first(g, 0); m.onAfterRender = () => g.setDrawRange(0, all); m.onBeforeShadow = (r, o, camera, light) => first(g, cast(m, camera, light) ? all : 0); m.onAfterShadow = () => g.setDrawRange(0, all);
  s.moving.push(() => { m.visible = onPhone(); }); s.extra.push(m); return m;
}

// Leaves a whole object out while it is smaller than a pixel or so: a bell or a lamp of a building two kilometres away. Each costs a drawing of its own.
const span = new THREE.Vector3();
export function speck(mesh) {
  const g = mesh.geometry, before = mesh.onBeforeRender, after = mesh.onAfterRender; if (!g.boundingBox) g.computeBoundingBox(); let was = null;
  mesh.onBeforeRender = function (r, s, camera, geo, ...more) { before.call(this, r, s, camera, geo, ...more); const px = away(mesh, camera) * pixel(r, camera); if (box.getSize(span).length() >= px * SPECK) return; was = { ...geo.drawRange }; first(geo, 0); };
  mesh.onAfterRender = function (...a) { if (was) mesh.geometry.setDrawRange(was.start, was.count); was = null; after.apply(this, a); }; return mesh;
}

// The graphics card keeps its own copy of a shape. For shapes that never change, ours is given up once it is there: that halves
// the memory of the city. If the card loses its copies, the page starts again at the same place (see main.js).
export function handOver(geo) { for (const a of [...Object.values(geo.attributes), geo.index]) a?.onUpload(function () { this.array = new this.array.constructor(0); }); return geo; }

// That only happens once a shape is first drawn, and most hand-made buildings stand where a visitor never looks: until then they were kept
// twice. So from the first picture on the waiting shapes go to the graphics card one by one, by drawing none of their corners. `soon` hands
// a shape over and puts it on that list; call `stow` on every frame, at most `room` bytes and at least one shape each time.
const waiting = new Set(); let nothing = null;
export function soon(geo) { const done = () => { waiting.delete(geo); geo.removeEventListener('dispose', done); }; waiting.add(geo); geo.addEventListener('dispose', done); return handOver(geo); }
export function stow(renderer, room = 2e6) {
  if (!waiting.size) return 0; const { mesh, target, eye } = nothing ||= { mesh: Object.assign(new THREE.Mesh(undefined, new THREE.MeshBasicMaterial()), { frustumCulled: false }), target: new THREE.WebGLRenderTarget(1, 1), eye: new THREE.OrthographicCamera() }, was = renderer.getRenderTarget(), { shadowMap } = renderer, auto = shadowMap.autoUpdate; shadowMap.autoUpdate = false; renderer.setRenderTarget(target);
  for (const geo of waiting) {
    waiting.delete(geo); const all = [...Object.values(geo.attributes), geo.index].filter((a) => a?.array.length); if (!all.length) continue; const size = all.reduce((n, a) => n + a.array.byteLength, 0), { start, count } = geo.drawRange;
    if (!geo.boundingSphere) geo.computeBoundingSphere(); geo.setDrawRange(0, 0); mesh.geometry = geo; renderer.render(mesh, eye); geo.setDrawRange(start, count); if ((room -= size) <= 0) break;
  }
  renderer.setRenderTarget(was); shadowMap.autoUpdate = auto; return waiting.size;
}

// A stand-in for a boat from afar: its hull with a pointed bow and one block for the cabin, in the average colours of the model.
// Everything is read off the model: x runs to the bow, y up. 26 triangles.
export function boatBlock(geo) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, C = geo.attributes.color.array, K = geo.attributes.kit.array, I = geo.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, w = 0;
  for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); w = Math.max(w, Math.abs(P[i + 2])); }
  let deck = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2]) > w * .85) deck = Math.max(deck, P[i + 1]);
  const sum = { side: Array(8).fill(0), top: Array(8).fill(0), cabin: Array(8).fill(0) }, box = [1e9, -1e9, 0, deck];      // cabin: from, to, half its width, its top
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], q = [a, b, c].map((v) => P[v * 3 + 1]), y = (q[0] + q[1] + q[2]) / 3, size = A.fromArray(P, b * 3).sub(D.fromArray(P, a * 3)).cross(B.fromArray(P, c * 3).sub(D)).length() / 2, high = y > deck + .25; if (y < 0) continue;
    const s = sum[high ? 'cabin' : N[a * 3 + 1] > .7 ? 'top' : 'side']; for (let e = 0; e < 3; e++) s[e] += C[a * 3 + e] * size; for (let e = 0; e < 4; e++) s[3 + e] += K[a * 4 + e] % 2 * size; s[7] += size;
    if (high && size > .25) for (const v of [a, b, c]) { box[0] = Math.min(box[0], P[v * 3]); box[1] = Math.max(box[1], P[v * 3]); box[2] = Math.max(box[2], Math.abs(P[v * 3 + 2])); if (P[v * 3 + 1] < deck + 6) box[3] = Math.max(box[3], P[v * 3 + 1]); }
  }
  const pos = [], nor = [], col = [], kit = [], face = (of, ...p) => { A.fromArray(p[1]).sub(D.fromArray(p[0])).cross(B.fromArray(p[2]).sub(D)).normalize(); const s = sum[of][7] ? sum[of] : sum.side; for (let i = 2; i < p.length; i++) for (const v of [p[0], p[i - 1], p[i]]) { pos.push(...v); nor.push(A.x, A.y, A.z); for (let e = 0; e < 3; e++) col.push(s[e] / s[7]); for (let e = 0; e < 4; e++) kit.push(s[3 + e] / s[7]); } };
  const ring = (y, k) => [[x0, y, w * k], [x1 - (x1 - x0) * .35, y, w * k], [x1, y, 0], [x1 - (x1 - x0) * .35, y, -w * k], [x0, y, -w * k]], low = ring(-.3, .8), up = ring(deck, 1); for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; face('side', low[i], low[j], up[j], up[i]); } face('top', ...up);
  if (box[1] > box[0]) { const [a, b, c, h] = box, q = c * .85, f = b - (h - deck) * .5, lo = [[a, deck, q], [b, deck, q], [b, deck, -q], [a, deck, -q]], hi = [[a, h, q * .85], [f, h, q * .85], [f, h, -q * .85], [a, h, -q * .85]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face('cabin', lo[i], lo[j], hi[j], hi[i]); } face('cabin', ...hi); }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['kit', kit, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex([...Array(pos.length / 3).keys()]); g.computeBoundingSphere(); return g;
}
// A sphere around a long row of houses can reach well into the picture while the row itself misses it.
// Test the box in the model's own coordinates, leaving room for rounding in positions and rotations.
// For separate copies even the box may straddle the entire view or shadow map. One hit keeps the whole draw.
const frame = new THREE.Frustum(), view = new THREE.Matrix4(), copy = new THREE.Matrix4();
export function inFrame(mesh, camera) {
  view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld);
  frame.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth);
  const b = mesh.geometry.boundingBox;
  if (!frame.intersectsBox(box.copy(mesh.boundingBox || b).expandByScalar(.25))) return false;
  if (!mesh.isInstancedMesh) return true;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, copy);
    if (frame.intersectsBox(box.copy(b).applyMatrix4(copy).expandByScalar(.25))) return true;
  }
  return false;
}

export function shadeNear(mesh) { const all = mesh.geometry.index.count; mesh.onBeforeShadow = (r, o, camera, light, g) => { first(g, cast(mesh, camera, light) && inFrame(mesh, light) ? all : 0); }; mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, all); return mesh; }
// the same for something small that stays near the viewer, such as a part of the bike: it only goes into the map that shows its shadow
export function shadeSmall(mesh, size) { const all = mesh.geometry.index.count; mesh.onBeforeShadow = (r, o, eye, light, g) => { const e = mesh.matrixWorld.elements; first(g, inMap(e[12], e[13], e[14], size, eye, light) ? all : 0); }; mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, all); return mesh; }

// Many copies of something small are not drawn from where even the nearest of them would be less than half a dot long.
export function dwindle(mesh, list) {
  const g = mesh.geometry, b = (g.computeBoundingBox(), g.boundingBox), long = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) * Math.max(...list.map(({ s = 1 }) => s.length ? Math.max(...s) : s));
  mesh.onBeforeRender = (r, s, camera, now) => first(now, box.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld).distanceToPoint(eye.setFromMatrixPosition(camera.matrixWorld)) * pixel(r, camera) * .5 < long && inFrame(mesh, camera) ? now.index.count : 0); return mesh;
}

// Two simpler shapes for many copies of one, among the same corners: `plain` stands in from afar, `dark` throws the shadow. Gives back what switches between near (false) and afar (true).
export function plainer(mesh, plain, dark) {
  const near = mesh.geometry, all = [near, plain, dark], at = []; let corners = 0, from = 0; for (const g of all) { at.push([from, g.index.count]); from += g.index.count; }
  const index = new Uint16Array(from), geo = new THREE.BufferGeometry(); all.forEach((g, i) => { index.set(g.index.array.map((v) => v + corners), at[i][0]); corners += g.attributes.position.count; });
  for (const k of ['position', 'look']) { const A = near.attributes[k], to = new A.array.constructor(corners * A.itemSize); let o = 0; for (const g of all) { to.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } geo.setAttribute(k, new THREE.BufferAttribute(to, A.itemSize, A.normalized)); }
  geo.setAttribute('tone', near.attributes.tone); geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.boundingSphere = near.boundingSphere; geo.boundingBox = near.boundingBox; mesh.geometry = geo;
  const { onBeforeRender, onBeforeShadow } = mesh, only = (g, i) => { if (g.drawRange.count > 0) g.setDrawRange(...at[i]); }; let far = 0;
  mesh.onBeforeRender = function (r, s, camera, g, ...more) { onBeforeRender.call(this, r, s, camera, g, ...more); only(g, far); }; mesh.onBeforeShadow = function (r, o, camera, light, g, ...more) { onBeforeShadow.call(this, r, o, camera, light, g, ...more); only(g, 2); };
  return (yes) => { far = yes ? 1 : 0; };
}
