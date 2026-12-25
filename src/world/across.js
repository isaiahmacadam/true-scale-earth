// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shore across the harbour: the real coast, ground, streets, buildings and trees of the part that you see from everywhere but
// can't ride to. It is fetched after the start (pipeline/19_across.py makes the file) and takes the place of the coarse land of
// far.js there. Built to be looked at from 200 m and more: one piece of ground, a box or a few for each building, a card for each tree.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { facadeMaterial } from '../core/materials.js';
import { lampMat } from './far.js';
import { away, pixel, lighten } from './small.js';
import { Kit, kitMaterial } from './kit.js';
import { slim } from './slim.js';
import { ship } from './ships.js';

const WIDE = 3900, DEEP = 3600, DOWN = 3;            // m: one square of buildings or trees, and how far the walls along the coast reach below the sea
const breath = () => new Promise((go) => setTimeout(go));      // lets the game draw a picture in between
// neighbours in the file are stored as differences
export const sums = (a) => { for (let i = 1; i < a.length; i++) a[i] += a[i - 1]; return a; };

// What the ground is made of, as pipeline/19_across.py numbers it: three colours each that lie side by side in patches, and how large those are in cells
const GROUND = [
  ['#68655d', '#5b584f', '#747066', 1],              // none: the stones along the coast
  ['#414b2e', '#525638', '#66635a', 2],              // gardens, hedges and drives between houses
  ['#6f6d68', '#676560', '#787570', 6],              // paved
  ['#4a4b4e', '#4e4f51', '#464749', 3],              // road
  ['#526230', '#596737', '#4c5a32', 8],              // grass
  ['#35412a', '#3f472a', '#2d3823', 2],              // leafy trees
  ['#243022', '#2b3728', '#1e281a', 2],              // conifers
  ['#a69a7f', '#9c9077', '#b1a58a', 4],              // sand
  ['#706d67', '#605d58', '#7d7a73', 2],              // rock
  ['#6b6861', '#767269', '#5f5d57', 9],              // yards of works and terminals
  ['#4c4a46', '#53504b', '#454340', 1],              // below buildings
  ['#2b3a37', '#2b3a37', '#2b3a37', 1],              // ponds and creeks
  ['#59534b', '#625b52', '#4e4942', 2],              // tracks
  ['#1c1c1e', '#222224', '#18181a', 2],              // coal
].map(([a, b, c, n]) => [[a, b, c].map((h) => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }), n]);
const NONE = 0, ROOF = 10;

