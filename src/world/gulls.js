// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a gull looks like in the air and at rest: white, with pale grey back and wings, as on the Pacific coast.
// 3D made with: Claude Opus 5.6. Own design. Where they fly is decided in life/gulls.js.
import { Gulls as Flock } from '../life/gulls.js';
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

const WHITE = { c: '#f1f0ec', r: .8 }, GREY = { c: '#a3aab2', r: .8 }, TIP = { c: '#7f868e', r: .8 }, BILL = { c: '#d9a93a', r: .5 }, FOOT = { c: '#c98f8a', r: .7 }, EYE = { c: '#15120f', r: .3 };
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
  const k = new Kit(); k.loft([ring(-.23, .185, .012, .012), ring(-.15, .180, .052, .040), ring(-.02, .180, .078, .070), ring(.09, .200, .068, .070), ring(.145, .245, .044, .052), ring(.165, .295, .036, .042), ring(.180, .335, .036, .035), ring(.205, .345, .022, .024)], WHITE, solid);
  k.loft([ring(.215, .338, .010, .012, 5), ring(.268, .326, .005, .007, 5)], BILL, solid);
  for (const s of sides) { k.ball(.0065, EYE, .196, .350, s * .030, 5); k.loft(flip([[[.09, .235, .058], [.10, .205, .072], [.08, .170, .064]], [[-.04, .245, .046], [-.04, .200, .086], [-.05, .160, .070]], [[-.18, .215, .024], [-.18, .190, .056], [-.18, .170, .044]], [[-.31, .200, .006], [-.31, .195, .016], [-.31, .186, .010]]], s), GREY); k.cyl(.006, .006, .115, 5, FOOT, 0, .058, s * .032).box(.055, .006, .035, FOOT, .016, .003, s * .032); }
  k.loft([ring(.08, .245, .040, .022, 6), ring(-.04, .232, .058, .024, 6), ring(-.18, .205, .032, .018, 6)], GREY, solid); return k.build();
}
export class Gulls {
  constructor(scene, parts) {
    this.flock = new Flock(parts);
    // tone: lift of the wing, bend of its outer half, bank
    const wings = 'float w_ = abs(position.z), s_ = sign(position.z), in_ = max(w_ - .05, 0.), out_ = max(w_ - .27, 0.); if (in_ > 0. && abs(position.x) < .2) { transformed.y += in_ * sin(tone.x) + out_ * tone.y; transformed.z = s_ * (.05 + in_ * cos(tone.x)); transformed.x -= out_ * abs(tone.y) * .25; } { float c_ = cos(tone.z), q_ = sin(tone.z); transformed.yz = vec2(c_ * transformed.y - q_ * transformed.z, q_ * transformed.y + c_ * transformed.z); }';
    const head = 'float t_ = smoothstep(.235, .30, position.y) * tone.x; { vec2 p_ = transformed.xz - vec2(.16, 0.); transformed.xz = vec2(.16, 0.) + mat2(cos(t_), -sin(t_), sin(t_), cos(t_)) * p_; } if (position.y < .11) transformed.y = mix(transformed.y, .11, tone.y);';
    this.air = new Pool(scene, flying(), kitMaterial({ key: 'gullAir', vMain: wings }), 24); this.rest = new Pool(scene, resting(), kitMaterial({ key: 'gullRest', vMain: head }), 24);
  }
  update(dt, me, eye, sky) {
    this.flock.update(dt, me, sky); this.air.begin(); this.rest.begin();
    for (const g of this.flock.list) {
      const d = Math.hypot(g.x - eye.x, g.y - eye.y, g.z - eye.z), k = g.size, near = d < 38; if (d > 260) continue;
      if (g.state === 'stand' || g.state === 'swim') { const swim = g.state === 'swim'; this.rest.put(g.x, g.y, g.z - (swim ? .10 * k : 0), g.a, k, k, k, [g.head, swim ? 1 : 0, 0, 1], 0, near); continue; }
      const p = g.power, b = Math.sin(g.beat * Math.PI * 2), lag = Math.sin(g.beat * Math.PI * 2 - 1.1); this.air.put(g.x, g.y, g.z, g.a, k, k, k, [.13 * (1 - p) + p * (b * .62 + .12), -.30 * (1 - p) + p * lag * .55 - .06 * p, g.bank, 1], Math.max(-.35, Math.min(.5, g.vz / Math.max(4, g.v) * .7 + (g.v < 4 ? .35 : 0))), near);
    }
    this.air.end(); this.rest.end();
  }
}
