// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A splash where someone lands in the water: drops thrown up in a crown, falling back under gravity.
import * as THREE from 'three';
import { U } from '../core/shared.js';

// Water that splashes at x east, y north, z up (m), as hard as k, 0 to 1. If it is close enough, some drops land on the view (lens.js).
// Whoever makes a splash calls it, whether or not anybody listens.
export const near = { wet: null }, splatter = (x, y, z, k) => near.wet?.(x, y, z, k);

export class Splash {
  constructor(scene, n = 260) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const w = i * 2.39996, r = .8 + 2.2 * Math.random(); a.set([Math.cos(w) * r, 3 + 4.5 * Math.random(), Math.sin(w) * r], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.t = { value: 9 };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uT: this.t }, vertexShader: `uniform float uT; varying float vA; void main(){ vec3 p = position * uT * vec3(1., 1., 1.) - vec3(0., 4.9 * uT * uT, 0.); vA = step(-.05, p.y) * (1. - uT / 1.4); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 46. / max(1., -v.z); }`,
      fragmentShader: `uniform vec3 uHorizon; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uHorizon * .8 + .12, vA * (1. - d * 1.6)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7; scene.add(this.m);
  }
  at(x, y, z) { splatter(x, y, z + .5, 1); this.t.value = 0; this.m.position.set(x, z, -y); this.m.visible = true; }
  update(dt) { if (this.m.visible && (this.t.value += dt) > 1.4) this.m.visible = false; }
}
