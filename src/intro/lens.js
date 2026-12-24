// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A real lens for the film mode: only one distance is quite sharp, and what is nearer or farther gets softer, as much as an opening
// of so many millimetres makes it. finish.js knows how far away every dot of the picture is and lets this file draw the last step.
import * as THREE from 'three';
import { DEPTH } from '../world/finish.js';

const TAPS = 56, MOST = .022;      // how many dots are mixed, and the widest blur as a share of the picture's height
const BLUR = `${DEPTH}
in vec2 v; layout(location = 0) out vec4 o; uniform sampler2D tIn; uniform vec2 uSize, uSharp; uniform float uTurned;
float soft(ivec2 i){ float l = min(far_(texelFetch(tDepth, i, 0).r), 6e4); return min(uSharp.x * abs(1. / uSharp.y - 1. / l) / (2. * uLens.y), ${MOST}) * uSize.y * .5; }      // radius in dots
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy), m = ivec2(uSize) - 1; float own = soft(i), l = far_(texelFetch(tDepth, i, 0).r), R = ${MOST} * .5 * uSize.y; vec3 c = pow(texelFetch(tIn, i, 0).rgb, vec3(2.2)); float all = 1.; vec3 sum = c;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uTurned) * 6.2831853;
  for (int k = 0; k < ${TAPS}; k++) {
    float r = sqrt((float(k) + .5) / ${TAPS}.) * R, a = float(k) * 2.399963 + turn; ivec2 j = clamp(i + ivec2(round(vec2(cos(a), sin(a)) * r)), ivec2(0), m); float s = soft(j); if (far_(texelFetch(tDepth, j, 0).r) > l) s = min(s, own);      // what lies behind something sharp doesn't spill over it
    float w = smoothstep(r - .7, r + .7, s) / max(s * s, .5); sum += pow(texelFetch(tIn, j, 0).rgb, vec3(2.2)) * w * 2.; all += w * 2.;
  }
  o = vec4(pow(sum / all, vec3(1. / 2.2)), 1.);
}`;

export class Lens {
  constructor(finish) { this.on = false; this.m = finish.make(BLUR); this.sharp = this.m.uniforms.uSharp = { value: new THREE.Vector2(.03, 10) }; this.turned = this.m.uniforms.uTurned = { value: 0 }; finish.lens = this; }
  // the opening in millimetres and the metres to what is sharp
  set(opening, metres) { this.on = opening > 0; this.sharp.value.set(opening / 1000, metres); }
  before({ w, h }) { if (!this.on) return null; if (this.to?.width !== w || this.to.height !== h) { this.to?.dispose(); this.to = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); } return this.to; }
  after(finish) { if (!this.on) return; this.turned.value = (this.turned.value + .618034) % 1; finish.pass(this.m, null, this.to); }
}
