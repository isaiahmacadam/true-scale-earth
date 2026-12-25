// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Instanced things near the viewer: props, parked cars. Lists are rebuilt as you move.
import * as THREE from 'three';
import { kitMaterial, special } from './kit.js';
import { propModels, shelterPanes, KINDS, PIECES } from './props.js';
import { without, inMap } from './small.js';
import { covered } from '../core/cover.js';
import { Balconies } from './balconies.js';
import { slim } from './slim.js';
import { carModels, carBlock, carKind, carTone, isParked, allParts, CAR_SIZE } from './cars.js';

const twin = (g) => { const t = new THREE.BufferGeometry(); t.setIndex(g.index); for (const k in g.attributes) if (k !== 'tone') t.setAttribute(k, g.attributes[k]); t.boundingSphere = g.boundingSphere; return t; };

const FEW = 32;
export class Pool {
  static all = [];      // for ultra.js, which draws of each only what is in view
  constructor(scene, geo, mat, cap, { cast = true, share = false, stays = false, covers = false } = {}) {      // share: use the numbers of an existing shape instead of copying them. stays: things that come and go with the ride but never move, for core/kept.js. covers: it hides others of its kind, see core/cover.js
    this.cap = cap; this.g = share ? twin(geo) : geo.clone ? geo.clone() : geo; this.m = new THREE.InstancedMesh(this.g, mat, 0); this.make(Math.min(cap, FEW)); this.m.frustumCulled = false; this.m.castShadow = cast; this.m.receiveShadow = true; this.m.count = 0; this.n = 0; this.close = 0; this.m.userData.stays = stays; this.covers = covers; if (covers) covered(this.m); scene.add(this.m); Pool.all.push(this);
    // only the first `close` items stand inside the shadow range, so only they are drawn into it, and only into the maps that one of them reaches
    this.m.onBeforeShadow = (r, o, eye, light) => { this.m.count = this.close && this.reaches(eye, light) ? this.close : 0; }; this.m.onAfterShadow = () => { this.m.count = this.n; };
  }
  // Room for `room` things. Most pools stand empty most of the time, so each begins small and grows as it fills, up to `cap`
  make(room) {
    const { m, tone } = this, list = (k, old) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(room * k).fill(1), k); if (old) a.array.set(old.array); return a.setUsage(THREE.DynamicDrawUsage); }, at = list(16, m.instanceMatrix);
    if (tone) { m.instanceColor = tone; m.dispose(); m.instanceColor = null; }      // the graphics card gives up both old lists: of a mesh it frees the places and the colours
    this.room = room; m.instanceMatrix = at; this.g.setAttribute('tone', this.tone = list(4, tone));
  }
  reaches(eye, light) {      // does the shadow of any close item show in the map of `light`?
    if (!this.g.boundingSphere) this.g.computeBoundingSphere(); const { center, radius } = this.g.boundingSphere, size = (center.length() + radius) * 1.2 + .5, e = this.m.instanceMatrix.array;      // a little more, for what sways or walks
    for (let o = 0; o < this.close * 16; o += 16) if (inMap(e[o + 12], e[o + 13], e[o + 14], size * Math.max(Math.hypot(e[o], e[o + 1], e[o + 2]), Math.hypot(e[o + 4], e[o + 5], e[o + 6]), Math.hypot(e[o + 8], e[o + 9], e[o + 10])), eye, light)) return true;
    return false;
  }
  begin() { this.n = 0; this.close = 0; }
  // data coordinates: x east, y north, z up, heading a (counter-clockwise from east)
  put(x, y, z, a, sx = 1, sy = 1, sz = 1, tone, tiltZ = 0, close = true, rise = 0) {
    if (this.n >= this.room) { if (this.n >= this.cap) return false; this.make(Math.min(this.cap, Math.ceil(this.room * 1.5))); } const e = this.m.instanceMatrix.array, o = this.n * 16, c = Math.cos(a), s = Math.sin(a), ct = Math.cos(tiltZ), st = Math.sin(tiltZ);
    e[o] = c * ct * sx; e[o + 1] = st * sx; e[o + 2] = -s * ct * sx; e[o + 3] = 0; e[o + 4] = -c * st * sy; e[o + 5] = ct * sy; e[o + 6] = s * st * sy; e[o + 7] = 0; e[o + 8] = s * sz; e[o + 9] = rise; e[o + 10] = c * sz; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = z; e[o + 14] = -y; e[o + 15] = 1;
    if (tone) this.tone.array.set(tone, this.n * 4); if (close) { if (this.close < this.n) this.swap(this.close, this.n); this.close++; } this.n++; return true;
  }
  swap(i, j) { for (const [a, k] of [[this.m.instanceMatrix.array, 16], [this.tone.array, 4]]) for (let q = 0; q < k; q++) { const t = a[i * k + q]; a[i * k + q] = a[j * k + q]; a[j * k + q] = t; } }
  end() { const m = this.m; m.count = this.n; m.visible = this.n > 0; for (const [a, k] of [[m.instanceMatrix, 16], [this.tone, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; } }
}

const OUT = .55, FAR = 75, SIZE = [0, 0, 0, 0];          // metres it reaches beyond the car, and from where on nobody can see it
// The dark, soft patch of road under a car, where hardly any sky gets to. Without it a car seems to float as soon as it stands
// in the shade, in the rain or in the dark, where it has no shadow from the sun.
export class Contact extends Pool {
  constructor(scene, cap) {
    super(scene, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: 'attribute vec4 tone; varying vec2 vP, vHalf; varying float vFade; void main(){ vHalf = tone.xy; vP = position.xz * 2. * (tone.xy + OUT); vec4 p = viewMatrix * instanceMatrix * vec4(position, 1.); vFade = 1. - smoothstep(FAR * .6, FAR, -p.z); gl_Position = projectionMatrix * p; }'.replaceAll('OUT', OUT.toFixed(2)).replaceAll('FAR', FAR.toFixed(1)),
      // how far a point lies outside the car, less a little for its round corners: dark below it, gone after OUT metres
      fragmentShader: `varying vec2 vP, vHalf; varying float vFade; void main(){ vec2 q = abs(vP) - vHalf + .45; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .45, a = 1. - smoothstep(-.5, ${OUT.toFixed(2)}, d); gl_FragColor = vec4(0., 0., 0., a * a * .82 * vFade); }`,
    }), cap, { cast: false }); this.m.receiveShadow = false; this.m.renderOrder = 2;
  }
  // under a car of this length and width; d: metres from the viewer
  under(x, y, z, a, tilt, [l, , w], d) { if (d > FAR) return; SIZE[0] = l / 2; SIZE[1] = w / 2; this.put(x, y, z + .02, a, l + OUT * 2, 1, w + OUT * 2, SIZE, tilt, false); }
}

