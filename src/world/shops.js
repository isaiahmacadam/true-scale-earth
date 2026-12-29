// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Shop fronts in the city: their material with the rooms behind the glass, and their fine parts and signs, which exist only close by.
// The shapes come from src/city/shopfronts.js, through the tile worker.
import * as THREE from 'three';
import { patch } from '../core/shared.js'; import { ALWAYS } from '../city/shopfronts.js';
import { GLASS } from '../core/glass.js';
import { SURFACES } from '../core/surfaces.js';
import { handOver, shadeNear } from './small.js';
import { LOC, TYPES, hours, isShop } from '../city/shopfronts.js'; import { SEEN } from '../city/entries.js';

export const f = (n) => (Number.isInteger(n) ? n + '.' : String(n)), hour = { value: 12 }; const layer = (n) => f(SURFACES.findIndex(([s]) => s === n));
// what stands in the room: 0 tables, 1 a counter, 2 clothes, 3 shelves, 4 chairs and mirrors, 5 a bar, 6 desks, 7 furniture and large things, 8 dark, 9 cars, 10 a lobby
const ROOM = { cafe: 1, food: 0, quick: 1, bar: 5, sweets: 1, fashion: 2, shoes: 3, beauty: 3, salon: 4, optical: 3, jewel: 3, grocery: 3, conv: 3, pharmacy: 3, liquor: 3, smoke: 6, phone: 6, bank: 6, home: 7, sport: 2, books: 3, gifts: 3, flowers: 3, clinic: 6, gym: 7, club: 8, service: 6, office: 6, car: 9, gallery: 7, vacant: 8, lobby: 10, hotel: 10, home: 10, backdoor: 8, garage: 8 };

// what lies on the shelves: 0 packs, 1 bottles, 2 books, 3 shoes, 4 jewellery, 5 glasses, 6 flowers, 7 gifts, 8 small bottles and jars
const WARES = { liquor: 1, books: 2, shoes: 3, jewel: 4, optical: 5, flowers: 6, gifts: 7, beauty: 8 };

