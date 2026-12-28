// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The apartment tower at 1550 Alberni Street with two great scoops (2023, Kengo Kuma): a square tower of 43 storeys. One scoop takes
// away its west corner higher up, the other its east corner lower down, so that it looks pinched. The straight sides are a patchwork of
// aluminium and glass, inside the curves lie long balconies with wood, and at the foot slanted beams shelter an open court with moss.
// Source of the outline: OpenStreetMap contributors through Overture Maps (way 611334033, version 4). Height 133.1 m and 43 storeys: Skyscraper Center, Azure. The curves are measured by us on one open photo
// of August 2023 taken from the north-west (straight uprights, so heights are true to about 2 m), the far sides follow from the
// architect's "diagonally symmetrical" (Azure). The same photo (Henry Burrows, 11 August 2023, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Alberni_Skyscraper_in_Vancouver.jpg)
// shows how panels and balconies meet: no frame, the panels stop short of the curve on every storey, the floor goes on to a thin pale point, mesh screens stand beside it. It is newer than the 2016 laser scan. Estimated: panels, windows, balconies' depth,
// the court, the shops and lobbies, the fins, how far the panels stop short (measured by eye), night lighting.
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

const back = { c: '#4a4e50', r: .6 }, slab = { c: '#d3d2cc', r: .7 }, wood = { c: '#8a6440', r: .7, finish: FINISH.slats }, under = { c: '#9a8465', r: .7, finish: FINISH.strips, run: Math.atan2(A[1] + 2 * B[1], A[0] + 2 * B[0]) }, mesh = { c: '#99958b', r: .5, m: .2 }, deck = { c: '#a9a59c', r: .9 }, rail = { c: '#9fb2b6', r: .06, m: .2 }, tar = { c: '#93928e', r: 1 }, beam = { c: '#dedcd5', r: .6, glow: .02 }, moss = { c: '#54692f', r: 1, finish: FINISH.meadow }, stone = { c: '#a19d95', r: .85, finish: FINISH.slabs }, dark = { c: '#2a2d2f', r: .5 }, footing = { c: '#4b4a49', r: .35 }, black = { c: '#121314', r: .15 };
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
// how far c lies along the line from p to n, and how deep behind it
const onto = (p, n, c) => ((c[0] - p[0]) * (n[0] - p[0]) + (c[1] - p[1]) * (n[1] - p[1])) / Math.hypot(n[0] - p[0], n[1] - p[1]), behind = (p, n, c) => ((n[0] - p[0]) * (c[1] - p[1]) - (n[1] - p[1]) * (c[0] - p[0])) / Math.hypot(n[0] - p[0], n[1] - p[1]);
// the piece of an outline that lies between two depths behind its side j: all of it, the ends of its back edge, and what it has of the other sides
function strip(q, j, from, to) {
  const p = q[j], n = q[(j + 1) % q.length], cut = (l, d, k) => l.flatMap((c, i) => { const g = l[(i + 1) % l.length], u = (behind(p, n, c) - d) * k, v = (behind(p, n, g) - d) * k, t = u / (u - v); return [...(u <= 1e-6 ? [c] : []), ...(u < -1e-6 && v > 1e-6 || u > 1e-6 && v < -1e-6 ? [[c[0] + (g[0] - c[0]) * t, c[1] + (g[1] - c[1]) * t]] : [])]; });
  const near = cut(q.map((_, i) => q[(i + j) % q.length]), to, 1), back = near.filter((c) => behind(p, n, c) > to - 1e-6), i = near.indexOf(back[0]);
  return { all: from ? cut(near, from, -1) : near, back: [back.at(-1), back[0]], ends: [near.slice(1, i + 1), [...near.slice(i + 1), p]] };
}
const curved = (side) => side === 'east' || side === 'west', SHORT = .85, short = (l) => Math.min(SHORT, l * .2);      // the panels stop this far from the scoop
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
      const n = q[(j + 1) % q.length], side = p[2], f = frame(pt(p), pt(n)), cut = curved(side); if (i < (LOW[side] || 0)) return;
      if (cut) {      // a balcony along the scoop: glass far back, a pale slab with wood below, a railing, upright fins of wood
        // everything in it is cut out of the plan of its own storey, so a floor, a ceiling or a fin ends where the straight sides do
        const E = 4.6, D = 2.6, R = 2.2, T = 1.2, plan = q.map(pt), [a, c] = [plan[j], plan[(j + 1) % q.length]], EDGE = i > (LOW[side] || 0) ? .06 : .3, thick = (d) => EDGE + (.3 - EDGE) * Math.min(1, d / T);
        const level = (from, to, z, st, face) => F.flat(strip(plan, j, from, to).all.map(([x, y]) => [x, y, z(behind(a, c, [x, y]))]), st, face), floor = (z, deep) => { level(0, T, (d) => z - thick(d), under, false); level(T, deep, () => z - .3, under, false); F.rect(f, 0, z - EDGE, f.l, z, 0, slab); };
        floor(z, E); level(0, D, () => z, deck, true); if (!up.some((c) => c[2] === side)) floor(t, D);      // E: the storey above may reach out further
        const r = strip(plan, j, 0, R), [u0, u1] = r.back.map((g) => onto(a, c, g)), m = Math.max(1, Math.round((u1 - u0) / 3)), e = (u1 - u0) / m, room = (u, d) => u > u0 * d / R + .1 && u < f.l + (u1 - f.l) * d / R - .1;
        const next = up.findIndex((g) => g[2] === side), back = next < 0 ? 0 : Math.max(0, behind(a, c, pt(up[next]))), near = T + back + .02, glow = (x, y) => behind(a, c, [x, y]) > R - .05 ? .05 : 0, panes = Array.from({ length: m }, (_, k) => pick(inner, .28, i, k, side.length));      // light from a lit room falls on the ceiling and the fins outside it, less and less further out
        for (let k = 0; k < m; k++) {
          const u = u0 + k * e, pane = panes[k]; F.rect(f, u, z, u + e, t, -R, pane); if (pane === inner[0] && R - near > .3) { const at = (v, d) => f(Math.min(Math.max(v, u0 * d / R + .1), f.l + (u1 - f.l) * d / R - .1), t - .315, -d); F.quad(at(u, R), at(u + e, R), at(u + e, near), at(u, near), { ...under, glow }); }
          if (k % 2 && [T, R].every((d) => room(u - .06, d) && room(u + .06, d))) {      // a fin goes up to the ceiling, also where that slopes; where the storey above steps back, one sees its top
            const st = panes[k - 1] === inner[0] || pane === inner[0] ? { ...wood, glow } : wood, l = u - .06, r = u + .06, edge = next < 0 ? EDGE : .06, high = (d) => t - .3 + (.3 - edge) * (1 - Math.min(1, Math.max(0, d - back) / T)), cuts = [R, ...[back + T, back].filter((d) => d > T + .01 && d < R - .01), T];
            for (let n = 1; n < cuts.length; n++) { const [d, e] = [cuts[n - 1], cuts[n]]; F.quad(f(r, z, -e), f(r, z, -d), f(r, high(d), -d), f(r, high(e), -e), st).quad(f(l, z, -d), f(l, z, -e), f(l, high(e), -e), f(l, high(d), -d), st); if ((d + e) / 2 < back) F.quad(f(l, high(e), -e), f(r, high(e), -e), f(r, high(d), -d), f(l, high(d), -d), st); }
            F.quad(f(l, z, -T), f(r, z, -T), f(r, high(T), -T), f(l, high(T), -T), st);
          }
        }
        F.block(f, .1, z + .06, f.l - .1, z + 1.1, -.12, -.05, rail, { back: true, under: false });
        // the inner faces of the straight sides, from where their panels stop
        const hall = strip(inset(plan, .06), j, 0, R - .06).ends, [first, last] = [(j + 1) % q.length, (j + q.length - 1) % q.length].map((k) => frame(plan[k], plan[(k + 1) % q.length])), s0 = short(first.l), s1 = short(last.l); hall[0][0] = first(s0, 0, -.06).slice(0, 2); hall[1][hall[1].length - 1] = last(last.l - s1, 0, -.06).slice(0, 2);
        for (const l of hall) l.slice(1).forEach((g, k) => F.quad([...g, z], [...l[k], z], [...l[k], t], [...g, t], slab));
        const lower = i > (LOW[side] || 0) ? body(h - H * .5) : [], o = lower.findIndex((g) => g[2] === side), sideA = n[2], sideB = q.at(j - 1)[2], c0 = plan[(j + 1) % q.length], c1 = plan[(j + 2) % q.length], c2 = plan.at(j - 1);
        for (const [w, u, v, s] of [[first, 0, s0, s0], [last, last.l, last.l - s1, s1]]) { const under = z - thick(behind(a, c, w(v, 0))), q = [w(u, z - EDGE), w(v, under), w(v, z), w(u, z)]; if (i !== LOW[w === first ? sideA : sideB]) F.quad(...(u ? q.reverse() : q), slab);
          if (o >= 0) {      // where this storey reaches further out than the one below, the end of the floor shows as far as the panels down there
            const g = pt(lower[(o + (w === first ? 1 : 0)) % lower.length]), e = pt(lower[(o + (w === first ? 2 : lower.length - 1)) % lower.length]), k = onto(...(w === first ? [c0, c1] : [c2, a]), g) + (u ? -1 : 1) * short(Math.hypot(e[0] - g[0], e[1] - g[1])), deep = (x) => behind(a, c, w(x, 0)), x = u + (v - u) * T / deep(v), stops = [v, ...((x - v) * (x - k) < 0 ? [x] : []), k];
            if ((k - v) * (v - u) > .01) stops.slice(1).forEach((m, i) => { const l = stops[i], q = [w(l, z - thick(deep(l))), w(m, z - thick(deep(m))), w(m, z), w(l, z)]; F.quad(...(u ? q.reverse() : q), slab); });
          }
          F.block(w, Math.min(u, v), z + .075, Math.max(u, v), z + 1.085, -.12, -.05, rail, { back: true, under: false }).quad(...(u ? [w(v, z, 0), w(v, z, -.06), w(v, t, -.06), w(v, t, 0)] : [w(v, z, -.06), w(v, z, 0), w(v, t, 0), w(v, t, -.06)]), slab); }
      } else {      // a straight side: panels in columns that are shifted against each other, over a dark ground
        // the panels hang down over the storey below and reach up into the next one, where the column is as wide in both; beside a balcony stand screens of mesh
        const along = (c) => side === 'nw' ? c[0] : side === 'sw' ? c[1] : side === 'se' ? LA - c[0] : LB - c[1], span = (q, i) => { const o = q.findIndex((c) => c[2] === side); if (o < 0) return [0, 0]; const [a, b] = [along(q[o]), along(q[(o + 1) % q.length])], s = short(b - a), open = (c) => curved(c) && i >= (LOW[c] || 0); return [open(q.at(o - 1)[2]) ? a + s : a, open(q[(o + 1) % q.length][2]) ? b - s : b]; };
        const from = along(p), [lo, hi] = span(q, i).map((v) => v - from), above = span(up, i + 1), below = i > LOW[side] ? span(body(h - H * .5), i - 1) : [0, 0], w = 1.22, over = ([u, v], a, b, k) => from + a > u - .1 && from + b < v + .1 && Math.max(u, k * w) > from + lo - .1 && Math.min(v, (k + 1) * w) < from + hi + .1, ends = [curved(q.at(j - 1)[2]), curved(n[2])]; F.rect(f, lo, i === LOW[side] ? z - .1 : z, hi, t, -.016, back); if (i === LOW[side]) { const m = [q.at(j - 1)[2], n[2]].map((c) => LOW[c] === i ? .02 : 0); F.quad(f(lo, z - .1, 0), f(hi, z - .1, 0), f(hi - m[1], z - .1, -.02), f(lo + m[0], z - .1, -.02), back); } if (i < (LOW[n[2]] || 0)) F.quad(f(f.l, z, -.016), f(f.l, z, 0), f(f.l, t, 0), f(f.l, t, -.016), back);      // a hair behind the ends of the floors, and down behind the top of the storefronts, where the joint has a floor
        for (let k = Math.ceil((from + lo) / w - .8); k * w - from < hi - .3; k++) {
          const r = rnd(i, k, side.charCodeAt(0) + side.charCodeAt(1) * 3), a = Math.max(lo, k * w - from), b = Math.min(hi, (k + 1) * w - from), y = k % 2 ? H * .42 : 0; if (b - a < .3) continue; if (r > .97) { F.rect(f, a, z + .1, b, t - .1, .06, dark); continue; }
          const d = r > .5 ? .1 : .17, l = z + (over(below, a, b, k) ? y : 0) + .03, u = Math.min(TOP, over(above, a, b, k) ? t + y : t) - .03, screen = (ends[0] && a < lo + 1.3 || ends[1] && b > hi - 1.3) && rnd(i, k, 5) < .8;
          F.rect(f, a + .03, l, b - .03, u, d, screen ? mesh : i > FLOORS - 4 && side === 'nw' && k < 4 ? skin[6] : pick(skin, .1, i, k, side.length + side.charCodeAt(0)));
          if (!over(above, a, b, k)) F.quad(f(a + .03, u, d), f(b - .03, u, d), f(b - .03, u, 0), f(a + .03, u, 0), skin[3]); if (!over(below, a, b, k)) F.quad(f(a + .03, l, 0), f(b - .03, l, 0), f(b - .03, l, d), f(a + .03, l, d), skin[3]);
          if (a < lo + .35) F.quad(f(a + .03, l, 0), f(a + .03, l, d), f(a + .03, u, d), f(a + .03, u, 0), skin[3]); if (b > hi - .35) F.quad(f(b - .03, l, d), f(b - .03, l, 0), f(b - .03, u, 0), f(b - .03, u, d), skin[3]);
        }
      }
    });
    // where a storey reaches further out than the one below it, its underside shows; where it steps back, its roof. Both lie inside the floor between them
    if (up.length && sides(q).some((k) => !sides(up).includes(k))) { F.flat(up.map((p) => P(p, t - .03)), under, false); up.forEach((p, k) => { const f = frame(pt(p), pt(up[(k + 1) % up.length])); if (q.some((c, m) => curved(c[2]) && !sides(up).includes(c[2]) && [q.at(m - 1)[2], q[(m + 1) % q.length][2]].includes(p[2]))) F.rect(f, 0, t - .03, f.l, t, 0, back); }); } if (up.length && sides(up).some((k) => !sides(q).includes(k))) F.flat(q.map((p) => P(p, t - .05)), deck);
  }
  const r = body(133), o = r.map(pt); F.roof(r.map((p) => P(p, TOP)), tar).parapet(o, TOP, TOP + 1.2, slab, back); o.forEach((p, i) => F.rect(frame(p, o[(i + 1) % o.length]), 0, TOP, Math.hypot(o[(i + 1) % o.length][0] - p[0], o[(i + 1) % o.length][1] - p[1]), TOP + 1.2, 0, r[i][2] === 'west' ? slab : skin[3]));
  F.box([[7, 12], [17, 12], [22, 25], [12, 25]].map(pt), TOP, TOP + 3.2, skin[5], tar);
}
// The street: shops up the hill on the north-west and south-west, lobbies on Alberni Street, at the court and at the garden behind
const LOW = { nw: 2, sw: 2, se: 0, ne: 1, east: 1 }, NAMES = { nw: ['', 'MOSS', 'PAPER', 'TEA'], sw: ['BOWLS', 'KNIVES', '', 'LAMPS'], se: ['', 'CYCLES', ''], ne: ['MUSIC', '', 'FLOWERS'], east: ['', 'PIANO'] };
function street(s, F) {
  const q = body(0); q.forEach((p, i) => {
    const side = p[2], f = frame(pt(p), pt(q[(i + 1) % q.length])), top = G + LOW[side] * H - (side === 'east' ? .3 : 0), names = NAMES[side], ends = side === 'se' ? [5.5, 3.2] : [3.2, 3.2], gap = .7, floor = side === 'east' ? yard(s) : null;
    row(F, s, f, top, names, { wall: side === 'se' ? stone : dark, bar: dark, sign: slab, ends, gap, high: 3.1, id: side.charCodeAt(0) * 3, floor, deep: 2.6 });
    // where the land falls away below a storefront, a foundation behind its foot goes down into it, from 70 cm below the floor
    const e = (f.l - ends[0] - ends[1] + gap) / names.length, high = names.map((_, k) => (floor ?? Math.max(...[0, e - gap].map((g) => s.height(f(ends[0] + k * e + g, 0, .7).slice(0, 2))))) - .7);
    for (let u = 0; u < f.l; u += 1) { const v = Math.min(u + 1, f.l), low = Math.min(...[u, v].flatMap((g) => [.3, 0, -.5].map((d) => s.terrain.ground(...f(g, 0, d))))) - .5; const top = high[Math.min(names.length - 1, Math.max(0, Math.floor((u + .5 - ends[0]) / e)))]; F.rect(f, u, low, v, top, -.02, footing); for (const g of [u, v]) if ((!g || g === f.l) && top > low) F.quad(f(g, low, -.02), f(g, low, 0), f(g, top, 0), f(g, top, -.02), footing); }
  });
}

