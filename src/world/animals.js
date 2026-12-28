// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shapes of the animals along the shore: harbour seal, orca, ducks and goose, great blue heron. Built in code, in metres, looking along +x.
// 3D made with: Claude Opus 5.6. Own design from the body lengths and colours in cities/vancouver/wildlife.json.
// The red of a part's colour is its zone, which the skin below turns into a colour. Necks are straight in the shape, x running
// from 0 at the body to 1 at the head, and are bent by the pose. Each animal: shape, `move` (its pose) and `skin`, see diver.js.
import { Color } from 'three';
import { Kit } from './kit.js';

const { sin, cos, PI } = Math;
// what all animals are made with, also those in birds.js
export const SIDES = [1, -1], solid = { closed: true, caps: true };
export const zone = (z, r = .7) => ({ c: new Color(z, 0, 0), r });
// a ring across the body: x, height of its middle, half width, half height; flat: how much flatter its underside is
export const ring = (x, y, w, h, n = 12, flat = 1) => Array.from({ length: n }, (_, j) => { const t = j / n * PI * 2, s = sin(t); return [x, y + s * h * (s < 0 ? flat : 1), cos(t) * w]; });
export const flip = (rows, s) => rows.map((r) => (s > 0 ? r : [...r].reverse()).map(([x, y, z]) => [x, y, z * s]));
// a fin or a wing: leaf-shaped cuts from its root to its tip. at: middle of the cut, chord: along what the water or air passes, thick: across it
export const blade = (cuts, chord, thick, n = 8) => cuts.map(([x, y, z, c, t]) => Array.from({ length: n }, (_, j) => { const a = j / n * PI * 2, u = cos(a) * c / 2, v = sin(a) * t / 2 * (1.15 - .5 * cos(a + PI)); return [x + chord[0] * u + thick[0] * v, y + chord[1] * u + thick[1] * v, z + chord[2] * u + thick[2] * v]; }));
export const NOISE = 'float bump_(vec2 p){ return vnoise(p) * .6 + vnoise(p * 2.3 + 9.) * .4; }';
export const TURN = 'mat2 turn_(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }\n';
// a neck and head: from b along a curve to h; n: direction the neck leaves in, m: direction it arrives in, both with their lengths
const NECK = `${TURN}void neck_(inout vec3 p, inout vec3 q, vec2 b, vec2 h, vec2 n, vec2 m){ float t = p.x, u = 1. - t; vec2 c1 = b + n, c2 = h - m, c = b * u * u * u + c1 * 3. * u * u * t + c2 * 3. * u * t * t + h * t * t * t, d = normalize((c1 - b) * u * u + (c2 - c1) * 2. * u * t + (h - c2) * t * t), e = vec2(-d.y, d.x); vec2 o = p.yz; p = vec3(c + e * o.x, o.y); q = vec3(d * q.x + e * q.y, q.z); }
void head_(inout vec3 p, inout vec3 q, vec2 h, float nod, float yaw){ p.xy = turn_(nod) * p.xy; q.xy = turn_(nod) * q.xy; p.xz = turn_(yaw) * p.xz; q.xz = turn_(yaw) * q.xz; p.xy += h; }`;

