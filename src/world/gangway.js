// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A gangway from a quay down to a floating dock: a ribbed deck between two light trusses that are its railings, as marinas have them.
// 3D made with: Claude Opus 5.6
import { frame } from './front.js';
import { FINISH } from './site.js';
import { BOARDING } from './marina.js';

const DECK = { c: '#a9aaa6', r: .7, m: .3, finish: FINISH.ribs }, FRAME = { c: '#e4e6e4', r: .45, m: .25 }, DARK = { c: '#3a3f42', r: .7, m: .2 };

// It starts with a level plate on the quay, so that the edge of the quay stays under it. Height above the water after u metres of l.
export const PLATE = .95, height = (a, b, l) => (u) => a[2] + (b[2] - a[2]) * Math.max(0, u - PLATE) / (l - PLATE);

// The slope that carries you, for the site that owns the ground, and railings on both sides that stop you.
export function slope(s, a, b, w) {
  BOARDING.push([b[0], b[1], w / 2 + .5]); const f = frame(a, b), z = height(a, b, f.l), p = (u, d) => [...f(u, 0, d).slice(0, 2), z(u)]; s.run([0, PLATE, f.l].map((u) => [p(u, -w / 2), p(u, w / 2)]), null, { under: .25 });
  for (const d of [-w / 2, w / 2]) for (let k = 0, n = Math.ceil(f.l / 4); k < n; k++) { const q = p(f.l * k / n + (k ? 0 : .8), d), r = p(f.l * (k + 1) / n - (k < n - 1 ? 0 : .5), d); s.rails.push(q[0], q[1], r[0], r[1], q[2] + 1.05, r[2] - .2); }
}

// What it looks like. `a` is on the quay and `b` on the dock, both [x, y, z].
export function gangway(F, d, a, b, w) {
  const f = frame(a, b), l = f.l, up = height(a, b, l), z = (u, h) => up(u) + h, q = (u, h, e) => f(u, z(u, h), e), n = Math.max(4, Math.round(l / 1.7));
  for (const [i, j] of [[0, PLATE], [PLATE, l]]) {
    F.quad(q(i, 0, w / 2), q(j, 0, w / 2), q(j, 0, -w / 2), q(i, 0, -w / 2), DECK).quad(q(i, -.12, -w / 2), q(j, -.12, -w / 2), q(j, -.12, w / 2), q(i, -.12, w / 2), DARK);
    for (const e of [-1, 1]) { const o = e * (w / 2 + .03), side = [q(i, -.16, o), q(j, -.16, o), q(j, .06, o), q(i, .06, o)], back = [side[1], side[0], side[3], side[2]]; F.quad(...side, FRAME).quad(...back, FRAME); }
  }
  for (const e of [-1, 1]) {
    const o = e * (w / 2 + .03), at = [0, PLATE]; for (let i = 1; i <= n; i++) at.push(PLATE + (l - PLATE) * i / n);
    for (const [h, r, k] of [[1.08, .035, 6], [.55, .02, 4]]) d.rod(q(0, h, o), q(PLATE, h, o), r, FRAME, k).rod(q(PLATE, h, o), q(l, h, o), r, FRAME, k);
    at.forEach((u, i) => { d.rod(q(u, -.1, o), q(u, 1.08, o), .025, FRAME, 4); if (i < at.length - 1) d.rod(q(u, i % 2 ? 1.05 : 0, o), q(at[i + 1], i % 2 ? 0 : 1.05, o), .018, FRAME, 4); });
  }
  // the plate it slides on when the tide moves the dock
  F.quad(q(l - .05, .012, w / 2 - .06), f(l + .55, b[2] - .045, w / 2 - .06), f(l + .55, b[2] - .045, -w / 2 + .06), q(l - .05, .012, -w / 2 + .06), DARK);
}
