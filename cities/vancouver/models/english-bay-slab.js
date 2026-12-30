// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The long white apartment house of 1958 behind the park at English Bay: twenty floors that follow a gentle bend, each with a row of
// windows from end to end under a thin white ledge, whose edge swings out and in again above every other room.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Heights: federal laser scan, 2016. Twenty floors: the map.
// Looks: https://commons.wikimedia.org/wiki/File:English_Bay,_Vancouver_(2017).jpg and a skyline photo of 2010 on the same site, and
// what two articles say about its ledges. Guesses: how far the ledges reach and how often they swing, the ground floor, the back.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

export const at = { x: -1507, y: 390, radius: 70 };

const BASE = 6.3, ROOF = 60.4, FLOORS = 20, H = (ROOF - BASE) / FLOORS, SILL = .92, HEAD = 2.36;
// from the north end along the bay to the south end, and back along the lane
const BAY = [[-1531.78, 406.46], [-1521.84, 398.48], [-1511.38, 385.9], [-1499.56, 375.48], [-1491.06, 365.98]], LANE = [[-1483.08, 374.18], [-1498.36, 389.76], [-1497.4, 390.8], [-1506.8, 400.3], [-1507.8, 399.22], [-1523.68, 414.42]];
const TOP = [[-1517.92, 402.66], [-1520.98, 399.6], [-1520.28, 396.5], [-1518.18, 393.98], [-1501.06, 376.92], [-1492.22, 374.62], [-1489.24, 377.94], [-1492.44, 381.12], [-1492.44, 383.24], [-1513.98, 405.2]], LIFTS = [[-1498.8, 390.14], [-1498.8, 390.74], [-1506.84, 398.44], [-1511.1, 396.88], [-1501.56, 387.38]];
const wall = { c: '#e6e4dc', r: .82, finish: FINISH.painted }, ledge = { c: '#f1efe8', r: .75 }, below = { c: '#cfcdc6', r: .85 }, bar = { c: '#dcdad3', r: .6 }, roof = { c: '#8b8984', r: 1 }, rail = { c: '#4a4c4d', r: .5, m: .4 }, stone = { c: '#8d8578', r: .9, finish: FINISH.rough }, door = { c: '#3a3f42', r: .4, m: .4 };
const panes = [{ c: '#6a5a42', r: .1, m: .3, glow: .85 }, { c: '#8a867a', r: .3, m: .0, glow: .05 }, { c: '#38444b', r: .08, m: .5 }, { c: '#2c373e', r: .07, m: .55 }, { c: '#435058', r: .08, m: .5 }, { c: '#33414a', r: .07, m: .55 }];
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, mix = (a, b, t) => a + (b - a) * t;

// a line cut into short pieces, each point with the way out of the house and how far along it lies
function walk(line, step) {
  const out = []; let run = 0; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)), o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; for (let k = 0; k < n; k++) out.push({ x: mix(a[0], b[0], k / n), y: mix(a[1], b[1], k / n), o, s: run + l * k / n }); run += l; if (i === line.length - 2) out.push({ x: b[0], y: b[1], o, s: run }); }
  return out.map((p, i) => { const q = out[i - 1]?.o || p.o, l = Math.hypot(p.o[0] + q[0], p.o[1] + q[1]); return { ...p, o: [(p.o[0] + q[0]) / l, (p.o[1] + q[1]) / l] }; });
}
const off = (p, d, z) => [p.x + p.o[0] * d, p.y + p.o[1] * d, z];

