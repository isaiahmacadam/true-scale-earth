// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the wind does to trees: they lean and shiver with the gusts that travel over the city, and let go of a leaf or a petal
// now and then. The wind itself is worked out in wind.js.
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { layers } from './grime.js';

const BOX = 34, HIGH = 8;                               // leaves fall in a box around you: metres wide, metres above the ground
U.uWind = { value: new THREE.Vector4(1, 0, 0, 0) };    // the way it goes (world x and z), metres a second, how far it has gone
U.uBlown = { value: new THREE.Vector2() };              // where it has carried the leaves, counted within their box, because it turns
export function stir(wind, dt) { const w = U.uWind.value, a = wind.toward, b = U.uBlown.value; w.set(Math.cos(a), -Math.sin(a), wind.mean, (w.w + wind.mean * dt) % 1e5); b.set((b.x + w.x * w.z * dt * .38) % BOX, (b.y + w.y * w.z * dt * .38) % BOX); }

// for the shaders: how strong the gust is at a place just now, 0 to 1
export const GUST = `uniform vec4 uWind;
float gust(vec2 p){ float a = dot(p, uWind.xy) - uWind.w, c = dot(p, vec2(-uWind.y, uWind.x)); return .5 + .5 * sin(a * .055 + 1.3 * sin(c * .021 + a * .013)) * sin(a * .017 + c * .011 + 2.); }
// how far the top of a tree of this height is pushed, in metres
vec2 lean(vec2 p, float tall){ float g = gust(p), v = uWind.z / 9., s = fract(dot(p, vec2(.137, .291))) * 6.28; return tall * v * (uWind.xy * (.006 + .030 * g + .007 * sin(uTime * (1.1 + 4. / tall) + s)) + vec2(-uWind.y, uWind.x) * .009 * sin(uTime * (.8 + 3. / tall) + s * 2.) * (.4 + g)); }`;

export class Drift {
  // ground heights and what lies under the trees come from the maps that shade.js and litter.js keep
  constructor(scene, n = 1100) {
    const g = new THREE.InstancedBufferGeometry(), at = [], up = []; for (const [x, z, y] of [[-1, 0, 0], [-.3, .42, .10], [.45, .34, .06], [1, 0, .12], [.45, -.34, .06], [-.3, -.42, .10]]) { at.push(x, y, z); up.push(0, 1, 0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setIndex([0, 1, 5, 1, 4, 5, 1, 2, 4, 2, 3, 4]);
    const seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    const mat = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), {
      key: 'drift', shadowAt: 'vW', vPars: `attribute vec4 seed; uniform vec2 uBlown; uniform float uTime; uniform sampler2D uGround, uLitter; uniform vec4 uExt, uLitterAt; varying vec3 vLeaf; ${GUST}`,
      vMain: `vec2 box_ = vec2(${BOX}.), go_ = uBlown, w_ = seed.xy * box_ + go_; w_ = mod(w_ - cameraPosition.xz + box_ * .5, box_) - box_ * .5 + cameraPosition.xz;
        float t_ = uTime * (.55 + .5 * seed.z), turn_ = seed.w * 6.283 + t_ * 1.7, h_ = mod(seed.w * 31.7 - t_ / ${HIGH}., 1.) * ${HIGH}.; w_ += vec2(sin(t_ * 2.1 + seed.x * 40.), cos(t_ * 1.7 + seed.y * 40.)) * .35;
        vec2 l_ = (vec2(w_.x, -w_.y) - uLitterAt.xy) * uLitterAt.z + .5; vec4 leaf_ = texture(uLitter, vec2(l_.x, l_.y / ${layers})), fall_ = texture(uLitter, vec2(l_.x, (l_.y + 1.) / ${layers})); bool petal_ = fall_.a > leaf_.a; vec4 of_ = petal_ ? fall_ : leaf_;
        float some_ = mod(uLitterAt.w, 2.) * step(abs(l_.x - .5), .49) * step(abs(l_.y - .5), .49) * step(fract(seed.z * 91.7), of_.a * (.25 + .55 * gust(w_)) * min(uWind.z / 3.5, 1.6)); some_ *= smoothstep(0., .5, h_) * smoothstep(${HIGH}., ${HIGH - 1}., h_); if (petal_) some_ *= .36;
        float a_ = turn_ + sin(t_ * 3.1) * 1.2, b_ = sin(t_ * 4.3 + seed.x * 9.) * 1.3; vec3 q_ = transformed * (.055 + .035 * seed.z) * some_; q_.xy = mat2(cos(b_), sin(b_), -sin(b_), cos(b_)) * q_.xy; q_.xz = mat2(cos(a_), sin(a_), -sin(a_), cos(a_)) * q_.xz;
        vec2 u_ = vec2((w_.x - uExt.x) / (uExt.z - uExt.x), (-w_.y - uExt.y) / (uExt.w - uExt.y)); transformed = vec3(w_.x, texture(uGround, u_).r + .16 + h_, w_.y) + q_; objectNormal = normalize(vec3(sin(b_) * cos(a_), cos(b_), sin(b_) * sin(a_))); vLeaf = of_.rgb / max(of_.a, .05) * (.8 + .5 * seed.x);`,
      fPars: 'varying vec3 vLeaf;', fColor: 'diffuseColor.rgb = vLeaf; rough_ = .75; gloss = .3; occ = ambient(skyOpen(vW)); occS = .3; emi = vLeaf * uSunCol * pow(max(dot(normalize(vW - cameraPosition), uSun), 0.), 3.) * .10 * cityShadow(vW);',
    });
    this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.matrixAutoUpdate = false; scene.add(this.m);
  }
  update() { this.m.visible = U.uLitterAt.value.w % 2 > .5; }
}
