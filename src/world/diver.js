// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How an animal in the water is seen: what stands out of it is an ordinary solid, and the rest of the body shows through the
// surface, bent and wobbling as water does that, and fainter the more water lies in between. The water itself (water.js) knows
// nothing of this. The second drawing lies flat on the surface, at the places where the light from the body comes out of it.
import * as THREE from 'three';
import { U, COMMON } from '../core/shared.js';
import { kitMaterial } from './kit.js';
import { Pool } from './scatter.js';
import { RIPPLES } from './ripples.js';
import { RUFFLE } from './ruffle.js';
import { SWELL } from './swell.js';
import { SEA } from './water.js';

export const LEVEL = { uSeaY: { value: 0 } };              // the still water, set once by sealife.js
const VERTEX = COMMON.replace(/uniform highp sampler2DArray[^;]*;/, '');
// The surface at a place given as (x, z), and a small step towards the eye, so that what lies on the water is not lost in it.
export const ON_WATER = /* glsl */`uniform float uSeaY;
float surfaceAt(vec2 p){ return uSeaY + swell(p, distance(p, uFine.xy)) + ripples(p).x; }
vec4 onWater(vec3 q){ vec4 m = viewMatrix * vec4(q, 1.); float l = length(m.xyz), low = max((cameraPosition.y - q.y) / l, .02); m.xyz *= 1. - min(.02 + .035 / low, l * .3) / l; return projectionMatrix * m; }`;
// How the water at p looks from the eye: how much of it is mirror, and the colour below the mirror. The same sums as in water.js.
export const GLANCE = /* glsl */`
float mirrorAt(vec2 p, vec3 v, vec2 more, out vec3 n){ float far = distance(p, uFine.xy); vec3 q3 = ruffle(p, smoothstep(uFine.z * .45, uFine.z * .95, far), exposed(p), sheltered(p).y); vec2 g = q3.xy + swellSlope(p, far) + more; float s2 = q3.z + .0005, sd = sqrt(s2); vec2 lean = normalize(v.xz + 1e-5) * min(s2 / max(-v.y, .05), .16); n = normalize(vec3(-g.x - lean.x, 1., -g.y - lean.y)); return .02 + .98 * pow(1. - clamp(dot(-v, n), 0., 1.), 5. * exp(-2.69 * sd)) / (1. + 22.7 * s2 / sqrt(sd)); }
vec3 deepWater(){ return vec3(.020, .047, .046) * (uHorizon * .9 + uSunCol * .12) * (1. - uNight * .75) + uNight * vec3(.0021, .0026, .0034); }`;

// move: GLSL that poses `transformed` and `objectNormal` by the four numbers of `tone`; skin: GLSL with a function
// vec4 skin(vec3 o, float zone, vec4 tone), colour and roughness at a place o of the unposed body; `zone` is the red of the kit colour
const PASS = 'varying vec3 vO; varying vec4 vT; varying float vZone;', KEEP = 'vO = position; vT = tone; vZone = color.r;';

// the solid, dry part of an animal
export const bodyMaterial = ({ key, move, skin, pars = '' }) => kitMaterial({ key, vPars: PASS + pars, vMain: `${KEEP}{ ${move} } vNormal = normalize(normalMatrix * (mat3(instanceMatrix) * objectNormal));`, finish: 'vec4 s_ = skin(vO, vZone, vT); diffuseColor.rgb = s_.rgb; rough_ = min(s_.a, mix(1., .3, uWet));', patch: { fPars: `varying vec4 vKit; varying vec3 vTone; ${PASS} ${skin}` } });

