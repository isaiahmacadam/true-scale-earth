// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// People: how they are posed, dressed, painted and drawn, in three versions for near, middle and far. Their shapes come from world/bodies.js,
// which is loaded after the start.
// Everybody is drawn from the same shape. Height, build, colours, hair and clothes come with each person, and the pose comes from the
// table in life/gait.js. 3D made with: Claude Opus 5.6.
import * as THREE from 'three';
import { patch, U } from '../core/shared.js';
import { piece } from '../core/piece.js'; import { gently } from '../core/bits.js';
import { JOINT, ROW, FRAMES, table } from '../life/gait.js';

// what a person can wear or hold, as bits; shapes without a bit belong to everyone
export const WEAR = Object.fromEntries(['short', 'bob', 'long', 'bun', 'curly', 'beard', 'beanie', 'cap', 'hood', 'turban', 'scarfHead', 'coat', 'skirt', 'scarf', 'pack', 'tote', 'umbrella', 'phone', 'cup', 'vest'].map((n, i) => [n, 1 << i]));
// the middle of the head, in metres above the ground: hair, hats and the painted face are laid out around it
export const HEAD = [.022, 1.612, 0];
const { PI } = Math;

// Puts a corner of the figure where the pose, the build and the place of this person say. Shared by the picture and its shadow.
export const LIVE = 72;                                  // rows below the table for the people whose feet life/footwork.js sets: 24 near you, and 48 who sit
export const TABLE = table(); const T = TABLE, POSE = /* glsl */`
attribute vec4 aBone, aPart, iPos, iMove, iBody, iTone, iTone2, iLook; attribute vec3 aSkin, aFem;
uniform highp sampler2D uBones;
vec3 fP, fN, fB; float fArm;
void bone_(float b, float row, float w, inout vec4 a, inout vec4 c, inout vec4 d){ float v = (row + .5) / ${T.h + LIVE}., u = (b * 3. + .5) / ${T.w}., e = 1. / ${T.w}.; a += w * textureLod(uBones, vec2(u, v), 0.); c += w * textureLod(uBones, vec2(u + e, v), 0.); d += w * textureLod(uBones, vec2(u + 2. * e, v), 0.); }
bool wears(float bits, float part){ return part < .5 || (uint(bits + .5) & uint(part + .5)) != 0u; }
void figure(){
  if (!wears(iTone2.z, aPart.x)) { fP = fB = vec3(0., -1e4, 0.); fN = vec3(0., 1., 0.); return; }
  vec3 p = position, n = normal; float share = aBone.z; bool own = aPart.x < .5;
  vec2 arms = step(4.5, aBone.xy) * step(aBone.xy, vec2(10.5)), heads = step(3.5, aBone.xy) * step(aBone.xy, vec2(4.5)); float arm = mix(arms.x, arms.y, share), head = mix(heads.x, heads.y, share), woman = clamp((.99 - iBody.z) / .06, 0., 1.);
  // Clothes hang from the body, aSkin is the way back to it: all of it where they leave the skin bare, some of it for thin or narrow ones
  fB = p; fArm = arm; float bare = 0.;
  if (own && aBone.w > 1.5 && aBone.w < 2.5) {
    float hem = iLook.z, pat = iLook.w; if (hem > .1) bare = arm * (hem > 1.5 ? 1. : smoothstep(hem + .006, hem - .012, p.y));
    if (pat > 6.5) { bare = 1.; p -= n * .014 * smoothstep(.96, .93, p.y); } else if (pat > 1.5 && pat != 4. && pat != 6.) bare = max(bare, .38 * smoothstep(.90, 1.02, p.y)); else if (pat == 1.) p += n * .013 * smoothstep(1.47, 1.42, p.y) * smoothstep(.876, .90, p.y); }
  else if (own && aBone.w > 2.5 && aBone.w < 3.5) {
    float hem = iLook.y; bool skirt = (uint(iTone2.z + .5) & ${WEAR.skirt}u) != 0u; bare = hem > .1 ? smoothstep(hem + .07, hem - .01, p.y) : skirt ? .92 : 0.; if (hem < .1 && !skirt) p.xz += n.xz * (.010 + .010 * fract(iTone2.w * 17.3)) * (1. - .5 * woman) * smoothstep(.86, .50, p.y);          // trousers hang loose from the knee down
    if ((uint(iTone2.z + .5) & ${WEAR.skirt | WEAR.coat}u) != 0u) p.xz = mix(p.xz, vec2(-.006, sign(p.z) * .084), .48 * smoothstep(.40, .56, p.y) * smoothstep(1., .90, p.y)); }          // legs keep clear of a coat
  else if (aBone.w > .5 && aBone.w < 1.5 && (uint(iTone2.z + .5) & ${WEAR.beanie | WEAR.cap | WEAR.turban | WEAR.hood | WEAR.scarfHead}u) != 0u) p = mix(p, vec3(${HEAD.join(', ')}.), .26 * smoothstep(1.625, 1.655, p.y));          // hair goes in under a hat
  p += aSkin * bare + aFem * woman;
  if (aBone.w > 2.5 && aBone.w < 3.5 && iLook.w < 6.5) p.xz *= 1. - .24 * smoothstep(.885, .925, p.y);                  // a waistband stays inside the jacket
  p.xz = aPart.yz + (p.xz - aPart.yz) * (1. + (iBody.y - 1.) * aPart.w);
  p.x += smoothstep(.12, .0, abs(p.y - 1.05)) * step(0., p.x) * (iBody.y - 1.) * .16 * (1. - arm) * step(aBone.x, 2.5);              // a belly, for some
  if (head > 0.) { float c = cos(iLook.x), s = sin(iLook.x); vec3 o = vec3(-.01, 1.50, 0.), q = (p - o) * iBody.w; p = mix(p, o + vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z), head); n = mix(n, vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z), head); }
  vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.);
  bone_(aBone.x, iMove.x, (1. - iMove.z) * (1. - share), a, b, c); if (share > 0.) bone_(aBone.y, iMove.x, (1. - iMove.z) * share, a, b, c);
  if (iMove.z > 0.) { bone_(aBone.x, iMove.y, iMove.z * (1. - share), a, b, c); if (share > 0.) bone_(aBone.y, iMove.y, iMove.z * share, a, b, c); }
  vec4 h = vec4(p, 1.); p = vec3(dot(a, h), dot(b, h), dot(c, h)); n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
  if (aPart.x == ${WEAR.tote}.) { const vec3 H = vec3(${JOINT[7].map((v) => v.toFixed(3))}); vec4 q = vec4(H - vec3(0., .085, 0.), 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)) + fB - q.xyz; n = normal; }      // a bag hangs straight down, wherever the hand is
  p.z += arm * sign(aPart.z) * .15 * (iBody.y - 1.);
  p *= iBody.x; p.xz *= iMove.w; float co = cos(iPos.w), si = sin(iPos.w); fP = iPos.xyz + vec3(co * p.x + si * p.z, p.y, -si * p.x + co * p.z); fN = normalize(vec3(co * n.x + si * n.z, n.y, -si * n.x + co * n.z));
}`;
const uBones = { value: null }, half = THREE.DataUtils.toHalfFloat;
function tex() { const h = new Uint16Array(T.d.length + LIVE * T.w * 4); for (let i = 0; i < T.d.length; i++) h[i] = half(T.d[i]); const t = new THREE.DataTexture(h, T.w, T.h + LIVE, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.onUpdate = () => { t.image = { data: null, width: T.w, height: T.h + LIVE }; t.onUpdate = null; }; t.needsUpdate = true; return t; }
// a pose of its own for somebody, in row n below the table. These rows are worked out anew for each picture
const rows = new Uint16Array(LIVE * T.w * 4);
function own(p, n) { const w = T.w * 4, o = n * w; for (let i = 0; i < w; i++) rows[o + i] = half(p.live[i]); p.draw[1][0] = T.h + n; p.draw[1][2] = 0; }

function material() {
  return patch(new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), {
    key: 'people', uniforms: { uBones }, shadowAt: 'vW + vec3(0., 1., 0.)',
    vPars: `${POSE}\nvarying vec3 vB, vCol, vSkin, vHair; varying vec4 vWear; varying vec3 vSlot;\nvec3 rgb_(float v){ return pow(vec3(floor(v / 65536.), mod(floor(v / 256.), 256.), mod(v, 256.)) / 255., vec3(2.2)); }`,
    vMain: `transformed = fP; vB = fB; vSlot = vec3(aBone.w, fArm, (uint(iTone2.z + .5) & ${WEAR.beard}u) != 0u ? 1. : 0.); if (vSlot.x > 1.5 && vSlot.x < 2.5) vSlot.z = (uint(iTone2.z + .5) & ${WEAR.pack}u) != 0u ? 1. : 0.; else if (vSlot.x < .5 && (uint(iTone2.z + .5) & ${WEAR.scarfHead}u) != 0u) vSlot.z = -1.; vSkin = rgb_(iTone.x); vHair = rgb_(iTone.y); if (vSlot.x > 1.5) vHair = rgb_(iTone2.y); vWear = vec4(iLook.yzw, iTone2.w); if (aPart.x > .5) vWear.x = 0.; float sl = aBone.w; vCol = sl < .5 ? vSkin : sl < 1.5 ? vHair : sl < 2.5 ? rgb_(iTone.z) : sl < 3.5 ? rgb_(iTone.w) : sl < 4.5 ? rgb_(iTone2.x) : sl < 5.5 ? rgb_(iTone2.y) : sl < 6.5 ? vec3(.012) : sl < 7.5 ? vec3(.72, .68, .60) : vec3(.60, .58, .55);`,
    fPars: 'varying vec3 vB, vCol, vSkin, vHair; varying vec4 vWear; varying vec3 vSlot;',
    // vWear: where trousers end (height), where sleeves end (height), cloth pattern, a number of one's own
    fColor: /* glsl */`
      vec3 col = vCol; float dist = length(vW - cameraPosition), near_ = 1. - smoothstep(9., 20., dist), id = vWear.w, side = abs(vB.z); int slot = int(vSlot.x + .5); bool sleeve = slot == 2 && vSlot.y > .5; bool front = vB.x > 0.; vec3 fold = vec3(0.);
      if (slot == 2 && vWear.z > 6.5) {                    // bare above the waist, or a swimsuit with two straps
        bool strap = abs(side - .088) < .016, low = front ? vB.y < 1.335 + side * .25 : vB.y < 1.27; if (sleeve || vWear.z < 7.5 || (!low && !strap)) { col = vSkin * (1. - .10 * exp(-pow((vB.y - 1.265) / .012, 2.)) * step(.02, side) * step(side, .12) * (front ? 1. : 0.) * near_); slot = 0; } }
      if (slot == 3 && vB.y < vWear.x) { col = vSkin; slot = 0; } if (slot == 2 && sleeve && vB.y < vWear.y) { col = vSkin; slot = 0; }
      rough_ = slot == 0 ? .52 : slot == 1 ? .60 : slot == 4 ? .5 : slot > 5 ? .4 : .86;
      if (slot == 9) {                                     // an eye: white, iris, pupil, and the shadow of the lid. It closes for a moment now and then
        vec2 f = vB.zy - vec2(vB.z > 0. ? .0292 : -.0292, 1.6065); float d = length(f), shut = 1. - smoothstep(.0, .012, abs(fract(id * 97. + uTime * .21) - .5) - .004); rough_ = .12;
        vec3 iris = mix(vec3(.050, .024, .012), vec3(.09, .15, .18), step(.8, fract(id * 13.7)) * step(.3, vSkin.r)); col = mix(col, mix(iris, vec3(.006), smoothstep(.0030, .0022, d)), smoothstep(.0068, .0058, d)); col *= mix(1., .5, smoothstep(.0, .008, f.y)); col = mix(col, vSkin * .75, shut); if (shut > .5) rough_ = .5; }
      if (slot == 0 && vB.y > 1.42 && dist < 60.) {
        vec3 h = vB - vec3(${HEAD.map((v) => v.toFixed(3))}); float b = atan(abs(h.z), h.x) / PI, v = acos(h.y / length(h)) / PI, strand = vnoise(vec2(b * 90., v * 26.)) - .5;
        float line = .285 + .045 * smoothstep(.10, .20, b) + .165 * smoothstep(.24, .32, b) - .07 * smoothstep(.40, .48, b) + .13 * smoothstep(.54, .62, b) + .16 * smoothstep(.62, .74, b);
        vec2 e = vec2(side - .0292, vB.y - 1.6065); float m = vB.y - 1.5300 - side * side * 5.;
        if (front && vB.y > 1.48) {
          col = mix(col, col * vec3(1.10, .84, .80), exp(-dot(vec2(side - .042, vB.y - 1.572), vec2(side - .042, vB.y - 1.572)) / .0004) * .35);                                             // cheeks
          col *= 1. - .16 * exp(-pow(length(e / vec2(.021, .013)), 2.)); float lid = e.y - .0050 + e.x * e.x * 26. - e.x * .08; col *= 1. - .72 * exp(-pow(lid / .0022, 2.)) * smoothstep(.020, .015, abs(e.x));         // the hollow of the eye, and lashes
          float brow = exp(-pow((e.y - .0215 + max(0., e.x - .002) * max(0., e.x - .002) * 17. - .0012) / .0036, 2.)) * smoothstep(-.021, -.014, e.x) * smoothstep(.027, .014, e.x); col = mix(col, vHair * .7 + col * .08, brow * (.62 + .5 * strand));
          float lips = smoothstep(.0115, .0075, abs(m + .001) + side * side * 9.) * smoothstep(.027, .022, side); col = mix(col, col * vec3(.86, .56, .54), lips * .75); col *= 1. - .5 * exp(-pow((m - .0004) / .0012, 2.)) * smoothstep(.026, .020, side);
          if (vSlot.z > .5) { float grow = smoothstep(.0, .012, max(-(m + .012), m - .009)) * smoothstep(.030, .024, side) + smoothstep(.024, .030, side); grow *= smoothstep(1.562, 1.550, vB.y - smoothstep(.030, .060, side) * .05) * smoothstep(.43, .35, b) * smoothstep(1.482, 1.498, vB.y); col = mix(col, vHair * (.8 + .5 * strand), grow * .88); rough_ = .65; } }
        float grown = smoothstep(-.022, .014, line - v + strand * .030); if (vSlot.z > -.5) col = mix(col, vHair * (.8 + .5 * strand), grown * .92);
        col *= 1. - .42 * smoothstep(1.500, 1.468, vB.y) * smoothstep(.0, .06, h.x + .06);                        // the shade under the chin
      }
      if (slot == 1) { float str = vnoise(vec2(atan(vB.z, vB.x) * 34., vB.y * 9. + id * 50.)); col *= .72 + .5 * str; fold += vec3(vB.z, 0., -vB.x) * (str - .5) * 4.; }
      if (slot == 2 || slot == 3 || slot == 5) {
        vec2 c = vec2(abs(N.x) > abs(N.z) ? vB.z : vB.x, vB.y); float pat = floor(vWear.z + .5);
        float crease = vnoise(vec2(c.x * 9. + id * 31., c.y * (slot == 3 ? 17. : 13.) + c.x * 6.)) - .5; crease *= slot == 3 ? .5 + 1.4 * exp(-pow((vB.y - .48) / .07, 2.)) + 1.5 * smoothstep(.22, .06, vB.y) : .6 + 1.2 * exp(-pow((vB.y - 1.10) / .06, 2.)) * step(.15, side);
        col *= 1. + crease * .34; fold += vec3(crease * .5, crease * .9, -crease * .5); col *= 1. + (vnoise(c * 420.) - .5) * .16 * near_;
        if (slot == 2) {
          if (pat == 1.) { float q = abs(fract(vB.y * 13.5) - .5) * 2.; fold.y += (q - .5) * sign(fract(vB.y * 13.5) - .5) * .9; col *= .80 + .24 * smoothstep(1., .55, q); rough_ = .46; }         // quilted
          if (pat == 2.) col *= mix(1., .45, step(.5, fract(vB.y * 14.)) * .8);                                                                    // striped
          if (pat == 3.) { float a = step(.5, fract(vB.y * 11.)), b = step(.5, fract(c.x * 11. + .25)); col *= .55 + .30 * a + .30 * b; }           // checked
          if (pat == 4.) { rough_ = .34; }                                                                                                          // a rain jacket
          if (front && side < .16 && vB.y < 1.44) { float zip = exp(-pow(vB.z / .0035, 2.)); col = mix(col, col * .35 + .02, zip * (pat < 1.5 || pat == 4. ? 1. : 0.) * step(.4, fract(id * 7.3))); if ((pat < 1.5 || pat == 4.) && side > .06 && vB.y < 1.04 && vB.y > .92) col *= 1. - .5 * exp(-pow((side - .10 - (vB.y - .98) * .4) / .003, 2.)); }
          col *= 1. - .30 * smoothstep(.012, .0, abs(vB.y - .885)) * step(side, .17); col *= mix(1., .62, smoothstep(.155, .135, side) * smoothstep(1.05, 1.28, vB.y) * smoothstep(.12, .16, side + .005) * near_);
          if (pat > 1.5 && pat != 4. && pat < 5.5) {      // a round neck with a ribbed edge, or for some a neck cut to a point; and the seam of the hems
            float cut = fract(id * 11.7) > .72 ? 1.375 + side * 1.55 + (front ? 0. : 1.) : 1.452, d = vB.y - cut; if (!sleeve && d > .008) { col = vSkin * .97; fold = vec3(0.); rough_ = .52; } else if (!sleeve) col *= 1. - .22 * smoothstep(-.012, -.009, d) - .25 * smoothstep(.003, .0, abs(d + .010));
            if (sleeve && vWear.y > .1) col *= 1. - .28 * smoothstep(.002, .0, abs(vB.y - vWear.y - .018)); }
          if (pat == 6.) { col = mix(vec3(.62, .85, .03), vec3(.75), step(abs(vB.y - 1.02), .028) + step(abs(side - .095), .022) * step(1.02, vB.y)); if (abs(vB.y - 1.02) < .028) emi += vec3(.05); }          // a work vest
        }
        if (slot == 2 && !sleeve && vSlot.z > .5) { float s_ = abs(side - (front ? .106 : .080) + .030 * smoothstep(1.24, 1.44, vB.y)) - .021; if (vB.y > (front ? 1.10 : 1.34)) { col = mix(col, vHair * (.92 + .16 * step(-.004, s_)), smoothstep(.002, -.001, s_)); col *= 1. - .35 * smoothstep(.010, .0, s_) * step(0., s_); } }          // the straps of a backpack
        if (slot == 3) { col *= 1. - .25 * exp(-pow((vB.z * vB.z - .0085) / .0009, 2.)) * near_ * step(.1, abs(N.x)); col *= mix(1., .55, smoothstep(.075, .055, vB.y)); }
      }
      if (slot == 4) {                                      // bare feet, or shoes with a sole, laces and for some a toe cap
        if (distance(vCol, vSkin) < .001) { rough_ = .55; col *= .9 + .1 * smoothstep(.0, .03, vB.y); }
        else { float gum = fract(id * 5.1), foot = side - .096; if (gum > .3) { float l = step(abs(foot), .017) * step(.045, vB.x) * step(vB.x, .110) * step(.04, vB.y); col = mix(col, vec3(.62), l * smoothstep(.55, .75, abs(fract(vB.x * 62.) - .5) * 2.) * near_); col *= 1. - .3 * smoothstep(.004, .0, abs(vB.x - .125)) * near_; } if (gum > .8) col = mix(col, vec3(.55), step(.135, vB.x)); col = mix(gum > .45 ? vec3(.62) : vec3(.02), col, smoothstep(.020, .024, vB.y)); } }
      if (slot == 5 && vB.y > 1.9) { col *= .86 + .2 * abs(sin(atan(vB.z, vB.x) * 4.)); rough_ = .4; }
      if (vB.y < .80 && vB.y > .5 && slot == 3) col *= mix(.55, 1., smoothstep(.0, .06, side));                  // between the legs
      if (!gl_FrontFacing) col *= vB.y > 1.42 ? .12 : slot == 2 && !sleeve ? .35 : .85;                                          // the inside of a collar, a hem or a mouth lies in shade
      diffuseColor.rgb = col; float ao = skyOpen(vW); occ = ambient(ao) * mix(.74, 1., smoothstep(-.9, .5, N.y)); occS = mix(.3, .9, ao); if (slot != 0) rough_ = mix(rough_, min(rough_, .42), uWet * .55);
      if (id > 2.) { float up_ = mix(.62, 1., smoothstep(-.6, .9, N.y)); occ = max(occ, .9 * up_); emi += col * vec3(1., .88, .70) * .20 * up_; rough_ = max(rough_, .3); }          // indoors, where the ground's lamps don't reach: lamps and daylight of the building`,
    fNormal: 'if (near_ > 0.) normal = normalize(normal + (viewMatrix * vec4(fold, 0.)).xyz * .55 * near_);',
    after: (s) => { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'figure(); vec3 objectNormal = fN;'); },
  });
}
function shadowMaterial() { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uBones = uBones; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${POSE}`).replace('#include <begin_vertex>', 'figure(); vec3 transformed = fP;'); }; m.customProgramCacheKey = () => 'people-shadow'; return m; }

export const pack = (hex) => parseInt(hex.slice(1), 16);
const LISTS = ['iPos', 'iMove', 'iBody', 'iTone', 'iTone2', 'iLook'];
class Crowd {
  constructor(scene, geo, mat, cap, shadow) {
    this.g = geo; this.n = 0; this.room(cap); geo.instanceCount = 0;
    const m = this.m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; scene.add(m);
    if (shadow) { m.castShadow = true; m.customDepthMaterial = shadow; m.onBeforeShadow = () => { geo.instanceCount = this.close; }; m.onAfterShadow = () => { geo.instanceCount = this.n - this.close; }; }
    this.close = 0;
  }
  // A crowd can be larger than the usual list. Only its changing attributes need more room.
  room(n) {
    if (this.cap) this.g.dispose(); this.cap = n;
    this.a = LISTS.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(k, a); return a; });
  }
  put(p) { if (this.n >= this.cap) return false; const o = this.n++ * 4; for (let k = 0; k < 6; k++) this.a[k].array.set(p.draw[k], o); return true; }
  end() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}

// On computers the people of person-harbour.js take over up to 70 m away, and these figures wear their colours beyond. A build with VITE_PEOPLE=old and the
// address with ?person=old keep the crowd from before, to compare.
const CAST = import.meta.env?.VITE_PEOPLE !== 'old';
export function peopleMode(phone, option, testSite = import.meta.env?.TEST_SITE) {
  if (phone) return testSite && (!option || option === 'light') ? 'light' : 'old';
  return option ? 'old' : 'desktop';
}
const NEAR = 11, SHADOW = 38;                            // metres
export class Figures {
  shownNew = 0;
  peopleMode = 'old';
  // most: how many people may be drawn in the near and the middle version
  constructor(scene, parts, people) { this.people = people; this.city = parts?.man?.id; this.phone = parts?.phone; this.camera = parts?.camera; this.canStream = parts?.canStreamPeople; this.renderer = parts?.renderer; this.most = [6, 34]; this.ready = import('./bodies.js').then(async ({ body, shaping, unpack }) => { await unpack(); await gently(T.work); uBones.value = tex(); const mat = material(), far = await gently(shaping(2)), close = await gently(shaping(0)), middle = await gently(shaping(1)); this.near = new Crowd(scene, close, mat, 8); this.mid = new Crowd(scene, middle, mat, 60); this.far = new Crowd(scene, far, mat, 260); this.cast = new Crowd(scene, far.clone(), mat, 60, shadowMaterial());
    if (!this.phone && new URLSearchParams(globalThis.location?.search).get('person') === 'new') {
      const { runner } = await import('./person.js');
      this.runner = await runner(scene, Crowd, POSE, uBones, shadowMaterial());
    }
    this.closeup = () => { if (this.close === Infinity) return; this.close = Infinity; scene.remove(this.near.m); this.near = new Crowd(scene, body(0), mat, 180); };
  }); this.close = NEAR; }        // closeup, for films: everybody in the best version, so that nobody changes during a shot
  // list: people sorted by their distance d, each with six groups of four numbers in p.draw. px: how many pixels a metre covers at one metre away
  draw(list, px, people = this.people) {
    const { near, mid, far, cast } = this; if (!cast) return; if (list.length > far.cap) far.room(Math.ceil(list.length * 1.25)); const small = 1.72 * px / 25; near.n = mid.n = far.n = cast.n = 0; let n = 0; for (const p of list) if (p.live && n < LIVE) own(p, n++); piece(uBones.value, rows.subarray(0, n * T.w * 4), T.w, n, 0, T.h);
    // Keep the old guest and the mobile and recovery paths independent of the desktop cast.
    if (CAST && people && this.city === 'vancouver' && !this.requested && this.canStream?.()) {
      this.requested = true;
      const mode = peopleMode(this.phone, new URLSearchParams(location.search).get('person'));
      if (mode !== 'old')
        import('./person-harbour.js').then(m => m.harbour(near.m.parent, this.renderer, mode === 'light', this.camera)).then(h => { this.harbour = h; })
          .catch(e => console.warn('Using the original crowd', e));
    }
    const replaced = this.harbour?.draw(list, people, small, this.most, NEAR);
    this.shownNew = replaced?.size || 0;
    this.peopleMode = this.harbour && !this.harbour.lib.closed ? (this.phone ? 'light' : 'desktop') : 'old';
    const guest = this.runner?.(list, small, NEAR, this.most);
    for (const p of list) { if (p === guest || replaced?.has(p)) continue; if (p.d < SHADOW) cast.put(p); if (!p.seen) continue; if (p.d < this.close && (near.n + (this.harbour?.near || 0) < this.most[0] || this.close > NEAR) && near.put(p)) continue; if (p.d < small && mid.n + (this.harbour?.mid || 0) < this.most[1]) mid.put(p); else far.put(p); }
    cast.close = cast.n; for (const c of [near, mid, far, cast]) c.end(); cast.g.instanceCount = 0;
  }
  // a row of the table for a movement at a moment of 0 to 1
  static row(clip, t) { return ROW[clip] + (t - Math.floor(t)) * FRAMES; }
}