// One picture of the whole ground, 5 m a dot, 10 m on a phone. Its fourth channel is the light of the street lamps.
async function paint({ use, meta: { w, h, cell, area } }, lamps, small) {
  const k = small ? 2 : 1, W = w / k | 0, H = h / k | 0, out = new Uint8Array(W * H * 4), dice = new Uint8Array(4096); let s = 7; for (let i = 0; i < 4096; i++) dice[i] = (s = s * 16807 % 2147483647) >> 8;
  for (let j = 0; j < H; j++) {
    for (let i = 0, o = j * W * 4; i < W; i++, o += 4) {
      let r = 0, g = 0, b = 0; for (let q = 0; q < k * k; q++) {
        const x = i * k + (q & 1), y = j * k + (q >> 1), at = y * w + x, u = use[at], [c, n] = GROUND[u], d = dice[((x / n | 0) * 73 ^ (y / n | 0) * 151) & 4095], v = c[d % 3], f = .9 + dice[(x * 31 ^ y * 57) & 4095] / 1280 - (u !== ROOF && (use[at - 1] === ROOF || use[at + 1] === ROOF || use[at + w] === ROOF) ? .14 : 0);      // a little darker at the foot of a wall
        r += v[0] * f; g += v[1] * f; b += v[2] * f;
      }
      out[o] = r / k / k; out[o + 1] = g / k / k; out[o + 2] = b / k / k;
    }
    if (j % 80 === 79) await breath();
  }
  const R = small ? 2 : 4, m = cell * k; for (let i = 0; i < lamps.length; i += 4) {
    const u = (lamps[i] - area[0]) / m - .5, v = (lamps[i + 1] - area[1]) / m - .5, X = Math.round(u), Y = Math.round(v), top = lamps[i + 3] ? 150 : 95;
    for (let y = Math.max(0, Y - R); y <= Math.min(H - 1, Y + R); y++) for (let x = Math.max(0, X - R); x <= Math.min(W - 1, X + R); x++) { const o = (y * W + x) * 4 + 3, d = ((x - u) ** 2 + (y - v) ** 2) * m * m; out[o] = Math.min(255, out[o] + top / (1 + d / 90) ** 1.5); }
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = small ? 4 : 8; t.needsUpdate = true;
  t.onUpdate = () => { t.image = { width: W, height: H, data: null }; t.onUpdate = null; }; return t;      // from then on only the graphics card holds it
}

export function landMaterial(picture, area) {
  return patch(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    key: 'across', noCityShadow: true, vMain: 'transformed.y *= .1;', uniforms: { uGroundPic: { value: picture }, uArea: { value: new THREE.Vector4(area[0], area[1], area[2] - area[0], area[3] - area[1]) } }, fPars: 'uniform sampler2D uGroundPic; uniform vec4 uArea;', fColor: `
      vec2 p = vW.xz; vec4 c = texture(uGroundPic, (vec2(p.x, -p.y) - uArea.xy) / uArea.zw); float far_ = length(vW - cameraPosition), near_ = exp(-far_ * .0012), n1 = fbm(p * .012), n2 = mix(.47, fbm(p * .16), near_), n3 = mix(.5, vnoise(p * 1.1), exp(-far_ * .006));
      c.rgb *= mix(.80, 1.20, n1) * mix(.68, 1.36, n2) * mix(.8, 1.2, n3);
      if (N.y < .02) { float wet_ = smoothstep(1.7, .5, vW.y + n2); c.rgb = mix(vec3(.20, .19, .175), vec3(.10, .095, .085), n2) * mix(1., .45, wet_); }      // stones and quays along the water, dark where the tide reaches
      diffuseColor.rgb = c.rgb * mix(1., .70, uWet); rough_ = mix(1., .55, uWet); occ = .92; occS = .5; emi = c.rgb * c.a * uNight * vec3(1.62, 1.12, .66) * 1.1;`,
  });
}

function land({ px, py, pz, tri, side, meta: { area } }, picture, sea) {
  const n = px.length, e = side.length / 2, pos = new Float32Array((n + e * 4) * 3), idx = new Uint32Array(tri.length + e * 6); idx.set(tri);
  for (let i = 0; i < n; i++) pos.set([px[i], pz[i] / 10, -py[i]], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx.subarray(0, tri.length), 1)); g.computeVertexNormals(); const nor = g.attributes.normal.array;
  for (let i = 0; i < e; i++) {                          // walls from the edge of the land into the water, so that no gap shows at the waterline
    const a = side[i * 2], b = side[i * 2 + 1], v = n + i * 4, dx = px[b] - px[a], dy = py[b] - py[a], l = Math.hypot(dx, dy) || 1, y = sea - DOWN;
    pos.set([px[a], pz[a] / 10, -py[a], px[b], pz[b] / 10, -py[b], px[b], y, -py[b], px[a], y, -py[a]], v * 3); for (let k = 0; k < 4; k++) nor.set([dy / l, 0, dx / l], (v + k) * 3); idx.set([v + 3, v + 2, v + 1, v + 3, v + 1, v], tri.length + i * 6);
  }
  g.computeBoundingBox(); g.computeBoundingSphere(); const v = pos.length / 3, P = new Int16Array(v * 4), D = new Int8Array(v * 4); for (let i = 0; i < v; i++) { P.set([pos[i * 3], Math.round(pos[i * 3 + 1] * 10), pos[i * 3 + 2]], i * 4); D.set([0, 1, 2].map((e) => Math.round(nor[i * 3 + e] * 127)), i * 4); }      // whole metres, and the height in dm
  g.setAttribute('position', new THREE.BufferAttribute(P, 4)); g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); g.setIndex(new THREE.BufferAttribute(v > 65535 ? idx : Uint16Array.from(idx), 1));
  return new THREE.Mesh(g, landMaterial(picture, area));
}

