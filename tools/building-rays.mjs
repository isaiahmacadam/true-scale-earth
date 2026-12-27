// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Work in east, north, up. Follow the line of sight backwards from the suspect surface to the eye.
// Triangle soup in one array: a, b-a, c-a and what the surface belongs to. A negative hit is the inside
// of a face. A face that the renderer culls from behind must never hide another leak.
export const WALL = 0, GLASS = 1, ROOM = 2, FRONT = 3;
const stride = 10;
export class Shell {
  constructor() { this.t = new Float64Array(4096 * stride); this.end = 0; }
  add(a, b, c, kind = WALL) {
    if (this.end === this.t.length) { const t = this.t; this.t = new Float64Array(t.length * 2); this.t.set(t); }
    const t = this.t, k = this.end; this.end += stride;
    for (let j = 0; j < 3; j++) { t[k + j] = a[j]; t[k + j + 3] = b[j] - a[j]; t[k + j + 6] = c[j] - a[j]; }
    t[k + 9] = kind;
  }
  append(other) {
    if (!other.end) return;
    if (this.end + other.end > this.t.length) {
      const t = new Float64Array(this.end + other.end);
      t.set(this.t.subarray(0, this.end)); this.t = t;
    }
    this.t.set(other.t.subarray(0, other.end), this.end); this.end += other.end;
  }
  // The rectangle occupies exactly the opening named on the plan. Never excuse a whole wall or model.
  opening({ name, why, a, b, high }) {
    if (!name?.trim() || !why?.trim() || ![a, b].every((p) => p?.length === 3 && p.every(Number.isFinite)) || a[2] !== b[2] || !(Number.isFinite(high) && high > 0) || !Math.hypot(a[0] - b[0], a[1] - b[1])) throw Error('An opening needs its name, reason, two sill corners and height');
    const c = [b[0], b[1], b[2] + high], d = [a[0], a[1], c[2]]; this.add(a, b, c, GLASS); this.add(a, c, d, GLASS);
  }
  index() {
    const t = this.t, order = this.order = new Uint32Array(this.end / stride);
    for (let i = 0; i < order.length; i++) order[i] = i * stride;
    const split = (l, r) => {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], first = lo.slice(), last = hi.slice();
      for (let i = l; i < r; i++) for (let j = 0; j < 3; j++) {
        const k = order[i] + j, a = t[k], b = a + t[k + 3], c = a + t[k + 6];
        first[j] = Math.min(first[j], a + b + c); last[j] = Math.max(last[j], a + b + c);
        lo[j] = Math.min(lo[j], a, b, c); hi[j] = Math.max(hi[j], a, b, c);
      }
      const node = { lo, hi, l, r, left: null, right: null };
      if (r - l <= 8) return node;
      const span = (j) => last[j] - first[j]; let j = span(0) > span(1) ? 0 : 1; if (span(2) > span(j)) j = 2;
      const cut = .5 * (last[j] + first[j]); let m = l;
      for (let i = l; i < r; i++) { const k = order[i] + j; if (3 * t[k] + t[k + 3] + t[k + 6] < cut) { const a = order[i]; order[i] = order[m]; order[m++] = a; } }
      if (Math.min(m - l, r - m) < (r - l) / 16) m = (r + l) >> 1;
      node.left = split(l, m); node.right = split(m, r); return node;
    };
    this.root = split(0, order.length); this.stack = []; return this;
  }
  // Nearest intersection. With 'sight' we only care whether the eye sees the point, so stop at the first obstruction.
  ray(o, d, far = Infinity, sight = false) {
    const t = this.t, stack = this.stack, order = this.order, x = o[0], y = o[1], z = o[2], u = d[0], v = d[1], w = d[2];
    const ix = 1 / (u || 1e-30), iy = 1 / (v || 1e-30), iz = 1 / (w || 1e-30);
    let hit = 0, n = 1; stack[0] = this.root;
    while (n) {
      const node = stack[--n], a = node.lo, b = node.hi;
      const x0 = (a[0] - x) * ix, x1 = (b[0] - x) * ix, y0 = (a[1] - y) * iy, y1 = (b[1] - y) * iy, z0 = (a[2] - z) * iz, z1 = (b[2] - z) * iz;
      if (Math.max(0, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)) > Math.min(far, Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1))) continue;
      if (node.left) { stack[n++] = node.left; stack[n++] = node.right; continue; }
      for (let i = node.l; i < node.r; i++) {
        const k = order[i], ax = t[k + 3], ay = t[k + 4], az = t[k + 5], bx = t[k + 6], by = t[k + 7], bz = t[k + 8];
        const px = v * bz - w * by, py = w * bx - u * bz, pz = u * by - v * bx, det = ax * px + ay * py + az * pz;
        if (Math.abs(det) < 1e-10 || sight && det > 0 && t[k + 9] === FRONT) continue;
        const dx = x - t[k], dy = y - t[k + 1], dz = z - t[k + 2], s = (dx * px + dy * py + dz * pz) / det;
        if (s < -1e-8 || s > 1.00000001) continue;
        const qx = dy * az - dz * ay, qy = dz * ax - dx * az, qz = dx * ay - dy * ax, h = (u * qx + v * qy + w * qz) / det;
        if (h < -1e-8 || s + h > 1.00000001) continue;
        const r = (bx * qx + by * qy + bz * qz) / det;
        if (r <= .0001 || r >= far) continue;
        if (sight) return r;
        far = r; hit = det > 0 ? r : -r;
      }
    }
    return hit;
  }
}

