// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Waterfront Station (1914), 601 West Cordova Street: a long front of dark red brick with fourteen white columns, now the hall
// above the SkyTrain, the SeaBus and the commuter train. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan (2016): every roof and parapet, 13.2 m (street) to 37.5 m above sea level. Outline:
// OpenStreetMap, 2026-12. From the ground floor plan of 1914: ten columns between two pavilions with two each, five bays in either
// wing. From photos of 2005, 2015 and 2025: brick, white bands and cornices, round-arched windows below and pairs above, the
// balustrade, the row of small ornaments on the wings, dark awnings over the doors. From photos of 2005 and 2025: doors in the arches, green blinds, red umbrellas, flower baskets, lamps with five globes. From the City's heritage statement: seven gabled
// bays with arched windows at the back. Estimated: heights of windows and bands between the street and the roof, the back and
// the insides of the roof. No names on it. The hall over the tracks behind it: outline and roof are measured, its walls estimated.
// Its inside is in rooms/waterfront-station.js. What closes the station from afar is the part named `shut waterfront-station`.
import { FINISH, Site } from '../../../src/world/site.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { ANNEX, DOOR, EAST, FLOOR, HEAD, SILL, THROUGH, TOP as LID, back as rearLine } from '../rooms/parts/waterfront-station-plan.js';

const brick = { c: '#713f33', r: .9, finish: FINISH.brick }, trim = { c: '#dcd8cc', r: .8, glow: (x, y, z) => z > 15 && z < 27 ? .035 : 0 }, stone = { c: '#cfcabd', r: .85 }, leaf = { c: '#c9c3b2', r: .7 }, green = { c: '#6f8a7c', r: .7 }, tar = { c: '#6c625b', r: .95 }, gravel = { c: '#8d8a83', r: .95 }, black = { c: '#25272a', r: .8 }, cloth = { c: '#1a2f25', r: .9 }, red = { c: '#a5232c', r: .9 }, plank = { c: '#7a5a3c', r: .8 }, paving = { c: '#b7b2a6', r: .85, finish: FINISH.slabs }, lens = { c: '#fff1d6', r: .3, glow: 1 }, iron = { c: '#33373a', r: .5, m: .4 };
const panes = [{ c: '#6a5a3e', r: .12, m: .3, glow: .8 }, { c: '#262d31', r: .1, m: .4 }, { c: '#2f383c', r: .1, m: .4 }, { c: '#3b4244', r: .15, m: .3 }];
const A = [619.0, 155.4], B = [702.1, 72.4], G = 13.2, L = 117.45;
const W0 = 24.9, W1 = 37.4, E0 = 81, E1 = 93.9;                      // the two pavilions along the front

export const at = { x: 668, y: 122, radius: 75 };

