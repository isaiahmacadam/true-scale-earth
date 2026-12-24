// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the trees let fall: leaves in autumn and petals in spring, drawn by the ground itself, so that they lie on every kerb,
// step and slope. A small map around the rider says how thickly they lie, and in which colour.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { look, SPREAD } from '../life/season.js';

const N = 256, CELL = 1.5, HALF = N * CELL / 2;            // cells across, metres each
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
  const maple = (u, v) => { const d = Math.hypot(u, v), a = Math.atan2(v, u); let e = .3; for (const [at, l, w] of [[0, 1, .5], [.95, .84, .42], [-.95, .84, .42], [1.95, .5, .4], [-1.95, .5, .4]]) e = Math.max(e, l * (1 - .72 * Math.min(1, Math.abs(a - at) / w))); return d < e || (u < 0 && u > -1 && Math.abs(v) < .05); };
  const plain = (u, v) => Math.abs(u) < 1 && Math.abs(v) < .4 * Math.pow(Math.cos(u * 1.5708), .8);
  draw(0, 1900, 10.5, (u, v, i) => i % 5 < 2 ? maple(u, v) : plain(u, v)); draw(2, 2300, 3, (u, v) => u * u + v * v * 1.9 < 1);
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export class Litter {
  constructor() {
    this.sum = new Float32Array(N * N * 2 * 4); this.map = new THREE.DataTexture(new Uint8Array(N * N * 2 * 4), N, N * 2, THREE.RGBAFormat); this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
    U.uLitter.value = this.map; U.uScatter.value = scatterTexture(); this.kinds = null; this.on(196);
  }
  on(day) { this.kinds = Array.from({ length: 13 }, (_, k) => [look(k, day + SPREAD), look(k, day - SPREAD)]); this.any = this.kinds.some(([a, b]) => a.leaves + a.petals + b.leaves + b.petals > .01); }
  begin(x, y) { this.x = Math.round(x / CELL) * CELL; this.y = Math.round(y / CELL) * CELL; if (this.any || this.full) this.sum.fill(0); this.full = false; }
  // a tree at x, y with crown radius r: kind of year and seed
  tree(x, y, r, kind, seed) {
    if (!this.any) return; const [a, b] = this.kinds[kind] || this.kinds[0], leaves = a.leaves + (b.leaves - a.leaves) * seed, petals = a.petals + (b.petals - a.petals) * seed; if (leaves > .01) this.spread(0, x, y, r * 1.7 + 1, leaves, a.lying); if (petals > .01) this.spread(1, x, y, r * 1.35 + .6, petals, a.petal);
  }
  spread(half, x, y, r, much, [cr, cg, cb]) {
    const u = (x - this.x + HALF) / CELL, v = (y - this.y + HALF) / CELL, R = r / CELL; this.full = true;
    for (let j = Math.max(1, Math.floor(v - R)); j <= Math.min(N - 2, v + R); j++) for (let i = Math.max(1, Math.floor(u - R)); i <= Math.min(N - 2, u + R); i++) { const d = 1 - Math.hypot(i + .5 - u, j + .5 - v) / R; if (d <= 0) continue; const w = much * Math.min(1, d * 1.8), o = ((half * N + j) * N + i) * 4, s = this.sum; s[o] += cr * w; s[o + 1] += cg * w; s[o + 2] += cb * w; s[o + 3] += w; }
  }
  end() {
    U.uLitterAt.value.set(this.x, this.y, 1 / (HALF * 2), this.full ? 1 : 0); if (!this.full) return;
    const s = this.sum, d = this.map.image.data; for (let o = 0; o < s.length; o += 4) { const w = s[o + 3], k = w > 0 ? 255 / Math.max(w, 1) : 0; for (let q = 0; q < 3; q++) d[o + q] = Math.min(255, s[o + q] * k); d[o + 3] = Math.min(255, w * 255); } this.map.needsUpdate = true;
  }
}

// For the ground's shader: col is the colour of the ground, r how rough it is, det.b the wear of the surface. Grass holds the leaves; on
// paths they are blown and trodden aside, and wheels sweep the road, so that there they lie in drifts.
export const LITTER = `
  if (uLitterAt.w > .5 && vert < .5) {
    vec2 at_ = (p - uLitterAt.xy) * uLitterAt.z + .5; if (at_.x > .01 && at_.x < .99 && at_.y > .01 && at_.y < .99) {
      vec4 leaf_ = texture(uLitter, vec2(at_.x, at_.y * .5)), fall_ = texture(uLitter, vec2(at_.x, at_.y * .5 + .5));
      if (leaf_.a + fall_.a > .01) {
        bool soft_ = m == 2 || m == 9 || m == 10; float drift_ = vnoise(p * .55 + 3.) * .6 + vnoise(p * 1.9) * .4, hold_ = soft_ ? 1. : m == 0 || m == 17 ? .38 : .5;
        // how much of the ground they cover: thick under the tree, thinner outward, in drifts
        vec2 rim_ = abs(at_ - .5); float a_ = leaf_.a * hold_ * (1. - smoothstep(.42, .49, max(rim_.x, rim_.y))) * (soft_ ? .55 + .9 * drift_ : smoothstep(.34, .72, drift_) * 1.5), b_ = fall_.a * .8 * (m == 0 || m == 17 ? .55 : 1.); a_ = min(a_ * a_ * .6 + a_ * .6, .97);
        vec2 t_ = mat2(.57, -.82, .82, .57) * p / 2.7 + .37; vec4 k_ = texture(uScatter, p / 2.), l_ = texture(uScatter, t_); float two_ = step(k_.g, l_.g), tone_ = two_ > .5 ? l_.r : k_.r, first_ = max(k_.g, l_.g);
        float on_ = smoothstep(-.03, .03, first_ - 1. + a_) * step(.01, a_), up_ = smoothstep(1. - b_ - .04, 1. - b_ + .04, k_.a) * step(.02, b_);
        float off_ = smoothstep(9., 30., dist); on_ = mix(on_, 1. - exp(-1.9 * a_), off_); up_ = mix(up_, b_ * .55, off_); tone_ = mix(tone_, .58 + .22 * vnoise(p * 2.3), off_); k_.b = mix(k_.b, .68, off_);      // too small to see one by one further off
        float age_ = mix(fract(first_ * 37.3), vnoise(p * 1.3 + 9.), off_); vec3 dry_ = leaf_.rgb / max(leaf_.a, .05); dry_ = mix(dry_ * mix(vec3(.8, .62, .6), vec3(1.15, 1.2, 1.1), age_), vec3(.16, .085, .035), smoothstep(.62, .95, fract(age_ * 5.1)) * .75);      // some still bright, some brown and dry
        col = mix(col, dry_ * tone_ * 1.05, on_); col = mix(col, fall_.rgb / max(fall_.a, .05) * k_.b * .95, up_); r = mix(r, .75, max(on_, up_));
      }
    }
  }`;
