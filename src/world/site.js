// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Building blocks for hand-made landmarks. Everything is in city coordinates: x east, y north, z up, metres.
// A model file in cities/<id>/models/ exports build(site) and may add shapes, walls to bump into and floors to stand on.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { U, patch, closer, ALIKE } from '../core/shared.js';
import { Patches } from '../city/patches.js';
import { hide } from './behind.js';
import { away, dwindle, plainer, soon, speck, lighten, shadeNear } from './small.js';
import { LARGE, aside, simple } from './afar.js';
import { compact, Lent, pack, packing, slim, slimming, weld } from './slim.js';
import { splitting } from './split.js'; import { whole } from '../core/bits.js';
import { GLASS as MIRRORED } from '../core/glass.js';
import { even } from './even.js';
import { WILD } from './wild.js';
import './grain.js';

// Finishes for landmark surfaces, worked out in metres so that they never stretch. Use as { c, finish: FINISH.slats, run }.
export const FINISH = { slats: 1, meadow: 2, pavers: 3, ribs: 4, panels: 5, strips: 6, concrete: 7, stone: 8, slabs: 9, tiles: 10, bars: 11, formwork: 12, boards: 13, shingles: 14, blocks: 15, herring: 16, ashlar: 17, pebble: 32, brick: 21, rough: 22, painted: 23, clinker: 26, crag: 28, shakes: 29, hall: 30, courses: 24, cladding: 25, ridges: 18, steel: 19, sheets: 20, stained: 27, sandstone: 31, tapestry: 33, granite: 34, shingle: 35, rubble: 36, grit: 37 };
export const FINISHES = /* glsl */`
gRel = vec3(0.); int fin = int(vKit.w); if (fin > 0) {
  float run = (fract(vKit.w) - .05) / .9 * 3.14159265, near = exp(-length(vW - cameraPosition) * .012); vec2 p = vec2(vW.x, -vW.z), d = vec2(cos(run), sin(run)); vec3 t = abs(N.y) > .7 ? vec3(1., 0., 0.) : normalize(vec3(N.z, 0., -N.x));
  vec2 q = abs(N.y) > .7 ? vec2(dot(p, d), dot(p, vec2(-d.y, d.x))) : vec2(dot(vW, t), vW.y); vec3 c = diffuseColor.rgb;
  if (fin == 1) { float s = q.y / .34, f = fract(s), w = fwidth(s), a = smoothstep(0., .04 + w, f) * (1. - smoothstep(.56, .60 + w, f)); vec3 wood = c * mix(.72, 1.22, h11(floor(s) + .5)) * mix(.9, 1.1, vnoise(vec2(q.x * 1.3, floor(s) * 7.))); diffuseColor.rgb = mix(mix(wood * .06, wood, a), c * .6, smoothstep(.35, 1.1, w)); }
  else if (fin == 2) {      // long grass: patches of straw and green, clumps with dark between them, blades up close; the light sees a soft slope, not flat triangles. Looked at from above and from two sides, blended by the way a place faces, so that nothing is drawn out on a slope
    vec3 w = max(abs(N) - .3, 0.); w /= w.x + w.y + w.z; float clump = 0., blade = 0., tilt = 0.; vec3 tx = vec3(0.);
    for (int i = 0; i < 3; i++) { float k = i == 0 ? w.y : i == 1 ? w.z : w.x; if (k < .02) continue; vec2 u = i == 0 ? p : vec2(i == 1 ? vW.x : vW.z + 40., vW.y); float h = vnoise(u * 2.7) * .6 + vnoise(u * 6.1) * .4;
      clump += k * h; tx += k * texture(uSurf, vec3(u / 2.6, 2.)).rgb; if (near > .5) blade += k * (vnoise(u * (i == 0 ? vec2(23.) : vec2(38., 11.))) * .5 + vnoise(u * 61.) * .5); if (i == 0) { gRel = vec3(vnoise(p * 2.7) - vnoise(p * 2.7 + vec2(.6, 0.)), 0., vnoise(p * 2.7 + vec2(0., .6)) - vnoise(p * 2.7)) * .9 * near; } }
    diffuseColor.rgb = wild(c, p) * mix(1., mix(.58, 1.24, smoothstep(.25, .7, clump)), .35 + .65 * near) * mix(1., mix(.52, 1.46, blade), smoothstep(.55, .9, near)) * mix(vec3(1.), tx / vec3(.08, .13, .035), .35 * near); rough_ = 1.; gRel += vec3(0., .55, 0.); }
  else if (fin == 3) { vec3 tx = texture(uSurf, vec3(q / 2.4, 6.)).rgb; diffuseColor.rgb = c * mix(vec3(1.), tx / vec3(.27, .21, .175), .8) * mix(.92, 1.06, vnoise(p * .3)); }

  else if (fin == 4) { float s = q.x / .3, w = fwidth(s); diffuseColor.rgb = c * mix(1. - .28 * smoothstep(.72, .9, abs(fract(s) - .5) * 2.), .94, smoothstep(.3, 1., w)); }
  else if (fin == 5) { vec2 s = q / vec2(1.5, 3.2), w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(1. - vec2(.03, .014) - w * 1.5, vec2(1.) - w * .5, f); diffuseColor.rgb = c * (1. - .5 * max(j.x, j.y) * (1. - smoothstep(.2, .7, max(w.x, w.y)))) * mix(.965, 1.02, h21(floor(s))); }
  else if (fin == 6) { vec2 s = q / vec2(1.5, .11); s.x += h11(floor(s.y)) * 7.; vec2 f = fract(s), w = fwidth(s); float k = h21(floor(s)); diffuseColor.rgb = c * mix(mix(vec3(.86, .80, .72), vec3(1.12, 1.12, 1.05), k), vec3(1.), smoothstep(.4, 1.2, w.y)) * mix(1., .82, max(smoothstep(.88, 1., f.y), smoothstep(.985, 1., f.x)) * (1. - smoothstep(.3, .9, w.y))) * 1.5; }      // long thin strips of pale wood, lit from above also by day
  else if ((fin == 7 || fin == 12) && abs(N.y) > .7) {      // concrete one walks on: brushed and trodden the same way in every direction. The streaks of rain belong on walls
    float close = exp(-length(vW - cameraPosition) * .05); diffuseColor.rgb = c * mix(.88, 1.08, fbm(p * .55 + 3.)) * mix(.95, 1.04, vnoise(p * 7.)) * (1. + (vnoise(p * 46.) + vnoise(p * 95.) - 1.) * .13 * close) * (1. - .14 * smoothstep(.62, .74, fbm(p * 1.3 + 20.)));
  }
  else if (fin == 32) { vec2 u = q / 2.4; diffuseColor.rgb = c * texture(uSurf, vec3(u, 19.)).rgb / vec3(.168, .159, .138); vec2 n = (texture(uSurfN, vec3(u, 19.)).xy * 2. - 1.) * near; gRel = vec3(n.x, 0., -n.y) * .8; }      // washed pebbles, as on the walks beside it
  else if (fin == 7) { diffuseColor.rgb = c * texture(uSurf, vec3(q / 4., 12.)).rgb / .68 * mix(.88, 1.06, fbm(vec2(q.x * .2, q.y * .07))); }
  else if (fin == 12) {                                       // cast concrete: joints of the forms, tie holes, runs of rain, weed where the tide reaches
    diffuseColor.rgb = c * texture(uSurf, vec3(q / 4., 12.)).rgb / .68;
    if (abs(N.y) < .7) { vec2 s = q / vec2(2.44, 1.22), w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(1. - vec2(.012, .024) - w * 1.6, vec2(1.) - w * .4, f), e = (fract(s * vec2(2., 1.)) - .5) * 1.22; float far = 1. - smoothstep(.15, .6, max(w.x, w.y)), run = vnoise(vec2(q.x * 1.7, q.y * .16)) * vnoise(vec2(q.x * .35 + 9., q.y * .1));
      diffuseColor.rgb *= mix(.93, 1.05, h21(floor(s))) * (1. - .42 * max(j.x, j.y) * far) * (1. - .55 * smoothstep(.034, .022, length(e)) * near) * (1. - .38 * smoothstep(.22, .62, run));
      float tide = smoothstep(2.3, .9, q.y + vnoise(vec2(q.x * 1.1, 3.)) * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.030, .036, .020), tide * .8); }
  }
  else if (fin == 15) {                                       // long thin boards of golden wood in uneven depth behind glass, never like bricks; at night little lamps in the ceiling wash down it in pools
    vec2 s = q / vec2(1.7, .085); s.x += h11(floor(s.y)) * 5.; vec2 f = fract(s), w = fwidth(s); float k = h21(floor(s)), far = smoothstep(.35, 1.1, max(w.x, w.y)); vec3 wood = c * mix(vec3(.74, .68, .58), vec3(1.26, 1.24, 1.16), k) * mix(1., .5, smoothstep(.80, 1., f.y)) * mix(.94, 1.06, vnoise(q * vec2(3., 60.)));
    diffuseColor.rgb = mix(wood, c * .92, far); float up = fract((q.y - 18.05) / 7.35), pool = abs(fract(q.x / 2.6) - .5) * 2.; diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), .22) * .74, diffuseColor.rgb, uNight); occ *= mix(1.15, .45, uNight);
    lit_ = (.34 + 1.5 * exp(-pow(pool * (.7 + 1.1 * up), 2.) * 2.2) * smoothstep(0., .55, up)) * mix(.75, 1.2, h11(floor(q.x / 13.)));
  }
  else if (fin == 8) { diffuseColor.rgb = c * mix(vec3(1.), texture(uSurf, vec3(q / 3., 11.)).rgb / .25, .85); }
  else if (fin == 9) { vec2 s = q / 1.2, w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(vec2(.975) - w, vec2(1.), f); diffuseColor.rgb = c * mix(.9, 1.06, h21(floor(s))) * (1. - .35 * max(j.x, j.y) * near) * mix(.95, 1.04, vnoise(p * 40.)); }
  else if (fin == 24) {      // sawn granite in long courses: dark joints between the rows, faint ones between the stones of a row
    vec2 s = q / vec2(1.85, .74); s.x += mod(floor(s.y), 2.) * .5; vec2 w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(1. - vec2(.012, .05) - w * 1.5, vec2(1.) - w * .4, f) * (1. - smoothstep(.2, .8, w)); diffuseColor.rgb = c * mix(mix(.93, 1.05, h21(floor(s))), 1., smoothstep(.3, .9, w.y)) * (1. - max(j.x * .22, j.y * .5)) * mix(.95, 1.04, vnoise(p * 40.) * near + .5 * (1. - near)); }
  else if (fin == 31) {      // concrete of crushed sandstone, washed out, in panels: sand and chips up close, thin joints, soft runs of rain; fine grain fades before it could shimmer
    vec2 P = vec2(1.53, 1.55), s = q / P, i = floor(s), f = fract(s) * P, w = fwidth(q), e = min(f, P - f); float off = length(vW - cameraPosition), fine = 1. - smoothstep(2., 7., off), k = h21(i), wide = .007 + max(w.x, w.y) * .6, joint = (1. - smoothstep(wide * .6, wide * 1.4, min(e.x, e.y))) * min(1., .012 / wide + .12), h0 = vnoise(q * 130.);
    diffuseColor.rgb = c * mix(.94, 1.05, k) * mix(vec3(.9, .87, .85), vec3(1.07, 1.06, 1.04), fbm(q * .55 + 3.)) * (1. + (vnoise(q * 95.) + h0 - 1.) * .18 * fine) * mix(1., mix(.74, 1.22, smoothstep(.35, .65, vnoise(q * 21.))), .5 * smoothstep(.7, .82, vnoise(q * 58. + k * 9.)) * (1. - smoothstep(6., 22., off))) * (1. - .16 * smoothstep(.3, .62, vnoise(vec2(q.x * 2.6, q.y * .16)) * vnoise(vec2(q.x * 9., q.y * .35)))) * (1. - .55 * joint);
    rough_ = .93; gRel = (t * (h0 - vnoise(q * 130. + vec2(.4, 0.))) + vec3(0., 1., 0.) * (h0 - vnoise(q * 130. + vec2(0., .4)))) * .55 * fine; }
  else if (fin == 25) {      // metal panels 2.6 m long and 95 cm high, one above the other, with dark open joints
    vec2 s = q / vec2(2.6, .95), w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(1. - vec2(.012, .034) - w * 1.6, vec2(1.) - w * .4, f) * (1. - smoothstep(.25, .9, w)); diffuseColor.rgb = c * mix(mix(.95, 1.04, h21(floor(s))), 1., smoothstep(.3, .9, w.y)) * (1. - .5 * max(j.x, j.y)) * mix(.95, 1.03, vnoise(q * vec2(.9, .22))); }
  else if (fin == 19) {      // painted steel in the open: paint of several years, dark runs of rain, rust that bleeds here and there
    float big = fbm(vec2(vW.x + vW.z, q.y) * .23 + 4.), run = vnoise(vec2(q.x * 5.3, q.y * .4)) * vnoise(vec2(q.x * 1.3 + 7., q.y * .7)), rust = smoothstep(.76, .88, vnoise(vec2(vW.x * .8 - vW.z * .6, vW.y * .55 + vW.z * .2) + 11.)) * smoothstep(.34, .72, vnoise(vec2(q.x * 11., q.y * 1.6)));
    diffuseColor.rgb = mix(c * mix(.80, 1.12, big) * (1. - .34 * smoothstep(.22, .55, run)), vec3(.150, .062, .026) * mix(.6, 1.3, vnoise(q * 21.)), rust * .7); rough_ = mix(.52, .95, max(rust, .5 * big)); }
  else if (fin == 27) {      // old painted concrete in the rain: grey where the paint is thin, black runs of algae that start below ledges and fade out downwards
    float broad = fbm(vec2(q.x * .32, q.y * .10) + 9.), run = vnoise(vec2(q.x * 3.1, q.y * .17)) * .6 + vnoise(vec2(q.x * 8.7, q.y * .35)) * .4, spot = vnoise(vec2(q.x * 1.1 + 5., q.y * .42)), wet = smoothstep(.50, .74, spot) * smoothstep(.36, .62, run);
    diffuseColor.rgb = c * texture(uSurf, vec3(q / 4., 12.)).rgb / .68 * mix(.90, 1.06, broad); float g = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(g) * vec3(1.02, 1., .95), .55 * smoothstep(.42, .62, broad)), vec3(.055, .050, .042), wet * .62); rough_ = .95; }
  else if (fin == 18) {      // hammered metal panels, 3 m wide and a storey high, with soft ridges of mountains one behind the other. The glow is no light here: it says how far up a piece of four storeys this place is, and run where along the wall a joint stands
    vec2 s = vec2(q.x / 3. - run / 3.14159265, vKit.z * 4.), w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(1. - vec2(.014, .012) - w * 1.6, vec2(1.) - w * .4, f) * (1. - smoothstep(.25, .9, w)); lit_ = 0.; float k = floor(s.y + .0001), y = s.y - k, soft = .035 + w.y, x = q.x + k * 37.3, shade = 0.;
    for (int i = 0; i < 3; i++) { float o = float(i), a = x * (.17 + .07 * o) + o * 19.7, peak = 1. - abs(fract(a + .35 * vnoise(vec2(a, o))) * 2. - 1.), top_ = .74 - o * .20 + (peak - .5) * (.44 - .09 * o) + (vnoise(vec2(x * 1.3, o * 7.)) - .5) * .12 + (vnoise(vec2(x * 4.1, o * 5.)) - .5) * .045, in_ = smoothstep(top_ + soft, top_ - soft, y); shade = mix(shade, .20 + .08 * o - .30 * smoothstep(0., .45, top_ - y), in_); }
    float dent = vnoise(q * 9.) * .6 + vnoise(q * 21.) * .4; diffuseColor.rgb = c * (1. - max(shade, -.04) * (1. - smoothstep(.5, 1.6, w.y))) * mix(.965, 1.03, h21(floor(s))) * (1. - .62 * max(j.x, j.y)) * mix(1., mix(.88, 1.1, dent), near);
    gRel = (t * (vnoise((q + vec2(.05, 0.)) * 9.) - vnoise(q * 9.)) + vec3(0., vnoise((q + vec2(0., .05)) * 9.) - vnoise(q * 9.), 0.)) * -.2 * near; }
  else if (fin == 10) { vec2 s = q / (run > 3. ? .11 : .3), w = fwidth(s), f = abs(fract(s) - .5) * 2., j = smoothstep(vec2(.93) - w, vec2(1.), f); diffuseColor.rgb = c * mix(.85, 1.1, h21(floor(s))) * (1. - .4 * max(j.x, j.y) * (1. - smoothstep(.2, .8, w.x))); }
  else if (fin == 14 && run > 3.) {      // slates laid as diamonds, 26 cm wide
    vec2 s = vec2(q.x + q.y, q.y - q.x) / .368, w = fwidth(s), f = fract(s), l = smoothstep(.80, .94, f);
    diffuseColor.rgb = c * mix((1. - .5 * max(l.x, l.y)) * (1. + .16 * smoothstep(.10, .0, min(f.x, f.y))) * mix(.84, 1.13, h21(floor(s))), .92, smoothstep(.2, .8, max(w.x, w.y))) * mix(.9, 1.06, vnoise(q * .8)); }
  else if (fin == 13 || fin == 14 || fin == 29) {      // painted boards or shingles that lap over the row below: a fine shadow under every row, shingles also with staggered joints. 29: small wooden shingles in rows of 11.5 cm, as on old houses and churches
    vec2 s = q / (fin == 13 ? vec2(3.6, .16) : fin == 29 ? vec2(.17, .115) : vec2(.24, .2)), w = fwidth(s); float r = floor(s.y), x = s.x + h11(r + .5) * 3., far = smoothstep(.2, .7, w.y), lap = smoothstep(.80, .95, fract(s.y)), j = smoothstep(fin == 13 ? .992 : .9, 1., abs(fract(x) - .5) * 2.) * (1. - smoothstep(.15, .5, w.x));
    diffuseColor.rgb = c * mix((1. - .42 * max(lap, j * .8)) * mix(1., mix(.8, 1.14, h21(vec2(floor(x), r))), fin == 13 ? .25 : fin == 29 ? .6 : 1.), fin == 13 ? .94 : .9, far) * mix(.93, 1.05, vnoise(q * .8)); }
  else if (fin == 16) {      // pavers of 10 by 20 cm laid in a herringbone, with thin dark joints that fade out with distance
    vec2 u = q / .105, i = floor(u), f = u - i; float k = mod(i.x - i.y, 4.), lies = step(k, 1.5), w = max(fwidth(u.x), fwidth(u.y)), far = smoothstep(.12, .55, w); vec2 at = lies > .5 ? vec2(i.x - k, i.y) : vec2(i.x, i.y - (k < 2.5 ? 1. : 0.)), l = u - at, e = lies > .5 ? min(l, vec2(2., 1.) - l) : min(l, vec2(1., 2.) - l);
    float id = h21(at + .5), joint = (1. - smoothstep(.035, .075 + w, min(e.x, e.y))) * (1. - far); diffuseColor.rgb = c * mix(1., mix(.80, 1.16, id) * mix(.95, 1.05, vnoise(q * 60.)), 1. - far * .8) * mix(.92, 1.06, vnoise(p * .3)) * mix(1., .84, far) * mix(1., mix(.88, 1.1, h21(floor(q / .9))), .5 * smoothstep(.12, .55, w) * (1. - smoothstep(.25, 1., w * .12))) * (1. - .62 * joint); rough_ = mix(.92, .80, h21(at + 7.)); }
  else if (fin == 17) {      // smooth blocks of stone or glazed clay in even courses, 80 by 40 cm, or with run over 3 glazed bricks of 21 by 10 cm, with fine joints, and the faint runs of many years of rain
    vec2 s = q / (run > 3. ? vec2(.21, .104) : vec2(.8, .4)), w = fwidth(s); s.x += mod(floor(s.y), 2.) * .5; vec2 f = abs(fract(s) - .5) * 2., j = smoothstep(1. - vec2(.022, .05) - w * 1.6, vec2(1.) - w * .4, f); float far = smoothstep(.12, .6, max(w.x, w.y));
    diffuseColor.rgb = c * mix(mix(.93, 1.05, h21(floor(s))) * (1. - .27 * max(j.x, j.y)), .97, far) * mix(.88, 1.05, fbm(vec2(q.x * .55, q.y * .11) + 2.)); }
  else if (fin == 33 || fin == 21 || fin == 23 || fin == 26) {      // brick walls: courses of 7 cm with pale joints, a darker brick here and there, soot and rain marks; 33 mixes black, red, brown and buff bricks, 23 is the same under paint, 26 dark hard-burnt bricks between joints of pale mortar
    vec2 u = q / 2.; float r = floor(u.y * 28.), x = u.x * 9. + mod(r, 2.) * .5, far = (fin == 26 ? smoothstep(.12, .5, fwidth(u.y * 28.)) : smoothstep(.25, .9, fwidth(u.y * 28.))); vec2 e = vec2(fract(x), fract(u.y * 28.)); e = min(e, 1. - e); float joint = (1. - smoothstep(.05, .13, min(e.x * 3.1, e.y))) * (1. - far), k = h21(vec2(floor(x), r)), old = fin == 26 ? .8 : .22;
    float soil = mix(.80, 1.10, fbm(vec2(q.x * .35, q.y * .13) + 5.)) * mix(.93, 1.05, vnoise(q * 1.7)); vec3 b = c * mix(1., mix(.72, 1.2, k) * (k > .93 ? .68 : 1.), old * mix(1., .25, far)); if (fin == 33) b = c * mix(vec3(1.), k < .24 ? vec3(.42, .4, .42) : k < .48 ? vec3(.92, .7, .62) : k < .8 ? vec3(.98, 1., .98) : vec3(1.55, 1.62, 1.6), 1. - smoothstep(.7, 2., fwidth(u.y * 28.))); diffuseColor.rgb = mix(b, mix(c * .72, vec3(.30, .27, .235), fin == 26 ? .55 : .0), joint * .8) * soil * texture(uSurf, vec3(q / 1.3, 10.)).r / .79; rough_ = .92;
    vec2 n = (texture(uSurfN, vec3(u, 9.)).xy * 2. - 1.) * (1. - far) * (fin == 23 ? .5 : .8); gRel = t * n.x + vec3(0., n.y, 0.); }
  else if (fin == 22) {      // rough-faced stone blocks, 60 by 36 cm
    vec2 u = q / 1.8; vec3 tx = texture(uSurf, vec3(u, 11.)).rgb / .27; float far = smoothstep(.2, .8, fwidth(u.y * 5.)); diffuseColor.rgb = c * mix(vec3(1.), tx, .8) * mix(.80, 1.10, fbm(vec2(q.x * .4, q.y * .16) + 9.)); rough_ = .95; vec2 n = (texture(uSurfN, vec3(u, 11.)).xy * 2. - 1.) * (1. - far) * 1.4; gRel = t * n.x + vec3(0., n.y, 0.); }
  else if (fin == 28) {      // bare rock by the sea: greys in blotches and bands, dark cracks from top to bottom, yellow lichen, moss where rain stays, brown weed where the tide reaches. Seen from east and from north, blended by the way a place faces, so that nothing stretches
    vec3 r = vW; float e = smoothstep(.35, .65, abs(N.x) / (abs(N.x) + abs(N.z) + 1e-4)), y = r.y; vec2 a = vec2(r.x + r.z * .2, y), b = vec2(r.z + r.x * .2 + 40., y);
    float big = mix(fbm(a * vec2(.30, .17)), fbm(b * vec2(.30, .17)), e), small = mix(fbm(a * vec2(1.7, 1.1)), fbm(b * vec2(1.7, 1.1)), e), fine = mix(vnoise(a * vec2(11., 8.)), vnoise(b * vec2(11., 8.)), e);
    float split = mix(abs(vnoise(a * vec2(.8, .12) + small * .5) - .5), abs(vnoise(b * vec2(.8, .12) + small * .5) - .5), e);
    c *= mix(.50, 1.34, big) * mix(.62, 1.30, small) * mix(1., mix(.84, 1.14, fine), near) * mix(.38, 1., smoothstep(.0, .045, split)) * mix(.88, 1.08, vnoise(vec2(y * 2.1 + small * 1.5, 5.)));
    c = mix(c, vec3(.30, .235, .09), .5 * smoothstep(.58, .70, small) * smoothstep(.50, .64, big));
    float moss = smoothstep(.45, .78, N.y + (small - .5) * .9 + (big - .5) * .5) * smoothstep(3., 6., y); c = mix(c, mix(vec3(.036, .048, .016), vec3(.090, .102, .032), fine), moss * .8);
    float weed = smoothstep(2.5, 1.3, y + (small - .5) * 1.8); c = mix(c, mix(vec3(.022, .019, .009), vec3(.070, .054, .021), fine), weed * .92); diffuseColor.rgb = c; rough_ = mix(.97, .62, weed);
    vec3 o = r * 2.7; float h0 = vnoise(vec2(o.x + o.z * .6, o.y)); gRel = vec3(h0 - vnoise(vec2(o.x + .3 + o.z * .6, o.y)), h0 - vnoise(vec2(o.x + o.z * .6, o.y + .3)), h0 - vnoise(vec2(o.x + o.z * .6 + .18, o.y))) * 1.1 * near; }
  else if (fin == 34) {      // granite split into blocks by hand: grey with black and white grains, clouds of damp and lichen, dents. The sides show the halves of the drill holes and hold more dirt, the sea stains what it reaches
    float off = length(vW - cameraPosition), fine = 1. - smoothstep(2.5, 13., off), mid = 1. - smoothstep(12., 70., off), cloud = fbm(q * .8 + 2.), dent = vnoise(q * 5.5) * .6 + vnoise(q * 14.) * .4, grain = vnoise(q * 75. + 9.), side = 1. - smoothstep(.5, .75, abs(N.y));
    c *= mix(.70, 1.20, cloud) * mix(1., mix(.74, 1.24, dent), .35 + .5 * mid) * mix(1., mix(.60, 1.38, grain), .8 * fine) * (1. - .55 * smoothstep(.70, .80, vnoise(q * 118.)) * fine) * (1. + .4 * smoothstep(.72, .82, vnoise(q * 96. + 30.)) * fine) * (1. - .34 * smoothstep(.52, .70, fbm(q * 1.9 + 11.)) * mix(.4, 1., mid));
    float s = q.x / .16, w = fwidth(s), hole = smoothstep(.62, .95, abs(fract(s) - .5) * 2.) * (1. - smoothstep(.25, .8, w)) * step(.6, h11(floor(q.x / 1.9) + 3.)); c *= mix(1., (1. - .30 * hole * vnoise(q * vec2(3., 1.3) + 5.)) * mix(.55, .95, vnoise(vec2(q.x * 2.3, q.y * .7))), side);
    float sea = smoothstep(1.3, .5, vW.y + (vnoise(q * 2.2) - .5) * .5); c = mix(c, mix(vec3(.030, .034, .022), vec3(.085, .090, .066), dent), sea * .82); diffuseColor.rgb = c; rough_ = mix(.93, .7, sea);
    vec2 b = q * 5.5, e = q * 14.; float h0 = vnoise(b) + vnoise(e) * .5; vec2 n = vec2(h0 - vnoise(b + vec2(.3, 0.)) - vnoise(e + vec2(.3, 0.)) * .5, h0 - vnoise(b + vec2(0., .3)) - vnoise(e + vec2(0., .3)) * .5) * mix(.9, 1.5, side) * mid; gRel = side > .5 ? t * n.x + vec3(0., n.y, 0.) : vec3(d.x, 0., -d.y) * n.x + vec3(-d.y, 0., -d.x) * n.y; }
  else if (fin == 35) {      // a beach of small pebbles: finer ones between coarser ones, broad drifts, wet and dark where the sea was last, with a thin line of weed
    vec2 u = q / 1.3, w = q.yx / 2.3 + .37; vec3 a = texture(uSurf, vec3(u, 7.)).rgb, b = texture(uSurf, vec3(w, 7.)).rgb; float drift = fbm(p * .55 + 7.), wet = smoothstep(1.05, .6, vW.y + (vnoise(p * .6) - .5) * .4), weed = smoothstep(.10, .03, abs(vW.y - 1.02 + (fbm(p * .8) - .5) * .35)) * step(vW.y, 2.) * smoothstep(.45, .6, vnoise(p * 7.));
    diffuseColor.rgb = c * mix(a, b, smoothstep(.4, .6, drift)) / vec3(.258, .235, .198) * mix(.72, 1.16, drift) * mix(1., .5, wet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.030, .026, .014), weed * .7); rough_ = mix(.95, .55, wet);
    vec2 n = (texture(uSurfN, vec3(u, 7.)).xy * 2. - 1.) * near; gRel = vec3(n.x, 0., -n.y); }
  else if (fin == 37) {      // crushed stone, rolled firm: fine grit with coarser chips on it, pale where many feet go, darker and damp in the hollows, here and there moss or a few leaves
    vec2 u = q / .74; vec3 a = texture(uSurf, vec3(u, 7.)).rgb / vec3(.258, .235, .198); float off = length(vW - cameraPosition), fine = 1. - smoothstep(6., 26., off), big = fbm(p * .16 + 5.), mid = fbm(p * .75 + 21.), trod = smoothstep(.42, .66, big), chip = smoothstep(.80, .92, vnoise(p * 23.)) * fine;
    c *= mix(vec3(1.), a, .30 + .32 * fine) * mix(.80, 1.13, trod) * mix(.88, 1.09, mid) * mix(vec3(1.), vec3(.90, .84, .74), smoothstep(.52, .36, big) * .7) * (1. + (chip - .06) * .34);
    float moss = smoothstep(.60, .74, fbm(p * .42 + 60.)) * smoothstep(.35, .6, vnoise(p * 3.1)) * (1. - trod), leaf = step(.965, h21(floor(p * 9.) + 3.)) * smoothstep(.5, .7, vnoise(p * .5 + 80.)) * smoothstep(.42, .2, length(fract(p * 9.) - .5)) * fine; c = mix(c, vec3(.085, .095, .040), moss * .45); c = mix(c, vec3(.16, .085, .030), leaf * .7);
    diffuseColor.rgb = c * mix(1., .72, uWet); rough_ = mix(.96, .8, uWet); vec2 n = (texture(uSurfN, vec3(u, 7.)).xy * 2. - 1.) * near * .7; gRel = vec3(n.x, 0., -n.y); }
  else if (fin == 36) {      // a wall of natural stones: grey, dark and tan blocks of many sizes, none quite straight, in deep joints. Every field of 95 by 62 cm is split into two to four stones
    float deep = step(.1, run); q *= 1. + deep * run;
    vec2 u = q + (vec2(vnoise(q * 2.6), vnoise(q * 2.6 + 31.)) - .5) * .13, F = vec2(.95, .62), s = u / F; s.x += h11(floor(s.y) + 7.); vec2 i = floor(s), f = s - i; float a = mix(.34, .66, h21(i + 3.)), left = step(f.x, a), k = h21(i + vec2(left * 17., 5.)), b = mix(.36, .64, h21(i + vec2(left * 9., 11.))), two = step(.30, k), low = two * step(f.y, b);
    vec2 lo = vec2(left > .5 ? 0. : a, two * (1. - low) * b), hi = vec2(left > .5 ? a : 1., two * low > .5 ? b : 1.), e = min(f - lo, hi - f) * F; float near_ = min(e.x, e.y), w = max(fwidth(q.x), fwidth(q.y)), far = smoothstep(.12, .40, w), id = h21(i * 1.7 + vec2(left * 3.1, low * 7.3)), tone = h21(i + vec2(low * 5.7, left * 13.3)), joint = (1. - smoothstep(.006, .018 + w, near_)) * (1. - smoothstep(.02, .12, w)), face = vnoise(q * 9. + id * 40.) * .6 + vnoise(q * 27.) * .4;
    vec3 rock = tone < .5 ? vec3(.92, .95, .98) : tone < .72 ? vec3(.52, .53, .55) : tone < .9 ? vec3(1.22, 1.04, .80) : vec3(1.28, 1.24, 1.16); rock = mix(rock, mix(vec3(.96, .95, .93), rock, .55), deep); diffuseColor.rgb = c * mix(rock * mix(.80, 1.16, id), vec3(.93, .90, .87), far) * mix(1., mix(.72, 1.22, face), 1. - far * .7) * (1. - .66 * joint) * mix(.86, 1.05, fbm(vec2(q.x * .4, q.y * .16) + 9.)); rough_ = .96;
    vec2 n = (vec2(f.x - (lo.x + hi.x) * .5, f.y - (lo.y + hi.y) * .5) * 1.2 + (face - .5) * .7 + deep * .8 * (smoothstep(0., .05, (f - lo) * F) - smoothstep(0., .05, (hi - f) * F))) * (1. - far); gRel = t * n.x + vec3(0., n.y, 0.); }
  // what feet, rain and years leave on paving: broad stains, slabs relaid at another time, small dark spots
  if (N.y > .8 && (fin == 3 || fin == 16 || fin == 7 || fin == 9 || fin == 12 || fin == 32)) {
    float old = fbm(p * .13 + 3.), slab = h21(floor(p / 2.44)); diffuseColor.rgb *= mix(.80, 1.08, smoothstep(.28, .66, old)) * mix(.955, 1.035, slab) * mix(1., .86, smoothstep(.60, .74, vnoise(p * .55 + 40.)));
    if (near > .45) { vec2 i = floor(p * 1.4), o = h22(i + 9.); float d = length(fract(p * 1.4) - .2 - o * .6), z = mix(.02, .055, h21(i + 5.)); diffuseColor.rgb *= 1. - .38 * step(.62, h21(i)) * smoothstep(z + .012, z - .012, d) * smoothstep(.45, .7, near); }
  }
}
else if (vKit.x < .135 && vKit.z > .12 && vKit.y < .9 && abs(N.y) < .6) {      // a window with the light on: dark or mirrored glass by day, a room behind it after dark. A model doesn't say where its floors are, so the room is only hinted at: walls, furniture and lamps some way behind the pane, which move against it as one passes
  vec3 t = normalize(vec3(N.z, 0., -N.x)), v = normalize(vW - cameraPosition), c = diffuseColor.rgb; vec2 q = vec2(dot(vW, t), vW.y); float into = max(abs(dot(v, N)), .28), foot = length(fwidth(q)), far = smoothstep(.25, 1.2, foot);
  vec2 way = vec2(dot(v, t), v.y) / into, back = q + way * 3.4, mid = q + way * 1.7, up = q + way * 2.5; float room = floor(q.x / 6.4 + .3 * h11(floor(q.y / 3.6))), a = h21(vec2(room, floor(q.y / 3.6))), b = h11(a * 91.7 + 3.);
  vec3 wall = mix(vec3(.80, .55, .33), vec3(.78, .72, .60), b) * mix(.5, 1., a); float panel = h21(floor(back * vec2(.72, .38) + a * 40.)), thing = h21(floor(mid * vec2(1.35, .62) + b * 30.));
  vec3 seen = wall * mix(.62, 1.12, panel) * mix(1., .72, smoothstep(.6, .0, fract(back.y * .38 + a))); seen = mix(seen, wall * vec3(.22, .20, .20), step(.74, thing) * .85); seen = mix(seen, mix(vec3(.45, .16, .10), vec3(.10, .22, .30), b) * .8, step(.93, thing));
  vec2 l = abs(fract(up / vec2(2.3, 3.6) + a) - .5) * vec2(2.3, 3.6); float w = foot + .02, lamp = (1. - smoothstep(.34, .34 + w, l.x)) * (1. - smoothstep(.05, .05 + w, l.y)); seen += vec3(1., .86, .66) * lamp * 3.2;
  float folds = step(.70, h21(vec2(floor(q.x / 1.7), floor(q.y / 3.6) + 5.))); seen = mix(seen, wall * vec3(1.05, .98, .86) * (.62 + .12 * sin(q.x * 38.) * (1. - far)), folds * .9);      // curtains
  seen = mix(seen, wall * .74, far); vec3 tint = c / max(max(c.r, c.g), max(c.b, 1e-3)); seen *= mix(vec3(1.), tint, .35) * mix(.5, 1., smoothstep(.1, .8, vKit.z));
  diffuseColor.rgb = mix(mix(min(c, vec3(.045, .055, .062)), dot(c, vec3(.3, .55, .15)) * vec3(.84, 1.04, 1.26), smoothstep(.42, .6, vKit.y)) + seen * .012, seen * vec3(1.12, .90, .66) * .27 / (5. * vKit.z), smoothstep(.15, .6, uNight)); pane_ = 1.;      // glass like the panes beside it, for the mirror in kit.js
}`;

