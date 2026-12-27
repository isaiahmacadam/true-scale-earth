// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The wood of a leafy tree: a trunk, limbs that arch out to the edge of the crown, branches on them, and sprays of fine twigs at
// the ends. Every bough thins towards its tip and grows from a thicker one, as on a real tree in winter.
// Source: own design, after the habit of common street trees. The proportions are a guess.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { curtain } from './weeping.js';

const TURN = 2.39996, UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
// how a crown is built, by its shape in trees.js: limbs, how steeply they climb, how far a branch stands off its limb (radians), how much of the trunk goes on through the crown
const HABIT = {
  0: { limbs: 15, climb: 1.05, open: .85, leader: .9, girth: .052 },
  2: { limbs: 20, climb: 3.4, open: .42, leader: .97, girth: .058 },
  3: { limbs: 12, climb: .62, open: .95, leader: .5, girth: .05 },
  4: { limbs: 13, climb: 1.5, open: .75, leader: .72, girth: .055 },
  7: { limbs: 15, climb: .95, open: .8, leader: .62, girth: .085 },
};

// a bent, thinning pipe through the points of a line. `grain` is where a point lies on the bark: the angle around the branch as cosine and sine,
// how far along it, and how thick the branch is, one number for all of it, so that its furrows run together where it thins instead of ending
export function pipe(out, line, radius, sides, solid) {
  const size = radius(.35, 0), first = out.pos.length / 3, side = new THREE.Vector3(), over = new THREE.Vector3(), along = new THREE.Vector3(); side.set(1, 0, .013); let run = first * .37;      // no two branches begin at the same piece of bark
  let area = 0;
  line.forEach((p, i) => {
    if (i) {
      const length = p.distanceTo(line[i - 1]); run += length;
      if (out.grain) area += length * (radius((i - 1) / (line.length - 1), 0) + radius(i / (line.length - 1), 0));
    }
    along.subVectors(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]).normalize(); side.addScaledVector(along, -side.dot(along)); if (side.lengthSq() < 1e-4) side.set(0, 0, 1).addScaledVector(along, -along.z); side.normalize(); over.crossVectors(along, side);
    for (let j = 0; j < sides; j++) { const a = j / sides * 6.28319, c = Math.cos(a), s = Math.sin(a), r = radius(i / (line.length - 1), a), x = side.x * c + over.x * s, y = side.y * c + over.y * s, z = side.z * c + over.z * s; out.pos.push(p.x + x * r, p.y + y * r, p.z + z * r); out.nor.push(x, y, z); out.grain?.push(c, s, run, size); if (solid) { out.uv.push(...solid); out.shade.push(.5 + .5 * i / line.length); } }
    if (i) for (let j = 0; j < sides; j++) { const a = first + (i - 1) * sides + j, b = first + (i - 1) * sides + (j + 1) % sides; out.idx.push(a, b, a + sides, b, b + sides, a + sides); }
  });
  (out.groups ??= []).push({ first, area });
}
// a line from a to b that sags or arches through c, a little crooked
const bow = (a, c, b, n, r, wild) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t, w = i && i < n ? wild : 0; return new THREE.Vector3(a.x * u * u + 2 * c.x * u * t + b.x * t * t + (r() - .5) * w, a.y * u * u + 2 * c.y * u * t + b.y * t * t + (r() - .5) * w * .6, a.z * u * u + 2 * c.z * u * t + b.z * t * t + (r() - .5) * w); });
const at = (line, t, p, way) => { const f = Math.min(.9999, Math.max(0, t)) * (line.length - 1), i = Math.floor(f); p.lerpVectors(line[i], line[i + 1], f - i); way?.subVectors(line[i + 1], line[i]).normalize(); return p; };

