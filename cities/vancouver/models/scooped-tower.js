// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The apartment tower at 1550 Alberni Street with two great scoops (2023, Kengo Kuma): a square tower of 43 storeys. One scoop takes
// away its west corner higher up, the other its east corner lower down, so that it looks pinched. The straight sides are a patchwork of
// aluminium and glass, inside the curves lie long balconies with wood, and at the foot slanted beams shelter an open court with moss.
// Outline: the City's building map. Height 133.1 m and 43 storeys: Skyscraper Center, Azure. The curves are measured by us on one open photo
// of August 2023 taken from the north-west (straight uprights, so heights are true to about 2 m), the far sides follow from the
// architect's "diagonally symmetrical" (Azure). It is newer than the 2016 laser scan. Estimated: panels, windows, balconies' depth,
// the court, the shops and lobbies, colours of the wood, night lighting.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, inset, near, pick, rnd } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';

// a runs from the north corner to the west, b from the north corner to the east along Alberni Street, metres
const O = [-743.6, 601.6], A = [-.7057, -.7085], B = [.7114, -.7028], LA = 36.7, LB = 36.1, pt = ([a, b]) => [O[0] + a * A[0] + b * B[0], O[1] + a * A[1] + b * B[1]], P = (p, z) => [...pt(p), z];
const G = 14.4, FLOORS = 43, H = 133.1 / FLOORS, OPEN = 4, TOP = G + FLOORS * H;
// both scoops are cut in the same direction, one metre along a for every two along b; the tables say how deep, by height above the street
const EAST = [[0, 37], [5, 33.5], [10, 28.5], [15, 23], [22, 15], [30, 9], [36, 5.6], [42, 4.4], [52, 7.4], [63, 14], [72, 23.5], [82, 37]], WEST = [[39, 37], [45, 32.6], [52, 29.6], [63, 25.6], [76, 22], [89, 19], [96, 17.7], [110, 16.2], [133.1, 15.6]];
const look = (t, z) => { const n = t.length; if (z <= t[0][0]) return t[0][1]; if (z >= t[n - 1][0]) return t[n - 1][1]; const i = t.findIndex((q) => q[0] > z), [p, q] = [t[i - 1], t[i]], m = (j) => j < 1 || j > n - 2 ? (t[Math.min(n - 1, j + 1)][1] - t[Math.max(0, j - 1)][1]) / (t[Math.min(n - 1, j + 1)][0] - t[Math.max(0, j - 1)][0]) : (t[j + 1][1] - t[j - 1][1]) / (t[j + 1][0] - t[j - 1][0]), d = q[0] - p[0], u = (z - p[0]) / d; return p[1] * (1 + 2 * u) * (1 - u) ** 2 + m(i - 1) * d * u * (1 - u) ** 2 + q[1] * u * u * (3 - 2 * u) + m(i) * d * u * u * (u - 1); };
const east = (z) => Math.min(37, look(EAST, z)), west = (z) => Math.min(37, look(WEST, z));

const back = { c: '#4a4e50', r: .6 }, slab = { c: '#d3d2cc', r: .7 }, wood = { c: '#8a6440', r: .7, finish: FINISH.slats, glow: .05 }, deck = { c: '#a9a59c', r: .9 }, rail = { c: '#9fb2b6', r: .06, m: .2 }, tar = { c: '#93928e', r: 1 }, beam = { c: '#dedcd5', r: .6, glow: .02 }, moss = { c: '#54692f', r: 1, finish: FINISH.meadow }, stone = { c: '#a19d95', r: .85, finish: FINISH.slabs }, dark = { c: '#2a2d2f', r: .5 }, black = { c: '#121314', r: .15 };
const skin = [{ c: '#8f8f82', r: .1, m: .3, glow: .2 }, { c: '#f0f1ec', r: .35, m: .15 }, { c: '#bcbfbb', r: .32, m: .35 }, { c: '#aeb1ae', r: .32, m: .4 }, { c: '#cfd0ca', r: .32, m: .3 }, { c: '#a2a6a3', r: .3, m: .4 }, { c: '#879194', r: .08, m: .5 }, { c: '#b5b5ac', r: .32, m: .35 }], inner = [{ c: '#8f7f5e', r: .1, m: .15, glow: .25 }, { c: '#56605f', r: .08, m: .4 }, { c: '#465050', r: .08, m: .4 }, { c: '#3a4343', r: .08, m: .4 }], hall = [{ c: '#6d6149', r: .1, m: .15, glow: .4 }, { c: '#4a4f4d', r: .1, m: .3 }];

