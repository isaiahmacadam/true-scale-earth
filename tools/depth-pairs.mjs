// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// East, north, up. Work on one draw range at a time. A pair must have a common
// viewing side, enough area within one depth step, and a clear ray to the outside.
import { Shell, FRONT } from './building-rays.mjs';

const LEAST = .002, PARALLEL = .9995;
const near = .06, far = 90000; // PerspectiveCamera in main.js
// d(window depth)/d(distance) = near * far / ((far - near) * distance²).
// D24 is the fallback. Ultra with reversed float depth keeps much finer steps.
export function depthStep(d, reversed = false) {
  const z = near * (far / d - 1) / (far - near);
  const step = reversed ? 2 ** (Math.floor(Math.log2(z)) - 23) : 1 / (2 ** 24 - 1);
  return step * d * d * (1 / near - 1 / far);
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const move = (a, b, s) => a.map((v, i) => v + s * b[i]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const middle = (p) => p[0].map((_, i) => p.reduce((s, a) => s + a[i], 0) / p.length);
function clip(p, side) {
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], x = side(a), y = side(b);
    if (x >= 0) out.push(a);
    if (x * y < 0) out.push(move(a, sub(b, a), x / (x - y)));
  }
  return out;
}
function area(p, n) {
  let sum = 0;
  for (let i = 2; i < p.length; i++) sum += dot(cross(sub(p[i - 1], p[0]), sub(p[i], p[0])), n);
  return Math.abs(sum) / 2;
}

// Project the second triangle onto the first. Clip the actual overlap, including
// the strip where slightly tilted planes meet, instead of testing just the centre.
function overlap(a, b, n) {
  let p = b.map((v) => move(v, n, dot(n, sub(a[0], v))));
  for (let i = 0; i < 3 && p.length; i++) {
    const edge = cross(n, sub(a[(i + 1) % 3], a[i]));
    p = clip(p, (v) => dot(sub(v, a[i]), edge));
  }
  return p;
}

export function visible(shell, poly, n, gap, bias, step, ground) {
  const angle = 1.4;
  // A depth offset changes camera depth. The same physical separation costs
  // more at a grazing angle. Clip a second time for the oblique rays.
  for (const incidence of [1, 1 / Math.hypot(1, angle)]) {
    const delta = (q) => gap(q) / incidence + bias;
    const p = clip(clip(poly, (q) => step - delta(q)), (q) => step + delta(q));
    const size = area(p, n);
    if (size < LEAST) {
      if (!bias) return;
      continue;
    }
    const rays = [];
    if (incidence === 1) rays.push(n);
    else {
      const u = unit(cross(n, Math.abs(n[2]) < .85 ? [0, 0, 1] : [1, 0, 0])), v = cross(n, u);
      for (let i = 0; i < 8; i++) {
        const t = (i + .25) * Math.PI / 4;
        rays.push(unit(move(move(n, u, angle * Math.cos(t)), v, angle * Math.sin(t))));
      }
    }
    const mid = middle(p);
    // A parapet may be exposed only along its top. Start on the nearer
    // face so a thin enclosing skin still blocks the ray.
    for (const q of [mid, ...p.map((a) => move(a, sub(mid, a), .12))]) {
      if (q[2] < ground(q[0], q[1])) continue;
      const h = gap(q), o = move(q, n, Math.max(0, h));
      for (const d of rays) {
        if (d[2] < -.01) continue;
        if (!shell.ray(o, d, Infinity, true)) return { point: q, direction: d, gap: Math.abs(h), dz: Math.abs(delta(q)), area: size };
      }
    }
  }
}