export class Diver {
  constructor(scene, geo, { key, move, skin, cap, pars = '', clear = 1, cast = true }) {
    this.top = new Pool(scene, geo, bodyMaterial({ key, move, skin, pars }), cap, { cast }); this.low = new Pool(scene, geo, below(key, move, skin, pars, clear), cap, { cast: false, share: true }); this.low.m.receiveShadow = false; this.low.m.renderOrder = 2;
  }
  begin() { this.top.begin(); this.low.begin(); }
  // z: height of its middle. out: does anything stand above the water, sunk: is there anything to see below it
  put(x, y, z, a, k, tone, tilt, near, out = true, sunk = true) { if (out) this.top.put(x, y, z, a, k, k, k, tone, tilt, near); if (sunk) this.low.put(x, y, z, a, k, k, k, tone, tilt, false); }
  end() { this.top.end(); this.low.end(); }
}

function below(key, move, skin, pars, clear) {
  const m = new THREE.ShaderMaterial({
    name: `below ${key}`, transparent: true, depthWrite: false, vertexColors: true, uniforms: Object.assign(Object.create(null), U, SEA, LEVEL),
    vertexShader: `attribute vec4 tone; ${PASS} varying vec3 vQ, vN; varying float vWay, vDeep; ${VERTEX} ${SWELL} ${RIPPLES} ${ON_WATER} ${pars}
      void main(){ vec3 transformed = position, objectNormal = normal; ${KEEP} { ${move} }
        vec4 w = modelMatrix * instanceMatrix * vec4(transformed, 1.); vN = mat3(instanceMatrix) * objectNormal; float s = surfaceAt(w.xz); vDeep = s - w.y; vWay = 0.; vQ = w.xyz;
        if (vDeep > 0.) {
          // where on the surface does the light from here leave for the eye? Water bends it by 1.33, found by halving
          float h = max(cameraPosition.y - s, .05), L = max(distance(cameraPosition.xz, w.xz), 1e-3), lo = L * h / (h + vDeep), hi = L; for (int i = 0; i < 10; i++) { float x = (lo + hi) * .5, l = L - x; if (x / sqrt(x * x + h * h) < 1.33 * l / sqrt(l * l + vDeep * vDeep)) lo = x; else hi = x; }
          vWay = length(vec2(L - lo, vDeep)); vec2 q = cameraPosition.xz + (w.xz - cameraPosition.xz) / L * lo;
          q -= min(vDeep, 3.) * .25 * (swellSlope(q, distance(q, uFine.xy)) + .07 * vec2(sin(q.x * 4.1 + q.y * 2.3 + uTime * 2.3), sin(q.y * 4.7 - q.x * 1.9 + uTime * 1.9))); vQ = vec3(q.x, surfaceAt(q), q.y);
        }
        gl_Position = onWater(vQ); }`,
    fragmentShader: `${PASS} varying vec3 vQ, vN; varying float vWay, vDeep; ${COMMON} ${SWELL} ${RUFFLE} ${GLANCE} ${skin}
      void main(){ if (vDeep <= .0) discard; vec3 v = normalize(vQ - cameraPosition), n, N = normalize(vN); float f = mirrorAt(vQ.xz, v, vec2(0.), n);
        vec3 through = exp(-(vWay + vDeep * .6) * vec3(.52, .24, .30) * ${(1 / clear).toFixed(3)}); float most = max(through.r, max(through.g, through.b)), a = most * (1. - f) * smoothstep(0., .03, vDeep); if (a < .012) discard;
        // light from above, with the net of bright lines that the waves throw on a back near the surface
        float net = 1. - abs(vnoise(vQ.xz * 3.7 + uTime * vec2(.5, .3)) + vnoise(vQ.xz * 4.9 - uTime * vec2(.4, .6)) - 1.); net = net * net * net * net * max(N.y, 0.) * exp(-vDeep * .7);
        vec3 light = (uHorizon * .95 + uSunCol * max(uSun.y, 0.) * (1. - uCover * .8) * cityShadow(vQ + vec3(0., .5, 0.)) * (.30 + .5 * net)) * (.62 + .38 * N.y) * (1. - uNight * .6) + uNight * .002;
        gl_FragColor = vec4(haze(mix(deepWater(), skin(vO, vZone, vT).rgb * light, through / most), vQ), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
