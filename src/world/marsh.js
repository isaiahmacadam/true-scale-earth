// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Still lakes that close over with plants: lily pads as a sheet that the shader cuts into single leaves, flowers in summer, sedge, cattails and
// hardhack along the shore and on small islands, and a beaver's lodge. Which lakes, and how much of it: `marsh` in cities/<city>/walks.json.
// Source: own design, after photos of Beaver Lake from 2008 to 2020. Where each plant stands is a guess.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { Kit, kitMaterial } from './kit.js';
import { slim } from './slim.js';
import { Pool } from './scatter.js';
import { blades, leafMaterial, thicket } from './undergrowth.js';

const GRID = 4, SEEN = 420, BLOOM = 45, BUD = 1.5;     // m: corners of the sheet of pads, how far a lake is drawn, how far its flowers, one place for a flower
const rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const hash = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// metres from the shore, less than 0 on land. p: x, y, x, y ...
export function shore(p, x, y) {
  let best = 1e18, c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ax = p[j], ay = p[j + 1], bx = p[i] - ax, by = p[i + 1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), d = (ax + bx * t - x) ** 2 + (ay + by * t - y) ** 2; if (d < best) best = d; if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; } return Math.sqrt(best) * (c ? 1 : -1);
}
// how much of the summer's leaves there are on this day of the year
export const summer = (day) => smooth(95, 150, day) * (1 - smooth(275, 325, day)), blooming = (day) => smooth(158, 178, day) * (1 - smooth(245, 268, day));

const PADS = /* glsl */`
  vec2 p = vec2(vW.x, -vW.z); float dist_ = length(vW - cameraPosition), px_ = max(length(dFdx(p)), length(dFdy(p))), clump_ = vnoise(p * .85) * .62 + vnoise(p * .27 + 7.) * .38, c_ = smoothstep(clump_ - .16, clump_ + .16, vCover * uSummer * 1.04) * smoothstep(0., .12, vCover * uSummer), far_ = smoothstep(.10, .34, px_), in_ = 0.; if (c_ < .01) discard;
  vec3 pad_ = vec3(.066, .108, .026); vec2 lean_ = vec2(0.);
  if (far_ < 1.) for (int l = 0; l < 3; l++) {
    float s_ = l == 0 ? .47 : l == 1 ? .38 : .30, t_ = float(l) * 1.1; vec2 q_ = mat2(cos(t_), sin(t_), -sin(t_), cos(t_)) * p / s_ + float(l) * 13.7, i_ = floor(q_), h_ = h22(i_ + 3.); float own_ = h21(i_ + 8.); if (own_ > c_ * 1.02) continue;
    float r_ = .30 + .19 * h_.x; vec2 d_ = q_ - i_ - .5 - (h_ - .5) * (1. - 2. * r_) * .96; float l_ = length(d_), a_ = atan(d_.y, d_.x), cut_ = abs(mod(a_ - h_.y * 6.283 + 3.1416, 6.2832) - 3.1416), w_ = max(px_ / s_, .008);
    float on_ = (1. - smoothstep(r_ - w_, r_ + w_, l_)) * max(smoothstep(.17, .17 + w_ * 5., cut_), step(l_, r_ * .12)); if (on_ < .01) continue; float age_ = fract(own_ * 57.3);
    vec3 k_ = mix(vec3(.046, .094, .020), vec3(.110, .150, .034), h_.y); k_ = mix(k_, vec3(.125, .078, .030), step(.94, age_)); k_ = mix(k_, vec3(.150, .118, .034), (1. - uSummer) * age_); k_ *= (.88 + .20 * smoothstep(.55, 1., l_ / r_)) * (1. + .10 * cos(a_ * 13.) * smoothstep(.2, .8, l_ / r_)) * mix(.8, 1.12, vnoise(d_ * 9. + own_ * 40.));
    pad_ = mix(pad_, k_, on_); lean_ = mix(lean_, (h22(i_ + 21.) - .5) * .16 + d_ * .22, on_); in_ = max(in_, on_); }
  float dark_ = mix(1., .82 + .36 * vnoise(p * .5 + 3.), .8); diffuseColor.rgb = mix(pad_, mix(vec3(.098, .100, .026), vec3(.052, .094, .020), uSummer), far_) * dark_; diffuseColor.a = mix(in_, c_ * .84, far_); rough_ = mix(.42, .20, uWet); gloss = .3; lily_ = normalize(vec3(lean_.x, 1., -lean_.y)); occ = ambient(skyOpen(vW)); occS = occ * .35;`;

