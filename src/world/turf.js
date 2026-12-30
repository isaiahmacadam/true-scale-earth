// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How a mown lawn looks, once for the ground and once for the blades that stand on it near the eye (lawn.js), so that both always
// agree: where it is worn down to the soil, where it is dry, mossy or full of clover, and how it ends at a path.
// Where the paths run, and where feet and roots wear the grass, comes from the fourth part of the leaf map (litter.js), drawn by lawn.js.
// Source: own design, after photos of the parks at English Bay. How much is worn, and how dry it gets in August, is a guess.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { Vector2, Vector3, Vector4 } from 'three';
import { layers } from './grime.js';

export const TURF_AT = { uQuarters: { value: false }, uTurfAt: { value: new Vector4(0, 0, 1, 0) }, uDry: { value: 0 }, uBloom: { value: new Vector3() }, uMist: { value: new Vector2(12, 26) } };      // uMist: from where to where flowers turn into a tint of the ground, because further off none are drawn one by one
// how dry the lawns are on a day of the year: green all winter and into July, straw in a dry August, green again with the rain of September
export const dryness = (day) => Math.max(0, 1 - Math.abs(day - 228) / 42) ** 1.2 * .58;

// what blooms in the lawns themselves on a day of the year: daisies, dandelions, white clover, each from 0 to 1. Daisies stand all over
// the lawns of English Bay in early May (photos in the forum of the UBC Botanical Garden, thread 90763). When each kind begins and
// ends, and how thickly it stands, is a guess from how these plants grow on this coast.
const span = (day, a, b, c, d) => Math.max(0, Math.min(1, (day - a) / (b - a), (d - day) / (d - c)));
export const lawnFlowers = (day) => [Math.max(span(day, 48, 92, 165, 205), .22 * span(day, 150, 190, 270, 318)), Math.max(span(day, 88, 108, 128, 150), .12 * span(day, 128, 150, 280, 310)), span(day, 150, 175, 235, 275)];

