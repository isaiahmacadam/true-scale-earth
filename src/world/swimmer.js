// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Your own arms while you swim, seen from your eyes: a dark wetsuit with gloves, as people wear in cold water, in three strokes that
// melt into each other: breaststroke, front crawl, and small circles with the hands while you rest. What dips under is hidden by the
// water itself. Forward is +x, up +y, right +z, in metres from your eyes. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { slim } from './slim.js';
import { FORE, UPPER, bend } from './skipper.js';

const { PI, cos, max, min, sin } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const SUIT = { c: '#171b21', r: .46 }, SEAM = { c: '#2f4a57', r: .5 }, GLOVE = { c: '#1d2127', r: .52 }, PALM = { c: '#2a3037', r: .7 };
const ring = (x, y, w, h, n = 14, e = 2.5) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, c = cos(a), s = sin(a), p = 2 / e; return [x, y + Math.sign(s) * Math.abs(s) ** p * h, Math.sign(c) * Math.abs(c) ** p * w]; });

// A flat hand, the wrist at the origin, the fingers along +x, the back of the hand up. side: 1 has its thumb at +z
function hand(side) {
  const k = new Kit(); k.loft([ring(-.02, 0, .0285, .0215), ring(.01, .001, .031, .020), ring(.04, .002, .040, .0185), ring(.075, .002, .0445, .0165), ring(.098, .000, .0435, .0145), ring(.108, -.002, .038, .010)], GLOVE, { closed: true, caps: true });
  [[.0325, .070, .06], [.0112, .080, .015], [-.0108, .074, -.03], [-.0315, .056, -.085]].forEach(([z, long, out], i) => {
    const r = [.0106, .0110, .0106, .0094][i], p = [0, .35, .7, 1].map((t) => [.088 + long * 1.12 * t, .001 - .016 * t * t, side * (z + out * long * t)]); k.tube(p, r, GLOVE, 9, 8).ball(r, GLOVE, ...p[3], 8).ball(r * 1.14, GLOVE, .099, .0025, side * z, 8);
  });
  const t = [[.012, -.004, side * .024], [.040, -.010, side * .047], [.066, -.013, side * .060], [.088, -.013, side * .064]]; k.tube(t, .0122, GLOVE, 9, 8).ball(.0122, GLOVE, ...t[3], 8); k.loft([ring(.012, -.014, .024, .005), ring(.09, -.012, .036, .004)], PALM, { closed: true, caps: true });
  return k;
}
// A sleeve along +x: neoprene lies close, with a few soft creases where the arm bends, and one seam
function sleeve(L, list, crease) {
  const k = new Kit(), rows = []; for (let i = 0; i <= 16; i++) { const t = i / 16; let j = 0; while (j < list.length - 2 && t > list[j + 1][0]) j++; const [a, p] = list[j], [b, q] = list[j + 1], u = clamp((t - a) / (b - a), 0, 1), r = mix(p, q, u * u * (3 - 2 * u)); rows.push(Array.from({ length: 16 }, (_, n) => { const w = n / 16 * 2 * PI, f = 1 + crease(t, w); return [t * L, sin(w) * r * f * .95, cos(w) * r * f]; })); }
  return k.loft(rows, SUIT, { closed: true, caps: true });
}
const forearm = () => { const k = sleeve(FORE + .02, [[0, .046], [.22, .0475], [.6, .038], [.92, .0295], [1, .0290]], (t, w) => .035 * sin(t * 44 + sin(w) * 1.4) * max(0, 1 - t * 4)); k.loft([[.90, .0305], [.905, .0335], [.985, .0330], [.99, .0300]].map(([t, r]) => ring(t * (FORE + .02), 0, r, r * .93, 16, 2)), GLOVE, { closed: true }); return k.loft([[.10, .0465], [.5, .0425], [.89, .0315]].map(([t, r]) => [-.10, .10].map((w) => [t * (FORE + .02), cos(w) * r * .985, sin(w) * r * 1.0])), SEAM); };
const upper = () => sleeve(UPPER, [[0, .058], [.3, .057], [.75, .048], [1, .0465]], (t, w) => .035 * sin(t * 40 + cos(w)) * max(0, t * 4 - 3)).ball(.0462, SUIT, UPPER, 0, 0, 12);