export const at = { x: -744, y: 576, radius: 32 };

// the outline at a height: the square without what the scoops take; each corner says which side starts there
function plate(z) {
  const e = east(z), w = west(z); let q = [[0, 0, 'nw'], [LA, 0, 'sw'], [LA, LB, 'se'], [0, LB, 'ne']];
  for (const [side, inside] of [['east', ([a, b]) => a - (b - e) / 2], ['west', ([a, b]) => w + b / 2 - a]]) {
    const r = []; q.forEach((p, i) => { const n = q[(i + 1) % q.length], u = inside(p), v = inside(n), at = () => { const t = u / (u - v); return [p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]; }; if (u >= 0) r.push(p); if (u >= 0 && v < 0) r.push([...at(), side]); else if (u < 0 && v >= 0) r.push([...at(), p[2]]); }); q = r;
  }
  return q.filter((p, i) => { const n = q[(i + 1) % q.length]; return Math.hypot(n[0] - p[0], n[1] - p[1]) > .05; });
}
// how far c lies along the line from p to n, and the piece of an outline within d metres of its side j: all of it, its back edge, and what it has of the other sides
const onto = (p, n, c) => ((c[0] - p[0]) * (n[0] - p[0]) + (c[1] - p[1]) * (n[1] - p[1])) / Math.hypot(n[0] - p[0], n[1] - p[1]);
function strip(q, j, d) {
  const o = q.map((_, i) => q[(i + j) % q.length]), [p, n] = o, l = Math.hypot(n[0] - p[0], n[1] - p[1]), deep = (c) => ((n[0] - p[0]) * (c[1] - p[1]) - (n[1] - p[1]) * (c[0] - p[0])) / l, all = [], back = [], ends = [];
  o.forEach((c, i) => { const g = o[(i + 1) % o.length], u = deep(c), v = deep(g), cut = () => { const t = (d - u) / (v - u), k = [c[0] + (g[0] - c[0]) * t, c[1] + (g[1] - c[1]) * t]; back.push(k); return k; }, a = u <= d ? c : v < d ? cut() : null, b = v <= d ? g : u < d ? cut() : null; if (a) all.push(a); if (a && b && b !== g) all.push(b); if (a && b && i) ends.push([a, b]); });
  return { all, back: [back[1], back[0]], ends };
}
const body = (z) => plate(Math.max(z, OPEN * H + .01));      // the lowest storeys stand back behind the beams

export function build(s) {
  const F = new Front(s); tower(F); foot(F); street(s, F); F.done(); near(s, pt([8, 26]), 90, (d) => { const K = new Front(d); court(K); K.done(); });
  s.solid(body(0).map(pt), G + 45).solid(plate(52).map(pt), TOP); const c = pt([6, 25]); s.lamp(c[0], c[1], G, 5, { reach: 11, power: .8, glow: false });
  s.sparks([[P([1, 1], TOP + 2)], [P([18, 34], TOP + 2)]].flat(), { c: '#ff5a3c', size: .5, power: .6 });
}