const PARS = /* glsl */`
varying vec4 vL; flat varying vec4 vK; varying vec3 vC; vec3 gN; uniform float uHour;
const vec2 OPEN[${TYPES.length}] = vec2[](${TYPES.map((_, i) => `vec2(${hours(i).map(f).join(',')})`).join(',')});
const int WARES[${TYPES.length}] = int[](${TYPES.map((t) => WARES[t] || 0).join(',')}); int ware_ = 0;
const int ROOM[${TYPES.length}] = int[](${TYPES.map((t) => ROOM[t]).join(',')});
float isOpen(int t){ if (t >= ${ALWAYS}) return 1.; float h = uHour; vec2 o = OPEN[t]; return max(step(o.x, h) * step(h, o.y), step(h + 24., o.y)); }
float box2(vec2 p, vec2 a, vec2 b, float w){ vec2 s = smoothstep(a - w, a + w, p) - smoothstep(b - w, b + w, p); return clamp(s.x, 0., 1.) * clamp(s.y, 0., 1.); }
float disc(vec2 p, vec2 c, vec2 r){ return 1. - smoothstep(.92, 1.06, length((p - c) / r)); }
vec3 hue(float h){ return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
// colours of cloth (charcoal, cream, camel, navy, olive, wine, denim, rust) and of packs
const vec3 CLOTH[8] = vec3[](vec3(.05), vec3(.68, .62, .52), vec3(.42, .27, .14), vec3(.03, .05, .13), vec3(.13, .15, .08), vec3(.22, .03, .05), vec3(.12, .2, .32), vec3(.45, .15, .06)), PACK[8] = vec3[](vec3(.62, .05, .04), vec3(.75, .73, .68), vec3(.04, .16, .45), vec3(.75, .5, .06), vec3(.08, .32, .12), vec3(.07), vec3(.7, .24, .05), vec3(.1, .38, .42));
vec3 cloth_(float h){ return CLOTH[int(fract(h * 7.3) * 7.99)] * (.75 + .6 * h11(h * 53.)); }
// shelves full of goods from the front: four of a kind side by side, as shops do, a board under each row
vec4 ware(vec2 q, float s, float w){
  int g = ware_; vec2 z = g == 0 ? vec2(.13, .34) : g == 1 ? vec2(.095, .36) : g == 2 ? vec2(.045, .3) : g == 3 ? vec2(.34, .28) : g == 4 ? vec2(.3, .42) : g == 5 ? vec2(.2, .2) : g == 6 ? vec2(.36, .56) : g == 7 ? vec2(.28, .4) : vec2(.075, .26), id = floor(q / z), p = (fract(q / z) - vec2(.5, 0.)) * z; p.y -= .025;
  float k = h21(vec2(g == 0 || g == 1 || g == 8 ? floor(id.x / 4.) : id.x, id.y) + s), j = h21(id + s * 1.3), n = h11(k * 9.), h = z.y * (.46 + .4 * n), a; vec3 c = mix(PACK[int(fract(k * 7.3) * 7.99)], vec3(.8, .74, .72), g == 8 ? .55 : .1) * (.7 + .5 * h11(k * 53.));
  if (g == 0) { a = box2(p, vec2(-.055, 0.), vec2(.055, h), w); c = mix(c, vec3(.9, .88, .82), box2(p, vec2(-.042, h * .3), vec2(.042, h * .62), w) * step(.35, n)); }
  else if (g == 1 || g == 8) { a = max(box2(p, vec2(-.036, 0.) * z.x * 10., vec2(.036 * z.x * 10., h * .68), w), box2(p, vec2(-.012, 0.), vec2(.012, h), w)); if (g == 1) c = k < .4 ? vec3(.05, .15, .06) : k < .65 ? vec3(.36, .15, .03) : k < .85 ? vec3(.6, .66, .62) : vec3(.2, .02, .03); c = mix(c, vec3(.88, .84, .74), box2(p, vec2(-.026, h * .16), vec2(.026, h * .46), w)); }
  else if (g == 2) { h = z.y * (.66 + .26 * j); a = box2(p, vec2(-.02, 0.), vec2(.02, h), w) * step(.06, j); c = mix(cloth_(j) * 1.3, vec3(.85, .75, .5), box2(p, vec2(-.02, h * .7), vec2(.02, h * .78), w) * .7); }
  else if (g == 3) { a = max(box2(p, vec2(-.13, 0.), vec2(.13, .02), w), step(0., p.y) * max(disc(p, vec2(.05, .02), vec2(.08, .055)), box2(p, vec2(-.12, .01), vec2(-.03 + .3 * max(0., .06 - p.y), .06 + .07 * n), w))); c = mix(vec3(.85), cloth_(k) * 1.4, step(.02, p.y)); }
  else if (g == 4) { a = disc(p, vec2(0., .12), vec2(.075, .14)); c = mix(vec3(.05, .05, .08), vec3(1., .72, .28) * 1.3, step(abs(length((p - vec2(0., .19)) / vec2(.045, .08)) - 1.), .14) * step(p.y, .2)); }
  else if (g == 5) { vec2 e = vec2(abs(p.x) - .036, p.y - .06); float r = length(e / vec2(.031, .025)); a = max(1. - smoothstep(.9, 1.1, r), box2(vec2(abs(p.x), p.y), vec2(-.01, .062), vec2(.075, .07), w)); c = mix(cloth_(k), k < .4 ? vec3(.05) : vec3(.75, .8, .8), step(r, .75)); }
  else if (g == 6) { float b = disc(p, vec2(0., .33), vec2(.16, .15) * (.8 + .3 * n)); a = max(b, max(box2(p, vec2(-.08, 0.), vec2(.08, .17), w), box2(p, vec2(-.04, .1), vec2(.04, .25), w))); vec2 e = floor(p / .034); c = mix(p.y < .17 ? vec3(.4, .42, .42) : vec3(.08, .2, .05), mix(hue(k * 5.), vec3(1.), .3 * h21(e)), b * step(.38, h21(e + k))); }
  else { if (k < .4) { a = box2(p, vec2(-.09, 0.), vec2(.09, h * .8), w); c = mix(c, vec3(.92), box2(p, vec2(-.012, 0.), vec2(.012, h), w)); } else if (k < .72) { a = max(disc(p, vec2(0., .09), vec2(.075, .1)), box2(p, vec2(-.022, .1), vec2(.022, h), w)); } else { a = box2(p, vec2(-.1, 0.), vec2(.1, h), w); c = mix(vec3(.12), mix(c, vec3(.9), step(.5, fract(p.y * 9. + k))), box2(p, vec2(-.08, .02), vec2(.08, h - .02), w)); } }
  c *= .72 + .28 * smoothstep(0., .1, p.y); return p.y < 0. ? vec4(.62, .56, .48, 1.) : vec4(c, a);
}
// a mannequin in a coat, a dress or a sweater, rounded by its shading
vec4 doll(vec2 p, float k, float w){
  float ax = abs(p.x), y = p.y, n = fract(k * 7.1), dress = step(.45, n) * step(n, .7), coat = step(n, .45), low = mix(.88, mix(.62, .56, n), max(dress, coat)); vec3 skin = vec3(.78, .74, .68), a = cloth_(k), b = cloth_(k * 3.1 + .2) * .7;
  float half_ = mix(.135, .2, smoothstep(1.1, 1.4, y)) + smoothstep(1.05, .88, y) * .035 + max(0., .95 - y) * dress * .35 + coat * .02, arm = .215 + .1 * (1.42 - y) + coat * .015, leg = mix(.05, .08, y);
  vec4 o = vec4(mix(b, skin, dress), step(.03, y) * step(y, .95) * (1. - smoothstep(leg - w, leg + w, abs(ax - .095)))); o.rgb *= .6 + .4 * sqrt(max(0., 1. - pow(min(1., abs(ax - .095) / leg), 2.)));
  float hand = step(.74, y) * step(y, 1.45 - max(0., ax - .2)) * (1. - smoothstep(.042 - w, .042 + w, abs(ax - arm))); o = mix(o, vec4(mix(skin, a * .85, step(.84, y)), 1.), hand);
  float top = step(low, y) * step(y, 1.52 - ax * .4) * (1. - smoothstep(half_ - w, half_ + w, ax)); vec3 c = a * (.55 + .5 * sqrt(max(0., 1. - pow(min(1., ax / half_), 2.)))); c = mix(c, a * .35, coat * step(ax, .008)); c = mix(c, b, step(n, .7) * (1. - dress) * step(1.38, y) * step(ax, .1 * (y - 1.3) * 5.)); o = mix(o, vec4(c, 1.), top);
  o = mix(o, vec4(skin, 1.), max(box2(p, vec2(-.045, 1.46), vec2(.045, 1.6), w), disc(p, vec2(0., 1.68), vec2(.085, .125)))); return mix(o, vec4(.3, .3, .3, 1.), box2(p, vec2(-.19, 0.), vec2(.19, .025), w));
}
// things in front of the back wall, drawn on upright planes at three depths, so that they move against each other as you pass
vec4 stand(int g, int row, vec2 q, float W, float s, float w){
  vec4 o = vec4(0.); if (q.x < .1 || q.x > W - .1) return o;
  if (row == 0) {                                      // in the window
    if (g == 2) { float c = 1.15, i = floor(q.x / c), k = h21(vec2(i, s)); if (k < .72) o = doll(vec2(mod(q.x, c) - c * .5, q.y - .1), k * 1.38, w); }
    else if (g == 3) { float h = .3 + .3 * h11(s * 3.), z = 1.7; o = vec4(vec3(.5, .46, .4) * (.8 + .2 * step(h - .03, q.y)), box2(q, vec2(.1, 0.), vec2(W - .1, h), w)); vec2 p = (q - vec2(.1, h - .043)) / z; if (q.y > h && p.y < .26 && h11(floor(p.x / .36) + s) < .75) o = mix(ware(p, s + 3., w), o, o.a); }
    else if (g == 0 || g == 1) { float c = 1.7, i = floor(q.x / c), k = h21(vec2(i, s)); vec2 p = vec2(mod(q.x, c) - c * .5, q.y); if (k < .75) { vec3 a = mix(vec3(.30, .19, .11), vec3(.42, .30, .2), h11(s)); float t = max(box2(p, vec2(-.38, .71), vec2(.38, .76), w), box2(p, vec2(-.03, 0.), vec2(.03, .72), w)), ch = 0.; for (int e = 0; e < 2; e++) { vec2 r = vec2(e == 0 ? -p.x : p.x, p.y); ch = max(ch, max(box2(r, vec2(.42, .43), vec2(.78, .48), w), max(box2(r, vec2(.74, .43), vec2(.78, .88), w), box2(r, vec2(.44, 0.), vec2(.47, .45), w)))); } o = vec4(a, max(t, ch)); o = mix(o, vec4(.75, .72, .66, 1.), box2(p, vec2(-.05, .76), vec2(.05, .86), w)); } }
    else if (g == 6) { o = vec4(.2, .3, .16, 1.) * disc(q, vec2(.7, .95), vec2(.32, .42)); o = mix(o, vec4(.7, .68, .64, 1.), box2(q, vec2(.52, 0.), vec2(.88, .55), w)); }
    else if (g == 7) { float c = 2.3, i = floor(q.x / c), k = h21(vec2(i, s)); vec2 p = vec2(mod(q.x, c) - c * .5, q.y); o = vec4(cloth_(k), max(box2(p, vec2(-.85, .14), vec2(.85, .46), .03), max(box2(p, vec2(-.85, .4), vec2(.85, .8), .04), max(disc(p, vec2(-.85, .45), vec2(.14, .2)), disc(p, vec2(.85, .45), vec2(.14, .2)))))); }
  } else if (row == 1) {                               // in the middle of the room
    if (g == 2) { float bar = box2(q, vec2(.3, 1.48), vec2(W - .3, 1.51), w); float i = floor(q.x / .075), k = h21(vec2(i, s + 5.)); float hang = step(.18, fract(q.x / 2.1)) * step(q.y, 1.46) * step(1.46 - .55 - .5 * h11(floor(q.x / 2.1) + s), q.y); o = vec4(mix(cloth_(k), cloth_(floor(q.x / .5) + s), .5), hang); o = mix(o, vec4(.6, .6, .6, 1.), bar); }
    else if (g == 3) { o = vec4(.5, .47, .42, step(q.y, 1.42) * step(.12, fract(q.x / 3.1))); vec4 e = ware(q, s, w); o.rgb = mix(o.rgb * .6, e.rgb, e.a); }
    else if (g == 1) { float L = W * .72; vec2 p = vec2(q.x - W * .2 * h11(s), q.y); o = vec4(mix(vec3(.24, .15, .09), vec3(.62, .60, .56), step(.6, h11(s * 5.))), box2(p, vec2(.2, 0.), vec2(L, 1.04), w)); float d = box2(p, vec2(.3, .72), vec2(L * .6, 1.3), w); vec2 id = floor(p / vec2(.16, .19)); o = mix(o, vec4(mix(vec3(.85, .72, .5), vec3(.5, .28, .12), h21(id + s)) * (.5 + step(.3, fract(p.y / .19)) * .9), 1.), d); o = mix(o, vec4(.55, .56, .57, 1.), box2(p, vec2(L * .72, 1.04), vec2(L * .72 + .7, 1.48), w)); }
    else if (g == 0) { float c = 1.9, i = floor(q.x / c); vec2 p = vec2(mod(q.x + .7, c) - c * .5, q.y); o = vec4(.22, .14, .09, max(box2(p, vec2(-.6, .71), vec2(.6, .76), w), max(box2(p, vec2(-.62, 0.), vec2(-.55, .95), w), box2(p, vec2(.55, 0.), vec2(.62, .95), w)))); }
    else if (g == 4) { float c = 1.6; vec2 p = vec2(mod(q.x, c) - c * .5, q.y); o = vec4(vec3(.06), max(box2(p, vec2(-.3, .48), vec2(.3, .62), .03), max(box2(p, vec2(-.27, .6), vec2(.27, 1.15), .04), box2(p, vec2(-.04, 0.), vec2(.04, .5), w)))); }
    else if (g == 5) { o = vec4(.16, .09, .05, box2(q, vec2(.2, 0.), vec2(W * .8, 1.1), w)); vec2 p = vec2(mod(q.x, .75) - .37, q.y); if (q.x < W * .8) o = mix(o, vec4(.04, .04, .045, 1.), max(box2(p, vec2(-.17, .72), vec2(.17, .8), w), max(box2(p, vec2(-.15, 0.), vec2(-.12, .74), w), box2(p, vec2(.12, 0.), vec2(.15, .74), w)))); }
    else if (g == 6) { o = vec4(.55, .52, .48, box2(q, vec2(W * .2, 0.), vec2(W * .75, 1.0), w)); vec2 p = vec2(mod(q.x, 1.5) - .75, q.y); if (q.x > W * .2 && q.x < W * .75) o = mix(o, vec4(.1, .13, .16, 1.), box2(p, vec2(-.27, 1.05), vec2(.27, 1.4), w)); }
    else if (g == 10) {                                 // a desk on one side, a seat and a plant on the other
      float left = step(.5, h11(s * 7.)), x = left > .5 ? q.x : W - q.x, L = min(2.6, W * .4); vec3 wood = mix(vec3(.24, .15, .09), vec3(.50, .49, .46), h11(s * 5.)); o = vec4(wood, box2(vec2(x, q.y), vec2(.5, 0.), vec2(.5 + L, 1.08), w)); o = mix(o, vec4(vec3(.72, .70, .66), 1.), box2(vec2(x, q.y), vec2(.45, 1.08), vec2(.55 + L, 1.13), w));
      if (W > 4.) { vec2 p = vec2(x - W + 1.7, q.y); o = mix(o, vec4(mix(vec3(.12, .13, .15), vec3(.42, .34, .26), h11(s * 11.)), 1.), max(box2(p, vec2(-.9, .14), vec2(.7, .45), .02), box2(p, vec2(-.9, .4), vec2(.7, .8), .03))); o = mix(o, vec4(.13, .24, .10, 1.), max(disc(p, vec2(1.15, 1.25), vec2(.3, .5)), disc(p, vec2(1.0, 1.6), vec2(.22, .32)))); o = mix(o, vec4(.6, .58, .54, 1.), box2(p, vec2(.95, 0.), vec2(1.35, .6), w)); }
    }
    else if (g == 7) { vec2 p = vec2(mod(q.x, 2.8) - 1.4, q.y); o = vec4(.5, .36, .22, max(box2(p, vec2(-.8, .7), vec2(.8, .75), w), max(box2(p, vec2(-.76, 0.), vec2(-.7, .7), w), box2(p, vec2(.7, 0.), vec2(.76, .7), w)))); o = mix(o, vec4(.86, .8, .66, 1.), disc(p, vec2(.4, 1.15), vec2(.17, .15))); }
    else if (g == 9) { float c = 5.2, i = floor(q.x / c), k = h21(vec2(i, s)), up = .2 * step(.55, k); vec2 p = vec2((mod(q.x, c) - c * .5) * (k < .5 ? 1. : -1.), q.y); if (c * (i + 1.) < W + .6) {      // cars from the side, low ones and tall ones
      float x = p.x, top = .74 + .12 * smoothstep(2.2, .9, x) + up * .6 + (.54 + up * .4) * smoothstep(1.25, .1, x) * smoothstep(-2.25, -1.05 - up * 2., x), far = min(length(p - vec2(-1.3, .34)), length(p - vec2(1.35, .34)));
      float body = (1. - smoothstep(-w, w, p.y - top)) * smoothstep(.2, .24, p.y) * (1. - smoothstep(2.12 - w, 2.12 + w, abs(x) + .25 * abs(p.y - .55))), belt = .9 + up * .6;
      vec3 paint = k < .3 ? vec3(.75) : k < .5 ? vec3(.05) : k < .75 ? vec3(.5, .04, .03) : vec3(.05, .14, .36); o = vec4(paint * (.7 + .55 * smoothstep(.3, .95, p.y)), body);
      o = mix(o, vec4(.05, .07, .08, 1.), (1. - smoothstep(-w, w, p.y - top + .07)) * smoothstep(belt - w, belt + w, p.y) * (1. - box2(p, vec2(-.32, .8), vec2(-.24, 2.), w))); o = mix(o, vec4(1., .95, .8, 1.), box2(p, vec2(1.8, .62), vec2(2.05, .7), w) * body);
      o = mix(o, vec4(.03, .03, .03, 1.), 1. - smoothstep(.33 - w, .33 + w, far)); o = mix(o, vec4(.5, .5, .52, 1.), 1. - smoothstep(.2 - w, .2 + w, far)); } }
  }
  return o;
}
vec3 inside_(vec3 rd, vec2 p, float W, float H, int g, float s, float light, vec3 warm){
  float D = g == 3 || g == 2 || g == 9 ? 8. : 6., w = .006 + fwidth(p.x) * .7; vec3 inv = 1. / (abs(rd) + 1e-4), hit = vec3(((rd.x > 0. ? W - p.x : p.x)) * inv.x, ((rd.y > 0. ? H - p.y : p.y)) * inv.y, D * inv.z); float tm = min(hit.x, min(hit.y, hit.z)); vec3 h = vec3(p, 0.) + rd * tm;
  float tone_ = h11(s * 3.7); vec3 wall = g == 5 || g == 8 ? vec3(.10, .07, .07) : mix(vec3(.72, .70, .66), mix(vec3(.38, .48, .48), vec3(.62, .44, .32), h11(s * 7.1)), step(.55, tone_)), c = wall; float self = 0.;
  if (tm == hit.y) { if (rd.y > 0.) { vec2 l = abs(fract(h.xz / vec2(1.7, 2.2)) - .5); c = g == 5 || g == 8 ? vec3(.05) : vec3(.55); self = (1. - smoothstep(.05, .08, g == 3 || g == 6 || g == 9 ? l.x : length(l * vec2(1.7, 2.2)) * .7)) * (g == 3 || g == 6 || g == 9 ? step(l.y, .38) : 1.); } else { vec2 b = h.xz * vec2(7., .8); c = h11(s * 9.3) < .5 ? mix(vec3(.30, .19, .11), vec3(.40, .27, .16), h21(floor(b + vec2(0., floor(b.x) * .37)))) : vec3(.36, .35, .34) * (1. - .2 * step(.96, max(fract(h.x / .6), fract(h.z / .6)))); } }
  else { vec2 q = vec2(tm == hit.z ? h.x : h.z, h.y);
    if (g == 3) { vec4 e = ware(q, s * 1.7, w); c = mix(wall, mix(wall * .55, e.rgb, e.a), step(q.y, 2.2)); }
    else if (g == 2) { float e = mod(q.y, 1.12), run = floor(q.x / .9), n = floor(q.x / .06), k = h21(vec2(n, floor(q.y / 1.12)) + s); vec3 a = cloth_(h21(vec2(run, s)) + .1 * step(.8, k)) * (.8 + .4 * k); c = mix(wall, a * (.6 + .5 * abs(sin(q.x * 52.36))), step(e, 1.) * step(.98 - .5 - .25 * h11(run * 3. + s) - .05 * k, e) * step(q.y, 2.2) * step(.06, fract(q.x / .9))); c = mix(c, vec3(.55), box2(vec2(0., e), vec2(-1., 1.), vec2(1., 1.025), w) * step(q.y, 2.2)); }      // clothes on rails, a colour or two next to each other
    else if (g == 5) { vec2 z = vec2(.09, .4), id = floor(q / z), e = fract(q / z); float k = h21(id + s), a = step(1.1, q.y) * step(q.y, 2.3); c = mix(c, hue(k) * vec3(.9, .6, .3) * .8, a * box2(e, vec2(.18, .05), vec2(.82, .45 + .3 * k), .06)); self = a * step(e.y, .05) * .5; }
    else if (g == 1 && tm == hit.z) { float b = box2(q, vec2(W * .18, 1.95), vec2(W * .82, 2.6), w); vec2 id = floor(q / vec2(.5, .09)); c = mix(c, vec3(.03) + .5 * step(.35, fract(q.y / .09)) * step(fract(q.x / .5), .3 + .6 * h21(id)) , b); }
    else if (g == 10) {                                 // stone in large panels, the doors of the lifts in the back wall
      vec2 id = floor(q / vec2(1.2, 1.5)); c = mix(vec3(.58, .54, .48), mix(vec3(.30, .20, .12), vec3(.70, .69, .66), step(.5, h11(s * 2.9))), step(.4, h11(s * 4.1))) * (.88 + .16 * h21(id + s)) * (1. - .3 * step(.985, max(fract(q.x / 1.2), fract(q.y / 1.5))));
      if (tm == hit.z) { vec2 r = vec2(mod(q.x - W * .5 + 1.05, 2.1) - 1.05, q.y); float near_ = step(abs(q.x - W * .5), min(W * .5 - .3, 2.1)); c = mix(c, vec3(.46, .46, .45) * (1. - .7 * step(abs(r.x), .012)), near_ * box2(r, vec2(-.52, 0.), vec2(.52, 2.15), w)); self = near_ * box2(r, vec2(-.12, 2.28), vec2(.12, 2.36), w); }
    }
    else if (g == 4 && tm == hit.z) { vec2 r = vec2(mod(q.x, 1.6) - .8, q.y); c = mix(c, vec3(.75, .8, .82), box2(r, vec2(-.4, .9), vec2(.4, 2.1), w)); self = box2(r, vec2(-.46, .85), vec2(.46, 2.15), w) * (1. - box2(r, vec2(-.41, .9), vec2(.41, 2.1), w)) * .4; }
    else if (tm == hit.z) { vec2 r = vec2(mod(q.x, 2.4) - 1.2, q.y); float k = h21(vec2(floor(q.x / 2.4), s)); c = mix(c, mix(hue(k), vec3(.8), .4) * .55 * (.6 + .4 * vnoise(q * 4. + s)), box2(r, vec2(-.55, 1.1), vec2(.55, 1.1 + .5 + .5 * k), w)); } }
  float t = tm; for (int back = 0; back < 2; back++) { int row = 1 - back; float z = row == 0 ? .55 : g == 3 ? 3. : 2.6, u = z * inv.z; if (u < tm) { vec4 o = stand(g, row, (vec3(p, 0.) + rd * u).xy, W, s, w * (1. + z * .3)); c = mix(c, o.rgb, o.a); self *= 1. - o.a; if (o.a > .5) t = u; } }
  if (g == 0 || g == 1 || g == 5) { float u = 1.7 * inv.z; if (u < t) { vec2 q = (vec3(p, 0.) + rd * u).xy; vec2 r = vec2(mod(q.x, 1.5) - .75, q.y - H + .75); c = mix(c, vec3(.05), box2(r, vec2(-.008, .1), vec2(.008, 1.), w)); float b = disc(r, vec2(0., 0.), vec2(.15, .12)); c = mix(c, vec3(.9, .7, .45), b); self = max(self, b * .8); } }      // lamps on cords
  float fall = exp(-t * .14); return (c * (.62 + .38 * smoothstep(0., H, p.y + rd.y * t)) * fall + self * 4.5) * warm * light + c * vec3(.92, 1., 1.06) * (1. - uNight) * .2 * exp(-rd.z * t * .4);      // by day, light from the street reaches in
}
`;
const COLOR = /* glsl */`
int mt = int(vK.x + .5), ty = int(vK.z + .5), room_ = ROOM[ty % ${ALWAYS}]; float seed = vK.y, dist = length(vW - cameraPosition), open_ = isOpen(ty); vec3 col = pow(vC, vec3(2.2)), T = normalize(vec3(N.z, 0., -N.x) + 1e-6); gN = N; float ao = wallOpen(vW + N * 3.); vec2 q = vec2(dot(vW, T), vW.y), w = fwidth(q) + 1e-4;
occ = ambient(ao); occS = mix(.4, 1., ao); rough_ = .5; float bright = mix(1., .72, uWet * .6) * mix(1., .5, uNight);      // painted colours keep their strength right under a street lamp
if (mt == 0) { col *= mix(.93, 1.05, vnoise(q * 3.)); rough_ = .42; }
else if (mt == 1) {
  vec3 vd = normalize(vW - cameraPosition), rd = vec3(dot(vd, T), vd.y, -dot(vd, N)); float night = uNight, light = open_ > .5 ? mix(.15, mix(1., 2.6, h11(seed * 5.7)), night) : mix(.035, .07, night), h = h11(seed * 19.3); vec3 warm = room_ == 10 ? mix(vec3(1., .80, .58), vec3(1., .93, .82), h) * .8 : room_ == 3 || room_ == 6 || room_ == 7 || room_ == 9 ? mix(vec3(1., .74, .46), vec3(1., .90, .74), h) : room_ == 5 || room_ == 8 ? vec3(1., .46, .20) : mix(vec3(1., .62, .32), vec3(1., .74, .48), h); if (room_ == 5 || room_ == 8) light *= .7;
  ware_ = WARES[ty % ${ALWAYS}]; float far_ = smoothstep(60., 170., dist), W = vL.z, H = vL.w * .86; vec3 avg = warm * light * vec3(.30, .27, .24), in_ = avg; if (far_ < 1.) in_ = mix(inside_(normalize(vec3(rd.xy, max(rd.z, .03))), vL.xy, W, H, room_, seed, light, warm), avg, far_);
  float milk = vC.r < .6 ? 1. : 0.; in_ = mix(in_, avg * 1.3 + .02, milk * .88); emi = in_ * (milk > .5 ? 1. : .92); col = vec3(.12 * milk); rough_ = mix(.05, .35, milk); metal_ = .1 * (1. - milk); vec2 pane = (vec2(h11(seed * 31. + floor(vL.x / 1.6)), h11(seed * 47. + floor(vL.x / 1.6))) - .5) * .014; vec3 M = normalize(N + T * pane.x + vec3(0., pane.y, 0.)), R = reflect(vd, M);
  float F = (.055 + .945 * pow(1. - clamp(-dot(vd, M), 0., 1.), 5.)) * (1. - milk * .7); float guess_ = uLevel < .5 ? 1. : smoothstep(120., 150., dist); vec3 seen = guess_ > 0. ? roughMirror(vW, R, ao, 0.) : vec3(0.); if (guess_ < 1.) seen = mix(cityMirror(vW + N * 5., R, .004 + milk * .05, 20, 0), seen, guess_); emi = emi * (1. - F) + seen * F; occS = 0.; gloss = 1. + .6 * (1. - milk); occ = .5;
}
else if (mt == 2) { float n = floor(vL.x / .19), odd = mod(vK.y, 2.); if (odd > .5) col = mix(col, vec3(.72, .70, .64), step(.5, fract(n * .5))); col *= mix(.92, 1.04, vnoise(q * vec2(9., 2.))); rough_ = .95; bright = mix(1., .6, uWet); emi = col * uNight * open_ * (gl_FrontFacing && N.y > .1 ? .0 : .10); }
else if (mt == 3) { float g = vnoise(vec2(vL.x * 3., vL.y * 40.)) * .5 + vnoise(vec2(vL.x * 9., vL.y * 130.)) * .5; col *= mix(.72, 1.18, g); rough_ = .62; }
else if (mt == 4) { emi = col * uNight * 5.; }
else if (mt == 5) { vec2 s = (abs(N.y) > .5 ? vec2(vW.x, vW.z) : q) / vec2(.15, .15), e = abs(fract(s) - .5) * 2.; float a = max(fwidth(s.x), fwidth(s.y)); col *= mix(.86, 1.08, h21(floor(s))) * (1. - .4 * smoothstep(.93 - a, .97, max(e.x, e.y)) * (1. - smoothstep(.2, .7, a))); rough_ = .22; }
else if (mt == 6) { vec2 s = vL.xy / vec2(.92, 1.4), e = fract(s); if (vC.r > .95 && vL.w > 1.) { col = mix(vec3(.36, .27, .18), vec3(.44, .34, .23), h21(floor(s))) * mix(.9, 1.06, vnoise(vL.xy * 7.)) * (1. - .35 * step(e.x, .02) - .2 * step(e.y, .012)); rough_ = .30; } else { float line = step(.4, fract(vL.y / .045)) * step(fract(vL.x * 1.3), .72); col *= 1. - .55 * line * step(dist, 25.); } }
else if (mt == 7) { metal_ = .35; rough_ = .35; }
else if (mt == 10) { vec2 s = q / vec2(1.05, .62), e = abs(fract(s) - .5) * 2.; float a = max(fwidth(s.x), fwidth(s.y)); col *= mix(.90, 1.06, h21(floor(s))) * mix(.86, 1.08, vnoise(q * vec2(2.3, 5.)) * .6 + vnoise(q * 23.) * .4) * (1. - .45 * smoothstep(.985 - a, .995, max(e.x, e.y)) * (1. - smoothstep(.1, .5, a))); rough_ = .38; }      // stone in slabs
else if (mt == 8) { vec2 s = vL.xy / vec2(.11, .10), id = floor(s), e = fract(s) - .5; float k = h21(id + seed), bin = h21(vec2(floor(vL.x / .5), seed)); bool fl = vC.r > .5; vec3 c = fl ? mix(hue(.42 * bin - .2 + k * .1), vec3(.95, .9, .85), .3 * h11(k * 7.)) * .75 : mix(vec3(.45, .06, .03), mix(vec3(.62, .32, .03), vec3(.16, .32, .05), step(.5, bin)), step(.33, bin)) * mix(.8, 1.2, k); float r = length(e); col = mix(fl ? vec3(.05, .13, .03) : vec3(.05, .04, .03), c, smoothstep(.52, .40, r)); gN = normalize(N + T * e.x * .9 + vec3(0., e.y * .9, 0.)); rough_ = fl ? .8 : .45; }
if (mt != 1) { col *= bright; rough_ = mix(rough_, .3, uWet * .5 * step(.5, N.y)); if (mt != 4 && mt != 2 && open_ > .5) emi += col * uNight * vec3(1., .78, .5) * .10; }
// Black paint is not black at night: its smooth coat mirrors a little of the lit street, more of it seen from the side, and the shop's own
// window lights the ledges, the undersides and, by way of the sidewalk, what stands low. The light of the sign lies on the board around it.
if (uNight > .02 && mt != 1 && mt != 2 && mt != 4) {
  vec3 vd = normalize(vW - cameraPosition), r = reflect(vd, N); float up = vL.y / max(vL.w, 1.), patch_ = .45 + .75 * vnoise(vec2(vL.x * .8 + seed * 9., vL.y * .5));
  vec3 seen = lampHue(vW.xz) * lampSum(textureLod(uLamps, cityUV(vW + vec3(r.x, 0., r.z) * 6.), 2.).r) * mix(.7, .12, smoothstep(-.5, .4, r.y));
  float own_ = exp(-max(vL.y, 0.) * 1.3) * .8 + .7 * max(-N.y, 0.) + .35 * max(N.y, 0.) * step(up, .7) + .45 * smoothstep(.70, .80, up) * exp(-pow((vL.x / max(vL.z, 1.) - .5) * 3.4, 2.));
  emi += (col * .5 + .035 + .3 * pow(1. - clamp(-dot(vd, N), 0., 1.), 5.)) * (seen + vec3(1., .74, .47) * own_ * mix(.12, 1., open_)) * patch_ * uNight;
}
diffuseColor.rgb = col; rough_ = clamp(rough_, .04, 1.);
`;

