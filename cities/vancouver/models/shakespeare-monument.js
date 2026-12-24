// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Shakespeare monument in Stanley Park, a pier of brick with a carved portrait, among the trees of the Shakespeare Garden. J. F. Watson, 1935.
// Place, brick and limestone: the City's list of public art, no. 88; the trees hide it from the laser scan. The words on it: placesthatmatter.ca, "Shakespeare
// Garden". Guessed, because no source that may be used shows it yet: its form and height, the portrait, the tablets and the top. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { place, stack } from '../../../src/world/plinth.js';
import { plates } from '../../../src/world/plates.js';
import { face } from '../../../src/world/figure.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';

export const PLAIN = [];                              // 'shakespeare'
export const at = { x: -1104.8, y: 1711.9, radius: 5 };
const brick = { c: '#54302b', r: .92, finish: FINISH.brick }, stone = { c: '#8f8b80', r: .92, finish: FINISH.concrete }, tint = aged('#8d8b84', '#a9a79c', '#4d4c46', .6), carved = { c: '#85837a', r: .92 }, dark = { c: '#4f4d47', r: .95 }, B = { both: true }, { PI, cos, sin, abs, max } = Math;

export function portrait() {
  const s = new Sculpt({ k: .012, cell: .0105 }), W = .285, box = (u, v, w, h, y) => (x, q, z) => max(abs(x - u) - w, abs(z - v) - h, q - y, -.03 - q);
  s.part(box(0, 0, W, .42, .006), [-W - .02, -.03, -.44], [W + .02, .02, .44]); for (const [a, b] of [[[-W, -.42], [-W, .42]], [[W, -.42], [W, .42]], [[-W, .42], [W, .42]], [[-W, -.42], [W, -.42]]]) s.limb([[a[0], .008, a[1], .016], [b[0], .008, b[1], .016]], { k: .005, square: true, flat: [[0, 1, 0], .9] });
  // shoulders under a cloak, on a ledge
  s.block([0, .03, -.155], [.20, .045, .016], { k: .006, round: .006 }).ball([.0, .0, -.06], [.185, .062, .10], { k: .015 }).ball([.10, .0, -.03], [.09, .055, .07], { k: .04 }).limb([[-.15, .035, -.12, .022], [-.05, .072, -.07, .026], [.10, .060, -.02, .024], [.17, .02, .0, .02]], { k: .012, cloth: [14, .008, 1] }).limb([[-.08, .055, -.13, .02], [.03, .07, -.09, .022], [.15, .035, -.06, .02]], { k: .012 });
  s.limb([[-.085, .05, .045, .026], [-.02, .078, .028, .026], [.07, .045, .048, .024]], { k: .01, flat: [[0, 0, 1], .5] });
  s.in([-.012, .035, .185], [-.62, 1, 0], [0, 0, 1], 1.04, (q) => {
    q.limb([[0, -.03, .03, .092], [0, -.02, .05, .090]], { k: .01 }).limb([[.078, -.005, .02, .032], [.090, -.01, -.04, .037], [.084, .0, -.095, .030]], { ...B, k: .014, cloth: [22, .014, 1.2] }); face(q, { neck: .1, nose: 1.15 });
    q.limb([[.003, .10, -.045, .008], [.03, .092, -.052, .008], [.048, .078, -.062, .003]], { ...B, k: .005 }).limb([[0, .092, -.082, .013], [0, .092, -.112, .013], [0, .085, -.140, .005]], { k: .008, cloth: [30, .005, .5] });
  });
  return s;
}