// A box with a roof that may rise to a ridge along its longer side: four slopes, flat where it doesn't rise
let unit = null;
function house() {
  if (unit) return unit; const p = [], n = [], s = [], idx = [], h = .5, face = (m, lean, ...v) => { const k = p.length / 3; for (const c of v) { p.push(c[0], c[1], c[2]); n.push(...m); s.push(...lean, c[3] || 0); } for (let i = 2; i < v.length; i++) idx.push(k, k + i - 1, k + i); };
  face([0, 0, 1], [0, 0], [-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]); face([1, 0, 0], [0, 0], [h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]); face([0, 0, -1], [0, 0], [h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]); face([-1, 0, 0], [0, 0], [-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]);
  const A = [-h, 1, 0, 1], B = [h, 1, 0, 1], up = [0, 1, 0]; face(up, [0, 1], [-h, 1, h], [h, 1, h], B, A); face(up, [0, -1], [h, 1, -h], [-h, 1, -h], A, B); face(up, [1, 0], [h, 1, h], [h, 1, -h], B); face(up, [-1, 0], [-h, 1, -h], [-h, 1, h], A);
  return unit = { position: new THREE.Float32BufferAttribute(p, 3), normal: new THREE.Float32BufferAttribute(n, 3), slope: new THREE.Float32BufferAttribute(s, 3), index: new THREE.BufferAttribute(new Uint16Array(idx), 1) };
}
const RISE = 24;                                         // m, the highest ridge above the eaves; `lid.a` holds it in 127 steps

// A house or a tree takes 16 to 24 bytes instead of 28 to 44: places in dm from the middle of its square, where the mesh lies. The shared shaders read them in
// metres from the middle of the city, so the names they use stand for the unpacked numbers here, and the way back to the square is taken off at the end.
// The finished build leaves spare spaces out of shader text, so everything is found with or without them.
const TURN = .00015, CARD = [.01, 1, 1 / 8192], HOUSE = `
attribute vec4 at_, dim_, lid, tint;
#define at vec4(at_.xyz * .1 + modelMatrix[3].xyz, at_.w * ${TURN})
#define dim vec4(dim_.xyz * .1, 0.)
#define sty vec4(floor(dim_.w / 256.), 0., mod(dim_.w, 256.), 76.)
`, TREE = `
attribute vec4 at_; attribute vec3 dim_;
#define at vec4(at_.xyz * .1 + modelMatrix[3].xyz, at_.w * .1)
#define dim (dim_ * vec3(${CARD[0]}, ${CARD[1]}., ${CARD[2]}))
`;
export function unpack(text, names, to) {
  if (!names.test(text) || !SPOT.test(text)) { console.error('across.js: the shared material changed, the far shore cannot be drawn'); return text; }
  return text.replace(names, () => to).replace(SPOT, (spot) => `transformed -= modelMatrix[3].xyz;\n${spot}`);
}
export const NAMES = { house: /attribute vec4 at, ?dim, ?lid, ?sty, ?tint;/, tree: /attribute vec4 at; ?attribute vec3 dim;/ };
const SPOT = /vec4 wp_ ?= ?vec4\(transformed, ?1\.\);/;
export function roofs(text) {
  if (!SPOT.test(text)) { console.error('across.js: the shared material changed, roofs stay flat'); return text; }
  return text.replace('#include <common>', 'attribute vec3 slope;\n#include <common>').replace(SPOT, (spot) => `float rise_ = (255. - lid.a) * ${(RISE / 127).toFixed(5)}; if (normal.y > .5 && rise_ > .1) {
      float hip_ = min(dim.x * .5, dim.z * .3), run_ = abs(slope.x) > .5 ? hip_ : dim.z * .5; vec3 h_ = vec3(slope.z > .5 ? sign(position.x) * (dim.x * .5 - hip_) : position.x * dim.x, dim.y + slope.z * rise_, position.z * dim.z), m_ = normalize(vec3(slope.x * rise_, run_, slope.y * rise_));
      transformed = vec3(ca_ * h_.x + sa_ * h_.z, h_.y, ca_ * h_.z - sa_ * h_.x) + at.xyz; objectNormal = vec3(ca_ * m_.x + sa_ * m_.z, m_.y, ca_ * m_.z - sa_ * m_.x); }\n${spot}`);
}
// the walls and windows of the city's own distant buildings, with these roofs
export function houseMaterial() {
  const m = facadeMaterial(true), before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = unpack(roofs(s.vertexShader), NAMES.house, HOUSE); };
  m.customProgramCacheKey = () => 'facadeacross'; return m;
}

