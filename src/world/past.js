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

export const COPY = `${UNDO} layout(location = 0) out vec4 o; void main(){ ivec2 i = ivec2(gl_FragCoord.xy) * 2, m = textureSize(tColour, 0) - 1; vec3 c = texture(tColour, (vec2(i) + 1.) / vec2(m + 1)).rgb; o = vec4(undo(c), min(far_(texelFetch(tDepth, min(i, m), 0).r), 6e4)); }`;

export const LEVEL = { uSeaY: { value: 0 } }; Object.assign(U, LEVEL);              // the still water, set once by sealife.js
// A bird in the air is smaller than the steps of the search: one ray met it and the next missed it, and white flecks jumped about in the water below it. So the copy
// leaves out birds that fly. Whoever draws them says where they are: a place and how far the bird reaches from there (`reach` beside each animation). In the box around it, and
// nowhere else, each dot that lies within this reach becomes far sky, so that the search goes on past it. Nothing else can stand in for it: what is seen beside a bird may be
// another bird. The place of a dot follows from its distance, so what stands behind or before the bird stays.
// Up to 25 cm above the water nothing is left out: a bird that takes off leaves its mirror image bit by bit. Nor is anything up to `low`, the height of what it flies over or
// comes down on: a landing gull took a piece of the quay along with it.
export class Aloft {
  static all = [];
  constructor() { this.at = []; this.low = []; Aloft.all.push(this); }
  begin() { this.at.length = this.low.length = 0; }
  put(x, y, z, reach, low = -1e9) { this.at.push(x, z, -y, reach); this.low.push(low + .05); }      // data coordinates: x east, y north, z up
}
// From where to where a ball reaches in the picture, -1 to 1, along one side of it: X metres beside the middle, w metres ahead, r its radius, lens: metres to the edge of the picture for each metre ahead. Towards the edge a ball is drawn wider than it is, and on a wide lens much wider
export const span = (X, w, r, lens) => { const k = Math.sqrt(Math.max(X * X + w * w - r * r, 0)), a = w * k + X * r, b = w * k - X * r; return [a > 0 && k ? Math.max((X * k - w * r) / a / lens, -9) : -9, b > 0 && k ? Math.min((X * k + w * r) / b / lens, 9) : 9]; };
const MANY = 512, ONE = 1 / 16, ALL = 1 / 8;      // boxes at most, and how much of the picture one of them and all together may cover, so that no bird costs much. One that needs more stays in, like everything large: a gull nearer than about 4 m
const middle = new THREE.Vector3();
export const AROUND = /* glsl */`in vec4 at_, box_; in float low_; flat out vec4 vAt; flat out float vLow; void main(){ vAt = at_; vLow = low_; gl_Position = vec4(mix(box_.xz, box_.yw, position.xy), 0., 1.); }`;
export const WITHOUT = /* glsl */`flat in vec4 vAt; flat in float vLow; layout(location = 0) out vec4 o; uniform mat4 uTurn; uniform vec2 uSize; uniform float uSeaY; uniform vec3 uHorizon;
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy) * 2, m = textureSize(tDepth, 0) - 1;      // the edge of a bird is softened over the next dot, so that one counts too
  for (int k = 0; k < 16; k++) { ivec2 q = clamp(i + ivec2(k & 3, k >> 2) - 1, ivec2(0), m); vec3 p = cameraPosition + mat3(uTurn) * spot((vec2(q) + .5) / uSize, min(far_(texelFetch(tDepth, q, 0).r), 6e4)); if (distance(p, vAt.xyz) < vAt.w && p.y > uSeaY + .25 && p.y > vLow) { o = vec4(uHorizon, 6e4); return; } }
  discard;
}`;

// While the start or a pause gets surfaces ready, a few things are drawn alone, by a camera on a layer of their own (only() in core/warm.js). The water would
// mirror that nearly empty picture in the next one: boats and trees gone from it for a moment. So only a picture of the whole city is kept, as in core/kept.js.
const whole = (camera) => camera.layers.mask === 1;

