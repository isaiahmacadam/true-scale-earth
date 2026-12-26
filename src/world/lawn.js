// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Blades of grass on every lawn near the eye, and the map that tells the ground where paths run and where feet and roots wear the
// grass. What a lawn looks like at a place is decided in turf.js, for the blades and the ground alike, so none of it is stored.
// Source: own design, after photos of the parks at English Bay. How many blades there are is far fewer than on a real lawn.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { foot, rise, lawn, paved } from '../city/foot.js';
import { little } from '../core/bits.js';
import { piece } from '../core/piece.js';
import { U, patch } from '../core/shared.js';
import { SHORE, SURF } from './shore.js';
import { Daffodils, LawnFlowers } from './blooms.js';
import { NONE, TURF, TURF_AT, dryness, lawnFlowers } from './turf.js';

const N = 256, HALF = N / 2, STEP = 28;                    // the map: squares of one metre across, and how far one goes before it is drawn anew
const PATH = new Set([3, 6, 7, 24]), SITS = new Set([0, 29, 43]);      // numbers as in core/materials.js, and the benches in props.js
// the same as lists, by the number of the surface: grass, paths, and all that is paved, or no ground at all (255): a lawn ends at water and houses as it does at paving
const list = (is) => Uint8Array.from({ length: 256 }, (_, m) => is(m)), LAWN = list(lawn), WALK = list((m) => PATH.has(m)), BARE = list(paved);
export const BLADES = 1800, FULL = 3.2, REACH = 27;        // blades on a square metre, up to how far all of them are drawn, and where the last ones end
export const share = (d, full = FULL) => Math.min(1, (full / Math.max(d, full)) ** 1.45);      // how many of them are left at a distance
// How the grass is drawn. rings: from how many metres on fewer blades of each square metre are drawn; caps: the most squares in each. On Ultra it is twice as thick, a little longer
// and goes on as far as one can tell blades from a green floor; from `thin` metres on a blade is one triangle. flowers: how many places for one on a square metre
const MOWN = { blades: BLADES, full: FULL, reach: REACH, rings: [0, 5, 12], caps: [260, 700, 2600], thin: 5, tall: 1.12, flowers: 64, slack: 0 };
export const LUSH = { blades: 2400, full: 5, reach: 72, rings: [0, 7, 11, 17, 27, 44], caps: [300, 420, 700, 1200, 2600, 5200], thin: 11, tall: 1.3, flowers: 170, slack: .4 };
const rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