// --- harbour seal, 1.76 m from nose to hind flippers. tone: nod and turn of the head, sideways bend of the tail, then 20 steps of lying on land + shade of the coat
export function seal() {
  const k = new Kit(); k.loft([[-.74, -.005, .028, .032], [-.66, -.003, .046, .050], [-.54, 0, .074, .074], [-.40, 0, .108, .104], [-.24, 0, .142, .136], [-.06, 0, .164, .156], [.10, .001, .168, .160], [.24, .004, .156, .150], [.36, .010, .134, .132], [.46, .018, .112, .114], [.545, .026, .101, .108], [.615, .032, .098, .104], [.675, .028, .083, .087], [.722, .012, .062, .062], [.758, .002, .050, .048], [.782, .002, .024, .026]].map(([x, y, w, h]) => ring(x, y, w, h, 14)), zone(0), solid);
  for (const s of SIDES) {
    k.ball(.0185, zone(1, .08), .690, .062, s * .058, 8).ball(.030, zone(2), .756, -.012, s * .022, 7).ball(.0055, zone(3), .787, .014, s * .009, 5).ball(.007, zone(3), .606, .046, s * .100, 5);
    k.loft(flip(blade([[.27, -.065, .118, .11, .040], [.225, -.100, .172, .125, .030], [.160, -.132, .222, .115, .020], [.095, -.152, .257, .070, .012], [.065, -.160, .269, .020, .006]], [1, .1, 0], [0, .8, .6]), s), zone(4), solid);
    k.loft(flip(blade([[-.69, 0, .018, .050, .045], [-.77, .004, .034, .110, .030], [-.86, .010, .050, .185, .020], [-.93, .014, .060, .215, .012], [-.955, .014, .062, .150, .006]], [.15, 1, 0], [0, 0, 1]), s), zone(4), solid);
  }
  return k.build();
}
export const SEAL = {
  key: 'seal', cap: 14, pars: TURN,
  move: `float land_ = floor(tone.w) / 20., tail_ = smoothstep(.10, -.80, transformed.x), h_ = smoothstep(.28, .56, transformed.x);
    transformed.z += tone.z * tail_ * tail_ * .55; objectNormal.x += tone.z * tail_ * .5 * objectNormal.z;
    { vec2 c_ = vec2(.40, .01); mat2 m_ = turn_(tone.x * h_); transformed.xy = c_ + m_ * (transformed.xy - c_); objectNormal.xy = m_ * objectNormal.xy; m_ = turn_(tone.y * h_); transformed.xz = vec2(.44, 0.) + m_ * (transformed.xz - vec2(.44, 0.)); objectNormal.xz = m_ * objectNormal.xz; }
    if (land_ > 0.) { float e_ = position.x / .8; transformed.y += land_ * (e_ > 0. ? .13 : .17) * e_ * e_; float low_ = -.155 + land_ * (e_ > 0. ? .13 : .17) * e_ * e_; if (transformed.y < low_) transformed.y = mix(transformed.y, low_ + (transformed.y - low_) * .25, land_); transformed.z *= 1. + land_ * .10 * (1. - e_ * e_); }
    objectNormal = normalize(objectNormal);`,
  skin: `${NOISE} vec4 skin(vec3 o, float zone, vec4 t){ if (zone > 2.5 && zone < 3.5) return vec4(vec3(.010), .35); if (zone > .5 && zone < 1.5) return vec4(vec3(.006, .005, .005), .06);
    float coat = fract(t.w), belly = smoothstep(.06, -.12, o.y), dark = smoothstep(.35, .75, coat); vec2 p = vec2(o.x * 34., atan(o.z, o.y + .02) * 5.2); p += .6 * vec2(bump_(p * .6 + 7.), bump_(p * .6));
    vec3 back = mix(vec3(.120, .112, .098), vec3(.034, .033, .031), dark), under = mix(vec3(.27, .25, .21), vec3(.125, .117, .102), dark), c = mix(back, under, belly * .85);
    float b = bump_(p), spot = smoothstep(.58, .74, b), rim = smoothstep(.46, .58, b) - spot; c = mix(c, mix(vec3(.034, .032, .029), vec3(.115, .110, .098), dark), spot * .62); c = mix(c, mix(vec3(.21, .20, .172), vec3(.105, .10, .090), dark), max(rim, 0.) * .38 * (1. - belly * .6));
    if (zone > 1.5 && zone < 2.5) c = mix(c, vec3(.25, .225, .185), .6); if (zone > 3.5) c *= .72; float eye = length(vec2(o.x - .690, o.y - .062)); if (zone < .5 && o.x > .6) c *= mix(.55, 1., smoothstep(.018, .034, eye)); return vec4(c, mix(.42, .75, step(10., t.w))); }`,
};

