// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The land birds: crow, rock pigeon, American robin, European starling, dark-eyed junco and violet-green swallow. One shape for all,
// a crow of 45 cm in metres, looking along +x with the middle of its body at 0; the tables below give each kind its size, bill, tail, legs,
// stance and wings, and the skin its colours. A second shape with far fewer corners stands in from a few metres away, a third for what is high in the air, and on phones for what is far away.
// 3D made with: Claude Opus 5.6. Own design from the lengths, wingspans and colours in cities/vancouver/wildlife.json.
import { LandBirds } from '../life/landbirds.js';
import { bodyMaterial } from './diver.js'; import { Aloft } from './past.js';
import { Kit } from './kit.js';
import { NOISE, SIDES, TURN, blade, flip, ring, solid, zone } from './animals.js';
import { Pool } from './scatter.js';

const { cos, sin, PI } = Math;
//            crow pigeon robin starling junco swallow
const SIZE = [1, .73, .56, .49, .335, .275];                     // times the shape
const FORM = [[1, 1, .095, .40], [.52, .95, .072, .28], [.62, .98, .112, .66], [1.0, .62, .098, .52], [.42, 1.06, .080, .26], [.18, .92, .04, .2]];       // bill, tail, leg, how upright it stands
const BUILD = [[1, 1, 1, 1], [1.20, .84, .93, .94], [1.14, 1.06, .76, .92], [1.08, 1.0, .86, .84], [1.18, 1.14, .74, .92], [.94, 1.08, 1.16, .66]];        // girth, head, length and breadth of the wing
const vec = (l) => `vec4[6](${l.map((r) => `vec4(${r.map((v) => v.toFixed(4)).join(', ')})`).join(', ')})`;

