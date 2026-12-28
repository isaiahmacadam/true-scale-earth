// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A gangway from a quay down to a floating dock: a ribbed deck between two light trusses that are its railings, as marinas have them.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { frame, ccw } from './front.js';
import { FINISH } from './site.js';
import { PLATE } from './wharf.js';
import { BOARDING } from './marina.js';
export { PLATE };

const QUAY = { c: '#1b1e20', r: .45, m: .35 };
const DECK = { c: '#a9aaa6', r: .7, m: .3, finish: FINISH.ribs }, FRAME = { c: '#e4e6e4', r: .45, m: .25 }, DARK = { c: '#3a3f42', r: .7, m: .2 };

// It starts with a level plate on the quay, so that the edge of the quay stays under it. Height above the water after u metres of l.
export const height = (a, b, l) => (u) => a[2] + (b[2] - a[2]) * Math.max(0, u - PLATE) / (l - PLATE);

// The slope that carries you, for the site that owns the ground, and railings on both sides that stop you.
export function slope(s, a, b, w, crossing = false) {
  BOARDING.push([b[0], b[1], w / 2 + .5]); const f = frame(a, b), z = height(a, b, f.l), p = (u, d) => [...f(u, 0, d).slice(0, 2), z(u)]; s.run([0, PLATE, f.l].map((u) => [p(u, -w / 2), p(u, w / 2)]), null, { under: .25 });
  for (const d of [-w / 2, w / 2]) for (let k = 0, n = Math.ceil(f.l / 4); k < n; k++) { const q = p(!k && crossing ? PLATE : f.l * k / n, d), r = p(f.l * (k + 1) / n - (k < n - 1 ? 0 : .5), d); s.rails.push(q[0], q[1], r[0], r[1], q[2] + 1.05, r[2] - .2); }
}

// A short side rail between two existing posts. The estimated bend leaves room for a
// turning wheel. Up to 9 cm attach to the quay post, which already stops a rider.
export function sideRail(s, a, b, width, [x, y, z, angle]) {
  const f = frame(a, b), c = Math.cos(f.a), t = Math.sin(f.a);
  const u = (x - a[0]) * c + (y - a[1]) * t, side = Math.sign((x - a[0]) * t - (y - a[1]) * c);
  const d = side * (width / 2 + .03), start = f(0, a[2], d), flare = Math.min(.2, -u / 4);
  const bend = f(.4 * u, a[2], d + side * flare);
  const cap = Math.min(.09, -u / 10), end = [x + t * side * cap, y - c * side * cap, z];
  for (const [p, q] of [[start, bend], [bend, end]]) s.rails.push(p[0], p[1], q[0], q[1], p[2] + 1.05, q[2] - .2);
  // The water mask can reach under the turn. Carry the level plate back
  // onto the quay past the bend. The visible plate and the floor share a rim.
  const edge = (p, q, k) => [p[0] + (q[0] - p[0]) * k + t * side * .05, p[1] + (q[1] - p[1]) * k - c * side * .05, a[2]];
  const plate = ccw([a, edge(start, bend, 0), edge(start, bend, 1), edge(bend, end, 1 / 3), f(.6 * u, a[2])]);
  s.ground(plate, null, { under: .12 });
  return { rail: [start, bend, end, [x, y, z]], plate, angle };
}

// What it looks like. `a` is on the quay and `b` on the dock, both [x, y, z].
export function gangway(F, d, a, b, w, crossing = false, sides = []) {
  const f = frame(a, b), l = f.l, up = height(a, b, l), z = (u, h) => up(u) + h, q = (u, h, e) => f(u, z(u, h), e), n = Math.max(4, Math.round(l / 1.7));
  for (const [i, j] of [[0, PLATE], [PLATE, l]]) {
    F.quad(q(i, 0, w / 2), q(j, 0, w / 2), q(j, 0, -w / 2), q(i, 0, -w / 2), DECK).quad(q(i, -.12, -w / 2), q(j, -.12, -w / 2), q(j, -.12, w / 2), q(i, -.12, w / 2), DARK);
    for (const e of [-1, 1]) { const o = e * (w / 2 + .03), [k, m] = e > 0 ? [i, j] : [j, i]; F.quad(q(k, -.16, o), q(m, -.16, o), q(m, .06, o), q(k, .06, o), FRAME); }      // once: it is seen from both sides
  }
  for (const e of [-1, 1]) {
    const o = e * (w / 2 + .03), at = crossing ? [PLATE] : [0, PLATE]; for (let i = 1; i <= n; i++) at.push(PLATE + (l - PLATE) * i / n);
    for (const [h, r, k] of [[1.08, .035, 6], [.55, .02, 4]]) {
      if (!crossing) d.rod(q(0, h, o), q(PLATE, h, o), r, FRAME, k);
      d.rod(q(PLATE, h, o), q(l, h, o), r, FRAME, k);
    }
    at.forEach((u, i) => { d.rod(q(u, -.1, o), q(u, 1.08, o), .025, FRAME, 4); if (i < at.length - 1) d.rod(q(u, i % 2 ? 1.05 : 0, o), q(at[i + 1], i % 2 ? 0 : 1.05, o), .018, FRAME, 4); });
  }
  for (const { rail, plate, angle } of sides) {
    const base = plate.map(([x, y, z]) => [x, y, z - .12]);
    F.flat(plate, DECK).flat(base, DARK, false);
    plate.forEach((p, i) => { const j = (i + 1) % plate.length; F.quad(base[i], base[j], plate[j], p, DARK); });
    // Estimated turn of the black marina railing (edges.js). At the quay
    // the five bars meet the curve of its existing post, below the handrail.
    const up = ([x, y, z], h, off = 0) => [x + off * Math.cos(angle), y + off * Math.sin(angle), z + h];
    if (Math.hypot(rail[0][0] - rail[2][0], rail[0][1] - rail[2][1]) > 1) d.rod(rail[1], up(rail[1], 1.09), .034, QUAY, 6);
    for (const [h, x] of [[1.09, .015], [.2, .005], [.37, .025], [.54, .05], [.71, .075], [.88, .07]]) {
      for (let i = 1; i < rail.length; i++) d.rod(up(rail[i - 1], h), up(rail[i], h, i === 3 ? x - .015 : 0), h > 1 ? .032 : .011, QUAY, h > 1 ? 8 : 5);
    }
  }
  // the plate it slides on when the tide moves the dock
  F.quad(q(l - .05, .012, w / 2 - .06), f(l + .55, b[2] - .045, w / 2 - .06), f(l + .55, b[2] - .045, -w / 2 + .06), q(l - .05, .012, -w / 2 + .06), DARK);
}
