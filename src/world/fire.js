// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gas flames on burners in the open: broad ragged tongues that lean with the wind. They burn only on the days they really do.
import * as THREE from 'three';
import { COMMON, U } from '../core/shared.js';
import { today } from './show.js';

// When: "flames" in cities/<city>/special.json, which moments.js hands to `today`.
export const burning = () => today.flames.some(([month, date, from, to]) => month === today.month && date === today.date && today.hour >= from && today.hour < to);

// tops: [[x, y, z, radius]] of the burners
export function fire(s, tops) {
  const n = tops.length * 3, at = new Float32Array(n * 4), kind = new Float32Array(n * 2); let k = 0; tops.forEach(([x, y, z, r], i) => { for (let j = 0; j < 3; j++, k++) { at.set([x, z, -y, r], k * 4); kind.set([j, i * 3.7 + j * 1.3], k * 2); } });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(kind, 2));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 at; attribute vec2 kind; uniform float uTime; varying vec2 vP; varying vec2 vK;
      void main(){ vec3 c = at.xyz, away = cameraPosition - c; vec2 side = normalize(vec2(away.z, -away.x) + 1e-4); float halo = step(1.5, kind.x), h = at.w * mix(4.2, 9., halo), w = at.w * mix(1.9, 5., halo), up = mix(position.y, position.y - .42, halo);
        vec3 p = c + vec3(side.x, 0., side.y) * position.x * w + vec3(0., up * h, 0.) + (1. - halo) * vec3(.62, 0., -.38) * position.y * position.y * at.w * (2.1 + .5 * sin(uTime * .7 + kind.y)) + normalize(away) * (kind.x - .5) * at.w * .5;
        vP = position.xy; vK = kind; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */`${COMMON} varying vec2 vP; varying vec2 vK;
      void main(){ if (vK.x > 1.5) { vec2 q = vec2(vP.x, vP.y * 2. - 1.); float a = pow(max(0., 1. - length(q)), 2.4); gl_FragColor = vec4(vec3(1., .36, .08) * a * mix(.05, .5, uNight), 1.); }
        else { float t = uTime * 1.5 + vK.y * 9., y = vP.y; vec2 q = vec2(vP.x * 1.5 + (vnoise(vec2(y * 2.6 - t * 1.3, vK.y)) - .5) * 1.5 * y, y * 2.2 - t * 1.5); float n = fbm(q * 1.6 + vK.y * 7.) + .30 * vnoise(q * 5.), edge = 1. - pow(abs(vP.x) / mix(.62, .95, smoothstep(0., .25, y)), 2.);
          float f = clamp(edge, 0., 1.) * smoothstep(0., .04, y) * 1.5 + n * 1.5 - .75 - y * 1.75; f = smoothstep(.12, .85, f) * smoothstep(1., .8, y) * smoothstep(1., .85, abs(vP.x)); vec3 c = mix(vec3(1., .22, .02), vec3(1., .56, .15), smoothstep(.1, .9, f)); gl_FragColor = vec4(c * f * mix(.95, .62, uNight), 1.); }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(tops[0][0], tops[0][2], -tops[0][1]), 14); m.renderOrder = 7; m.castShadow = false; m.visible = burning(); s.moving.push(() => { m.visible = burning(); }); s.extra.push(m); return m;
}
