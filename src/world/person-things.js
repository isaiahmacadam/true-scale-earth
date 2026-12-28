// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 3D made with: Claude Opus 5.6.
// What the new people hold: a phone, a cup, an umbrella, a bag. Each is a small coloured shape with a place of its own in the shared store of
// person-batch.js, so it costs no drawing order. All are measured from the wrist, in metres: x to the person's left, y up, z forward.
import { WEAR } from './figures.js';
const { sin, cos, PI, hypot, round, abs } = Math;
const DARK = 0x16181b, PALE = 0xe4ded0, SLEEVE = 0x8a6242, STEEL = 0x9aa0a6, METAL = 0x7d8288, BACK = 0x3a3f47, GLOW = 0x51657e;

// side: the hand. grip: how far the fingers close, first and second half. free: hangs straight down wherever the hand points
export const THINGS = {
  phone: { side: 1, grip: [.55, 1.15], when: /Phone$/, make: (b) => b.slab([.045, .085, .030], [.0357, .0735, .0039], -.19) },
  cup: { side: 1, grip: [.75, 1.35], when: /Cup$/, make: (b) => { b.tube([.030, 0, .070], [[-.045, .028], [-.010, .0312], [-.010, .0325], [.035, .0365], [.035, .035], [.060, .037]], 10, (i) => i === 1 || i === 2 ? SLEEVE : PALE); b.tube([.030, 0, .070], [[.059, .039], [.067, .039], [.073, .034], [.073, 0]], 10, () => 0xf2efe9); } },
  umbrella: { side: 1, grip: [1.15, 2.25], when: /Umbrella$/, make: (b, own) => { const top = [.12, .58, -.10]; b.rod([.012, -.10, .030], [.12, .87, -.10], .0075, STEEL); b.rod([.010, -.13, .031], [.020, -.02, .020], .013, DARK); b.tube(top, [[.285, 0], [.265, .22], [.165, .42], [.06, .52]], 8, () => own, true); } },
  tote: { side: 0, grip: [1.2, 2.3], free: true, make: (b, own) => { b.box([.012, -.335, .006], [.040, .150, .135], 0, own); for (const x of [-.016, .040]) for (const k of [1, -1]) b.strap([x, -.190, .085 * k + .006], [.012, -.085, .012 * k + .006], .016, own); } },
};
const BITS = Object.keys(THINGS);
export const carried = (p) => BITS.find((k) => p.wear & WEAR[k] && (!THINGS[k].when || THINGS[k].when.test(p.clip)));

const linear = (v) => round(255 * (v / 255) ** 2.2);
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  face(points, color, two) {
    const [a, b, c] = points, u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n) || 1, at = this.p.length / 3;
    for (const p of points) { this.p.push(...p); this.n.push(...n.map((v) => v / l)); this.c.push(linear(color >> 16), linear(color >> 8 & 255), linear(color & 255), 255); } for (let k = 2; k < points.length; k++) this.i.push(at, at + k - 1, at + k); if (two) this.face([...points].reverse(), color);
  }
  // half: its size from the middle; lean: tipped about x, the top forward
  box([x, y, z], [a, b, c], lean, color) {
    const s = sin(lean), o = cos(lean), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, j, k) => { const v = j * b, w = k * c; return [x + i * a, y + v * o - w * s, z + v * s + w * o]; };
    for (const e of [-1, 1]) { const f = (l) => this.face(e > 0 ? l : l.reverse(), color); f(P.map(([i, j]) => at(i, j, e))); f(P.map(([i, j]) => at(e, i, j))); f(P.map(([i, j]) => at(j, e, i))); }
  }
  // a phone, the glass towards the person: rounded corners, a metal edge, the picture on the glass and the camera at the back
  slab([x, y, z], [a, b, c], lean) {
    const s = sin(lean), o = cos(lean), at = (i, j, k) => [x + i, y + j * o - k * s, z + j * s + k * o], ring = (e, k) => [[1, .7], [.7, 1], [-.7, 1], [-1, .7], [-1, -.7], [-.7, -1], [.7, -1], [1, -.7]].map(([i, j]) => at((i > 0 ? 1 : -1) * (a - e - (abs(i) < 1 ? .008 : 0)), (j > 0 ? 1 : -1) * (b - e - (abs(j) < 1 ? .008 : 0)), k));
    const back = ring(.0012, c), rim = ring(0, c * .4), low = ring(0, -c * .4), glass = ring(.0012, -c), n = back.length; this.face(back, BACK); this.face([...glass].reverse(), DARK); this.face(ring(.0045, -c - .0003).reverse(), GLOW);
    for (const [u, v] of [[back, rim], [rim, low], [low, glass]]) for (let k = 0; k < n; k++) this.face([u[k], v[k], v[(k + 1) % n], u[(k + 1) % n]], METAL);
    const eye = (d, k) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => at(-a + .020 + i * d, b - .021 + j * d, k)); this.face(eye(.0125, c + .0012), DARK); for (let k = 0; k < 4; k++) this.face([eye(.0125, c + .0012)[k], eye(.0140, c)[k], eye(.0140, c)[(k + 1) % 4], eye(.0125, c + .0012)[(k + 1) % 4]], METAL);
  }
  // rings around an upright line: [height, radius], from below to above. flat: open below, seen from both sides
  tube([x, y, z], rings, n, color, flat) {
    const at = ([h, r], j) => { const t = (j + (flat ? .5 : 0)) / n * 2 * PI; return [x + cos(t) * r, y + h, z + sin(t) * r]; }, up = rings[0][0] < rings.at(-1)[0];
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const q = [at(rings[i], j), at(rings[i + 1], j), at(rings[i + 1], j + 1), at(rings[i], j + 1)].filter((p, k, l) => hypot(...p.map((v, e) => v - l[(k + 1) % l.length][e])) > 1e-5); if (q.length > 2) this.face(up ? q : q.reverse(), color(i), flat); }
  }
  rod(a, b, r, color) { const at = (p, j) => [p[0] + cos(j * PI / 2) * r, p[1], p[2] + sin(j * PI / 2) * r]; for (let j = 0; j < 4; j++) this.face([at(a, j), at(b, j), at(b, j + 1), at(a, j + 1)], color); }
  strap(a, b, w, color) { this.face([[a[0], a[1], a[2] - w / 2], [b[0], b[1], b[2] - w / 2], [b[0], b[1], b[2] + w / 2], [a[0], a[1], a[2] + w / 2]], color, true); }
  done() { const n = this.p.length / 3; return { n, index: Uint16Array.from(this.i), position: Int16Array.from(this.p, (v) => round(v * 16000)), normal: Int8Array.from(this.n, (v) => round(v * 127)), joint: new Uint8Array(4 * n), weight: Uint16Array.from({ length: 4 * n }, (_, i) => i % 4 ? 0 : 65535), color: Uint8Array.from(this.c) }; }
}
const made = new Map();
export function thing(kind, own) { const key = kind + own; let m = made.get(key); if (!m) { const b = new Build(); THINGS[kind].make(b, own); made.set(key, m = b.done()); } return m; }
