// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the buildings do to the daylight, worked out for the whole city whenever the sun moves and kept in one picture that
// any material can read (uShade, see shared.js):
//   below: for every spot the height under which it lies in shade, found by marching the city height map towards the sun;
//   above, in a strip of coarser squares: how much sunlight the walls and the ground around a spot throw back at it, and
//   beside that the height at which the roofs around it end and the sky opens. A street in shade is never evenly dark: it is
//   lighter and warmer beside a sunlit wall, and darker the more it is closed in.
import * as THREE from 'three';
import { U } from '../core/shared.js';

const WIDE = 10;      // metres, the squares of the strip above the shade
const BAND = 256, BY = 2;      // rows of cells that are worked out at a time, and how many neighbours on every side a cell asks

export class Shade {
  constructor(renderer, terrain, ext, cell = 3) {      // metres, the size of a cell
    this.r = renderer; const { w, h, cm } = terrain, half = new Uint16Array(w * h); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(cm[i] / 100 - 20);
    this.ground = new THREE.DataTexture(half, w, h, THREE.RedFormat, THREE.HalfFloatType); this.ground.minFilter = this.ground.magFilter = THREE.LinearFilter; this.ground.needsUpdate = true;
    this.ground.onUpdate = () => { this.ground.image = { data: null, width: w, height: h }; this.ground.onUpdate = null; };      // from then on only the graphics card holds it: 8 MB
    const size = [ext[2] - ext[0], ext[3] - ext[1]], [W, H] = size.map((m) => Math.round(m / cell)), [w_, h_] = size.map((m) => Math.round(m / WIDE)), one = { format: THREE.RedFormat, type: THREE.HalfFloatType, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(W, H + h_, one); this.strip = new THREE.WebGLRenderTarget(w_ * 2, h_, one); U.uShade.value = this.rt.texture; U.uGround.value = this.ground; U.uStrip.value.set(H / (H + h_), w_ / W, .5 / w_, .5 / h_);
    this.low = new THREE.Vector4(0, 0, W, H); this.top = new THREE.Vector4(0, H, w_ * 2, h_); this.rows = H;
    this.band = new THREE.WebGLRenderTarget(W, BAND + 2 * BY, { ...one, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const uniforms = { uG: { value: this.ground }, uM: U.uMaps, uH: { value: this.rt.texture }, uK: U.uStrip, uD: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector2(...size) }, uFrom: { value: this.strip.texture }, uB: { value: this.band.texture }, uAt: { value: new THREE.Vector2() } }, make = (fragmentShader) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader }), read = `varying vec2 v; uniform sampler2D uG, uM, uH; uniform vec4 uK; uniform vec3 uD; uniform vec2 uS;
        float top(vec2 u){ vec4 m = texture2D(uM, u); return texture2D(uG, u).r + max(m.g * 255., m.b * 255. / 4. * .82); }`;
    this.uniforms = uniforms; this.mat = make(`${read}
        uniform vec2 uAt; void main(){ vec2 v = vec2(v.x, uAt.x + v.y * uAt.y); float h = -100.; vec2 d = normalize(uD.xy) / uS; float tn = uD.z / max(length(uD.xy), 1e-3), t = 5.;
          for (int i = 0; i < 72; i++) { vec2 u = v + d * t; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. || t * tn > 215.) break; h = max(h, top(u) - t * tn); t += 3. + t * .035; }
          gl_FragColor = vec4(h, 0., 0., 1.); }`);
    // Between a cell in shade and one in the sun lie a hundred metres of height, so the edge of a shadow on the ground ran from the middle of one shaded cell to the next, in scallops. Where the ground
    // or a roof is even, each cell now asks its neighbours whether they shade it, and near an edge it holds a height just above or below, by how many say yes: between such cells the edge is straight.
    // Beside a wall the heights stay as they are, because the wall asks for them all the way up.
    this.even = make(`${read}
        uniform sampler2D uB; uniform vec2 uAt; float roof(vec2 u){ return texture2D(uG, u).r + texture2D(uM, u).g * 255.; }
        void main(){ ivec2 c = ivec2(gl_FragCoord.x, gl_FragCoord.y - uAt.x + ${BY}.), end = textureSize(uB, 0) - 1; vec2 u = vec2(v.x, gl_FragCoord.y * uAt.y); float h = texelFetch(uB, c, 0).r, y = roof(u), low = y, high = y, lit = 0.;
          for (int i = 0; i < 8; i++) { float a = float(i) * .7854, t = roof(u + vec2(cos(a), sin(a)) * 4.5 / uS); low = min(low, t); high = max(high, t); } y += 3.2;
          for (int j = ${-BY}; j <= ${BY}; j++) for (int i = ${-BY}; i <= ${BY}; i++) lit += (i * i > 1 ? .13 : .2467) * (j * j > 1 ? .13 : .2467) * smoothstep(-1.4, 1.4, y - texelFetch(uB, clamp(c + ivec2(i, j), ivec2(0), end), 0).r);
          if (high - low < 2. && lit > .001 && lit < .999) h = min(y + (.5 - lit) * 16., max(h, y + 2.5));
          gl_FragColor = vec4(h, 0., 0., 1.); }`);
    this.around = make(`${read}
        float shade(vec2 u){ return texture2D(uH, vec2(u.x, min(u.y, .9995) * uK.x)).r; }
        void main(){ bool roofs = v.x > .5; vec2 u = vec2(fract(v.x * 2.), v.y); float g = texture2D(uG, u).r;
          if (roofs) { float sum = 0.; for (int k = 0; k < 8; k++) { float a = float(k) * .7854 + .2, m = g; vec2 d = vec2(cos(a), sin(a)) / uS; for (int j = 0; j < 4; j++) { float r = 9. + float(j) * 11.; vec2 q = u + d * r; m = max(m, texture2D(uG, q).r + texture2D(uM, q).g * 255. - r * .35); } sum += m; } gl_FragColor = vec4(max(sum / 8., g + 9.), 0., 0., 1.); return; }
          float lit = 0., wall = 0.; for (int k = 0; k < 16; k++) { float a = float(k) * 2.39996, r = 3. + 5.2 * sqrt(float(k)); vec2 q = u + vec2(cos(a), sin(a)) * r / uS; lit += (1. - step(2., texture2D(uM, q).g * 255.)) * smoothstep(1.5, -1.5, shade(q) - texture2D(uG, q).r); }
          float flat_ = max(length(uD.xy), 1e-3), face = atan(-uD.y, -uD.x); for (int k = -1; k <= 1; k++) {      // which walls stand in the sun: the first ones met on the way away from it
            float a = face + float(k) * .85; vec2 d = vec2(cos(a), sin(a)) / uS; float t = 3.; for (int j = 0; j < 9; j++) { vec2 q = u + d * t; float R = texture2D(uM, q).g * 255.;
              if (R > 3.) { vec2 b = u + d * max(t - 5., 0.); float f = texture2D(uG, q).r; wall += clamp(f + R - max(shade(b), f), 0., 18.) / 18. * exp(-t / 22.) * (k == 0 ? 1. : .55); break; } t += 3. + t * .16; } }
          gl_FragColor = vec4(lit / 16. * uD.z * .55 + wall * flat_ * .62, 0., 0., 1.); }`);
    this.copy = make('varying vec2 v; uniform sampler2D uFrom; void main(){ gl_FragColor = texture2D(uFrom, v); }');
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.OrthographicCamera();
  }
  draw(mat, to, place) { this.quad.material = mat; if (place) { to.viewport.copy(place); to.scissor.copy(place); to.scissorTest = true; } this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  update(dir) {
    if (this.last && this.last.distanceTo(dir) < .006) return; this.last = dir.clone(); this.uniforms.uD.value.set(dir.x, -dir.z, dir.y);
    const t = this.r.getRenderTarget(), clear = this.r.autoClear; this.r.autoClear = false; for (let y = 0, { rows, uniforms: { uAt } } = this; y < rows; y += BAND) { uAt.value.set((y - BY) / rows, (BAND + 2 * BY) / rows); this.draw(this.mat, this.band); uAt.value.set(y, 1 / rows); this.draw(this.even, this.rt, new THREE.Vector4(0, y, this.low.z, Math.min(BAND, rows - y))); }
    this.draw(this.around, this.strip); this.draw(this.copy, this.rt, this.top); this.r.autoClear = clear; this.r.setRenderTarget(t);
  }
}