// --- orca, a female of 6.5 m; others are the same shape at another size. tone: bend of the tail stock up and down, arch of the back,
// how male the fins are, 1 for a calf. The arch follows the roll through the surface.
export function orca() {
  const k = new Kit(); k.loft([[-3.02, .02, .05, .10], [-2.72, .02, .085, .19], [-2.30, .02, .17, .31], [-1.75, .02, .34, .49], [-1.10, .01, .56, .66], [-.40, 0, .72, .78], [.35, -.01, .80, .84], [1.05, -.02, .79, .82], [1.65, -.03, .71, .74], [2.20, -.05, .59, .61], [2.62, -.07, .46, .47], [2.95, -.09, .32, .33], [3.15, -.11, .19, .19], [3.24, -.12, .07, .07]].map(([x, y, w, h]) => ring(x, y, w, h, 18)), zone(0), solid);
  k.loft(blade([[.10, .66, 0, 1.18, .16], [-.02, .90, 0, .92, .115], [-.17, 1.15, 0, .66, .080], [-.33, 1.38, 0, .42, .050], [-.46, 1.54, 0, .22, .028], [-.54, 1.61, 0, .07, .012]], [1, 0, 0], [0, 0, 1], 10), zone(1), solid);
  for (const s of SIDES) {
    k.loft(flip(blade([[1.62, -.42, .46, .52, .16], [1.50, -.60, .74, .62, .12], [1.34, -.78, 1.02, .62, .085], [1.18, -.92, 1.25, .46, .05], [1.10, -.99, 1.36, .18, .02]], [1, 0, .15], [.1, .75, .65]), s), zone(2), solid);
    k.loft(flip(blade([[-2.98, .02, .02, .62, .13], [-3.02, .02, .30, .62, .095], [-3.10, .02, .60, .48, .062], [-3.22, .02, .86, .28, .034], [-3.32, .02, 1.00, .07, .012]], [1, 0, 0], [0, 1, 0]), s), zone(3), solid);
    k.ball(.045, zone(4, .1), 2.52, .02, s * .485, 7);
  }
  return k.build();
}
export const ORCA = {
  key: 'orca', cap: 8, clear: 1.6, pars: TURN,          // clear: a big, black and white body can be made out deeper down
  move: `float zn_ = floor(color.r + .5), male_ = tone.z; if (zn_ == 1.) { float up_ = max(transformed.y - .70, 0.); transformed.y += up_ * male_ * 1.05; transformed.x += up_ * male_ * .38; transformed.x = mix(transformed.x, -.05 + (transformed.x + .05) * .86, male_ * smoothstep(0., .8, up_)); }
    if (zn_ == 2.) { vec3 r_ = vec3(1.62, -.42, sign(position.z) * .46); transformed = r_ + (transformed - r_) * (1. + .55 * male_); }
    float back_ = clamp((.6 - transformed.x) / 3.9, 0., 1.), a_ = tone.x * back_ * back_, b_ = tone.y * (transformed.x - .2) * .30; vec2 c_ = vec2(-1.2, 0.); mat2 m_ = turn_(-a_); if (transformed.x < -1.2) { transformed.xy = c_ + m_ * (transformed.xy - c_); objectNormal.xy = m_ * objectNormal.xy; } transformed.y -= a_ * .0; transformed.y -= tone.y * transformed.x * transformed.x * .055;
    objectNormal.xy = turn_(-tone.y * transformed.x * .11) * objectNormal.xy;`,
  skin: `vec4 skin(vec3 o, float zone, vec4 t){ if (zone > 3.5) return vec4(vec3(.004), .1); vec3 white = mix(vec3(.78, .78, .75), vec3(.80, .56, .36), t.w * .7), black = vec3(.0075, .0078, .0085); float w = 0., z = abs(o.z);
    if (zone < .5) {
      float chin = smoothstep(.03, -.03, o.y + .13 + .12 * smoothstep(2.9, 2.2, o.x) + .30 * smoothstep(2.3, 1.5, o.x) * smoothstep(-2.2, .8, o.x)); chin *= smoothstep(-2.45, -2.2, o.x);          // from the chin along the belly
      float d = dot(vec2(o.x + 1.35, o.y + .10), vec2(.83, -.56)), e = dot(vec2(o.x + 1.35, o.y + .10), vec2(.56, .83)); float flank = smoothstep(.04, -.04, length(vec2(d / .95, e / .26)) - 1.);          // the white that reaches up the side behind the fin
      vec2 q = vec2(o.x - 2.12, o.y - .20); q = vec2(q.x * .96 - q.y * .26, q.y * .96 + q.x * .26); float eye = smoothstep(.05, -.05, length(q / vec2(.40, .135)) - 1.) * step(.1, z); w = max(max(chin, flank), eye);
      vec3 c = mix(black, white, w); float saddle = smoothstep(.10, -.06, length(vec2((o.x + .95 + o.y * .35) / .62, (o.y - .66) / .42)) - 1. + (vnoise(o.xy * 4.) - .5) * .3); return vec4(mix(c, vec3(.165, .170, .180), saddle * .8 * (1. - w)), .28); }
    if (zone > 2.5) w = smoothstep(.015, -.005, o.y - .02) * smoothstep(1.02, .92, z) * step(-3.42, o.x) * .92; return vec4(mix(black, white, w), .30); }`,
};

