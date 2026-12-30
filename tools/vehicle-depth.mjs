// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Check the same triangles and packed looks that the material sees. A rigid roll
// changes incidence, never the order of parts in the buffer. Test both orders
// against the depth resolution, and separately find actual reversals of order.
import * as THREE from 'three';
import { apart, look, slim } from '../src/world/slim.js';
import { DepthPairs, depthStep, visible } from './depth-pairs.mjs';

const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const minus = (a, b) => a.map((x, i) => x - b[i]);
const distance = [5, 15, 30, 60, 90, 110, 125, 150, 200, 300, 330, 450, 600];
const focal = 540 / Math.tan(33 * Math.PI / 180); // 1080 lines, 66 degrees

export function vehicleDepth(model, { from = 5, to = 600, both = false, facing = 0, survey = false } = {}) {
  const shell = new DepthPairs(), v = new THREE.Vector3(), styles = new Map();
  let thin = 0;
  function faceStyle(i) {
    if (!styles.has(i)) {
      const { color, kit } = look(i), rank = Math.floor(kit[0] / 2);
      styles.set(i, { rank, look: [...color, kit[0] % 2, ...kit.slice(1)].join() });
    }
    return styles.get(i);
  }
  function add(g, matrix, double) {
    const { position, look: attr } = g.attributes;
    if (!attr) return;
    const idx = (i) => g.index ? g.index.getX(i) : i;
    const point = (j) => {
      v.fromBufferAttribute(position, j);
      if (matrix) v.applyMatrix4(matrix);
      return [v.x, -v.z, v.y];
    };
    const style = (j) => faceStyle(apart(attr.getX(j), attr.getY(j))[0]);
    const { start, count } = g.drawRange, end = Math.min(start + count, g.index?.count ?? position.count);
    for (let i = start; i < end; i += 3) {
      const a = idx(i), b = idx(i + 1), c = idx(i + 2), paint = style(a);
      const p = point(a), q = point(b), r = point(c);
      const u = minus(q, p), w = minus(r, p), l = minus(r, q);
      const longest = Math.max(dot(u,u), dot(w,w), dot(l,l));
      if (dot(u,u) * dot(w,w) - dot(u,w) ** 2 < longest * (to / focal) ** 2) thin++;
      shell.face(p, q, r, { ...paint, name: shell.faces.length, both: double, facing,
        ranks: [paint.rank, style(b).rank, style(c).rank] });
    }
  }
  if (model.isBufferGeometry) add(slim(model), null, both);
  else {
    model.updateMatrixWorld(true);
    model.traverseVisible((m) => {
      if (!m.isMesh || m.material.depthWrite === false) return;
      const g = m.geometry;
      add(g.attributes.look ? g : slim(g.clone()), m.matrixWorld, m.material.side === THREE.DoubleSide);
    });
  }
  if (!shell.end) throw Error('No coloured triangles');
  const reverse = [], exact = [], ground = () => -Infinity;
  // A shared vertex can pick up a higher rank from an adjacent triangle.
  function rankAt(f, point) {
    const [x, y, z] = f.ranks;
    if (x === y && x === z) return x;
    const i = 10 * f.name, t = shell.t;
    const u = t.subarray(i+3,i+6), w = t.subarray(i+6,i+9), p = minus(point,t.subarray(i,i+3));
    const uu = dot(u,u), uw = dot(u,w), ww = dot(w,w), pu = dot(p,u), pw = dot(p,w);
    return x + ((y-x)*(pu*ww-pw*uw) + (z-x)*(pw*uu-pu*uw)) / (uu * ww - uw * uw);
  }
  function inspect(a, b, poly, n, cos, gap, mid, area) {
    const stand = rankAt(a, mid) - rankAt(b, mid);
    for (const sign of [1, -1]) {
      if (sign < 0 && !a.both || cos * sign < 0 && !b.both) continue;
      const shift = stand + (sign > 0 ? a.facing : 0) - (sign * cos > 0 ? b.facing : 0);
      const space = (q) => gap(q) * sign, h = space(mid);
      const tie = !shift && poly.every((q) => Math.abs(space(q)) < .00001);
      // A rank advances the surface by .00016 * d along the viewing ray.
      // Solve for d, including crossings between the sampled distances.
      const d = h / (.00016 * shift);
      if (!tie && (!(d > 0) || d > to || d * Math.hypot(1, 1.4) < from || area * (focal / d) ** 2 < 1)) continue;
      const normal = n.map((x) => sign * x);
      const seen = visible(shell, poly, normal, space, 0, Infinity, ground);
      if (!seen) continue;
      const issue = { a: a.name, b: b.name, ...seen };
      if (tie) exact.push(issue);
      else {
        const incidence = dot(normal, seen.direction);
        const at = Math.max(from, d / incidence), pixels = area * incidence * (focal / at) ** 2;
        if (at <= to && pixels >= 1) reverse.push({ ...issue, at, pixels });
      }
      break;
    }
    return survey;
  }
  const ranges = [from, ...distance.filter(d => d > from && d < to), to];
  const hits = shell.find(ranges, ground, undefined, inspect);
  // In one indexed draw, the later triangle wins equal depth. That is fine
  // for a window drawn over paint, but lets paint flash over a window in
  // the opposite order. Check the ranks at the actual ray, including the
  // corners shared with a neighbouring panel. Keep all raw hits as well.
  const late = [];
  if (model.isBufferGeometry && !both) {
    const triangle = new THREE.Triangle(), normal = new THREE.Vector3();
    function read(i) {
      triangle.a.fromArray(shell.t, i * 10);
      triangle.b.fromArray(shell.t, i * 10 + 3).add(triangle.a);
      triangle.c.fromArray(shell.t, i * 10 + 6).add(triangle.a);
      triangle.getNormal(normal);
    }
    for (const h of hits) {
      const { a, b, direction, point, distance: d } = h;
      read(a);
      const pixels = h.area * dot(normal.toArray(), direction) * (focal / d) ** 2;
      if (pixels < 1) continue;
      read(b);
      const gap = normal.dot(v.fromArray(point).sub(triangle.a)) / -dot(normal.toArray(), direction);
      const q = point.map((x, i) => x + direction[i] * gap);
      if (!triangle.containsPoint(v.fromArray(q))) continue;
      const shift = rankAt(shell.faces[b], q) - rankAt(shell.faces[a], point);
      const ahead = gap + .00016 * d * shift;
      if (ahead < 0 && -ahead <= depthStep(d)) late.push({ ...h, pixels });
    }
  }
  return { triangles: shell.faces.length, thin, hits, reverse, exact, late };
}
