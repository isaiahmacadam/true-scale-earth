// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Built-up steel of old bridges: beams put together from plates, with crossed flat bars where one could look inside, and rivets
// at every joint. Each beam comes in two versions: a closed box to be seen from afar, and the real thing for whoever is close.
// Knows nothing about any one bridge. Places are [x, y, z] in metres.
// 3D made with: Claude Opus 5.6
import { BufferGeometry, Float32BufferAttribute } from 'three';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], length = (a) => Math.hypot(...a);
export const unit = (a) => { const l = length(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const THICK = .024;

// The directions of a beam from a to b: e along it, s across it, as near to `side` as it gets, and u square to both
export function axes(a, b, side) { const e = unit(minus(b, a)), s = unit(add(side, e, -dot(side, e))); return { e, s, u: cross(e, s), l: length(minus(b, a)) }; }

// a list that rivets are put into, and the shape made of it
export const heads = () => ({ pos: [], dir: [], index: [] });
export function domes({ pos, dir, index }) { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(dir, 3)); g.setIndex(index); g.userData.panel = true; return g; }

export class Steelwork {
  // F: a Front that collects the faces. `far` true for the version seen from afar, `rivets`: a list for the heads of the rivets (see heads), or null
  constructor(F, { far = false, rivets = null } = {}) { this.F = F; this.far = far; this.rivets = rivets; }
  // a closed box, w across (along `side`) and d deep; `ends` closes both ends
  box(a, b, side, w, d, st, { ends = false } = {}) {
    const { s, u } = axes(a, b, side), c = (p, i, j) => add(add(p, s, i * w / 2), u, j * d / 2), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; r.forEach((p, i) => { const q = r[(i + 1) % 4]; this.F.quad(c(a, ...p), c(a, ...q), c(b, ...q), c(b, ...p), st); });
    if (ends) this.F.quad(...r.map((p) => c(b, ...p)), st).quad(...r.toReversed().map((p) => c(a, ...p)), st); return this;
  }
  // A sheet with a thickness, seen from both sides: corners in order, all in one plane, no corner turned inwards
  sheet(poly, st, thick = THICK, rim = false) {
    const n = unit(cross(minus(poly[1], poly[0]), minus(poly[2], poly[0]))), A = poly.map((p) => add(p, n, thick / 2)), B = poly.map((p) => add(p, n, -thick / 2)); for (let i = 1; i < poly.length - 1; i++) this.F.tri(A[0], A[i], A[i + 1], st).tri(B[0], B[i + 1], B[i], st);
    if (rim && !this.far) A.forEach((p, i) => { const j = (i + 1) % A.length; this.F.quad(B[i], B[j], A[j], p, st); }); return this;
  }
  // A beam of two solid plates that look to `side` and back, w apart, each d deep, held together on the other two faces.
  // lace: what holds them, on the two faces [towards +u, towards -u]: 'x' crossed bars, 'z' one zigzag, 'plate' solid, 'ties' short plates with gaps, null open.
  // pitch: metres from one crossing to the next, bar: how wide a bar is, edge: how wide the angle irons at the edges are, studs: up to how far from a its crossings have rivets
  beam(a, b, side, w, d, st, { lace = ['x', 'x'], pitch = w * .8, bar = .065, edge = .09, bars = st, studs = Infinity, from = 0 } = {}) {
    if (this.far) return this.box(a, b, side, w, d, st);
    const { F } = this, { e, s, u, l } = axes(a, b, side), at = (x, i, j) => add(add(add(a, e, x), s, i), u, j), q = (x0, x1, i0, i1, j, style) => { F.quad(at(x0, i0, j), at(x0, i1, j), at(x1, i1, j), at(x1, i0, j), style); };
    for (const k of [-1, 1]) this.sheet([at(0, k * w / 2, -d / 2), at(l, k * w / 2, -d / 2), at(l, k * w / 2, d / 2), at(0, k * w / 2, d / 2)], st);
    lace.forEach((kind, f) => {
      const k = f ? -1 : 1, j = k * d / 2, m = w / 2, out = u.map((v) => v * k); if (kind === 'plate') { this.sheet([at(0, -m, j), at(l, -m, j), at(l, m, j), at(0, m, j)], st); return; }
      for (const i of [-1, 1]) this.sheet([at(0, i * m, j), at(l, i * m, j), at(l, i * (m - edge), j), at(0, i * (m - edge), j)], st, .02);
      if (!kind) return; const r = m - edge / 2, len = l - from * 2, n = Math.max(1, Math.round(len / (kind === 'ties' ? pitch * 2 : pitch))), p = len / n;
      if (kind === 'ties') { for (let i = 0; i < n; i++) q(from + (i + .25) * p, from + (i + .75) * p, -m + .02, m - .02, j + k * .014, bars); return; }
      const strip = (x0, i0, x1, i1, off) => { const v = unit([x1 - x0, i1 - i0, 0]), c = (x, i, z) => at(x - v[1] * bar / 2 * z, i + v[0] * bar / 2 * z, j + k * off); F.quad(c(x0, i0, -1), c(x1, i1, -1), c(x1, i1, 1), c(x0, i0, 1), bars); };
      for (let i = 0; i < n; i++) {
        const x = from + i * p, z = i % 2 ? -r : r; strip(x, z, x + p, -z, .016); if (kind === 'x') strip(x, -z, x + p, z, .028);
        if (this.rivets && x < studs) { this.stud(at(x, z, j + k * .03), out); if (kind === 'x') this.stud(at(x, -z, j + k * .03), out).stud(at(x + p / 2, 0, j + k * .03), out); }
      }
    }); return this;
  }
  // the round head of a rivet: four faces that take the light like a small dome
  stud(p, n, r = .032) {
    const { pos, dir, index } = this.rivets, a = unit(Math.abs(n[2]) > .9 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1])), b = cross(n, a), k = pos.length / 3, put = (v, d) => { pos.push(v[0], v[2], -v[1]); dir.push(d[0], d[2], -d[1]); };
    put(add(p, n, r * .5), n); for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const d = add(add([0, 0, 0], a, i), b, j); put(add(p, d, r), unit(add(d, n, .5))); } for (let i = 0; i < 4; i++) index.push(k, k + 1 + i, k + 1 + (i + 1) % 4); return this;
  }
  // a row of rivets from a to b, looking along n
  row(a, b, n, gap = .15) { if (!this.rivets) return this; const d = minus(b, a), m = Math.max(1, Math.round(length(d) / gap)); for (let i = 0; i <= m; i++) this.stud(add(a, d, i / m), n, .021); return this; }
}
