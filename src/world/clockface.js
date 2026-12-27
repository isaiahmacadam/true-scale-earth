// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The dial of a tower clock with Roman numerals behind bars, and its hands, which show the time in the game.
// `star`: the bars in the middle form a star with six points, as on clocks by J. B. Joyce & Co.
// `f` is the frame of a wall (see front.js), the dial's middle at u, z, R its radius and d how far it lies out of the wall. `lift`: how far the signs lie in front of it, more on a dial that is seen from far away.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';

const NUMERALS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], WIDE = { I: .55, V: 1.1, X: 1.1 }, STROKES = { I: [[.5, 0, .5, 1, 1]], V: [[0, 1, .5, 0, 1.2], [1, 1, .5, 0, .6]], X: [[0, 1, 1, 0, 1.2], [1, 1, 0, 0, .6]] };

export function face(F, f, u, z, R, d, { dial, ink, spokes = 6, star = false, lift = .025 }) {
  const n = F.far ? 12 : 40, p = (t, r, o = 0) => f(u + Math.sin(t) * r * R, z + Math.cos(t) * r * R, d + o), T = Math.PI * 2; for (let i = 0; i < n; i++) F.tri(p(0, 0), p((i + 1) / n * T, 1), p(i / n * T, 1), dial);
  const line = (a, b, w, o = lift) => { const [x0, y0] = a, [x1, y1] = b, l = Math.hypot(x1 - x0, y1 - y0), x = (y1 - y0) / l * w / 2, y = -(x1 - x0) / l * w / 2, q = (X, Y) => f(u + X * R, z + Y * R, d + o); F.quad(q(x0 - x, y0 - y), q(x0 + x, y0 + y), q(x1 + x, y1 + y), q(x1 - x, y1 - y), ink); }, at = (t, r) => [Math.sin(t) * r, Math.cos(t) * r];
  const ring = (r, w, m) => { for (let i = 0; i < m; i++) F.quad(p(i / m * T, r - w, lift * .8), p((i + 1) / m * T, r - w, lift * .8), p((i + 1) / m * T, r, lift * .8), p(i / m * T, r, lift * .8), ink); }; if (F.far) return ring(1, .09, 12); ring(1, .035, 40); ring(.93, .018, 40); ring(.62, .025, 36);
  NUMERALS.forEach((t, i) => { const a = i / 12 * T, h = .24, k = .135, w = [...t].reduce((s, c) => s + WIDE[c], 0) * k; let x = -w / 2; for (const c of t) { for (const [x0, y0, x1, y1, b] of STROKES[c]) { const g = (X, Y) => { const X1 = x + (X * .8 + .1) * WIDE[c] * k, Y1 = .655 + Y * h; return [X1 * Math.cos(a) + Y1 * Math.sin(a), -X1 * Math.sin(a) + Y1 * Math.cos(a)]; }; line(g(x0, y0), g(x1, y1), .038 * b); } x += WIDE[c] * k; } });
  F.fine(() => { for (let i = 0; i < 60; i++) if (i % 5) line(at(i / 60 * T, .92), at(i / 60 * T, .965), .012); for (let i = 0; star && i < 6; i++) { const a = i / 6 * T, b = a + T / 12, c = a - T / 12; line(at(b, .27), at(a, .61), .024, lift * .72); line(at(c, .27), at(a, .61), .024, lift * .72); line(at(b, .27), at(0, 0), .024, lift * .72); } for (let i = 0; !star && i < spokes; i++) { const a = (i + .5) / spokes * T, b = (i + 1.5) / spokes * T; line(at(a, .3), at(b, .3), .022, lift * .72); line(at(a, .3), at(a, .61), .022, lift * .72); line(at(a + T / spokes / 2, .26), at(a + T / spokes / 2, 0), .022, lift * .72); } });
}

// Two hands on every dial: dials [[f, u, z, R, d], ...]. They are only moved, and only drawn, within `reach` metres.
// Optional tubes follow the edge and centre of each hand, in the same drawing and turning with it.
export function hands(s, dials, ink, { reach = 420, first = 10.15, tube, stripe } = {}) {
  const make = (l, w, tail) => s.part((k) => {
    const outline = [[-w, -tail], [w, -tail], [w * .8, l * .62], [w * 1.7, l * .7], [0, l], [-w * 1.7, l * .7], [-w * .8, l * .62]];
    k.add(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))), ink);
    if (tube) {
      const path = outline.map(([x, y]) => [x * .9, y * .98, .018]);
      path.forEach((p, i) => k.rod(p, path[(i + 1) % path.length], .016, tube, 5, true));
    }
    if (stripe) k.rod([0, l * .42, .018], [0, l * .8, .018], .017, stripe, 5);
  }), all = new THREE.Group(), list = [], [cx, cy] = dials[0][0](dials[0][1], 0, 0);
  for (const [f, u, z, R, d] of dials) for (const [l, w, turn, o] of [[.56, .045, 12, .05], [.86, .03, 1, tube || stripe ? .10 : .08]]) { const g = new THREE.Group(), [x, y] = f(u, z, d + o), m = make(l * R, w * R, .16 * R); g.position.set(x, z, -y); g.rotation.y = f.a; m.traverse((q) => { q.castShadow = false; }); g.add(m); all.add(g); list.push([m, turn]); }
  const show = (h) => { for (const [m, turn] of list) m.rotation.z = -(h % turn) / turn * Math.PI * 2; }; show(first); s.extra.push(all);
  s.moving.push((dt, w) => { all.visible = Math.hypot(w.x - cx, w.y - cy) < reach; if (all.visible && w.hour !== undefined) show(w.hour); }); return all;
}