// things in squares, the largest first, so that each square leaves out what is smaller than `least` pixels from where you are
const squares = (n, x, y) => { const all = new Map(); for (let i = 0; i < n; i++) { const k = Math.floor(x(i) / WIDE) * 100 + Math.floor((y(i) - 800) / DEEP); all.get(k)?.push(i) ?? all.set(k, [i]); } return [...all.values()]; };
const count = (m, look, least, r, camera) => { const t = least.value * pixel(r, camera) * away(m, camera); let a = 0, z = Math.min(look.length, least.most); while (a < z) { const k = (a + z) >> 1; if (look[k] >= t) a = k + 1; else z = k; } return a; };
const thin = (m, look, least) => { m.onBeforeRender = (r, s, camera) => { m.geometry.instanceCount = count(m, look, least, r, camera); }; return m; };
// puts a square's mesh into the middle of what stands on it; `bb` is its box in metres
const settle = (m, x, y, bb) => { const g = m.geometry; g.boundingBox = bb.translate(new THREE.Vector3(-x, 0, y)); g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); m.position.set(x, 0, -y); m.updateMatrix(); return m; };
const middle = (list, v) => { let a = 1e9, b = -1e9; for (const i of list) { a = Math.min(a, v(i)); b = Math.max(b, v(i)); } return Math.round((a + b) / 2); };

function houses(d, mat, least) {
  const { bxy, bz, bs, ba, bk, brgb } = d, unit = house(), size = (i) => Math.sqrt(bz[i * 2 + 1] / 10 * Math.sqrt(bs[i * 2] * bs[i * 2 + 1]) / 10), out = [];
  for (const list of squares(ba.length, (i) => bxy[i * 2] / 10, (i) => bxy[i * 2 + 1] / 10)) {
    list.sort((a, b) => size(b) - size(a)); const n = list.length, X = middle(list, (i) => bxy[i * 2] / 10), Y = middle(list, (i) => bxy[i * 2 + 1] / 10), at_ = new Int16Array(n * 4), dim_ = new Uint16Array(n * 4), tint = new Uint8Array(n * 4), lid = new Uint8Array(n * 4), g = new THREE.InstancedBufferGeometry(), bb = new THREE.Box3(), v = new THREE.Vector3();
    list.forEach((i, k) => {
      const x = bxy[i * 2] / 10, y = bxy[i * 2 + 1] / 10, z = bz[i * 2] / 10, h = bz[i * 2 + 1] / 10, l = bs[i * 2] / 10, w = bs[i * 2 + 1] / 10, long = l >= w, a = ba[i] / 65535 * Math.PI + (long ? 0 : Math.PI / 2), p = bk[i] >> 4, up = p > 1 ? p * 1.5 : p ? Math.min(h * .42, Math.min(l, w) * .3) : 0, q = k * 4, r = Math.hypot(l, w) / 2, f = .78 + (i * 7919 % 97) / 97 * .22, e = .70 + (i * 6007 % 89) / 89 * .32;      // no two houses in quite the same shade
      at_.set([(x - X) * 10, z * 10, (Y - y) * 10, a / TURN].map(Math.round), q); dim_.set([Math.max(l, w) * 10, (h - up) * 10, Math.min(l, w) * 10, (bk[i] & 15) * 256 + (i * 7919) % 251].map(Math.round), q); tint.set([brgb[i * 6] * f, brgb[i * 6 + 1] * f, brgb[i * 6 + 2] * f, 0], q); lid.set([brgb[i * 6 + 3] * e, brgb[i * 6 + 4] * e, brgb[i * 6 + 5] * e, 255 - Math.round(up / RISE * 127)], q);
      bb.expandByPoint(v.set(x - r, z, -y - r)).expandByPoint(v.set(x + r, z + h, -y + r));
    });
    for (const k of ['position', 'normal', 'slope']) g.setAttribute(k, unit[k]); g.setIndex(unit.index); for (const [k, a] of Object.entries({ at_, dim_, tint, lid })) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; out.push(thin(settle(new THREE.Mesh(g, mat), X, Y, bb), list.map(size), least));
  }
  return out;
}

