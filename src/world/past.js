// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The picture of a moment ago, for the water to mirror. What stands on the shore across the water is nearly always in the picture
// itself, with its true colours, its light and its thin parts. So the water follows the mirrored ray through the picture that was drawn
// last, and asks the map of heights in mirror.js only for what lies outside of it.
// Computers keep it at half the size together with how far away each dot is (see finish.js). Phones draw straight to the screen and
// can't know how far away things are: there the map finds the place and the picture only says what it looks like.
import * as THREE from 'three';
import { U } from '../core/shared.js'; import { count } from '../core/order.js';

Object.assign(U, { uPast: { value: null }, uPastFrom: { value: new THREE.Matrix4() }, uPastIs: { value: 0 }, uPastLight: { value: 1 } });      // uPastIs: 0 nothing yet, 1 with distances, 2 only colours

// From the colours of the screen back to light: the film curve in shared.js and three.js the other way round. White stays as bright as it can be told.
// LOOK: shared.js adds its look to the curve at a comment that three.js only has in its sources, not in its finished file. What isn't there must not be undone.
const LOOK = THREE.ShaderChunk.tonemapping_pars_fragment.includes('vec3( 1.14 )');
export const UNDO = /* glsl */`uniform float uPastLight;
vec3 undo(vec3 c){
  c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); c = pow(max(mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956) * c, 0.), vec3(1. / 2.2));
  const mat3 OUT = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405), IN = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859);
  c = inverse(OUT) * c; ${LOOK ? 'c = pow(max(mix(vec3(dot(c, vec3(.2627, .678, .0593))), c, 1. / 1.26), 0.), vec3(1. / 1.14)); ' : ''}c = min(c, .97);
  vec3 x = .22 + .56 * c;      // the curve is an S: a few steps of Newton's method climb back along it
  for (int i = 0; i < 5; i++) { vec3 y = ((((((15.5 * x - 40.14) * x + 31.96) * x - 6.868) * x + .4298) * x + .1191) * x - .00232), k = ((((93. * x - 200.7) * x + 127.84) * x - 20.604) * x + .8596) * x + .1191; x = clamp(x - clamp((y - c) / max(k, .12), -.12, .12), 0., .95); }
  c = inverse(IN) * exp2(x * 16.5 - 12.47393); c = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187) * c; return max(c, max(c.r, max(c.g, c.b)) * .06) / uPastLight;
}`;