// Reuse the same tree for finding neighbours and for checking what hides them.
// No triangle is assigned to just the square containing its centre.
export class DepthPairs extends Shell {
  constructor() { super(); this.faces = []; }
  face(a, b, c, material) {
    this.add(a, b, c, material.both ? 0 : FRONT);
    this.faces.push(material);
  }
  find(distances = [30, 100, 300], ground = () => -Infinity, owns = () => true, inspect) {
    const { t, order, faces, root } = this.index(), out = [], farthest = Math.max(...distances);
    let maxRank = 0;
    for (const f of faces) maxRank = Math.max(maxRank, (f.rank || 0) + (f.facing || 0));
    const maxStep = depthStep(farthest), limit = maxStep + maxRank * farthest * .00016;
    const N = new Float64Array(this.end), bounds = new Float64Array(this.end);
    for (let k = 0; k < this.end; k += 10) {
      const x = t[k+4]*t[k+8]-t[k+5]*t[k+7], y = t[k+5]*t[k+6]-t[k+3]*t[k+8], z = t[k+3]*t[k+7]-t[k+4]*t[k+6];
      const l = Math.sqrt(x*x+y*y+z*z);
      if (l < LEAST * 2) continue;
      N[k] = x/l; N[k+1] = y/l; N[k+2] = z/l;
      for (let i = k; i < k+3; i++) {
        bounds[i] = t[i] + Math.min(0, t[i+3], t[i+6]);
        bounds[i+3] = t[i] + Math.max(0, t[i+3], t[i+6]);
      }
    }
    const corners = (k) => [0, 3, 6].map((j) => [0, 1, 2].map((i) => t[k+i] + (j ? t[k+i+j] : 0)));
    // Almost all nearby triangles are adjacent panels or trim on a different
    // plane. Reject those before allocating corners or clipping a polygon.
    function outside(a, b, limit) {
      const x = N[a], y = N[a+1], z = N[a+2];
      const h = x*(t[b]-t[a]) + y*(t[b+1]-t[a+1]) + z*(t[b+2]-t[a+2]);
      const u = x*t[b+3]+y*t[b+4]+z*t[b+5], v = x*t[b+6]+y*t[b+7]+z*t[b+8];
      if (h + Math.min(0,u,v) > limit || h + Math.max(0,u,v) < -limit) return true;
      for (let i = 0; i < 3; i++) {
        const dx = i === 0 ? t[a+3] : i === 1 ? t[a+6]-t[a+3] : -t[a+6];
        const dy = i === 0 ? t[a+4] : i === 1 ? t[a+7]-t[a+4] : -t[a+7];
        const dz = i === 0 ? t[a+5] : i === 1 ? t[a+8]-t[a+5] : -t[a+8];
        const nx = y*dz-z*dy, ny = z*dx-x*dz, nz = x*dy-y*dx;
        const d = nx*(t[b]-t[a])+ny*(t[b+1]-t[a+1])+nz*(t[b+2]-t[a+2]);
        const top = i === 1 ? nx*t[a+3]+ny*t[a+4]+nz*t[a+5] : 0;
        if (d + Math.max(0,nx*t[b+3]+ny*t[b+4]+nz*t[b+5],nx*t[b+6]+ny*t[b+7]+nz*t[b+8]) <= top) return true;
      }
      return false;
    }
    const pair = (a, b) => {
      const A = faces[a/10], B = faces[b/10], cos = N[a]*N[b]+N[a+1]*N[b+1]+N[a+2]*N[b+2];
      if (Math.abs(cos) < PARALLEL || cos < 0 && !A.both && !B.both || cos > 0 && A.look === B.look) return;
      for (let i = 0; i < 3; i++) if (bounds[a+i] > bounds[b+i+3]+limit || bounds[b+i] > bounds[a+i+3]+limit) return;
      const shift = Math.abs((A.rank || 0) - (B.rank || 0)) + Math.max(A.facing || 0, B.facing || 0);
      if (outside(a, b, maxStep + shift * farthest * .00016)) return;
      const n = [N[a], N[a+1], N[a+2]], m = [N[b], N[b+1], N[b+2]];
      const second = corners(b), gap = (q) => dot(m, sub(second[0], q)) / cos;
      const poly = overlap(corners(a), second, n);
      if (area(poly, n) < LEAST || !owns(middle(poly))) return;
      // An optional continuous check (vehicle-depth) can use the same clipped
      // pair and sight-line tree without repeating the discrete distance sweep.
      if (inspect && !inspect(A, B, poly, n, cos, gap, middle(poly), area(poly, n))) return;
      for (const d of distances) for (const sign of [1, -1]) {
        if (sign < 0 && !A.both || cos * sign < 0 && !B.both) continue;
        const normal = n.map((x) => x * sign);
        // closer() in shared.js adds rank * 1.6e-4 to the numerator of 1 / d.
        const frontA = (A.rank || 0) + (sign > 0 ? A.facing || 0 : 0);
        const frontB = (B.rank || 0) + (sign * cos > 0 ? B.facing || 0 : 0);
        const bias = (frontB - frontA) * d * .00016;
        const seen = visible(this, poly, normal, (q) => gap(q) * sign, bias, depthStep(d), ground);
        if (!seen) continue;
        out.push({ a: A.name, b: B.name, opposite: cos < 0, samePaint: A.look === B.look, surface: Math.abs(n[2]) > .98 ? 'flat' : Math.abs(n[2]) < .05 ? 'wall' : 'slope',
          distance: d, reversed: seen.dz <= depthStep(d, true), rank: [frontA, frontB], ...seen });
        return;
      }
    };
    function visit(k, node) {
      const { lo, hi, left, right, l, r } = node;
      for (let i = 0; i < 3; i++) if (lo[i] > bounds[k+i+3]+limit || hi[i] < bounds[k+i]-limit) return;
      if (left) { visit(k, left); visit(k, right); }
      else for (let i = l; i < r; i++) if (order[i] > k) pair(k, order[i]);
    }
    for (let k = 0; k < this.end; k += 10) if (N[k] || N[k+1] || N[k+2]) visit(k, root);
    return out;
  }
}