// Where the wrist of the right arm is through one stroke: [when, ahead, right, up from the water, how far the elbow lifts, the hand's tilt down].
// The left one mirrors it, at a crawl half a stroke later.
const BREAST = [[0, .63, .085, .012, 0, .02], [.22, .64, .08, .008, 0, .04], [.42, .55, .36, -.015, .1, .2], [.55, .38, .42, -.08, .3, .6], [.68, .24, .16, -.10, .2, .5], [.82, .42, .07, -.01, 0, .05]];
const CRAWL = [[0, .61, .16, .015, .1, .18], [.13, .62, .17, -.05, .15, .4], [.32, .30, .16, -.36, .3, 1.2], [.48, -.14, .24, -.38, .2, 1], [.60, -.30, .32, -.05, .6, .6], [.72, .02, .40, .13, 1, .9], [.86, .40, .29, .19, .9, .5]];
const REST = [[0, .36, .30, -.050, .1, .15], [.25, .39, .38, -.060, .1, .1], [.5, .36, .44, -.050, .1, .15], [.75, .32, .36, -.075, .1, .25]];
// smooth through all of them and round again
function along(list, t, out) {
  t = (t % 1 + 1) % 1; const n = list.length; let i = n - 1; while (i > 0 && list[i][0] > t) i--; const p = list[(i + n - 1) % n], a = list[i], b = list[(i + 1) % n], q = list[(i + 2) % n], tb = b[0] + (i === n - 1), ta = a[0], tp = p[0] - (i === 0), tq = q[0] + (i >= n - 2), h = tb - ta, u = (t - ta) / h, u2 = u * u, u3 = u2 * u;
  for (let k = 1; k < 6; k++) { const ma = (b[k] - p[k]) / (tb - tp) * h, mb = (q[k] - a[k]) / (tq - ta) * h; out[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * mb; } return out;
}
export const stroke = { BREAST, CRAWL, REST, along };

const S = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), F = new THREE.Vector3(), N = new THREE.Vector3(), R = new THREE.Vector3(), M = new THREE.Matrix4(), one = [0, 0, 0, 0, 0], two = [0, 0, 0, 0, 0], three = [0, 0, 0, 0, 0];
export class Arms {
  constructor(scene) {
    const mat = kitMaterial({ key: 'swimmer', slim: true }), top = slim(upper().build()), low = slim(forearm().build()), mesh = (g) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.g.add(m); return m; }; this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g);
    this.limbs = [1, -1].map((side) => ({ side, top: mesh(top), low: mesh(low), hand: mesh(slim(hand(-side).build())) })); this.in = 0; this.go = 0; this.wanted = false; this.lift = -.3;
  }
  show(on) { this.wanted = on; if (!on) { this.in = 0; this.g.visible = false; } }
  // camera: the eyes; a: heading; water: height of the surface in front of you; phase, crawl, going: which part of which stroke; climb: 0 to 1 while you pull yourself out
  pose(dt, { camera, a, water, phase, crawl, going, climb }) {
    const C = camera.position; if (!this.wanted) return; const first = !this.g.visible; this.g.visible = true; this.in = climb ? max(0, this.in - dt * 3.5) : min(1, this.in + dt * 1.1); this.go += (going - this.go) * min(1, dt * 3); this.g.position.copy(C); this.g.rotation.y = a;
    // the arms lie on the water: they follow its height a little softer than it moves
    const w = clamp(water - C.y, -.5, -.12); this.lift = first ? w : this.lift + (w - this.lift) * min(1, dt * 9); const L = this.lift, hidden = (1 - this.in) * .3, deep = L - .015;
    for (const l of this.limbs) {
      const z = l.side, p = along(REST, phase + (z < 0 ? .06 : 0), one), b = along(BREAST, phase, two), c = along(CRAWL, phase + (z < 0 ? .5 : 0), three); for (let i = 0; i < 5; i++) p[i] = mix(p[i], mix(b[i], c[i], crawl), this.go);
      S.set(.07, deep, z * .185); W.set(p[0], L + p[2] - hidden, z * p[1]); const lift = p[3]; D.set(-.25, mix(-.55, 1, lift), z * mix(.22, .75, lift)); const far = S.distanceTo(W), most = (UPPER + FORE) * .995; if (far > most) W.sub(S).multiplyScalar(most / far).add(S); E.copy(bend(l.top, l.low, S, W, D));
      // the hand goes on from the forearm and tips down by itself, the back of it up and a little outwards
      F.subVectors(W, E).normalize(); F.y = F.y * .45 - sin(p[4]) * .8; F.normalize(); N.set(0, 1, z * .22); R.crossVectors(F, N).normalize(); N.crossVectors(R, F); l.hand.position.copy(W); l.hand.quaternion.setFromRotationMatrix(M.makeBasis(F, N, R));
    }
  }
}