// from: a place on the water, to: the direction of the mirrored ray, soft: how far its end is blurred, for each metre of the way.
// rgb: what is met, a: how surely. far: from there on the picture knows nothing more and the map has to go on, below 0 if there is nothing but sky.
export const PAST = /* glsl */`uniform highp sampler2D uPast; uniform mat4 uPastFrom; uniform float uPastIs; ${UNDO}
vec2 inPast(vec4 a){ return a.xy / a.w * .5 + .5; }
float rim(vec2 u){ vec2 e = min(u, 1. - u); return smoothstep(0., .05, e.x) * smoothstep(0., .10, e.y); }
// Ripples draw everything out downwards more than sideways. foot: where the water begins below it. No water may get into the blur, or it would mirror itself
// again and again, picture after picture. So the blur ends there, and what stands in the water is sharp at its foot, as it should be.
vec3 drawnOut(vec2 u, float blur, float foot, vec2 size){
  u.y = max(u.y, foot + 1.6 / size.y); float h = (u.y - foot) * size.y, want = clamp(blur, 0., 4.), r = exp2(want) * 1.2, high = min(want, log2(max((h + r) / 2.8, .5))); blur = min(want, log2(max(h / 2.8, .5)));
  // near the foot only the way down is short. Upwards there is room: without it a single leaf or trunk made a long streak there, which jumped as soon as one rode
  vec2 up = vec2(r * .5, r) / size; return textureLod(uPast, u, blur).rgb * .3 + textureLod(uPast, u - vec2(0., min(r, max(h - 1.6, 0.)) / size.y), blur).rgb * .2 + (textureLod(uPast, u + up, high).rgb + textureLod(uPast, u + vec2(-up.x, up.y), high).rgb) * .25;
}
float footOf(vec3 from, vec3 to, float s){ return inPast(uPastFrom * vec4(from.x + to.x * s, from.y, from.z + to.z * s, 1.)).y; }
// Ripples lean every which way, so something small and far away is met by few of them: its image is as tall as they lean, but faint. How much of all the
// directions into which they send the light it fills, s metres on: the picture is asked at six heights above the water there, closer together at the bottom.
float filled(vec3 from, vec3 to, float s, float soft, ivec2 last){
  float part = smoothstep(120., 500., s), all = 0.; if (part == 0.) return 1.;
  for (int i = 0; i < 6; i++) { float k = (float(i) + .5) / 6.; vec4 c = uPastFrom * vec4(from.x + to.x * s, from.y + s * soft * 1.6 * k * k, from.z + to.z * s, 1.); vec2 u = inPast(c); if (u.y > 1. || abs(texelFetch(uPast, clamp(ivec2(u * vec2(last + 1)), ivec2(0), last), 0).a - c.w) < c.w * .15) all += (2. * float(i) + 1.) / 36.; }
  // towards the eye a ripple has to lean more and more to show something far away: the image ends softly
  float over = max((cameraPosition.y - from.y) / distance(cameraPosition, from) - all * soft * 1.6, 0.) / (soft * .4);
  return mix(1., all * exp(-over * over) * mix(smoothstep(0., .3, all), 1., uNight * .5), part);      // a trace of a ship is lost among the waves, at night its lights less so
}
vec4 pictured(vec3 from, vec3 to, float soft, out float far){
  far = .6; if (uPastIs != 1.) return vec4(0.); vec4 a = uPastFrom * vec4(from, 1.), d = uPastFrom * vec4(to, 0.); if (a.w < .1) return vec4(0.);
  // where the ray leaves the picture, or comes too close to the eye
  float end = 3000.; bool sky = true; vec4 out_ = vec4(a.w - a.x, a.w + a.x, a.w - a.y, a.w + a.y), go = vec4(d.x - d.w, -d.x - d.w, d.y - d.w, -d.y - d.w); for (int i = 0; i < 4; i++) if (go[i] > 1e-6) { float s = max(out_[i], 0.) / go[i]; if (s < end) { end = s; sky = false; } } if (d.w < 0. && (a.w - .3) / -d.w < end) { end = max((a.w - .3) / -d.w, 0.); sky = false; }
  if (end < .3) return vec4(0.); float zEnd = a.w + d.w * end; int n = uLevel > 1.5 ? 48 : uLevel > .5 ? 36 : 24; ivec2 size = textureSize(uPast, 0), last = size - 1;
  float was = 0., near = a.w, lost = -1., behind = 0., dot_ = 2.4 / (length(vec3(uPastFrom[0].y, uPastFrom[1].y, uPastFrom[2].y)) * float(size.y)); vec2 beside = vec2(-1.);
  ${count('i', 'n', 48)}
    // steps that grow in the picture: a low wall right behind the water must not be skipped
    float t = (float(i) + 1.) / float(n); t *= .15 + .85 * t; float s = t * end * a.w / max((1. - t) * zEnd + t * a.w, 1e-4); vec4 b = a + d * s; float z = texelFetch(uPast, clamp(ivec2(inPast(b) * vec2(size)), ivec2(0), last), 0).a;
    // the water itself can't be met: how high the spot lies that is seen there, on the line from the eye through this place on the ray. A dot of the picture (dot_) covers metres far away
    if (b.w > z * 1.002 + .02 && cameraPosition.y + (from.y + to.y * s - cameraPosition.y) * z / b.w > from.y + .15 + z * dot_) {
      // on this step the ray has come past what is seen there: it went through its front. If it was past it before, it only goes behind something that stands nearer
      if (near <= z * 1.004 + .05) {
        float lo = was, hi = s; for (int j = 0; j < 6; j++) { float m = (lo + hi) * .5; vec4 c = a + d * m; if (c.w > texelFetch(uPast, clamp(ivec2(inPast(c) * vec2(size)), ivec2(0), last), 0).a * 1.002 + .02) hi = m; else lo = m; }
        vec4 c = a + d * hi; vec2 u = inPast(c); if (c.w - texelFetch(uPast, clamp(ivec2(u * vec2(size)), ivec2(0), last), 0).a > .35 + c.w * .02) u = inPast(b);
        float blur = log2(max(soft * hi / c.w * length(vec2(size)) * .2, 1.)); return vec4(drawnOut(u, blur, footOf(from, to, hi), vec2(size)), rim(u) * filled(from, to, hi, soft, last));
      }
      if (lost < 0.) { lost = was; if (z > a.w) { beside = inPast(b); behind = d.w > .01 ? (z - a.w) / d.w : s; } }      // twigs or the edge of a tower beyond this water: the mirror sees them too, if a little elsewhere. A boat this side of it only hides the view
    }
    near = b.w;
    was = s;
  }
  if (beside.x >= 0.) return vec4(drawnOut(beside, 1., footOf(from, to, lost), vec2(size)), rim(beside) * filled(from, to, behind, soft, last));
  far = lost >= 0. ? max(lost, .6) : sky ? -1. : max(end, .6); return vec4(0.);
}
// What a spot looks like that the map has found, sure: how surely it did. A tower that rises above the picture goes on there much as at the edge
// of the picture, better than any guess. Phones ask for every spot.
vec4 picturedAt(vec3 spot, float water, float soft, float way, float sure){
  if (uPastIs < 1.) return vec4(0.); vec4 b = uPastFrom * vec4(spot, 1.), e = uPastFrom * vec4(spot.x, water, spot.z, 1.); vec2 u = inPast(b), size = vec2(textureSize(uPast, 0)); if (b.w < .1 || u.x != clamp(u.x, 0., 1.) || u.y < 0.) return vec4(0.);
  float over = max(u.y - .985, 0.); u.y = min(u.y, .985); if (uPastIs == 1.) { float z = texelFetch(uPast, ivec2(u * size), 0).a; if (abs(z - b.w) > b.w * .3) return vec4(0.); }
  vec3 c = drawnOut(u, log2(max(soft * way / b.w * length(size) * .2, over > 0. ? 6. : 2.)), inPast(e).y, size); if (uPastIs == 2.) c = undo(c); return vec4(c, smoothstep(0., .05, min(u.x, 1. - u.x)) * smoothstep(0., .02, u.y) * sure);
}`;

