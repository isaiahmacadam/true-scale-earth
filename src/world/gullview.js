// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Draws the gulls: the nearest ones with every feather (gull.js), all others as two simple shapes, one in the air and one at rest.
// 3D made with: Claude Opus 5.6. Own design. Where they fly and walk is decided in life/gulls.js.
import { Gulls as Flock } from '../life/gulls.js';
import { STAND } from './gait.js';
import { GullBody } from './gull.js';
import { Footing, gullMaterial, gullShade } from './gullskin.js';
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';
import { Aloft } from './past.js';

export const WINGS = .79;      // m from the middle of a gull to its furthest tip over a whole wingbeat, times its size. tests/past.test.js measures it
const BROWN = 'if (tone.w > 1.5) vTone = vec3(.42, .34, .27);';      // a young one, seen from far away
const WHITE = { c: '#e6e6e3', r: .8 }, GREY = { c: '#70777e', r: .8 }, TIP = { c: '#5f666d', r: .8 }, BILL = { c: '#d9a93a', r: .5 }, FOOT = { c: '#c98f8a', r: .7 }, EYE = { c: '#15120f', r: .3 };
const ring = (x, y, w, h, n = 7) => Array.from({ length: n }, (_, j) => { const t = j / n * Math.PI * 2; return [x, y + Math.sin(t) * h, Math.cos(t) * w]; }), solid = { closed: true, caps: true };
const sides = [1, -1], flip = (rows, s) => rows.map((r) => (s > 0 ? r : [...r].reverse()).map(([x, y, z]) => [x, y, z * s]));