// zones: 0 body and head, 1 bill, 2 eye, 3 tail, 4 folded wing, 5 leg, 6 open wing, 7 the fingers at the tip of a crow's wing
export function shape(fine) {
  const k = new Kit(), n = fine ? 10 : 5, rows = [[-.135, .006, .012, .010], [-.100, .003, .032, .028], [-.050, 0, .048, .046], [0, -.002, .054, .054], [.045, .000, .054, .055], [.080, .010, .042, .043], [.103, .020, .0325, .033], [.126, .028, .0335, .034], [.151, .029, .0295, .030], [.168, .024, .016, .017]];
  k.loft((fine ? rows : [0, 2, 4, 6, 9].map((i) => rows[i])).map(([x, y, w, h]) => ring(x, y, w, h, n)), zone(0), solid);
  k.loft((fine ? [[.164, .021, .0105, .012], [.192, .020, .007, .009], [.216, .013, .0015, .002]] : [[.160, .021, .010, .011], [.214, .014, .002, .002]]).map(([x, y, w, h]) => ring(x, y, w, h, fine ? 7 : 3)), zone(1, .45), solid);
  k.loft([[-.105, .017], ...(fine ? [[-.170, .026]] : []), [-.236, .034]].map(([x, w]) => (fine ? [[x, .004, -w], [x, .010, 0], [x, .004, w], [x, .001, 0]] : [[x, .006, -w], [x, .009, 0], [x, .006, w]])), zone(3), solid);
  for (const s of SIDES) {
    if (fine) k.ball(.0048, zone(2, .1), .152, .034, s * .0250, 5);
    const F = [[.070, .012, .046, .026, .010], [.020, .016, .052, .042, .013], [-.050, .018, .046, .038, .012], [-.130, .016, .024, .020, .008], [-.196, .013, .009, .008, .004]]; k.loft(flip((fine ? F : [F[0], F[1], F[4]]).map(([x, y, z, h, t]) => { const m = fine ? 6 : 3; return Array.from({ length: m }, (_, j) => { const a = j / m * PI * 2; return [x, y + sin(a) * h * .8 + cos(a) * -t * .4, z + cos(a) * t + sin(a) * -h * .5]; }); }), s), zone(4), solid);
    k.cyl(.0034, fine ? .0046 : .004, .095, fine ? 5 : 3, zone(5), -.004, -.0475, s * .021); if (fine) { for (const a of [-.5, 0, .5]) k.box(.034, .003, .0045, zone(5), .006 + cos(a) * .012, -.0935, s * .021 + sin(a) * .012, 0, -a, 0); k.box(.022, .003, .0045, zone(5), -.016, -.0935, s * .021); }
    const W = [[.040, .012, .035, .135, .016], [.052, .012, .120, .140, .011], [.066, .012, .220, .135, .008], [.040, .012, .330, .110, .005], [-.004, .012, .410, .070, .003], [-.034, .012, .455, .018, .002]]; k.loft(flip(blade(fine ? W : [W[0], W[2], W[5]], [1, 0, 0], [0, 1, 0], fine ? 6 : 3), s), zone(6), solid);
    if (fine) for (let i = 0; i < 5; i++) { const x = .050 - i * .026, z = .325 + (i === 0 ? .012 : 0), l = [.118, .134, .130, .112, .088][i]; k.loft(flip(blade([[x, .013, z, .026, .003], [x - .010 - i * .006, .013, z + l * .7, .022, .002], [x - .020 - i * .010, .013, z + l, .006, .001]], [1, 0, 0], [0, 1, 0], 3), s), zone(7), solid); }
  }
  return k.build();
}
// tone: kind + 8 times its coat; on the ground how far it bends down to peck, in the air how it leans; turn of the head; wings: 0 and up
// is the beat of open wings, below 0 is folded, -1 less the step of the legs
export const LAND = {
  key: 'land', pars: TURN, reach: [.58, .55, .46, .51, .45, .68],      // m from the middle to the furthest tip over a whole wingbeat, times its size, for each kind. tests/past.test.js measures it
  move: `const vec4 F_[6] = ${vec(FORM)}, B_[6] = ${vec(BUILD)}; int sp_ = int(mod(tone.x + .1, 8.)), zn_ = int(color.r + .5); vec4 f_ = F_[sp_], g_ = B_[sp_]; float open_ = step(0., tone.w), side_ = sign(position.z), x_ = position.x, h_ = smoothstep(.055, .125, x_);
    if (zn_ == 5) { float ph_ = -tone.w - 1.; if (sp_ != 4) ph_ += side_ > 0. ? 3.1416 : 0.; float on_ = step(.001, abs(tone.w + 1.)); vec2 c_ = vec2(-.004, 0.); transformed.y *= f_.z / .095; transformed.xy = c_ + turn_(sin(ph_) * .5 * on_) * (transformed.xy - c_); transformed.y += f_.z + max(cos(ph_), 0.) * .012 * on_; if (open_ > .5) transformed = vec3(-.02, 0., 0.); }
    else {
      if (zn_ == 0) { transformed.yz *= mix(g_.x, g_.y, h_); } else if (zn_ == 1) { transformed.x = .164 + (x_ - .164) * f_.x; transformed.yz = vec2(.021, 0.) + (transformed.yz - vec2(.021, 0.)) * mix(1., .8, step(2.5, float(sp_))); } else if (zn_ == 2) transformed.yz *= g_.y;
      else if (zn_ == 3) { float t_ = -x_ - .105; transformed.x = -.105 - t_ * f_.y; if (sp_ == 5) transformed.x -= abs(position.z) * 1.2 * step(.05, t_); transformed.z *= 1. + open_ * .45; } else if (zn_ == 4) { transformed.yz *= g_.x; transformed.x *= sp_ == 3 ? .86 : 1.; }
      if (zn_ == 7 && sp_ != 0) transformed = vec3(0., .012, 0.);
      else if (zn_ >= 6) {
        if (open_ < .5) transformed = vec3(0., .012, 0.); else { float w_ = (abs(position.z) - .035) * g_.z, a_ = sin(tone.w) * .75 + .14, o_ = max(w_ - .17 * g_.z, 0.), l_ = sin(tone.w - 1.) * .85, up_ = max(cos(tone.w), 0.); transformed.x = .03 + (x_ - .03) * g_.w - o_ * o_ * (sp_ == 0 ? .3 : 1.5) - o_ * up_ * .35; transformed.y += w_ * sin(a_) + o_ * l_; transformed.z = side_ * (.035 * g_.x + w_ * cos(a_) - o_ * abs(l_) * .35); objectNormal = normalize(vec3(objectNormal.x, objectNormal.y, objectNormal.z - side_ * sin(a_ + l_ * .5) * objectNormal.y)); }
      } else if (zn_ == 4 && open_ > .5) transformed = vec3(0., .012, 0.);
      if (open_ < .5) {
        float bow_ = tone.y * f_.z / .095, p_ = f_.w * (1. - tone.y) - .22 * bow_; if (zn_ <= 2) transformed.xy += h_ * (1. - tone.y) * vec2(-.014, .020); vec2 c_ = vec2(.080, .006); if (zn_ <= 2) { float n_ = h_ * (-.85 * f_.w * (1. - tone.y) - .38 * bow_); mat2 m_ = turn_(n_); transformed.xy = c_ + m_ * (transformed.xy - c_); objectNormal.xy = m_ * objectNormal.xy; m_ = turn_(tone.z * h_ * (1. - tone.y)); transformed.xz = vec2(.115, 0.) + m_ * (transformed.xz - vec2(.115, 0.)); objectNormal.xz = m_ * objectNormal.xz; if (sp_ == 1) transformed.x += h_ * .014 * sin(tone.w * 2.); }
        mat2 r_ = turn_(p_); transformed.xy = r_ * transformed.xy; objectNormal.xy = r_ * objectNormal.xy; transformed.y += f_.z + .012;
      } else { mat2 r_ = turn_(-tone.y); vec2 q_ = r_ * vec2(transformed.z, transformed.y); transformed.zy = q_; q_ = r_ * vec2(objectNormal.z, objectNormal.y); objectNormal.zy = q_; }
    }`,
  skin: `${NOISE} vec4 skin(vec3 o, float zone, vec4 t){ int sp = int(mod(t.x + .1, 8.)), look = int((t.x + .1) / 8.), zn = int(zone + .5); float z = abs(o.z), m = bump_(vec2(o.x * 90., (o.y + z) * 90.)), up = step(.0121, o.y), r = .72, back = smoothstep(-.004, .016, o.y), head = smoothstep(.085, .105, o.x); vec3 c;
    if (sp == 0) { c = vec3(.0085, .0088, .0105); r = .46; if (zn == 4 || zn >= 6) c = mix(vec3(.0095, .0095, .0125), vec3(.016, .017, .024), step(.72, fract(o.x * 46. + z * 14.)) * .7); if (zn == 1) c = vec3(.012); if (zn == 5) { c = vec3(.014); r = .6; } if (look == 1 && (zn == 6 ? abs(z - .30) < .022 : zn == 4 && abs(o.x + .105) < .02 && o.y > .008)) c = vec3(.62); }
    else if (sp == 1) {
      vec3 grey = look == 1 ? vec3(.135, .150, .175) : look == 2 ? vec3(.270, .165, .120) : look == 3 ? vec3(.62, .61, .58) : vec3(.235, .260, .295), dark = look == 2 ? vec3(.130, .052, .030) : look == 3 ? vec3(.20, .21, .23) : vec3(.020, .021, .025); c = grey * (.92 + .16 * m);
      if (zn == 0) { vec3 h = look == 2 ? vec3(.16, .075, .05) : look == 3 ? vec3(.55, .54, .51) : vec3(.060, .072, .095); c = mix(c * .85, h, smoothstep(.045, .075, o.x)); if (look != 3) { float n = smoothstep(.055, .075, o.x) * smoothstep(.118, .100, o.x); c = mix(c, mix(vec3(.030, .135, .070), vec3(.130, .045, .120), smoothstep(-.010, .020, o.y + (o.x - .085) * .8)), n * .85); r = mix(r, .34, n); } if (o.x < -.085 && look != 2) c = mix(c, vec3(.60), up * .8); }
      if (zn == 4) { float b = max(smoothstep(.004, .0, abs(o.x + .048) - .008), smoothstep(.004, 0., abs(o.x + .092) - .010)) * step(.004, z); if (look == 1) b = max(b, step(.45, bump_(vec2(o.x * 120., o.y * 160.)))); c = mix(c, dark, b * (look == 3 ? .35 : 1.)); c = mix(c, dark, smoothstep(-.140, -.155, o.x) * .8); }
      if (zn == 6) { float along = o.x + z * .18; if (up > .5) { c = mix(c, dark, max(smoothstep(.004, 0., abs(along + .010) - .008), smoothstep(.36, .43, z) * .7) * step(z, .46)); if (look == 1) c = mix(c, dark, step(.5, m) * .6); } else c = mix(vec3(.56, .57, .58), dark, smoothstep(.40, .45, z) * .5); }
      if (zn == 3) c = mix(c, dark, smoothstep(-.196, -.204, o.x) * smoothstep(-.236, -.228, o.x)); if (zn == 1) c = o.x < .176 ? vec3(.55) : vec3(.050); if (zn == 2) return vec4(.52, .13, .02, .12); if (zn == 5) c = vec3(.42, .085, .070);
    } else if (sp == 2) {
      vec3 b = look == 1 ? vec3(.125, .112, .098) : vec3(.080, .074, .068), red = look == 1 ? vec3(.42, .165, .062) : vec3(.44, .115, .026); c = b; if (zn == 0) { c = mix(red, b, back); c = mix(c, vec3(.62), smoothstep(-.060, -.085, o.x) * (1. - back)); vec3 h = look == 1 ? vec3(.050, .046, .042) : vec3(.016); c = mix(c, h, head); float e = length(vec2(o.x - .152, o.y - .033)); if (e < .0105 && e > .0055 && abs(o.y - .033) > .0035) c = vec3(.62); if (head > .5 && o.y < .008 && o.x > .118) c = mix(c, vec3(.60), .6 * step(.5, fract(z * 160.))); }
      if (zn == 1) { c = vec3(.58, .36, .035); r = .45; } if (zn == 3) c = vec3(.022); if (zn == 4) c = mix(b, b * .45, smoothstep(-.06, -.10, o.x)); if (zn == 6) c = up > .5 ? mix(b, b * .5, smoothstep(.02, -.03, o.x)) : mix(red * .8, vec3(.16, .15, .14), smoothstep(.12, .24, z)); if (zn == 5) c = vec3(.085, .050, .030);
    } else if (sp == 3) {
      float s = step(.62, bump_(vec2(o.x * 230., (atan(o.z, o.y + .01)) * 9.))); c = mix(vec3(.010, .030, .018), vec3(.030, .012, .034), m); r = .32; if (zn == 0 && look == 0) c = mix(c, back > .5 ? vec3(.30, .22, .12) : vec3(.60, .57, .50), s * .85); if (zn == 1) c = look == 1 ? vec3(.62, .45, .06) : vec3(.030); if (zn == 4 || zn == 6 || zn == 3) { float e = step(.80, fract(o.x * 60. + z * 26.)); c = mix(vec3(.022, .020, .019), look == 1 ? vec3(.075, .058, .040) : vec3(.24, .155, .075), e); r = .5; if (zn == 6 && up < .5) c = vec3(.030, .027, .025); } if (zn == 5) c = vec3(.25, .095, .055);
    } else if (sp == 4) {
      vec3 hood = look == 1 ? vec3(.105, .098, .095) : vec3(.020), b = vec3(.165, .092, .050); if (look == 1) b = vec3(.170, .120, .080); c = b; if (zn == 0) { c = mix(mix(vec3(.66), vec3(.42, .245, .135), smoothstep(.022, .038, z)), b, back); c = mix(c, hood, smoothstep(.050, .062, o.x + (o.y < 0. ? .012 : 0.))); } if (zn == 1) c = vec3(.60, .36, .29); if (zn == 3) c = z > .017 ? vec3(.68) : vec3(.045); if (zn == 4) c = mix(b, vec3(.075, .062, .055), smoothstep(-.03, -.07, o.x)); if (zn == 6) c = up > .5 ? vec3(.085, .070, .060) : vec3(.26); if (zn == 5) c = vec3(.30, .16, .12);
    } else { vec3 g = mix(vec3(.022, .070, .032), vec3(.060, .075, .030), m * .5); c = g; r = .4; if (zn == 0) { c = mix(vec3(.72), g, smoothstep(.004, .012, o.y - (o.x > .13 ? .024 : 0.))); if (o.x < -.075) c = z > .018 ? vec3(.72) : vec3(.075, .028, .095); } if (zn == 3) c = vec3(.030); if (zn == 1) c = vec3(.010); if (zn == 4 || zn == 6) c = up > .5 ? vec3(.030, .032, .036) : vec3(.17, .17, .18); }
    if (zn == 2) return vec4(vec3(.006), .08); return vec4(c, r); }`,
};