const COPY = `${UNDO} layout(location = 0) out vec4 o; void main(){ ivec2 i = ivec2(gl_FragCoord.xy) * 2, m = textureSize(tColour, 0) - 1; vec3 c = texture(tColour, (vec2(i) + 1.) / vec2(m + 1)).rgb; o = vec4(undo(c), min(far_(texelFetch(tDepth, min(i, m), 0).r), 6e4)); }`;

// While the start or a pause gets surfaces ready, a few things are drawn alone, by a camera on a layer of their own (only() in core/warm.js). The water would
// mirror that nearly empty picture in the next one: boats and trees gone from it for a moment. So only a picture of the whole city is kept, as in core/kept.js.
const whole = (camera) => camera.layers.mask === 1;

// A picture to copy the screen into. A screen without see-through dots can only be copied into a picture without them. Into any other the card
// copies nothing and says nothing: all trees and houses were black in the water on phones, and all films were black
export function screenCopy(renderer, w, h) { const t = new THREE.FramebufferTexture(w, h); if (renderer.getContext().getContextAttributes?.()?.alpha === false) { t.format = THREE.RGBFormat; t.internalFormat = 'RGB8'; } return t; }

export class Past {
  constructor(renderer, finish) { this.r = renderer; this.f = finish; this.size = new THREE.Vector2(); if (finish) { this.mat = finish.make(finish.reads + COPY); finish.after = (c) => this.keep(c); } }
  aim(camera) { U.uPastFrom.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); }
  // right after the city was drawn into the buffer of finish.js
  keep(camera) {
    if (!whole(camera)) return; const f = this.f, w = Math.ceil(f.w / 2), h = Math.ceil(f.h / 2); if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapNearestFilter }); U.uPast.value = this.rt.texture; }
    U.uPastLight.value = this.r.toneMappingExposure; f.pass(this.mat, this.rt); U.uPastIs.value = 1; this.aim(camera);
  }
  // on a phone: right after the city was drawn to the screen
  copy(camera) {
    if (!whole(camera)) return; const { width: w, height: h } = this.r.domElement; if (this.t?.image.width !== w || this.t.image.height !== h) { this.t?.dispose(); this.t = screenCopy(this.r, w, h); this.t.minFilter = THREE.LinearMipmapNearestFilter; this.t.magFilter = THREE.LinearFilter; this.t.generateMipmaps = false; U.uPast.value = this.t; }
    this.r.copyFramebufferToTexture(this.t); const gl = this.r.getContext(); this.r.state.bindTexture(gl.TEXTURE_2D, this.r.properties.get(this.t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); U.uPastLight.value = this.r.toneMappingExposure; U.uPastIs.value = 2; this.aim(camera);
  }
}
