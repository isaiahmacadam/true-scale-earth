// Shop fronts in the city: their material with the rooms behind the glass, and their fine parts and signs, which exist only close by.
// The shapes come from src/city/shopfronts.js, through the tile worker.
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { GLASS } from '../core/glass.js';
import { SURFACES } from '../core/surfaces.js';
import { handOver, shadeNear } from './small.js';
import { LOC, TYPES, hours } from '../city/shopfronts.js';

const f = (n) => (Number.isInteger(n) ? n + '.' : String(n)), layer = (n) => f(SURFACES.findIndex(([s]) => s === n)), hour = { value: 12 };
// what stands in the room: 0 tables, 1 a counter, 2 clothes, 3 shelves, 4 chairs and mirrors, 5 a bar, 6 desks, 7 furniture and large things, 8 dark
const ROOM = { cafe: 1, food: 0, quick: 1, bar: 5, sweets: 1, fashion: 2, shoes: 3, beauty: 3, salon: 4, optical: 3, jewel: 3, grocery: 3, conv: 3, pharmacy: 3, liquor: 3, smoke: 6, phone: 6, bank: 6, home: 7, sport: 2, books: 3, gifts: 3, flowers: 3, clinic: 6, gym: 7, club: 8, service: 6, office: 6, car: 6, gallery: 7, vacant: 8 };