const petals = () => { const l = []; for (let i = 0; i < 16; i++) { const o = i % 2; l.push({ a: i * Math.PI / 8, len: o ? .062 : .078, wide: .017, rise: o ? .085 : .045, sag: .012, segs: 2, k: 1, from: [0, .012, 0] }); } return blades(l); };
// sedge and cattail: stiff narrow blades from one root, a metre and a half high when its size is 1
function reeds(every = 1) {
  const r = rnd(71), l = []; for (let i = 0; i < 26; i++) { const h = .55 + r() * .95, out = .12 + r() * .48; l.push({ a: i * 2.39996 + r(), len: out, wide: .009 + r() * .006, rise: h * 1.22, sag: h * .22, segs: 2, k: 1, from: [(r() - .5) * .5, -.12, (r() - .5) * .5] }); } return blades(l.filter((_, i) => !(i % every)).map((b) => ({ ...b, wide: b.wide * every })));
}
// the brown heads of cattails on their stalks
// Two shapes of blades in one, so that both are one order
const joined = (a, b) => { const g = new THREE.BufferGeometry(), n = a.attributes.position.count; for (const k of Object.keys(a.attributes)) g.setAttribute(k, new THREE.Float32BufferAttribute([...a.attributes[k].array, ...b.attributes[k].array], a.attributes[k].itemSize)); g.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + n)]); return g; };
const stalks = () => { const r = rnd(83); return [0, 1, 2].map(() => [(r() - .5) * .4, (r() - .5) * .4, 1.25 + r() * .4]); };
function heads() { const k = new Kit(); for (const [x, z, h] of stalks()) { k.rod([x, 0, z], [x * 1.2, h, z * 1.2], .005, { c: '#6d7438', r: .9 }, 3, true); k.cyl(.013, .013, .15, 5, { c: '#4a2c17', r: .95 }, x * 1.15, h * .88, z * 1.15); } return k.build(); }
// a heap of peeled and muddy sticks, seven metres across, over a dome of mud
export function* lodge() {
  const r = rnd(97), k = new Kit(), R = 3.3, H = 1.25, up = (d) => H * Math.max(0, 1 - (d / R) ** 2) ** .8; k.add(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(R * .97, H * .93, R * .97), { c: '#3a3024', r: 1 }, 0, -.05, 0);
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * .96, l = .7 + r() * 1.7, t = a + 1.57 * (r() < .6 ? r() * .5 : 1 + (r() - .5) * .6), x = Math.cos(a) * d, z = Math.sin(a) * d, at = (s) => { const u = x + Math.cos(t) * s, w = z + Math.sin(t) * s; return [u, Math.max(up(Math.hypot(u, w)), -.1) + .02 + r() * .10, w]; }; k.rod(at(-l / 2), at(l / 2), .014 + r() * .026, { c: ['#8f8371', '#6c5f4e', '#54483a', '#a2957f', '#463b2f'][i % 5], r: .95 }, 4, true); if (i % 64 === 63) yield; } return yield* k.building();
}

// copies of one shape in one order. list: x, y, z, heading, size and a number of its own from 0 to 1, and for things that lie: length and slope
export function crowd(geo, mat, list) {
  const g = geo.clone(), m = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(); m.count = list.length; g.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, list.length) * 4).fill(1), 4));
  list.forEach(([x, y, z, a, s, , long = s, tilt = 0], i) => m.setMatrixAt(i, M.compose(P.set(x, z, -y), Q.setFromEuler(E.set(0, a, tilt, 'YXZ')), S.set(long, s, s)))); m.userData.list = list; if (list.length) m.computeBoundingSphere(); m.receiveShadow = true; m.visible = list.length > 0; return m;
}

