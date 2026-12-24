// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a swimming animal leaves on the water: the arrow of small waves behind a duck, rings where a head comes up or goes down,
// and for whales the smooth white patch and the breath in the air. All of it is one drawing, laid over the water without touching it.
import * as THREE from 'three';
import { U, COMMON } from '../core/shared.js';
import { RIPPLES } from './ripples.js';
import { RUFFLE } from './ruffle.js';
import { SWELL } from './swell.js';
import { SEA } from './water.js';
import { GLANCE, LEVEL, ON_WATER } from './diver.js';
import { Pool } from './scatter.js';

export const ARROW = 0, RING = 1, FOAM = 2, BREATH = 3;

export class Trails {
  constructor(scene, cap = 90) {
    const g = new THREE.PlaneGeometry(1, 1, 12, 8); g.rotateX(-Math.PI / 2); this.pool = new Pool(scene, g, material(), cap, { cast: false }); this.pool.m.receiveShadow = false; this.pool.m.renderOrder = 3; this.marks = [];
  }
  // something that spreads and fades by itself. size: how wide it gets in metres, last: seconds, much: how strong
  mark(kind, x, y, size, last, much = 1, z = 0, vx = 0, vy = 0) { if (this.marks.length > 60) this.marks.shift(); this.marks.push({ kind, x, y, z, size, last, much, vx, vy, t: 0, seed: Math.random() * 40 }); }
  begin() { this.pool.begin(); }
  // z: how much higher than the sea a lake stands
  // the arrow behind an animal at x, y that swims at v metres a second towards a; wide: of its body
  arrow(x, y, a, v, wide, much, z = 0) { const l = wide * 7 + v * 3.6, w = wide + l * .66; this.pool.put(x - Math.cos(a) * l * .5, y - Math.sin(a) * l * .5, z, a, l, 1, w, [ARROW + .5, wide / w, much * Math.min(1, v / .3), l], 0, false); }
  end(dt) {
    let n = 0; for (const m of this.marks) { m.t += dt; if (m.t >= m.last) continue; this.marks[n++] = m; m.x += m.vx * dt; m.y += m.vy * dt; const q = m.t / m.last, s = m.kind === BREATH ? m.size * (.35 + .65 * Math.sqrt(q)) : m.kind === RING ? m.size : m.size * (.6 + .4 * Math.sqrt(q)); this.pool.put(m.x, m.y, m.z, 0, s, s, s, [m.kind + .01 + (m.seed % 1) * .9, q, m.much, m.size], 0, false); } this.marks.length = n; this.pool.end();
  }
}

function material() {
  return new THREE.ShaderMaterial({
    name: 'trails', transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign(Object.create(null), U, SEA, LEVEL),
    vertexShader: `attribute vec4 tone; varying vec2 vP; varying vec4 vT; varying vec3 vQ; varying mat2 vR; ${COMMON.replace(/uniform highp sampler2DArray[^;]*;/, '')} ${SWELL} ${RIPPLES} ${ON_WATER}
      void main(){ vP = vec2(position.x, -position.z); vT = tone; vec4 w = instanceMatrix * vec4(position, 1.); vec3 ax = normalize(instanceMatrix[0].xyz), az = normalize(instanceMatrix[2].xyz); vR = mat2(ax.xz, -az.xz);
        if (floor(tone.x) == ${BREATH}.) {          // stands in the air and always faces the eye
          vec3 c = instanceMatrix[3].xyz, right = normalize(cross(vec3(0., 1., 0.), cameraPosition - c)); float s = length(instanceMatrix[0].xyz); c.y += uSeaY; vQ = c + right * position.x * s * .62 + vec3(0., (.5 - position.z) * s, 0.); vP = vec2(position.x, .5 - position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vQ, 1.);
        } else { vQ = vec3(w.x, w.y > .05 ? uSeaY + w.y : surfaceAt(w.xz), w.z); gl_Position = onWater(vQ); } }`,
    fragmentShader: `varying vec2 vP; varying vec4 vT; varying vec3 vQ; varying mat2 vR; ${COMMON} ${SWELL} ${RUFFLE} ${GLANCE}
      void main(){ float kind = floor(vT.x), a = 0., crest = 0.; vec2 g = vec2(0.); vec3 v = normalize(vQ - cameraPosition), n; vec3 white = (mix(uHorizon, uZenith, .45) * .9 + uSunCol * .3 * max(uSun.y, .1)) + uNight * .012;
        if (kind == ${BREATH}.) {
          float t = vT.y, seed = fract(vT.x) * 90., r = length(vec2(vP.x * (2.6 - vP.y * 1.2), vP.y - .45) * vec2(1., 1.7)), m = fbm(vP * 5. + vec2(seed, -t * 2.)); a = smoothstep(1., .1, r + (m - .5) * 1.1) * smoothstep(0., .06, t) * (1. - t) * (1. - t) * vT.z * .62; if (a < .01) discard; gl_FragColor = vec4(haze(white, vQ), a);
        } else {
          if (kind == ${ARROW}.) {
            // two arms that open behind the breast, and short waves across between them
            float back = .5 - vP.x, side = abs(vP.y), l = vT.w, arm = vT.y * .5 + back * (.5 - vT.y * .5) * .84, d = (side - arm) * l * .9, fade = exp(-back * 1.2) * (1. - smoothstep(.5, 1., back)) * smoothstep(0., .05, back) * (.55 + .45 * smoothstep(.25, .65, vnoise(vQ.xz * 5.5 + uTime * .6)));
            float k = 1. / (.040 + back * .035 * l), feather = .8 + .2 * sin(back * l * 21. + d * 14.); a = exp(-d * d * k * k * .5) * fade * feather; float s = -d * k * a * 1.1; crest = cos(d * k * 1.7) * .34; float across = sin(back * l * 13. - 1.) * step(side, arm) * exp(-back * 5.) * .22; g = normalize(vec2(.36, sign(vP.y))) * s * .46 + vec2(across, 0.) * fade * .3; a = max(a, abs(across) * 2.) * fade;
          } else if (kind == ${RING}.) {
            float r = length(vP) * 2., t = vT.y, front = .08 + t * .8, d = (r - front) * vT.w * 4.2; a = exp(-d * d * (d > 0. ? .5 : .07)) * (1. - t) * (1. - t) * .55 * smoothstep(1., .85, r) * smoothstep(0., .1, r);          // a few fine rings, the first the highest
            g = normalize(vP + 1e-4) * cos(d * 2.2) * a * .30; crest = sin(d * 2.2 + 1.) * .24;
          } else {
            float r = length(vP) * 2., t = vT.y, m = fbm(vQ.xz * 1.9 + fract(vT.x) * 50.); a = smoothstep(.55, .85, m + (1. - r) * .75 - t * .55) * (1. - t) * smoothstep(1., .7, r) * vT.z * .8; if (a < .01) discard; gl_FragColor = vec4(haze(white * .95, vQ), a);
          }
          if (kind < ${FOAM}.) {
            a = min(a * vT.z * 1.8, .85); if (a < .01) discard; g = vR * g * vT.z; float f = clamp(mirrorAt(vQ.xz, v, g, n) + crest, 0., 1.);          // a small wave shows as a light edge with a dark one beside it
            vec3 r = reflect(v, n); r.y = abs(r.y) + .01; gl_FragColor = vec4(haze(mix(deepWater(), skyMap(r, 2.).rgb, f), vQ), a);
          }
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