// The fourth part of the leaf map. near: how much of the square metres around a point is paved, blurred, so that its middle value runs
// along the edge; park: how much of the paving a few metres around is a path, and nothing where a street or a square is as near: only in a park does grass creep over an edge; worn: places that feet and roots keep bare; open: 0 below a bridge or a terrace, for what lies up there would ask the lawn below.
export class Wear {
  constructor(city, terrain) { this.city = city; this.terrain = terrain; this.at = null; this.hard = new Float32Array(N * N); this.park = new Float32Array(N * N); this.road = new Float32Array(N * N); this.worn = new Float32Array(N * N); this.tmp = new Float32Array(N * N); this.open = new Uint8Array(N * N); this.work = null; }
  edges() {      // the squares through which an edge runs count for the part of them that is paved
    const { hard, city: { tiles, man } } = this, e = man.grid || man.extent, S = man.tile; for (const [id, t] of tiles) { if (!t.rim) continue; const [i, j] = id.split('_').map(Number), u = e[0] + i * S - this.x + HALF, v = e[1] + j * S - this.y + HALF; if (u > N || v > N || u < -S || v < -S) continue;
      for (const r of t.rim) { const k = r >>> 5, a = u + k % 400, b = v + (k / 400 | 0); if (a >= 0 && b >= 0 && a < N && b < N) hard[Math.floor(b) * N + Math.floor(a)] = (r & 31) / 16; } }
  }
  *blur(a, times, mid = 2) {
    const b = this.tmp, all = mid + 2; for (let n = 0; n < times; n++) {
      for (let k = 0; k < N * N; k += N) { const z = k + N - 1; b[k] = (a[k] + a[k] * mid + a[k + 1]) / all; for (let i = k + 1; i < z; i++) b[i] = (a[i - 1] + a[i] * mid + a[i + 1]) / all; b[z] = (a[z - 1] + a[z] * mid + a[z]) / all; }
      for (let j = 0; j < N; j++) { const k = j * N, e = k + N, l = j ? -N : 0, r = j < N - 1 ? N : 0; for (let i = k; i < e; i++) a[i] = (b[i + l] + b[i] * mid + b[i + r]) / all; } yield;
    }
  }
  // is there a bridge or a terrace above the ground here? What lies on it has nothing to do with the lawn below
  above(x, y) { const d = this.terrain?.deck(x, y) ?? null; return d !== null && d - this.terrain.ground(x, y) > .6; }
  spot(x, y, r, much) { const u = x - this.x + HALF, v = y - this.y + HALF; for (let j = Math.max(0, Math.floor(v - r)); j <= Math.min(N - 1, v + r); j++) for (let i = Math.max(0, Math.floor(u - r)); i <= Math.min(N - 1, u + r); i++) { const w = much * Math.min(1, 1.6 * (1 - Math.hypot(i + .5 - u, j + .5 - v) / r)); if (w > this.worn[j * N + i]) this.worn[j * N + i] = w; } }
  // all that the map is made of, tile by tile: is it still the same after a tile has come or gone somewhere?
  parts(x, y) { return this.city.near(x, y, HALF * 1.5).flatMap((t) => [t.foot, t.rim, t.trees, t.objs]); }
  // Says when there is a new map. All of it at once took 6 ms on a fast Mac and 30 on a phone, every 28 m, so it comes in small steps, and until it is done the last one stays
  update(x, y) {
    const { city } = this, far = this.at ? Math.hypot(x - this.x, y - this.y) : 1e9; if (this.work && far < HALF) return this.go();
    if (far < STEP) {      // the exact ground of a tile comes after the tile itself
      if (this.version === city.version && this.floors === city.floors || ++this.wait <= (this.any ? 30 : 8)) return false; this.version = city.version; this.floors = city.floors; this.wait = 0;
      const now = this.parts(this.x, this.y); if (now.length === this.of.length && now.every((p, i) => p === this.of[i])) return false;
    }
    this.x = Math.round(x); this.y = Math.round(y); this.at = true; this.version = city.version; this.floors = city.floors; this.wait = 0; this.of = this.parts(this.x, this.y); this.work = this.making(); return this.go(far >= HALF);
  }
  go(all) { if (!little(this.work, all)) return false; this.work = null; return true; }
  *making() {
    const { hard, park, road, worn, open, city, city: { man, tiles } } = this; worn.fill(0); let any = 0;
    // a tile at a time, as foot() in city/foot.js looks up one place
    const S = man.tile, [e0, e1] = man.grid || man.extent, line = (from, e) => Array.from({ length: N }, (_, i) => { const p = from - HALF + i + .5, k = Math.floor((p - e) / S); return [k, Math.min(399, p - e - k * S | 0)]; }), across = line(this.x, e0), up = line(this.y, e1);
    for (let j = 0, k = 0; j < N; j++) { const [tj, v] = up[j]; let ti = null, f; for (let i = 0; i < N; i++, k++) { const [t, u] = across[i]; if (t !== ti) f = tiles.get(`${ti = t}_${tj}`)?.foot; const m = f ? f[v * 400 + u] : 4; any += LAWN[m]; hard[k] = BARE[m]; park[k] = WALK[m]; road[k] = m === 255 ? 0 : BARE[m] & ~WALK[m]; } if (j % 32 === 31) yield; }
    if (any) { this.edges(); yield; yield* this.blur(hard, 1, 6); yield* this.blur(park, 6); yield* this.blur(road, 2); for (const t of city.near(this.x, this.y, HALF)) { for (let i = 0, o = t.trees; i < o.length; i += 6) { if (o[i + 4] > 1.2) this.spot(o[i], o[i + 1], 1.9, .85); if (i % 2400 === 2394) yield; } for (let i = 0, o = t.objs; i < o.length; i += 5) if (SITS.has(o[i + 4])) this.spot(o[i], o[i + 1], 1.9, .54); yield; } }
    open.fill(255); if (any) for (let j = 0, k = 0; j < N; j++) { for (let i = 0; i < N; i++, k++) if (this.above(this.x - HALF + i + .5, this.y - HALF + j + .5)) open[k] = 0; if (j % 8 === 7) yield; }
    // the picture and its place change in one go
    this.any = any; const map = U.uLitter.value, d = map.image.data.subarray(N * N * 3 * 4); for (let k = 0, o = 0; k < N * N; k++, o += 4) { d[o] = hard[k] * 255; d[o + 1] = Math.min(255, park[k] * 900) * Math.max(0, 1 - road[k] * 6); d[o + 2] = worn[k] * 255; d[o + 3] = open[k]; }
    TURF_AT.uTurfAt.value.set(this.x, this.y, 1 / N, any ? 1 : 0); piece(map, d, N, N, 0, N * 3);
  }
}