const P = (x, y, z) => [x, z, -y];
const mix = (a, b, t) => a + (b - a) * t; export const KERB = .15;          // everything beside a roadway stands this much higher
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

// how far the fourth corner of a panel lies above or below the plane through the other three, m
const bent = (a, b, c, d) => { const n = [0, 1, 2].map((k) => { const [i, j] = [(k + 1) % 3, (k + 2) % 3]; return (b[i] - a[i]) * (c[j] - a[j]) - (b[j] - a[j]) * (c[i] - a[i]); }); return Math.abs(n[2]) < .1 ? 0 : Math.abs([0, 1, 2].reduce((s, k) => s + n[k] * (d[k] - a[k]), 0) / n[2]); };

// does all of a piece lie on the outer side of one edge of the quad? Then there is nothing to cut, and most pieces are nowhere near
const beside = (poly, quad) => { for (let e = 0; e < 4; e++) { const a = quad[e], b = quad[(e + 1) % 4]; let out = true; for (let i = 0; i < poly.length && out; i++) out = (b[0] - a[0]) * (poly[i][1] - a[1]) - (b[1] - a[1]) * (poly[i][0] - a[0]) < 0; if (out) return true; } return false; };

// Keep only the common height of the two vertical edges of an upright panel. An arch, a gate
// or a row of pillars contributes just the pieces that were drawn. Never close the outline.
function panels(pos, segments) {
  for (let i = 0; i + 17 < pos.length; i += 9) {
    const x = pos[i], y = -pos[i + 2], a = pos[i + 3], b = -pos[i + 5];
    if (x !== pos[i + 9] || y !== -pos[i + 11] || pos[i + 1] !== pos[i + 10] ||
        pos[i + 6] !== pos[i + 12] || pos[i + 7] !== pos[i + 13] || pos[i + 8] !== pos[i + 14] ||
        a !== pos[i + 6] || b !== -pos[i + 8] || x !== pos[i + 15] || y !== -pos[i + 17]) continue;
    const low = Math.max(pos[i + 1], pos[i + 4]), high = Math.min(pos[i + 7], pos[i + 16]);
    if (high - low >= 1.6 && (x - a) ** 2 + (y - b) ** 2 >= .68 ** 2) segments.push(x, y, a, b, high, low);
    i += 9;
  }
}