// Trees are see-through at their edges and have to be drawn from the furthest to the nearest. Those large enough to be seen are put in that order again once the
// viewer has moved by a tenth of the way to them, or once a tenth more or fewer of them are large enough. One square at a time, shown with the next picture.
// The smaller ones follow by size, so that none is missing until then when you turn up somewhere else.
function queue(m, { at, dim, look }, least, turn) {
  const first = m.renderOrder, eye = new THREE.Vector3(), from = new THREE.Vector3(), g = m.geometry, A = g.attributes.at_, D = g.attributes.dim_; let n = -1;
  m.onBeforeRender = (r, s, camera) => {
    const a = count(m, look, least, r, camera), frame = r.info.render.frame; g.instanceCount = Math.max(a, n); eye.setFromMatrixPosition(camera.matrixWorld);
    if (turn.frame === frame || n >= 0 && Math.abs(a - n) <= n * .1 + 20 && eye.distanceTo(from) < Math.max(20, away(m, camera) * .1)) return; turn.frame = frame; from.copy(eye); n = a;
    const x = (eye.x - m.position.x) * 10, z = (eye.z - m.position.z) * 10, far = new Float32Array(look.length), ids = new Uint16Array(look.length); for (let i = 0; i < ids.length; i++) { ids[i] = i; far[i] = (at[i * 4] - x) ** 2 + (at[i * 4 + 2] - z) ** 2; } ids.subarray(0, a).sort((i, j) => far[j] - far[i]);
    ids.forEach((i, k) => { for (let e = 0; e < 4; e++) { A.array[k * 4 + e] = at[i * 4 + e]; D.array[k * 4 + e] = dim[i * 4 + e]; } }); A.needsUpdate = D.needsUpdate = true; m.renderOrder = first + .8 / (1 + Math.hypot(x, z) / 4000);
  }; return m;
}

// The city hides a card where its modelled tree stands, close to the viewer; here there is only the card. Called from across(), which lets go
// of the file at the end: called from woods(), it becomes a part of it in the finished build, and holds on to 10 MB.
function cards(trees) {
  const mat = trees.farMat.clone(); mat.onBeforeCompile = (s, r) => { trees.farMat.onBeforeCompile(s, r); s.uniforms.uTreeNear = { value: 0 }; s.vertexShader = unpack(s.vertexShader, NAMES.tree, TREE); }; mat.customProgramCacheKey = () => 'treeacross'; return mat;
}

function woods({ txy, tz, th, tr, tk }, trees, mat, least) {
  const out = [], turn = { frame: -1 };
  for (const list of squares(tk.length, (i) => txy[i * 2], (i) => txy[i * 2 + 1])) {
    list.sort((a, b) => th[b] - th[a]); const all = new Float32Array(list.length * 6); list.forEach((i, k) => all.set([txy[i * 2], txy[i * 2 + 1], tz[i] / 10, th[i] / 4, tr[i] / 10, tk[i]], k * 6));
    const m = trees.tileMesh(all), g = m.geometry, { array: a } = g.attributes.at, { array: b } = g.attributes.dim, n = a.length / 4, X = middle(list, (i) => txy[i * 2]), Y = middle(list, (i) => txy[i * 2 + 1]), at = new Int16Array(n * 4), dim = new Uint16Array(n * 4), bb = new THREE.Box3(), v = new THREE.Vector3(), look = [];
    for (const l of trees.lots) if (l.m === m) trees.lots.delete(l);      // the city puts its own trees in order; these are done below
    for (let i = 0; i < n; i++) { const [x, z, y, h] = a.subarray(i * 4, i * 4 + 4); at.set([(x - X) * 10, z * 10, (y + Y) * 10, h * 10].map(Math.round), i * 4); for (let e = 0; e < 3; e++) dim[i * 4 + e] = Math.round(b[i * 3 + e] / CARD[e]); look.push(h); bb.expandByPoint(v.set(x, z, y)).expandByPoint(v.set(x, z + h, y)); }
    g.deleteAttribute('at'); g.deleteAttribute('dim'); g.setAttribute('at_', new THREE.InstancedBufferAttribute(at.slice(), 4)); g.setAttribute('dim_', new THREE.InstancedBufferAttribute(dim.slice(), 4)); m.material = mat; out.push(queue(settle(m, X, Y, bb.expandByScalar(8)), { at, dim, look }, least, turn));
  }
  return out;
}

