// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Granville Bridge (1954) between its two concrete gateways: the piers, the gateways, and the red neon over the road to Granville
// Island. The steel is in parts/granville-steel.js, both edges are in parts/granville-edge.js. The road itself is the map's.
// Source of the places: 2016 federal laser scan (axis, piers, their outline and tops). The seven spans add up to the 538 m that the
// engineers of the repair of 2018 to 2021 name. Piers, gateways, ivy, letters, light: photos
// on Wikimedia Commons, looked at 2026-12-24: "Granville Street Bridge, Vancouver (7960614894).jpg", InSapphoWeTrust, 2012, "Granville
// Island Sign (4720461608).jpg", Geoff Peters, 2010, "Granville Island information booth (6071383801).jpg", Ruth Hartnup, 2011; all of
// them in docs/OLD-BUILDINGS.md. Guessed: where the third gateway stands (at 486 m), how thick the crossbeams are, how far the
// ivy reaches on the sides of the pier at 515 m that the photo of 2010 does not show. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame } from '../../../src/world/front.js';
import { later, visited } from '../../../src/world/later.js';
import { ivy } from '../../../src/world/ivy.js';
import { sheetOn, wash } from '../../../src/world/wash.js';
import { channel, edge, GLYPHS, tubes } from '../../../src/world/neon.js';
import { FOOT, HIGH, PLANE, steelwork } from './parts/granville-steel.js';
import { edges } from './parts/granville-edge.js';
import { entrance } from './parts/granville-island-entrance.js';

const concrete = { c: '#aca595', r: .93, finish: FINISH.formwork }, rim = { c: '#b3ac9c', r: .92, finish: FINISH.concrete }, pale = { c: '#b9b6ac', r: .9, finish: FINISH.concrete }, dark = { c: '#6f6a5e', r: .95, finish: FINISH.formwork }, back = { c: '#17191b', r: .6 }, face = { c: '#e9dcd6', r: .5 }, side = { c: '#b3352c', r: .5 }, iron = { c: '#2a2d30', r: .5, m: .3 };
const RED = '#ff3a26';

// t runs along the bridge from downtown to the south-west, o across it, positive to the south-east
const A = [-728.081, -1177.93], U = [-.70408, -.71012], W = [.71012, -.70408], xy = (t, o) => [A[0] + U[0] * t + W[0] * o, A[1] + U[1] * t + W[1] * o], P = (t, o, z) => [...xy(t, o), z];
export const at = { x: A[0] + U[0] * 316, y: A[1] + U[1] * 316, radius: 290 };

const GREAT = [154.5, 275.5], LOW = [[390.5, 19.85], [422.5, 18.95], [515, 16.75]], GATES = [[44.85, 20.6, -1], [486.5, 17.45, 0], [587.45, 15.2, 1]];      // metres along the bridge; height of the lower beam of the truss; which way a gateway looks out
const BENTS = [[610.7, -8.6, 9.9], [633.7, -8.9, 10.2], [656.7, -9.4, 10.4], [679.7, -9.8, 12.4]];      // the same for the frames beyond the last gateway, and the inner faces of their two columns
const COLUMN = [7.2, 11.2], HALF = 2.1, FROM = 44.85, TO = 587.45;

