// Falling rain: streaks in a box that follows the viewer.
import * as THREE from 'three';
import { U } from '../core/shared.js';

export class Rain {
  constructor(scene, n = 5200) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.v = { value: new THREE.Vector3() }; this.dry = { value: new THREE.Vector4() }; this.size = { value: new THREE.Vector3() }; this.room = null; this.halls = [];
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uVel: this.v, uDry: this.dry, uSize: this.size }, vertexShader: `attribute vec4 seed; uniform float uTime, uRain; uniform vec3 uVel, uSize; uniform vec4 uDry; varying float vA; varying vec2 vQ;
      void main(){ vec3 b = vec3(26., 16., 26.); vec3 fall = vec3(1.2, -8.8 - seed.w * 2., .6); vec3 p = seed.xyz * b + fall * uTime; p = mod(p - cameraPosition + b * .5, b) - b * .5 + cameraPosition; vec3 s = normalize(fall - uVel) ; vec3 side = normalize(cross(s, p - cameraPosition)); float d = length(p - cameraPosition);
      p += side * position.x * (.0022 + d * .00055) - s * position.y * (.32 + length(uVel) * .02); vA = smoothstep(13., 5., d) * smoothstep(.5, 1.5, d) * step(seed.w * .99, uRain); vec2 r = p.xz - uDry.xy; float u = dot(r, uDry.zw), q = dot(r, vec2(uDry.w, -uDry.z)); if (u > 0. && u < uSize.x && q > 0. && q < uSize.y) vA = 0.; vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying float vA; varying vec2 vQ; uniform vec3 uHorizon; uniform float uNight; void main(){ gl_FragColor = vec4(uHorizon * 1.15 + uNight * .16, vA * .34 * (1. - abs(vQ.x)) * sin(vQ.y * 3.14)); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 8; scene.add(this.m);
  }
  // none falls inside the room you are in: `room` as in rooms.js, or null
  keepOut(room) { this.room = room; this.cover(room); }
  cover(room) { const f = room?.f; this.size.value.set(f ? room.W : 0, f ? room.D : 0, 0); if (f) this.dry.value.set(f.x, -f.y, f.t[0], -f.t[1]); }
  // nor under the roof of a hall nearby (`halls`, see world/hall.js), also when you look in from outside
  update(vel) { this.m.visible = U.uRain.value > .02; if (this.halls.length && !this.room && this.m.visible) { const e = U.uEye.value; this.cover(this.halls.find(({ f, W, D }) => { const x = e.x - f.x, y = -e.z - f.y, u = x * f.t[0] + y * f.t[1], v = y * f.t[0] - x * f.t[1]; return u > -30 && u < W + 30 && v > -30 && v < D + 30; })); } this.v.value.copy(vel); }
}