function lights(lamps) {
  const n = lamps.length / 4, at = new Int16Array(n * 4), kind = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const [x, y, z, main] = lamps.subarray(i * 4, i * 4 + 4), c = i * 7919 % 100; at.set([x, z + 8, -y], i * 4); kind.set([...(c < 62 ? [255, 190, 118] : c < 80 ? [255, 160, 80] : [232, 236, 255]), (main ? 150 : 80) + c * .8], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 4)); g.setAttribute('lamp', new THREE.BufferAttribute(kind, 4, true)); g.computeBoundingSphere(); const p = new THREE.Points(g, lampMat()); p.visible = false; return p;
}

// Round tanks and silos, piers, and what the city itself adds there (its models/far-shore.js), in one shape
const drum = [{ c: '#b9b8b2', r: .8 }, { c: '#c7c8c5', r: .6 }, { c: '#a9a79f', r: .85 }], plank = { c: '#7d7970', r: .9 }, pile = { c: '#2f2b27', r: .95 }, GUESS = 24;      // m, the height of a tank that was built after the scan
function works({ silo, dock }, more, sea) {
  const k = new Kit(), tone = new THREE.Color();
  for (let i = 0; i < silo.length; i += 5) { const [x, y, z, h, r] = silo.subarray(i, i + 5), H = h || GUESS, m = drum[H > 20 ? 0 : 1 + i % 2]; k.add(new THREE.CylinderGeometry(r, r, H + 1, r > 12 ? 20 : 10, 1, H < 20), m, x, z + H / 2 - .5, -y); if (H < 20) k.add(new THREE.ConeGeometry(r, r * .22, r > 12 ? 20 : 10, 1, true), m, x, z + H + r * .11, -y); }
  for (let i = 0; i < dock.length; i += 6) { const [x, y, z, l, w, a] = dock.subarray(i, i + 6); k.box(l, .7, w, plank, x, z - .35, -y, 0, a); if (z > sea + 1.4 && w > 3) k.box(Math.max(1, l - 1.6), z - sea + 1.3, Math.max(1, w - 1.8), pile, x, (z + sea) / 2 - 1.35, -y, 0, a); }
  // a finished shape, turned and put in its place, in a colour of its own
  const mount = (g, x, y, z, a, paint) => { g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z)); const c = g.attributes.color, q = g.attributes.kit; tone.set(paint); for (let i = 0; i < c.count; i++) if (q.getW(i) === 1) { c.setXYZ(i, c.getX(i) * tone.r, c.getY(i) * tone.g, c.getZ(i) * tone.b); q.setW(i, 0); } k.parts.push(g); };
  more?.build(k, { ship, sea, mount }); const g = k.build(), { steps } = g.userData, m = new THREE.Mesh(slim(g), kitMaterial({ slim: true })); g.userData.steps = steps; return lighten(m);
}

// A shape of its own from some triangles of the far land: only the corners they use, 16 bytes each
function part(g, list) {
  const { position, normal } = g.attributes, at = new Map(); for (const k of list) if (!at.has(k)) at.set(k, at.size);
  const n = at.size, P = new Float32Array(n * 3), D = new Int8Array(n * 4), to = new THREE.BufferGeometry(); for (const [k, i] of at) { P.set([position.getX(k), position.getY(k), position.getZ(k)], i * 3); D.set(normal.array.subarray(k * 4, k * 4 + 4), i * 4); }
  to.setAttribute('position', new THREE.BufferAttribute(P, 3)); to.setAttribute('normal', new THREE.BufferAttribute(D, 4, true));
  to.setIndex(new THREE.BufferAttribute((n > 65535 ? Uint32Array : Uint16Array).from(list, (k) => at.get(k)), 1)); to.computeBoundingSphere(); return to;
}