export function build(s) {
  const pt = place(at.x, at.y, -.42, .91), g = s.height([at.x, at.y]), z = (h) => g + h, W = .98;
  stack(s, pt, 0, 0, [[z(-.3), 1.14], [z(.16), 1.14], [z(.20), 1.06]], stone); stack(s, pt, 0, 0, [[z(.20), W], [z(2.02), W]], PLAIN.includes('shakespeare') ? stone : brick, { top: false });
  stack(s, pt, 0, 0, [[z(2.02), 1.02], [z(2.20), 1.02], [z(2.205), 1.08], [z(2.28), 1.08], [z(2.29), 1.05], [z(2.38), 1.07], [z(2.43), 1.16], [z(2.47), 1.26], [z(2.54), 1.28], [z(2.55), 1.22], [z(2.60), 1.16]], stone, { solid: false }); if (PLAIN.includes('shakespeare')) return;
  statues(s, [at.x, at.y], [{ parts: portrait(), at: pt(0, W / 2 + .01, z(1.42)), a: pt.angle, s: 1.13, style: carved, tint }], { reach: 140, fine: 22, coarse: 2.8 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .95 + rnd(i, 1) * 1.1, p = pt(cos(a) * r * 1.3, sin(a) * r + .1); if (abs(sin(a)) < .9 || sin(a) < 0) s.shrub(p[0], p[1], s.height(p) - .06, .22 + rnd(i, 2) * .16, .35 + rnd(i, 3) * .35, i % 5 ? undefined : [.42, .10, .20, 1]); }
  visited(s, [at.x, at.y], 260, [(d) => {
    const P = plates(d, (p) => p);
    for (let k = 0; k < 4; k++) {                                  // on every side a ring of stone on curled feet, with a pointed top
      const c = cos(k * PI / 2), e = sin(k * PI / 2), q = (u, v, h) => pt(c * u - e * v, e * u + c * v, z(h)), M = 2.93, n = 20, R = [[.115, .09], [.13, .115], [.20, .125], [.25, .115], [.265, .08]], ring = (r, o) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 * PI; return q(sin(t) * r, .44 + o, M - cos(t) * r); });
      for (const f of [1, -1]) { const L = R.map(([r, o]) => ring(r, o * f)); for (let j = 0; j + 1 < L.length; j++) for (let i = 0; i < n; i++) f > 0 ? d.panel(L[j][i], L[j + 1][i], L[j + 1][i + 1], L[j][i + 1], stone) : d.panel(L[j][i + 1], L[j + 1][i + 1], L[j + 1][i], L[j][i], stone); } for (const [r, o, f] of [[.115, .09, -1], [.265, .08, 1]]) { const a = ring(r, o), b = ring(r, -o); for (let i = 0; i < n; i++) f > 0 ? d.panel(a[i], b[i], b[i + 1], a[i + 1], stone) : d.panel(a[i + 1], b[i + 1], b[i], a[i], stone); }
      for (const f of [-1, 1]) { const line = [[.12, 2.67, .07], [.26, 2.66, .075], [.36, 2.65, .06], [.42, 2.68, .045], [.40, 2.73, .02]]; P.tube(line.map(([u, h]) => q(f * u, .44, h)), line.map((l) => l[2]), stone, { m: 8 }); }
      const t = (a, b) => { const [w, h] = a, [v, l] = b, A = [[-w, -w], [w, -w], [w, w], [-w, w]], C = [[-v, -v], [v, -v], [v, v], [-v, v]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; d.panel(q(A[j][0], .44 + A[j][1], h), q(A[i][0], .44 + A[i][1], h), q(C[i][0], .44 + C[i][1], l), q(C[j][0], .44 + C[j][1], l), stone); } }, rows = [[.10, 3.15], [.11, 3.22], [.085, 3.23], [.07, 3.29], [.105, 3.31], [.105, 3.35], [.06, 3.36], [.004, 3.72]]; for (let i = 0; i + 1 < rows.length; i++) t(rows[i], rows[i + 1]);
    }
    for (const [u, v, w, dd] of [[-W / 2, 0, .06, .36], [W / 2, 0, .06, .36], [0, -W / 2, .5, .06]]) { stack(d, pt, u, v, [[z(1.36), w, dd], [z(1.90), w, dd]], stone, { solid: false }); stack(d, pt, u * 1.012, v * 1.012, [[z(1.42), w === .5 ? .38 : .06, w === .5 ? .06 : .24], [z(1.84), w === .5 ? .38 : .06, w === .5 ? .06 : .24]], dark, { solid: false }); }
  }]);
  visited(s, [at.x, at.y], 30, [(d) => { const D = new Front(d), f = frame(pt(-.33, W / 2 + .018), pt(.33, W / 2 + .018)); ['HE WAS NOT OF', 'AN AGE BUT', 'FOR ALL TIME'].forEach((t, i) => letters(D, f, t, (f.l - textWidth(t, .05)) / 2, z(1.15 - i * .075), .05, .004, dark)); D.done(); }]);
}