const PARS = /* glsl */`
varying vec4 vL; flat varying vec4 vK; varying vec3 vC; vec3 gN; uniform float uHour;
const vec2 OPEN[${TYPES.length}] = vec2[](${TYPES.map((_, i) => `vec2(${hours(i).map(f).join(',')})`).join(',')});
const int ROOM[${TYPES.length}] = int[](${TYPES.map((t) => ROOM[t]).join(',')});
float isOpen(int t){ float h = uHour; vec2 o = OPEN[t]; return max(step(o.x, h) * step(h, o.y), step(h + 24., o.y)); }
float box2(vec2 p, vec2 a, vec2 b, float w){ vec2 s = smoothstep(a - w, a + w, p) - smoothstep(b - w, b + w, p); return clamp(s.x, 0., 1.) * clamp(s.y, 0., 1.); }
float disc(vec2 p, vec2 c, vec2 r){ return 1. - smoothstep(.92, 1.06, length((p - c) / r)); }
vec3 hue(float h){ return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
vec3 cloth_(float h){ vec3 c = mix(vec3(.5), hue(h * 7.3), .35 + .3 * h11(h * 91.)); return c * mix(.12, .8, h11(h * 53.)); }
// things in front of the back wall, drawn on upright planes at three depths, so that they move against each other as you pass
vec4 stand(int g, int row, vec2 q, float W, float s, float w){
  vec4 o = vec4(0.); if (q.x < .1 || q.x > W - .1) return o;
  if (row == 0) {                                      // in the window
    if (g == 2) { float c = 1.25, i = floor(q.x / c), k = h21(vec2(i, s)); vec2 p = vec2(mod(q.x, c) - c * .5, q.y - .12); if (k < .8) { vec3 a = cloth_(k + s * .013), b = cloth_(k * 3.1 + .2); float legs = max(box2(p, vec2(-.13, .05), vec2(-.02, .9), w), box2(p, vec2(.02, .05), vec2(.13, .9), w)), body = max(disc(p, vec2(0., 1.16), vec2(.19, .36)), box2(p, vec2(-.21, 1.0), vec2(.21, 1.42), .03)), skirt = k < .4 ? disc(p, vec2(0., .82), vec2(.27, .36)) : 0.; o = vec4(b, legs); o = mix(o, vec4(a, 1.), max(body, skirt)); o = mix(o, vec4(vec3(.62), 1.), disc(p, vec2(0., 1.66), vec2(.085, .12))); } }
    else if (g == 3) { float c = .62, i = floor(q.x / c), k = h21(vec2(i, s + 3.)); vec2 p = vec2(mod(q.x, c) - c * .5, q.y); float h = .35 + .35 * h11(s * 3.); o = vec4(vec3(.5, .46, .4), box2(q, vec2(.1, 0.), vec2(W - .1, h), w)); float sz = .1 + .12 * k; o = mix(o, vec4(cloth_(k), 1.), max(box2(p, vec2(-sz, h), vec2(sz, h + .12 + .3 * h11(k * 9.)), w), 0.)); }
    else if (g == 0 || g == 1) { float c = 1.7, i = floor(q.x / c), k = h21(vec2(i, s)); vec2 p = vec2(mod(q.x, c) - c * .5, q.y); if (k < .75) { vec3 a = mix(vec3(.30, .19, .11), vec3(.42, .30, .2), h11(s)); float t = max(box2(p, vec2(-.38, .71), vec2(.38, .76), w), box2(p, vec2(-.03, 0.), vec2(.03, .72), w)), ch = 0.; for (int e = -1; e <= 1; e += 2) { vec2 r = vec2(p.x * float(e), p.y); ch = max(ch, max(box2(r, vec2(.42, .43), vec2(.78, .48), w), max(box2(r, vec2(.74, .43), vec2(.78, .88), w), box2(r, vec2(.44, 0.), vec2(.47, .45), w)))); } o = vec4(a, max(t, ch)); o = mix(o, vec4(.75, .72, .66, 1.), box2(p, vec2(-.05, .76), vec2(.05, .86), w)); } }
    else if (g == 6) { o = vec4(.2, .3, .16, 1.) * disc(q, vec2(.7, .95), vec2(.32, .42)); o = mix(o, vec4(.7, .68, .64, 1.), box2(q, vec2(.52, 0.), vec2(.88, .55), w)); }
    else if (g == 7) { float c = 2.3, i = floor(q.x / c), k = h21(vec2(i, s)); vec2 p = vec2(mod(q.x, c) - c * .5, q.y); o = vec4(cloth_(k), max(box2(p, vec2(-.85, .14), vec2(.85, .46), .03), max(box2(p, vec2(-.85, .4), vec2(.85, .8), .04), max(disc(p, vec2(-.85, .45), vec2(.14, .2)), disc(p, vec2(.85, .45), vec2(.14, .2)))))); }
  } else if (row == 1) {                               // in the middle of the room
    if (g == 2) { float bar = box2(q, vec2(.3, 1.48), vec2(W - .3, 1.51), w); float i = floor(q.x / .075), k = h21(vec2(i, s + 5.)); float hang = step(.18, fract(q.x / 2.1)) * step(q.y, 1.46) * step(1.46 - .55 - .5 * h11(floor(q.x / 2.1) + s), q.y); o = vec4(mix(cloth_(k), cloth_(floor(q.x / .5) + s), .5), hang); o = mix(o, vec4(.6, .6, .6, 1.), bar); }
    else if (g == 3) { vec2 id = floor(q / vec2(.24, .36)), e = fract(q / vec2(.24, .36)); float k = h21(id + s), a = step(q.y, 1.44) * step(.12, fract(q.x / 3.1)); o = vec4(mix(vec3(.6, .58, .54), cloth_(k) * 1.5, step(.08, e.x) * step(e.x, .92) * step(.08, e.y) * step(e.y, .4 + .5 * k)), a); }
    else if (g == 1) { float L = W * .72; vec2 p = vec2(q.x - W * .2 * h11(s), q.y); o = vec4(mix(vec3(.24, .15, .09), vec3(.62, .60, .56), step(.6, h11(s * 5.))), box2(p, vec2(.2, 0.), vec2(L, 1.04), w)); float d = box2(p, vec2(.3, .72), vec2(L * .6, 1.3), w); vec2 id = floor(p / vec2(.16, .19)); o = mix(o, vec4(mix(vec3(.85, .72, .5), vec3(.5, .28, .12), h21(id + s)) * (.5 + step(.3, fract(p.y / .19)) * .9), 1.), d); o = mix(o, vec4(.55, .56, .57, 1.), box2(p, vec2(L * .72, 1.04), vec2(L * .72 + .7, 1.48), w)); }
    else if (g == 0) { float c = 1.9, i = floor(q.x / c); vec2 p = vec2(mod(q.x + .7, c) - c * .5, q.y); o = vec4(.22, .14, .09, max(box2(p, vec2(-.6, .71), vec2(.6, .76), w), max(box2(p, vec2(-.62, 0.), vec2(-.55, .95), w), box2(p, vec2(.55, 0.), vec2(.62, .95), w)))); }
    else if (g == 4) { float c = 1.6; vec2 p = vec2(mod(q.x, c) - c * .5, q.y); o = vec4(vec3(.06), max(box2(p, vec2(-.3, .48), vec2(.3, .62), .03), max(box2(p, vec2(-.27, .6), vec2(.27, 1.15), .04), box2(p, vec2(-.04, 0.), vec2(.04, .5), w)))); }
    else if (g == 5) { o = vec4(.16, .09, .05, box2(q, vec2(.2, 0.), vec2(W * .8, 1.1), w)); vec2 p = vec2(mod(q.x, .75) - .37, q.y); if (q.x < W * .8) o = mix(o, vec4(.04, .04, .045, 1.), max(box2(p, vec2(-.17, .72), vec2(.17, .8), w), max(box2(p, vec2(-.15, 0.), vec2(-.12, .74), w), box2(p, vec2(.12, 0.), vec2(.15, .74), w)))); }
    else if (g == 6) { o = vec4(.55, .52, .48, box2(q, vec2(W * .2, 0.), vec2(W * .75, 1.0), w)); vec2 p = vec2(mod(q.x, 1.5) - .75, q.y); if (q.x > W * .2 && q.x < W * .75) o = mix(o, vec4(.1, .13, .16, 1.), box2(p, vec2(-.27, 1.05), vec2(.27, 1.4), w)); }
    else if (g == 7) { vec2 p = vec2(mod(q.x, 2.8) - 1.4, q.y); o = vec4(.5, .36, .22, max(box2(p, vec2(-.8, .7), vec2(.8, .75), w), max(box2(p, vec2(-.76, 0.), vec2(-.7, .7), w), box2(p, vec2(.7, 0.), vec2(.76, .7), w)))); o = mix(o, vec4(.86, .8, .66, 1.), disc(p, vec2(.4, 1.15), vec2(.17, .15))); }
  }
  return o;
}
vec3 inside_(vec3 rd, vec2 p, float W, float H, int g, float s, float light, vec3 warm){
  float D = g == 3 || g == 2 ? 8. : 6., w = .006 + fwidth(p.x) * .7; vec3 inv = 1. / (abs(rd) + 1e-4), hit = vec3(((rd.x > 0. ? W - p.x : p.x)) * inv.x, ((rd.y > 0. ? H - p.y : p.y)) * inv.y, D * inv.z); float tm = min(hit.x, min(hit.y, hit.z)); vec3 h = vec3(p, 0.) + rd * tm;
  float tone_ = h11(s * 3.7); vec3 wall = g == 5 || g == 8 ? vec3(.10, .07, .07) : mix(vec3(.72, .70, .66), mix(vec3(.38, .48, .48), vec3(.62, .44, .32), h11(s * 7.1)), step(.55, tone_)), c = wall; float self = 0.;
  if (tm == hit.y) { if (rd.y > 0.) { vec2 l = abs(fract(h.xz / vec2(1.7, 2.2)) - .5); c = g == 5 || g == 8 ? vec3(.05) : vec3(.55); self = (1. - smoothstep(.05, .08, g == 3 || g == 6 ? l.x : length(l * vec2(1.7, 2.2)) * .7)) * (g == 3 || g == 6 ? step(l.y, .38) : 1.); } else { vec2 b = h.xz * vec2(7., .8); c = h11(s * 9.3) < .5 ? mix(vec3(.30, .19, .11), vec3(.40, .27, .16), h21(floor(b + vec2(0., floor(b.x) * .37)))) : vec3(.36, .35, .34) * (1. - .2 * step(.96, max(fract(h.x / .6), fract(h.z / .6)))); } }
  else { vec2 q = vec2(tm == hit.z ? h.x : h.z, h.y);
    if (g == 3 || g == 2) { vec2 z = g == 3 ? vec2(.2, .38) : vec2(.09, 1.05), id = floor(q / z), e = fract(q / z); float k = h21(id + s * 1.7); vec3 item = g == 3 ? cloth_(k) * 1.6 : cloth_(k * .4 + floor(q.x / .8)); c = mix(wall * (g == 3 ? step(.07, e.y) : 1.), item, step(.06, e.x) * step(e.x, .94) * step(.08, e.y) * step(e.y, .45 + .45 * k) * step(q.y, 2.2) * step(.12, k)); }
    else if (g == 5) { vec2 z = vec2(.09, .4), id = floor(q / z), e = fract(q / z); float k = h21(id + s), a = step(1.1, q.y) * step(q.y, 2.3); c = mix(c, hue(k) * vec3(.9, .6, .3) * .8, a * box2(e, vec2(.18, .05), vec2(.82, .45 + .3 * k), .06)); self = a * step(e.y, .05) * .5; }
    else if (g == 1 && tm == hit.z) { float b = box2(q, vec2(W * .18, 1.95), vec2(W * .82, 2.6), w); vec2 id = floor(q / vec2(.5, .09)); c = mix(c, vec3(.03) + .5 * step(.35, fract(q.y / .09)) * step(fract(q.x / .5), .3 + .6 * h21(id)) , b); }
    else if (g == 4 && tm == hit.z) { vec2 r = vec2(mod(q.x, 1.6) - .8, q.y); c = mix(c, vec3(.75, .8, .82), box2(r, vec2(-.4, .9), vec2(.4, 2.1), w)); self = box2(r, vec2(-.46, .85), vec2(.46, 2.15), w) * (1. - box2(r, vec2(-.41, .9), vec2(.41, 2.1), w)) * .4; }
    else if (tm == hit.z) { vec2 r = vec2(mod(q.x, 2.4) - 1.2, q.y); float k = h21(vec2(floor(q.x / 2.4), s)); c = mix(c, mix(hue(k), vec3(.8), .4) * .55 * (.6 + .4 * vnoise(q * 4. + s)), box2(r, vec2(-.55, 1.1), vec2(.55, 1.1 + .5 + .5 * k), w)); } }
  float t = tm; for (int row = 1; row >= 0; row--) { float z = row == 0 ? .55 : g == 3 ? 3. : 2.6, u = z * inv.z; if (u < tm) { vec4 o = stand(g, row, (vec3(p, 0.) + rd * u).xy, W, s, w * (1. + z * .3)); c = mix(c, o.rgb, o.a); self *= 1. - o.a; if (o.a > .5) t = u; } }
  if (g == 0 || g == 1 || g == 5) { float u = 1.7 * inv.z; if (u < t) { vec2 q = (vec3(p, 0.) + rd * u).xy; vec2 r = vec2(mod(q.x, 1.5) - .75, q.y - H + .75); c = mix(c, vec3(.05), box2(r, vec2(-.008, .1), vec2(.008, 1.), w)); float b = disc(r, vec2(0., 0.), vec2(.15, .12)); c = mix(c, vec3(.9, .7, .45), b); self = max(self, b * .8); } }      // lamps on cords
  float fall = exp(-t * .14); return (c * (.62 + .38 * smoothstep(0., H, p.y + rd.y * t)) * fall + self * 4.5) * warm * light;
}
`;
const COLOR = /* glsl */`
int mt = int(vK.x + .5), ty = int(vK.z + .5), room_ = ROOM[ty]; float seed = vK.y, dist = length(vW - cameraPosition), open_ = isOpen(ty); vec3 col = pow(vC, vec3(2.2)), T = normalize(vec3(N.z, 0., -N.x) + 1e-6); gN = N; float ao = skyOpen(vW + N * 3.); vec2 q = vec2(dot(vW, T), vW.y), w = fwidth(q) + 1e-4;
occ = ambient(ao); occS = mix(.4, 1., ao); rough_ = .5; float bright = mix(1., .72, uWet * .6) * mix(1., .5, uNight);      // painted colours keep their strength right under a street lamp
if (mt == 0) { col *= mix(.93, 1.05, vnoise(q * 3.)); rough_ = .42; }
else if (mt == 1) {
  vec3 vd = normalize(vW - cameraPosition), rd = vec3(dot(vd, T), vd.y, -dot(vd, N)); float night = uNight, light = open_ > .5 ? mix(.15, .95, night) : mix(.035, .07, night), h = h11(seed * 19.3); vec3 warm = room_ == 3 || room_ == 6 || room_ == 7 ? mix(vec3(1., .74, .46), vec3(1., .90, .74), h) : room_ == 5 || room_ == 8 ? vec3(1., .46, .20) : mix(vec3(1., .54, .22), vec3(1., .68, .38), h); if (room_ == 5 || room_ == 8) light *= .7;
  float far_ = smoothstep(60., 170., dist), W = vL.z, H = vL.w * .86; vec3 avg = warm * light * vec3(.30, .27, .24), in_ = avg; if (far_ < 1.) in_ = mix(inside_(normalize(vec3(rd.xy, max(rd.z, .03))), vL.xy, W, H, room_, seed, light, warm), avg, far_);
  float milk = vC.r < .6 ? 1. : 0.; in_ = mix(in_, avg * 1.3 + .02, milk * .88); emi = in_ * (milk > .5 ? 1. : .92); col = vec3(.12 * milk); rough_ = mix(.05, .35, milk); metal_ = .1 * (1. - milk); vec2 pane = (vec2(h11(seed * 31. + floor(vL.x / 1.6)), h11(seed * 47. + floor(vL.x / 1.6))) - .5) * .014; vec3 M = normalize(N + T * pane.x + vec3(0., pane.y, 0.)), R = reflect(vd, M);
  float F = (.055 + .945 * pow(1. - clamp(-dot(vd, M), 0., 1.), 5.)) * (1. - milk * .7); vec3 seen = uLevel < .5 || dist > 150. ? roughMirror(vW, R, ao, 0.) : cityMirror(vW + N * 5., R, .004 + milk * .05, 20, 0); emi = emi * (1. - F) + seen * F; occS = 0.; gloss = 1. + .6 * (1. - milk); occ = .5;
}
else if (mt == 2) { float n = floor(vL.x / .19), odd = mod(vK.y, 2.); if (odd > .5) col = mix(col, vec3(.72, .70, .64), step(.5, fract(n * .5))); col *= mix(.92, 1.04, vnoise(q * vec2(9., 2.))); rough_ = .95; bright = mix(1., .6, uWet); emi = col * uNight * open_ * (gl_FrontFacing && N.y > .1 ? .0 : .10); }
else if (mt == 3) { float g = vnoise(vec2(vL.x * 3., vL.y * 40.)) * .5 + vnoise(vec2(vL.x * 9., vL.y * 130.)) * .5; col *= mix(.72, 1.18, g); rough_ = .62; }
else if (mt == 4) { emi = col * uNight * 5.; }
else if (mt == 5) { vec2 s = (abs(N.y) > .5 ? vec2(vW.x, vW.z) : q) / vec2(.15, .15), e = abs(fract(s) - .5) * 2.; float a = max(fwidth(s.x), fwidth(s.y)); col *= mix(.86, 1.08, h21(floor(s))) * (1. - .4 * smoothstep(.93 - a, .97, max(e.x, e.y)) * (1. - smoothstep(.2, .7, a))); rough_ = .22; }
else if (mt == 6) { vec2 s = vL.xy / vec2(.92, 1.4), e = fract(s); if (vC.r > .95 && vL.w > 1.) { col = mix(vec3(.36, .27, .18), vec3(.44, .34, .23), h21(floor(s))) * mix(.9, 1.06, vnoise(vL.xy * 7.)) * (1. - .35 * step(e.x, .02) - .2 * step(e.y, .012)); rough_ = .30; } else { float line = step(.4, fract(vL.y / .045)) * step(fract(vL.x * 1.3), .72); col *= 1. - .55 * line * step(dist, 25.); } }
else if (mt == 7) { metal_ = .35; rough_ = .35; }
else if (mt == 8) { vec2 s = vL.xy / vec2(.11, .10), id = floor(s), e = fract(s) - .5; float k = h21(id + seed), bin = h21(vec2(floor(vL.x / .5), seed)); bool fl = vC.r > .5; vec3 c = fl ? mix(hue(.42 * bin - .2 + k * .1), vec3(.95, .9, .85), .3 * h11(k * 7.)) * .75 : mix(vec3(.45, .06, .03), mix(vec3(.62, .32, .03), vec3(.16, .32, .05), step(.5, bin)), step(.33, bin)) * mix(.8, 1.2, k); float r = length(e); col = mix(fl ? vec3(.05, .13, .03) : vec3(.05, .04, .03), c, smoothstep(.52, .40, r)); gN = normalize(N + T * e.x * .9 + vec3(0., e.y * .9, 0.)); rough_ = fl ? .8 : .45; }
if (mt != 1) { col *= bright; rough_ = mix(rough_, .3, uWet * .5 * step(.5, N.y)); if (mt != 4 && mt != 2 && open_ > .5) emi += col * uNight * vec3(1., .78, .5) * .10; }
diffuseColor.rgb = col; rough_ = clamp(rough_, .04, 1.);
`;