// takes the coarse land, its boxes and its lamps out of an area
export function cut({ land, blocks }, [x0, y0, x1, y1]) {
  const within = (x, y) => x > x0 && x < x1 && y > y0 && y < y1, g = land.geometry, P = g.attributes.position, I = g.index, keep = [];
  for (let i = 0; i < I.count; i += 3) { const [a, b, c] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!within((P.getX(a) + P.getX(b) + P.getX(c)) / 3, -(P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3)) keep.push(a, b, c); }
  // What is left goes into four shapes, one to each side of the city: small enough for corner numbers of 2 bytes, and those behind you aren't drawn.
  const cx = (x0 + x1) / 2, cy = -(y0 + y1) / 2, sides = [[], [], [], []]; for (let i = 0; i < keep.length; i += 3) sides[(P.getX(keep[i]) > cx ? 1 : 0) + (P.getZ(keep[i]) > cy ? 2 : 0)].push(keep[i], keep[i + 1], keep[i + 2]);
  const parts = sides.filter((l) => l.length).map((l) => part(g, l)); land.geometry = parts[0]; land.frustumCulled = true; for (const p of parts.slice(1)) { const m = new THREE.Mesh(p, land.material); m.matrixAutoUpdate = false; land.add(m); } g.dispose();
  const thin = (geo, names, x, y) => { const n = geo.attributes[names[0]].count, left = []; for (let i = 0; i < n; i++) if (!within(x(i), y(i))) left.push(i); if (left.length < n) for (const k of names) { const a = geo.attributes[k], q = a.itemSize, to = new a.array.constructor(left.length * q); left.forEach((i, o) => { for (let e = 0; e < q; e++) to[o * q + e] = a.array[i * q + e]; }); geo.setAttribute(k, new a.constructor(to, q, a.normalized)); } return left; };
  for (const p of land.children) if (p.isPoints) { const a = p.geometry.attributes.position; thin(p.geometry, ['position', 'lamp'], (i) => a.getX(i), (i) => -a.getZ(i)); }
  for (const m of [...blocks.children]) { const a = m.geometry.attributes.fa, u = m.userData, left = thin(m.geometry, ['fa', 'fs'], (i) => a.getX(i), (i) => -a.getZ(i)); if (left.length === a.count) continue; if (!left.length) { m.geometry.dispose(); blocks.remove(m); continue; } u.ranks = left.map((i) => u.ranks[i]); const look = left.map((i) => u.look[i]); u.look.splice(0, Infinity, ...look); if (u.most !== undefined) u.most = Math.min(u.most, look.length); }
}