// One square metre of blades. A blade is three triangles, or one of them (`plain`); the first blades in the list are the ones that are left furthest away.
function patchOf(count) {
  const r = rnd(5), at = new Float32Array(count * 15), of = new Uint8Array(count * 20), idx = new Uint16Array(count * 9), plain = new Uint16Array(count * 3), side = Math.ceil(Math.sqrt(count));
  const spots = Array.from({ length: count }, (_, i) => [(i % side + r()) / side, (Math.floor(i / side) + r()) / Math.ceil(count / side)]).map((p) => [r(), p]).sort((a, b) => a[0] - b[0]);
  spots.forEach(([, [x, y]], i) => {
    const a = r(), h = r(), b = i * 5; [[-1, 0], [1, 0], [-1, .55], [1, .55], [0, 1]].forEach(([s, t], v) => { at.set([x - .5, t, y - .5], (b + v) * 3); of.set([s * 127 + 128, a * 255, h * 255, i / count * 255], (b + v) * 4); });
    idx.set([b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4], i * 9); plain.set([b, b + 1, b + 4], i * 3);
  });
  return { position: new THREE.BufferAttribute(at, 3), of: new THREE.BufferAttribute(of, 4, true), index: new THREE.BufferAttribute(idx, 1), plain: new THREE.BufferAttribute(plain, 1) };
}

