// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever sits at the helm of the motorboat: the body of the people in the city (world/bodies.js), seated, in a rain jacket, a life
// vest and a toque, and two arms that are bent anew for every picture, so that the hands stay on the wheel and on the lever. From the
// seat you see the same arms as your own. Forward is +x, up +y, right +z, in metres. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit } from './kit.js';
import { CLIPS, JOINT, bones } from '../life/gait.js';
import { WEAR } from './figures.js';
import { SHELL, oval, pod, turned } from '../play/parts.js';

const COAT = { c: '#cf9a2f', r: .42 }, SEAM = { c: '#a87a20', r: .5 }, VEST = { c: '#25344f', r: .8 }, WEB = { c: '#14181d', r: .7 }, GLOVE = { c: '#2a2f34', r: .78 }, PALM = { c: '#8f6b45', r: .8 }, KNIT = { c: '#1f2327', r: .95 }, CAP = { c: '#8c3a2d', r: .95 }, CUFF = { c: '#7d3126', r: .95 }, LENS = { c: '#0c0e10', r: .07 };
// skin, hair, jacket, trousers, shoes, hat, dark things, pale things, inside of the mouth, eyes
const TONES = ['#b98560', '#3a2a20', COAT.c, '#2b3440', '#3c3a36', '#8c3a2d', '#0d0f11', '#e8e2d4', '#5a2d28', '#1b1512'], ROUGH = [.55, .7, .42, .85, .6, .92, .4, .6, .6, .2];
const { PI, abs, cos, max, min, sin, sqrt } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;

// how somebody sits there: a little forward, feet flat on the floor, looking ahead
const POSE = { ...CLIPS.sit.pose(0), pelvis: [0, 0, -.03], spine: [0, 0, -.08], chest: [0, 0, -.10], neck: [0, 0, .08], head: [0, 0, .09] };
for (const [s, k] of [['R', 1], ['L', -1]]) Object.assign(POSE, { ['thigh' + s]: [-k * .05, -k * .13, 1.24], ['shin' + s]: [0, 0, -1.16], ['foot' + s]: [0, 0, -.05] });