function tower(F) {
  for (let i = 0; i < FLOORS; i++) {
    const h = i * H, z = G + h, t = z + H, q = body(h + H * .5), up = i < FLOORS - 1 ? body(h + H * 1.5) : [], sides = (l) => l.filter((p) => p[2] === 'east' || p[2] === 'west').map((p) => p[2]);
    q.forEach((p, j) => {
      const n = q[(j + 1) % q.length], side = p[2], f = frame(pt(p), pt(n)), cut = side === 'east' || side === 'west'; if (i < (LOW[side] || 0)) return;
      if (cut) {      // a balcony along the scoop: glass far back, a pale slab with wood below, a railing, upright fins of wood
        // everything in it is cut out of the plan of its own storey, so a floor, a ceiling or a fin ends where the straight sides do
        const D = 2.6, E = 4.6, R = D - .4, lid = t - .3, plan = q.map(pt), level = (d, z, st, face) => F.flat(strip(plan, j, d).all.map(([x, y]) => [x, y, z]), st, face);      // E: the storey above may reach out further
        F.rect(f, 0, z - .3, f.l, z, 0, slab); level(D, z, deck, true); level(E, z - .3, wood, false); if (!up.some((c) => c[2] === side)) { level(D, lid, wood, false); F.rect(f, 0, lid, f.l, t, 0, slab); }
        const r = strip(plan, j, R), [u0, u1] = r.back.map((c) => onto(pt(p), pt(n), c)), m = Math.max(1, Math.round((u1 - u0) / 3)), e = (u1 - u0) / m, room = (u, d) => u > u0 * d / R + .1 && u < f.l + (u1 - f.l) * d / R - .1;
        for (let k = 0; k < m; k++) { const u = u0 + k * e; F.rect(f, u, z, u + e, lid, -R, pick(inner, .28, i, k, side.length)); if (k % 2 && [.5, R].every((d) => room(u - .06, d) && room(u + .06, d))) F.block(f, u - .06, z, u + .06, lid, -R, -.5, wood, { top: false, under: false }); }
        F.block(f, .1, z + .06, f.l - .1, z + 1.1, -.12, -.05, rail, { back: true, under: false });
        // the straight sides end at the scoop in a pale edge, and have an inner face behind it
        const hall = inset(plan, .06), o = (j + 1) % q.length, edge = (c, g) => .06 / Math.abs(Math.sin(Math.atan2(g[1] - c[1], g[0] - c[0]) - f.a)), w0 = edge(plan[j], plan.at(j - 1)), w1 = edge(plan[o], plan[(o + 1) % q.length]); hall[j] = f(w0, z).slice(0, 2); hall[o] = f(f.l - w1, z).slice(0, 2);
        F.rect(f, 0, z, w0, t, 0, slab).rect(f, f.l - w1, z, f.l, t, 0, slab); for (const [c, g] of strip(hall, j, R).ends) F.quad([...g, z], [...c, z], [...c, t], [...g, t], slab);
      } else {      // a straight side: panels in columns that are shifted against each other, over a dark ground
        F.rect(f, 0, z, f.l, t, 0, back); const along = (c) => side === 'nw' ? c[0] : side === 'sw' ? c[1] : side === 'se' ? LA - c[0] : LB - c[1], from = along(p), w = 1.22, o = up.findIndex((c) => c[2] === side), above = o < 0 ? [0, 0] : [along(up[o]), along(up[(o + 1) % up.length])];
        for (let k = Math.ceil(from / w - .4); (k + 1) * w - from < f.l + .5; k++) { const r = rnd(i, k, side.charCodeAt(0) + side.charCodeAt(1) * 3), a = Math.max(0, k * w - from), b = Math.min(f.l, (k + 1) * w - from), y = k % 2 ? H * .42 : 0; if (b - a < .3) continue; if (r > .97) { F.rect(f, a, z + .1, b, t - .1, .06, dark); continue; } const d = r > .5 ? .1 : .17, l = z + y + .03, u = Math.min(TOP, from + a > above[0] - .1 && from + b < above[1] + .1 ? t + y : t) - .03; F.rect(f, a + .03, l, b - .03, u, d, i > FLOORS - 4 && side === 'nw' && k < 4 ? skin[6] : pick(skin, .1, i, k, side.length + side.charCodeAt(0))); if (a < .35) F.quad(f(a + .03, l, 0), f(a + .03, l, d), f(a + .03, u, d), f(a + .03, u, 0), skin[3]); if (b > f.l - .35) F.quad(f(b - .03, l, d), f(b - .03, l, 0), f(b - .03, u, 0), f(b - .03, u, d), skin[3]); }
      }
    });
    // where a storey reaches further out than the one below it, its underside shows; where it steps back, its roof
    if (i === OPEN) F.flat(q.map((p) => P(p, z - .3)), wood, false);
    if (up.length && sides(q).some((k) => !sides(up).includes(k))) F.flat(up.map((p) => P(p, t)), wood, false); if (up.length && sides(up).some((k) => !sides(q).includes(k))) F.flat(q.map((p) => P(p, t - .08)), deck);
  }
  const r = body(133), o = r.map(pt); F.flat(r.map((p) => P(p, TOP)), tar).parapet(o, TOP, TOP + 1.2, slab, back); o.forEach((p, i) => F.rect(frame(p, o[(i + 1) % o.length]), 0, TOP, Math.hypot(o[(i + 1) % o.length][0] - p[0], o[(i + 1) % o.length][1] - p[1]), TOP + 1.2, 0, r[i][2] === 'west' ? slab : skin[3]));
  F.prism([[7, 12], [17, 12], [22, 25], [12, 25]].map(pt), TOP, TOP + 3.2, skin[5], tar);
}
// The street: shops up the hill on the north-west and south-west, lobbies on Alberni Street, at the court and at the garden behind
const LOW = { nw: 2, sw: 2, se: 0, ne: 1, east: 1 }, NAMES = { nw: ['', 'MOSS', 'PAPER', 'TEA'], sw: ['BOWLS', 'KNIVES', '', 'LAMPS'], se: ['', 'CYCLES', ''], ne: ['MUSIC', '', 'FLOWERS'], east: ['', 'PIANO'] };
function street(s, F) {
  const q = body(0); q.forEach((p, i) => {
    const side = p[2], f = frame(pt(p), pt(q[(i + 1) % q.length])), top = G + LOW[side] * H - (side === 'east' ? .3 : 0); row(F, s, f, top, NAMES[side], { wall: side === 'se' ? stone : dark, bar: dark, sign: slab, ends: side === 'se' ? [5.5, 3.2] : 3.2, high: 3.1, id: side.charCodeAt(0) * 3, floor: side === 'east' ? yard(s) : null, deep: 2.6 });
  });
}