// --- ducks and geese, one shape for all: a mallard drake of 57 cm, others at their own size. The water stands at y = 0.
// tone: which kind (KINDS), neck 1 down, 0 up, -1 asleep in the back feathers, and 4 more when it stands on land, turn of the head,
// wings: 0 and up is the beat of open wings (on land it runs with them, half up), below 0 is folded, -1 less the step of the legs
export const KINDS = { mallardDrake: 0, mallardHen: 1, goldeneyeDrake: 2, goldeneyeHen: 3, scoterDrake: 4, scoterHen: 5, goose: 6 };
export const SIZE = [1, .94, .82, .74, .95, .88, 1.68], LEGS = [.085, .085, .075, .075, .08, .08, .145];      // times the shape; hip to sole in metres of the shape
export function fowl() {
  const k = new Kit(); k.loft([[-.225, .066, .020, .010], [-.195, .056, .048, .028], [-.140, .040, .080, .055], [-.060, .030, .101, .078], [.030, .028, .104, .084], [.100, .036, .090, .080], [.150, .048, .066, .064], [.182, .058, .036, .036], [.194, .060, .012, .012]].map(([x, y, w, h]) => ring(x, y, w, h, 12, .82)), zone(0), solid);
  k.loft([0, .2, .4, .6, .8, 1].map((t) => ring(t, 0, .031 - .008 * sin(t * PI), .034 - .008 * sin(t * PI), 9)), zone(1), { closed: true });
  k.loft([[-.044, -.004, .012, .012], [-.034, .000, .027, .028], [-.012, .004, .034, .035], [.012, .003, .032, .033], [.030, -.003, .023, .024], [.040, -.007, .013, .013]].map(([x, y, w, h]) => ring(x, y, w, h, 10)), zone(2), solid);
  k.loft([[.032, -.006, .014, .015], [.050, -.011, .013, .009], [.074, -.015, .0145, .005], [.088, -.016, .009, .003]].map(([x, y, w, h]) => ring(x, y, w, h, 7)), zone(3, .45), solid);
  k.loft(blade([[-.205, .064, -.035, .05, .008], [-.255, .072, -.022, .05, .006], [-.255, .072, .022, .05, .006], [-.205, .064, .035, .05, .008]], [1, .1, 0], [0, 1, 0], 6), zone(8), solid);
  for (const s of SIDES) {
    k.ball(.0062, zone(4, .1), .016, .010, s * .0305, 6);
    k.loft(flip([[.095, .060, .070, .030, .020], [.040, .072, .076, .052, .022], [-.050, .076, .070, .050, .020], [-.140, .080, .044, .032, .014], [-.215, .084, .016, .014, .008], [-.240, .085, .008, .004, .004]].map(([x, y, z, h, t]) => Array.from({ length: 8 }, (_, j) => { const a = j / 8 * PI * 2; return [x, y + sin(a) * h * .8 + cos(a) * -t * .5, z + cos(a) * t + sin(a) * -h * .55]; })), s), zone(5), solid);
    k.cyl(.0055, .0065, .085, 5, zone(6), -.015, -.0425, s * .042).loft(flip([[[-.022, -.085, .035], [-.022, -.079, .042], [-.022, -.085, .049]], [[.018, -.085, .020], [.018, -.080, .042], [.018, -.085, .064]], [[.040, -.085, .018], [.040, -.083, .042], [.040, -.085, .066]]], s), zone(6), solid);
    k.loft(flip(blade([[.035, .075, .050, .150, .022], [.050, .078, .150, .150, .016], [.055, .080, .250, .125, .012], [.030, .080, .350, .095, .008], [-.010, .080, .430, .050, .005], [-.035, .080, .465, .012, .003]], [1, 0, 0], [0, 1, 0]), s), zone(7), solid);
  }
  return k.build();
}
export const FOWL = {
  key: 'fowl', cap: 40, pars: NECK, reach: .64,      // m from its middle to the furthest tip over a whole wingbeat, times its size. tests/past.test.js measures it
  move: `const vec3 S_[7] = vec3[7](vec3(.125, 1., 1.), vec3(.118, .96, 1.), vec3(.092, 1.18, .74), vec3(.092, 1.12, .74), vec3(.088, 1.10, 1.0), vec3(.088, 1.06, .95), vec3(.222, .80, .78)); const float L_[7] = float[7](${LEGS.map((l) => l.toFixed(3)).join(', ')});
    int sp_ = int(tone.x + .1), zn_ = int(color.r + .5); vec3 k_ = S_[sp_]; float open_ = step(0., tone.w), land_ = step(2., tone.y), pose_ = tone.y - 4. * land_, down_ = max(pose_, 0.), nap_ = max(-pose_, 0.), side_ = sign(position.z);
    if (zn_ >= 1 && zn_ <= 4) {
      vec2 b_ = vec2(.132, .058), up_ = b_ + vec2(.030, k_.x), low_ = b_ + vec2(k_.x * .72 + .045, -.075 - land_ * (L_[sp_] - .012)), h_ = mix(mix(up_, low_, down_), b_ + vec2(-.062, .062), nap_); h_ = mix(h_, b_ + vec2(k_.x * 1.02 + .02, .022), open_); float l_ = distance(b_, h_), nod_ = mix(-1.25 * down_, .0, open_), yaw_ = mix(mix(tone.z, 2.85, nap_), 0., open_);
      if (zn_ == 1) { neck_(transformed, objectNormal, b_, h_ - vec2(.012, .006), mix(vec2(.030, l_ * .42), vec2(l_ * .4, .012), max(open_, down_ * .8)), mix(mix(vec2(.012, l_ * .40), vec2(.02, -l_ * .35), down_), vec2(l_ * .35, 0.), open_)); }
      else { vec3 p_ = position * k_.y; if (zn_ == 3) p_.x = .034 * k_.y + (position.x - .034) * k_.z; transformed = p_; head_(transformed, objectNormal, h_, nod_, yaw_); }
    } else if (zn_ == 6) {
      float ph_ = -tone.w - 1. + (side_ > 0. ? 3.1416 : 0.), swing_ = open_ < .5 ? sin(ph_) * .55 : land_ > .5 ? sin(tone.w + (side_ > 0. ? 3.1416 : 0.)) * .8 : -1.45; vec2 c_ = vec2(-.015, -.004); transformed.y *= L_[sp_] / .085; mat2 m_ = turn_(swing_ * step(.001, abs(tone.w + 1.) + open_)); transformed.xy = c_ + m_ * (transformed.xy - c_); objectNormal.xy = m_ * objectNormal.xy;
    } else if (zn_ == 7) {
      if (open_ < .5) transformed = vec3(0., .04, 0.); else { float w_ = abs(position.z) - .05, a_ = sin(tone.w) * .72 + .16 + .5 * land_, o_ = max(w_ - .19, 0.), f_ = sin(tone.w - 1.0) * .9; transformed.y += w_ * sin(a_) + o_ * f_; transformed.z = side_ * (.05 + w_ * cos(a_) - o_ * abs(f_) * .3); objectNormal = normalize(vec3(objectNormal.x, objectNormal.y, objectNormal.z - side_ * sin(a_ + f_ * .5) * objectNormal.y)); }
    } else if (zn_ == 5 && open_ > .5) transformed = vec3(0., .04, 0.);`,
  skin: `${NOISE} vec4 skin(vec3 o, float zone, vec4 t){ int sp = int(t.x + .1), zn = int(zone + .5); float hen = sp == 1 || sp == 3 || sp == 5 ? 1. : 0., z = abs(o.z), m = bump_(vec2(o.x * 95., atan(o.z, o.y) * 9.)), edge = smoothstep(.35, .65, sin(o.x * 230. + sin(z * 120.) * .55) * .5 + .5); vec3 c = vec3(.1); float r = .75;
    if (zn == 4) return vec4(sp == 2 || sp == 3 ? vec3(.62, .45, .04) : sp == 4 ? vec3(.55, .55, .5) : vec3(.010), .1);
    if (sp <= 1) {
      vec3 brown = mix(vec3(.060, .036, .020), vec3(.235, .160, .092), m); if (hen > .5) { c = brown; if (zn == 2 || zn == 1) c = mix(c, vec3(.24, .17, .10), .4) * mix(1., .4, smoothstep(.010, .004, abs(o.y - .008)) * step(1.5, zone)); if (zn == 3) { c = mix(vec3(.42, .17, .035), vec3(.06, .045, .03), smoothstep(.010, .002, z)); r = .45; } if (zn == 8) c = vec3(.34, .28, .21); }
      else { if (zn == 0) { c = mix(vec3(.40, .385, .355), vec3(.155, .130, .105), smoothstep(.070, .095, o.y)) * (.9 + .2 * m); c = mix(c, vec3(.090, .034, .019), smoothstep(.085, .110, o.x)); c = mix(c, vec3(.010), smoothstep(-.135, -.155, o.x)); }
        if (zn == 1) c = o.x < .16 ? vec3(.090, .034, .019) : o.x < .33 ? vec3(.70) : vec3(.010, .058, .030); if (zn == 2) { c = mix(vec3(.010, .062, .032), vec3(.012, .030, .058), smoothstep(-.01, .03, -o.y)); r = .32; } if (zn == 3) { c = vec3(.56, .47, .06) * mix(1., .1, smoothstep(.084, .087, o.x)); r = .45; } if (zn == 5) c = mix(vec3(.250, .225, .195), vec3(.130, .105, .085), smoothstep(.06, .10, o.y)); if (zn == 8) c = vec3(.62); if (zn == 7) c = vec3(.20, .175, .15); }
      if (zn == 5 || zn == 7) { float lo = zn == 5 ? smoothstep(-.055, -.070, o.x) * smoothstep(-.140, -.125, o.x) * smoothstep(.075, .062, o.y) : smoothstep(-.005, -.012, o.x) * smoothstep(.06, .08, z) * smoothstep(.25, .23, z); c = mix(c, vec3(.018, .040, .230), lo * .9); r = mix(r, .35, lo); } if (zn == 6) c = vec3(.62, .17, .020);
    } else if (sp <= 3) {
      if (hen > .5) { c = mix(vec3(.085, .085, .09), vec3(.145, .145, .145), m); if (zn == 0 && o.y < .02) c = mix(c, vec3(.42), .5); if (zn == 1) c = o.x > .55 ? vec3(.080, .034, .017) : mix(vec3(.21), vec3(.60), smoothstep(.2, .4, o.x)); if (zn == 2) c = vec3(.080, .034, .017); if (zn == 3) { c = vec3(.58, .33, .045); r = .45; } }
      else { if (zn == 0) c = mix(vec3(.72, .72, .70), vec3(.011), max(smoothstep(.062, .078, o.y) * step(o.x, .125), smoothstep(-.150, -.170, o.x))); if (zn == 1) c = o.x > .55 ? vec3(.012, .009, .018) : vec3(.72, .72, .70); if (zn == 2) { float d = length(vec2(o.x - .026 + o.y * .25, o.y + .004) / vec2(.0075, .019)), e = length(vec2(o.x - .014, o.y + .004) / vec2(.0085, .021)); c = d < 1. && e > .9 ? vec3(.74) : vec3(.014, .009, .022); r = .3; } if (zn == 3) { c = vec3(.014); r = .4; } if (zn == 5) c = mix(vec3(.011), vec3(.72), smoothstep(.034, .022, length(vec2(fract(o.x * 26.) - .5, (o.y - .078) * 26.)) * .1) * step(-.15, o.x)); if (zn == 8) c = vec3(.030); if (zn == 7) c = vec3(.013) + .6 * step(-.02, -o.x) * step(z, .24); }
      if (zn == 6) c = vec3(.55, .30, .035);
    } else if (sp <= 5) {
      c = hen > .5 ? mix(vec3(.026, .019, .015), vec3(.052, .040, .031), m) : vec3(.0075); r = .5; if (zn == 2) { float a = length(vec2(o.x - .022, o.y - .020) / vec2(.014, .012)), b = length(vec2(o.x + .030, o.y - .002) / vec2(.018, .024)); if (hen < .5) { if (a < 1. || b < 1.) c = vec3(.74); } else { a = length(vec2(o.x - .026, o.y + .006) / vec2(.008, .011)); b = length(vec2(o.x + .016, o.y + .006) / vec2(.011, .009)); if (min(a, b) < 1.) c = vec3(.30, .27, .23); } }
      if (zn == 3) { c = hen > .5 ? vec3(.022) : o.x < .055 ? (z > .008 && o.y < -.004 ? vec3(.68) : vec3(.60, .10, .015)) : vec3(.66, .28, .020); r = .4; } if (zn == 6) c = vec3(.42, .08, .03);
    } else {
      vec3 back = mix(vec3(.080, .060, .043), vec3(.205, .165, .125), edge * .5); if (zn == 0) { c = mix(mix(vec3(.330, .275, .205), vec3(.200, .155, .112), .35 + .4 * edge), back, smoothstep(.055, .085, o.y)); c = mix(c, vec3(.40, .345, .27), smoothstep(.10, .16, o.x)); c = mix(c, vec3(.70), smoothstep(-.125, -.150, o.x) * smoothstep(.085, .06, o.y)); }
      if (zn == 1) c = mix(vec3(.40, .345, .27), vec3(.010), smoothstep(.06, .11, o.x)); if (zn == 2) { float w = length(vec2(o.x + .012, o.y + .012) / vec2(.0135, .024)); c = w < 1. ? vec3(.72, .71, .68) : vec3(.010); r = .55; } if (zn == 3) { c = vec3(.012); r = .4; } if (zn == 5) c = back; if (zn == 6) c = vec3(.016); if (zn == 7) c = mix(back, vec3(.03), smoothstep(.0, -.05, o.x)); if (zn == 8) c = vec3(.012);
    } return vec4(c, r); }`,
};