// The body without its arms as one still shape, its hip at the origin. body: from world/bodies.js, after unpack()
export function sitter(body) {
  const g = body(0), P = g.attributes.position, N = g.attributes.normal, B = g.attributes.aBone, W = g.attributes.aPart, idx = g.index.array, at = bones({ ...POSE, at: [0, 0, 0] }), wear = WEAR.short, c = new THREE.Color(), tones = TONES.map((t) => c.set(t).toArray()), k = new Kit();
  const arm = (i) => { const [a, b, w] = [B.getX(i), B.getY(i), B.getZ(i)], is = (v) => v > 4.5 && v < 10.5; return (is(a) ? 1 - w : 0) + (is(b) ? w : 0); };
  const put = (i, off = 0) => { const [a, b, w] = [B.getX(i), B.getY(i), B.getZ(i)], p = [P.getX(i) + N.getX(i) * off, P.getY(i) + N.getY(i) * off, P.getZ(i) + N.getZ(i) * off], n = [N.getX(i), N.getY(i), N.getZ(i)], o = [0, 0, 0], q = [0, 0, 0]; for (const [e, s] of [[a, 1 - w], [b, w]]) { if (!s) continue; const { r, p: t } = at[e], j = JOINT[e]; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { o[v] += s * r[v * 3 + u] * (p[u] - j[u]); q[v] += s * r[v * 3 + u] * n[u]; } for (let v = 0; v < 3; v++) o[v] += s * t[v]; } o[1] -= JOINT[0][1]; return [o, q]; };
  const add = (pick, off, tone) => {
    const pos = [], nor = [], col = [], kit = []; for (let i = 0; i < idx.length; i += 3) { const t = [idx[i], idx[i + 1], idx[i + 2]]; if (!pick(t)) continue; for (const v of t) { const [p, n] = put(v, typeof off === 'function' ? off(v) : off), s = B.getW(v) | 0; pos.push(...p); nor.push(...n); col.push(...(tone ? c.set(tone.c).toArray() : tones[s] || tones[0])); kit.push(tone ? tone.r : ROUGH[s] ?? .7, 0, 0, 0); } }
    const o = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); o.setAttribute('position', f(pos, 3)); o.setAttribute('normal', f(nor, 3)); o.setAttribute('color', f(col, 3)); o.setAttribute('kit', f(kit, 4)); o.setIndex([...Array(pos.length / 3).keys()]); k.parts.push(o);
  };
  add((t) => t.every((i) => { const w = W.getX(i); return (w < .5 || (w & wear)) && arm(i) < .72; }) && !(t.every((i) => P.getY(i) > 1.662)), 0);
  const on = (e, [x, y, z]) => { const { r, p } = at[e], j = JOINT[e], d = [x - j[0], y - j[1], z - j[2]]; return [0, 1, 2].map((i) => r[i * 3] * d[0] + r[i * 3 + 1] * d[1] + r[i * 3 + 2] * d[2] + p[i] - (i === 1 ? JOINT[0][1] : 0)); }, H = (x, y, z) => on(4, [x, y, z]), C = (x, y, z) => { const t = clamp((y - 1.02) / .14, 0, 1), a = on(1, [x, y, z]), b = on(2, [x, y, z]); return a.map((v, i) => mix(v, b[i], t)); };
  // The life vest: a thick shell around the chest that is cut out for the arms and the neck, two straps over the shoulders, two belts
  const N0 = 56, girth = (y, a) => { const f = abs(cos(a)) ** .72 * Math.sign(cos(a)), s = abs(sin(a)) ** .72 * Math.sign(sin(a)), low = clamp((y - .99) / .06, 0, 1); return [.006 + f * (f > 0 ? .132 : .122) - .02 * clamp((y - 1.34) / .1, 0, 1), s * mix(.152, .163, clamp((y - 1.1) / .2, 0, 1)), low]; }, rim = (a) => { const c = cos(a), side = clamp((.62 - abs(c)) / .34, 0, 1), neck = c > 0 ? .085 * max(0, 1 - (sin(a) / .42) ** 2) : .035 * max(0, 1 - (sin(a) / .42) ** 2); return mix(1.435 - neck, 1.262, side * side * (3 - 2 * side)); };
  k.loft([[0, -.012], [0, .020], [.02, .031], ...[.10, .19, .28].map((t) => [t, .034]), [.325, .024], [.37, .034], ...[.46, .55, .62].map((t) => [t, .034]), [.665, .024], [.71, .034], [.82, .034], [.93, .030], [.985, .018], [1, -.014]].map(([t, out]) => Array.from({ length: N0 }, (_, i) => { const a = i / N0 * 2 * PI, y = mix(1.005, rim(a), t), [x, z] = girth(y, a), l = Math.hypot(x, z) || 1, open = cos(a) > .5 && abs(z) < .008 ? .5 : 1; return C(x + x / l * out * open, y, z + z / l * out * open); })), VEST, { closed: true });
  for (const s of [1, -1]) k.loft([[-.112, 1.385, .028], [-.108, 1.43, .024], [-.075, 1.478, .020], [-.03, 1.503, .018], [.015, 1.500, .018], [.055, 1.474, .020], [.092, 1.425, .024], [.108, 1.38, .028]].map(([x, y, thick], i, l) => { const [p, q] = [l[max(0, i - 1)], l[min(l.length - 1, i + 1)]], u = [q[0] - p[0], q[1] - p[1]], m = Math.hypot(...u); return oval(.036, thick * .62, 3.2, 14).map(([o, v]) => C(x - u[1] / m * v, y + u[0] / m * v, s * .098 + o)); }), VEST, { closed: true, caps: true });
  for (const y of [1.095, 1.215]) { k.loft([[-.014, .034], [-.012, .0385], [.012, .0385], [.014, .034]].map(([h, out]) => Array.from({ length: N0 }, (_, i) => { const a = i / N0 * 2 * PI, [x, z] = girth(y + h, a), l = Math.hypot(x, z); return C(x + x / l * out, y + h, z + z / l * out); })), WEB, { closed: true }); pod(k, .014, .034, .054, .005, SHELL, ...C(girth(y, 0)[0] + .040, y, 0), 0, 0, -.12); }
  // the collar of the jacket, zipped up to just below the chin
  k.loft([[1.440, .082, .092], [1.475, .073, .080], [1.505, .067, .072], [1.522, .066, .070], [1.527, .062, .066], [1.520, .056, .060], [1.47, .054, .058]].map(([y, rx, rz]) => Array.from({ length: 32 }, (_, i) => { const a = i / 32 * 2 * PI; return on(2, [.002 + cos(a) * rx + (y - 1.47) * .25, y - cos(a) * .016, sin(a) * rz]); })), COAT, { closed: true });
  // The toque: ribbed knit with its edge rolled up, over the hair
  const cap = (y, grow) => { const t = clamp((y - 1.655) / .105, 0, 1), r = sqrt(max(0, 1 - t ** 2.3)); return [.014 - .010 * t, (.104 + grow) * r, (.083 + grow) * r]; }, ribs = 72, knit = (list, s, rib) => k.loft(list.map(([y, g]) => Array.from({ length: ribs }, (_, i) => { const a = i / ribs * 2 * PI, [m, rx, rz] = cap(y, g + (i % 2 ? rib : 0)); return H(m + cos(a) * rx, y + cos(a) * .115 * rx, sin(a) * rz); })), s, { closed: true });
  knit([[1.64, .003], [1.655, .010], [1.68, .013], [1.70, .015], [1.72, .016], [1.735, .016], [1.747, .014], [1.755, .010], [1.759, .004], [1.76, 0]], CAP, .0032); knit([[1.628, .002], [1.626, .011], [1.633, .0175], [1.648, .020], [1.664, .0195], [1.674, .017], [1.677, .011], [1.672, .004]], CUFF, .0046);
  // sunglasses: two curved lenses in a thin frame that rest on the nose and the ears
  for (const s of [1, -1]) { const at = (u, v, o = 0) => { const a = s * (.27 + u * .27); return H(.026 + (.104 + o) * cos(a) - v * .10, 1.607 + v + u * .001, (.104 + o) * sin(a)); }, ring = (g, o) => oval(.98 * g, .0205 * g, 2.9, 22).map(([u, v]) => at(u, v - abs(u) * .002, o)); k.loft([ring(1, .002), ring(.7, .0036), ring(.35, .0042), ring(.02, .0044)], LENS, { closed: true }); const edge = ring(1.03, .002); k.tube([...edge, edge[0]], .0018, WEB, 40, 5); k.tube([at(1.02, .010, .001), H(.062, 1.616, s * .083), H(.0, 1.616, s * .0855), H(-.022, 1.606, s * .0845)], .0021, WEB, 12, 5); }
  k.tube([H(.129, 1.611, -.006), H(.132, 1.613, 0), H(.129, 1.611, .006)], .0019, WEB, 6, 5); return k.build();
}
// where the shoulders are, measured from the hip
export const SHOULDER = (() => { const at = bones({ ...POSE, at: [0, 0, 0] }); return [5, 8].map((i) => at[i].p.map((v, e) => v - (e === 1 ? JOINT[0][1] : 0))); })();