export class Lawn {
  constructor(scene, city, terrain, low = false) {
    this.scene = scene; this.city = city; this.terrain = terrain; this.wear = new Wear(city, terrain); this.known = new Map(); this.feet = new WeakMap(); this.here = []; this.built = 0; this.reach = 1; this.far = { value: REACH }; this.press = { value: new THREE.Vector3() }; this.at = [1e9, 1e9, 0]; this.dir = new THREE.Vector3(); this.seen = new THREE.Vector4(); this.bulbs = null; this.low = low; this.sow(low ? { ...MOWN, blades: BLADES * .4 | 0 } : MOWN);
  }
  // the surface of the blades
  static surface(how = MOWN, far = { value: REACH }, press = { value: new THREE.Vector3() }) {
    const { full } = how, fine = how === LUSH; return patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), {
      key: 'lawn' + full, uniforms: { ...SHORE, ...TURF_AT, uFar: far, uPress: press }, vBegin: true, shadowAt: 'vW + vec3(0., .6, 0.)',
      vPars: `attribute vec4 of, cell; attribute vec2 lie; uniform sampler2D uLitter; uniform float uFar; uniform vec3 uPress; varying vec3 vBlade, vHue; varying vec4 vOpen;\n${SURF}\n${TURF}`,
      // a blade turns its flat side to the eye and is never thinner than a dot of the picture, so that it doesn't flicker
      vMain: `float turn_ = cell.w; vec2 o_ = position.xz; o_ = mat2(cos(turn_), sin(turn_), -sin(turn_), cos(turn_)) * o_; vec3 root_ = vec3(cell.x + o_.x, cell.z + dot(o_, lie), -cell.y - o_.y); vec2 p_ = vec2(root_.x, -root_.z); vec3 to_ = root_ - cameraPosition; float dist_ = length(to_);
        float rank_ = of.w, left_ = pow(${full.toFixed(1)} / max(dist_, ${full.toFixed(1)}), 1.45) * 1.02; if (rank_ > left_ || dist_ > uFar) ${NONE}      // about a third of all blades are none, and those are done here
        vec3 path_ = paths(p_); vec4 g_ = turf(p_, path_); vec4 sea_ = beachAt(p_); float h_ = of.z, own_ = h21(floor(p_ * 41.));
        float grow_ = smoothstep(0., .25, left_ - rank_ + .02) * (1. - smoothstep(uFar * .55, uFar, dist_)) * smoothstep(own_ * .7, own_ * .7 + .3, path_.x > 0. ? .9 : g_.x) * smoothstep(.02, -.06, mix(path_.x + .05, tongue(p_, path_), path_.y));
        if (sea_.w > -3.) grow_ *= smoothstep(.1, -.6, sea_.w + (fbm(p_ * .45) - .5) * 3.4 + (vnoise(p_ * 2.7) - .5) * 1.5 + (vnoise(p_ * 19.) - .5) * 1.1);
        if (grow_ < .02) ${NONE}      // all its corners have the same root, so all of them go
        // mown to some 5 cm, with clumps that grow faster; clover lies lower and is broader
        float clump_ = vnoise(p_ * 3.7 + 11.), tall_ = ${how.tall.toFixed(2)} * (.030 + .038 * h_) * (.7 + .9 * clump_ * clump_ + .35 * step(.94, own_)) * mix(1., .62, g_.w) * mix(1., .78, g_.z) * mix(1.28, .92, smoothstep(.0, .55, -path_.x)) * mix(.62, 1., g_.x) * grow_, a_ = of.y * 6.2832 + own_ * 3., t_ = position.y; vec2 lean_ = vec2(cos(a_), sin(a_)) * tall_ * (.10 + .62 * fract(h_ * 7.3));
        ${fine ? 'tall_ *= 1. - uPress.z * .72 * (1. - smoothstep(.18, .75, distance(p_, uPress.xy)));' : ''}      // the thick grass of Ultra lies flat around the gull, or nobody would see its feet
        lean_ += vec2(1., .4) * sin(uTime * 1.7 + p_.x * 1.3 + p_.y * .9) * .10 * tall_; vec3 side_ = normalize(vec3(-to_.z, 0., to_.x)); float wide_ = max(.0015 + .0011 * h_, dist_ * .00062) * (1. + g_.w * .5) * smoothstep(0., .3, grow_) * (1. + .45 * smoothstep(5., 18., dist_));
        transformed = root_ + vec3(lean_.x * t_ * t_, tall_ * t_ * (1. - .12 * t_), lean_.y * t_ * t_) + side_ * (of.x * 2. - 1.) * wide_ * (1. - t_ * t_ * .35) - vec3(0., .006, 0.);
        objectNormal = normalize(vec3(lean_.x * 16., .55 + t_ * .5, lean_.y * 16.) + vec3(0., .5, 0.)); vBlade = vec3(t_, h_ * .6 + own_ * .4, dist_);
        vec3 hue_ = turfHue(vec3(.062, .130, .021) * mix(${fine ? '.74, 1.95' : '.62, 1.62'}, vBlade.y), p_, g_); hue_ = mix(hue_, vec3(.235, .195, .098), step(.95, vBlade.y) * .55);
        hue_ *= mix(vec3(.92, 1., .85), vec3(1.12, 1.03, .92), hnoise(p_ * .021 + 5.)) * mix(.86, 1.12, hfbm(p_ * .045) * 1.05) * mix(mix(${fine ? '.46, 1.52' : '.50, 1.56'}, t_), 1.04, smoothstep(9., 24., dist_) * .7) * mix(1., .55, uWet); vec3 thr_ = through(root_); vHue = mix(hue_ * .92, hue_, smoothstep(2., 12., dist_)) * thr_;
        float low_ = max(dot(to_ / dist_, uSun), 0.) * t_; vOpen = vec4(skyOpen(root_), ${fine ? 'low_ * low_ * .16 * cityShadow(root_ + vec3(0., .5, 0.))' : '0.'}, .34 + .5 * low_, 1.2 / thr_.g);      // on Ultra blades let the low sun through`,
      fPars: 'varying vec3 vBlade, vHue; varying vec4 vOpen;',      // the colour is worked out at the corners: a blade is a few dots wide, and as many as cover the picture would each ask for the whole lawn
      fColor: `diffuseColor.rgb = vHue; rough_ = mix(.8, .45, uWet); gloss = .2; occ = ambient(vOpen.x) * mix(mix(.74, 1.12, vBlade.x), 1., smoothstep(9., 24., vBlade.z)) * vOpen.w; occS = occ * .25;${fine ? ' emi = vHue * uSunCol * vec3(1., .95, .45) * vOpen.y;' : ''}`,
      fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN * (vWN.y < 0. ? -1. : 1.) + vec3(uSun.x, 0., uSun.z) * vOpen.z * smoothstep(-.02, .12, uSun.y)), 0.)).xyz);',
    });
  }
  // makes the blades for one way of drawing the grass and gives up those of another
  sow(how) {
    if (this.rings) { for (const { m, g } of [...this.rings, ...this.flowers.rings]) { this.scene.remove(m); g.dispose(); } this.rings[0].m.material.dispose(); this.flowers.rings[0].m.material.dispose(); } else this.mown = how; this.how = how; TURF_AT.uMist.value.set(12, 26).multiplyScalar(how.reach / REACH); const { scene } = this, { blades, full } = how, parts = patchOf(blades), up = new THREE.BufferAttribute(new Int8Array(blades * 15).map((_, i) => i % 3 === 1 ? 127 : 0), 3, true), mat = Lawn.surface(how, this.far, this.press);
    this.rings = how.rings.map((from, i) => {
      const cap = how.caps[i], plain = from >= how.thin, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', parts.position); g.setAttribute('normal', up); g.setAttribute('of', parts.of); g.setIndex(plain ? parts.plain : parts.index); g.setDrawRange(0, Math.ceil(blades * share(from, full)) * (plain ? 3 : 9));
      const cell = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), lie = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); for (const a of [cell, lie]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('cell', cell); g.setAttribute('lie', lie); g.instanceCount = 0;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; scene.add(m); return { m, g, cell, lie, cap, from, n: 0 };
    }); this.flowers = new LawnFlowers(scene, this.rings, this.far, how.flowers);
  }
  // the bulbs that gardeners set here, see cities/<city>/flowers.json
  plant(places) { this.bulbs = new Daffodils(this.scene, this.city, this.terrain, places); }
  // the square metre i, j: how high its middle lies and how it slopes, or 0 where no grass grows
  // how far the drawn lawn lies above the land's own height in a square metre, 0 where there is none
  rise(i, j) { return rise(this.city.tiles, this.city.man, i, j); }
  square(i, j) {
    const k = i * 65536 + j; let s = this.known.get(k); if (s !== undefined) return s; const { city, terrain: T } = this, x = i + .5, y = j + .5; let grass = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = foot(city.tiles, city.man, x + a, y + b); if (m === undefined) return 0; if (lawn(m)) grass++; }
    s = 0; if (grass && T.land?.at(x, y) == null) { const h = (a, b) => T.ground(x + a, y + b), l = h(-.5, 0), r = h(.5, 0), d = h(0, -.5), u = h(0, .5); if (Math.max(Math.abs(r - l), Math.abs(u - d)) < 1.1) { const up = this.rise(i, j) ?? 0, k = (a, b) => this.rise(i + a, j + b) ?? up; s = [(l + r + d + u) / 4 + .15 + up, r - l + (k(1, 0) - k(-1, 0)) / 2, u - d + (k(0, 1) - k(0, -1)) / 2]; } }
    this.known.set(k, s); return s;
  }
  // New ground has come, with a tile or with a landmark that lays its own: only the squares on it and right beside it are asked again. All of them anew held up the picture each time a tile came
  renew() {
    const { grid, tile } = this.city.man, { built } = this.terrain, news = built.slice(this.built); this.built = built.length; for (const [id, t] of this.city.tiles) if (this.feet.get(t) !== t.foot) { this.feet.set(t, t.foot); const [i, j] = id.split('_'); const x = grid[0] + i * tile, y = grid[1] + j * tile; news.push([x - 1, y - 1, x + tile + 1, y + tile + 1]); }
    if (news.length) for (const k of this.known.keys()) { const j = ((k + 32768) & 65535) - 32768, i = (k - j) / 65536; if (news.some(([x0, y0, x1, y1]) => i + .5 >= x0 && i + .5 <= x1 && j + .5 >= y0 && j + .5 <= y1)) this.known.delete(k); }
  }
  // The squares with grass around the eye, in the order they are drawn: the same ones until it stands on another square metre
  near(x, y, R) {
    const X = Math.floor(x), Y = Math.floor(y), l = this.here; if (l.X === X && l.Y === Y && l.R === R) return l; let room = this.how.slack && !this.rush ? 1500 : 1e9; l.length = 0;      // room: so many squares that nobody has looked at yet, or a wide lawn would hold up the picture; the others follow in the next ones
    for (let i = Math.floor(X - R) - 1; i <= X + R + 2; i++) for (let j = Math.floor(Y - R) - 1; j <= Y + R + 2; j++) { const flat = Math.hypot(i - X, j - Y) - .71; if (flat > R || flat > REACH && !this.known.has(i * 65536 + j) && --room < 0) continue; const s = this.square(i, j); if (s) l.push([i, j, s]); }
    l.X = room < 0 ? NaN : X; l.Y = Y; l.R = R; return l;
  }
  update(camera, day, reach = 1) {
    const lush = reach > 1 && !this.low; if (lush !== (this.how === LUSH)) { this.sow(lush ? LUSH : this.mown);      // never on a phone
      this.at[0] = 1e9; }
    const { x, y: up, z } = camera.position, y = -z, { rings, dir, at, city, how } = this, { slack } = how, R = how.reach * Math.min(1, .35 + .65 * reach); this.wear.update(x, y); if (this.known.size > (slack ? 9e4 : 4e4)) { this.known.clear(); this.here.X = NaN; }
    if (this.floors !== city.floors || this.built !== this.terrain.built.length) { this.renew(); this.floors = city.floors; this.here.X = NaN; at[0] = 1e9; }
    if (day !== this.day) { this.day = day; TURF_AT.uDry.value = dryness(day); TURF_AT.uBloom.value.set(...lawnFlowers(day)); at[0] = 1e9; } this.bulbs?.update(x, y, up, day, reach); camera.getWorldDirection(dir); const high = up - this.terrain.ground(x, y); if (high > R) { for (const r of rings) r.m.visible = false; this.flowers.update(); at[0] = 1e9; return; }
    if (Math.hypot(x - at[0], y - at[1], up - at[2]) < .02 + slack && dir.distanceTo(this.seen) < .002 + slack * .08 && this.version === city.version) return; at[0] = x; at[1] = y; at[2] = up; this.seen.copy(dir); this.version = city.version; this.far.value = R;
    // only the squares in front of the eye: within the angle of the picture's corners, or close enough to lie under it
    const wide = Math.atan(Math.hypot(1, camera.aspect) * Math.tan(camera.fov * Math.PI / 360)) + .06 + slack * .1, cos = Math.cos(Math.min(wide, 1.5)); for (const r of rings) r.n = 0;
    const here = this.near(x, y, R); for (const [i, j, s] of here) {
      const a = i + .5 - x, b = j + .5 - y, flat = Math.hypot(a, b); if (flat > R) continue; const c = s[0] - up, d = Math.hypot(flat, c); if (d > R || d > 1.6 && a * dir.x - b * dir.z + c * dir.y < d * cos - .9 - slack) continue;
      let q = rings.length - 1; while (q && d - .75 - slack <= how.rings[q]) q--; const ring = rings[q]; if (ring.n >= ring.cap) continue; const turn = ((i * 7 + j * 13) & 3) * Math.PI / 2; ring.cell.array.set([i + .5, j + .5, s[0], turn], ring.n * 4); ring.lie.array.set([s[1], s[2]], ring.n * 2); ring.n++;
    }
    for (const r of rings) { r.g.instanceCount = r.n; r.m.visible = r.n > 0; for (const [b, k] of [[r.cell, 4], [r.lie, 2]]) { b.clearUpdateRanges(); b.addUpdateRange(0, r.n * k); b.needsUpdate = true; } } this.flowers.update(); if (here.X !== here.X) at[0] = 1e9;      // not all of them yet
  }
}
