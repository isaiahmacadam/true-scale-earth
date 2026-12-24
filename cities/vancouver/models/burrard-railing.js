// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Both edges of Burrard Bridge: the concrete balustrade with its slots, the tall fence of thin bars of uneven height on it (2017),
// the eight-sided concrete lamp standards, and the round lamps on the posts of the truss, rebuilt after those of 1932.
// Source of the lamps' places: the city's list of street lights. Shapes: photos on Wikimedia Commons, looked at
// 2026-12-24: "Bike space on Burrard Street Bridge (4748016442).jpg", Robert Ashworth, 2010 (balustrade), "Giving Hope Today - Burrard
// Street Bridge, Vancouver.jpg", Enoch Leung, 2024 (fence), "Burrard Bridge, Vancouver (2012) - 1.JPG", Another Believer (lantern).
// Guessed: sizes, the distance between the posts of the balustrade, the round lamps on the truss, the colour of the light. 3D made with: Claude Opus 5.6
import { LatheGeometry, Vector2 } from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front } from '../../../src/world/front.js';
import { lathe } from '../../../src/world/classical.js';
import { PLANE } from './burrard-steel.js';

const slab = { c: '#aaa698', r: .92, finish: FINISH.concrete }, wall = { c: '#b7b2a2', r: .92, finish: FINISH.concrete }, shade = { c: '#8b887c', r: .95, finish: FINISH.concrete }, girder = { c: '#4d5757', r: .7, finish: FINISH.steel };
const iron = { c: '#24272a', r: .5, m: .3 }, veil = { c: '#2a2d30', r: .55, m: .2, finish: FINISH.bars }, black = { c: '#17191b', r: .45, m: .3 }, metal = { c: '#8f9796', r: .35, m: .5 }, globe = { c: '#eee9dc', r: .16, glow: .8 };
const RUNS = [[-121.5, 4.6, 12.35], [12.4, 100.7, 13.2], [108.6, 235, 12.35]], POSTS = 5.1, HIGH = 1.1;      // from, to, metres from the middle
const STANDARDS = [-119, -92, -64, -43, -16.5, 131, 157.5, 179, 207, 233], LAMPS = [29.65, 47.75, 65.85, 83.95];

// a round body with a smooth surface
const round = (F, c, profile, st, sides) => { if (F.mute) return; const g = new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), sides); F.s.kit.add(g, st, c[0], 0, -c[1]); };
// a lamp: an egg of ribbed glass in a dark ring, a metal cap with a finial, a round black socket. k: its size
function lamp(F, c, z, k, { sides = 14 } = {}) {
  const p = (l) => l.map(([r, h]) => [r * k, z + h * k]); lathe(F, c, p([[0, -.36], [.10, -.34], [.13, -.22], [.12, -.18], [.17, -.04], [.19, 0], [.15, .05]]), black, { sides: 10 }); round(F, c, p([[.14, .04], [.19, .10], [.23, .18], [.262, .29], [.275, .44]]), globe, sides);
  lathe(F, c, p([[.275, .43], [.31, .44], [.31, .54], [.27, .56]]), black, { sides }); round(F, c, p([[.27, .55], [.23, .60], [.17, .67], [.12, .76], [.08, .82]]), metal, sides); lathe(F, c, p([[.08, .81], [.10, .85], [.04, .90], [.06, .95], [0, 1.08]]), black, { sides: 6 });
  F.fine(() => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = [Math.cos(a), Math.sin(a)], q = (r, h, w = 0) => [c[0] + (d[0] * r - d[1] * w) * k, c[1] + (d[1] * r + d[0] * w) * k, z + h * k]; F.tri(q(.318, .46, -.04), q(.318, .46, .04), q(.335, .62), black); if (i % 2) for (const [r0, h0, r1, h1] of [[.17, .06, .245, .17], [.245, .17, .295, .31], [.295, .31, .30, .44]]) F.quad(q(r0, h0, -.012), q(r0, h0, .012), q(r1, h1, .012), q(r1, h1, -.012), black); } });
}

