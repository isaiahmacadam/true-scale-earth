// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A tall decorated tree on a square: a slim cone of drooping boughs, a star of light on top and a low fence with a garland round its foot.
// The proportions, the star and the fence follow photos of the tree at the Vancouver Art Gallery, see cities/vancouver/festive/christmas.json.
// Read from photos, not measured: its width, the fence, the size of the bows.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { passing } from './later.js';
import { dice } from '../life/festive.js';

const NEEDLES = [{ c: '#1f3a24', r: .95 }, { c: '#28482b', r: .95 }, { c: '#335634', r: .95 }], CORE = { c: '#14251a', r: 1 }, STAR = { c: '#dfeaff', r: .4, glow: 1.7 }, FENCE = { c: '#23282a', r: .6 }, BOW = { c: '#b3161d', r: .55 }, GARLAND = { c: '#2a4a2c', r: .95 };
const TURN = 2.39996, TAU = Math.PI * 2;
export const FOOT = 1.1;                                 // metres from the lowest boughs to the fence

// how wide the tree is at a share t of its height, against its foot
const wide = (t) => Math.pow(1 - t, .9) * .97 + .03;

// A bough is one long drooping spike and shorter ones left and right of it, each with three sides
function boughs(high, R) {
  const kinds = NEEDLES.map(() => ({ pos: [], idx: [] })), A = new THREE.Vector3(), B = new THREE.Vector3(), S = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const spike = (o, x, y, z, dx, dy, dz, long, r) => {
    const b = o.pos.length / 3; A.set(dx, dy, dz).normalize(); S.crossVectors(A, UP).normalize(); T.crossVectors(S, A);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .52, c = Math.cos(a) * r, s = Math.sin(a) * r; o.pos.push(x + S.x * c + T.x * s, y + S.y * c + T.y * s, z + S.z * c + T.z * s); }
    B.set(x, y, z).addScaledVector(A, long); o.pos.push(B.x, B.y, B.z); o.idx.push(b, b + 1, b + 3, b + 1, b + 2, b + 3, b + 2, b, b + 3);
  };
  const tips = [], rows = Math.round(high / .62); for (let l = 0; l < rows; l++) {
    const t = l / rows, w = R * wide(t), n = Math.max(5, Math.round(w * TAU / .62));
    for (let i = 0; i < n; i++) {
      const v = (k) => dice(l, i, k), a = (i + l * .37 + v(0) * .5) / n * TAU, c = Math.cos(a), s = Math.sin(a), long = Math.min(w, .95 + .35 * v(1)) * mix(1, .75, t), y = .55 + t * (high - .75) + (v(2) - .5) * .3, from = Math.max(.02, w - long * .9), o = kinds[Math.floor(v(3) * 3)], sag = .34 + v(4) * .28;
      spike(o, c * from, y, s * from, c, -sag, s, long, .13); tips.push([c * (from + long * .82), y - sag * long * .72 + .07, s * (from + long * .82)]);
      for (let k = 0; k < 6; k++) { const f = .22 + k * .12, e = k % 2 ? 1 : -1, q = a + e * (.72 + v(5 + k) * .35); spike(o, c * (from + long * f), y - sag * long * f, s * (from + long * f), Math.cos(q), -sag * .8, Math.sin(q), long * (.52 - k * .035), .075); }
    }
  }
  return { tips, shapes: kinds.map(({ pos, idx }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.panel = true; return g; }) };
}
const mix = (a, b, t) => a + (b - a) * t;

// the five-pointed outline of the star, as corners [across, up]
const outline = (r) => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? r * .45 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