export class Site {
  constructor(terrain) { this.terrain = terrain; this.lent = new Lent(true); this.kit = new Kit(); this.glass = new Kit(); this.shrubs = []; this.sparkling = []; this.flying = []; this.lace = new Kit(); this.thin = new Kit(); this.walls = []; this.rails = []; this.roofs = []; this.insides = []; this.floors = []; this.halls = []; this.extra = []; this.land = new Patches(); this.tiles = []; this.cut = []; this.beds = []; this.bands = []; this.lamps = []; this.moving = []; this.afloat = []; this.berth = null; this.berths = []; this.planes = []; this.spare = null; this.planted = []; this.feet = []; this.sides = []; this.wild = []; }

  // Only the permanent part of a landmark. Movable doors, rooms and later decoration
  // have their own sites and can still come and go without leaving a wall behind.
  exterior(build) {
    const walls = [], shafts = this.shafts = new Map(); this.upright = (pos) => panels(pos, walls);
    try { build(this); } finally { this.upright = this.shafts = null; }
    const faces = Float32Array.from(walls);
    if (shafts.size) faces.shafts = Array.from(shafts, ([stride, sides]) => [stride, Float32Array.from(sides)]);
    return faces;
  }

  // What is only built when somebody comes near, for those who want all of it: `steps` is a generator that adds it to the site it is given.
  // Whoever builds without looks (skin.js) takes the steps one at a time
  afterwards(steps) { (this.later ||= []).push((site) => { const work = steps(site); if (site.bare) return work; while (!work.next().done); }); }

