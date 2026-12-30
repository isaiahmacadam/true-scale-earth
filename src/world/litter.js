// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the trees let fall: leaves in autumn and petals in spring, drawn by the ground itself, so that they lie on every kerb,
// step and slope. A small map around the rider says how thickly they lie, and in which colour. The same map carries the forest trails
// (`trace`, set by trails.js) and says where streets are dirty (`rough`, set by rough.js), because the ground has no room for a texture of their own: bands of
// leaves, petals and trails, lawns (lawn.js), dirt (grime.js) and the quarters of each lawn, one above the other.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { KINDS, look, SPREAD } from '../life/season.js';
import { BANDS, layers, scraps } from './grime.js';

const N = 256, CELL = 1.5, HALF = N * CELL / 2;            // cells across, metres each
const EDGE = 4;                                            // metres on both sides of a trail's edge that the third band can tell
export const AROUND = HALF, STEP = 24;                    // how far the map reaches, and how far the rider goes before it is drawn anew

// One tile of ground, 2 metres wide. Red: how light a leaf is, green: which leaves lie there first (0: no leaf). Blue and alpha: the
// same for petals. The leaves that lie there first are drawn last, so that none of them hides under a leaf that has yet to fall.
function scatterTexture() {
  const S = 512, data = new Uint8Array(S * S * 4); let s = 9; const r = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const draw = (at, count, size, shape) => {
    for (let i = 0; i < count; i++) {
      const x = r() * S, y = r() * S, a = r() * 6.283, l = size * (.7 + r() * .6), level = 40 + Math.floor((i + r()) / count * 215), light = 120 + r() * 110, c = Math.cos(a), q = Math.sin(a), R = Math.ceil(l);
      for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const u = (k * c + j * q) / l, v = (j * c - k * q) / l; if (!shape(u, v, i)) continue; const o = (((Math.round(y + j) + S) % S) * S + (Math.round(x + k) + S) % S) * 4; data[o + at] = light * (Math.abs(v) < .06 ? .72 : 1); data[o + at + 1] = level; }
    }
  };
  // maple leaves with five points and a stalk, plain pointed leaves, both about 8 cm long, and petals of 2 cm
  const POINTS = [0, 1, .5, .95, .84, .42, -.95, .84, .42, 1.95, .5, .4, -1.95, .5, .4];      // of each: its direction, how long and how wide it is. One plain list, because this is asked a million times
  const maple = (u, v) => { const d = Math.hypot(u, v), a = Math.atan2(v, u); let e = .3; for (let k = 0; k < 15; k += 3) e = Math.max(e, POINTS[k + 1] * (1 - .72 * Math.min(1, Math.abs(a - POINTS[k]) / POINTS[k + 2]))); return d < e || (u < 0 && u > -1 && Math.abs(v) < .05); };
  const plain = (u, v) => Math.abs(u) < 1 && Math.abs(v) < .4 * Math.pow(Math.cos(u * 1.5708), .8);
  draw(0, 1900, 10.5, (u, v, i) => i % 5 < 2 ? maple(u, v) : plain(u, v)); draw(2, 2300, 3, (u, v) => u * u + v * v * 1.9 < 1);
  const both = new Uint8Array(data.length * 2); both.set(data); both.set(scraps(S, r), data.length);      // the second layer: what people drop
  const t = new THREE.DataArrayTexture(both, S, S, 2); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  t.onUpdate = () => { t.image = { data: null, width: S, height: S, depth: 2 }; t.onUpdate = null; }; return t;      // from then on only the graphics card holds it
}

// One leaf map serves both levels of a bridge. Keep the deck exposed while riding on it.
export function underRoof(city, x, y, deck = false) {
  const T = city.terrain, bridge = T.deck(x, y);
  if (!deck && bridge != null) return true;
  const roof = city.roof(x, y, Infinity, null, true);
  return roof > -Infinity && roof > (bridge ?? T.ground(x, y)) + .5;
}