// One kind of thing at several distances: levels are [from this many metres, leave out parts below this many metres]
export class Levels {
  // shade: m up to which it throws a shadow. That of a lamp post is long under a low sun and would be seen to come and go
  constructor(scene, geo, mat, cap, levels) { if (!geo.boundingBox) geo.computeBoundingBox(); this.shade = geo.boundingBox.max.y > 4 ? 120 : 70; this.levels = levels; this.pools = levels.map(([from, size]) => new Pool(scene, size.call ? size(geo) : size ? without(geo, size) : geo, mat, cap, { cast: !from, share: true, stays: true })); }
  put(d, ...what) { let l = this.levels.length - 1; while (l && d < this.levels[l][0]) l--; return this.pools[l].put(...what); }
  begin() { for (const p of this.pools) p.begin(); }
  end() { for (const p of this.pools) p.end(); }
}

export const STONE = new Set(['rockSmall', 'rock', 'rockBig', 'riprap']);      // no two boulders of a shore are of one size
// granite of the coast: grey, dark, pale, tan and nearly white
export const TONES = [[1, .99, .96, 1], [.78, .79, .78, 1], [1.16, 1.13, 1.06, 1], [.64, .65, .65, 1], [1.08, 1.0, .89, 1], [1.32, 1.31, 1.26, 1]];
// wood that stood outside for one winter or for ten: from warm brown to silver grey
const GREY = [1, 1, 1, 1], weathered = (x, y) => { const v = Math.sin(x * 12.99 + y * 78.23) * 43758.55, k = (v - Math.floor(v)) ** 1.5, l = 1.06 - .2 * Math.abs(Math.sin(v)); GREY[0] = l * (1 - .34 * k); GREY[1] = l * (1 + .06 * k); GREY[2] = l * (1 + .52 * k); return GREY; };
const CAR = 190, CARS = 1500;                          // m, up to here a parked car is a model, and up to here a simple block
const grown = (d, r) => Math.min(1, (r - d) / (r * .15));     // things rise out of the ground at the edge of their reach, too small to notice


