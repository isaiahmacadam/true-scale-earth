// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Falling rain: streaks in a box that follows the viewer.
import * as THREE from 'three';
import { U } from '../core/shared.js';

export class Rain {
  constructor(scene, renderer, n = 5200) {
    this.scene = scene; this.r = renderer; this.v = { value: new THREE.Vector3() }; this.roof = { map: { value: null }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 }, raining: () => this.m.visible }; this.m = this.layer(n);
  }
  // one box of drops. wide: how much bigger than 26 by 16 by 26 metres it is. strong: how much longer and brighter each drop is, for a downpour
  layer(n, wide = 1, strong = 1) {
    const { roof } = this, w = wide.toFixed(2), k = strong.toFixed(2), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    // uRoof: what stands above, seen from the sky (shelter.js). No drop is drawn below it.
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uVel: this.v, uRoof: roof.map, uRoofAt: roof.matrix, uRoofed: roof.on }, vertexShader: `attribute vec4 seed; uniform float uTime, uRain, uRoofed; uniform vec3 uVel; uniform sampler2DShadow uRoof; uniform mat4 uRoofAt; varying float vA; varying vec2 vQ;
      void main(){ vec3 b = vec3(26., 16., 26.) * ${w}; vec3 fall = vec3(1.2, -8.8 - seed.w * 2., .6); vec3 p = seed.xyz * b + fall * uTime; p = mod(p - cameraPosition + b * .5, b) - b * .5 + cameraPosition; vec3 s = normalize(fall - uVel) ; vec3 side = normalize(cross(s, p - cameraPosition)); float d = length(p - cameraPosition);
      vA = smoothstep(13., 5., d / ${w}) * smoothstep(.5, 1.5, d) * step(seed.w * .99, uRain); vec3 r = (uRoofAt * vec4(p, 1.)).xyz; if (uRoofed > .5 && r == clamp(r, 0., 1.)) vA *= step(.5, texture(uRoof, r));
      p += side * position.x * (.0022 + d * .00055) - s * position.y * (.32 + length(uVel) * .02) * ${k}; vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying float vA; varying vec2 vQ; uniform vec3 uHorizon; uniform float uNight; void main(){ gl_FragColor = vec4(uHorizon * 1.15 + uNight * .16, vA * .34 * ${k} * (1. - abs(vQ.x)) * sin(vQ.y * 3.14)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
    m.frustumCulled = false; m.renderOrder = 8; this.scene.add(m); return m;
  }
  update(vel) { this.m.visible = U.uRain.value > .02; this.v.value.copy(vel); if (this.m.visible && !this.shelter) this.shelter = import('./shelter.js').then(({ Shelter }) => { this.shelter = new Shelter(this.r, this.scene, this.roof); }).catch(() => {}); }
}