// slanted beams go on where the balconies end and come down along the street
function foot(F) {
  const q = body(0), N = 13; q.forEach((p, i) => p[2] in LOW || F.rect(frame(pt(p), pt(q[(i + 1) % q.length])), 0, 8, 1e-3 + Math.hypot(...[0, 1].map((k) => pt(q[(i + 1) % q.length])[k] - pt(p)[k])), G, 0, stone));
  const edge = (z, t) => { const e = east(z), l = Math.min(e < 0 ? 0 : e, LB), a1 = (LB - e) / 2, p = [0, l], r = [Math.max(0, a1), LB]; return [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]; }, z0 = OPEN * H;
  for (let k = 0; k <= N; k++) for (let j = 0; j < 4; j++) { const a = edge(z0 * j / 4, k / N), b = edge(z0 * (j + 1) / 4, k / N); F.s.rod(P(a, G - (j ? 0 : 2) + z0 * j / 4), P(b, G - .2 + z0 * (j + 1) / 4), .2, beam, 4); }
}

const YARD = [[.4, 25], [6, 35.6], [.4, 35.6]], yard = (s) => Math.max(...YARD.map(([a, b]) => s.terrain.ground(...pt([a, b])) + .22));

// the court: moss, wide steps to sit on, and a grand piano of our own
function court(F) {
  const tri = YARD, g = yard(F.s); F.flat(tri.map((p) => P(p, g)), stone); for (const p of [[[.6, 27.8], [1.55, 29.7], [1.55, 30], [.6, 30]], [[.6, 31], [1.9, 31], [1.9, 35.2], [.6, 35.2]]]) F.prism(p.map(pt), g, g + .18, moss);
  const x = [2.75, 34.3], prism = (p, a, b, st) => F.prism(p.map(([u, v]) => pt([x[0] + u, x[1] + v])), g + a, g + b, st, st, true); prism([[-.75, -.6], [.75, -.6], [.75, .3], [.2, 1], [-.35, 1.25], [-.75, 1.1]], .62, .98, black); prism([[-.75, -.85], [.75, -.85], [.75, -.6], [-.75, -.6]], .6, .74, slab); for (const [u, v] of [[-.6, -.4], [.6, -.4], [-.4, .9]]) prism([[u - .06, v - .06], [u + .06, v - .06], [u + .06, v + .06], [u - .06, v + .06]], 0, .62, black); prism([[-.4, -1.55], [.4, -1.55], [.4, -1.2], [-.4, -1.2]], .4, .5, black); prism([[-.3, -1.5], [.3, -1.5], [.3, -1.25], [-.3, -1.25]], 0, .4, black);
}