export function shopMaterial() {
  return patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
    key: 'shops', shadowAt: 'vW + N * 1.8', uniforms: { uHour: hour },
    vPars: 'attribute vec4 loc; attribute vec4 kind; attribute vec4 tint; varying vec4 vL; flat varying vec4 vK; varying vec3 vC; ',
    vMain: `vL = loc / ${LOC}.; vK = kind; vC = tint.rgb / 255.;`, fPars: GLASS + PARS, fColor: COLOR, fNormal: 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
  });
}

const shopGeometry = (d) => { const g = new THREE.BufferGeometry(); for (const [k, a, n, norm] of [['position', d.pos, d.mid ? 4 : 3], ['normal', d.nor, 4, true], ['loc', d.loc, 4], ['kind', d.kind, 4], ['tint', d.tint, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm)); g.setIndex(new THREE.BufferAttribute(d.idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return d.mid ? handOver(g) : g; };      // the fine parts stay readable: a room you can walk into opens the front it lies behind
// the shells or the fine parts of a tile, in their place
export function shopMesh(d, mat, at) { const m = new THREE.Mesh(shopGeometry(d), mat); m.position.set(at[0], 0, -at[1]); if (d.mid) { m.position.x += d.mid[0]; m.position.y += d.mid[1]; m.position.z += d.mid[2]; m.scale.setScalar(d.step); } m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = m.receiveShadow = true; return m; }

// Keeps the shells of the tiles within SHELLS metres, further off a plain wall with its windows stands in for them. The tiles around
// you have shells, fine parts and signs together instead. What is no longer needed goes when its successor is there, so no front is ever missing.
export const SHELLS = 700; let signs = null;      // how to write the signs comes a moment after the start
export const lettering = () => import('./shopsigns.js').then((m) => { signs = m.signs; });
// A request can be in flight. Only an actual mesh may take the place of the plain fronts.
export function coverShops(t) {
  const drawn = Array.isArray(t.shell) || Array.isArray(t.fine);
  for (const p of t.stone || []) if (p.plain || p.backs) {
    p.first ??= p.from;
    p.from = p.first + (drawn ? 0 : p.backs);
    p.count = p.all - (drawn ? p.plain : p.backs);
  }
}
export class Shops {
  constructor(city) { this.city = city; this.reach = this.crisp = 1; this.at = [1e9, 0, 0]; this.version = -1; city.onDetail = (id, mesh, what) => this.arrive(id, mesh, what); }
  update(x, y, z, h) {      // where the eyes are, and the time of day
    hour.value = h; if (Math.hypot(x - this.at[0], y - this.at[1], z - this.at[2]) < 6 && this.version === this.city.version) return; this.at = [x, y, z]; this.version = this.city.version;
    for (const t of this.city.tiles.values()) {
      if (!t.shops?.length) continue; let d = 1e9, e = 1e9; for (const s of t.shops) { const q = Math.hypot(s.x - x, s.y - y, s.z - z); const shop = isShop(s.type); d = Math.min(d, shop ? q : q + 60); e = Math.min(e, shop ? q : q + SHELLS - SEEN); } const near = 130 * this.reach, fine = Array.isArray(t.fine);
      t.want = d < near + 45 * fine ? 'fine' : e < SHELLS + 80 * (fine || Array.isArray(t.shell)) ? 'shell' : null;
      if (!t.want) { this.drop(t, 'fine'); this.drop(t, 'shell'); } else if (!t[t.want]) {
        if (!t.worker) { t.ref.fronts = true; continue; }
        t[t.want] = 'asked'; t.worker.postMessage({ fronts: t.id, what: t.want });
      } else if (t.want === 'shell' && Array.isArray(t.shell)) this.drop(t, 'fine');
    }
  }
  drop(t, k) { if (!Array.isArray(t[k])) return; for (const m of t[k]) { t.group.remove(m); m.geometry.dispose(); if (m.userData.map) { m.userData.map.dispose(); m.material.dispose(); } } t[k] = null; coverShops(t); }
  arrive(id, d, what) {
    const t = this.city.tiles.get(id); if (!t || t[what] !== 'asked') return; if (t.want !== what) { t[what] = null; return; } if (what !== 'shell' && !signs) { lettering().then(() => this.arrive(id, d, what)).catch(() => { t[what] = null; }); return; } const a = shopMesh(d, this.city.mats.shops, t.at); t[what] = [a];
    if (what === 'shell') { shadeNear(a); if (!t.shops.some((s) => isShop(s.type))) a.castShadow = false; } else { const b = signs(d.text, { crisp: this.crisp }); b.receiveShadow = true; b.position.set(t.at[0], 0, -t.at[1]); b.matrixAutoUpdate = false; b.updateMatrix(); t.fine.push(b); }
    for (const m of t[what]) { t.group.add(m); m.updateMatrixWorld(true); } this.drop(t, what === 'shell' ? 'fine' : 'shell'); coverShops(t);
  }
}