export class Litter {
  constructor(fine = true) {
    this.sum = new Float32Array(N * N * 2 * 4); this.lawns(fine);
    U.uScatter.value = scatterTexture(); this.kinds = null; this.trace = this.rough = null; this.on(196);
  }
  lawns(fine) {
    const old = this.map, height = (fine ? BANDS : BANDS - 1) * N;
    if (old?.image.height === height) return;
    const data = new Uint8Array(N * height * 4);
    if (old) { data.set(old.image.data.subarray(0, data.length)); old.dispose(); }
    this.map = new THREE.DataTexture(data, N, height, THREE.RGBAFormat); this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
    U.uLitter.value = this.map; this.map.needsUpdate = true;
  }
  on(day) { this.fall = day > 200; this.kinds = KINDS.map((_, k) => [look(k, day + SPREAD), look(k, day - SPREAD)]); this.any = this.kinds.some(([a, b]) => a.leaves + a.petals + b.leaves + b.petals + (this.fall ? a.turned + b.turned : 0) > .01); }
  begin(x, y) { this.x = Math.round(x / CELL) * CELL; this.y = Math.round(y / CELL) * CELL; if (this.any || this.full) this.sum.fill(0); this.full = false; }
  // a tree at x, y with crown radius r: kind of year and seed
  tree(x, y, r, kind, seed) {
    if (!this.any) return; const [a, b] = this.kinds[kind] || this.kinds[0], turned = a.turned + (b.turned - a.turned) * seed; let leaves = a.leaves + (b.leaves - a.leaves) * seed; const petals = a.petals + (b.petals - a.petals) * seed; if (this.fall) leaves = Math.max(leaves, .42 * turned);      // the first ones lie below while the tree still wears its colours
     if (leaves > .01) this.spread(0, x, y, r * 1.7 + 1, leaves, a.lying); if (petals > .01) this.spread(1, x, y, r * 1.35 + .6, petals, a.petal);
  }
  spread(half, x, y, r, much, [cr, cg, cb]) {
    const u = (x - this.x + HALF) / CELL, v = (y - this.y + HALF) / CELL, R = r / CELL; this.full = true;
    for (let j = Math.max(1, Math.floor(v - R)); j <= Math.min(N - 2, v + R); j++) for (let i = Math.max(1, Math.floor(u - R)); i <= Math.min(N - 2, u + R); i++) { const d = 1 - Math.hypot(i + .5 - u, j + .5 - v) / R; if (d <= 0) continue; const w = much * Math.min(1, d * 1.8), o = ((half * N + j) * N + i) * 4, s = this.sum; s[o] += cr * w; s[o + 1] += cg * w; s[o + 2] += cb * w; s[o + 3] += w; }
  }
  // The same two bands feed the wind and the ground. A tree on a roof must not seed the street below.
  // Keep the previous map in use while checking a new one, and ask only once where the two overlap.
  *shelter(city, deck) {
    const s = this.sum, band = N * N * 4, cache = this.cover;
    let start = performance.now(), checked = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = (j * N + i) * 4;
      if (checked >= 16 || k % 4096 === 0) {
        if (performance.now() - start > .45) { yield; start = performance.now(); }
        checked = 0;
      }
      if (!(s[k + 3] || s[band + k + 3])) continue;
      checked++;
      const x = this.x + (i + .5) * CELL - HALF, y = this.y + (j + .5) * CELL - HALF;
      const key = Math.floor(x / CELL) * 65536 + Math.floor(y / CELL);
      let covered = cache.get(key);
      if (covered === undefined) {
        covered = underRoof(city, x, y, deck);
        cache.set(key, covered);
      }
      if (covered) { s.fill(0, k, k + 4); s.fill(0, band + k, band + k + 4); }
    }
  }
  // a trail from a to b: half its width, how earthy it is (0 grey gravel, 1 forest earth, -1 for a greenway). Red: metres inside its edge
  way(ax, ay, bx, by, half, earth) { this.nearWay = true; this.band(ax, ay, bx, by, half, (d, o, v) => { if (v > d[o]) { d[o] = v; d[o + 1] = earth < 0 ? 255 : earth * 192; } }); }
  // calls put for each cell around the way from a to b, with how far inside its edge that lies, as the map says it: 255 for EDGE metres inside, 0 for as many outside
  band(ax, ay, bx, by, half, put) {
    const d = this.map.image.data, R = half + EDGE, ux = bx - ax, uy = by - ay, ll = ux * ux + uy * uy || 1, X = this.x - HALF, Y = this.y - HALF, on = (v) => Math.min(N - 1, Math.max(0, Math.round(v / CELL - .5)));
    for (let j = on(Math.min(ay, by) - R - Y), j1 = on(Math.max(ay, by) + R - Y); j <= j1; j++) for (let i = on(Math.min(ax, bx) - R - X), i1 = on(Math.max(ax, bx) + R - X); i <= i1; i++) {
      const x = X + (i + .5) * CELL - ax, y = Y + (j + .5) * CELL - ay, t = Math.min(1, Math.max(0, (x * ux + y * uy) / ll)); put(d, ((2 * N + j) * N + i) * 4, Math.min(255, (half - Math.hypot(x - ux * t, y - uy * t) + EDGE) / (2 * EDGE) * 255));
    }
  }
  // the bank of a lake from a to b, the water on its left. Blue: how close to the water, .5 at its edge, 0 from 4 m on over the land and 1 from 4 m on over the water
  bank(ax, ay, bx, by) {
    this.nearWay = true;
    const d = this.map.image.data, ux = bx - ax, uy = by - ay, ll = ux * ux + uy * uy || 1, X = this.x - HALF, Y = this.y - HALF, on = (v) => Math.min(N - 1, Math.max(0, Math.round(v / CELL - .5)));
    for (let j = on(Math.min(ay, by) - 6 - Y), j1 = on(Math.max(ay, by) + 6 - Y); j <= j1; j++) for (let i = on(Math.min(ax, bx) - 6 - X), i1 = on(Math.max(ax, bx) + 6 - X); i <= i1; i++) {
      const x = X + (i + .5) * CELL - ax, y = Y + (j + .5) * CELL - ay, t = Math.min(1, Math.max(0, (x * ux + y * uy) / ll)), o = ((2 * N + j) * N + i) * 4 + 2, v = 127.5 + Math.max(-1, Math.min(1, Math.hypot(x - ux * t, y - uy * t) / 4)) * (ux * y - uy * x > 0 ? 127.5 : -127.5); if (Math.abs(v - 127.5) < Math.abs(d[o] - 127.5)) d[o] = v;      // the nearest edge counts
    }
  }
  // a paved way from a to b stays paved, whatever trail crosses it or runs beside it. Alpha: metres inside its edge
  keep(ax, ay, bx, by, half) { this.band(ax, ay, bx, by, half, (d, o, v) => { if (v > d[o + 3]) d[o + 3] = v; }); }
  // dirty ground from a to b, `half` metres to both sides and fading out over the last two. Red: how dirty (0 to 1). alley: the ground is that of an alley.
  // Green: which way it runs, alpha: how far from its middle, both only there and a little beyond its edge, so that nothing blends into them
  soil(ax, ay, bx, by, half, much, alley = false) {
    const d = this.map.image.data, ux = bx - ax, uy = by - ay, ll = ux * ux + uy * uy || 1, L = Math.sqrt(ll), X = this.x - HALF, Y = this.y - HALF, R = half + (alley ? 3 : 0), on = (v) => Math.min(N - 1, Math.max(0, Math.round(v / CELL - .5))), turn = ((Math.atan2(uy, ux) / Math.PI) % 1 + 1) % 1, way = (.1 + .9 * turn) * 255, flip = Math.atan2(uy, ux) < 0 || turn === 0 && ux < 0 ? -1 : 1;
    for (let j = on(Math.min(ay, by) - R - Y), j1 = on(Math.max(ay, by) + R - Y); j <= j1; j++) for (let i = on(Math.min(ax, bx) - R - X), i1 = on(Math.max(ax, bx) + R - X); i <= i1; i++) {
      const x = X + (i + .5) * CELL - ax, y = Y + (j + .5) * CELL - ay, t = Math.min(1, Math.max(0, (x * ux + y * uy) / ll)), far = Math.hypot(x - ux * t, y - uy * t), o = ((4 * N + j) * N + i) * 4; if (far > R) continue; const w = 255 * much * Math.min(1, Math.max(0, (half - far) / 2)); if (w > d[o]) d[o] = w;
      if (alley && (!d[o + 1] || far < Math.abs(d[o + 3] / 255 - .5) * 12)) { d[o + 1] = way; d[o + 3] = Math.min(255, Math.max(0, (.5 + flip * (uy * x - ux * y) / L / 12) * 255)); }
    }
  }
  // the foot of a wall from a to b. Blue: 1 at the wall, 0 from 2 m on
  foot(ax, ay, bx, by) {
    const d = this.map.image.data, ux = bx - ax, uy = by - ay, ll = ux * ux + uy * uy || 1, X = this.x - HALF, Y = this.y - HALF, on = (v) => Math.min(N - 1, Math.max(0, Math.round(v / CELL - .5)));
    for (let j = on(Math.min(ay, by) - 2 - Y), j1 = on(Math.max(ay, by) + 2 - Y); j <= j1; j++) for (let i = on(Math.min(ax, bx) - 2 - X), i1 = on(Math.max(ax, bx) + 2 - X); i <= i1; i++) { const o = ((4 * N + j) * N + i) * 4; if (!d[o]) continue; const x = X + (i + .5) * CELL - ax, y = Y + (j + .5) * CELL - ay, t = Math.min(1, Math.max(0, (x * ux + y * uy) / ll)), v = (1.25 - Math.hypot(x - ux * t, y - uy * t) / 1.8) * 255; if (v > d[o + 2]) d[o + 2] = Math.min(255, v); }
  }
  // metres inside a trail, less than 0 beside it, -4 for further away
  inside(x, y) {
    const u = (x - this.x + HALF) / CELL - .5, v = (y - this.y + HALF) / CELL - .5, i = Math.floor(u), j = Math.floor(v); if (!this.trace || i < 0 || j < 0 || i > N - 2 || j > N - 2) return -EDGE; const d = this.map.image.data, o = ((2 * N + j) * N + i) * 4, f = u - i, g = v - j, w = N * 4;
    return ((d[o] * (1 - f) + d[o + 4] * f) * (1 - g) + (d[o + w] * (1 - f) + d[o + w + 4] * f) * g) / 255 * 2 * EDGE - EDGE;
  }
  end() {
    const had = this.dirty, soot = this.map.image.data.subarray(N * N * 4 * 4, N * N * 5 * 4); if (had) soot.fill(0); this.dirty = !!this.rough?.(this);
    // Away from trails and lake banks the ground and every blade can skip this lookup.
    this.nearWay = false;
    U.uLitterAt.value.set(this.x, this.y, 1 / (HALF * 2), (this.full ? 1 : 0) + (this.dirty ? 4 : 0)); if (!this.full && !this.trace && !this.dirty && !had) return; const s = this.sum, d = this.map.image.data;
    if (this.full) for (let o = 0; o < s.length; o += 4) { const w = s[o + 3], k = w > 0 ? 255 / Math.max(w, 1) : 0; for (let q = 0; q < 3; q++) d[o + q] = Math.min(255, s[o + q] * k); d[o + 3] = Math.min(255, w * 255); }
    if (this.trace) { d.fill(0, s.length, N * N * 3 * 4); this.trace(this); if (this.nearWay) U.uLitterAt.value.w += 2; } this.map.needsUpdate = true;
  }
}