// boulders, known by a roughness that nothing else has: clouded and speckled stone, dark and smooth where the sea reaches
special('prop', { finish: `if (abs(vKit.x - .97) < .008) {
  vec3 n_ = abs(normalize(cross(dFdx(vW), dFdy(vW)))); vec2 v_ = n_.y > .6 ? vW.xz : n_.x > n_.z ? vW.zy : vW.xy; float a_ = exp(-length(vW - cameraPosition) * .03), g_ = vnoise(v_ * 21.) * .5 + vnoise(v_ * 67.) * .5; diffuseColor.rgb *= mix(vec3(.62, .62, .59), vec3(1.10, 1.10, 1.08), fbm(vW.xz * 2.1 + vW.y * vec2(1.3, -1.9))) * mix(1., mix(.45, 1.45, g_), a_);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .095, .040) * mix(.6, 1.3, g_), smoothstep(.55, .85, n_.y) * smoothstep(.50, .70, fbm(vW.xz * 1.7 + 20.)) * smoothstep(1.9, 2.6, vW.y) * step(vKit.x, .9725) * .6);      // moss on top, out of the reach of the sea
  float up_ = vW.y + (vnoise(vW.xz * .8) - .5) * .7, sea_ = smoothstep(1.45, .85, up_); diffuseColor.rgb *= mix(vec3(1.), vec3(.50, .50, .46), sea_);      // barnacles in the reach of every tide, brown weed below them
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .345, .31), smoothstep(.54, .72, vnoise(v_ * 38.) * .55 + vnoise(v_ * 7. + 5.) * .45) * smoothstep(1.7, 1.3, up_) * smoothstep(.45, .85, up_) * .8 * a_);
  float weed_ = smoothstep(1.05, .65, up_) * smoothstep(.30, .52, vnoise(v_ * 3.1) * .6 + vnoise(v_ * 17.) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.045, .032, .010), vec3(.155, .098, .026), vnoise(v_ * vec2(31., 19.))), weed_ * .9); rough_ = mix(rough_, .5, sea_); }` });

