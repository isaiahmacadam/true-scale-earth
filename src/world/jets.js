// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Jets of a fountain: drops that rise, slow down, open out and fall back, worked out on the graphics card. Knows nothing about any one city.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { COMMON, U } from '../core/shared.js';

const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

// list: [[x, y, z, how high it reaches, how far it opens]] in metres. They run from the first to the last day, [month, day], and are drawn up to `reach` metres away.
export function jets(s, list, { from = [4, 15], to = [10, 15], drops = 170, reach = 150 } = {}) {
  const n = list.length * drops, a = new Float32Array(n * 4), b = new Float32Array(n * 4); list.forEach(([x, y, z, high, wide], j) => { for (let i = 0; i < drops; i++) { const k = j * drops + i, w = rnd(k, 1) * 6.2832, r = Math.sqrt(rnd(k, 2)) * wide; a.set([x, z, -y, high * (.72 + .28 * rnd(k, 3))], k * 4); b.set([Math.cos(w) * r, Math.sin(w) * r, rnd(k, 4), i % 6 ? .4 + .6 * rnd(k, 5) : 4], k * 4); } });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.setAttribute('from', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('way', new THREE.InstancedBufferAttribute(b, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 from; attribute vec4 way; uniform float uTime; varying vec2 vP; varying float vA;
      void main(){ float up = sqrt(19.6 * from.w), T = up / 4.9, f = fract(uTime / T + way.z), t = f * T; vec3 v = vec3(way.x / T, up - 9.8 * t, way.y / T), c = from.xyz + vec3(way.x * f + .25 * f * f, up * t - 4.9 * t * t, way.y * f - .15 * f * f), away = cameraPosition - c;
        float mist = step(2., way.w); vec3 along = normalize(v), side = normalize(cross(along, away)); float d = length(away), w = mix(.007 + .010 * way.w, .10 + .28 * f, mist), l = mix(.03 + .016 * length(v), w, mist); w = max(w, d * .0007);
        vP = position.xy; vA = mix(.62, .10, mist) * smoothstep(0., .03, f) * smoothstep(1., .93, f); gl_Position = projectionMatrix * viewMatrix * vec4(c + side * position.x * w + along * position.y * l, 1.); }`,
    fragmentShader: /* glsl */`${COMMON} varying vec2 vP; varying float vA;
      void main(){ float a = vA * smoothstep(1., .2, length(vP)); if (a < .004) discard; gl_FragColor = vec4(uHorizon * .75 + uSunCol * max(uSun.y, 0.) * .22 + uNight * vec3(.050, .046, .040), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  const day = ([q, d]) => (Date.UTC(2026, q - 1, d) - Date.UTC(2026, 0, 0)) / 864e5, on = day(from), off = day(to), [x, y, z, high] = list[0]; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, z + high / 2, -y), high); m.renderOrder = 7; m.castShadow = false;
  s.moving.push((dt, w) => { const e = U.uEye.value; m.visible = (w?.day === undefined || w.day >= on && w.day <= off) && Math.hypot(e.x - x, e.z + y) < reach; }); s.extra.push(m); return m;
}
