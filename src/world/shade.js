// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Long-range shadows: marches the city height map once whenever the sun moves and stores, for every
// spot, the height below which it is in shade. Any material can then look its shadow up.
import * as THREE from 'three';
import { U } from '../core/shared.js';

export class Shade {
  constructor(renderer, terrain, ext, cell = 3) {      // metres, the size of a cell
    this.r = renderer; const { w, h, cm } = terrain, half = new Uint16Array(w * h); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(cm[i] / 100 - 20);
    this.ground = new THREE.DataTexture(half, w, h, THREE.RedFormat, THREE.HalfFloatType); this.ground.minFilter = this.ground.magFilter = THREE.LinearFilter; this.ground.needsUpdate = true;
    this.ground.onUpdate = () => { this.ground.image = { data: null, width: w, height: h }; this.ground.onUpdate = null; };      // from then on only the graphics card holds it: 8 MB
    const W = Math.round((ext[2] - ext[0]) / cell), H = Math.round((ext[3] - ext[1]) / cell);
    this.rt = new THREE.WebGLRenderTarget(W, H, { format: THREE.RedFormat, type: THREE.HalfFloatType, depthBuffer: false }); U.uShade.value = this.rt.texture; U.uGround.value = this.ground;
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { uG: { value: this.ground }, uM: U.uMaps, uD: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector2(ext[2] - ext[0], ext[3] - ext[1]) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 v; uniform sampler2D uG, uM; uniform vec3 uD; uniform vec2 uS;
        float top(vec2 u){ vec4 m = texture2D(uM, u); return texture2D(uG, u).r + max(m.g * 255., m.b * 255. / 4. * .82); }
        void main(){ float h = -100.; vec2 d = normalize(uD.xy) / uS; float tn = uD.z / max(length(uD.xy), 1e-3), t = 5.;
          for (int i = 0; i < 72; i++) { vec2 u = v + d * t; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. || t * tn > 215.) break; h = max(h, top(u) - t * tn); t += 3. + t * .035; }
          gl_FragColor = vec4(h, 0., 0., 1.); }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.OrthographicCamera();
  }
  update(dir) {
    if (this.last && this.last.distanceTo(dir) < .006) return; this.last = dir.clone(); this.mat.uniforms.uD.value.set(dir.x, -dir.z, dir.y);
    const t = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(t);
  }
}