// Whatever stands in still water hangs from its own feet as a mirror image. Without one reeds seem to float: the mirror of the water itself (past.js) looks at the last
// picture, where a blade is thinner than a dot. So the same plants stand there once more, turned over at the water, with half the blades at twice the width. They are drawn
// as if they lay right on the water, so everything in front of it hides them, the shore too. The mesh lies at twice the water's height, turned over by a scale of -1.
export const imageMaterial = (far) => patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 1 }), {
  key: 'reed image', uniforms: { uFar: far }, shadowAt: 'vW + vec3(0., 7., 0.)', vPars: 'attribute vec4 tone; attribute float leaf; uniform float uTime, uFar; varying vec3 vT; varying vec2 vB; varying float vLevel;',
  // blades of kind 2 are the brown heads of cattails, only on plants that have some (the fourth number of tone is 2)
  vMain: 'vT = leaf > 1.5 ? vec3(.07, .03, .012) : tone.rgb; vB = uv; transformed *= leaf > 1.5 && tone.w < 1.5 ? 0. : 1. - smoothstep(uFar * .3, uFar * .45, distance(instanceMatrix[3].xz, cameraPosition.xz));',
  vEnd: `vLevel = modelMatrix[3].y * .5; vW.y = min(vW.y, vLevel - .001); float down_ = vLevel - vW.y; vW.x += sin(uTime * 1.7 + vW.z * 2.3 + down_ * 7.) * .05 * min(down_, 1.); vec4 on_ = projectionMatrix * viewMatrix * vec4(mix(cameraPosition, vW, (cameraPosition.y - vLevel) / (cameraPosition.y - vW.y)) + vec3(0., .012, 0.), 1.);
    gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); gl_Position.z = on_.z / on_.w * gl_Position.w; if (cameraPosition.y < vLevel + .05) gl_Position = vec4(2., 2., 2., 1.);`,
  fPars: 'varying vec3 vT; varying vec2 vB; varying float vLevel;',
  // ripples tear the image into bands, the more the further from the foot
  fColor: `float t_ = 2. * vB.x - 1., e_ = abs(vB.y); if (e_ > sqrt(max(0., 1. - t_ * t_))) discard; float below_ = vLevel - vW.y; vec3 at_ = mix(cameraPosition, vW, (cameraPosition.y - vLevel) / (cameraPosition.y - vW.y)); float away_ = distance(at_, cameraPosition);
    float torn_ = mix(vnoise(at_.xz * vec2(4.1, 5.7) + uTime * vec2(.42, .31)), .5, smoothstep(15., 50., away_)); diffuseColor.rgb = vT * .34; diffuseColor.a = .78 * smoothstep(.0, .5, torn_ + .5 - below_ * .55); occ = .55 * ambient(skyOpen(vW)); occS = 0.; gloss = 0.;`,
  fNormal: 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);' });

export const padMaterial = (season) => patch(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { key: 'lilies', uniforms: { uSummer: season }, shadowAt: 'vW + vec3(0., .5, 0.)', vPars: 'attribute float cover; varying float vCover;', vMain: 'vCover = cover;', fPars: 'varying float vCover; uniform float uSummer; vec3 lily_;', fColor: PADS, fNormal: 'normal = normalize((viewMatrix * vec4(lily_, 0.)).xyz);' });