// slanted beams go on where the balconies end and come down along the street
function foot(F) {
  const q = body(0), N = 13; q.forEach((p, i) => p[2] in LOW || F.rect(frame(pt(p), pt(q[(i + 1) % q.length])), 0, 8, 1e-3 + Math.hypot(...[0, 1].map((k) => pt(q[(i + 1) % q.length])[k] - pt(p)[k])), G, 0, stone));
  const edge = (z, t) => { const e = east(z), l = Math.min(e < 0 ? 0 : e, LB), a1 = (LB - e) / 2, p = [0, l], r = [Math.max(0, a1), LB]; return [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]; }, z0 = OPEN * H;
  // each beam is one square skin over its bends: every corner runs on to the plane halfway between two pieces, so they meet there
  for (let k = 0; k <= N; k++) {
    const q = [[0, -2], [1, 0], [2, 0], [3, 0], [4, -.2]].map(([j, dz]) => P(edge(z0 * j / 4, k / N), G + dz + z0 * j / 4)), way = q.slice(1).map((p, i) => p.map((v, m) => v - q[i][m])).map((v) => v.map((n) => n / Math.hypot(...v))), dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const rows = [[[.2, 0], [0, .2], [-.2, 0], [0, -.2]].map(([x, y]) => [q[0][0] + x, q[0][1] + y, q[0][2]])]; way.forEach((e, i) => { const n = e.map((v, m) => v + (way[i + 1] || e)[m]); rows.push(rows[i].map((c) => { const t = dot(q[i + 1].map((v, m) => v - c[m]), n) / dot(e, n); return c.map((v, m) => v + e[m] * t); })); });
    F.s.kit.loft(rows.map((l) => l.map(([x, y, z]) => [x, z, -y])), beam, { closed: true }).parts.at(-1).userData.thick = .4; F.flat(rows[4], beam); F.s.foot(rows[0].map(([x, y]) => [x, y]), G - 2);
  }
}