export function build(s) {
  const F = new Front(s), deck = (t, o = 0) => s.terrain.deck(...xy(t, o)) ?? 32, rect = (t0, t1, o0, o1) => [xy(t0, o0), xy(t1, o0), xy(t1, o1), xy(t0, o1)], block = (t0, t1, o0, o1, z0, z1, st = concrete, top = st, under = false) => F.prism(rect(Math.min(t0, t1), Math.max(t0, t1), Math.min(o0, o1), Math.max(o0, o1)), z0, z1, st, top, under);
  const wall = (a, b, [t, o]) => { const p = xy(...a), q = xy(...b), c = xy(t, o); return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0 ? frame(p, q) : frame(q, p); };
  const ground = (t, o) => Math.min(...[-2, 2].flatMap((a) => [-2, 2].map((b) => s.terrain.ground(...xy(t + a, o + b)))));

  // --- the two great piers at the water: long blocks with round corners and a lip on top -----------------------------------
  const outline = (t, h, l, r) => { const out = []; for (const [i, j, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 5; k++) { const a = (from + k / 5) * Math.PI / 2; out.push(xy(t + i * (h - r) + Math.cos(a) * r, j * (l - r) + Math.sin(a) * r)); } return out; };
  for (const t of GREAT) {
    F.prism(outline(t, 3.8, 14.8, 1.4), -5, 2.6, dark, concrete); F.prism(outline(t, 2.95, 13.9, 2.3), 2.6, 11.35, concrete); F.prism(outline(t, 3.12, 14.07, 2.45), 11.35, 12.3, rim, rim, true); s.solid(outline(t, 3.8, 14.8, 1.4), 12.3);
  }
  // A beam from column to column with round corners below, from z0 to z1
  const beam = (t, h, z0, z1, r, st = concrete, from = -COLUMN[0], to = COLUMN[0]) => {
    const l = (to - from) / 2, c = (from + to) / 2, n = 6, low = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; low.push([-l + r * (1 - Math.cos(a)), z0 - r + r * Math.sin(a)]); } const line = [...low, ...low.map(([o, z]) => [-o, z]).reverse()];
    for (const k of [-1, 1]) { const f = wall([t + k * h, from], [t + k * h, to], [t, c]), turn = Math.hypot(f(0, 0)[0] - xy(t + k * h, from)[0], f(0, 0)[1] - xy(t + k * h, from)[1]) > 1; for (let i = 0; i < line.length - 1; i++) { let [a, b] = [line[i], line[i + 1]].map(([o, z]) => [turn ? l - o : l + o, z]); if (turn) [a, b] = [b, a]; if (b[0] - a[0] > .002) F.quad(f(...a), f(...b), f(b[0], z1), f(a[0], z1), st); } }
    for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]].map(([o, z]) => [c + o, z]); F.quad(P(t - h, ...a), P(t + h, ...a), P(t + h, ...b), P(t - h, ...b), st); } F.flat(rect(t - h, t + h, from, to).map((p) => [...p, z1]), rim);
  };
  const columns = (t, top, each) => { for (const e of [-1, 1]) { const g = ground(t, e * 9.2); block(t - HALF, t + HALF, e * COLUMN[0], e * COLUMN[1], g - 1.5, top, concrete, rim); s.solid(rect(t - HALF, t + HALF, e * COLUMN[0], e * COLUMN[1]), top); each?.(e, g); } };
  // the low piers on the island: the trusses run over them
  for (const [t, low] of LOW) { const top = low - .62; columns(t, top, (e) => block(t - .8, t + .8, e * (PLANE - .7), e * (PLANE + .7), top, top + .24, iron)); beam(t, HALF - .35, top - 2.5, top - .15, 1.7); }
  // Deep concrete ribs along the bridge below the road. They hang lowest where they meet a frame: h metres at a, k in the middle
  const ribs = (a, b, z, h = 1.7, k = .75) => { for (const o of [-11.6, -6.9, -2.3, 2.3, 6.9, 11.6]) { const row = Array.from({ length: 7 }, (_, i) => { const x = i / 6, t = a + (b - a) * x, D = deck(t) - 1.46; return [t, D, D - (k + (h - k) * (2 * x - 1) ** 2)]; }); for (let i = 0; i < 6; i++) { let [p, q] = [row[i], row[i + 1]]; if (p[0] > q[0]) [p, q] = [q, p]; const c = (r, e, n) => P(r[0], o + e * .3, r[n]); F.quad(c(p, 1, 1), c(q, 1, 1), c(q, 1, 2), c(p, 1, 2), dark).quad(c(q, -1, 1), c(p, -1, 1), c(p, -1, 2), c(q, -1, 2), dark).quad(c(p, -1, 2), c(p, 1, 2), c(q, 1, 2), c(q, -1, 2), dark).quad(c(p, 1, 1), c(p, -1, 1), c(q, -1, 1), c(q, 1, 1), dark); } } };
  // Concrete frames that carry the road over Anderson Street, 23 m apart like those at Beach Avenue. Their columns keep clear of the street
  BENTS.forEach(([t, west, east], n) => {
    const top = deck(t) - 1.38, h = 1.9, r = 2.4, low = top - 3.1; for (const [a, b] of [[west - 3.4, west], [east, east + 3.4]]) { const g = ground(t, (a + b) / 2); block(t - h, t + h, a, b, g - 1.5, top); block(t - h - .03, t + h + .03, a - .03, b + .03, g - 1.5, g + 2.7, pale); s.solid(rect(t - h, t + h, a, b), top); }
    for (const [a, b] of [[west - 3.4, -14.6], [east + 3.4, 15.4]]) if (Math.abs(b) > Math.abs(a) + .4) { const m = (a + b) / 2; block(t - h + .1, t + h - .1, a, m, top - 2.9, top, concrete, rim, true); block(t - h + .1, t + h - .1, m, b, top - 2.2, top, concrete, rim, true); }
    beam(t, h - .1, low + .9, top, r, concrete, west, east); ribs(n ? BENTS[n - 1][0] : TO, t, 0);
  });
  // The gateways: columns up to the road, a beam below the steel and a deeper one on top whose ends stick out
  for (const [t, low, out] of GATES) {
    const D = deck(t), top = D - 1.38; columns(t, top, (e) => {
      for (const [o0, o1, h] of [[COLUMN[1], 12.6, 3.1], [12.6, 14, 2.5]]) block(t - HALF - .02, t + HALF + .02, e * o0, e * o1, top - h, top, concrete, rim, true);
      if (out) block(t - out * HALF, t - out * (HALF + 1.7), e * (PLANE - 1.1), e * (PLANE + 1.1), low - 2.7, low - .55, concrete, rim, true);      // a bracket that carries the end of the truss
    });
    beam(t, HALF - .25, low - 3, low - .7, 1.8); beam(t, HALF - .1, top - 2.9, top, 2.3);
    if (out < 0) ribs(t, t - 11, top);
  }

  // --- ivy on the gateway and the pier in the middle of the island ---------------------------------------------------------
  const green = []; for (const [t, e, top] of [[486.5, -1, 20.5], [486.5, 1, 28.5], [515, -1, 16], [515, 1, 6]]) for (const [a, b] of [[[t - HALF, e * COLUMN[1]], [t + HALF, e * COLUMN[1]]], [[t - HALF, e * COLUMN[0]], [t - HALF, e * COLUMN[1]]], [[t + HALF, e * COLUMN[0]], [t + HALF, e * COLUMN[1]]]]) {
    const f = wall(a, b, [t, e * 9.2]); green.push({ f, u0: -.06, u1: f.l + .06, z0: ground(t, e * 9.2), z1: top, d: .06, bare: 'top', cover: (u, z) => Math.min(1.2, (top - z) / (t === 515 && e < 0 ? 1.4 : 4)) });
  }
  // On the low pier it also covers the side of the west column towards the street, and creeps from there along the beam over the
  // street: thick at first, then single runners, with a fringe that hangs over the lower edge and a tuft in the far corner
  { const t = 515, top = 16.75 - .62, low = top - 2.5, h = HALF - .35, n = 9, step = 2 * COLUMN[0] / n, thick = (w) => w > 3.4 ? 1.1 : w > -5.6 ? Math.max(.36, 1.1 - (3.4 - w) * .2) : .46;      // w: metres from the middle towards the west column
    green.push({ f: wall([t - HALF, -COLUMN[0]], [t + HALF, -COLUMN[0]], [t, -9.2]), u0: -.06, u1: 2 * HALF + .06, z0: ground(t, -9.2), z1: top - .1, d: .06, cover: (u, z) => Math.min(1.2, (top + 1 - z) / 3) });
    for (const k of [-1, 1]) {
      const from = xy(t + k * h, -COLUMN[0]), f = wall([t + k * h, -COLUMN[0]], [t + k * h, COLUMN[0]], [t, 0]), p = f(0, 0), west = Math.hypot(p[0] - from[0], p[1] - from[1]) < 1 ? (u) => COLUMN[0] - u : (u) => u - COLUMN[0];
      for (let i = 0; i < n; i++) {
        const u0 = i * step, u1 = u0 + step, hang = Math.abs(u0 + step / 2 - COLUMN[0]) > 5.6 ? 2.2 : .75, c = (u) => thick(west(u)) * (k > 0 ? 1 : .8);      // it fills the round corners beside the columns
        green.push({ f, u0, u1, z0: low, z1: top - .2, d: .06, bare: 'top', cover: c }, { f, u0, u1, z0: low - hang, z1: low, d: .06, bare: 'bottom', cover: (u, z) => (c(u) * .8 + .1) * (1 - (low - z) / hang / 2) });
      }
    } }
  s.extra.push(...[ivy(s, green, { foot: 4 })].filter(Boolean).flat());

  // --- the letters over the road to the island ------------------------------------------------------------------------------
  sign(s, wall([587.45 + HALF + .5, -COLUMN[0]], [587.45 + HALF + .5, COLUMN[0]], [587.45, 0]), 15.2 - .7);

  // warm light at the foot of the steel, as on photos at night
  const sheets = []; for (const t of GREAT) for (const e of [-1, 1]) for (const k of [-1, 1]) { const f = wall([t + k * 2.95, e * 2], [t + k * 2.95, e * 11.6], [t, e * 6]); sheets.push([sheetOn(f, .05, 2.7, f.l - .05, 11.3, .04), 6, 6, [{ at: P(t + k * 5.4, e * 6.5, 12.6), c: '#ffa548', power: 5 }], (a) => Math.min(1, 6 * a, 6 * (1 - a))]); }
  s.extra.push(wash(s, sheets, { veil: .3 }));
  F.done();

  // The steel and both edges come in stretches: simple from afar, in detail for whoever is close. The list of beams is made anew each time, it would fill a megabyte
  const { terrain } = s, axes = { P, D: (t) => terrain.deck(...xy(t, 0)) ?? 32, U: [...U, 0], W: [...W, 0] }, N = 9, LONG = (TO - FROM) / N, part = (t) => Math.max(0, Math.min(N - 1, Math.floor((t - FROM) / LONG))), rims = edges(s, axes, FROM - 3.6, TO + 2);
  later(s, Array.from({ length: N }, (_, k) => { const t = FROM + (k + .5) * LONG, put = (how) => (site) => { for (const list of [steelwork(axes), rims]) for (const j of list) if (part(j.t) === k) j.put(site, how); }; return { at: P(t, 0, axes.D(t) - 4), r: 33, far: put('far'), near: put('near'), fine: put('fine') }; }), { size: 1 });
  entrance(s);      // the ground below the first frames: in the bridge's own shape it costs no draw call
}