export class Scatter {
  constructor(scene, city, terrain) {
    this.scene = scene; this.city = city; this.terrain = terrain; this.at = [1e9, 1e9]; this.version = this.came = -1; this.reach = 1;
    const mat = kitMaterial({ key: 'prop', slim: true }), P = propModels(), caps = { lamp: 900, lampLow: 300, signal: 500, pole: 400, rack: 300, bench: 200, railBlack: 360, railWhite: 360, railGrey: 360, railCable: 360, blocks: 360, lowWall: 360, coping: 520, rockSmall: 900, rock: 900, rockBig: 400, riprap: 1400 };
    this.pools = {}; for (const k in P) this.pools[k] = new Levels(scene, slim(P[k]), mat, caps[k] || 160, P[k].userData.near ? [[0, () => slim(P[k].userData.near())], [24, () => slim(P[k].userData.mid())], [80, 0]] : P[k].index.count > 700 ? [[0, 0], [110, .2], [230, .4]] : [[0, 0]]);
    this.panes = new Pool(scene, slim(shelterPanes()), kitMaterial({ key: 'pane', slim: true, std: { transparent: true, opacity: .26, depthWrite: false } }), 40, { cast: false });
    const paint = kitMaterial({ key: 'car', slim: true }); this.cars = carModels().map(([hi, lo]) => [new Pool(scene, slim(hi), paint, 160, { stays: true }), new Pool(scene, slim(lo), paint, 500, { stays: true })]); this.contact = new Contact(scene, 260); this.block = carBlock(CAR, CARS); this.balconies = new Balconies(mat);
  }
  // things that arrive once the ride has begun, such as the logs on the beaches
  add(name, geo, mat, cap) { this.pools[name] = new Levels(this.scene, geo, mat, cap, [[0, 0]]); this.version = -1; }
  // every parked car of a tile as one simple block, for looking at from afar; close by the blocks make room for the models
  seen(t, x, y) { t.blocks.m.visible = t.blocks.m.count > 0 && this.city.dist(t.ref, x, y) < CARS * this.reach; }
  blocks(t) {
    const share = this.city.parked ?? 1; if (t.blocks?.share === share && t.tilt) return; const T = this.terrain, list = []; for (let i = 0, o = t.cars; i < o.length; i += 5) if (isParked(o[i + 4], share)) list.push(i);
    t.tilt ||= Float32Array.from({ length: t.cars.length / 5 }, (_, i) => { const [x, y, , a] = t.cars.subarray(i * 5, i * 5 + 5), dx = Math.cos(a) * 1.4, dy = Math.sin(a) * 1.4; return Math.atan2(T.level(x + dx, y + dy) - T.level(x - dx, y - dy), 2.8); });
    if (t.blocks) { t.group.remove(t.blocks.m); t.blocks.m.dispose(); t.blocks = null; } const m = new THREE.InstancedMesh(this.block.geo, this.block.mat, Math.max(1, list.length)), M = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), c = new THREE.Color(); m.count = list.length;
    list.forEach((i, n) => { const [x, y, z, a, s] = t.cars.subarray(i, i + 5); m.setMatrixAt(n, M.compose(P.set(x, z, -y), Q.setFromEuler(E.set(0, a, t.tilt[i / 5], 'YXZ')), S.set(...CAR_SIZE[carKind(s)]))); m.setColorAt(n, c.fromArray(carTone(carKind(s), s))); });
    if (list.length) m.computeBoundingSphere(); m.receiveShadow = true; t.group.add(m); t.blocks = { m, share };
  }
  // how much a piece of railing that stands at z rises over a metre: with the bridge it stands on, just inside its edge, or with the ground
  slope(x, y, z, s, c) {
    const T = this.terrain, deck = (k) => { const h = T.deck(x + s * k - c * .4, y - c * k - s * .4); return h !== null && Math.abs(h - z) < .8 ? h : null; };
    if (deck(0) === null) return (T.level(x + s, y - c) - T.level(x - s, y + c)) / 2; const a = deck(1), b = deck(-1); return a === null || b === null ? 0 : (a - b) / 2;
  }
  update(x, y, up = 0) {
    if (this.came !== this.city.came) { this.came = this.city.came; for (const t of this.city.tiles.values()) { this.blocks(t); this.seen(t, x, y); } }      // the plain cars of a tile come with it, however far away
    if (Math.hypot(x - this.at[0], y - this.at[1], up - this.up) < 7 && this.version === this.city.version) return false; this.at = [x, y]; this.up = up; this.version = this.city.version;
    const all = [...Object.values(this.pools), this.panes]; for (const p of all) p.begin(); this.contact.begin(); for (const c of this.cars) { c[0].begin(); c[1].begin(); }
    const q = this.reach, fine = allParts(q), near = this.city.near(x, y, 430 * q); this.block.near.value = CAR * q; this.block.end.value = CARS * q; this.balconies.update(this.city, x, y, q); for (const t of this.city.tiles.values()) this.seen(t, x, y);
    for (const t of near) {
      for (let i = 0, o = t.objs; i < o.length; i += 5) { const [name, r] = KINDS[o[i + 4]] || []; if (!name) continue; const d = Math.hypot(o[i] - x, o[i + 1] - y, o[i + 2] - up); if (d > r * q) continue;
        // railings and low walls lean with the ground along their length, so that each piece meets the next
        const rise = PIECES.has(o[i + 4]) ? this.slope(o[i], o[i + 1], o[i + 2], Math.sin(o[i + 3]), Math.cos(o[i + 3])) : 0;
        const wide = STONE.has(name) ? .72 + .62 * Math.abs(Math.sin(o[i] * 12.9 + o[i + 1] * 7.7)) : 1; this.pools[name]?.put(d, o[i], o[i + 1], o[i + 2], o[i + 3], wide, grown(d, r * q) * wide * (STONE.has(name) ? .68 + .3 * Math.abs(Math.sin(o[i] * 5.3 + o[i + 1] * 3.1)) : 1), wide, name === 'bench' ? weathered(o[i], o[i + 1]) : wide !== 1 ? TONES[Math.abs(Math.round(o[i] * 7 + o[i + 1] * 13)) % 6] : undefined, 0, d < this.pools[name]?.shade, rise); if (name === 'shelter' && d < 120) this.panes.put(o[i], o[i + 1], o[i + 2], o[i + 3]); }
      for (let i = 0, o = t.cars; i < o.length; i += 5) {
        const d = Math.hypot(o[i] - x, o[i + 1] - y, o[i + 2] - up); if (d > CAR * q + 9 || !isParked(o[i + 4], this.city.parked ?? 1)) continue; const s = o[i + 4], k = carKind(s);
        this.cars[k][d < fine ? 0 : 1].put(o[i], o[i + 1], o[i + 2] + .01, o[i + 3], 1, 1, 1, carTone(k, s), t.tilt[i / 5], d < 70); this.contact.under(o[i], o[i + 1], o[i + 2], o[i + 3], t.tilt[i / 5], CAR_SIZE[k], d - 10);
      }
    }
    for (const p of all) p.end(); this.contact.end(); for (const c of this.cars) { c[0].end(); c[1].end(); } return true;
  }
}