// a corner of a blade or a flower that is not there: out of the picture, before anything is worked out for it. Only where all corners of the piece agree
export const NONE = '{ gl_Position = vec4(2., 2., 2., 1.); return; }';
export const TURF = /* glsl */`uniform bool uQuarters; uniform vec4 uTurfAt; uniform float uDry; uniform vec3 uBloom; uniform vec2 uMist;
// how thickly daisies, dandelions and clover stand at p: they grow in colonies
vec3 colonies(vec2 p, vec4 g){ float a = hnoise(p * .19 + 70.) * .62 + hnoise(p * .83 + 17.) * .38, b = hnoise(p * .31 + 33.) * .6 + hnoise(p * 1.1 + 6.) * .4; return uBloom * vec3(smoothstep(.40, .74, a), smoothstep(.52, .84, b), g.w) * smoothstep(.35, .85, g.x); }
// x: metres onto the paving (below 0 on the grass; true near its edge, about 1.5 further away), y: how much of the paving near here is a park's path, z: worn by feet or roots. Nothing is known below a bridge or a terrace: its own paths would turn into the lawn under them
// Paving needs the measured distance and the strength of the map separately. Fading the distance towards -1.5 turns even a wide sidewalk into grass.
// Sixteen lawn samples in the low two bytes, then four from the right, four from above and the shared corner.
float quarter(ivec4 m, int x, int y){
  int bit = y == 4 ? 20 + x : x == 4 ? 16 + y : 4 * y + x;
  return float((m[bit >> 3] >> (bit & 7)) & 1);
}
float lawnAt(vec2 a){
  vec2 p = a / uTurfAt.z - .125, f = fract(p) * 4.;
  ivec4 m = ivec4(texelFetch(uLitter, ivec2(floor(p)) + ivec2(0, 5 * textureSize(uLitter, 0).x), 0) * 255. + .5);
  int x = int(f.x), y = int(f.y);
  return mix(mix(quarter(m, x, y), quarter(m, x + 1, y), fract(f.x)),
             mix(quarter(m, x, y + 1), quarter(m, x + 1, y + 1), fract(f.x)), fract(f.y));
}
// Trails are laid over the mapped ground. Ground, blades and flowers must use the same noise at their edges.
vec4 trailAt(vec2 p){
  vec2 a = (p - uLitterAt.xy) * uLitterAt.z + .5;
  if (mod(uLitterAt.w, 4.) < 1.5 || min(a.x, a.y) <= .01 || max(a.x, a.y) >= .99) return vec4(-4., 0., 0., 0.);
  vec4 w = textureLod(uLitter, vec2(a.x, (a.y + 2.) / ${layers}), 0.);
  w.x = w.x * 8. - 4.;
  return w;
}
float trailEdge(vec2 p, float d){
  return d + (hfbm(p * .55) - .5) * .8 + (hnoise(p * 2.9) - .5) * .4 + (hnoise(p * 11.) - .5) * .18;
}
float trailSoil(vec2 p, float d){
  return smoothstep(-1.1, 0., d) * smoothstep(.35, .6, hnoise(p * 3.3) * .6 + hnoise(p * 13.) * .4) * .8;
}
vec3 paths(vec2 p, out vec2 edge, out float grass){
  grass = 0.;
  edge = vec2(0.); vec2 a = (p - uTurfAt.xy) * uTurfAt.z + .5; float on_ = uTurfAt.w * (1. - smoothstep(.4, .5, max(abs(a.x - .5), abs(a.y - .5))));
  if (on_ <= 0.) return vec3(-1.5, 0., 0.);
  vec4 t = textureLod(uLitter, vec2(a.x, (clamp(a.y, .003, .997) + 3.) / ${layers}), 0.); if (t.a < .5) return vec3(-1.5, 0., 0.);
  edge = vec2((t.r - .5) * 1.8, on_);
  if (uQuarters && min(a.x, a.y) > .004 && max(a.x, a.y) < .996) {
    grass = lawnAt(a);
    float fine = (.5 - grass) * .25;
    // Within a quarter use its own edge. Further in, keep the gradual change in wear.
    float local = fine + min(0., edge.x + .125) * smoothstep(.5, 1., grass)
                       + max(0., edge.x - .125) * (1. - smoothstep(0., .5, grass));
    // Missing roots over sand, under a floor or on ground still loading do not mean a worn path.
    edge.x = mix(edge.x, local, smoothstep(0., .125, t.r));
  }
  return mix(vec3(-1.5, 0., 0.), vec3(edge.x, t.g, t.b), on_);
}
vec3 paths(vec2 p, out vec2 edge){ float grass; return paths(p, edge, grass); }
// A root needs lawn at all four surrounding samples. A missing map or a deck is never a lawn.
vec3 paths(vec2 p){
  vec2 edge; float grass; vec3 t = paths(p, edge, grass);
  if (!uQuarters || grass == 1.) {
    vec4 way = trailAt(p); float d = way.y > .875 ? -4. : way.x;      // beside a gravel greenway the lawn goes on
    // The edge wanders by at most .69 m. Keep roots off the trail and the bare patches on its shoulder.
    if (d > -1.8) {
      d = trailEdge(p, d);
      if (d > 0. || trailSoil(p, d) >= .4) return vec3(.9, 0., 0.);
    }
  }
  return uQuarters && grass < 1. ? vec3(.9, 0., 0.) : t;
}
float pavingAt(vec2 p){ vec2 edge; return paths(p, edge).x; }
// metres from where grass that creeps over the edge of a path ends; less than 0 on the grass
float tongue(vec2 p, vec3 t){ return t.x - .035 + (hnoise(p * 1.35 + 3.) - .5) * .36 + (hnoise(p * 6.1 + 8.) - .5) * .26 + (hnoise(p * 15.) - .5) * .10; }
// x: grass left, 0 on bare soil, y: how dry, z: how mossy, w: clover
vec4 turf(vec2 p, vec3 t){
  float a = hfbm(p * .21 + 40.), b = hnoise(p * 1.35 + 3.), c = hnoise(p * 6.1 + 8.), d = hnoise(p * .052 + 5.), rag = (b - .5) * .62 + (c - .5) * .34, off = max(-t.x, 0.);
  // feet keep to the side of a path, more in some places than in others, and a line of soil shows along every edge
  float beside = t.y * (.92 - off * 1.15) * smoothstep(.40, .82, a + (d - .5) * .6), line = .40 - off * 2.6, bald = max(max(beside, line), max(t.z * .92, smoothstep(.66, .80, a) * .70)) + rag;
  return vec4(1. - smoothstep(.44, .96, bald), clamp(smoothstep(.12, .72, bald) * .36 + smoothstep(.44, .76, a * .7 + (1. - d) * .35 + rag * .25) * (.14 + uDry * .8) + uDry * (.6 + .5 * a), 0., 1.), smoothstep(.46, .74, d * .55 + b * .22 + (1. - a) * .30) * (1. - uDry), smoothstep(.60, .68, hnoise(p * .37 + 61.) * .74 + b * .16 + c * .16)); }
// the colour of the grass at p: c is what its texture or a blade says, which is about vec3(.075, .120, .032) on average
vec3 turfHue(vec3 c, vec2 p, vec4 g){
  float l = dot(c, vec3(.3, .6, .1)) / .098; c = mix(vec3(l) * vec3(.059, .113, .021), c, .55) * mix(vec3(.88, .94, .86), vec3(1.16, 1.12, .96), hfbm(p * .33 + 21.) * .7 + hnoise(p * 2.3) * .3);
  c = mix(c, vec3(.215, .182, .088) * mix(.6, l, .7), g.y * .62); c = mix(c, vec3(.066, .084, .020) * mix(.7, l, .55), g.z * .55); return mix(c, vec3(.046, .108, .024) * mix(.65, l, .75), g.w * .55); }
// little things that lie about at p, longer than wide: x how much of the ground, y which one. each: how many of ten squares hold one, size: squares to a metre
vec2 bits(vec2 p, float size, float each, float slim){ vec2 q = p * size, i = floor(q); vec2 h = h22(i + 17.); float s = h21(i + 5.); if (s > each) return vec2(0.); float a = h.x * 6.283; vec2 o = fract(q) - .32 - .36 * h.yx; o = vec2(o.x * cos(a) + o.y * sin(a), o.y * cos(a) - o.x * sin(a)); return vec2(1. - smoothstep(.75, 1., length(o * vec2(3.2, 3.2 * slim))), fract(s * 91.7)); }
// bare, trodden soil: dark and damp in its hollows, paler where it is packed, with small stones, dry stalks and bits of old leaves
vec3 soil(vec2 p, float near_){ float n = vnoise(p * 3.1 + 2.) * .45 + vnoise(p * 13.) * .33 + vnoise(p * 47.) * .22, big = vnoise(p * .7 + 31.); vec3 c = mix(vec3(.052, .041, .029), vec3(.140, .120, .092), clamp(n * .95 + (big - .5) * .55, 0., 1.)) * mix(.92, 1.16, uDry);
  if (near_ > 0.) { vec2 i = floor(p * 58.); float s = h21(i), r = length(fract(p * 58.) - .5); c *= 1. + ((vnoise(p * 88.) - .5) * .5 + (vnoise(p * 190.) - .5) * .5) * near_; c = mix(c, vec3(.20, .185, .16) * (.35 + fract(s * 91.) * .9), step(.968, s) * smoothstep(.46, .30, r) * near_ * .8);
    vec2 stalk = bits(p, 15., .42, 9.), leaf = bits(p + 3.7, 11., .20, 2.2); c = mix(c, mix(vec3(.21, .172, .098), vec3(.115, .085, .050), stalk.y), stalk.x * near_ * .75); c = mix(c, mix(vec3(.105, .060, .026), vec3(.19, .125, .052), leaf.y), leaf.x * near_ * .8); } return c; }`;