export function build(s) {
  const shut = new Site(s.terrain), V = new Front(shut), F = new Front(s), front = frame(A, B), P = (u, t) => { const [x, y] = front(u, 0, -t); return [x, y]; }, wall = (a, b) => frame(P(...a), P(...b));        // t: metres back from the street wall of the wings
  const land = (x, y) => s.height([x, y]), win = (f, u, z, w, h, id, { frameW = .16, d = 0, cols = 2, rows = 2, lit = .3 } = {}) => { F.rect(f, u - w / 2, z, u + w / 2, z + h, d + .03, pick(panes, lit, id, Math.round(u * 10), Math.round(z))); F.bars(f, [u - w / 2, z, u + w / 2, z + h], cols, rows, d + .03, .06, leaf); if (frameW) { F.bar(f, u - w / 2 - frameW, z, u - w / 2, z + h, d, d + .14, trim); F.bar(f, u + w / 2, z, u + w / 2 + frameW, z + h, d, d + .14, trim); F.block(f, u - w / 2 - frameW, z + h, u + w / 2 + frameW, z + h + frameW * 1.4, d, d + .2, trim); } F.block(f, u - w / 2 - .2, z - .22, u + w / 2 + .2, z, d, d + .24, trim); };
  const belt = [[0, 23.75], [.14, 23.75], [.14, 24.35], [.3, 24.45], [.3, 24.6], [0, 24.75]], mid = [[0, 25.9], [.25, 26.05], [.75, 26.45], [.75, 26.75], [.1, 27.0], [0, 27.0]], high = [[0, 29.3], [.2, 29.4], [.6, 29.75], [.6, 30.0], [.1, 30.15], [0, 30.15]];
  // one bay of a wing: a round-arched opening, a pair of windows, a second pair below the cornice
  const bay = (f, u0, u1, id, foot, out = false) => {
    const m = (u0 + u1) / 2, z = G, open = foot > G - 1 || out, way = out || open && Math.round(u0 / (u1 - u0)) % 2 === 1, low = out ? FLOOR : way ? land(...f(m, 0, .8)) : z + .55, spring = z + 4.3;
    F.arch(f, u0, z + .1, u1, z + 7, [m - 1.35, low, m + 1.35, spring], .5, { wall: brick, side: trim, pane: open ? null : pick(panes, .6, id, u0 | 0) });
    if (open) { for (let i = 0; i < 12; i++) { const p = [i, i + 1].map((k) => { const a = Math.PI * (1 - k / 12); return f(m + Math.cos(a) * 1.35, spring + Math.sin(a) * 1.35, -.5); }); (out ? V : F).tri(f(m, spring, -.5), p[1], p[0], panes[1]); } for (const e of [-.68, 0, .68]) F.bar(f, m + e - .04, spring, m + e + .04, spring + (e ? 1.15 : 1.33), -.5, -.4, leaf); room(out ? V : F, out ? shut : s, f, m - 1.4, m + 1.4, low, spring + .04, { kind: 'shop', id: u0 * 3 + id | 0, d: -.42, deep: 2.2, doors: way ? [m - 1.13] : [], bar: leaf, land, rail: way ? 2.6 : 1.9 }); F.block(f, m - 1.35, spring - .08, m + 1.35, spring + .08, -.5, -.3, leaf); } else F.bars(f, [m - 1.35, z + .55, m + 1.35, spring], 3, 2, -.5, .12, leaf, .12);
    const n = 12; for (let i = 0; i < n; i++) { const p = [i, i + 1].map((k) => { const a = Math.PI * (1 - k / n); return [m + Math.cos(a) * 1.35, z + 4.3 + Math.sin(a) * 1.35, m + Math.cos(a) * 1.75, z + 4.3 + Math.sin(a) * 1.75]; }); F.quad(f(p[0][0], p[0][1], .12), f(p[1][0], p[1][1], .12), f(p[1][2], p[1][3], .12), f(p[0][2], p[0][3], .12), trim); F.quad(f(p[0][2], p[0][3], .12), f(p[1][2], p[1][3], .12), f(p[1][2], p[1][3], 0), f(p[0][2], p[0][3], 0), trim); }
    F.block(f, m - .2, z + 5.6, m + .2, z + 6.25, 0, .22, trim); for (const e of [-1, 1]) F.block(f, m + e * 1.6 - .3, z + 4.1, m + e * 1.6 + .3, z + 4.35, 0, .18, trim);
    F.rect(f, u0, z + 7, u1, 30.2, 0, brick); F.block(f, m - .75, z + 6.55, m + .75, z + 6.85, 0, .06, trim); for (const e of [-.72, .72]) { win(f, m + e, z + 7.5, 1.05, 2.5, id, { frameW: 0 }); win(f, m + e, 27.55, 1.0, 1.55, id + 9, { frameW: 0 }); F.block(f, m + e - .62, 29.1, m + e + .62, 29.3, 0, .1, trim); }
    for (const [a, b] of way ? [[u0, m - 1.35], [m + 1.35, u1]] : [[u0, u1]]) F.rect(f, a, foot, b, z + .1, 0, stone).block(f, a, z + .1, b, z + .5, 0, .12, trim); F.block(f, m - .7, 25.05, m + .7, 25.45, 0, .06, trim);
  };
  // the parapet of a wing with its row of small upright ornaments
  const crest = (f, u0, u1) => { F.block(f, u0, 30.15, u1, 30.75, -.35, .05, trim, { back: true }); for (let u = u0 + .6; u < u1 - .3; u += 1.32) { F.shape(f, [[u - .3, 30.75], [u + .3, 30.75], [u + .24, 31.05], [u, 31.25], [u - .24, 31.05]], -.3, 0, trim); F.block(f, u + .3, 30.75, u + 1.02, 30.88, -.25, -.05, trim); } };
  const wing = (u0, u1, n, ends) => {
    const f = wall([u0, 0], [u1, 0]), w = f.l / n; for (let i = 0; i < n; i++) bay(f, i * w, i * w + w, u0 | 0, G - .5);
    const o = ends.map(([a, b]) => wall(a, b)); o.forEach((g, k) => { const m = Math.round(g.l / 5), v = g.l / m; for (let i = 0; i < m; i++) bay(g, i * v, i * v + v, 40 + k + u0, G - 6, u0 > 50 && i === 2); crest(g, 0, g.l); }); crest(f, 0, f.l);
  };
  const west = [P(0, 20.6), P(0, 0), P(W0, 0)], east = [P(E1, 0), P(L, 0), P(L, 20.9)];
  wing(0, W0, 5, [[[0, 20.6], [0, 0]]]); wing(E1, L, 5, [[[L, 0], [L, 20.9]]]); for (const p of [belt, mid, high]) { F.cornice(west, p, trim, { closed: false }); F.cornice(east, p, trim, { closed: false }); }

  // the columns: a tapering shaft with a round base and two scrolls on each side
  const TOP = 24.2, column = (u, t) => { const [x, y] = P(u, t), a = front.a, k = s.kit, g = Math.min(G, s.terrain.ground(x, y) + .1); k.box(1.7, .9, 1.7, stone, x, g - .2, -y, 0, a, 0); k.cyl(.78, .8, .35, 18, trim, x, g + .42, -y); k.cyl(.55, .68, TOP - g - 1.35, 18, trim, x, (g + .6 + TOP - .75) / 2, -y); k.box(1.5, .28, 1.35, trim, x, TOP - .14, -y, 0, a, 0); k.box(1.3, .42, 1.1, trim, x, TOP - .5, -y, 0, a, 0);
    for (const e of [-.62, .62]) for (const d of [-.55, .55]) { const [p, q] = P(u + e, t + d); k.cyl(.27, .27, .16, 10, trim, p, TOP - .6, -q, Math.PI / 2, a, 0); } s.solid([[-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]].map(([i, j]) => P(u + i, t + j)), TOP); };
  // a white entablature carried by columns, a brick storey above it, a cornice and a parapet
  const upper = (line, n, id, top, rail) => {
    F.cornice(line, [[0, TOP], [0, 25.0], [.12, 25.05], [.12, 25.9], [.3, 26.05], [.8, 26.45], [.8, 26.8], [.1, 27.05], [0, 27.05]], trim, { closed: false }); F.cornice(line, [[0, 29.95], [.15, 30.0], [.3, 30.35], [.95, 30.75], [.95, 31.15], [.1, 31.4], [0, 31.4]], trim, { closed: false });
    for (let i = 0; i < line.length - 1; i++) { const f = frame(line[i], line[i + 1]); F.rect(f, 0, 27, f.l, 30, 0, brick); for (let u = .25; u < f.l - .2; u += .62) F.block(f, u, 30.05, u + .28, 30.33, .1, .5, trim, { top: false }); if (rail) { F.block(f, 0, 31.4, f.l, 31.75, -.4, 0, trim, { back: true }); F.block(f, 0, top - .25, f.l, top, -.45, .05, trim, { back: true }); } else F.block(f, 0, 31.4, f.l, top, -.5, -.05, trim, { back: true }).block(f, 0, top, f.l, top + .18, -.55, .12, trim); }
  };
  // the lit hall behind the columns: tall windows, and doors in the middle three bays
  const N = 10, gap = (E0 - W1) / (N + 1), concourse = (f) => {
    const head = G + 6, bays = Array.from({ length: N + 1 }, (_, i) => ({ m: (i + .5) * gap, door: i >= 4 && i <= 6 })); let u = 0; const base = (a, b) => F.block(f, a, G - 1.6, b, G + .7, 0, .12, trim);
    for (const { m, door } of bays) { const w = door ? 1.3 : 1, z = door ? FLOOR : G + .9; F.hole(f, m - gap / 2, G - 1.6, m + gap / 2, G + 7.2, [m - w, z, m + w, head], .35, { wall: brick, side: trim }); for (const e of [-1, 1]) F.bar(f, m + e * (w + .09) - .09, z, m + e * (w + .09) + .09, head, 0, .16, trim); F.block(f, m - w - .3, head, m + w + .3, head + .3, 0, .24, trim); if (door) { base(u, m - w); u = m + w; } for (const h of door ? [3.7, 4.8] : [G + 3.6 - z, G + 4.8 - z]) F.bar(f, m - w, z + h - .04, m + w, z + h + .04, -.34, -.2, leaf); for (const e of [-w / 3, w / 3]) F.bar(f, m + e - .03, z + (door ? 2.7 : 0), m + e + .03, head, -.34, -.22, leaf); }
    base(u, f.l); for (const [a, b] of [[0, 4], [4, 7], [7, 11]]) room(V, shut, f, a * gap + .8, b * gap - .8, G, head + .05, { id: 200 + a, d: -.4, deep: 5.5, bay: 60, bar: leaf, land, rail: 20, doors: a === 4 ? [4, 5, 6].map((i) => (i + .5) * gap - 1.13) : [] });
  };
  // a round dark blind over a door
  const barrel = (f, u) => { const n = 7, w = 1.6, R = 2.6, p = Array.from({ length: n + 1 }, (_, k) => [Math.sin(k / n * Math.PI / 2) * 1.35, Math.cos(k / n * Math.PI / 2) * R]), z = G + 2.95; for (let k = 0; k < n; k++) for (const [o, st] of [[0, cloth], [.05, cloth]]) { const [y0, x0] = p[k].map((v) => v - o), [y1, x1] = p[k + 1].map((v) => v - o), q = [f(u - w + o, z + y0, x0), f(u + w - o, z + y0, x0), f(u + w - o, z + y1, x1), f(u - w + o, z + y1, x1)]; F.quad(...(o ? q.reverse() : q), st); for (const e of [-1, 1]) { const c = f(u + e * (w - o), z - o, 0), a = f(u + e * (w - o), z + y0, x0), b = f(u + e * (w - o), z + y1, x1); (e > 0) !== !!o ? F.tri(c, b, a, st) : F.tri(c, a, b, st); } } F.block(f, u - w, z - .3, u + w, z + .01, R - .06, R, cloth, { back: true }); };
  // the long middle
  const D = -2.7, back = 1.0, hall = wall([W1, back], [E0, back]), over = wall([W1, D], [E0, D]); for (let i = 1; i <= N; i++) column(W1 + i * gap, D + .85);
  upper([P(W1, D), P(E0, D)], N + 1, 3, 33.0, true); F.rect(hall, 0, G + 7.2, hall.l, TOP + .6, 0, brick); concourse(hall); F.block(hall, 0, G + 7.2, hall.l, G + 7.6, 0, .12, trim); F.flat([[W1, D], [E0, D], [E0, back], [W1, back]].map((q) => [...P(...q), TOP]), leaf, false);
  for (let i = 0; i <= N; i++) {
    const u = (i + .5) * gap, doors = i >= 4 && i <= 6; win(hall, u, G + 8.2, 1.9, 1.9, i + 20, { cols: 3, rows: 1, lit: .5 }); win(over, u, 27.45, 1.35, 2.05, i + 40, { frameW: .3, cols: 1 });
    if (i < N) { const q = u + gap / 2; for (let k = 0; k < 9; k++) F.bar(over, q - 1.05 + k * .262 - .07, 31.75, q - 1.05 + k * .262 + .07, 32.75, -.3, -.12, trim); } F.block(over, u - .62, 31.75, u + .62, 32.75, -.42, -.02, trim, { back: true });
if (doors) barrel(hall, u);
  }
  shut.solid([P(W1, back), P(E0, back)], 30, false); for (const u of [W1 + 7, (W1 + E0) / 2, E0 - 7]) { const [x, y] = P(u, -1); s.lamp?.(x, y, G, 7, { reach: 16 }); }

  // the pavilions: two columns between square piers, an arched window behind them
  for (const [a, b, top, id] of [[W0, W1, 33.7, 60], [E0, E1, 33.9, 70]]) {
    const D = -3.9, w = b - a, line = [P(a, 0), P(a, D), P(b, D), P(b, 0)], f = wall([a, D], [b, D]), r = wall([a + 2.6, D + 2.2], [b - 2.6, D + 2.2]); upper(line, 3, id, top, false);
    for (const u of [a + 3.7, b - 3.7]) column(u, D + .95); for (const [p, q] of [[0, 1.9], [w - 1.9, w]]) { F.rect(f, p, G - 1.6, q, TOP, 0, brick); F.block(f, p + .15, G - 1.6, q - .15, TOP, 0, .22, trim); F.block(f, p, G - 1.6, q, G + .8, 0, .3, stone); F.block(f, p, TOP - .7, q, TOP, 0, .36, trim); }
    for (const [p, q] of [[[a, 1], [a, D]], [[b, D], [b, 1]]]) { const g = wall(p, q); F.rect(g, 0, G - 1.6, g.l, TOP, 0, brick); } for (const [p, q] of [[[a + 1.9, D], [a + 1.9, D + 2.2]], [[b - 1.9, D + 2.2], [b - 1.9, D]]]) { const g = wall(p, q); F.rect(g, 0, G - 1.6, g.l, TOP, 0, brick); }
    const h = wall([a + 1.9, D + 2.2], [b - 1.9, D + 2.2]), c = h.l / 2; F.rect(h, 0, G - 1.6, c - 2.2, G + 7, 0, brick).rect(h, c + 2.2, G - 1.6, h.l, G + 7, 0, brick).rect(h, 0, G + 7, h.l, TOP, 0, brick); F.arch(h, c - 2.2, G - 1.6, c + 2.2, G + 7, [c - 1.35, G + .1, c + 1.35, G + 4.6], .4, { wall: brick, side: trim, pane: panes[1] }); F.bars(h, [c - 1.35, G + .1, c + 1.35, G + 4.6], 3, 3, -.4, .12, leaf, .12);
    for (const e of [-.75, .75]) win(h, c + e, G + 7.9, 1.1, 2.3, id, { frameW: 0 }); F.flat([[a, D], [b, D], [b, D + 2.2], [a, D + 2.2]].map((q) => [...P(...q), TOP]), leaf, false); win(f, w / 2, 27.4, 1.6, 2.2, id, { frameW: .32, cols: 1 }); for (const u of [w * .22, w * .78]) win(f, u, 27.55, .75, 1.9, id + 1, { frameW: 0, cols: 1 });
    s.solid([P(a, 0), P(a, D), P(a + 1.9, D), P(a + 1.9, D + 2.2), P(b - 1.9, D + 2.2), P(b - 1.9, D), P(b, D), P(b, 0)], top, false); s.solid([P(a, 0), P(b, 0)], top, false);
  }

  { const t = 'STATION', f = wall([W1, D], [E0, D]), h = .75; letters(F, f, t, (f.l - textWidth(t, h)) / 2, 25.12, h, .15, { c: '#5b5a55', r: .6 }, 1.5); }
  visited(s, P(L / 2, -4), 130, [(k) => { const E = new Front(k); terrace(k, E, P, front, land); E.done(); }]);

  // roofs, from the scan
  const flat = (o, z, st = gravel) => F.flat(o.map((q) => [...P(...q), z]), st), block = (u0, u1, t0, t1, z0, z1, st = brick, top = tar) => F.prism([P(u0, t0), P(u1, t0), P(u1, t1), P(u0, t1)], z0, z1, st, top);
  const hip = (u0, u1, t0, t1, z0, z1, k) => { const o = [[u0, t0], [u1, t0], [u1, t1], [u0, t1]], i = [[u0 + k, t0 + k], [u1 - k, t0 + k], [u1 - k, t1 - k], [u0 + k, t1 - k]]; o.forEach((a, n) => { const m = (n + 1) % 4; F.quad([...P(...a), z0], [...P(...o[m]), z0], [...P(...i[m]), z1], [...P(...i[n]), z1], tar); }); flat(i, z1, tar); };
  flat([[0, .2], [W0, .2], [W0, 20.6], [0, 20.6]], 30.4); flat([[E1, .2], [L, .2], [L, 20.9], [E1, 20.9]], 30.4); for (const [a, b, t] of [[2.4, W0 + .2, 19], [E1 - .2, L - 5, 18.4]]) { block(a, b, 4.7, t, 30.3, 33.6, brick); hip(a, b, 4.7, t, 33.6, 35.3, 3.4); }
  flat([[W1, D], [E0, D], [E0, 8.8], [W1, 8.8]], 30.0); { const g = wall([E0, 8.8], [W1, 8.8]); F.rect(g, 0, 26, g.l, 30.0, 0, brick); } block(W0 + .6, W1 - 2.2, .4, 8.6, 31, 37.3, trim, green); block(W0, W1, -3.4, 21, 30, 33.4, brick, gravel); block(E0, E1, -3.4, 24, 30, 33.6, brick, gravel); block(E0 + 1.5, E1 - .4, .6, 23, 33.5, 35.1, trim, tar);
  // the back: seven gabled bays towards the tracks, each with one great arched window
  const R0 = [633.3, 170.3], R1 = [689.4, 135.3], R2 = [717.1, 115.3], rear = frame(R1, R0), n = 7, w = rear.l / n, low = 5; for (let i = 0; i < n; i++) {
    const a = i * w, m = a + w / 2, b = a + w; F.arch(rear, a, i ? low : 17, b, 33, [m - 2.6, 20, m + 2.6, 27.5], .35, { wall: brick, side: trim, pane: pick(panes, .5, i, 5) }); F.bars(rear, [m - 2.6, 20, m + 2.6, 27.5], 6, 5, -.35, .09, iron, .1); F.tri(rear(a, 33, 0), rear(b, 33, 0), rear(m, 35.3, 0), brick); for (const [p, q] of [[a, m], [b, m]]) { const o = rear(p, 33.1, .25), c = rear(q, 35.45, .25), d = rear(q, 35.45, -13), e = rear(p, 33.1, -13); p < q ? F.quad(o, c, d, e, tar) : F.quad(c, o, e, d, tar); }
    if (!i) F.rect(rear, a, low, b, FLOOR - .1, 0, brick); else for (const e of [-1.7, 0, 1.7]) win(rear, m + e, 14.6, 1.1, 2.4, i + 80, { frameW: 0 }); for (const e of [-1.7, 1.7]) win(rear, m + e, 9.6, 1.1, 2.2, i + 90, { frameW: 0 }); F.block(rear, a - .35, low, a + .35, 33.3, 0, .3, brick);
  } F.block(rear, 0, 18.7, rear.l, 19.1, 0, .3, trim); F.block(rear, 0, 32.4, rear.l, 32.75, 0, .32, trim);
  { const g = frame(rear(rear.l, 0, -13), rear(0, 0, -13)); F.rect(g, 0, 26, g.l, 33.1, 0, brick); for (let i = 0; i < n; i++) { const a = g.l - i * w - w; F.tri(g(a, 33, 0), g(a + w, 33, 0), g(a + w / 2, 35.3, 0), brick); } }
  const inner = [P(W1, 8.8), P(E0, 8.8), P(E0, 24), rear(0, 0, -13).slice(0, 2), rear(rear.l, 0, -13).slice(0, 2)]; F.flat(inner.map((p) => [...p, 26.5]), gravel);
  const side = [[R2, R1], [[715.1, 111.9], R2], [[717.8, 110.2], [715.1, 111.9]], [P(L, 20.9), [717.8, 110.2]], [R0, P(0, 20.6)]]; side.forEach(([p, q], k) => { const g = frame(p, q); if (g.l < .3) return; F.rect(g, 0, 5, g.l, 30.4, 0, brick); F.block(g, 0, 29.9, g.l, 30.5, 0, .3, trim); const m = Math.floor(g.l / 4.2); for (let i = 0; i < m; i++) for (const z of [14.5, 20, 25.4]) win(g, (i + .5) * g.l / m, z, 1.5, 2.6, k * 7 + i, { frameW: 0 }); });
  // the east end under a roof with sloping sides, 4.5 m higher in the middle than at the eaves
  const c0 = rear(0, 0, -13).slice(0, 2), i1 = rear(0, 0, -4.5).slice(0, 2), i2 = [711, 113.9], i3 = [712.2, 108.7], i4 = [706.9, 100], e4 = P(L, 20.9), up = 34.9; F.flat([P(E0, 24), P(E1, 20.9), i4, i3, i2, i1, c0].map((p) => [...p, up]), tar);
  for (const [p, q, m, n] of [[R1, R2, i1, i2], [R2, [715.1, 111.9], i2, i2], [[715.1, 111.9], [717.8, 110.2], i2, i3], [[717.8, 110.2], e4, i3, i4], [e4, P(E1, 20.9), i4, P(E1, 20.9)]]) m === n ? F.tri([...q, 30.4], [...p, 30.4], [...m, up], tar) : F.quad([...q, 30.4], [...p, 30.4], [...m, up], [...n, up], tar);
  for (const [p, q, z] of [[c0, P(E0, 24), 26], [P(E0, 24), P(E1, 20.9), 30], [c0, R1, 26]]) { const g = frame(p, q); F.rect(g, 0, z, g.l, q === R1 ? 33.1 : up, 0, brick); }
  const gate = THROUGH.map((u) => P(u, rearLine(u))); s.solid([P(W0, 0), P(0, 0), P(0, 20.6), R0, gate[0]], 30.4, false).solid([gate[1], R1, R2, [715.1, 111.9], [717.8, 110.2], P(L, 20.9), P(L, EAST.v1)], 30.4, false).solid([P(L, EAST.v0), P(L, 0), P(E1, 0)], 30.4, false); shut.solid(gate, 30.4, false).solid([P(L, EAST.v0), P(L, EAST.v1)], 30.4, false);
  // level from the doors to the sidewalk, between the columns and at the east end
  s.ground([[W1 + .1, -4.6], [E0 - .1, -4.6], [E0 - .1, back + .4, FLOOR], [W1 + .1, back + .4, FLOOR]].map(([u, t, z]) => [...P(u, t), z]), paving); s.ground([[L - .5, EAST.v0 - .2, FLOOR], [L + 3.4, EAST.v0 - .8], [L + 3.4, EAST.v1 + .8], [L - .5, EAST.v1 + .2, FLOOR]].map(([u, t, z]) => [...P(u, t), z]), paving);
  annex(s, F, shut, V, P);
  for (const [u, t, z] of [[W0 + 6, 1.2, 37.3], [E0 + 6, 1.6, 35.1]]) s.rod([...P(u, t), z], [...P(u, t), z + 7.5], .07, trim, 6);
  F.done(); V.done(); const skin = shut.finish(); skin.name = 'shut waterfront-station'; s.extra.push(skin); s.walls.push(...shut.walls); s.lamps.push(...shut.lamps); s.moving.push(...shut.moving);
}