function flying() {          // the wings lie flat along z, the shader lifts and bends them
  const k = new Kit(); k.loft([ring(-.24, .0, .012, .008), ring(-.17, .0, .045, .030), ring(-.02, -.005, .066, .062), ring(.12, .0, .050, .052), ring(.185, .014, .034, .036), ring(.235, .020, .032, .033), ring(.268, .016, .014, .014)], WHITE, solid);
  k.loft([ring(.262, .014, .010, .012, 5), ring(.318, .004, .005, .007, 5)], BILL, solid).loft([ring(-.22, .0, .045, .005, 4), ring(-.36, .0, .085, .003, 4)], WHITE, solid);
  for (const s of sides) k.ball(.0065, EYE, .238, .030, s * .029, 5);
  // [along the wing, front edge, back edge]
  const W = [[.02, .105, -.115], [.14, .125, -.105], [.27, .150, -.075], [.40, .115, -.070], [.54, .045, -.075], [.66, -.045, -.085]];
  for (const s of sides) { const up = (i, a, b, y = .010) => { const [z, f, e] = W[i], at = (t) => f + (e - f) * t; return [[at(a), y - .006, z], [at((a + b) / 2), y + .004, z], [at(b), y - .005, z], [at((a + b) / 2), y - .007, z]]; };
    k.loft(flip(W.slice(0, 5).map((_, i) => up(i, 0, .84)), s), GREY, solid).loft(flip([up(4, 0, .9), up(5, 0, .9)], s), TIP, solid).loft(flip(W.map((_, i) => up(i, .82, 1, .006)), s), WHITE, solid).loft(flip(W.map((_, i) => up(i, 0, .97, 0)), s), WHITE, solid); }
  return k.build();
}
function resting() {         // standing, with folded wings; its feet are at 0
  const k = new Kit(), low = (x, y) => y + Math.min(0, x - .02) * .30, sit = (rows) => rows.map((r) => r.map(([x, y, z]) => [x, low(x, y), z]));      // the body stands at a slant, its tail lower than its breast
  k.loft(sit([ring(-.23, .185, .012, .012), ring(-.15, .180, .052, .040), ring(-.02, .180, .080, .072), ring(.09, .205, .074, .074), ring(.140, .255, .052, .058), ring(.158, .310, .040, .042), ring(.180, .352, .034, .034), ring(.216, .358, .022, .023)]), WHITE, solid);
  k.loft([ring(.226, .354, .010, .012, 5), ring(.290, .342, .005, .007, 5)], BILL, solid);
  for (const s of sides) { k.ball(.0065, EYE, .194, .366, s * .031, 5); k.loft(flip(sit([[[.075, .245, .060], [.085, .205, .076], [.07, .165, .066]], [[-.04, .245, .046], [-.04, .200, .088], [-.05, .155, .072]], [[-.18, .215, .024], [-.18, .190, .056], [-.18, .165, .046]], [[-.35, .205, .006], [-.35, .198, .014], [-.35, .188, .010]]]), s), GREY); k.cyl(.006, .006, .115, 5, FOOT, 0, .058, s * .032).box(.055, .006, .035, FOOT, .016, .003, s * .032); }
  k.loft(sit([ring(.08, .252, .042, .022, 6), ring(-.04, .234, .058, .024, 6), ring(-.18, .205, .032, .018, 6)]), GREY, solid); return k.build();
}
const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); }, FLOAT = .035;      // m its middle lies above the water it swims on
export const onGround = (g) => g.state === 'stand' || g.state === 'walk';
// height of the middle of its body: on the ground `z` is where its feet are, on water the surface, in the air the middle itself
export const middle = (g) => g.z + (onGround(g) ? STAND : g.state === 'swim' ? FLOAT : 0) * g.size;
// The numbers its shape is posed with. Whoever moves a gull may leave most of them out
export function poseOf(g, o = {}) {
  const ground = onGround(g), swim = g.state === 'swim', rest = ground || swim; o.ground = true; o.open = g.open ?? (rest ? 0 : 1); o.legs = g.legs ?? (rest ? 1 : 0); o.tread = g.tread ?? (ground || (g.vz > 0 && !swim) ? smooth(o.legs * 2 - 1) : 0); o.stride = g.stride || 0; o.v = g.v || 0; o.power = g.power || 0; o.beat = g.beat || 0; o.bank = g.bank || 0; o.neck = g.neck ?? .35; o.head = g.head || 0; o.peck = g.peck || 0; o.gape = g.gape || 0; o.patter = g.patter || 0; o.swim = swim ? 1 : 0;
  o.pitch = g.pitch ?? (rest ? 0 : Math.max(-.35, Math.min(.5, g.vz / Math.max(4, g.v) * .7 + .35 * smooth((5.5 - g.v) / 3))) * (g.vz > 0 ? 1 - o.legs : 1)); return o;
}
export class View {
  // low: for phones, one near gull with less detail
  constructor(scene, parts, low) {
    this.flock = new Flock(parts); this.winter = { value: 0 };
    // tone: lift of the wing, bend of its outer half, bank
    const wings = 'float w_ = abs(position.z), s_ = sign(position.z), in_ = max(w_ - .05, 0.), out_ = max(w_ - .27, 0.); if (in_ > 0. && abs(position.x) < .2) { transformed.y += in_ * sin(tone.x) + out_ * tone.y; transformed.z = s_ * (.05 + in_ * cos(tone.x)); transformed.x -= out_ * abs(tone.y) * .25; } { float c_ = cos(tone.z), q_ = sin(tone.z); transformed.yz = vec2(c_ * transformed.y - q_ * transformed.z, q_ * transformed.y + c_ * transformed.z); } ' + BROWN;
    // tone: turn of the head, whether it swims, how far its legs are apart in a step
    const head = 'float t_ = smoothstep(.235, .30, position.y) * tone.x; { vec2 p_ = transformed.xz - vec2(.16, 0.); transformed.xz = vec2(.16, 0.) + mat2(cos(t_), -sin(t_), sin(t_), cos(t_)) * p_; } if (position.y < .116) transformed.x += sign(position.z) * tone.z * (1. - position.y / .116); if (position.y < .11) transformed.y = mix(transformed.y, .11, tone.y); ' + BROWN;
    this.air = new Pool(scene, flying(), kitMaterial({ key: 'gullAir', vMain: wings }), 24); this.rest = new Pool(scene, resting(), kitMaterial({ key: 'gullRest', vMain: head }), 24);
    this.up = new Aloft(); this.reach = low ? 8 : 16; this.near = Array.from({ length: low ? 1 : 3 }, () => ({ body: new GullBody(scene, gullMaterial(this.winter), low ? 0 : 1), g: null, pose: {}, last: '' })); for (const n of this.near) n.body.m.customDepthMaterial = gullShade; this.footing = new Footing(scene, this.near.length); this.slope = [0, 0]; const { terrain, city } = parts; this.floor = (x, y, z) => Math.max(terrain.surface(x, y, z + .3), city.shore?.(x, y) ?? -1e9);
  }
  // How high up is what a gull flies over, comes down on or has just left? Beyond the edge of a quay there is only water below it, so where it lands counts too, and a railing is no floor
  low(g) { const f = this.floor(g.x, g.y, g.z), s = g.state === 'land' && g.spot; return Math.max(f < g.z ? f : -1e9, s && Math.hypot(s[0] - g.x, s[1] - g.y) < 2 ? s[2] : -1e9, g.state === 'rise' ? g.left ?? -1e9 : -1e9); }
  // The gulls nearest to the eye get a body with feathers, those that have one keep it a little longer, and the one you are (`mine`) comes first; what is behind the viewer waits
  choose(eye) {
    const l = []; for (const g of this.flock.list) { const x = g.x - eye.x, y = g.y - eye.y, d = Math.hypot(x, y, g.z - eye.z), has = this.near.some((n) => n.g === g), behind = eye.fx !== undefined && d > 2.5 && x * eye.fx + y * eye.fy < -.1 * d; g.far = d; if (d < this.reach + (has ? 2 : 0)) l.push([g.mine ? 0 : d - (has ? 1.5 : 0) + (behind ? 40 : 0) - (g.young ? 4 : 0), g]); }
    l.sort((a, b) => a[0] - b[0]); const keep = new Set(l.slice(0, this.near.length).map((e) => e[1])); for (const n of this.near) if (n.g && !keep.delete(n.g)) n.g = null; for (const n of this.near) if (!n.g) for (const g of keep) { n.g = g; keep.delete(g); break; }
  }
  // dt 0: nothing lives on, it is only drawn again for a camera that moved, see play/photo.js
  update(dt, me, eye, sky) {
    if (dt) this.flock.update(dt, me, sky); const m = sky.month ?? 6; this.winter.value = m > 8 || m < 4 ? 1 : 0; this.choose(eye); this.air.begin(); this.rest.begin(); this.footing.begin(); this.up.begin(); const first = !this.warm; this.warm = true;
    for (const n of this.near) {
      // drawn once out of sight right at the start, so that nothing has to wait when the first one comes close
      const M = n.body.m, g = n.g; M.visible = !!g || first; if (!g) { if (first) { M.position.set(eye.x, eye.z, -eye.y); M.scale.setScalar(1e-5); } continue; }
      M.material.userData.young.value = g.young || 0; const o = poseOf(g, n.pose); let key = ''; for (const k in o) key += typeof o[k] === 'number' ? Math.round(o[k] * 2000) + ',' : ''; if (key !== n.last) { n.last = key; n.body.pose(o); } M.position.set(g.x, middle(g), -g.y); M.rotation.y = g.a; M.scale.setScalar(g.size);
      const rests = onGround(g) || o.swim; if (!rests) this.up.put(g.x, g.y, middle(g), WINGS * g.size, this.low(g)); const floor = rests ? g.z : this.floor(g.x, g.y, g.z); if (g.z - floor < 1) { for (let q = 0; q < 2; q++) { const e = this.floor(g.x + (q ? 0 : .15), g.y + (q ? .15 : 0), g.z) - this.floor(g.x - (q ? 0 : .15), g.y - (q ? .15 : 0), g.z); this.slope[q] = o.swim || Math.abs(e) > .15 ? 0 : e / .3; } if (rests && g.tilt) { this.slope[0] = g.tilt[0]; this.slope[1] = g.tilt[1]; } this.footing.under(M, n.body.legs, floor, this.slope, o.swim, rests ? g.firm : 1); }
    }
    for (const g of this.flock.list) {
      const d = g.far, k = g.size, close = d < 38; if (d > 260 || this.near.some((n) => n.g === g)) continue;
      const o = poseOf(g, this.far ||= {}); if (o.open < .5) { const step = Math.sin(o.stride * Math.PI * 2) * Math.max(Math.min(1, o.v / .25), o.patter) * .055; this.rest.put(g.x, g.y, middle(g) - .18 * k, g.a, k, k, k, [g.head || 0, o.swim, step, g.young ? 2 : 1], 0, close); continue; }
      if (!onGround(g) && !o.swim) this.up.put(g.x, g.y, middle(g), WINGS * k, this.low(g)); const p = o.power, low = 1 - .75 * o.legs, under = (n) => (n < 0 ? n * low : n), b = under(Math.sin(o.beat * Math.PI * 2)), lag = under(Math.sin(o.beat * Math.PI * 2 - 1.1));      // with its legs out it beats less far down, as in gull.js
      this.air.put(g.x, g.y, middle(g), g.a, k, k, k, [.13 * (1 - p) + p * (b * .62 + .12), -.30 * low * (1 - p) + p * lag * .55 - .06 * p, o.bank, g.young ? 2 : 1], o.pitch, close);
    }
    this.air.end(); this.rest.end(); this.footing.end();
  }
}