// A path of asphalt in a park. on: metres in from its edge. Rolled smooth once, with the stones showing where feet and wheels wore the
// tar away, paler along the middle, dark where water stood last, with squares that were mended, cracks, and spots of old gum. Grit,
// needles and bits of leaf gather along its edges, and some lie everywhere.
export const TRODDEN = /* glsl */`
void trodden(vec2 p, float dist, float on, inout vec3 col, inout float r, inout vec2 lean){
  float l = dot(col, vec3(.3, .55, .15)), big = fbm(p * .23 + 9.), mid = vnoise(p * 1.9 + 4.), fine = vnoise(p * 6.7 + 12.), near_ = 1. - smoothstep(4., 20., dist), close_ = 1. - smoothstep(2., 8., dist), side_ = 1. - smoothstep(.05, .75, on + (mid - .5) * .5);
  col = mix(vec3(l) * vec3(1.08, 1., .89), col, .15) * mix(.70, 1.32, clamp(smoothstep(.15, 1.3, on) * .38 + big * .80 + (mid - .5) * .32 + (fine - .5) * .14, 0., 1.)); r = mix(r, .93, .7);
  // hollows that dry last are darker and a little smoother; in a dry summer none are left
  float damp = smoothstep(.50, .66, fbm(p * .41 + 70.) + (mid - .5) * .12) * (1. - smoothstep(.12, .5, uDry)); col *= 1. - .30 * damp; r = mix(r, .62, damp * .75);
  // mended squares, one every dozen metres or so, along the path and wholly on it: younger and darker, or old and pale, with a line of tar around them
  vec2 c = floor(p / 9.), h = h22(c + 3.), k = h22(c * 1.7 + 11.), at = (c + .3 + .4 * k) * 9., half_ = vec2(.35 + h.y * 1.0, .28 + k.y * .4); float line = 0.; vec2 far = abs(p - at);
  if (h.x > .45 && max(far.x, far.y) < 2.2) { vec2 way = vec2(pavingAt(at + vec2(.7, 0.)) - pavingAt(at - vec2(.7, 0.)), pavingAt(at + vec2(0., .7)) - pavingAt(at - vec2(0., .7))); if (pavingAt(at) > half_.y + .1 && length(way) > .1) {
    way = normalize(way); vec2 o = p - at; o = abs(vec2(way.y * o.x - way.x * o.y, dot(way, o))) - half_; float d = max(o.x, o.y) + (mid - .5) * .07 + (vnoise(p * 14.) - .5) * .02, w = max(length(dFdx(p)) + length(dFdy(p)), .004) * .6; col *= mix(1., h.y > .4 ? .72 : 1.2, smoothstep(w, -w, d)); line = (1. - smoothstep(.010, .010 + w * 1.5, abs(d))) * min(1., .02 / w); } }
  // cracks that wander: the middle line of a slow noise, pushed about by a quicker one; a finer net beside them where the edge gives way
  vec2 e = p + (vec2(vnoise(p * 2.3), vnoise(p * 2.3 + 30.)) - .5) * .34 + (vec2(vnoise(p * 9.), vnoise(p * 9. + 30.)) - .5) * .06; float net = vnoise(e * .27) - .5, web = vnoise(e * 1.7 + 80.) - .5, dot_ = max(length(dFdx(p)), length(dFdy(p))), w2 = max(.0045 / dot_, .75), gone = 1. - smoothstep(14., 45., dist);
  float crack = (1. - smoothstep(w2 * .6, w2 * 1.4, abs(net) / max(fwidth(net), 1e-6))) * smoothstep(.46, .60, vnoise(p * .21 + 20.)) * min(1., .012 / dot_) * gone, craze = (1. - smoothstep(w2 * .5, w2 * 1.2, abs(web) / max(fwidth(web), 1e-6))) * smoothstep(.58, .72, vnoise(p * .33 + 51.) * .8 + side_ * .22) * min(1., .008 / dot_) * gone;
  col *= 1. - .62 * max(max(line, crack), craze * .7); col = mix(col, vec3(.050, .070, .022), max(crack, craze) * smoothstep(.5, .7, vnoise(p * 2.9 + 8.)) * side_ * .8);      // moss in them
  float gum = h21(floor(p * 4.3) + 7.); if (gum > .90) { vec2 o = fract(p * 4.3) - .3 - .4 * h22(floor(p * 4.3)); col *= 1. - .28 * smoothstep(.09, .05, length(o)) * near_; }
  if (near_ > 0.) {      // small stones, light and dark, in three sizes; the smallest only at one's feet
    vec2 q = p * 74.; q += vec2(vnoise(q * .7), vnoise(q * .7 + 9.)) * .8; float s1 = h21(floor(q)), e1 = length(fract(q) - .5), g = vnoise(p * 105.), f = vnoise(p * 230. + 5.);
    col *= 1. + ((g - .5) * .42 + (f - .5) * .34 * close_) * near_; col = mix(col, col * mix(.45, 2.1, s1 * s1), smoothstep(.52, .30, e1) * step(.42, fract(s1 * 7.3)) * .75 * close_); lean += (vec2(g, f) - .5) * .22 * close_;
    // grit washed to the edges, needles and bits of leaf
    float grit = side_ * smoothstep(.35, .75, mid * .6 + fine * .4); col = mix(col, soil(p, near_) * 1.25, grit * .55 * near_); vec2 twig = bits(p + 9.1, 9., .06 + .40 * side_, 8.), leaf = bits(p + 1.3, 9.5, .035 + .24 * side_, 2.3);
    col = mix(col, mix(vec3(.075, .050, .030), vec3(.17, .125, .070), twig.y), twig.x * near_ * .85); col = mix(col, mix(vec3(.105, .056, .022), vec3(.215, .140, .055), leaf.y), leaf.x * near_ * .85); r = mix(r, .95, max(twig.x, leaf.x) * near_); }
}
// soil and grass that creep over the edge of paving from the lawn beside it, as far as a hand is long. much: 1 on a path in a park, less beside a sidewalk that is kept neat
vec3 overgrown(vec2 p, float dist, vec3 t, vec3 col, float much, vec3 grass){
  float in_ = mix(t.x + .05, tongue(p, t), much), near_ = 1. - smoothstep(4., 18., dist);
  col = mix(col, col * vec3(.80, .74, .62), smoothstep(.75 * much, .1, in_ + (vnoise(p * 2.7) - .5) * .5) * .45); float bare = smoothstep(.22 * much, .02, in_ + (vnoise(p * 21.) - .5) * .12); if (bare > 0.) col = mix(col, soil(p, near_), bare);
  float tuft = smoothstep(.03, -.05, in_ + (vnoise(p * 19.) - .5) * .20); return tuft > 0. ? mix(col, turfHue(grass * vec3(1.05, 1., .84), p, vec4(1., .32, .3, 0.)) * .94, tuft * .94) : col;
}`;