// A picture to copy the screen into. A screen without see-through dots can only be copied into a picture without them. Into any other the card
// copies nothing and says nothing: all trees and houses were black in the water on phones
export function screenCopy(renderer, w, h) { const t = new THREE.FramebufferTexture(w, h); if (renderer.getContext().getContextAttributes?.()?.alpha === false) { t.format = THREE.RGBFormat; t.internalFormat = 'RGB8'; } return t; }

export class Past {
  constructor(renderer, finish) { this.r = renderer; this.f = finish; this.size = new THREE.Vector2(); if (finish) { this.mat = finish.make(finish.reads + COPY); finish.after = (c) => this.keep(c); } }
  // the boxes around the birds that fly, drawn together with the copy. Is there anything to draw? The first time in any case: then its shader is ready before the first bird comes
  birds(camera) {
    const first = !this.boxes; if (first) {
      const g = new THREE.InstancedBufferGeometry(), mat = this.f.make(this.f.reads + WITHOUT); mat.vertexShader = AROUND; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
      for (const [k, size] of [['at_', 4], ['box_', 4], ['low_', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MANY * size), size).setUsage(THREE.DynamicDrawUsage)); this.boxes = new THREE.Mesh(g, mat); this.boxes.frustumCulled = false; this.boxes.renderOrder = 1; this.f.scene?.add(this.boxes);
    }
    const { f } = this, g = this.boxes.geometry, { at_: a, box_: b, low_: l } = g.attributes, P = camera.projectionMatrix.elements; let n = 0, all = 0;
    for (const { at, low } of Aloft.all) for (let i = 0; i < at.length && n < MANY; i += 4) {
      const r = at[i + 3]; middle.set(at[i], at[i + 1], at[i + 2]).applyMatrix4(camera.matrixWorldInverse); if (r - middle.z < .1) continue; const x = span(middle.x, -middle.z, r, 1 / P[0]), y = span(middle.y, -middle.z, r, 1 / P[5]); x[0] -= 6 / f.w; x[1] += 6 / f.w; y[0] -= 6 / f.h; y[1] += 6 / f.h;
      const wide = Math.min(x[1], 1) - Math.max(x[0], -1), high = Math.min(y[1], 1) - Math.max(y[0], -1), part = wide * high / 4; if (wide <= 0 || high <= 0 || part > ONE || all + part > ALL) continue;
      all += part; for (let k = 0; k < 4; k++) a.array[n * 4 + k] = at[i + k]; b.array.set([...x, ...y], n * 4); l.array[n] = low[i / 4]; n++;
    }
    g.instanceCount = n; if (n) for (const q of [a, b, l]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; } return first || n > 0;
  }
  aim(camera) { U.uPastFrom.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); }
  // right after the city was drawn into the buffer of finish.js
  keep(camera) {
    if (!whole(camera)) return; const f = this.f, w = Math.ceil(f.w / 2), h = Math.ceil(f.h / 2); if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapNearestFilter }); U.uPast.value = this.rt.texture; }
    U.uPastLight.value = this.r.toneMappingExposure; this.aim(camera); const any = this.birds(camera); this.boxes.visible = any; f.pass(this.mat, this.rt); this.boxes.visible = false; U.uPastIs.value = 1;
  }
  // on a phone: right after the city was drawn to the screen
  copy(camera) {
    if (!whole(camera)) return; const { width: w, height: h } = this.r.domElement; if (this.t?.image.width !== w || this.t.image.height !== h) { this.t?.dispose(); this.t = screenCopy(this.r, w, h); this.t.minFilter = THREE.LinearMipmapNearestFilter; this.t.magFilter = THREE.LinearFilter; this.t.generateMipmaps = false; U.uPast.value = this.t; }
    this.r.copyFramebufferToTexture(this.t); const gl = this.r.getContext(); this.r.state.bindTexture(gl.TEXTURE_2D, this.r.properties.get(this.t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); U.uPastLight.value = this.r.toneMappingExposure; U.uPastIs.value = 2; this.aim(camera);
  }
}
