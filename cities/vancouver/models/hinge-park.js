// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rusty pipe in Hinge Park: a footbridge over the creek that children run through, a length of steel pipe with round holes in its sides, a
// chimney and a bent stub on top, and legs in the water.
// Place, direction and height: federal laser scan 2016 (top at 5.45 m) and OpenStreetMap, where it is a footbridge of 8.5 m. That it is a
// big rusty sewer pipe: https://en.wikipedia.org/wiki/Hinge_Park, read December 2026. Guessed: the holes in its sides, the chimney, the bent
// stub, the wire and the legs.
// Further north an old aluminum ramp of a dock is the bridge over the wetland: the landscape architects,
// https://pwlpartnership.com/case-studies/southeast-false-creek, read December 2026. Its place, 13 m, height and railings: the same scan. Its lattice is a guess. 3D made with: Claude Opus 5.6
// The opening at the head of the wetland bridge. 3D made with: GPT Astra 6.3
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { Front } from '../../../src/world/front.js';
import { gangway, slope } from '../../../src/world/gangway.js';

export const at = { x: 796.6, y: -1557.5, radius: 9 };
export const overQuay = true;      // the footbridge and the boiler lie on the banks, which stay below them

const RAMP = [[753.6, -1511.55, 3.72], [767.2, -1512.0, 3.72]];
const NORTH = [795.3, -1553.4], SOUTH = [797.75, -1561.5], L = Math.hypot(SOUTH[0] - NORTH[0], SOUTH[1] - NORTH[1]), D = [(SOUTH[0] - NORTH[0]) / L, (SOUTH[1] - NORTH[1]) / L], R = 1.15, AXIS = 4.3, FLOOR = 3.32, IN = R - .02;
const rust = { c: '#8f4a2c', r: .94 }, inside = { c: '#7c4128', r: .96 }, dark = { c: '#5f3323', r: .95 }, wire = { c: '#4a3a32', r: .7, m: .3 };
// [share of the length, height above the axis, radius], as seen from the west with the north end on the left
const HOLES = [[.122, -.17, .6], [.26, -.33, .21], [.326, -.33, .21], [.26, -.85, .21], [.326, -.85, .21], [.499, .32, .38], [.622, -.36, .2], [.617, -.86, .2], [.797, -.19, .68]];

// u metres from the north end, r from the axis, a: the angle, 0 in the west, a quarter turn up
const spot = (u, r, a) => [NORTH[0] + D[0] * u + D[1] * r * Math.cos(a), NORTH[1] + D[1] * u - D[0] * r * Math.cos(a), AXIS + r * Math.sin(a)];