const up = [0, 0, 1], horizontal = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4 + .18), Math.sin(i * Math.PI / 4 + .18), 0]);
const point = (o, d, s) => [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
// A flag, a parapet and a missing roof can all show the reverse of a wall. Check whether the air on
// the exposed side is bounded by other outward faces. With no roof a fourth wall may be missing too.
function within(mesh, p) {
  const covered = mesh.ray(p, up) < 0;
  let sides = 0, pair = false;
  for (let i = 0; i < 4; i++) {
    const left = mesh.ray(p, horizontal[i]) < 0, right = mesh.ray(p, horizontal[i + 4]) < 0;
    sides += left + right; pair ||= left && right;
    if (sides + 2 * (3 - i) < (covered ? 4 : 6)) return false;
  }
  return pair && sides >= (covered ? 4 : 6);
}

export class Survey {
  constructor(ground, nearby) { this.nearby = nearby; this.ground = ground; this.spots = new Map(); this.samples = 0; this.rays = 0; }
  // Projected area in the clearest view of this spot. Count a cell once per direction.
  record(name, level, kind, at, area, eye, view) {
    const key = [name, level, kind, ...at.map((x) => Math.floor(x / 10))].join('/');
    let spot = this.spots.get(key);
    if (!spot) this.spots.set(key, spot = { name, level, kind, at, area: 0, views: 0, eye, score: 0 });
    const sums = spot.sums ||= {};
    if (!(view in sums)) { spot.views++; sums[view] = 0; }
    sums[view] += area; spot.score += area;
    if (sums[view] > spot.area) { spot.area = sums[view]; spot.at = at; spot.eye = eye; }
  }
  visible(mesh, p, d, far) {
    this.rays++;
    if (mesh.ray(p, d, far, true)) return;
    const eye = point(p, d, far);
    if (eye[2] < this.ground(eye[0], eye[1]) + .1 || mesh.ray(eye, up)) return;
    for (let r = 1; r < far; r += 2) if (p[2] + r * d[2] < this.ground(p[0] + d[0] * r, p[1] + d[1] * r)) return;
    return eye;
  }
  // A room can replace only part of a row of windows. Look through every pane that disappears,
  // even if there is no furniture or far wall for a ray to strike. Test before and after at the
  // same point. A reveal, room pane or named doorway can sit a little behind the outside.
  replaced(removed, loaded, name, level) {
    if (!removed.end) return;
    const t = removed.t;
    for (let k = 0; k < removed.end; k += stride) {
      const a = t[k + 3], b = t[k + 4], c = t[k + 5], x = t[k + 6], y = t[k + 7], z = t[k + 8];
      const n = [b * z - c * y, c * x - a * z, a * y - b * x], len = Math.hypot(...n);
      if (!len) continue;
      const p = [t[k] + (a + x) / 3, t[k + 1] + (b + y) / 3, t[k + 2] + (c + z) / 3];
      if (p[2] <= this.ground(p[0], p[1])) continue;
      this.samples++;
      for (const side of [1, -1]) {
        const d = n.map((q) => q / len * side), eye = this.visible(loaded, p, d, 8);
        if (!eye || loaded.ray(point(p, d, -1.5), d, 9.5, true)) continue;
        this.record(name, level, 'lost pane', p, len / 2, eye, side);
        break;
      }
    }
  }
  hand(mesh, name, level, roomOnly = false) {
    mesh.index();
    if (!mesh.end) return;
    const t = mesh.t, seen = new Int8Array(mesh.end / stride), screen = new Screen(mesh);
    for (const [view, d] of directions.entries()) {
      // Rasterise first, then check an actual unobstructed sight line. Most of a city's triangles
      // (furniture, the insides of columns, etc.) never get a ray of their own.
      screen.draw(mesh, d, (k, p, pixels) => {
        const room = t[k + 9] === ROOM, i = k / stride;
        if (roomOnly && !room || seen[i] < 0 || p[2] < this.ground(p[0], p[1])) return;
        const a = t[k + 3], b = t[k + 4], c = t[k + 5], x = t[k + 6], y = t[k + 7], z = t[k + 8];
        if (!room && !seen[i]) {
          const n = [b * z - c * y, c * x - a * z, a * y - b * x], len = Math.hypot(...n);
          for (let j = 0; j < 3; j++) n[j] /= len; const inside = point(p, n, -.35);
          // For double-sided materials, require the other side to be visible too. Winding
          // alone says nothing about a sheet drawn on both sides.
          const enclosed = !mesh.ray(p, n.map((q) => -q), .35) && within(mesh, inside);
          const front = enclosed && (t[k + 9] === FRONT || !mesh.ray(p, n, 60, true) || directions.some((q) =>
            n[0] * q[0] + n[1] * q[1] + n[2] * q[2] > 0 && !mesh.ray(p, q, 60, true)));
          seen[i] = front ? 1 : -1;
          if (seen[i] < 0) return;
        }
        const far = d[2] < 0 ? (this.ground(p[0], p[1]) + 1.7 - p[2]) / d[2] : d[2] ? 85 : 22;
        if (far <= 0) return;
        const eye = this.visible(mesh, p, d, far); if (!eye) return;
        const roof = Math.abs(a * y - b * x) > Math.hypot(b * z - c * y, c * x - a * z);
        this.record(name, level, room ? 'room' : roof ? 'roof back' : 'wall back', p, pixels * screen.step ** 2, eye, view);
      });
      this.samples += screen.touched;
    }
    if (this.nearby) for (const spot of this.spots.values()) if (spot.level === level && spot.name === name) {
      for (const [i, eye] of this.nearby.eyes(name, spot.at).entries()) {
        const d = eye.map((q, j) => q - spot.at[j]), r = Math.hypot(...d);
        this.samples++;
        if (!this.visible(mesh, spot.at, d.map((q) => q / r), r) || this.nearby.blocker(name, spot.at, eye)) continue;
        (spot.neighbours ||= {})[i ? 'roof' : 'window'] = eye;
      }
    }
  }
}

const directions = [...[-.35, 0, .55, 1.5, 5].flatMap((s) => horizontal.map(([x, y]) => {
  const l = Math.hypot(1, s); return [x / l, y / l, s / l];
})), up];

// An orthographic depth buffer. At each pixel keep the nearest triangle, including the reverse of
// a one-sided wall. Its back may be invisible in the game, but getting to it from outside is a leak.
class Screen {
  constructor({ root: { lo, hi }, end }) {
    const span = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    this.step = Math.max(.45, span / 2200);
    this.width = Math.ceil(span / this.step) + 4;
    const size = this.width ** 2, n = end / stride;
    this.centre = lo.map((q, i) => (q + hi[i]) / 2);
    this.depth = new Float64Array(size).fill(-Infinity); this.face = new Int32Array(size);
    this.keys = new Uint32Array(size); this.count = new Uint32Array(n); this.pixel = new Uint32Array(n);
  }
  draw({ t, end }, d, hit) {
    const { width, step, centre, depth, face, keys, count, pixel } = this;
    const h = Math.hypot(d[0], d[1]), x = h ? d[0] / h : 1, y = h ? d[1] / h : 0;
    const u = [-y, x, 0], v = [-x * d[2], -y * d[2], h], mid = (width - 1) / 2;
    let n = 0;
    for (let k = 0; k < end; k += stride) {
      const X = t[k] - centre[0], Y = t[k + 1] - centre[1], Z = t[k + 2] - centre[2];
      const a = t[k + 3], b = t[k + 4], c = t[k + 5], e = t[k + 6], f = t[k + 7], g = t[k + 8];
      const ax = (u[0] * a + u[1] * b) / step, ay = (v[0] * a + v[1] * b + h * c) / step;
      const bx = (u[0] * e + u[1] * f) / step, by = (v[0] * e + v[1] * f + h * g) / step;
      const det = ax * by - ay * bx; if (Math.abs(det) < 1e-9) continue;
      const ox = (u[0] * X + u[1] * Y) / step + mid, oy = (v[0] * X + v[1] * Y + h * Z) / step + mid;
      const l = Math.ceil(ox + Math.min(0, ax, bx)), r = Math.floor(ox + Math.max(0, ax, bx));
      const low = Math.ceil(oy + Math.min(0, ay, by)), high = Math.floor(oy + Math.max(0, ay, by));
      if (l > r || low > high) continue;
      const oz = X * d[0] + Y * d[1] + Z * d[2], az = a * d[0] + b * d[1] + c * d[2], bz = e * d[0] + f * d[1] + g * d[2];
      const kind = t[k + 9], suspect = kind === ROOM || det < 0 && kind !== GLASS;
      // Intersect long triangles with each scan line. A diagonal strip on the railway
      // can cover a few pixels in a bounding box the size of a whole neighbourhood.
      const narrow = (r - l) * (high - low) > 128 && (r - l) * (high - low) > 4 * Math.abs(det);
      for (let j = low; j <= high; j++) {
        let from = l, to = r;
        if (narrow) {
          const y = j - oy;
          let a = Infinity, b = -Infinity;
          if (ay && y / ay >= 0 && y / ay <= 1) { const q = y / ay * ax; a = b = q; }
          if (by && y / by >= 0 && y / by <= 1) { const q = y / by * bx; a = Math.min(a, q); b = Math.max(b, q); }
          if (by !== ay) {
            const f = (y - ay) / (by - ay), q = ax + f * (bx - ax);
            if (f >= 0 && f <= 1) { a = Math.min(a, q); b = Math.max(b, q); }
          }
          if (a < b) { from = Math.max(l, Math.floor(ox + a)); to = Math.min(r, Math.ceil(ox + b)); }
        }
        for (let i = from; i <= to; i++) {
          const s = ((i - ox) * by - (j - oy) * bx) / det, q = ((j - oy) * ax - (i - ox) * ay) / det;
          if (s < -1e-9 || q < -1e-9 || s + q > 1.000000001) continue;
          const z = oz + s * az + q * bz, p = j * width + i;
          if (z < depth[p] || z === depth[p] && suspect) continue;
          if (depth[p] === -Infinity) keys[n++] = p;
          depth[p] = z; face[p] = suspect ? k / stride : -1;
        }
      }
    }
    for (let i = 0; i < n; i++) { const p = keys[i], id = face[p]; if (id >= 0) { count[id]++; pixel[id] = p; } }
    for (let i = 0; i < count.length; i++) if (count[i]) {
      const p = pixel[i], s = (p % width - mid) * step, q = ((p / width | 0) - mid) * step;
      hit(i * stride, centre.map((o, j) => o + u[j] * s + v[j] * q + d[j] * depth[p]), count[i]); count[i] = 0;
    }
    for (let i = 0; i < n; i++) depth[keys[i]] = -Infinity;
    this.touched = n;
  }
}