export function shopMaterial() {
  return patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
    key: 'shops', shadowAt: 'vW + N * 1.8', uniforms: { uHour: hour },
    vPars: 'attribute vec4 loc; attribute vec4 kind; attribute vec4 tint; varying vec4 vL; flat varying vec4 vK; varying vec3 vC; ',
    vMain: `vL = loc / ${LOC}.; vK = kind; vC = tint.rgb / 255.;`, fPars: GLASS + PARS, fColor: COLOR, fNormal: 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
  });
}

// --- signs: every text near you is written once into one picture per tile, drawn by the browser when you come close
const FONTS = ['700 {}px Figtree, Arial, sans-serif', '800 {}px Figtree, Arial, sans-serif', '600 {}px "Barlow Condensed", "Arial Narrow", sans-serif', 'italic 700 {}px Georgia, "Times New Roman", serif', '700 {}px Georgia, "Times New Roman", serif', 'small-caps 700 {}px Georgia, "Times New Roman", serif', '500 {}px Figtree, Arial, sans-serif'], LINE = 72, WIDE = 2048;
function textMaterial(map) {
  return patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), {
    key: 'shoptext', shadowAt: 'vW + N * 1.8', uniforms: { uHour: hour, uText: { value: map } }, vPars: 'attribute vec3 at2; attribute vec4 ink; varying vec3 vT; varying vec4 vI;', vMain: 'vT = at2; vI = ink;', fPars: `varying vec3 vT; varying vec4 vI; uniform sampler2D uText; uniform float uHour; const vec2 OPEN[${TYPES.length}] = vec2[](${TYPES.map((_, i) => `vec2(${hours(i).map(f).join(',')})`).join(',')});`,
    fColor: `float a_ = texture(uText, vT.xy).a, e_ = fwidth(a_) * .7 + .04; a_ = smoothstep(.5 - e_, .5 + e_, a_); vec2 o_ = OPEN[int(vT.z + .5)]; float on_ = max(step(o_.x, uHour) * step(uHour, o_.y), step(uHour + 24., o_.y)); vec3 c_ = pow(vI.rgb / 255., vec3(2.2)); float g_ = vI.a; if (g_ > 1.5) { a_ *= mix(.35, 1., on_); emi = c_ * on_ * 2.2; } else emi = c_ * uNight * (g_ > .5 ? mix(.25, 1.7, on_) : .12); if (a_ < .02) discard; diffuseColor = vec4(c_, a_); float ao = skyOpen(vW + N * 3.); occ = ambient(ao); occS = ao;`,
  });
}
function signs(text) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), slots = new Map(); let x = 2, y = 0; cv.width = WIDE; cv.height = 16;
  const place = (t) => { const k = t.font + t.say; let s = slots.get(k); if (s) return s; g.font = FONTS[t.font].replace('{}', LINE * .74); const w = Math.min(WIDE - 8, Math.ceil(g.measureText(t.say).width) + 8); if (x + w > WIDE - 2) { x = 2; y += LINE; } slots.set(k, s = { t, x, y, w }); x += w + 4; return s; };
  const at = text.map(place), h = Math.min(4096, 2 ** Math.ceil(Math.log2(y + LINE))); cv.height = h; g.fillStyle = '#fff'; g.textBaseline = 'middle'; for (const s of slots.values()) { g.font = FONTS[s.t.font].replace('{}', LINE * .74); g.fillText(s.t.say, s.x + 4, s.y + LINE * .52, s.w - 8); }
  const map = new THREE.CanvasTexture(cv); map.anisotropy = 8; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.onUpdate = () => { cv.width = cv.height = 1; map.onUpdate = null; };
  const n = text.length, pos = new Float32Array(n * 12), uv = new Float32Array(n * 12), ink = new Uint8Array(n * 16), nor = new Float32Array(n * 12), idx = new Uint16Array(n * 6), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  text.forEach((t, i) => {
    // the written width decides how much of the reserved place is used, so that letters keep their proportions
    const s = at[i], P = [0, 1, 2, 3].map((k) => new THREE.Vector3(...t.at.slice(k * 3, k * 3 + 3))), m = P[0].distanceTo(P[3]) * s.w / LINE / P[0].distanceTo(P[1]), mid = (a, b, e) => a.clone().lerp(b, e), e = Math.abs(1 - (m < 1 ? m : 1 / m)) / 2;
    const q = m < 1 ? [mid(P[0], P[1], e), mid(P[0], P[1], 1 - e), mid(P[3], P[2], 1 - e), mid(P[3], P[2], e)] : [mid(P[0], P[3], e), mid(P[1], P[2], e), mid(P[1], P[2], 1 - e), mid(P[0], P[3], 1 - e)];
    c.crossVectors(a.subVectors(q[1], q[0]), b.subVectors(q[3], q[0])).normalize(); q.forEach((p, j) => { p.toArray(pos, i * 12 + j * 3); c.toArray(nor, i * 12 + j * 3); uv.set([(s.x + (j === 1 || j === 2 ? s.w : 0)) / WIDE, 1 - (s.y + (j < 2 ? LINE : 0)) / h, t.type], i * 12 + j * 3); ink.set([...t.col, t.glow], i * 16 + j * 4); }); idx.set([0, 1, 2, 0, 2, 3].map((e) => e + i * 4), i * 6);
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('at2', new THREE.BufferAttribute(uv, 3)); geo.setAttribute('ink', new THREE.BufferAttribute(ink, 4)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, textMaterial(map)); mesh.userData.map = map; mesh.renderOrder = 2; return mesh;
}

const shopGeometry = (d) => { const g = new THREE.BufferGeometry(); for (const [k, a, n, norm] of [['position', d.pos, d.mid ? 4 : 3], ['normal', d.nor, 4, true], ['loc', d.loc, 4], ['kind', d.kind, 4], ['tint', d.tint, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return d.mid ? handOver(g) : g; };      // the fine parts stay readable: a room you can walk into opens the front it lies behind
// the shells or the fine parts of a tile, in their place
export function shopMesh(d, mat, at) { const m = new THREE.Mesh(shopGeometry(d), mat); m.position.set(at[0], 0, -at[1]); if (d.mid) { m.position.x += d.mid[0]; m.position.y += d.mid[1]; m.position.z += d.mid[2]; m.scale.setScalar(d.step); } m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = m.receiveShadow = true; return m; }

// Keeps the shells of the tiles within SHELLS metres, further off a plain wall with its windows stands in for them. The tiles around
// you have shells, fine parts and signs together instead. What is no longer needed goes when its successor is there, so no front is ever missing.
export const SHELLS = 700;
export class Shops {
  constructor(city) { this.city = city; this.reach = 1; this.at = [1e9, 0, 0]; this.version = -1; city.onDetail = (id, mesh, what) => this.arrive(id, mesh, what); }
  update(x, y, z, h) {      // where the eyes are, and the time of day
    hour.value = h; if (Math.hypot(x - this.at[0], y - this.at[1], z - this.at[2]) < 6 && this.version === this.city.version) return; this.at = [x, y, z]; this.version = this.city.version;
    for (const t of this.city.tiles.values()) {
      if (!t.shops?.length) continue; let d = 1e9; for (const s of t.shops) d = Math.min(d, Math.hypot(s.x - x, s.y - y, s.z - z)); const near = 130 * this.reach, fine = Array.isArray(t.fine);
      t.want = d < near + 45 * fine ? 'fine' : d < SHELLS + 80 * (fine || Array.isArray(t.shell)) ? 'shell' : null;
      if (!t.want) { this.drop(t, 'fine'); this.drop(t, 'shell'); } else if (!t[t.want]) { t[t.want] = 'asked'; t.worker.postMessage({ fronts: t.id, what: t.want }); } else if (t.want === 'shell' && Array.isArray(t.shell)) this.drop(t, 'fine');
    }
  }
  drop(t, k) { if (!Array.isArray(t[k])) return; for (const m of t[k]) { t.group.remove(m); m.geometry.dispose(); if (m.userData.map) { m.userData.map.dispose(); m.material.dispose(); } } t[k] = null; }
  arrive(id, d, what) {
    const t = this.city.tiles.get(id); if (!t || t[what] !== 'asked') return; if (t.want !== what) { t[what] = null; return; } const a = shopMesh(d, this.city.mats.shops, t.at); t[what] = [a];
    if (what === 'shell') shadeNear(a); else { const b = signs(d.text); b.receiveShadow = true; b.position.set(t.at[0], 0, -t.at[1]); b.matrixAutoUpdate = false; b.updateMatrix(); t.fine.push(b); }
    for (const m of t[what]) { t.group.add(m); m.updateMatrixWorld(true); } this.drop(t, what === 'shell' ? 'fine' : 'shell');
  }
}