// spec: { at: [x, y], height: with the star, star: its size, wide: across the foot }. -> what stands there, and [x, y, z, kind] for each light:
// kind 0 on the boughs, 1 on the star, 2 on the garland. ring: the fence, for running into.
export function fir(terrain, { at: [x, y], height, star, wide: W }, count) {
  const z = terrain.surface ? terrain.surface(x, y, 1e3) : terrain.ground(x, y), high = height - star, R = W / 2, near = passing(terrain), all = passing(terrain), { shapes, tips } = boughs(high, R), lights = [];
  shapes.forEach((g, i) => near.kit.add(g, NEEDLES[i], x, z, -y));
  all.kit.cyl(R * .74, .05, high * .96, 20, CORE, x, z + .5 + high * .48, -y).cyl(.22, .26, .8, 8, FENCE, x, z + .3, -y);
  // the star stands twice, crosswise, so that it is a star from every side
  const s0 = outline(star * .5), s1 = outline(star * .26), mid = z + height - star * .5; for (const [c, s] of [[1, 0], [0, 1]]) for (const p of [s0, s1]) for (let i = 0; i < 10; i++) { const a = p[i], b = p[i + 1]; all.kit.rod([x + a[0] * c, mid + a[1], -y + a[0] * s], [x + b[0] * c, mid + b[1], -y + b[0] * s], .022, STAR, 5); if (p === s0) for (const f of [.17, .5, .83]) lights.push([x + mix(a[0], b[0], f) * c, y - mix(a[0], b[0], f) * s, mid + mix(a[1], b[1], f), 1]); }
  all.kit.rod([x, z + high * .97, -y], [x, mid - star * .2, -y], .04, FENCE, 6);
  // the fence with its garland and bows
  const Q = R + FOOT, n = 28, ring = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * Q, y + Math.sin(i / n * TAU) * Q]), floor = (p) => terrain.surface ? terrain.surface(...p, z + 1) : z;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % n], a = floor(p), b = floor(q), P = (t, h) => [mix(p[0], q[0], t), mix(a, b, t) + h, -mix(p[1], q[1], t)]; near.kit.rod(P(0, 0), P(0, 1.02), .025, FENCE, 6); for (const h of [.14, .94]) near.kit.rod(P(0, h), P(1, h), .014, FENCE, 4, true); for (let k = 1; k < 9; k++) near.kit.rod(P(k / 9, .14), P(k / 9, .94), .007, FENCE, 3, true);
    const hang = (t) => P(t, .96 - .16 * Math.sin(Math.PI * t)); for (let k = 0; k < 5; k++) near.kit.rod(hang(k / 5), hang((k + 1) / 5), .075, GARLAND, 6, true); for (let k = 0; k < 7; k++) { const h = hang((k + .5) / 7), o = 1 + .1 / Q; lights.push([x + (h[0] - x) * o, y + (-h[2] - y) * o, h[1] + .03 * (k % 2 ? 1 : -1), 2]); }
    if (i % 2) return; const e = i / n * TAU, o = (r, w, h) => [x + Math.cos(e) * (Q + r) - Math.sin(e) * w, a + .92 + h, -(y + Math.sin(e) * (Q + r) + Math.cos(e) * w)];      // a bow: two loops, two ends and a knot
    for (const k of [-1, 1]) { near.kit.rod(o(.1, 0, 0), o(.13, k * .19, .09), .05, BOW, 5); near.kit.rod(o(.1, k * .19, .09), o(.1, k * .17, -.06), .035, BOW, 5); near.kit.rod(o(.1, 0, 0), o(.12, k * .1, -.32), .03, BOW, 4); } near.kit.ball(.055, BOW, ...o(.12, 0, 0), 6);
  });
  // lights sit at the ends of the boughs and between them, all over the cone and thicker nowhere
  for (let i = 0; i < count; i++) {
    const t = 1 - Math.sqrt(1 - (i + .5) / count * .9985), a = i * TURN + dice(i, 1) * .5, w = R * wide(t) * (.90 + .13 * dice(i, 2)), h = .35 + t * (high - .5) + (dice(i, 3) - .5) * .25; lights.push([x + Math.cos(a) * w, y + Math.sin(a) * w, z + h, 0]);
  }
  const ends = [z + .5, z + high], shape = { near: near.finish(), all: all.finish(), lights, z, ends, tips: tips.length, walls: new Float32Array(ring.flatMap((p, i) => { const q = ring[(i + 1) % n]; return [p[0], p[1], q[0], q[1], Math.max(floor(p), floor(q)) + 1.02]; })) };
  return shape;
}