const YARD = [[.4, 25], [6, 35.6], [.4, 35.6]], yard = (s) => Math.max(...YARD.map(([a, b]) => s.terrain.ground(...pt([a, b])) + .22));

// the court: moss, wide steps to sit on, and a grand piano of our own
function court(F) {
  const { s } = F, g = yard(s) - .02, land = (p) => s.height(pt(p));      // the thresholds of the doors lie a little higher
  F.flat(YARD.map((p) => P(p, g)), stone); s.floors.push({ poly: YARD.map(pt), z: g, up: .1 });
  // The grass along Alberni Street dips in front of the stone, .6 m and more at the north-west end, and is as high as the stone at the south-east one. The sides are closed down into the
  // ground and stop whoever comes from below: one gets in where the step is low, near the slanted beams. How one really gets in is not known: estimated
  for (const l of [[YARD[2], YARD[0]], [YARD[1], YARD[2]]]) { const f = frame(...l.map(pt)); F.rect(f, 0, Math.min(...[0, .25, .5, .75, 1].map((k) => land([0, 1].map((m) => l[0][m] + (l[1][m] - l[0][m]) * k)))) - .5, f.l, g, 0, stone); s.solid(l.map(pt), g, false); }
  for (const p of [[[.6, 27.8], [1.55, 29.7], [1.55, 30], [.6, 30]], [[.6, 31], [1.9, 31], [1.9, 35.2], [.6, 35.2]]]) { F.prism(p.map(pt), g, g + .18, moss); s.floors.push({ poly: p.map(pt), z: g + .18, up: .1 }); }
  // Stool, keys and piano stop one as a single block without a gap for a wheel. It reaches higher than anybody hops, so nobody lands on it and gets caught at its edge
  s.solid([[2.35, 32.75], [3.15, 32.75], [3.5, 33.45], [3.5, 34.6], [2.95, 35.3], [2.4, 35.55], [2, 35.4], [2, 33.45]].map(pt), g + 2.7);
  const x = [2.75, 34.3], prism = (p, a, b, st) => { const q = p.map(([u, v]) => pt([x[0] + u, x[1] + v])); F.prism(q, g + a, g + b, st, st, true); };
  prism([[-.75, -.6], [.75, -.6], [.75, .3], [.2, 1], [-.35, 1.25], [-.75, 1.1]], .62, .98, black); prism([[-.75, -.85], [.75, -.85], [.75, -.6], [-.75, -.6]], .6, .74, slab); for (const [u, v] of [[-.6, -.4], [.6, -.4], [-.4, .9]]) prism([[u - .06, v - .06], [u + .06, v - .06], [u + .06, v + .06], [u - .06, v + .06]], 0, .62, black); prism([[-.4, -1.55], [.4, -1.55], [.4, -1.2], [-.4, -1.2]], .4, .5, black); prism([[-.3, -1.5], [.3, -1.5], [.3, -1.25], [-.3, -1.25]], 0, .4, black);
}