// What a pilot meets there: the ground every 10 m, NOWHERE on open water, and how high things stand on it every 20 m
const NOWHERE = -10;
export function chart(d, sky, blocks) {
  const { px, py, pz, tri, meta: { area: [x0, y0, x1, y1] } } = d, C = 10, W = (x1 - x0) / C, H = (y1 - y0) / C, z = new Int16Array(W * H).fill(NOWHERE * 10), B = 20, bw = (x1 - x0) / B, high = new Uint8Array(bw * (y1 - y0) / B);
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], ax = px[a], ay = py[a], ux = px[b] - ax, uy = py[b] - ay, vx = px[c] - ax, vy = py[c] - ay, w = ux * vy - uy * vx, lo = (v, o) => Math.max(0, Math.ceil((v - o) / C - .5)), hi = (v, o, n) => Math.min(n - 1, Math.floor((v - o) / C - .5));
    for (let j = lo(Math.min(ay, py[b], py[c]), y0), J = hi(Math.max(ay, py[b], py[c]), y0, H); j <= J; j++) for (let i = lo(Math.min(ax, px[b], px[c]), x0), I = hi(Math.max(ax, px[b], px[c]), x0, W); i <= I; i++) { const x = x0 + (i + .5) * C - ax, y = y0 + (j + .5) * C - ay, s = (x * vy - y * vx) / w, r = (ux * y - uy * x) / w; if (s >= -1e-6 && r >= -1e-6 && s + r <= 1.000001) z[j * W + i] = pz[a] + s * (pz[b] - pz[a]) + r * (pz[c] - pz[a]); }
  }
  for (const [x, y, top, l, w, a, solid] of blocks) { const c = Math.cos(a), s = Math.sin(a), g = solid ? B : C; for (let u = -l / 2; ; u = Math.min(l / 2, u + g)) { for (let v = -w / 2; ; v = Math.min(w / 2, v + g)) { const X = x + u * c - v * s - x0, Y = y + u * s + v * c - y0; if (X >= 0 && Y >= 0 && X < x1 - x0 && Y < y1 - y0) if (solid) { const k = Math.floor(Y / B) * bw + Math.floor(X / B); high[k] = Math.max(high[k], Math.min(255, top)); } else { const k = Math.floor(Y / C) * W + Math.floor(X / C); z[k] = Math.max(z[k], top * 10); } if (v >= w / 2) break; } if (u >= l / 2) break; } }
  const here = (x, y) => x > x0 && x < x1 && y > y0 && y < y1, ground = sky.farGround.bind(sky), block = sky.farBlock.bind(sky);
  sky.farGround = (x, y) => here(x, y) ? z[Math.floor((y - y0) / C) * W + Math.floor((x - x0) / C)] / 10 : ground(x, y);
  sky.farBlock = (x, y) => here(x, y) ? high[Math.floor((y - y0) / B) * bw + Math.floor((x - x0) / B)] : block(x, y);
}

export async function across(d, { far, trees, sky, sea, phone, more }) {
  for (const k of ['px', 'py', 'pz', 'tri', 'side', 'nxy', 'ny']) sums(d[k]); const n = d.nk.length, lamps = new Float32Array(n * 4); for (let i = 0; i < n; i++) lamps.set([d.nxy[i], d.ny[i], d.nz[i], d.nk[i]], i * 4);
  const all = new THREE.Group(), least = {}, leaves = {}, picture = await paint(d, lamps, phone); await breath();
  const ground = land(d, picture, sea), lit = lights(lamps); all.add(ground, lit); await breath(); all.add(...houses(d, houseMaterial(), least)); await breath(); all.add(...woods(d, trees, cards(trees), leaves)); await breath(); all.add(works(d, more, sea)); await breath(); ground.onBeforeRender = () => { lit.visible = U.uNight.value > .02; };
  const { bxy, bz, bs, ba, dock, silo } = d; let solid = []; for (let i = 0; i < ba.length; i++) solid.push([bxy[i * 2] / 10, bxy[i * 2 + 1] / 10, bz[i * 2 + 1] / 10, bs[i * 2] / 10, bs[i * 2 + 1] / 10, ba[i] / 65535 * Math.PI, true]); for (let i = 0; i < silo.length; i += 5) solid.push([silo[i], silo[i + 1], silo[i + 3] || 20, silo[i + 4] * 1.6, silo[i + 4] * 1.6, 0, true]); for (let i = 0; i < dock.length; i += 6) solid.push([dock[i], dock[i + 1], dock[i + 2], dock[i + 3], dock[i + 4], dock[i + 5], false]);
  // the settings that show fewer distant buildings show less here too: how many pixels a thing must be large, and how many of it a square draws at most
  const most = (n) => { const k = n <= 6000 ? 0 : n <= 8000 ? 1 : n <= 17000 ? 2 : 3; Object.assign(least, { value: [2.6, 2.2, 1.6, 1.2][k], most: [3600, 4600, 9000, 1e6][k] }); Object.assign(leaves, { value: [5, 4.5, 3.2, 2.4][k], most: [2200, 2800, 6000, 1e6][k] }); }, before = far.most; most(far.blocks.userData.most ?? 1e6); far.most = (n) => { before(n); most(n); };
  all.ready = () => { cut(far, d.meta.area); chart(d, sky, solid); d = solid = null; }; all.matrixAutoUpdate = false; return all;
}
