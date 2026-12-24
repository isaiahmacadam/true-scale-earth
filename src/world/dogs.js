// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Dogs on their walks, and the lead to the hand that holds it. 3D made with: Claude Opus 5.6. Own design, no breed in particular.
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

const ring = (x, y, w, h, n = 8) => Array.from({ length: n }, (_, j) => { const t = j / n * Math.PI * 2; return [x, y + Math.sin(t) * h, Math.cos(t) * w]; });
const COATS = [[.030, .022, .016], [.36, .22, .10], [.62, .52, .38], [.16, .085, .040], [.70, .67, .62], [.12, .12, .125]];
// a dog 55 cm high at the shoulder, looking along +x
function dog() {
  const k = new Kit(), fur = { c: '#ffffff', r: .85, paint: 1 }, dark = { c: '#0d0b0a', r: .4 };
  k.loft([ring(-.36, .47, .03, .03), ring(-.32, .47, .075, .085), ring(-.20, .455, .090, .105), ring(-.02, .445, .095, .115), ring(.14, .440, .100, .130), ring(.25, .465, .080, .115), ring(.31, .53, .055, .080), ring(.355, .60, .050, .065)], fur, { closed: true, caps: true });
  k.loft([ring(.30, .665, .035, .040), ring(.34, .672, .062, .066), ring(.41, .668, .058, .058), ring(.455, .648, .036, .036), ring(.52, .640, .028, .026), ring(.545, .638, .014, .014)], fur, { closed: true, caps: true });
  k.ball(.013, dark, .548, .648, 0, 6); for (const e of [1, -1]) k.ball(.009, dark, .447, .684, e * .034, 5).loft([ring(.345, .720, .012, .022, 5).map(([x, y, z]) => [x, y, z + e * .048]), ring(.335, .660, .008, .030, 5).map(([x, y, z]) => [x, y, z + e * .070]), ring(.340, .625, .003, .008, 5).map(([x, y, z]) => [x, y, z + e * .072])], fur, { closed: true, caps: true });
  for (const e of [1, -1]) for (const [x, w] of [[.18, .036], [-.26, .044]]) k.loft([[x, .42, w * 1.25], [x + (x < 0 ? .02 : 0), .30, w], [x - (x < 0 ? .035 : 0), .17, w * .62], [x, .04, w * .55], [x + .02, .0, w * .66]].map(([X, y, r]) => Array.from({ length: 6 }, (_, j) => { const t = j / 6 * Math.PI * 2; return [X + Math.cos(t) * r * 1.15, y, e * .062 + Math.sin(t) * r]; })), fur, { closed: true });
  k.tube([[-.34, .50, 0], [-.45, .56, 0], [-.52, .66, 0]], .020, fur, 5, 5); k.torus(.072, .010, { c: '#7a2320', r: .6 }, .325, .565, 0, 0, Math.PI / 2, Math.PI * 2, 10); return k.build();
}
export class Dogs {
  constructor(scene) {
    const swing = 'float ph_ = tone.a * 6.2831853 + (position.x > 0. ? 0. : 1.9) + (position.z > 0. ? 3.14159 : 0.), low_ = clamp((.40 - position.y) / .40, 0., 1.); transformed.x += sin(ph_) * low_ * .13; transformed.y += max(cos(ph_), 0.) * low_ * .035; if (position.x < -.35) transformed.z += sin(uTime * 9.) * (position.x + .35) * .45;';
    this.pool = new Pool(scene, dog(), kitMaterial({ key: 'dog', vMain: swing, vPars: 'uniform float uTime;' }), 18);
    const k = new Kit(); k.tube(Array.from({ length: 6 }, (_, i) => [i / 5, -Math.sin(i / 5 * Math.PI) * .12, 0]), .004, { c: '#1c1a1a', r: .7 }, 7, 3); this.lead = new Pool(scene, k.build(), kitMaterial(), 18, { cast: false });
  }
  draw(dogs, reach = 60) {
    this.pool.begin(); this.lead.begin();
    for (const d of dogs) { const p = d.with, s = d.size; if (p.d > (d.free ? 130 : reach)) continue; const c = COATS[d.coat], ph = d.v > .15 ? d.phase % 1 : .25; this.pool.put(d.x, d.y, d.z, d.a, s, s, s * (.85 + d.coat % 3 * .1), [...c, ph], d.tilt || 0, p.d < 38); if (d.free) continue;
      // the lead runs from the left hand to the collar, and hangs a little
      const h = p.height, hx = p.x + p.ox + Math.cos(p.a) * .30 * h - Math.sin(p.a) * .20 * h, hy = p.y + p.oy + Math.sin(p.a) * .30 * h + Math.cos(p.a) * .20 * h, hz = p.z + .96 * h, x = d.x + Math.cos(d.a) * .32 * s, y = d.y + Math.sin(d.a) * .32 * s, z = d.z + .60 * s, L = Math.hypot(x - hx, y - hy) || .01, R = Math.hypot(L, z - hz); if (p.d < 30) this.lead.put(hx, hy, hz, Math.atan2(y - hy, x - hx), R, 1, 1, undefined, Math.atan2(z - hz, L), false); }
    this.pool.end(); this.lead.end();
  }
}