// For the ground's shader, before it picks a surface: where a trail runs, whatever is mapped there, turns into surface 33, with an edge
// that wanders. What is left of the mapped path outside of it grows over. way_: distance inside the edge (m), how earthy it is, and how close to a lake (see bank)
export const WAYS = `
  vec3 way_ = vec3(-4., 0., 0.); if (vert < .5 && (m == 2 || m == 3 || m == 6 || m == 8 || m == 9 || m == 10)) {
    vec4 w_ = trailAt(p); way_ = vec3(w_.x, min(1., w_.y * (255. / 192.)), w_.z); if (w_.a > .5 && (m == 3 || m == 6)) way_.x = -4.;      // paving stays
    // A gravel greenway takes the edges of the path triangles. Keep the same gravel, without painting over the adjoining lawn.
    if (w_.g > .875) {
      if (way_.x > -2.5 && (m == 3 || m == 6)) { m = 33; way_.xy = vec2(max(.8, way_.x), 0.); }
      else way_.x = -4.;
    } else if (way_.x > -2.5) {
      way_.x = trailEdge(p, way_.x);
      if (way_.x > 0.) m = 33;
      else if (m == 3 || m == 6) m = way_.y > .3 ? 9 : 2;      // neighbouring gravel stays gravel
      else if (m == 9 && way_.y < .3 && way_.x > -1.2 - 1.5 * vnoise(p * 1.7)) m = 2;
    }
  }`;