// --- great blue heron, 1.1 m tall with its neck up; its feet are at y = 0. tone: neck 0 tall, 1 drawn in, 2 thrust down at a fish,
// turn of the head, step of the legs, wings: 0 and up is the beat of open wings, below 0 is folded
export function heron() {
  const k = new Kit(); k.loft([[-.345, .455, .012, .010], [-.300, .468, .035, .022], [-.215, .496, .058, .046], [-.100, .540, .080, .080], [.010, .588, .084, .096], [.100, .632, .068, .086], [.160, .668, .046, .058], [.190, .690, .028, .032]].map(([x, y, w, h]) => ring(x, y, w, h, 12)), zone(0), solid);
  k.loft([0, .12, .25, .38, .5, .62, .75, .88, 1].map((t) => ring(t, 0, .032 - .016 * t, .040 - .021 * t, 8)), zone(1), { closed: true });
  k.loft([[-.052, .002, .008, .010], [-.034, .002, .019, .021], [-.005, .002, .023, .025], [.026, -.002, .018, .019], [.050, -.005, .011, .012]].map(([x, y, w, h]) => ring(x, y, w, h, 9)), zone(2), solid).loft([[.044, -.005, .011, .012], [.100, -.007, .007, .008], [.185, -.010, .002, .002]].map(([x, y, w, h]) => ring(x, y, w, h, 7)), zone(3, .4), solid);
  k.loft([[-.02, .022, .010, .006], [-.08, .014, .008, .005], [-.17, -.012, .003, .002]].map(([x, y, w, h]) => ring(x, y, w, h, 5)), zone(8), solid);
  for (const s of SIDES) {
    k.ball(.0065, zone(4, .1), .022, .007, s * .0165, 6);
    k.loft(flip([[.130, .650, .058, .040, .016], [.050, .630, .076, .070, .018], [-.070, .575, .078, .075, .018], [-.200, .520, .054, .052, .014], [-.310, .470, .022, .026, .008], [-.350, .452, .010, .008, .004]].map(([x, y, z, h, t]) => Array.from({ length: 8 }, (_, j) => { const a = j / 8 * PI * 2; return [x, y + sin(a) * h, z + cos(a) * t + sin(a) * -h * .30]; })), s), zone(5), solid);
    k.cyl(.0065, .009, .24, 6, zone(6), -.045, .12, s * .042).ball(.0125, zone(6), -.045, .245, s * .042, 6).cyl(.0075, .021, .26, 7, zone(9), -.040, .375, s * .042); for (const [a, l] of [[-.45, .085], [0, .100], [.45, .085], [PI, .055]]) k.box(l, .008, .010, zone(6), -.045 + cos(a) * l / 2, .004, s * .042 + sin(a) * l / 2, 0, -a, 0);
    k.loft(flip(blade([[.040, .640, .060, .30, .030], [.075, .645, .260, .32, .022], [.095, .645, .480, .31, .016], [.050, .640, .690, .27, .011], [-.030, .640, .850, .17, .007], [-.090, .640, .930, .05, .004]], [1, 0, 0], [0, 1, 0]), s), zone(7), solid);
  }
  return k.build();
}
export const HERON = {
  key: 'heron', cap: 6, pars: NECK, reach: 1.5,      // as above, but from its feet
  move: `int zn_ = int(color.r + .5); float open_ = step(0., tone.w), in_ = 1. - abs(clamp(tone.x, 0., 2.) - 1.), hit_ = clamp(tone.x - 1., 0., 1.), side_ = sign(position.z);
    if ((zn_ >= 1 && zn_ <= 4) || zn_ == 8) {
      vec2 b_ = vec2(.150, .672), h_ = mix(mix(vec2(.265, 1.085), vec2(.205, .845), min(tone.x, 1.)), vec2(.62, .10), hit_), n_ = mix(mix(vec2(.17, .06), vec2(.30, -.10), min(tone.x, 1.)), vec2(.20, -.02), hit_), m_ = mix(mix(vec2(-.07, .19), vec2(-.21, .10), min(tone.x, 1.)), vec2(.16, -.24), hit_); h_ = mix(h_, vec2(.300, .725), open_); n_ = mix(n_, vec2(.27, -.17), open_); m_ = mix(m_, vec2(-.13, .13), open_); float nod_ = mix(-.10 - .95 * hit_, .05, open_), yaw_ = tone.y * (1. - open_);
      if (zn_ == 1) neck_(transformed, objectNormal, b_, h_ - vec2(.028, .010), n_, m_); else head_(transformed, objectNormal, h_, nod_, yaw_);
    } else if (zn_ == 6 || zn_ == 9) {
      float ph_ = tone.z + (side_ > 0. ? 3.1416 : 0.), lift_ = max(cos(ph_), 0.) * step(.001, abs(tone.z)); vec2 c_ = vec2(-.03, .50), e_ = vec2(-.045, .245); float hip_ = mix(sin(ph_) * .30 * step(.001, abs(tone.z)), -1.62, open_), knee_ = lift_ * -.75 * (1. - open_);
      if (transformed.y < .245) { transformed.xy = e_ + turn_(knee_) * (transformed.xy - e_); } transformed.xy = c_ + turn_(hip_) * (transformed.xy - c_); objectNormal.xy = turn_(hip_) * objectNormal.xy;
    } else if (zn_ == 7) {
      if (open_ < .5) transformed = vec3(0., .56, 0.); else { float w_ = abs(position.z) - .06, a_ = sin(tone.w) * .52 + .10, o_ = max(w_ - .42, 0.), f_ = sin(tone.w - .9) * .55 - .12; transformed.y += w_ * sin(a_) + o_ * f_; transformed.z = side_ * (.06 + w_ * cos(a_) - o_ * abs(f_) * .3); objectNormal = normalize(vec3(objectNormal.x, objectNormal.y, objectNormal.z - side_ * sin(a_) * objectNormal.y)); }
    } else if (zn_ == 5 && open_ > .5) transformed = vec3(0., .56, 0.);
    if (open_ > .5) { vec2 c_ = vec2(0., .60); if (zn_ == 0) { transformed.xy = c_ + turn_(-.36) * (transformed.xy - c_); objectNormal.xy = turn_(-.36) * objectNormal.xy; } }`,
  skin: `${NOISE} vec4 skin(vec3 o, float zone, vec4 t){ int zn = int(zone + .5); float z = abs(o.z), m = bump_(vec2(o.x * 40., (o.y + z) * 60.)), line = sin((o.y - o.x * .55) * 190. + m * 3.) * .5 + .5; vec3 blue = mix(vec3(.105, .125, .150), vec3(.190, .215, .245), m), c = blue; float r = .8;
    if (zn == 4) return vec4(vec3(.62, .46, .04), .12); if (zn == 0) { c = mix(blue * .9, vec3(.42, .41, .39), smoothstep(.02, .16, o.x) * .7 * step(o.y, .68)); c = mix(c, vec3(.02), smoothstep(.55, .7, line) * smoothstep(.03, .10, o.x) * .7); }
    if (zn == 1) { float front = smoothstep(.2, .9, -o.y / .03); c = mix(vec3(.235, .205, .195), vec3(.60, .57, .52), front * .8); c = mix(c, vec3(.020), front * step(.55, bump_(vec2(o.x * 34., o.z * 190.))) * .85); }
    if (zn == 2) { c = vec3(.66, .65, .62); if (o.y > .009 && o.x < .034) c = z > .008 || o.x < -.02 ? vec3(.012) : vec3(.70); } if (zn == 3) { c = mix(vec3(.52, .33, .045), vec3(.10, .085, .05), smoothstep(.001, .006, o.y + .006 + (o.x - .044) * .03)); r = .4; } if (zn == 8) c = vec3(.012);
    if (zn == 5) { c = mix(blue * 1.05, blue * .72, line * .6); if (o.x > .085) c = mix(vec3(.015), c, smoothstep(.10, .085, o.x)); } if (zn == 7) c = mix(vec3(.038, .046, .058), blue, smoothstep(-.02, .05, o.x)); if (zn == 6) c = vec3(.055, .050, .035); if (zn == 9) c = vec3(.155, .080, .042); return vec4(c, r); }`,
};