// The hall over the tracks, where the ways to the trains and to the ferries part: pale walls on concrete, a band of windows, a flat roof.
// The door to the covered walkway is in the middle of its end wall
function annex(s, F, shut, V, P) {
  const O = ANNEX.map(([u, v]) => P(u, v)), pale = { c: '#c9c4b6', r: .85, finish: FINISH.panels }, base = { c: '#8f8c84', r: .95, finish: FINISH.concrete }, metal = { c: '#a9acab', r: .6, m: .2 }, lo = FLOOR + SILL, hi = FLOOR + HEAD, foot = 3.2;
  ANNEX.forEach(([, , open], i) => {
    if (!i) return; const j = (i + 1) % O.length, f = frame(O[i], O[j]), end = i === 4, n = Math.max(1, Math.round(f.l / 2.5)), w = f.l / n, [a, b] = DOOR; F.rect(f, 0, foot, f.l, FLOOR - .5, 0, base).block(f, 0, FLOOR - .5, f.l, FLOOR - .1, 0, .12, metal);
    if (end) { F.rect(f, 0, FLOOR - .1, a, LID, 0, pale).rect(f, b, FLOOR - .1, f.l, LID, 0, pale).rect(f, a, FLOOR + 3, b, LID, 0, pale); V.rect(f, a, FLOOR - .1, b, FLOOR + 3, -.02, panes[1]); shut.solid([f(a, 0), f(b, 0)].map((q) => q.slice(0, 2)), LID, false); s.solid([O[i], f(a, 0).slice(0, 2)], LID, false).solid([f(b, 0).slice(0, 2), O[j]], LID, false); }
    else { if (open) { F.rect(f, 0, FLOOR - .1, f.l, lo, 0, pale).rect(f, 0, hi, f.l, LID, 0, pale); for (let k = 0; k < n; k++) V.rect(f, k * w, lo, k * w + w, hi, -.08, pick(panes, .5, i, k)); for (let k = 0; k <= n; k++) F.bar(f, Math.max(0, k * w - .06), lo, Math.min(f.l, k * w + .06), hi, -.08, .02, metal); } else F.rect(f, 0, FLOOR - .1, f.l, LID, 0, pale); s.solid([O[i], O[j]], LID, false); }
    F.block(f, 0, LID - .35, f.l, LID + .25, -.3, .14, metal, { back: true });
  });
  F.flat(O.map((p) => [...p, LID]), { c: '#8b8a86', r: .95 });
}