function shell(s) {
  const n = 60, holes = HOLES.flatMap(([f, h, r]) => { const a = Math.asin(h / R); return [[f * L, a, r], [f * L, Math.PI - a, r]]; });
  const half = ([, a, r], b) => { let d = Math.abs(b - a) % (2 * Math.PI); d = Math.min(d, 2 * Math.PI - d) * R; return d < r ? Math.sqrt(r * r - d * d) : 0; };
  for (let k = 0; k < n; k++) {
    const a = k / n * 2 * Math.PI - Math.PI / 2, b = a + 2 * Math.PI / n, cut = holes.filter((q) => half(q, a) || half(q, b)).sort((p, q) => p[0] - q[0]); let from = [0, 0];
    for (const q of [...cut, null]) {
      const to = q ? [q[0] - half(q, a), q[0] - half(q, b)] : [L, L], c = (r) => [spot(from[0], r, a), spot(to[0], r, a), spot(to[1], r, b), spot(from[1], r, b)];
      s.panel(...c(R).reverse(), rust).panel(...c(IN), inside); if (q) from = [q[0] + half(q, a), q[0] + half(q, b)];
    }
  }
  for (const u of [0, L]) for (let k = 0; k < 36; k++) { const [a, b] = [k, k + 1].map((i) => i / 36 * 2 * Math.PI); s.rod(spot(u, R + .03, a), spot(u, R + .03, b), .045, rust, 6); }
  for (const [u, a, r] of holes) {
    const m = r > .3 ? 22 : 14, rim = (i, k = 1) => { const t = i / m * 2 * Math.PI; return spot(u + Math.cos(t) * r * k, R + .012, a + Math.sin(t) * r * k / R); };
    for (let i = 0; i < m; i++) s.rod(rim(i), rim(i + 1), .022, rust, 5);
    if (r > .3 && r < .5) continue;       // the hole in the middle is open, the others have wire mesh: the large ones up to the height of a hand rail
    const step = r > .5 ? .11 : .075, top = r > .5 ? .1 : r; for (let x = -r + step / 2; x < r; x += step) { const w = Math.sqrt(r * r - x * x), p = (v) => spot(u + x, R - .03, a + v / R * (Math.cos(a) > 0 ? 1 : -1)); if (w > .05) s.rod(p(-w), p(Math.min(w, top)), .006, wire, 3); }
    for (let y = -r + step / 2; y < top; y += step) { const w = Math.sqrt(r * r - y * y), v = a + y / R * (Math.cos(a) > 0 ? 1 : -1); s.rod(spot(u - w, R - .03, v), spot(u + w, R - .03, v), .006, wire, 3); }
    if (r > .5) { const w = Math.sqrt(r * r - top * top), v = a + top / R * (Math.cos(a) > 0 ? 1 : -1); s.rod(spot(u - w, R - .03, v), spot(u + w, R - .03, v), .025, rust, 6); }
  }
}

// an open pipe from a to b with a band around its end
function stub(s, a, b, r) { s.rod(a, b, r, rust, 28, true).rod(a, b, r - .015, dark, 28, true); const d = [0, 1, 2].map((i) => b[i] - a[i]), l = Math.hypot(...d); s.rod(b.map((v, i) => v - d[i] / l * .12), b, r + .02, rust, 28, true); }

export function build(s) {
  const mid = (u, z) => [NORTH[0] + D[0] * u, NORTH[1] + D[1] * u, z], side = (u, v, z) => [NORTH[0] + D[0] * u + D[1] * v, NORTH[1] + D[1] * u - D[0] * v, z], W = .6;
  s.run([[side(-.9, W, null), side(-.9, -W, null)], [side(0, W, FLOOR), side(0, -W, FLOOR)], [side(L, W, FLOOR), side(L, -W, FLOOR)], [side(L + .9, W, null), side(L + .9, -W, null)]], [inside], { step: 9, under: .1 });
  for (const v of [-1, 1]) s.solid([side(0, v * .75, 0), side(L, v * .75, 0), side(L, v * R, 0), side(0, v * R, 0)].map((p) => p.slice(0, 2)), AXIS + R);
  // legs: a saddle at each end, one post in the creek, a shallow drum under the middle
  for (const u of [.35, L - .4]) for (const v of [-.62, .62]) { const p = side(u, v, 0); s.box(p[0], p[1], 2.2, .3, .09, 1.35, rust, Math.atan2(D[1], D[0])); }
  s.rod(mid(.556 * L, 1.6), mid(.556 * L, AXIS - R + .05), .24, rust, 18).rod(mid(.42 * L, AXIS - R - .33), mid(.42 * L, AXIS - R + .2), .72, rust, 28);
  // on top: the chimney and the bent stub
  const top = AXIS + R; stub(s, mid(.32 * L, top - .3), mid(.32 * L, top + 1.08), .62); const e = .872 * L; s.rod(mid(e, top - .25), mid(e, top + .5), .47, rust, 24, true); stub(s, mid(e, top + .38), mid(e + .62, top + 1.12), .47);
  // The north–south path crosses the level plate at the west end. Start both trusses beyond it.
  slope(s, ...RAMP, 1.8, true); visited(s, [760, -1512], 260, [(d) => { const F = new Front(d); gangway(F, d, ...RAMP, 1.8, true); F.done(); }]);
  visited(s, [at.x, at.y], 220, [shell]);
}