// kind and S: the shape, see SHAPES in trees.js; the crown is 1 wide from its middle and the tree S.tall high.
// solid, spray: where the picture is all wood, and the corner [u, v, width] of the picture of a spray of twigs.
// `wood` is the trunk with its limbs, `fine` the branches and twigs that leaves would hide. `tips` says where every spray of twigs
// grows, which way and how long it is: that is where the leaves go, so that a crown has the same shape in summer as in winter.
export function branches(kind, S, r, solid, spray) {
  const make = () => ({ pos: [], nor: [], uv: [], shade: [], idx: [] }), wood = { ...make(), grain: [] }, fine = make(), tips = [], H = S.tall, yb = S.base * H, span = H - yb, T = HABIT[kind];
  const root = r() * 6, top = yb + span * T.leader, trunk = bow(new THREE.Vector3(), new THREE.Vector3((r() - .5) * .12, top * .5, (r() - .5) * .12), new THREE.Vector3((r() - .5) * .16, top, (r() - .5) * .16), 8, r, .05), thick = (t) => T.girth * (t < .02 ? 1.45 : 1) * (1 - .88 * Math.pow(t, 1.25)); pipe(wood, [trunk[0], at(trunk, .05, new THREE.Vector3()), ...trunk.slice(1)], (t, a) => thick(t) * (1 + .16 * Math.max(0, 1 - t * 9) * Math.sin(a * 3 + root)), 12);      // the foot spreads into roots
  const twigs = S.skirt ? curtain({ fine, tips, r, spray, S }) : (p, way, long, twice) => {               // a picture of a spray, at the end of a branch two of them crossed
    const roll = r() * 3.14; for (const q of twice ? [0, 1.57] : [0]) { tips.push({ p: p.clone(), way: way.clone(), long, roll: roll + q });
      B.crossVectors(way, Math.abs(way.y) > .9 ? D.set(1, 0, 0) : UP).normalize().applyAxisAngle(way, roll + q); const b = fine.pos.length / 3, w = long * .46; C.crossVectors(B, way);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { fine.pos.push(p.x + B.x * (u - .5) * 2 * w + way.x * v * long, p.y + B.y * (u - .5) * 2 * w + way.y * v * long, p.z + B.z * (u - .5) * 2 * w + way.z * v * long); const L = Math.hypot(p.x, p.z, .4); fine.nor.push(p.x / L * .7 + C.x * .3, .6, p.z / L * .7 + C.z * .3); fine.uv.push(spray[0] + u * spray[2], spray[1] + v * spray[2]); fine.shade.push(.8 + .2 * v); }
      fine.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  const inside = (p) => { const t = Math.min(1, Math.max(0, (p.y - yb) / span)), w = Math.max(.12, S.wide(t)), d = Math.hypot(p.x, p.z); if (d > w) { p.x *= w / d; p.z *= w / d; } p.y = Math.min(p.y, H * .985); return p; };
  const bough = (from, way, long, girth) => {             // a branch with its twigs
    const end = inside(new THREE.Vector3().copy(from).addScaledVector(way, long).addScaledVector(UP, long * .18)), mid = new THREE.Vector3().copy(from).addScaledVector(way, long * .55), line = bow(from, mid, end, 3, r, long * .12), n = Math.max(2, Math.round(long / .19)); pipe(fine, line, (t) => girth * (1 - .78 * t) + .0012, 3, solid);
    for (let k = 0; k < n; k++) { const t = .3 + .7 * (k + r() * .4) / n; at(line, t, A, D); const out = new THREE.Vector3().copy(D).applyAxisAngle(UP, (k % 2 ? 1 : -1) * (.45 + r() * .5)); out.y += .12 + r() * .25; twigs(A.clone(), out.normalize(), .26 + r() * .14); }
    at(line, .97, A, D); twigs(A.clone(), D.clone(), .34, true);
  };
  for (let i = 0; i < T.limbs; i++) {
    const t = Math.pow((i + .6) / T.limbs, .85), a = i * TURN + r() * .7, w = Math.max(.1, S.wide(t)) * (.8 + r() * .18), y1 = yb + t * span * .95, y0 = Math.min(top * .96, Math.max(yb * (.82 + r() * .2), y1 - w * T.climb * (.8 + r() * .4))), from = at(trunk, y0 / top, new THREE.Vector3()), end = new THREE.Vector3(Math.cos(a) * w, y1, Math.sin(a) * w), long = from.distanceTo(end);
    const mid = new THREE.Vector3(Math.cos(a) * w * .52, y0 + (y1 - y0) * (kind === 4 ? .62 : .42), Math.sin(a) * w * .52), line = bow(from, mid, end, 5, r, long * .07), girth = Math.min(thick(y0 / top) * .72, .012 + long * .022); const swell = Math.min(girth * 1.3, thick((y0 / top * 8 + 1) / 9) * .9 - .002); pipe(wood, line, (t) => (t ? girth * (1 - .88 * t) : swell) + .002, 5);      // it swells where it leaves the trunk, but its end stays inside
    const n = Math.max(3, Math.round(long / .2)); for (let k = 0; k < n; k++) { const f = .22 + .74 * (k + r() * .5) / n; at(line, f, A, D); const from = A.clone(), way = new THREE.Vector3().copy(D).applyAxisAngle(UP, (k % 2 ? 1 : -1) * T.open * (.7 + r() * .6)); way.y += (r() - .3) * .5; bough(from, way.normalize(), long * (.42 - .2 * f) * (.75 + r() * .5) + .1, girth * (1 - .8 * f) * .55); }
    at(line, .96, A, D); bough(A.clone(), D.clone(), .22, girth * .2);
  }
  for (let i = 0; i < 5; i++) { at(trunk, .72 + i * .068, A, D); const a = i * TURN + 1; bough(A.clone(), new THREE.Vector3(Math.cos(a) * .7, 1, Math.sin(a) * .7).normalize(), .3, .007); }
  return { wood: shape(wood), fine: shape(fine, true), tips };
}
// A whole limb changes together. The trunk goes first. Interleave low and high
// limbs by reading their index backwards in binary. Give each a share of the
// interval by length times mean diameter. Half the area is in by halfway.
function turns(groups, count, pictured) {
  const times = new Uint8Array(count);
  if (pictured) {
    // A bough includes the sprays up to the next bough, even on a weeping willow.
    groups.forEach(({ first }, i) => times.fill(Math.round(255 * (i * .618034 % 1)), first, groups[i + 1]?.first));
  } else {
    let total = 0, before = 0;
    const limbs = groups.slice(1).map(({ first, area }, i) => {
      let order = 0;
      for (let j = i, f = .5; j; j >>= 1, f *= .5) order += (j & 1) * f;
      total += area;
      return { first, end: groups[i + 2]?.first, area, order };
    });
    for (const { first, end, area } of limbs.sort((a, b) => a.order - b.order)) {
      const t = (before + area * .5) / total;
      times.fill(Math.round(255 * (.36 + .55 * t * t)), first, end);
      before += area;
    }
  }
  return new THREE.BufferAttribute(times, 1, true);
}
export function shape({ pos, nor, uv, shade, idx, grain, groups }, pictured) {
  const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  set('position', pos, 3); set('normal', nor, 3);
  if (grain) set('grain', grain, 4);
  if (pictured) {
    // All the twig coordinates are multiples of 1/32, exactly representable in half precision.
    g.setAttribute('uv', new THREE.Float16BufferAttribute(uv, 2)); set('shade', shade, 1);
  }
  g.setAttribute('turn', turns(groups, pos.length / 3, pictured));
  g.setIndex(idx); return g;
}