// In front of the wings: tables under red umbrellas behind a low rail at the east end, hanging flowers at the west end, and lamps
// with five globes at the curb, as on photos of 2005 and 2025. Where each one stands is estimated.
function terrace(s, F, P, front, land) {
  const at = (u, t) => { const [x, y] = P(u, t); return [x, y, land(x, y)]; }, a = front.a, up = ([x, y, z], h) => [x, y, z + h];
  for (let i = 0; i < 5; i++) { const u = E1 + 3.2 + i * 4.6, c = at(u, -2.7); s.rod(c, up(c, 2.6), .035, iron, 6); const r = Array.from({ length: 8 }, (_, k) => [c[0] + Math.cos(k * Math.PI / 4) * 1.55, c[1] + Math.sin(k * Math.PI / 4) * 1.55, c[2] + 2.2]), top = up(c, 2.75); r.forEach((p, k) => { const q = r[(k + 1) % 8]; F.tri(p, q, top, red).tri(up(q, -.05), up(p, -.05), up(top, -.05), red); }); s.box(...c, .95, .95, .05, iron, a); s.box(...up(c, .72), .8, .8, .05, plank, a); for (const [m, n] of [[-1, 0], [1, 0]]) { const d = at(u + m * .85, -2.7); s.box(...up(d, .42), .42, .42, .05, plank, a); s.box(...up(at(u + m * 1.05, -2.7), .47), .05, .42, .45, plank, a); for (const [i2, j2] of [[-.17, -.17], [.17, .17], [-.17, .17], [.17, -.17]]) { const e = at(u + m * .85 + i2, -2.7 + j2); s.rod(e, up(e, .43), .018, iron, 4); } } }
  for (const [u0, u1] of [[E1 + .8, E1 + 8.4], [E1 + 10.6, L - .6]]) { const n = Math.round((u1 - u0) / 1.6); for (let i = 0; i <= n; i++) { const p = at(u0 + (u1 - u0) * i / n, -4.5); s.rod(p, up(p, .95), .03, iron, 5); if (i) { const q = at(u0 + (u1 - u0) * (i - 1) / n, -4.5); for (const h of [.35, .65, .95]) s.rod(up(p, h), up(q, h), .018, iron, 4); } } }
  const green = [{ c: '#4c6a38', r: 1 }, { c: '#637d40', r: 1 }], petals = [{ c: '#c43d5a', r: .9 }, { c: '#e7c24a', r: .9 }, { c: '#a24fb0', r: .9 }]; for (let i = 0; i < 6; i++) { const [x, y] = P(.7 + i * (W0 - 1.4) / 5, -.55), z = G + 3.5; s.rod([x, y, z + .7], [...P(.7 + i * (W0 - 1.4) / 5, 0), z + .7], .02, iron, 4); s.rod([x, y, z + .7], [x, y, z + .2], .01, iron, 3); for (let k = 0; k < 14; k++) { const b = rnd(i, k) * 6.28, r = .3 * Math.sqrt(rnd(i, k, 2)); s.kit.ball(.09 + rnd(k, i) * .06, k % 3 ? green[k % 2] : petals[(i + k) % 3], x + Math.cos(b) * r, z + (rnd(i, k, 3) - .6) * .4, -(y + Math.sin(b) * r), 5); } }
  const glow = []; for (const u of [6, 31, 46, 72, 87, 112]) { const c = at(u, -7.4); s.rod(c, up(c, .5), .17, iron, 10); s.rod(c, up(c, 3.9), .07, iron, 8); for (let k = 0; k < 5; k++) { const b = k * Math.PI / 2 + a, p = k < 4 ? [c[0] + Math.cos(b) * .5, c[1] + Math.sin(b) * .5, c[2] + 3.55] : up(c, 4.05); if (k < 4) s.rod(up(c, 3.3), [p[0], p[1], p[2] - .08], .025, iron, 5); s.kit.ball(k < 4 ? .17 : .21, lens, p[0], p[2] + .12, -p[1], 10); glow.push([p[0], p[1], p[2] + .12]); } } s.sparks(glow, { c: '#ffe2ad', size: 1, power: .7 });
}