export function railing(s, { P, D, U, W }) {
  const walk = (t) => D(t), parts = [], lace = new Front(s), body = new Front(s), n = (e) => [W[0] * e, W[1] * e];
  // a strip along the edge between two points [metres from the middle, height above the sidewalk], outside to the right of p towards q
  const strip = (F, e, t0, t1, p, q, st) => { const a = P(t0, e * p[0], walk(t0) + p[1]), b = P(t1, e * p[0], walk(t1) + p[1]), c = P(t1, e * q[0], walk(t1) + q[1]), d = P(t0, e * q[0], walk(t0) + q[1]); e > 0 ? F.quad(b, a, d, c, st) : F.quad(a, b, c, d, st); };
  // a long bar with four sides, from o0 to o1 and z0 to z1
  const rail = (F, e, t0, t1, o0, o1, z0, z1, st) => { strip(F, e, t0, t1, [o1, z0], [o1, z1], st); strip(F, e, t0, t1, [o1, z1], [o0, z1], st); strip(F, e, t0, t1, [o0, z1], [o0, z0], st); strip(F, e, t0, t1, [o0, z0], [o1, z0], st); };
  // an upright piece of it with four sides and a top
  const post = (F, e, t, half, o0, o1, z0, z1, st, top = true) => { const z = walk(t), c = (i, o, h) => P(t + i * half, e * o, z + h), f = (a, b) => F.quad(c(...a, z0), c(...b, z0), c(...b, z1), c(...a, z1), st), r = [[-1, o0], [-1, o1], [1, o1], [1, o0]]; r.forEach((a, i) => { const b = r[(i + 1) % 4]; e > 0 ? f(a, b) : f(b, a); }); if (top) { const q = r.map((a) => c(...a, z1)); F.quad(...(e > 0 ? q : q.reverse()), st); } };

  for (const [from, to, o] of RUNS) for (const e of [-1, 1]) {
    const m = Math.round((to - from) / POSTS), at = (i) => from + (to - from) * i / m; s.rails.push(...P(from, e * 12.45, 0).slice(0, 2), ...P((from + to) / 2, e * 12.45, 0).slice(0, 2), walk((from + to) / 2) + 3, walk(from) - 2, ...P((from + to) / 2, e * 12.45, 0).slice(0, 2), ...P(to, e * 12.45, 0).slice(0, 2), walk((from + to) / 2) + 3, walk(to) - 2);
    for (let i = 0; i < m; i++) {
      const [a, b] = [at(i), at(i + 1)], c = (a + b) / 2; for (const [p, q, st] of [[[o + .2, -.42], [o + .2, .03], slab], [[o + .2, .03], [11.9, .03], slab], [[o - .05, -.5], [o + .2, -.42], shade], [[o - .05, -1.52], [o - .05, -.5], girder], [[11.9, -1.52], [o - .05, -1.52], girder], [[o - .09, .0], [o - .09, -1.5], girder]]) strip(body, e, a, b, p, q, st);
      // the thin bars of the fence: always there, a veil from afar. Their tops step up and down
      const N = Math.round((b - a) / .345); for (let k = 0; k < N; k++) { const u = a + (b - a) * k / N, v = a + (b - a) * (k + 1) / N, h = 3.62 + .34 * Math.abs(Math.sin((i * N + k) * 1.7) * Math.cos((i * N + k) * .61)); strip(lace, e, u, v, [o, HIGH], [o, h], veil); }
      const main = (F) => {
        rail(F, e, a, b, o - .14, o + .14, .03, .2, wall); rail(F, e, a, b, o - .17, o + .17, HIGH - .2, HIGH, wall); post(F, e, a, .26, o - .19, o + .19, .03, HIGH + .06, wall);
        const w = b - a - .52, k = Math.round(w / .53); for (let j = 0; j < k; j++) post(F, e, a + .26 + w * (j + .5) / k, .15, o - .09, o + .09, .2, HIGH - .2, wall, false);
        for (const [z0, z1] of [[3.36, 3.41], [3.52, 3.57]]) rail(F, e, a, b, o - .035, o + .035, z0, z1, iron);
        // flat posts: three together, the middle one the tallest and with a spike, and half way to the next three a single one
        const g = a + (b - a) * .27; for (const [d, half, h] of [[-.62, .03, 3.94], [0, .05, 4.04], [.62, .03, 3.84], [2.55, .035, 3.84]]) post(F, e, g + d, half, o - .035, o + .035, HIGH, h, iron); post(F, e, g, .012, o - .012, o + .012, 4.04, 4.4, iron, false);
      };
      parts.push({ t: c, far: (F) => rail(F, e, a, b, o - .14, o + .14, .03, HIGH, wall), near: main });
    }
  }
  // the concrete standards: eight sides, a stepped foot and a collar under the lamp
  const lights = [];
  for (const t of STANDARDS) for (const e of [-1, 1]) {
    const o = 12.35, z = walk(t), c = P(t, e * o, 0).slice(0, 2), turn = Math.atan2(U[1], U[0]) + Math.PI / 8, y = z + 4.02; s.lamp(...c, y + .3, 4.3, { reach: 11, power: .55 }); lights.push([...c, y + .2]);
    const shaft = (F) => { lathe(F, c, [[.36, z + .03], [.36, z + 1.25], [.29, z + 1.4], [.27, z + 1.44], [.18, z + 3.55], [.25, z + 3.62], [.25, z + 3.74], [.17, z + 3.8]], wall, { sides: 8, turn }); }; parts.push({ t, far: (F) => { shaft(F); lathe(F, c, [[.12, y], [.27, y + .3], [.05, y + .85]], globe, { sides: 5 }); }, near: (F) => { shaft(F); lamp(F, c, y, 1, { sides: 10 }); } });
  }
  // the lamps on the outer side of the truss: a thick arm on a stepped plate
  for (const t of LAMPS) for (const e of [-1, 1]) {
    const o = PLANE + .3, z = walk(t) + 4.84, c = P(t, e * (o + .37), 0).slice(0, 2); s.lamp(...c, z + .3, 4.7, { reach: 19, power: 1.3 }); lights.push([...c, z + .2]);
    const rel = (q) => q - walk(t); parts.push({ t, far: (F) => { post(F, e, t, .09, o, o + .32, rel(z - .2), rel(z - .02), black); lathe(F, c, [[.08, z - .25], [.19, z + .2], [.04, z + .7]], globe, { sides: 5 }); }, near: (F) => {
      post(F, e, t, .2, o - .01, o + .02, rel(z - .85), rel(z + .32), black); post(F, e, t, .15, o + .01, o + .05, rel(z - .7), rel(z + .42), black); post(F, e, t, .09, o + .05, o + .32, rel(z - .19), rel(z - .05), black); lamp(F, c, z, .64);
      for (const k of [-1, 1]) for (let j = 0; j < 5; j++) { const q = (n) => { const a = n / 5 * Math.PI / 2; return P(t + k * .03, e * (o + .08 + .2 * (1 - Math.sin(a))), z - .2 - .42 * (1 - Math.cos(a))); }, A = P(t + k * .03, e * (o + .08), z - .2), [u, v] = k * e > 0 ? [q(j), q(j + 1)] : [q(j + 1), q(j)]; F.tri(A, u, v, black); }
    } });
  }
  s.sparks(lights, { c: '#ffe3b8', size: .75, power: .8 }); body.done(); for (const [st, pos] of lace.sets) s.raw(pos, st, s.lace);
  return parts.map((p) => ({ t: p.t, put: (site, how) => { const F = new Front(site, how === 'fine' ? 'fine' : 'main'); F.far = how === 'far'; (F.far ? p.far : p.near)(F); F.done(); } }));
}