// GRANVILLE in an arch over ISLAND: pale letters in red boxes with red tubes along their edges, on a dark frame
function sign(s, f, floor) {
  const runs = [], mid = f.l / 2, B = new Front(s), look = { c: RED, r: .028, glow: .5, power: .9, dyed: true };
  const put = (c, m, z, w, h, turn = 0) => { const g = (x, y, d) => f(m + (x * Math.cos(turn) - y * Math.sin(turn)), z + (x * Math.sin(turn) + y * Math.cos(turn)), d); channel(B, g, GLYPHS.plain[c], -w / 2, 0, w, h, 0, .28, face, side); runs.push(...edge(g, GLYPHS.plain[c], -w / 2, 0, w, h, .32, .085, look)); };
  const R = 7.4, C = [mid, floor + 3.35 - R], step = .14; [...'GRANVILLE'].forEach((c, i) => { const a = (4 - i) * step + (i < 6 ? 0 : .02); put(c, C[0] - Math.sin(a) * R, C[1] + Math.cos(a) * R, .92, 1.42, a); });
  [...'ISLAND'].forEach((c, i) => put(c, mid + (i - 2.42) * .98 - (i ? 0 : -.12), floor + 1.25, .84, 1.3)); B.block(f, mid - 3.2, floor + .98, mid + 3.2, floor + 1.14, -.3, .3, back);
  for (let i = 0; i < 12; i++) { const a = (i / 12 - .5) * 1.32, b = ((i + 1) / 12 - .5) * 1.32, q = (x, r) => [C[0] + Math.sin(x) * r, C[1] + Math.cos(x) * r]; B.quad(f(...q(a, R - .2), .1), f(...q(b, R - .2), .1), f(...q(b, R - .06), .1), f(...q(a, R - .06), .1), back).quad(f(...q(b, R - .2), 0), f(...q(a, R - .2), 0), f(...q(a, R - .06), 0), f(...q(b, R - .06), 0), back); }
  for (const u of [mid - 3, mid - 1, mid + 1, mid + 3]) s.rod(f(u, floor, -.2), f(u, floor + (Math.abs(u - mid) > 2 ? 2.2 : 3.2), -.1), .05, back, 6);
  for (const u of [.2, f.l - .2]) s.rod(f(u, floor + .35, -.5), f(mid + Math.sign(u - mid) * 3.2, floor + 1.05, -.1), .05, back, 6); B.done(); tubes(s, runs, { reach: 500 });
  // a string of small bulbs under the beam
  s.sparks(Array.from({ length: 24 }, (_, i) => { const x = (i + .5) / 24 * 2 - 1, u = mid + x * (mid - .2), k = Math.max(0, Math.abs(x) * mid - (mid - 1.8)); return f(u, floor - 2.35 - 1.8 * (1 - Math.sqrt(Math.max(0, 1 - (k / 1.8) ** 2))), -.35); }), { c: '#ffc27a', size: .22, power: .8 });
}