  // triangles from a polygon whose corners are [x, y, z]; `up` false flips it to face down
  face(poly, style, up = true) {
    const p = area(poly) < 0 ? [...poly].reverse() : poly, tri = THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []), pos = [];
    for (const t of tri) for (const i of up ? t : [t[0], t[2], t[1]]) { const [x, y, z] = p[i]; pos.push(x, z, -y); } return this.raw(pos, style);
  }
  raw(pos, style, target = this.kit) { if (!style) return this; this.upright?.(pos); const g = weld(pos); g.userData.panel = true; target.take(g, style); return this; }
  // one four-sided panel, corners given counter-clockwise as seen from outside
  panel(a, b, c, d, style, target) { return this.raw([a[0], a[2], -a[1], b[0], b[2], -b[1], c[0], c[2], -c[1], a[0], a[2], -a[1], c[0], c[2], -c[1], d[0], d[2], -d[1]], style, target); }

  // a plate with its own height at every corner: a sloping roof, a floor, a deck
  slab(poly, thick, { top, edge = top, under = edge }) {
    const p = area(poly) < 0 ? [...poly].reverse() : poly; this.face(p, top); this.face(p.map(([x, y, z]) => [x, y, z - thick]), under, false);
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; this.panel([a[0], a[1], a[2] - thick], [b[0], b[1], b[2] - thick], b, a, edge); }); return this;
  }
  // straight prism between two heights
  prism(poly, z0, z1, style, { solid = false, top = style } = {}) { const p = area(poly) < 0 ? [...poly].reverse() : poly; this.slab(p.map(([x, y]) => [x, y, z1]), z1 - z0, { top, edge: style }); if (solid) this.solid(p, z1); return this; }
  solid(line, top, closed = true) { for (let i = 0; i < line.length - (closed ? 0 : 1); i++) { const a = line[i], b = line[(i + 1) % line.length]; this.walls.push(a[0], a[1], b[0], b[1], top); } if (closed) this.roofs.push(top, 1, line.length, ...line.flatMap(([x, y]) => [x, y]), 0); return this; }
  // A roof that is drawn already, level or a little sloping: from here on the city knows it, so one can land on it and get out. Not for canopies and glass
  // holes: outlines in a level one where no roof is drawn, such as skylights
  stand(poly, z, holes = []) {
    const p = poly.map(([x, y, h]) => [x, y, z ?? h]), top = Math.max(...p.map((q) => q[2])), level = p.every((q) => top - q[2] < .01), tri = level ? [] : THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []);
    this.roofs.push(top, 1 + holes.length, ...[p, ...holes].flatMap((l) => [l.length, ...l.flatMap(([x, y]) => [x, y])]), tri.length, ...tri.flatMap((t) => t.flatMap((i) => p[i]))); return this;
  }
  // Where nobody gets out of an aircraft because one counts as indoors there, such as a terrace of the rooms of this landmark: at(x, y, z) says it before any of them is loaded, from the plan that both share
  indoors(at) { this.insides.push(at); return this; }
  // --- built ground -------------------------------------------------------------------------------------------------
  // Surfaces to ride and walk on that replace the terrain below them: plazas, ramps, banks, steps. Pieces that touch share
  // their corners. A corner without a height takes the height of the street or path that it joins.
  height(p) { return p[2] ?? this.terrain.level(p[0], p[1]) + KERB; }
  tri(a, b, c, style, under = null) { const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-3) return; if (w < 0) [b, c] = [c, b]; if (style) this.pave([a, b, c], style); if (style?.tall) this.wild.push([a, b, c, style.c, style.tall]); this.land.add(a, b, c, under !== null); this.tiles.push([a, b, c, under, style]); }
  // Takes the mapped ground away without laying new ground, for example where a quay really is open water. The smooth terrain
  // still slopes up through there: a `bed` below the water tells whoever steps off that there is nothing to stand on.
  clear(poly, bed = null) { this.cut.push(poly); if (bed !== null) this.beds.push([poly, bed]); if (bed !== null) for (const t of THREE.ShapeUtils.triangulateShape(poly.map(([x, y]) => new THREE.Vector2(x, y)), [])) this.tri(...t.map((i) => [poly[i][0], poly[i][1], bed]), null); return this; }
  // one piece of ground from its outline; open edges to the terrain are followed every 3 m
  ground(poly, style, { under = null } = {}) {
    let p = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], n = a[2] == null && b[2] == null ? Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3) : 1; for (let k = 0; k < n; k++) p.push(k ? [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), null] : a); });
    p = p.map((q) => [q[0], q[1], this.height(q)]); if (area(p) < 0) p.reverse(); const laid = even(p, THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), [])); for (const [a, b, c] of laid.tri) this.tri(laid.p[a], laid.p[b], laid.p[c], style, under); return this;
  }
  // a run of cross-sections, each a list of corners from one side to the other: `styles` has one surface for each strip between them.
  // Between two corners without a height the edge follows the land too, or a slit opens where the land outside is higher than a straight line
  run(rows, styles, { step = 3, under = null } = {}) {
    let open = rows.map((r) => r.map((q) => q[2] == null)); rows = rows.map((r) => r.map((q) => [q[0], q[1], this.height(q)])); const land = (p) => [p[0], p[1], this.height([p[0], p[1]])]; if (!Array.isArray(styles)) styles = rows[0].slice(1).map(() => styles);
    // a wide strip that twists along the way is laid in narrower ones, or the light would show a fold across every piece
    const cuts = rows[0].slice(1).map((_, k) => { let wide = 0, twist = 0; rows.forEach((r, i) => { wide = Math.max(wide, Math.hypot(r[k + 1][0] - r[k][0], r[k + 1][1] - r[k][1])); const q = rows[i + 1]; if (q) twist = Math.max(twist, bent(r[k], r[k + 1], q[k + 1], q[k])); }); return twist > .02 && wide > 6 ? Math.ceil(wide / 4.5) : 1; });
    if (cuts.some((n) => n > 1)) { styles = cuts.flatMap((n, k) => Array(n).fill(styles[k])); const was = open, on = (i, k, m, n) => was[i][k + 1] && (m === n || was[i][k]); open = rows.map((r, i) => [was[i][0], ...cuts.flatMap((n, k) => Array.from({ length: n }, (_, m) => on(i, k, m + 1, n)))]); rows = rows.map((r, i) => [r[0], ...cuts.flatMap((n, k) => Array.from({ length: n }, (_, m) => { const p = [0, 1, 2].map((d) => mix(r[k][d], r[k + 1][d], (m + 1) / n)); return m + 1 < n && on(i, k, m + 1, n) ? land(p) : p; }))]); }
    const side = (a, b, on) => { const n = on ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)) : 1; return Array.from({ length: n + 1 }, (_, m) => (m === 0 ? a : m === n ? b : land([mix(a[0], b[0], m / n), mix(a[1], b[1], m / n)]))); };
    for (let i = 0; i < rows.length - 1; i++) {
      const A = rows[i], B = rows[i + 1], n = Math.max(1, Math.round(Math.max(...A.map((a, k) => Math.hypot(a[0] - B[k][0], a[1] - B[k][1]))) / step)), free = (k, j) => (j === n || open[i][k]) && (j === 0 || open[i + 1][k]), at = (k, j) => { const p = [0, 1, 2].map((d) => mix(A[k][d], B[k][d], j / n)); return j > 0 && j < n && free(k, j) ? land(p) : p; };
      for (let j = 0; j < n; j++) for (let k = 0; k < A.length - 1; k++) {
        const [p, q] = [j, j + 1].map((l) => side(at(k, l), at(k + 1, l), free(k, l) && free(k + 1, l))), P1 = p.length - 1, Q1 = q.length - 1, st = styles[k]; if (P1 === Q1) { for (let m = 0; m < P1; m++) { this.tri(p[m], p[m + 1], q[m + 1], st, under); this.tri(p[m], q[m + 1], q[m], st, under); } continue; }
        for (let u = 0, v = 0; u < P1 || v < Q1;) if (v === Q1 || u < P1 && (u + 1) * Q1 <= (v + 1) * P1) { this.tri(p[u], p[u + 1], q[v], st, under); u++; } else { this.tri(p[u], q[v + 1], q[v], st, under); v++; }      // one side has more corners than the other
      }
    }
    return this;
  }
  // a cross-section split at the given fractions, for paths with several strips
  static across(a, b, cuts) { return cuts.map((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), a[2] == null || b[2] == null ? null : mix(a[2], b[2], t)]); }
  // steps from the edge a0-a1 up to the edge b0-b1; wheels and feet feel a slope. Without a style they only carry, as every surface here
  steps(a0, a1, b0, b1, style, { rise = .165, under = null } = {}) {
    if ((a1[0] - a0[0]) * (b0[1] - a0[1]) - (a1[1] - a0[1]) * (b0[0] - a0[0]) > 0) [a0, a1, b0, b1] = [a1, a0, b1, b0];      // so that every riser faces whoever comes up
    [a0, a1, b0, b1] = [a0, a1, b0, b1].map((q) => [q[0], q[1], this.height(q)]); const n = Math.max(1, Math.round((b0[2] - a0[2]) / rise)), at = (p, q, t, z) => [mix(p[0], q[0], t), mix(p[1], q[1], t), z], z = (t) => [mix(a0[2], b0[2], t), mix(a1[2], b1[2], t)];
    const face = style?.finish === FINISH.concrete ? { c: '#' + new THREE.Color(style.c).multiplyScalar(.8).getHexString(), r: style.r } : style;      // the runs of rain on a wall would make a flight look like one, and the front of a step is never as bright as its top
    for (let i = 0; i < n; i++) { const [l0, l1] = z(i / n), [h0, h1] = z((i + 1) / n); this.panel(at(a1, b1, i / n, l1), at(a0, b0, i / n, l0), at(a0, b0, i / n, h0), at(a1, b1, i / n, h1), face); this.raw([at(a1, b1, i / n, h1), at(a0, b0, i / n, h0), at(a1, b1, (i + 1) / n, h1), at(a1, b1, (i + 1) / n, h1), at(a0, b0, i / n, h0), at(a0, b0, (i + 1) / n, h0)].flatMap((q) => P(...q)), style);
      this.raw([at(a0, b0, i / n, h0), at(a0, b0, i / n, l0), at(a0, b0, (i + 1) / n, h0), at(a1, b1, i / n, l1), at(a1, b1, i / n, h1), at(a1, b1, (i + 1) / n, h1)].flatMap((q) => P(...q)), style); }      // the small triangles at both ends of a step
    this.tri(a0, a1, b1, null, under); this.tri(a0, b1, b0, null, under); return this;
  }
  // Bands of another surface within the ground that `make` lays, such as a bike path across a plaza: [{ line, width, style, on }].
  // The ground is cut along them, so nothing lies on top of anything else and nothing can flicker. `on` limits a band to one
  // surface. Where two bands cross, the first one stays whole.
  inlay(bands, make) {
    const was = this.bands; this.bands = bands.flatMap(({ line, width, style, on }) => {
      const side = line.map((q, i) => { const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, d = dir(line[Math.max(0, i - 1)], line[Math.max(1, i)]), e = dir(line[Math.min(i, line.length - 2)], line[Math.min(i + 1, line.length - 1)]), k = width / 2 / Math.max(.3, 1 + d[0] * e[0] + d[1] * e[1]), n = [-(d[1] + e[1]) * k, (d[0] + e[0]) * k]; return [[q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]]; });
      return line.slice(1).map((_, i) => ({ quad: [side[i][0], side[i + 1][0], side[i + 1][1], side[i][1]], style, on }));
    }); make(this); this.bands = was; return this;
  }
  pave(poly, style, from = 0) {
    for (let i = from; i < this.bands.length; i++) {
      const { quad, style: other, on } = this.bands[i]; if ((on && on !== style) || beside(poly, quad)) continue; let rest = poly; const off = [];
      for (let e = 0; e < 4 && rest; e++) { const a = quad[e], b = quad[(e + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, far = rest.map((p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l), part = (s) => { const o = []; rest.forEach((p, j) => { const k = (j + 1) % rest.length, q = rest[k], x = far[j] * s, y = far[k] * s; if (x >= 0) o.push(p); if (x * y < 0) { const t = x / (x - y); o.push([0, 1, 2].map((d) => mix(p[d], q[d], t))); } }); return o.length > 2 && area(o) > 1e-4 ? o : null; }; const out = part(-1); if (out) off.push(out); rest = part(1); }
      if (rest) { for (const o of off) this.pave(o, style, i + 1); poly = rest; style = other; break; }
    }
    for (let i = 1; i < poly.length - 1; i++) this.raw([...P(...poly[0]), ...P(...poly[i]), ...P(...poly[i + 1])], style);
  }
  // the same laid on top, 12 mm higher: only for what is seen from close by, further away it flickers
  overlay(line, width, style, lift = .012) {
    const pts = []; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (let k = 0; k < n + (i === line.length - 2); k++) pts.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
    const side = pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * width / 2, ny = (b[0] - a[0]) / l * width / 2; return [1, -1].map((e) => { const x = q[0] + nx * e, y = q[1] + ny * e; return [x, y, (this.land.at(x, y) ?? this.terrain.level(x, y) + KERB) + lift]; }); });
    for (let i = 0; i < side.length - 1; i++) this.raw([side[i][1], side[i + 1][1], side[i + 1][0], side[i][1], side[i + 1][0], side[i][0]].flatMap((q) => P(...q)), style); return this;
  }
  // how deep the land was cleared at a place, or null
  bed(x, y) { let low = null; for (const [p, z] of this.beds) { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) odd = !odd; if (odd) low = Math.min(low ?? z, z); } return low; }
  // Closes the built ground: where a piece ends above its neighbour, a wall goes down to it. `foot` is how far walls reach where nothing is below.
  // Where the mapped land was cleared down to a bed within a step of the edge, the wall goes down to that bed: the land measured there is no longer drawn.
  // `beside`: the height of ground at a place that this site doesn't know yet, because another model lays it or because it comes later; -Infinity where nothing has to rise to it, null for the mapped land.
  ledges(style, foot = -2, beside = () => null) {
    const seen = new Map(), key = (p) => `${Math.round(p[0] * 50)},${Math.round(p[1] * 50)},${Math.round(p[2] * 50)}`; for (const [a, b, c, u] of this.tiles) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const i = key(p), j = key(q), k = i < j ? i + '|' + j : j + '|' + i, o = seen.get(k); if (o) o.n++; else seen.set(k, { p, q, u, n: 1 }); }
    for (const { p, q, u, n } of seen.values()) {
      if (n > 1) continue; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 2)), nx = (q[1] - p[1]) / L * .06, ny = -(q[0] - p[0]) / L * .06, on = (t) => [0, 1, 2].map((d) => mix(p[d], q[d], t));
      for (const [e, f] of this.pieces(p, q, m, (near, z) => near === null ? 0 : near < z - .012 ? 1 : 2, .04)) {
        const [x0, y0, z] = on((e + f) / 2), x = x0 + nx, y = y0 + ny, a = on(e), b = on(f), near = this.land.at(x, y, z + .02, .02), out = near === null ? this.terrain.ground(x, y) + KERB : 0, dug = near === null ? this.bed(x + nx * 9, y + ny * 9) : null, low = near ?? Math.min(dug ?? 99, out < 1.6 ? foot : out);
        if (low < z - .012) {
          const base = u !== null ? z - u : Math.max((out && low === out ? Math.min(...[0, 1, 2.5, 4].map((d) => this.terrain.ground(x + nx / .06 * d, y + ny / .06 * d) + KERB)) : low) - .25, foot);      // beside a drop the land's own height, known every 4 m, lies too high right at the wall: its foot follows the ground a little further out
          this.panel([a[0], a[1], Math.min(base, a[2])], [b[0], b[1], Math.min(base, b[2])], b, a, style); if (z - low > .35 && u === null) this.walls.push(a[0], a[1], b[0], b[1], Math.min(a[2], b[2]) - .05);
        } else if (near === null && dug === null) {      // the mapped ground beside it stands higher: its side is closed, or one looks in under the lawn
          const high = (t) => { const s = on(t), h = beside(s[0] + nx, s[1] + ny) ?? (this.terrain.level ?? this.terrain.ground).call(this.terrain, s[0], s[1]) + KERB; return h > 1.6 ? [...s, Math.min(Math.max(h, s[2]), s[2] + .6)] : null; }, l = [e, (e + f) / 2, f].map(high); if (l.includes(null)) continue;
          const bent = Math.abs(l[0][3] - l[0][2] + l[2][3] - l[2][2] - 2 * (l[1][3] - l[1][2])) > .03, n = bent ? Math.ceil((f - e) * L / .5) : 1;      // its top follows that ground where it isn't even
          for (let i = 0, A = l[0]; i < n; i++) { const B = high(mix(e, f, (i + 1) / n)); if (B && A && Math.max(A[3] - A[2], B[3] - B[2]) > .03) this.panel(B.slice(0, 3), A.slice(0, 3), [A[0], A[1], A[3]], [B[0], B[1], B[3]], style); A = B; }
        }
      }
    }
    return this;
  }
  // An edge from p to q in m equal pieces, each of them cut once more where the built ground beside it begins, ends or changes sides: `kind` says what that ground is, from its height or null
  // and the height of the edge. Judged by its middle alone, a piece ran on past the end of its neighbour and stood in the open as a thin board.
  pieces(p, q, m, kind, reach) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L * .02, ny = -(q[0] - p[0]) / L * .02, beside = this.land.along(p[0] + nx, p[1] + ny, q[0] + nx, q[1] + ny); if (!beside.length) return Array.from({ length: m }, (_, i) => [i / m, (i + 1) / m]);
    const near = (t) => { const z = mix(p[2], q[2], t); let best = null, any = null; for (const o of beside) if (t >= o.from && t <= o.to) { const h = o.h + o.d * t; if (h <= z + reach && (best === null || h > best)) best = h; if (!o.over && (any === null || h > any)) any = h; } return kind(best ?? any, z); }, n = Math.max(1, Math.ceil(L / m / .25)) * m, cuts = [0];
    for (let i = 1, was = near(.5 / n); i <= n; i++) {
      if (i % (n / m) === 0) cuts.push(i / n); if (i === n) break; const is = near((i + .5) / n); if (is === was) continue;
      let a = (i - .5) / n, b = (i + .5) / n; while ((b - a) * L > .002) { const t = (a + b) / 2; if (near(t) === was) a = t; else b = t; } cuts.push(b); was = is;
    }
    cuts.sort((a, b) => a - b); const own = cuts.filter((t, i) => !i || t === 1 || (t - cuts[i - 1]) * L > .02 && (1 - t) * L > .02); return own.slice(1).map((t, i) => [own[i], t]);
  }
  // Where built ground meets the mapped ground: the mapped ground was cut out along the same outline, but its edge never fits to the centimetre, and through the slit one sees the sea.
  // Every free edge gets a strip of its own surface that runs on `wide` metres below its neighbour, and a face up or down to it where the two differ by a step.
  // Edges over water, and those `step` or more above or below the land, stay as they are: they need a real wall (`ledges`, `coping`). Not for floors beside a pond or a quay: the land there is not known to the decimetre.
  hem({ wide = .5, step = .7 } = {}) {
    const seen = new Map(), key = (p) => `${Math.round(p[0] * 50)},${Math.round(p[1] * 50)},${Math.round(p[2] * 50)}`, T = this.terrain, low = .05; for (const [a, b, c, , style] of this.tiles) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const i = key(p), j = key(q), k = i < j ? i + '|' + j : j + '|' + i, o = seen.get(k); if (o) o.n++; else seen.set(k, { p, q, style, n: 1 }); }
    for (const { p, q, style, n } of seen.values()) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (n > 1 || !style || L < .05) continue; const nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, at = (t, d, z) => [mix(p[0], q[0], t) + nx * d, mix(p[1], q[1], t) + ny * d, z], skin = { ...style, tall: 0 };
      for (const [e, f] of this.pieces(p, q, Math.ceil(L / 2.5), (near, z) => near === null || near <= z - step ? 0 : near < z - .02 ? 1 : 2, step)) {
        const ends = [e, f].map((t) => { const [x, y] = at(t, .06), z = mix(p[2], q[2], t); return { t, z, h: T.level(x, y) + KERB, wet: T.ground(x, y) < T.level(x, y) - .01 }; }), [x, y] = at((e + f) / 2, .06), z = (ends[0].z + ends[1].z) / 2, near = this.land.at(x, y, z + step, 0);
        if (near !== null && near > z - step) { if (near < z - .02) this.panel(at(ends[0].t, 0, near - .1), at(ends[1].t, 0, near - .1), at(ends[1].t, 0, ends[1].z), at(ends[0].t, 0, ends[0].z), skin); continue; }      // another piece of built ground, lower down
        if (ends.some((e) => e.wet || Math.abs(e.h - e.z) > step)) continue;
        const free = (d) => [0, .5, 1].every((t) => { const [u, v] = at(e + (f - e) * t, d); return T.ground(u, v) > T.level(u, v) - .01 && this.land.at(u, v) === null; }), reach = [1, .7, .4, .2].map((k) => k * wide).find((d) => free(d + .1) && free(d / 2)) || 0;      // over water, or where a stair goes down beside it, the strip would stand in the open
        const [a, b] = ends.map(({ t, z, h }) => { const top = h - low; return [at(t, 0, z), at(t, 0, top), at(t, Math.min(reach, wide * .4), top - KERB), at(t, reach, top - KERB)]; });      // it falls by a kerb at once, so that it stays below a street too
        if (ends.some((e) => Math.abs(e.z - e.h) > .02)) { if (z > ends[0].h - low) this.panel(a[1], b[1], b[0], a[0], skin); else this.panel(b[0], a[0], a[1], b[1], skin); }
        for (const k of [1, 2]) if (reach > (k - 1) * wide * .4) this.panel(a[k], a[k + 1], b[k + 1], b[k], skin);
      }
    }
    return this;
  }
  // a low wall, kerb or bench block standing on the ground along a line
  coping(line, h, w, style, { solid = true, sink = .3 } = {}) {
    // where two stretches meet, both end on the line that halves the corner, so that no notch and no overlap is left
    const n = line.length - 1, shut = n > 2 && Math.hypot(line[0][0] - line[n][0], line[0][1] - line[n][1]) < .01, side = (i) => { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2]; };
    const corner = (i, k) => { const o = shut ? (k + n) % n : k; if (o < 0 || o >= n) return null; const [p, q] = [side(i), side(o)], x = p[0] + q[0], y = p[1] + q[1], f = w * w / 2 / (x * x + y * y || 1e-9); return f > 2.5 ? null : [x * f, y * f]; };      // too sharp a corner stays as two square ends
    for (let i = 0; i < n; i++) { const [a, b] = [line[i], line[i + 1]].map((q) => [q[0], q[1], this.height(q)]), [nx, ny] = side(i), e = corner(i, i - 1), g = corner(i, i + 1), [ex, ey] = e || [nx, ny], [gx, gy] = g || [nx, ny], A = [a[0] + ex, a[1] + ey], B = [a[0] - ex, a[1] - ey], C = [b[0] - gx, b[1] - gy], D = [b[0] + gx, b[1] + gy], za = a[2], zb = b[2];
      this.panel([...B, za - sink], [...C, zb - sink], [...C, zb + h], [...B, za + h], style).panel([...D, zb - sink], [...A, za - sink], [...A, za + h], [...D, zb + h], style).panel([...A, za + h], [...B, za + h], [...C, zb + h], [...D, zb + h], style);
      if (!e) this.panel([...A, za - sink], [...B, za - sink], [...B, za + h], [...A, za + h], style); if (!g) this.panel([...C, zb - sink], [...D, zb - sink], [...D, zb + h], [...C, zb + h], style);
      if (h > .1 || sink > .5) this.sides.push([A, D, za + h, zb + h, nx, ny], [C, B, zb + h, za + h, -nx, -ny]); if (solid) this.walls.push(a[0], a[1], b[0], b[1], Math.max(za, zb) + h); } return this;
  }
  // The seawall rail: a round steel tube on dark flat posts that lean over the water, with thin bars between. Water is on the left of the line.
  seaRail(line, { top, post, bar }, { h = 1.08, bars = 6, lean = .22, every = 1.9 } = {}) {
    for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]].map((q) => [q[0], q[1], this.height(q)]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / every)), at = (t, z) => [mix(a[0], b[0], t) - uy * lean * z / h, mix(a[1], b[1], t) + ux * lean * z / h, mix(a[2], b[2], t) + z];
      this.rod(at(0, h), at(1, h), .05, top, 7); for (let k = 1; k <= bars; k++) this.rod(at(0, h * k / (bars + 1)), at(1, h * k / (bars + 1)), .009, bar, 3);
      for (let k = 0; k <= n; k++) { const t = k / n, e = .035 / L, f = (d, z, o) => { const q = at(t + d, z); return [q[0] + uy * o, q[1] - ux * o, q[2]]; }; for (const o of [0, .11]) this.panel(f(-e, 0, o), f(e, 0, o), f(e, h, o), f(-e, h, o), post); this.panel(f(-e, 0, 0), f(-e, 0, .11), f(-e, h, .11), f(-e, h, 0), post).panel(f(e, 0, 0), f(e, 0, .11), f(e, h, .11), f(e, h, 0), post); }
      this.rails.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + h, Math.min(a[2], b[2]) - .4); } return this;
  }

  // A tree of the city's own kind, h metres tall with a crown r wide each way. kind: 0 broadleaf, 1 conifer.
  // `z`: it stands at this height, in a planter or on a roof; otherwise on the ground
  tree(x, y, h, r = h * .32, kind = 0, z = null) { this.planted.push([x, y, h, r, kind, z]); return this; }
  // Leaves on a clipped shrub, standing at height z, r wide each way and h high; drawn only close by (undergrowth.js). `tone` in linear colour
  shrub(x, y, z, r, h, tone) { this.shrubs.push([x, y, z, r, h, tone]); return this; }
  // the cloths come a moment after the rest: they are not needed for the first picture
  hoist() { const g = new THREE.Group(), on = []; this.moving.push((dt, w) => { for (const f of on) f(dt, w); }); import('./flags.js').then(({ flags }) => g.add(flags(this.flying, on))).catch((e) => console.warn('flags', e)); return g; }
  // long grass on every piece of ground whose surface has `tall`, its height in metres (tall-grass.js)
  grow() { const { wild } = this, g = new THREE.Group(), on = []; this.moving.push(() => { for (const f of on) f(); }); import('./tall-grass.js').then(({ tallGrass }) => g.add(tallGrass(wild, on))).catch((e) => console.warn('grass', e)); return g; }
  // A flag of flags.js on a mast that stands at x, y: `top` is the height of its upper corner there, `long` its length in metres
  flag(design, x, y, top, long) { this.flying.push([design, x, y, top, long]); return this; }
  // A place for the seaplane: { x, y, a, gate: [x, y], name }, with the spot beside it where people get in and out.
  // Small bright lamps that belong to a building and are seen from far away at night: points [x, y, z], `size` in metres across the shine.
  // c can be the `now` of a Show, for lamps that change colour.
  sparks(points, { c = '#fff', size = .8, power = 1 } = {}) {
    if (c.isColor) this.extra.push(this.shine([[points, null, size]], c)); else this.sparkling.push([points, new THREE.Color(c).multiplyScalar(power), size]); return this;
  }
  // all lamps of a model in one drawing, each with its colour and size; `one`: a colour that changes, for all of them
  shine(lists, one = null) {
    const g = new THREE.BufferGeometry(), px = { value: 500 }, at = [], look = []; for (const [points, c, size] of lists) for (const [x, y, z] of points) { at.push(x, z, -y); look.push(c ? c.r : 1, c ? c.g : 1, c ? c.b : 1, size); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('look', new THREE.Float32BufferAttribute(look, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight, uPx: px, uC: { value: one || new THREE.Color(1, 1, 1) } },
      vertexShader: 'attribute vec4 look; uniform float uPx; varying float vF; varying vec3 vC; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float s = uPx * look.w / -p.z; gl_PointSize = clamp(s, 2.6, 90.); vF = clamp(s / 2.6, .3, 1.); vC = look.rgb; }',
      fragmentShader: 'uniform float uNight; uniform vec3 uC; varying float vF; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2., k = pow(max(1. - d, 0.), 2.4) * .8 + smoothstep(.42, .1, d); gl_FragColor = vec4(uC * vC * k * vF * uNight, 1.); }' }));
    m.renderOrder = 5; m.onBeforeRender = (r, _, cam) => { px.value = (r.tall || r.domElement.height) / 2 * cam.projectionMatrix.elements[5]; }; m.visible = U.uNight.value > .05; this.moving.push(() => { m.visible = U.uNight.value > .05; }); return m;
  }

  // The same for a helicopter on its pad: { x, y, z, a, ground: true, name }, with kind 'helicopter'.
  mooring(berth, kind = 'seaplane') { if (kind === 'seaplane') this.berth = berth; this.berths.push([kind, berth]); return this; }
  // Seaplanes at a dock, as for instances(). Every one can be boarded: `span` is its wingspan. The one marked `spare` lies at the
  // berth while the player is away with the plane from there.
  fleet(geo, list) {
    this.instances(geo, list); const m = this.extra.at(-1), M = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
    list.forEach((p, i) => { m.getMatrixAt(i, M); const at = M.clone(), q = { x: p.x, y: p.y, a: p.a, r: p.span * .42, h: 4, tone: p.tone, show: (on) => { m.setMatrixAt(i, on ? at : none); m.instanceMatrix.needsUpdate = true; } }; if (p.spare) this.spare = q; else this.planes.push(q); }); return this;
  }
  // something else that lies on the water, for others to keep clear of: a round patch and its height
  floats(x, y, r, h) { this.afloat.push([x, y, r, h]); return this; }

  // A light that shines at night: z is where it hangs, `h` how far that is above the ground it lights, `reach` how wide its pool is.
  // `glow` false for a hidden one, such as a strip below a bench: it lights the ground, but no bright point shows from afar.
  lamp(x, y, z, h, { reach = 13, power = 1, glow = true } = {}) { this.lamps.push({ x, y, z, h, reach, power, glow }); return this; }
  floor(poly, z) { this.floors.push({ poly: poly.map(([x, y]) => [x, y]), z }); return this; }
  // Something stands here: the ground around its foot gets a soft dark rim, wherever ground of this site lies right below it.
  foot(poly, z) { this.feet.push([poly, z]); return this; }
  rims() {
    const pos = [], col = [], idx = [], seen = new Map(), REACH = .42, dot = (q, v) => { const k = q.map((n) => Math.round(n * 100)).join() + v; let i = seen.get(k); if (i === undefined) { seen.set(k, i = col.length); pos.push(...P(...q)); col.push(v); } idx.push(i); };
    for (const [poly, z] of this.feet) {
      const p = area(poly) < 0 ? [...poly].reverse() : poly, n = p.length, dir = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
      const on = ([x, y]) => { const h = this.land.at(x, y, z + .45); return h === null || Math.abs(h - z) > .5 ? null : h + .014; };
      const rim = p.map((a, i) => { const u = dir[(i + n - 1) % n], v = dir[i], k = REACH / Math.max(.5, 1 + u[0] * v[0] + u[1] * v[1]), o = [a[0] + (u[0] + v[0]) * k, a[1] + (u[1] + v[1]) * k], h = on(o); return h === null ? null : [[...a, on(a) ?? h], [...o, h]]; });
      for (let i = 0; i < n; i++) { const a = rim[i], b = rim[(i + 1) % n]; if (!a || !b || Math.abs(a[1][2] - b[1][2]) > .6) continue; for (const [q, v] of [[a[0], .5], [a[1], 0], [b[1], 0], [a[0], .5], [b[1], 0], [b[0], .5]]) dot(q, v); }
    }
    // and along both sides of a wall, in short pieces that follow the ground
    for (const [a, b, za, zb, nx, ny] of this.sides) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 2)), w = Math.hypot(nx, ny) || 1, ux = nx / w * REACH, uy = ny / w * REACH; let last = null; if (l < .05) continue;
      for (let i = 0; i <= n; i++) { const t = Math.min(.995, Math.max(.005, i / n)), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, top = za + (zb - za) * t, h = this.land.at(x + ux * .1, y + uy * .1, top), g = this.land.at(x + ux, y + uy, top), now = h === null || g === null || top - h < .1 || Math.abs(g - h) > .3 ? null : [[x, y, h + .014], [x + ux, y + uy, g + .014]];
        if (now && last && Math.abs(now[0][2] - last[0][2]) < 1) for (const [q, v] of [[last[0], .5], [last[1], 0], [now[1], 0], [last[0], .5], [now[1], 0], [now[0], .5]]) dot(q, v); last = now; }
    }
    if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Uint8BufferAttribute(col.flatMap((v) => [0, 0, 0, v * 255]), 4, true)); g.setIndex(idx); const m = new THREE.Mesh(g, RIM ||= rimMaterial()); m.renderOrder = 1;
    g.computeBoundingBox(); const { min, max } = g.boundingBox; this.moving.push((dt, w) => { m.visible = Math.hypot(Math.max(min.x - w.x, 0, w.x - max.x), Math.max(min.z + w.y, 0, -w.y - max.z)) < 80; }); return m;      // too fine to see from further off
  }
  rod(a, b, r, style, sides = 8, open = false) { const [u, v] = a[2] < b[2] ? [a, b] : [b, a]; if (r > .09 && v[2] - u[2] > 1.4 * Math.hypot(v[0] - u[0], v[1] - u[1])) this.foot(Array.from({ length: 8 }, (_, i) => [u[0] + Math.cos(i * Math.PI / 4) * r, u[1] + Math.sin(i * Math.PI / 4) * r]), u[2]); this.kit.rod(P(...a), P(...b), r, style, sides, open); return this; }
  box(x, y, z, l, w, h, style, a = 0) { if (h > .12 && Math.min(l, w) > .1) { const c = Math.cos(a), t = Math.sin(a); this.foot([[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [x + (i * l * c - j * w * t) / 2, y + (i * l * t + j * w * c) / 2]), z); } this.kit.box(l, h, w, style, x, z + h / 2, -y, 0, a, 0); return this; }

  // Glass wall leaning from a base edge a0-a1 to a top edge b0-b1, with a frame and floor lines.
  curtain(a0, a1, b0, b1, { bay = 3, row = 1.5, levels = [], glass, frame, band }) {
    const at = (u, v) => [0, 1, 2].map((k) => mix(mix(a0[k], a1[k], u), mix(b0[k], b1[k], u), v)), L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), n = Math.max(1, Math.round(L / bay)), h = Math.max(b0[2] - a0[2], b1[2] - a1[2]);
    this.panel(a0, a1, b1, b0, glass, this.glass); for (let i = 0; i <= n; i++) this.rod(at(i / n, 0), at(i / n, 1), .06, frame, 4);
    for (let z = row; z < h - .3; z += row) this.rod(at(0, z / h), at(1, z / h), .035, frame, 4);
    const nx = (a1[1] - a0[1]) / L * .12, ny = -(a1[0] - a0[0]) / L * .12; for (const [z, t = .8] of levels) { const v = (z - a0[2]) / (b0[2] - a0[2]), w = (z - a1[2]) / (b1[2] - a1[2]); if (v <= 0 || w <= 0 || v >= 1 || w >= 1) continue; const q = (u, f, dz) => { const p = at(u, f); return [p[0] + nx, p[1] + ny, p[2] + dz]; }; this.panel(q(0, v, -t), q(1, w, -t), q(1, w, 0), q(0, v, 0), band); }
    return this;
  }
  // storeys as ribbons: white floor edges with glass set back between them; outline as [x, y]. `lit`: the glass of a room with the light on, for `share` of the windows, each `bay` wide
  ribbons(poly, z0, z1, { floor = 3.1, band = 1.1, back = .35, wall, glass, roof = wall, parapet = .9, lit = null, share = .3, bay = 3.6 }) {
    const p = area(poly) < 0 ? [...poly].reverse() : poly, n = Math.max(1, Math.round((z1 - z0) / floor)), h = (z1 - z0) / n, N = p.length, dir = (i) => { const a = p[i], b = p[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const inset = p.map((q, i) => { const a = dir((i + N - 1) % N), b = dir(i), k = Math.max(.35, 1 + a[0] * b[0] + a[1] * b[1]); return [q[0] + (a[0] + b[0]) / k * back, q[1] + (a[1] + b[1]) / k * back]; });
    for (let f = 0; f <= n; f++) { const z = z0 + f * h, lo = f ? z - band * .55 : z, hi = f < n ? z + band * .45 : z + parapet; for (let i = 0; i < N; i++) { const a = p[i], b = p[(i + 1) % N], c = inset[i], d = inset[(i + 1) % N]; this.panel([...a, lo], [...b, lo], [...b, hi], [...a, hi], wall); this.panel([...a, hi], [...b, hi], [...d, hi], [...c, hi], wall); if (f) this.panel([...b, lo], [...a, lo], [...c, lo], [...d, lo], wall); if (f < n) this.windows([...c, hi], [...d, hi], [...d, z + h - band * .55], [...c, z + h - band * .55], glass, { lit, share, bay, id: f * 31 + i + z0 }); } }
    return this.face(p.map(([x, y]) => [x, y, z1]), roof);
  }
  // a stretch of glass in which some windows have the light on, always the same ones
  windows(a, b, c, d, glass, { lit = null, share = .3, bay = 3.6, id = 0 } = {}) {
    const n = lit ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / bay)) : 1, at = (p, q, t) => p.map((v, k) => mix(v, q[k], t)), on = (i) => { const h = Math.sin(i * 127.1 + id * 311.7) * 43758.5453; return !!lit && h - Math.floor(h) < share; };
    for (let i = 0; i < n;) { let k = i + 1; while (k < n && on(k) === on(i) && !on(i)) k++; this.panel(at(a, b, i / n), at(a, b, k / n), at(d, c, k / n), at(d, c, i / n), on(i) ? lit : glass); i = k; } return this;
  }
  railing(line, h = 1.1, style, post = 2.4) { for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / post)), at = (t, dz) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) + dz]; this.rails.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]) + h, Math.min(a[2], b[2]) - .4); this.rod(at(0, h), at(1, h), .035, style, 6).rod(at(0, h * .5), at(1, h * .5), .015, style, 4, true).rod(at(0, h * .2), at(1, h * .2), .015, style, 4, true); for (let k = 0; k <= n; k++) this.rod(at(k / n, 0), at(k / n, h), .025, style, 4, true); } return this; }

  // many copies of one shape, in up to four stretches where there are thousands, so that those out of sight cost nothing: [{ x, y, z, a: heading, s: scale or [along, up, across], tone: colour of its painted parts }]
  // finish: the shape has one of the finishes above, such as columns of stone
  // stone: boulders of the shore, see shorerocks.js
  instances(geo, list, { finish = false, stone = false } = {}) {
    if (stone) return this.copies(geo, list, false, PEBBLE ||= kitMaterial({ key: 'prop', slim: true })); if (list.length < 1500) return this.copies(geo, list, finish); const span = (k) => { let a = Infinity, b = -Infinity; for (const p of list) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return [a, b - a]; }, x = span('x'), y = span('y'), k = x[1] > y[1] ? 'x' : 'y', [from, long] = k === 'x' ? x : y, n = Math.min(4, Math.ceil(long / 250) || 1);
    for (let i = 0; i < n; i++) { const l = list.filter((p) => Math.min(n - 1, Math.floor((p[k] - from) / (long || 1) * n)) === i); if (l.length) this.copies(i ? geo.clone() : geo, l, finish); } return this;
  }
  copies(geo, list, finish, mat) {
    const m = new THREE.InstancedMesh(slim(geo, this.lent), mat || (finish ? COPIES ||= siteMaterial('copies') : INST ||= smallMaterial()), list.length), t = new Float32Array(list.length * 4), M = new THREE.Matrix4(), c = new THREE.Color(); list.forEach(({ x, y, z, a = 0, s = 1, tone = '#fff' }, i) => { m.setMatrixAt(i, M.makeRotationY(a).scale(new THREE.Vector3(...(s.length ? s : [s, s, s]))).setPosition(x, z, -y)); c.set(tone); t.set([c.r, c.g, c.b, 1], i * 4); });
    m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(t, 4)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.computeBoundingBox(); this.extra.push(shadeNear(dwindle(m, list))); return this;
  }

  // the copies made last get a simpler shape from `far` metres away: a shrub of 80 triangles is two dots wide there, and there are hundreds.
  // A slightly smaller one of the same kind throws the shadow at any distance, for every copy is drawn again for each of the sun's two shadow maps
  simpler(geo, [x, y], far = 350) { const near = this.extra.at(-1), show = plainer(near, slim(geo.clone(), this.lent), slim(geo.clone().scale(.94, .94, .94), this.lent)); this.moving.push((dt, w) => show(Math.hypot(w.x - x, w.y - y) >= far)); return this; }

  // one separate object that a model wants to move by itself; add what moves it to `moving`, called every frame
  part(make, { glass = false } = {}) { const k = new Kit(); make(k); const m = new THREE.Mesh(slim(k.build(), this.lent), glass ? THIN ||= glassMaterial(.3) : INST ||= smallMaterial()); m.castShadow = !glass; m.receiveShadow = true; if (glass) m.renderOrder = 3; this.extra.push(m); return m; }

  // The city has walls, roofs and ground of its own by now. What a model leaves behind for later, a door that opens or a street that is made when somebody comes, holds on to its whole site, so the lists that nobody reads again are let go
  over() { for (const k of ['tiles', 'feet', 'sides', 'wild', 'walls', 'rails', 'roofs']) this[k] = []; this.land = this.terrain.land || this.land; }

  finish() { return whole(this.finishing()); }
  // the same with pauses, for what is put together while somebody rides up to it, see bits.js
  *finishing() {
    if (this.passing && this.once) throw new Error('What stands only for a while is put together once: a second group would lose its colours with the first'); this.once = true;
    for (const end of this.ending || []) end();      // what collected its parts by itself hands them over
    const { lent } = this, g = new THREE.Group(), add = function* (geo, mat, cast) { const m = yield* packing(new THREE.Mesh(yield* slimming(geo, lent), mat)); m.castShadow = cast; m.receiveShadow = true; g.add(m); yield; return m; };
    if (this.kit.parts.length) { let all = yield* this.kit.building(); if (this.afar) all = yield* slimming(all, lent); const large = all.index.count > LARGE, afar = this.afar && !large && simple(all), meshes = []; for (const part of yield* splitting(all)) meshes.push(lighten(yield* add(this.afar && large ? aside(part, undefined, this.cubes) : part, OPAQUE ||= siteMaterial(), true))); if (this.afar && large) for (const m of meshes) this.packed?.add(m); if (afar) g.userData.afar = { ...afar, meshes }; }
    if (this.lace.parts.length) lighten(yield* add(yield* this.lace.building(), LACE ||= siteMaterial('lace', BARS), false));      // railings: no solid shadow from what is mostly air
    // The glass of lobbies and shops at the sidewalk costs a drawing of its own, so from afar, where it is a few pixels high, it is left out.
    if (this.glass.parts.length) {
      const street = this.glass.parts.every((p) => p.userData.street), m = yield* add(yield* this.glass.building(), GLASS ||= glassMaterial(), false); once(m, 1); m.userData.roofing = true;
      if (street) { const { center: c, radius } = m.geometry.boundingSphere, k = m.scale.x, x = c.x * k + m.position.x, y = -c.z * k - m.position.z; this.moving.push((dt, w) => { m.visible = Math.hypot(w.x - x, w.y - y) < radius * k + STREET; }); }
    }
    if (this.thin.parts.length) { const m = yield* add(yield* this.thin.building(), THIN ||= glassMaterial(.3), false); once(m, .3); m.userData.roofing = true; }      // shop windows that show the room behind
    if (this.sparkling.length) this.extra.push(this.shine(this.sparkling));
    if (this.flying.length) this.extra.push(this.hoist());
    if (this.wild.length) this.extra.push(this.grow());
    for (const m of g.children) soon(m.geometry); const rims = this.rims(); if (rims) g.add(rims); for (const o of this.extra) if (!o.parent) g.add(o); for (const o of g.children) if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.geometry.index && !o.geometry.isInstancedBufferGeometry) speck(o); for (const o of g.children) if (o.isMesh && o.frustumCulled && (!o.isInstancedMesh || o.boundingBox) && !o.geometry.isInstancedBufferGeometry) hide(o); if (!lent.keep) g.userData.lent = lent; return g;        // a part that a model hung in a group of its own, like the hands of a clock, stays there
  }
}
const STREET = 260;      // metres from which the glass at the sidewalk is drawn
let OPAQUE, LACE, GLASS, INST, COPIES, PEBBLE, THIN, RIM;
const smallMaterial = () => kitMaterial({ key: 'small', slim: true });
const rimMaterial = () => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${closer((2 + FACING_RANK).toFixed(2))}`); }; return m; };
// one ready shape with the surface of a landmark, for those who join shapes themselves (see later.js)
export const surfaced = (geo, lent) => { const m = pack(new THREE.Mesh(slim(geo, lent), OPAQUE ||= siteMaterial())); m.receiveShadow = true; return m; };
// Railings of thin upright bars, from afar just a thin veil, have a material of their own. One `discard` in a material keeps
// graphics chips (Apple's and those of phones above all) from skipping what is hidden behind something else, for all it draws.
const BARS = `if (int(vKit.w) == ${FINISH.bars}) { float s_ = dot(vW, normalize(vec3(N.z, 0., -N.x))) / .115, w_ = fwidth(s_); if (w_ < .7 ? abs(fract(s_) - .5) > .11 + w_ * .25 : fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))) > .3) discard; }`;
// Two faces back to back in one place (a wall above the roof that two neighbours share, a roof seen from above and from inside) are both drawn from either side, and would take
// turns. The one that looks at the viewer lies half a rank nearer. Never the other one further away: it would fall behind what core/front.js has drawn ahead of it.
export const FACING_RANK = .5;
const siteMaterial = (key = 'site', more = '') => kitMaterial({ key, slim: true, finish: FINISHES + more, std: { side: THREE.DoubleSide }, patch: { vEnd: closer('floor(kit.x * .5) + ' + FACING_RANK.toFixed(2) + ' * step(0., dot(vWN, cameraPosition - vW))'), contact: true, fPars: WILD + 'varying vec4 vKit; varying vec3 vTone; vec3 gRel;', fNormal: 'normal = normalize(normal + (viewMatrix * vec4(gRel, 0.)).xyz);' } });

// Glass is drawn twice, first the panes that turn their back, so that the nearest lies on top. From far away nobody can tell, and once will do.
const ONCE = {}, once = (m, k) => { const near = m.material, far = ONCE[k] ||= Object.assign(glassMaterial(k), { forceSinglePass: true }); m.material = far; m.renderOrder = 3; m.onBeforeRender = (r, s, camera) => { m.material = away(m, camera) > 400 ? far : near; }; };
export const clearGlass = () => (THIN ||= glassMaterial(.3));
// Clear glass with a coating, as in front of halls and offices: by day it mirrors the sky with its clouds and the city across
// the water, each pane bent and tilted a little of its own, and shows little of what is behind. At night it is the other way round.
function glassMaterial(k = 1) {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .04, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }), compact({
    key: 'siteglass' + k, uniforms: { uThin: { value: k } }, shadowAt: 'vW + N * 3.', vPars: 'varying vec3 vHall;', vMain: 'vHall = vec3(step(29.5, kit.w), kit.z, kit.w);', fPars: ALIKE + MIRRORED + `
      uniform float uThin; varying vec3 vHall;                 // x: 1 for the clear glass of a hall that stands back under a roof; y: how far above this point that roof hangs, in units of 25 m; z: the finish
      vec3 behind(vec3 r){                // the light that comes from the way r: sky, buildings, trees, the ground or the sea
        if (uLevel < .5) return roughMirror(vW, r, skyOpen(vW), 0.); vec3 c = cityMirror(vW + r * (r.y < 0. ? clamp(-1.2 / r.y, 3., 24.) : 24.), r, .004, uLevel > 1.5 ? 34 : 24, 0); if (r.y > 0. || hitAt < 9e3) return c;
        // no wall below the horizon: the smooth ground in front of the glass, or the sea
        vec2 all = uExt.zw - uExt.xy, p = vec2(vW.x - uExt.x, -vW.z - uExt.y), d = vec2(r.x, -r.z); float l = max(length(d), 1e-3), land = texture2D(uTone, p / all).a * 255., s = min(max(vW.y - land, .5) * l / max(-r.y, 1e-3), 400.); d /= l; p += d * s;
        vec3 sea = skyBase(vec3(r.x, .12, r.z)) * mix(vec3(.20, .27, .27), vec3(.55, .62, .64), exp(r.y * 14.)); float dry = smoothstep(.4, 1.6, texture2D(uTone, p / all).a * 255.); if (dry < .01) return sea; return mix(sea, citySeen(p, d, land, s, 1., true, false), dry);
      }`, fColor: `vec3 vd_ = normalize(cameraPosition - vW), T_ = abs(N.y) > .9 ? vec3(1., 0., 0.) : normalize(vec3(-N.z, 0., N.x)); float side_ = dot(vd_, N) < 0. ? -1. : 1.; vec2 pane_ = vec2(dot(vW, T_) / 1.5, vW.y / 2.4);
      // Large flat sheets, 1.5 m wide and a storey high, with thin dark joints: as with the ridges, run says where a joint stands and glow how far up four storeys this is. Lying flat, run is their direction
      bool sheet_ = abs(vHall.z - 20.5) < .5; float turn_ = (fract(vHall.z) - .05) / .9; if (sheet_) { if (abs(N.y) > .9) { vec2 d_ = vec2(cos(turn_ * 3.14159265), sin(turn_ * 3.14159265)); T_ = vec3(d_.x, 0., -d_.y); pane_ = vec2(dot(vW, T_), dot(vec2(vW.x, -vW.z), vec2(-d_.y, d_.x))) / 1.5; } else pane_ = vec2(pane_.x - turn_, vHall.y * 4.); }
      vec2 id_ = floor(pane_ + 1e-4), in_ = pane_ - id_ - .5; vec2 bent_ = ((h22(id_) - .5) * .020 + in_ * (h22(id_ + 7.) - .35) * .030) * (1. - smoothstep(.25, .8, fwidth(pane_.x))) * (sheet_ ? .3 : 1.); vec3 n_ = normalize(N * side_ + T_ * bent_.x + vec3(0., bent_.y, 0.)); float hall_ = step(.5, vHall.x), fr_ = pow(1. - clamp(dot(vd_, n_), 0., 1.), 4.), mir_ = mix(mix(sheet_ ? .48 : .30, .13, uNight), .10, hall_); mir_ += (1. - mir_) * fr_;
      vec3 r_ = reflect(-vd_, n_), seen_ = behind(r_); if (hall_ > .5) { float out_ = vHall.y * 25. / max(r_.y, .001) * abs(dot(r_, N)); seen_ = mix(vec3(.16, .10, .055) * uHorizon * .5, seen_, r_.y > 0. ? smoothstep(5.5, 7., out_) : 1.) * mix(1., .35, smoothstep(.03, -.05, r_.y)); }      // upwards it mirrors the wooden ceiling of the roof, below the horizon the paving in its shade
      float clear_ = (1. - mir_) * mix(mix(.40, .84, uNight), mix(.52, .88, uNight), hall_); diffuseColor.a = 1. - clear_; emi = seen_ * vec3(.90, 1., .985) * mir_ * mix(.62, 1., skyOpen(vW)) / diffuseColor.a; diffuseColor.rgb *= .22; diffuseColor.a *= uThin; rough_ = .06; occ = .5; occS = 0.;
      if (sheet_) { vec2 w_ = fwidth(pane_) + 1e-4, half_ = vec2(.017, abs(N.y) > .9 ? .017 : .010), j_ = clamp((half_ + w_ * .5 - (.5 - abs(in_))) / w_, 0., 1.) * min(vec2(1.), 2. * half_ / w_); j_ = mix(j_, 2. * half_, smoothstep(.3, .8, w_)); float J_ = max(j_.x, j_.y); diffuseColor = vec4(mix(diffuseColor.rgb, vec3(.012), J_), mix(diffuseColor.a, 1., J_ * .92)); emi *= 1. - J_; }`, vEnd: closer((1 + FACING_RANK).toFixed(2)),        // always in front of a solid part in the same place
  }));
}