export function build(s) {
  const all = [...BAY, ...LANE], front = walk(BAY, .62), back = walk(LANE.slice(0, 2), 2).concat(walk(LANE.slice(2, 4), 2), walk(LANE.slice(4), 2)); s.solid(all, ROOF); s.foot(all, BASE);
  // the ledges: they stay close to the wall over one room and swing out over the next
  const swing = (q, f) => f === FLOORS ? .95 : .50 + .42 * Math.tanh(2.6 * Math.sin((q.s + 1.9) * Math.PI * 2 / 11.45)), strip = (line, z, reach, thick) => { for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], u = reach(a), v = reach(b); s.panel(off(a, u, z - thick), off(b, v, z - thick), off(b, v, z), off(a, u, z), ledge); s.panel(off(a, u, z), off(b, v, z), off(b, -.1, z), off(a, -.1, z), ledge); s.panel(off(b, v, z - thick), off(a, u, z - thick), off(a, -.1, z - thick), off(b, -.1, z - thick), below); } for (const [q, w] of [[line[0], 0], [line.at(-1), 1]]) { const u = reach(q), l = [off(q, u, z - thick), off(q, -.1, z - thick), off(q, -.1, z), off(q, u, z)]; if (w) l.reverse(); s.panel(...l.slice(w).concat(l.slice(0, w)), ledge); } };
  for (let f = 1; f <= FLOORS; f++) strip(front, BASE + f * H + .06, (q) => swing(q, f), f === FLOORS ? .3 : .17);
  for (let f = 1; f <= FLOORS; f++) for (const l of [LANE.slice(0, 2), LANE.slice(4)]) strip(walk(l, 9), BASE + f * H + .06, () => .32, .15);
  // the walls. ends: hardly any windows; bay and lane: windows from end to end, three panes to a room, some rooms with a piece of wall between them
  const side = (a, b, kind, id) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], p = (t, z, d = 0) => [mix(a[0], b[0], t / l) + o[0] * d, mix(a[1], b[1], t / l) + o[1] * d, z], quad = (u, v, z0, z1, style, d = 0, target) => s.panel(p(u, z0, d), p(v, z0, d), p(v, z1, d), p(u, z1, d), style, target);
    if (kind === 'end') { quad(0, l, BASE - 1.5, ROOF, wall); for (let f = 0; f < FLOORS; f++) for (const u of [l * .30, l * .62]) { const z = BASE + f * H; quad(u, u + 1.1, z + SILL, z + HEAD, panes[rnd(f, id + u) < .25 ? 0 : 2 + (f + id) % 4], .03); quad(u - .08, u + 1.18, z + SILL - .09, z + SILL, bar, .06); } return; }
    const n = Math.max(1, Math.round(l / 3.8)), w = l / n; quad(0, l, BASE - 1.5, BASE + SILL, id < 4 ? stone : wall);
    for (let f = 0; f < FLOORS; f++) {
      const z = BASE + f * H; quad(0, l, z + HEAD, f < FLOORS - 1 ? z + H + SILL : ROOF + .5, wall);
      for (let k = 0; k < n; k++) {
        const u = k * w, r = rnd(k + id * 17, f), solid = rnd(k + id * 5, 3) < .22 ? 1.25 : .16, v = u + w, from = u + solid; quad(u, from, z + SILL, z + HEAD, wall);
        for (let j = 0; j < 3; j++) { const x0 = mix(from, v, j / 3), x1 = mix(from, v, (j + 1) / 3), q = rnd(k * 3 + j + id * 31, f + 9); quad(x0, x1, z + SILL, z + HEAD, r < .27 ? panes[0] : q < .13 ? panes[1] : panes[2 + Math.floor(q * 40) % 4], -.05); quad(x1 - .035, x1 + .035, z + SILL, z + HEAD, bar); }
        quad(from, v, z + SILL + .42, z + SILL + .47, bar, .0);
      }
    }
  };
  for (let i = 0; i < all.length; i++) side(all[i], all[(i + 1) % all.length], i === 4 || i === 10 || i === 6 || i === 8 ? 'end' : 'rooms', i);
  // the flat roof with its low edge, the floor on top of it, set back, and the house of the lifts
  s.face(all.map(([x, y]) => [x, y, ROOF + .06]), roof); for (let i = 0; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length]; s.panel([...b, ROOF], [...a, ROOF], [...a, ROOF + .5], [...b, ROOF + .5], wall); }
  s.prism(TOP, ROOF, ROOF + 2.7, wall, { top: roof }); const lid = TOP.map(([x, y]) => [mix(-1505.5, x, 1.05), mix(389.5, y, 1.05), ROOF + 2.95]); s.stand(lid).slab(lid, .25, { top: roof, edge: ledge, under: below }); s.prism(LIFTS, ROOF + 2.7, ROOF + 7.5, wall, { top: roof });
  for (let i = 2; i < 6; i++) { const a = TOP[i], b = TOP[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.2), o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], d = o[0] + o[1] > 0 ? -.04 : .04; for (let k = 0; k < n; k++) { const q = (t, z) => [mix(a[0], b[0], t) + o[0] * d, mix(a[1], b[1], t) + o[1] * d, z]; const e = [q((k + .06) / n, ROOF + .5), q((k + .94) / n, ROOF + .5), q((k + .94) / n, ROOF + 2.3), q((k + .06) / n, ROOF + 2.3)]; s.panel(...(d > 0 ? e : [e[1], e[0], e[3], e[2]]), panes[rnd(k, i) < .3 ? 0 : 2 + (k + i) % 4]); } }
  // the way in: a lit hall behind glass under a thin roof, in the middle of the bend
  const [a, b] = [BAY[2], BAY[3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], e = (t, d, z) => [mix(a[0], b[0], t / l) + o[0] * d, mix(a[1], b[1], t / l) + o[1] * d, z];
  s.panel(e(3, .06, BASE), e(9, .06, BASE), e(9, .06, BASE + 2.5), e(3, .06, BASE + 2.5), panes[0]); for (let t = 3; t <= 9; t += 1.2) s.rod(e(t, .1, BASE), e(t, .1, BASE + 2.5), .04, door, 4); s.slab([e(2.2, 0, BASE + 2.8), e(9.8, 0, BASE + 2.8), e(9.8, 3.2, BASE + 2.8), e(2.2, 3.2, BASE + 2.8)], .2, { top: ledge, under: below }); for (const t of [2.7, 9.3]) s.rod(e(t, 2.8, BASE - .5), e(t, 2.8, BASE + 2.62), .07, rail, 8); s.lamp(...e(6, 1.8, BASE + .1), 2.5, { reach: 9, power: .7 });
}
