// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ravine Bridge: Stanley Park Drive over Beaver Creek, the Ravine Trail and a second path on the Pipeline Road side of the creek.
// Measured in the 2018 laser scan (Lower Mainland, file 092g035_1_2_1): the line, length and top of the parapet towards
// the sea; two short pieces of the one towards the forest; how the road rises to the forest side, without a step.
// City of Vancouver, 5 Jan 2016, item 3: stonework, longer abutment walls and curtain walls:
// https://bids.vancouver.ca/bidopp/RFP/documents/PS20151189-ADD1.PDF#page=1
// The second path: OpenStreetMap, way 363574826. It meets no road here, so it probably passes below. The scan has level ground on both sides at u 9 to 11.
// Estimates, no photo of this bridge was at hand: how wide and high both openings are and that their tops are straight, the parapet
// towards the forest between u -10 and 17 and its end at 17.6, the fitted .65 m width of both walls, the asphalt on the shoulder,
// the stone in the openings, its size and colour, the coping and the concrete below the road.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -1070, y: 2493, radius: 26 };
// `run` on this finish asks for smaller stones with more relief: 1.7 times finer than the plain one
const stone = { c: '#8c8980', r: .96, finish: FINISH.rubble, run: .7 }, cap = { c: '#96938a', r: .94, finish: FINISH.granite };
const cast = { c: '#85827b', r: .95 }, asphalt = { c: '#55565a', r: .95, finish: FINISH.pebble };

// u runs along the road towards Pipeline Road, v across it towards the sea, in metres from `at`
const point = (u, v, z) => [at.x + .54 * u + .842 * v, at.y - .842 * u + .54 * v, z];
const mix = (a, b, t) => a + (b - a) * t;
const line = (T) => (u) => { let i = 1; while (i < T.length - 1 && T[i][0] < u) i++; const [[a, p], [b, q]] = [T[i - 1], T[i]]; return mix(p, q, Math.min(1, Math.max(0, (u - a) / (b - a)))); };
// the middle of each parapet, from its first to its last end
export const SEA = [[-12, 3.54], [-8, 3.54], [-5, 3.27], [0, 3.04], [5, 2.87], [10, 2.66], [20.3, 2.68]], FOREST = [[-12.6, -8.33], [-10, -8.28], [3, -8.14], [10, -8.45], [17.6, -8.6]];
export const top = (u) => 7.31 - .011 * u, HALF = .325;
// what stays open below the road, from u to u
export const OPEN = [[-3.1, 6.6], [8, 12]];
const DEEP = .63, FOOT = 1, COPING = .14, EDGE = -4.8;