// ---- the arms. A hand holds a round bar that runs along z through the origin; the forearm comes from -x, the back of the hand is up.
export const UPPER = .29, FORE = .265, WRIST = [-.098, .010];
export function hand(side, bar = .0155) {               // side: 1 for the left hand, whose thumb points to +z, -1 for the right
  const k = new Kit(), z = (v) => v * side, slab = (x, y, w, h, a = 0) => oval(w, h, 2.8, 18).map(([u, v]) => [x - v * sin(a), y + v * cos(a), u]);
  k.loft([slab(-.118, .006, .029, .021), slab(-.095, .009, .029, .0195, .05), slab(-.068, .016, .037, .0175, .15), slab(-.040, .024, .0425, .0155, .22), slab(-.014, .0265, .0425, .0135, -.05), slab(-.002, .026, .040, .011, -.3)], GLOVE, { closed: true, caps: true });
  const w = .0105, R = bar + w * .92; for (let i = 0; i < 4; i++) {
    const o = z(.0305 - i * .0208), long = [2.55, 2.85, 2.75, 2.35][i], pts = [[-.022, .027, o]]; for (let j = 0; j <= 7; j++) { const a = 1.75 - long * 1.32 * j / 7; pts.push([cos(a) * R * (1 + .06 * sin(j * 1.6)), sin(a) * R * (1 + .06 * sin(j * 1.6)), o * (1 - .02 * j)]); } k.tube(pts, [.0106, .0110, .0106, .0094][i], GLOVE, 22, 9); k.ball([.0104, .0108, .0104, .0092][i], GLOVE, ...pts.at(-1), 9); pod(k, .020, .006, .0155, .0028, KNIT, -.0085, .0385 - (i === 3 ? .002 : 0), o, 0, 0, -.12);      // a pad over every knuckle
  }
  k.tube([[-.082, .004, z(.022)], [-.055, .000, z(.043)], [-.030, -.008, z(.050)], [-.012, -.019, z(.0535)], [.006, -.0255, z(.054)]], .0118, GLOVE, 18, 9).ball(.0114, GLOVE, .006, -.0255, z(.054), 9); k.ball(.021, GLOVE, -.066, .004, z(.024), 10);
  pod(k, .052, .010, .064, .004, PALM, -.052, .003, z(-.004), 0, 0, .22); turned(k, [-.150, .004, 0], [-.106, .008, 0], [[0, .030], [.1, .0325], [.3, .031], [.5, .0325], [.7, .031], [.9, .0325], [1, .030]], KNIT, 18); pod(k, .026, .006, .034, .0025, WEB, -.112, .0325, 0, 0, 0, .1); return k;
}
// a sleeve along x, with soft folds that sit where cloth gathers
const sleeve = (k, L, list, folds) => { const n = 20, rows = []; for (let i = 0; i <= 26; i++) { const t = i / 26; let j = 0; while (j < list.length - 2 && t > list[j + 1][0]) j++; const [a, r0] = list[j], [b, r1] = list[j + 1], r = mix(r0, r1, clamp((t - a) / (b - a), 0, 1)); rows.push(Array.from({ length: n }, (_, q) => { const u = q / n * 2 * PI, f = 1 + folds(t, u); return [t * L, sin(u) * r * f, cos(u) * r * f * .94]; })); } k.loft(rows, COAT, { closed: true, caps: true }); };
export function forearm() { const k = new Kit(); sleeve(k, FORE + .03, [[0, .050], [.15, .053], [.45, .049], [.86, .042], [.88, .0455], [.99, .0455], [1, .037]], (t, u) => .045 * sin(t * 21 + u * 1.0) * (1 - t) * (.6 + .4 * sin(u * 2 + 1)) + .03 * sin(t * 47 + sin(u) * 1.6) * clamp((t - .5) * 3, 0, 1) * clamp((.86 - t) * 12, 0, 1)); turned(k, [FORE * .985, 0, 0], [FORE + .032, 0, 0], [[0, .0462], [.5, .0468], [1, .0462]], SEAM, 20); pod(k, .034, .006, .03, .002, SEAM, FORE * 1.04, .046, .010); return k; }
export function upper() { const k = new Kit(); k.ball(.0545, COAT, UPPER, 0, 0, 16); sleeve(k, UPPER, [[0, .069], [.2, .069], [.6, .060], [1, .053]], (t, u) => .05 * sin(t * 17 - u * 1.2) * t * (.6 + .4 * sin(u * 3))); k.ball(.071, COAT, 0, 0, 0, 16); return k; }

// Bends one arm: from the shoulder S to the wrist W, with the elbow hanging towards D. Turns the two parts and stretches them a little
// when the way is longer than the arm. All are places in the boat
const X = new THREE.Vector3(1, 0, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
export function bend(top, low, S, W, D) {
  a.subVectors(W, S); const far = a.length(), d = min(far, (UPPER + FORE) * .995), x = (d * d + UPPER * UPPER - FORE * FORE) / (2 * d), h = sqrt(max(0, UPPER * UPPER - x * x)), s = far / d; a.divideScalar(far); n.copy(D).addScaledVector(a, -D.dot(a)).normalize();
  b.copy(S).addScaledVector(a, x * s).addScaledVector(n, h); top.position.copy(S); n.subVectors(b, S); top.scale.x = n.length() / UPPER; top.quaternion.setFromUnitVectors(X, n.normalize()); low.position.copy(b); n.subVectors(W, b); low.scale.x = n.length() / FORE; low.quaternion.setFromUnitVectors(X, n.normalize()); return b;
}