// For the ground's shader: col is the colour of the ground, r how rough it is, det.b the wear of the surface. Grass holds the leaves; on
// paths they are blown and trodden aside, and wheels sweep the road, so that there they lie in drifts.
export const LITTER = `
  if (mod(uLitterAt.w, 2.) > .5 && vert < .5) {
    vec2 at_ = (p - uLitterAt.xy) * uLitterAt.z + .5; if (at_.x > .01 && at_.x < .99 && at_.y > .01 && at_.y < .99) {
      vec4 leaf_ = texture(uLitter, vec2(at_.x, at_.y / ${layers})), fall_ = texture(uLitter, vec2(at_.x, (at_.y + 1.) / ${layers}));
      if (leaf_.a + fall_.a > .01) {
        bool soft_ = m == 2 || m == 9 || m == 10; float drift_ = vnoise(p * .55 + 3.) * .6 + vnoise(p * 1.9) * .4, hold_ = soft_ ? 1. : m == 0 || m == 17 ? .38 : .5;
        // how much of the ground they cover: thick under the tree, thinner outward, in drifts
        vec2 rim_ = abs(at_ - .5); float a_ = leaf_.a * hold_ * (1. - smoothstep(.42, .49, max(rim_.x, rim_.y))) * (soft_ ? .55 + .9 * drift_ : smoothstep(.34, .72, drift_) * 1.5), b_ = fall_.a * .8 * (m == 0 || m == 17 ? .55 : 1.); a_ = min(a_ * a_ * .6 + a_ * .6, .97);
        vec2 t_ = mat2(.57, -.82, .82, .57) * p / 2.7 + .37; vec4 k_ = texture(uScatter, vec3(p / 2., 0.)), l_ = texture(uScatter, vec3(t_, 0.)); float two_ = step(k_.g, l_.g), tone_ = two_ > .5 ? l_.r : k_.r, first_ = max(k_.g, l_.g);
        float on_ = smoothstep(-.03, .03, first_ - 1. + a_) * step(.01, a_), up_ = smoothstep(1. - b_ - .04, 1. - b_ + .04, k_.a) * step(.02, b_);
        float off_ = smoothstep(9., 30., dist); on_ = mix(on_, 1. - exp(-1.9 * a_), off_); up_ = mix(up_, b_ * .55, off_); tone_ = mix(tone_, .58 + .22 * vnoise(p * 2.3), off_); k_.b = mix(k_.b, .68, off_);      // too small to see one by one further off
        float age_ = mix(fract(first_ * 37.3), vnoise(p * 1.3 + 9.), off_); vec3 dry_ = leaf_.rgb / max(leaf_.a, .05); dry_ = mix(dry_ * mix(vec3(.8, .62, .6), vec3(1.15, 1.2, 1.1), age_), vec3(.16, .085, .035), smoothstep(.62, .95, fract(age_ * 5.1)) * .75);      // some still bright, some brown and dry
        col = mix(col, dry_ * tone_ * 1.05, on_); col = mix(col, fall_.rgb / max(fall_.a, .05) * k_.b * .95, up_); r = mix(r, .75, max(on_, up_));
      }
    }
  }`;
