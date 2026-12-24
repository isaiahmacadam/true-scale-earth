// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Tools for the bodies of aircraft: a smooth skin over a few cross-sections, with real window openings, frames, seams and stripes
// that follow the surface, and wings and struts. Forward is +x, up +y, right +z, in metres. 3D made with: Claude Opus 5.6
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), PI = Math.PI;
export const lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// a curve through [x, value] points that never swings past them
export function curve(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0]), n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (!i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return (x) => { x = clamp(x, p[0][0], p[n - 1][0]); let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = t * t, w = u * t; return p[i][1] * (2 * w - 3 * u + 1) + m[i] * h * (w - 2 * u + t) + p[i + 1][1] * (3 * u - 2 * w) + m[i + 1] * h * (w - u); };
}
export const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// stations from a to b, no further apart than `most`, with these ones among them
export function stations(a, b, most, must = []) { const l = [a, ...must.filter((x) => x > a + 1e-6 && x < b - 1e-6), b].sort((p, q) => p - q), out = [a]; for (let i = 1; i < l.length; i++) if (l[i] - l[i - 1] > 1e-6) out.push(...steps(l[i - 1], l[i], Math.ceil((l[i] - l[i - 1]) / most - 1e-6)).slice(1)); return out; }

export class Hull {
  // sections: [x, middle height, half height, half width]; q: 2 is an oval, more is boxier
  constructor(sections, q = 3) { [this.y, this.h, this.w] = [1, 2, 3].map((k) => curve(sections.map((s) => [s[0], s[k]]))); this.q = q; }
  // A place on the skin: x along the body, a round it from the top (1) over the side to the bottom (-1), as a share of half the
  // height there; `s` is the side, 1 right and -1 left; `off` metres out from the skin.
  at(x, a, s = 1, off = 0) { const p = this.raw(x, a, s); if (!off) return p; const n = this.normal(x, a, s); return p.map((v, i) => v + n[i] * off); }
  turn(a) { const r = clamp(a, -1, 1), z = Math.pow(Math.max(0, 1 - Math.abs(r) ** this.q), 1 / this.q); return Math.atan2(r, z); }        // that share as an angle
  raw(x, a, s) { const t = this.turn(a); return this.round(x, t, s); }
  round(x, t, s) { const c = Math.cos(t), n = Math.sin(t), k = 1 / Math.pow(Math.abs(c) ** this.q + Math.abs(n) ** this.q, 1 / this.q); return [x, this.y(x) + n * k * this.h(x), s * c * k * this.w(x)]; }
  normal(x, a, s) { return this.lean(x, this.turn(a), s); }
  lean(x, t, s) { const e = .004, a = this.round(x - e, t, s), b = this.round(x + e, t, s), c = this.round(x, t - e, s), d = this.round(x, t + e, s), u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - c[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, f = n[1] * Math.sin(t) + n[2] * s * Math.cos(t) < 0 ? -1 : 1; return n.map((v) => v * f / l); }

  // Skin on both sides between two lines round the body, each a share or a function of x. `skip(x middle, band)` leaves out a cell.
  skin(k, xs, from, to, n, style, { off = 0, skip, sides = [1, -1] } = {}) {
    const F = typeof from === 'function' ? from : () => from, T = typeof to === 'function' ? to : () => to;
    for (const s of sides) {
      const pos = [], nor = [], idx = [], m = n + 1; for (const x of xs) { const a = this.turn(F(x)), b = this.turn(T(x)); for (let j = 0; j <= n; j++) { const t = a + (b - a) * j / n, p = this.round(x, t, s), d = this.lean(x, t, s); pos.push(p[0] + d[0] * off, p[1] + d[1] * off, p[2] + d[2] * off); nor.push(...d); } }
      for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n; j++) { if (skip?.((xs[i] + xs[i + 1]) / 2, j)) continue; const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(...(s > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
      if (!idx.length) continue; const A = (l, o) => new THREE.Vector3(l[o * 3], l[o * 3 + 1], l[o * 3 + 2]), e = A(pos, idx[0]), v = A(pos, idx[1]).sub(e).cross(A(pos, idx[2]).sub(e)); if (v.dot(A(nor, idx[0])) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); k.add(g, style);
    } return this;
  }
  // a flat band along a line of [x, share] on the skin: a seam, a stripe, a window post
  band(k, line, wide, style, { off = .014, sides = [1, -1], closed = false } = {}) {
    for (const s of sides) { const P = line.map(([x, a]) => new THREE.Vector3(...this.at(x, a, s, off))), N = line.map(([x, a]) => new THREE.Vector3(...this.normal(x, a, s))), n = P.length; const rows = P.map((p, i) => { const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], w = b.clone().sub(a).cross(N[i]).normalize().multiplyScalar(wide / 2); return [p.clone().add(w).toArray(), p.clone().sub(w).toArray()]; }); if (closed) rows.push(rows[0]); k.loft(rows, style); k.parts.at(-1).userData.thick = wide; }
    return this;
  }
  // a window frame with round corners over an opening from x0 to x1 and between two shares; `lip` reaches into the opening
  frame(k, x0, x1, a0, a1, style, { r = .09, wide = .035, off = .014, lip = .03, sides = [1, -1], n = 4 } = {}) {
    const mid = (x0 + x1) / 2, tall = Math.abs(this.raw(mid, a1, 1)[1] - this.raw(mid, a0, 1)[1]) || .1, box = (grow, rad) => { const out = [], W = (x1 - x0) / 2 + grow, H = tall / 2 + grow; for (const [sx, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const t = (q + i / n) * PI / 2; out.push([mid + sx * (W - rad) + Math.cos(t) * rad, (sy * (H - rad) + Math.sin(t) * rad) / tall + .5]); } return out; };
    const put = (l, s, o) => l.map(([x, v]) => this.at(x, lerp(a0, a1, v), s, o)); for (const s of sides) k.loft([put(box(wide * .75, r * .45), s, off), put(box(-wide * .25, r), s, off), put(box(-wide * .25, r), s, -lip)], style, { closed: true }); return this;
  }
}

// an aerofoil as [share of the chord behind the nose, height as a share of the thickness]; it comes back to where it began
const FOIL = [[0, 0], [.012, .16], [.05, .33], [.12, .48], [.22, .58], [.34, .6], [.5, .5], [.7, .3], [.88, .12], [1, .015], [1, -.015], [.85, -.1], [.65, -.22], [.42, -.33], [.22, -.38], [.1, -.34], [.035, -.22], [.008, -.1], [0, 0]], EVEN = FOIL.map(([u, v], i) => [u, i > 9 ? -FOIL[18 - i][1] : v]), PLAIN = [0, 1, 3, 5, 7, 9, 12, 14, 16, 18].map((i) => FOIL[i]);
// a wing between rows of [span, leading edge x, height, chord, thickness]; `cut` leaves out the part behind that share of the chord
export function wing(k, rows, style, { cut = 1, even = false, plain = false, caps = true } = {}) { const f = (even ? EVEN : plain ? PLAIN : FOIL).map(([u, v]) => (u <= cut ? [u, v] : [cut, lerp(v, 0, .2)])); return k.loft(rows.map(([z, x, y, c, t]) => f.map(([u, v]) => [x - u * c, y + v * t, z])), style, { caps }); }
// the same standing up, for a fin: rows of [height, leading edge x, chord, thickness, side]
export function fin(k, rows, style, { cut = 1 } = {}) { const f = EVEN.map(([u, v]) => (u <= cut ? [u, v] : [cut, v])); return k.loft(rows.map(([y, x, c, t, z = 0]) => f.map(([u, v]) => [x - u * c, y, z + v * t])), style, { caps: true }); }
// a strut with a drop-shaped section, `chord` deep and `thick` across, with a little cuff at each end
export function strut(k, a, b, chord, thick, style, cuff) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), f = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), w = f.clone().cross(d), ring = (p, g) => EVEN.slice(0, 18).filter((_, i) => i % 2 === 0).map(([u, v]) => p.clone().addScaledVector(f, (.35 - u) * chord * g).addScaledVector(w, v * thick * g * .85).toArray());
  k.loft([ring(A, 1), ring(B, 1)], style, { closed: true }); k.parts.at(-1).userData.thick = thick; if (cuff) for (const [p, s] of [[A, 1], [B, -1]]) { k.loft([ring(p.clone().addScaledVector(d, -.02 * s), 1.9), ring(p.clone().addScaledVector(d, s * chord * .35), 1.7), ring(p.clone().addScaledVector(d, s * chord), 1.12)], cuff, { closed: true }); } return k;
}