export function build(s) {
  const T = s.terrain, road = (u, v = 0) => T.deck(...point(u, v)) ?? T.ground(...point(u, v));
  const sea = line(SEA), forest = line(FOREST);
  // Straight from one side of an opening to the other, so that no lintel sags with the road
  const soffit = (u) => { const o = OPEN.find(([a, b]) => u >= a && u <= b); return o ? mix(road(o[0]), road(o[1]), (u - o[0]) / (o[1] - o[0])) - DEEP : road(u) - DEEP; };
  // One face of a wall in one go. All of it shares one direction, although the line bends a little, so the courses run through without a cut
  const face = (rows, sign, style, look = .842, up = .54) => {
    const pos = [], put = (a, b, c, d) => { for (const p of sign > 0 ? [a, b, c, a, c, d] : [b, a, d, b, d, c]) pos.push(p[0], p[2], -p[1]); };
    for (const r of rows) put(...r);
    s.raw(pos, style); const n = s.kit.parts.at(-1)?.attributes?.normal?.array; if (n) for (let i = 0; i < n.length; i += 3) { n[i] = look * sign; n[i + 1] = 0; n[i + 2] = -up * sign; }
  };

  for (const [mid, T_, sign] of [[sea, SEA, 1], [forest, FOREST, -1]]) {
    const first = T_[0][0], last = T_.at(-1)[0], out = (u) => mid(u) + HALF * sign, back = (u) => mid(u) - HALF * sign, lid = (u) => top(u) - COPING;
    const cuts = [...T_.map(([u]) => u), ...OPEN.flat()].sort((a, b) => a - b), outer = [], inner = [];
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1], cuts[i]], open = OPEN.some(([p, q]) => a >= p && b <= q), za = soffit(a), zb = soffit(b);
      outer.push([point(b, out(b), zb), point(a, out(a), za), point(a, out(a), lid(a)), point(b, out(b), lid(b))]);
      inner.push([point(b, back(b), zb), point(a, back(a), za), point(a, back(a), lid(a)), point(b, back(b), lid(b))]);
      if (!open) outer.push([point(b, out(b), FOOT), point(a, out(a), FOOT), point(a, out(a), za), point(b, out(b), zb)]);
      else s.face([point(a, back(a), za), point(b, back(b), zb), point(b, out(b), zb), point(a, out(a), za)], cast, false);
      s.rails.push(...point(a, back(a), 0).slice(0, 2), ...point(b, back(b), 0).slice(0, 2), Math.max(top(a), top(b)), Math.min(za, zb));
      if (!open) s.rails.push(...point(a, out(a), 0).slice(0, 2), ...point(b, out(b), 0).slice(0, 2), Math.max(top(a), top(b)), FOOT);
    }
    face(outer, sign, stone); face(inner, -sign, stone);
    // both ends go down into the ground
    for (const [u, w] of [[first, -1], [last, 1]]) {
      const [v0, v1] = [mid(u) - HALF, mid(u) + HALF]; face([[point(u, v0, FOOT), point(u, v1, FOOT), point(u, v1, lid(u)), point(u, v0, lid(u))]], w, stone, .54, -.842);
      s.rails.push(...point(u, v0, 0).slice(0, 2), ...point(u, v1, 0).slice(0, 2), top(u), FOOT);
    }
    // the coping: long stones of different lengths, each a little higher or lower than the next
    for (let u = first - .04, i = 0; u < last; i++) {
      let to = u + 1.05 + ((i * 7 + (sign > 0 ? 3 : 0)) % 10) * .05; if (to > last - .6) to = last + .04; const d = ((i * 5) % 4 - 3) * .004, w = HALF + .035 + ((i * 3) % 4) * .004;
      const a = u, b = to - (to > last ? 0 : .008); s.slab([point(a, mid(a) - w, top(a) + d), point(b, mid(b) - w, top(b) + d), point(b, mid(b) + w, top(b) + d), point(a, mid(a) + w, top(a) + d)], COPING + .012 + d, { top: cap }); u = to;
    }
  }

  // The abutments are solid. Close them below the road, along the bends
  // of both walls, and across the ends where they run into the bank.
  const first = SEA[0][0], last = FOREST.at(-1)[0], roof = (u, side) => point(u, side(u), soffit(u) + .07);
  const cuts = [...new Set([...SEA, ...FOREST].map(([u]) => u).concat(OPEN.flat()))].filter((u) => u >= first && u <= last).sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    if (!OPEN.some(([p, q]) => a >= p && b <= q)) s.panel(roof(a, forest), roof(b, forest), roof(b, sea), roof(a, sea), cast);
  }
  for (const [u, a, b] of [[first, sea, forest], [last, forest, sea]]) s.panel(point(u, a(u), FOOT), point(u, b(u), FOOT), roof(u, b), roof(u, a), cast);

  // The four sides of the openings, stone from face to face
  for (const [a, b] of OPEN) for (const [u, w] of [[a, 1], [b, -1]]) {
    const v0 = forest(u) - HALF, v1 = sea(u) + HALF, z = road(u) - .3;
    face([[point(u, v0, FOOT), point(u, v1, FOOT), point(u, v1, z), point(u, v0, z)]], w, stone, .54, -.842);
    s.rails.push(...point(u, v0, 0).slice(0, 2), ...point(u, v1, 0).slice(0, 2), z, FOOT);
  }

  // From the edge of the asphalt to the wall the road goes on and rises by a hand's width. At both ends the strip narrows
  // until it is gone, and wherever the bank is higher it stays just above it.
  const ends = [-11.5, -9.6, 16.8, 20.4], far = (u) => { const w = forest(u) + HALF - .05; return u < ends[1] ? mix(-5.6, w, (u - ends[0]) / (ends[1] - ends[0])) : u > ends[2] ? mix(w, -5.6, (u - ends[2]) / (ends[3] - ends[2])) : w; };
  const rows = [...new Set([...ends, ...OPEN.flat(), -10.5, -8, -6, 0, 3.5, 14, 15.6, 17.8, 19, 20])].sort((a, b) => a - b).map((u) => {
    const v = [EDGE, EDGE - .22, mix(EDGE, far(u), .5), far(u)], z = road(u, EDGE) + .04, bank = (q) => T.ground(...point(u, q)) + .2;
    return v.map((q, i) => point(u, q, i ? Math.max(z + (EDGE - q) * .04, Math.min(z + [0, .125, .22, .25][i], bank(q))) : z));
  });
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < 3; k++) {
    const p = [rows[i - 1][k], rows[i][k], rows[i][k + 1], rows[i - 1][k + 1]]; s.face(p, asphalt);
    // a floor as steep as what is drawn: the plane through its corners
    const [a, b, , d] = p, e = [b[0] - a[0], b[1] - a[1], (b[2] + p[2][2] - a[2] - d[2]) / 2], f = [d[0] - a[0], d[1] - a[1], (d[2] + p[2][2] - a[2] - b[2]) / 2], w = e[0] * f[1] - e[1] * f[0], x = (e[2] * f[1] - f[2] * e[1]) / w, y = (e[0] * f[2] - f[0] * e[2]) / w, z = p.reduce((t, q) => t + q[2] - x * q[0] - y * q[1], 0) / 4;
    s.floors.push({ poly: p.map((q) => q.slice(0, 2)), z: Math.max(...p.map((q) => q[2])), slope: [x, y, z] });
  }
  // and from below, where one walks under it
  for (const [from, to] of OPEN) {
    const cuts = [from, ...FOREST.map(([u]) => u).filter((u) => u > from && u < to), to];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      s.face([point(a, EDGE - .05, soffit(a) + .07), point(b, EDGE - .05, soffit(b) + .07), point(b, forest(b) + HALF, soffit(b) + .07), point(a, forest(a) + HALF, soffit(a) + .07)], cast, false);
    }
  }
}