const NEAR = 15, SHADOW = 26, REACH = [115, 95, 80, 75, 60, 110], SIDE = -.05, SEEN = .0065;       // m from the eye: the finer shape, shadows, how far each kind is drawn on the ground; how wide a bird in the sky looks at least, in radians
// far up in the sky: a body, a tail and two wings, with the same zones
export function speck() {
  const k = new Kit(); k.loft([[-.135, .006, .014, .012], [.010, -.002, .054, .054], [.120, .024, .034, .035], [.190, .016, .004, .005]].map(([x, y, w, h]) => ring(x, y, w, h, 3)), zone(0), solid).loft([[-.105, .017], [-.236, .034]].map(([x, w]) => [[x, .006, -w], [x, .009, 0], [x, .006, w]]), zone(3), solid);
  for (const s of SIDES) k.loft(flip(blade([[.040, .012, .035, .135, .012], [.060, .012, .250, .130, .007], [-.034, .012, .455, .018, .002]], [1, 0, 0], [0, 1, 0], 3), s), zone(6), { closed: true }); return k.build();
}
export class Birds {
  constructor(scene, waters, place, man) { this.life = new LandBirds(waters, place, man); const m = bodyMaterial(LAND); this.near = new Pool(scene, shape(true), m, 30); this.far = new Pool(scene, shape(false), m, 80, { cast: false }); this.sky = new Pool(scene, speck(), m, 270, { cast: false }); this.up = new Aloft(); }
  // eye: where the camera is, and fx, fy the direction it looks in; q: how far to draw on this device, 1 is everything
  update(dt, me, eye, when, q = 1) {
    const L = this.life, small = q < .6; L.max = small ? 12 : 40; for (const s of L.sky) s.max = s === L.crows ? small ? 34 : 70 : small ? 60 : 170; if (dt) L.update(dt, me, when); this.near.begin(); this.far.begin(); this.sky.begin(); this.up.begin(); let fine = small ? 1 : 30;
    // far away in the sky a bird is drawn a little larger than it is: narrower than a dot of the screen, a flock would flicker or vanish
    const one = (b) => {
      const x = b.x - eye.x, y = b.y - eye.y, d = hypot3(x, y, b.z - eye.z), up = b.flap !== null; if (d > (up ? 470 : REACH[b.sp] * q) || (d > 6 && eye.fx !== undefined && x * eye.fx + y * eye.fy < d * SIDE)) return; let k = SIZE[b.sp] * b.size; if (up) k *= Math.min(2.4, Math.max(1, d * SEEN / (.92 * k))); const t = b.sp + 8 * b.look;
      if (up) this.up.put(b.x, b.y, b.z + (b.hop || 0), LAND.reach[b.sp] * k); const how = up ? [t, b.bank, 0, b.flap] : [t, b.peck, b.yaw, b.v > .02 ? -1 - b.step % 6.2832 : -1], z = b.z + (b.hop || 0); (d < NEAR * q && fine-- > 0 ? this.near : (up ? d > 45 * q : small && d > 22) ? this.sky : this.far).put(b.x, b.y, z, b.a, k, k, k, how, up ? b.pitch : 0, !small && d < SHADOW);
    };
    for (const f of L.flocks) for (const b of f.birds) one(b); for (const s of L.sky) for (const b of s.list) one(b); this.near.end(); this.far.end(); this.sky.end();
  }
}
const hypot3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