export class Marsh {
  // bank(x, y): how far out the bank of a lake goes on above the water there, see reach() in banks.js. day: the plants get its colours in little steps too
  *growing({ marsh, things, lakes }, terrain, bank = () => 0, day = 165) {
    this.bank = bank;      // only until the plants stand: it holds every place along every bank
    this.at = [1e9, 1e9]; this.day = -1; this.season = { value: 1 }; this.far = { value: SEEN }; this.lakes = []; const leaf = this.leaf = leafMaterial(this.far), kit = kitMaterial({ key: 'prop', slim: true });
    const pads = padMaterial(this.season);
    const shapes = { reeds: reeds(), brush: thicket(), heads: slim(heads()), image: joined(reeds(2), blades(stalks().map(([x, z, h]) => ({ a: 0, len: .001, wide: .016, rise: .19, sag: 0, segs: 1, k: 2, from: [x * 1.15, h * .88 - .02, z * 1.15] })))) }, image = imageMaterial(this.far), all = this.all = []; yield;      // all: for the scene, after an update(), which gives the lilies their flowers
    for (const m of marsh) {
      const X = m.p.filter((_, i) => !(i % 2)), Y = m.p.filter((_, i) => i % 2), x0 = Math.min(...X), y0 = Math.min(...Y), x1 = Math.max(...X), y1 = Math.max(...Y), lake = lakes.find((l) => l.b[0] < (x0 + x1) / 2 && l.b[2] > (x0 + x1) / 2 && l.b[1] < (y0 + y1) / 2 && l.b[3] > (y0 + y1) / 2 && Math.abs(l.b[0] - x0) < 40 && Math.abs(l.b[3] - y1) < 40); if (!lake) { console.warn('marsh', m.lake, 'has no water'); continue; }
      const open = things.filter((t) => t.at && t.at[0] > x0 - 9 && t.at[0] < x1 + 9 && t.at[1] > y0 - 9 && t.at[1] < y1 + 9 && (t.kind === 'deck' || t.kind === 'lodge')), clear = (x, y, near, far) => open.reduce((v, t) => v * smooth(near, far, Math.hypot(x - t.at[0], y - t.at[1]) - (t.kind === 'deck' ? 0 : -2)), 1), z = lake.z, g = new THREE.Group(), l = { m, z, p: lake.p, g, x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.hypot(x1 - x0, y1 - y0) / 2, clear };
      l.cover = (x, y) => { const d = shore(lake.p, x, y); return d < .6 ? 0 : smooth(-.15, .22, m.lilies + .06 - noise(x / 21, y / 21) * .68 - noise(x / 8 + 40, y / 8) * .32) * smooth(.6, 2.4, d) * clear(x, y, 4, 13); };
      if (m.lilies) { g.add(this.sheet(l, x0, y0, x1, y1, pads)); yield; } const spots = yield* this.shoreline(l, terrain); g.add(crowd(shapes.reeds, leaf, spots.reeds)); yield; g.add(crowd(shapes.brush, leaf, spots.brush)); g.add(crowd(shapes.heads, kit, spots.heads)); yield; l.crowds = g.children.slice(-3, -1);
      this.mirror(g, shapes.image, image, l.crowds[0], z); all.push(g); this.lakes.push(l); yield;
    }
    for (const t of things) if (t.kind === 'lodge') { const l = this.lakes.find((q) => Math.hypot(q.x - t.at[0], q.y - t.at[1]) < q.r); if (!l) continue; const k = new THREE.Mesh(slim(yield* lodge()), kit); yield; k.position.set(t.at[0], l.z, -t.at[1]); k.castShadow = k.receiveShadow = true; all.push(k); this.lodge = k; }
    this.bloom = new Pool({ add: (m) => all.push(m) }, petals(), leaf, 420, { cast: false });
    this.bank = null; yield; this.dress(Math.floor(day)); return this;
  }
  // the sheet of leaves: a grid over the lake, which knows at every corner how thickly they float there
  sheet(l, x0, y0, x1, y1, mat) {
    const w = Math.ceil((x1 - x0) / GRID) + 1, h = Math.ceil((y1 - y0) / GRID) + 1, c = new Float32Array(w * h), id = new Int32Array(w * h).fill(-1), pos = [], cover = [], idx = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c[j * w + i] = l.cover(x0 + i * GRID, y0 + j * GRID);
    const at = (k) => { if (id[k] < 0) { id[k] = cover.length; pos.push(x0 + k % w * GRID - l.x, 0, l.y - y0 - Math.floor(k / w) * GRID); cover.push(c[k]); } return id[k]; };
    for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) { const k = j * w + i; if (c[k] + c[k + 1] + c[k + w] + c[k + w + 1] > .02) idx.push(at(k), at(k + 1), at(k + w + 1), at(k), at(k + w + 1), at(k + w)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('cover', new THREE.Float32BufferAttribute(cover, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.position.set(l.x, l.z + .012, -l.y); m.receiveShadow = true; m.renderOrder = 1; return m;
  }
  // the mirror image of the reeds that stand in the water (see imageMaterial). dress() gives both the same colour
  mirror(g, shape, mat, of, z) {
    const m = crowd(shape, mat, of.userData.list.filter((q) => q[2] < z)); m.scale.y = -1; m.position.y = 2 * z; m.renderOrder = 2; m.receiveShadow = false; of.userData.image = m; g.add(m);
  }
  // What stands along the water's edge, in drifts with gaps between them, and on a few islands. The edge is the one that is drawn: the outline of the lake itself, not the
  // one of the trails' file, which cuts its corners. Where a lake closes over with lilies nobody mows its shore: sedge and shrubs go on over the edge there.
  // Everywhere else the lawn begins at the water, so plants stand in the water only. In a lake the map of the ground still tells how high the land around it is, up to 2 m above
  // the water: whatever asked it there floated in the air. So in the water only the water counts, and on the bank the height grows from there.
  *shoreline(l, terrain) {
    const { p } = l, much = l.m.reeds, wild = l.m.lilies > 0, out = { reeds: [], brush: [], heads: [] }, r = rnd(Math.round(l.x) ^ 5), put = (x, y, big, wet, tall) => { const d = shore(p, x, y), z = l.z - .04 + (d < 0 ? Math.max(0, terrain.ground(x, y) + .1 - l.z) * Math.min(1, -d) : 0), low = r() < tall; if (low) { const q = [x, y, z, r() * 6.28, big * (.75 + r() * .5), r()]; out.reeds.push(q); if (wet && r() < .22) { q.heads = true; out.heads.push(q); } } else out.brush.push([x, y, z, r() * 6.28, big * (.38 + r() * .22), r()]); };
    for (let i = 0, n = p.length; i < n; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[(i + 2) % n], by = p[(i + 3) % n], L = Math.hypot(bx - ax, by - ay); if (L < .01) continue; const nx = -(by - ay) / L, ny = (bx - ax) / L; if (!(i % 64)) yield;      // into the lake: its outline has the water on the left
      for (let s = r() * .4; s < L; s += .20 + r() * .2) {
        const x = ax + (bx - ax) * s / L, y = ay + (by - ay) * s / L; if (noise(x / 11, y / 11) * .65 + noise(x / 4 + 9, y / 4) * .35 > much + .08) continue; const o = wild ? -.8 + r() * 3 : this.bank(x, y) + .1 + r() ** 1.5 * 1.7, u = x + nx * o, v = y + ny * o; if (l.clear(u, v, 3.5, 8) < .5 + r() * .4 || !wild && (r() < .3 || shore(p, u, v) < this.bank(u, v) + .08)) continue;
        put(u, v, .75 + r() * .4, o > .2, !wild || o > .5 || noise(x / 7, y / 7 + 30) <= .62 ? wild ? .97 : 1 : .25);
      }
    }
    const isles = wild ? 9 : 0; for (let k = 0, tries = 0; k < isles && tries < 200; tries++) { const x = l.x + (r() - .5) * l.r * 1.5, y = l.y + (r() - .5) * l.r * 1.5, R = 1.4 + r() * 2.6, d = shore(p, x, y); if (d < 5 || d > 26 || l.clear(x, y, 12, 13) < 1) continue; k++; for (let i = 0; i < R * R * 5; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * R; put(x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q, .7 + r() * .4, q > R * .7, q > R * .6 ? .95 : .55); } } return out;
  }
  // green in summer, straw in winter
  dress(day) {
    this.day = day; const s = this.season.value = summer(day); for (const l of this.lakes) l.crowds.forEach((m, k) => { const t = m.geometry.attributes.tone; m.userData.list.forEach(([, , , , , h], i) => { const g = k ? [.040 + h * .022, .084 + h * .03, .016 + h * .01] : [.060 + h * .045, .110 + h * .035, .022 + h * .012], d = k ? [.085, .062, .040] : [.20 + h * .08, .155 + h * .05, .080 + h * .03], v = Math.min(1, s * (.85 + h * .3)); t.setXYZW(i, ...g.map((c, q) => d[q] + (c - d[q]) * v), 1); }); t.needsUpdate = true; const o = m.userData.image; if (o) { let n = 0; m.userData.list.forEach((q, i) => { if (q[2] < l.z) o.geometry.attributes.tone.setXYZW(n++, t.getX(i), t.getY(i), t.getZ(i), q.heads ? 2 : 1); }); o.geometry.attributes.tone.needsUpdate = true; } });
  }
  update(x, y, up = 0, reach = 1, day = 165) {
    const d = Math.floor(day); if (d !== this.day) { this.dress(d); this.at = [1e9, 1e9]; } if (Math.hypot(x - this.at[0], y - this.at[1]) < 5 && reach === this.reach) return; this.at = [x, y]; this.reach = reach; const S = SEEN * Math.min(1, reach); this.far.value = S; let near = null;
    for (const l of this.lakes) { const e = Math.max(0, Math.hypot(l.x - x, l.y - y) - l.r); l.g.visible = Math.hypot(e, up - l.z) < S; if (e < BLOOM && l.m.lilies && up - l.z < BLOOM) near = l; }
    if (this.lodge) this.lodge.visible = Math.hypot(this.lodge.position.x - x, -this.lodge.position.z - y) < S; const b = this.bloom, much = near ? blooming(d) * .17 : 0; b.begin();
    if (much > .001) for (let j = Math.floor((y - BLOOM) / BUD); j < (y + BLOOM) / BUD; j++) for (let i = Math.floor((x - BLOOM) / BUD); i < (x + BLOOM) / BUD; i++) { if (hash(i, j, 1) > much) continue; const u = (i + hash(i, j, 2)) * BUD, v = (j + hash(i, j, 3)) * BUD; if (near.cover(u, v) < .35) continue; const h = hash(i, j, 4), s = .85 + h * .5; b.put(u, v, near.z + .02, h * 6, s, s, s, h > .55 ? [.78, .50, .56, 1] : [.80, .78, .70, 1], 0, false); } b.end();
  }
}
