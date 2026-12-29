// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Waterfront Station (1914), 601 West Cordova Street: a long front of dark red brick with fourteen white columns, now the hall
// above the SkyTrain, the SeaBus and the commuter train. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan, flown on 2018-08-28: every roof and parapet, 13.2 m (street) to 38.2 m above sea level. Outline:
// OpenStreetMap, 2026-12. From the ground floor plan of 1914: ten columns between two pavilions with two each, five bays in either
// wing. From photos of 2005, 2015 and 2025: brick, white bands and cornices, round-arched windows below and pairs above, the
// balustrade, the row of small ornaments on the wings, dark awnings over the doors. From photos of 2005 and 2025: doors in the arches, green blinds, red umbrellas, flower baskets, lamps with five globes. From the City's heritage statement: seven gabled
// bays with arched windows at the back. How the back looks from the low range up: a photo by Darren Kirby, 2010-04-09, CC BY-SA 2.0,
// https://commons.wikimedia.org/wiki/File:Granville_Square,_Vancouver.jpg. A tower hides the west end of the back there, so that end is built like the east one.
// The west half from above: a photo by Guilhem Vellut, 2011-12-12, CC BY 2.0,
// https://commons.wikimedia.org/wiki/File:Vancouver_Lookout_@_Harbour_Centre_(6623325557).jpg: dark red-brown gravel on the high roof and grey on the low ones,
// the skylight, the windows and the railing in the west, and the white roofs, arched windows, red bands and glass roof of the hall over the tracks.
// Estimated: heights of windows and bands between the street and the roof, the back below the low range's cornice, the light well, the walls around the court and
// of the raised roof in the west, the roofs of the east half in the colour of the west, the red-brown in the openings of the white parapet at the back. No names on it. The hall over the tracks: see annex() below.
// Its inside is in rooms/waterfront-station.js. What closes the station from afar is the part named `shut waterfront-station`.
import { FINISH, Site } from '../../../src/world/site.js';
import { Front, frame, pick, rnd, walls } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { ANNEX, DOOR, EAST, FLOOR, HEAD, SILL, THROUGH, TOP as LID, back as rearLine } from '../rooms/parts/waterfront-station-plan.js';

const brick = { c: '#713f33', r: .9, finish: FINISH.brick }, trim = { c: '#dcd8cc', r: .8, glow: (x, y, z) => z > 15 && z < 27 ? .035 : 0 }, stone = { c: '#cfcabd', r: .85 }, leaf = { c: '#c9c3b2', r: .7 }, green = { c: '#6f8a7c', r: .7 }, tar = { c: '#4e3c34', r: .95 }, gravel = { c: '#625f59', r: .95 }, black = { c: '#25272a', r: .8 }, cloth = { c: '#1a2f25', r: .9 }, red = { c: '#a5232c', r: .9 }, plank = { c: '#7a5a3c', r: .8 }, pale = { c: '#a49a8c', r: .9 }, paving = { c: '#b7b2a6', r: .85, finish: FINISH.slabs }, lens = { c: '#fff1d6', r: .3, glow: 1 }, iron = { c: '#33373a', r: .5, m: .4 };
const panes = [{ c: '#6a5a3e', r: .12, m: .3, glow: .8 }, { c: '#262d31', r: .1, m: .4 }, { c: '#2f383c', r: .1, m: .4 }, { c: '#3b4244', r: .15, m: .3 }];
const A = [619.0, 155.4], B = [702.1, 72.4], G = 13.2, L = 117.45;
const W0 = 24.9, W1 = 37.4, E0 = 81, E1 = 93.9;                      // the two pavilions along the front

export const at = { x: 668, y: 122, radius: 75 };

export function build(s) {
  const shut = new Site(s.terrain), V = new Front(shut), F = new Front(s), front = frame(A, B), P = (u, t) => { const [x, y] = front(u, 0, -t); return [x, y]; }, wall = (a, b) => frame(P(...a), P(...b));        // t: metres back from the street wall of the wings
  const land = (x, y) => s.height([x, y]), win = (f, u, z, w, h, id, { frameW = .16, d = 0, cols = 2, rows = 2, lit = .3 } = {}) => { F.rect(f, u - w / 2, z, u + w / 2, z + h, d + .03, pick(panes, lit, id, Math.round(u * 10), Math.round(z))); F.bars(f, [u - w / 2, z, u + w / 2, z + h], cols, rows, d + .03, .06, leaf); if (frameW) { F.bar(f, u - w / 2 - frameW, z, u - w / 2, z + h, d, d + .14, trim); F.bar(f, u + w / 2, z, u + w / 2 + frameW, z + h, d, d + .14, trim); F.block(f, u - w / 2 - frameW, z + h, u + w / 2 + frameW, z + h + frameW * 1.4, d, d + .2, trim); } F.block(f, u - w / 2 - .2, z - .22, u + w / 2 + .2, z, d, d + .24, trim); };
  const belt = [[0, 23.75], [.14, 23.75], [.14, 24.35], [.3, 24.45], [.3, 24.6], [0, 24.75]], mid = [[0, 25.9], [.25, 26.05], [.75, 26.45], [.75, 26.75], [.1, 27.0], [0, 27.0]], high = [[0, 29.3], [.2, 29.4], [.6, 29.75], [.6, 30.0], [.1, 30.15], [0, 30.15]];
  // one bay of a wing: a round-arched opening, a pair of windows, a second pair below the cornice
  const bay = (f, u0, u1, id, foot, out = false, deep = .5) => {
    const m = (u0 + u1) / 2, z = G, open = foot > G - 1 || out, way = out || open && Math.round(u0 / (u1 - u0)) % 2 === 1, low = out ? FLOOR : way ? land(...f(m, 0, .8)) : z + .55, spring = z + 4.3;
    F.arch(f, u0, z + .1, u1, z + 7, [m - 1.35, low, m + 1.35, spring], deep, { wall: brick, side: trim, pane: open ? null : pick(panes, .6, id, u0 | 0) });
    if (open) { for (let i = 0; i < 12; i++) { const p = [i, i + 1].map((k) => { const a = Math.PI * (1 - k / 12); return f(m + Math.cos(a) * 1.35, spring + Math.sin(a) * 1.35, -.5); }); (out ? V : F).tri(f(m, spring, -.5), p[1], p[0], panes[1]); } for (const e of [-.68, 0, .68]) F.bar(f, m + e - .04, spring, m + e + .04, spring + (e ? 1.15 : 1.33), -.5, -.4, leaf); room(out ? V : F, out ? shut : s, f, m - 1.4, m + 1.4, low, spring + .04, { kind: 'shop', id: u0 * 3 + id | 0, d: -.42, deep: 2.2, doors: way ? [m - 1.13] : [], bar: leaf, land, rail: way ? 2.6 : 1.9 }); F.block(f, m - 1.35, spring - .08, m + 1.35, spring + .08, -.5, -.3, leaf); } else F.bars(f, [m - 1.35, z + .55, m + 1.35, spring], 3, 2, -deep, .12, leaf, .12);
    const n = 12; for (let i = 0; i < n; i++) { const p = [i, i + 1].map((k) => { const a = Math.PI * (1 - k / n); return [m + Math.cos(a) * 1.35, z + 4.3 + Math.sin(a) * 1.35, m + Math.cos(a) * 1.75, z + 4.3 + Math.sin(a) * 1.75]; }); F.quad(f(p[0][0], p[0][1], .12), f(p[1][0], p[1][1], .12), f(p[1][2], p[1][3], .12), f(p[0][2], p[0][3], .12), trim); F.quad(f(p[0][2], p[0][3], .12), f(p[1][2], p[1][3], .12), f(p[1][2], p[1][3], 0), f(p[0][2], p[0][3], 0), trim); }
    F.block(f, m - .2, z + 5.6, m + .2, z + 6.25, 0, .22, trim); for (const e of [-1, 1]) F.block(f, m + e * 1.6 - .3, z + 4.1, m + e * 1.6 + .3, z + 4.35, 0, .18, trim);
    F.rect(f, u0, z + 7, u1, 30.2, 0, brick); F.block(f, m - .75, z + 6.55, m + .75, z + 6.85, 0, .06, trim); for (const e of [-.72, .72]) { win(f, m + e, z + 7.5, 1.05, 2.5, id, { frameW: 0 }); win(f, m + e, 27.55, 1.0, 1.55, id + 9, { frameW: 0 }); F.block(f, m + e - .62, 29.1, m + e + .62, 29.3, 0, .1, trim); }
    for (const [a, b] of way ? [[u0, m - 1.35], [m + 1.35, u1]] : [[u0, u1]]) F.rect(f, a, foot, b, z + .1, 0, stone).block(f, a, z + .1, b, z + .5, 0, .12, trim); F.block(f, m - .7, 25.05, m + .7, 25.45, 0, .06, trim);
  };
  // the parapet of a wing with its row of small upright ornaments
  const crest = (f, u0, u1) => { F.block(f, u0, 30.15, u1, 30.75, -.35, .05, trim, { back: true }); for (let u = u0 + .6; u < u1 - .3; u += 1.32) { F.shape(f, [[u - .3, 30.75], [u + .3, 30.75], [u + .24, 31.05], [u, 31.25], [u - .24, 31.05]], -.3, 0, trim); const q = [[u - .3, 30.75], [u + .3, 30.75], [u + .24, 31.05], [u, 31.25], [u - .24, 31.05]].map((c) => f(...c, -.3)); for (const k of [1, 2, 3]) F.tri(q[0], q[k + 1], q[k], trim); F.block(f, u + .3, 30.75, u + 1.02, 30.88, -.25, -.05, trim, { back: true }); } };
  // The window beside the way out in the east: right behind it stands the end wall of the corridor, so its glass lies further out
  const wing = (u0, u1, n, ends) => {
    const f = wall([u0, 0], [u1, 0]), w = f.l / n; for (let i = 0; i < n; i++) bay(f, i * w, i * w + w, u0 | 0, G - .5);
    const o = ends.map(([a, b]) => wall(a, b)); o.forEach((g, k) => { const m = Math.round(g.l / 5), v = g.l / m; for (let i = 0; i < m; i++) bay(g, i * v, i * v + v, 40 + k + u0, G - 6, u0 > 50 && i === 2, u0 > 50 && i === 3 ? .2 : .5); crest(g, 0, g.l); }); crest(f, 0, f.l);
  };
  wing(0, W0, 5, [[[0, 20.6], [0, 0]]]); wing(E1, L, 5, [[[L, 0], [L, 20.9]]]); 

  // the columns: a tapering shaft with a round base and two scrolls on each side
  const TOP = 24.2, column = (u, t) => { const [x, y] = P(u, t), a = front.a, k = s.kit, g = Math.min(G, s.terrain.ground(x, y) + .1); k.box(1.7, .9, 1.7, stone, x, g - .2, -y, 0, a, 0); k.cyl(.78, .8, .35, 18, trim, x, g + .42, -y); k.cyl(.55, .68, TOP - g - 1.35, 18, trim, x, (g + .6 + TOP - .75) / 2, -y); k.box(1.5, .28, 1.35, trim, x, TOP - .14, -y, 0, a, 0); k.box(1.3, .42, 1.1, trim, x, TOP - .5, -y, 0, a, 0);
    for (const e of [-.62, .62]) for (const d of [-.55, .55]) { const [p, q] = P(u + e, t + d); k.cyl(.27, .27, .16, 10, trim, p, TOP - .6, -q, Math.PI / 2, a, 0); } s.solid([[-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]].map(([i, j]) => P(u + i, t + j)), TOP); };
  // a white entablature carried by columns, a brick storey above it, a cornice and a parapet
  const upper = (line, n, id, top, rail) => {
    F.cornice(line, [[0, TOP], [0, 25.0], [.12, 25.05], [.12, 25.9], [.3, 26.05], [.8, 26.45], [.8, 26.8], [.1, 27.05], [0, 27.05]], trim, { closed: false }); F.cornice(line, [[0, 29.95], [.15, 30.0], [.3, 30.35], [.95, 30.75], [.95, 31.15], [.1, 31.4], [0, 31.4]], trim, { closed: false });
    for (let i = 0; i < line.length - 1; i++) { const f = frame(line[i], line[i + 1]); F.rect(f, 0, 27, f.l, 30, 0, brick); for (let u = .25; u < f.l - .2; u += .62) F.block(f, u, 30.05, u + .28, 30.33, .1, .5, trim, { top: false }); if (rail) { F.block(f, 0, 31.4, f.l, 31.75, -.4, 0, trim, { back: true }); F.block(f, 0, top - .25, f.l, top, -.45, .05, trim, { back: true }); } else F.block(f, 0, 31.4, f.l, top, -.5, -.05, trim, { back: true }).block(f, 0, top, f.l, top + .18, -.55, .12, trim, { back: true }); }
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
    if (i < N) { const q = u + gap / 2; for (let k = 0; k < 9; k++) F.block(over, q - 1.05 + k * .262 - .07, 31.75, q - 1.05 + k * .262 + .07, 32.75, -.3, -.12, trim, { back: true, top: false, under: false }); } F.block(over, u - .62, 31.75, u + .62, 32.75, -.42, -.02, trim, { back: true });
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

  // The roofs, from the federal scan of 2018. One hipped roof lies on both pavilions, on the middle of both wings and on a range along the back:
  // it rises from its eaves at 33.4 m to a long flat top at 35.3 m. Around it lie lower flat roofs, and between it and the hall an open court.
  // Every wall below starts under the lower roof beside it, so that nothing stands open between two heights. Corners are [u, t]; the scan stands
  // 1.4 to 3.4 m further west than the map, so its roofs are moved with the walls that carry them
  const flat = (o, z, st = gravel) => F.roof(o.map((q) => [...P(...q), z]), st), LOW = 30.4, EAVE = 33.4, FLAT = 35.3, STRIP = 21.9, COURT = 26.4, H = 8.8;
  const O = [[4.8, 4.2], [W0, 4.2], [W0, -3.4], [W1, -3.4], [W1, 12.1], [E0, 22], [E0, -3.4], [E1, -3.4], [E1, 4.2], [113, 4.2], [113, 16.6], [105.2, 16.8], [100.4, 35], [90, 32.3], [88.2, 34], [11.6, 16.6], [11.5, 14.3], [4.8, 14.3]], BACK = 14;
  const foot = [LOW, LOW, 30, COURT, COURT, COURT, 30, LOW, LOW, LOW, LOW, LOW, LOW, LOW, STRIP, LOW, LOW, LOW], eave = (k) => k === BACK || k === BACK + 1 ? 33.8 : EAVE;
  O.forEach((a, k) => { if (k === BACK) return; const f = wall(a, O[(k + 1) % O.length]); F.quad(f(0, foot[k] - .3), f(f.l, foot[k] - .3), f(f.l, eave((k + 1) % O.length)), f(0, eave(k)), brick); F.block(f, 0, EAVE - .35, f.l, EAVE - .02, 0, .16, trim); });
  // the same outline 4.9 m further in, where the slopes end; under the raised roof of the west pavilion the slopes run on
  const slopes = (o, first, last) => { const n = o.length, to = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }; return o.map((q, k) => { const a = to(o[(k + n - 1) % n], q), b = to(q, o[(k + 1) % n]), c = 4.9 / (1 + a[0] * b[0] + a[1] * b[1]); return [q[0] - (a[1] + b[1]) * c, q[1] + (a[0] + b[0]) * c]; }); };
  const R = O.filter((q, k) => k !== 1 && k !== 2).map((q) => q[0] === W1 && q[1] < 0 ? [W1, 4.2] : q), I = slopes(R), end = R.length - 4, hi = (q, z) => [...P(...q), z];
  R.forEach((a, k) => { if (k === end) return; const m = (k + 1) % R.length, z = (i) => i === end || i === end + 1 ? 33.8 : EAVE; F.quad(hi(a, z(k)), hi(R[m], z(m)), hi(I[m], FLAT), hi(I[k], FLAT), tar); });
  flat([[W0, -3.4], [W1, -3.4], [W1, 4.3], [W0, 4.3]], EAVE, tar);
  // in the west: groups of small windows over the low roof towards the street, a skylight, and a railing round the terrace at the corner. How many there are and
  // where: the photo of 2011; the skylight's place and height: the scan; sizes of the windows and the railing are estimated
  { const f = wall(O[0], O[1]); for (const [m, n] of [[3.6, 3], [9.3, 3], [15, 3], [19.1, 2]]) { for (let i = 0; i < n; i++) { const u = m + i - (n - 1) / 2; F.rect(f, u - .38, 31, u + .38, 32.6, .03, pick(panes, .3, m | 0, i)); } F.block(f, m - n / 2, 30.85, m + n / 2, 31, 0, .14, trim); } }
  glazed(F, (u, t) => P(u, t), [16.4, 19.9], [9.3, 11.7], 34.6, 35.85, 36.3, 5); s.railing([[.6, .7], [.6, 20.3], [12.2, 23]].map((q) => [...P(...q), LOW]), 1.1, { c: '#d5d5d0', r: .5 });
  // An open shaft in the flat top, down to 21.7 m: probably a light well. Its walls are a guess
  const WELL = [[87.7, 12.1], [92.1, 12.1], [92.1, 16.4], [87.7, 16.4]], cut = [...WELL].reverse(), near0 = I.reduce((b, q, k) => Math.hypot(q[0] - 87.7, q[1] - 16.4) < Math.hypot(I[b][0] - 87.7, I[b][1] - 16.4) ? k : b, 0);
  flat([...I.slice(0, near0 + 1), cut[0], cut[1], cut[2], cut[3], cut[0], ...I.slice(near0)], FLAT, tar); flat(WELL, 21.7);
  WELL.forEach((a, k) => { const b = WELL[(k + 1) % 4], f = wall(a, b), g = wall(b, a); F.rect(f, -.3, FLAT - .1, f.l + .3, 36.3, .3, brick).rect(g, 0, 21.7, g.l, 36.3, 0, pale); F.quad(f(-.3, 36.3, .3), f(f.l + .3, 36.3, .3), f(f.l, 36.3, 0), f(0, 36.3, 0), trim); });
  // the raised roof of the west pavilion with its four slopes, and a room for machines at the east end; the first one's walls are a guess, the second is brick with a pale cornice on the photo
  const box = (o, z0, z1, st = brick) => F.box(o.map((q) => P(...q)), z0, z1, st, tar), tent = [[26.2, -.8], [36.5, -.8], [36.5, 7.4], [26.2, 7.4]]; box(tent, EAVE - .1, 36.7); tent.forEach((a, k) => { const f = wall(a, tent[(k + 1) % 4]); F.block(f, -.22, 36.45, f.l + .22, 36.75, 0, .22, trim); });
  { const top = [[30.3, 3.3], [32.4, 3.3]]; tent.forEach((a, k) => { const b = tent[(k + 1) % 4], [q, r] = [[top[0], top[1]], [top[1], top[1]], [top[1], top[0]], [top[0], top[0]]][k]; q === r ? F.tri(hi(a, 36.74), hi(b, 36.74), hi(q, 38.1), tar) : F.quad(hi(a, 36.74), hi(b, 36.74), hi(r, 38.1), hi(q, 38.1), tar); }); }
  box([[100.7, 14.9], [106.2, 16.4], [104.2, 23.9], [98.7, 22.4]], EAVE - .4, 38.2); for (const f of walls([[100.7, 14.9], [106.2, 16.4], [104.2, 23.9], [98.7, 22.4]].map((q) => P(...q)))) F.block(f, -.2, 37.5, f.l + .2, 38.2, 0, .2, trim);
  // the lower roofs: over the hall, the court with what stands in it (heights from the scan, what it is isn't known), the rims of the wings and the strip along the tracks
  const R0 = [633.3, 170.3], R1 = [689.4, 135.3], R2 = [717.1, 115.3], rear = frame(R1, R0), side0 = frame(R2, R1), uv = ([x, y]) => { const a = P(0, 0), b = P(1, 0), c = P(0, 1); return [(x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]), (x - a[0]) * (c[0] - a[0]) + (y - a[1]) * (c[1] - a[1])]; }, S0 = 12.5, S1 = 86.5, end0 = rear.l - (S0 + .41) / .9746, end1 = 11.4, w0 = uv(rear(end0, 0)), w1 = uv(side0(end1, 0)), up = frame(P(...O[BACK]), P(...O[BACK + 1])), on = (u) => 16.6 + (u - 11.6) * 17.4 / 76.6;
  flat([[W1, D], [E0, D], [E0, H], [W1, H]], 30); F.rect(wall([E0, D + .4], [W1, D + .4]), 0, 29.9, E0 - W1, 31.45, 0, trim); F.rect(wall([E0, H], [W1, H]), 0, COURT - .3, E0 - W1, 30, 0, brick); flat([[W1, H], [E0, H], [E0, 22], [W1, 12.1]], COURT);
  for (const [a, b, t0, t1, z] of [[45.5, 51, 8.8, 11, 28.2], [51.5, 64, 9, 12.4, 29.3], [64.6, 70.4, 8.9, 12.9, 29.9], [69.2, 72.4, 6.6, 11.4, 32.6]]) box([[a, t0], [b, t0], [b, t1], [a, t1]], COURT - .1, z, { c: '#a3a19a', r: .85 });
  flat([[0, .2], [W0, .2], [W0, 6], [S0, 15.5], w0, uv(R0), [0, 20.6]], LOW); const R3 = [715.1, 111.9], R4 = [717.8, 110.2], R5 = P(106.6, 21);
  flat([[E1, .2], [L, .2], [L, 20.9], uv(R5), uv(R4), uv(R3), uv(R2), w1, [S1, on(S1) - 1], [98, 28], [103, 14], [E1, 7]], LOW); flat([w0, uv(R1), w1, [S1, on(S1) - .2], [S0, on(S0) - .2]], STRIP);
  for (const [a, b] of [[[S0, 15.5], w0], [w1, [S1, on(S1) - 1]]]) { const f = wall(a, b); F.rect(f, 0, STRIP - .3, f.l, 30.2, 0, brick).block(f, 0, 30.15, f.l, 30.75, -.35, .05, trim, { back: true }); }
  // The back towards the tracks, from a photo of 2010 laid over the scan: a low range with a white parapet, and 6 m behind its front the upper wall. Under each of
  // its seven gables stands an arched window in three parts, and between them broad piers with a band and a round ornament. Estimated: all below 18 m, and glow at night
  const n = 7, w = rear.l / n, low = 5, pane = { c: '#4d4b42', r: .1, m: .35, glow: .4 }, dusk = { c: '#6a463c', r: .9 }; for (let i = 0; i < n; i++) {
    const a = i * w, m = a + w / 2, b = a + w; F.rect(rear, a, i ? low : 17, b, STRIP, 0, brick); if (!i) F.rect(rear, a, low, b, FLOOR - .1, 0, brick); else for (const e of [-1.7, 0, 1.7]) win(rear, m + e, 14.6, 1.1, 2.4, i + 80, { frameW: 0 }); for (const e of [-1.7, 1.7]) win(rear, m + e, 9.6, 1.1, 2.2, i + 90, { frameW: 0 }); if (a < end0) F.block(rear, a - .35, low, a + .35, 18, 0, .3, brick);
  }
  for (const [f, a, b] of [[rear, 0, end0], [side0, end1, side0.l]]) {
    F.block(f, a, 20.4, b, 22.4, -.9, .12, trim, { back: true }).block(f, a, 19.9, b, 20.15, 0, .3, trim).block(f, a, 18.05, b, 18.5, 0, .4, trim); const k = Math.round((b - a) / 3.35), v = (b - a) / k;
    for (let i = 0; i < k; i++) { const m = a + (i + .5) * v; F.rect(f, m - 1.05, 20.95, m + 1.05, 21.95, .135, dusk); for (let q = -2; q <= 2; q++) F.rect(f, m + q * .35 - .05, 20.95, m + q * .35 + .05, 21.95, .15, trim); F.block(f, m - .3, 19.05, m + .3, 19.35, 0, .12, trim); }
    for (let i = 0; i <= k; i++) { const [x, y] = f(Math.min(b - .22, Math.max(a + .22, a + i * v)), 0, .16); s.kit.box(.42, 2.15, .24, trim, x, 21.48, -y, 0, f.a, 0); }      // a post between each two openings
  }
  const V0 = 33.8, half = 5.1, mids = Array.from({ length: n }, (_, i) => up.l - 9.8 - 10.2 * (n - 1 - i)), tops = [I[end], ...mids.map((m) => uv(up(m, 0, -4.9))), I[end + 1]].map((q) => hi(q, FLAT)), feet = [up(0, V0), ...mids.map((m) => up(m - half, V0)), up(mids[n - 1] + half, V0), up(up.l, V0)];
  for (const [k, a, b] of [[0, 0, mids[0] - half], [n + 1, mids[n - 1] + half, up.l]]) F.rect(up, a, STRIP - .3, b, V0, 0, brick).block(up, a, V0 - .85, b, V0 + .12, -.3, .4, trim, { back: true }).quad(feet[k], feet[k + 1], tops[k ? n + 1 : 1], tops[k ? n : 0], tar);
  mids.forEach((m, i) => {
    const a = m - half, b = m + half, tip = up(m, FLAT), T = tops[i + 1], r = 3.25, lo = 25.1, spring = 28.9; F.arch(up, a, STRIP - .3, b, V0, [m - r, lo, m + r, spring], .4, { wall: brick, side: leaf, pane, n: 14 }).tri(up(a, V0), up(b, V0), tip, brick).tri(up(a, V0), tip, T, tar).tri(tip, up(b, V0), T, tar); if (i < n - 1) F.tri(feet[i + 2], tops[i + 2], T, tar);
    F.block(up, m - r, 27.9, m + r, 29.1, -.4, -.12, leaf); for (const e of [-1.2, 1.2]) F.bar(up, m + e - .14, lo, m + e + .14, 31.9, -.4, -.1, leaf); for (const [e, z] of [[-2.25, 27.9], [0, 27.9], [2.25, 27.9]]) F.bar(up, m + e - .04, lo, m + e + .04, z, -.4, -.32, leaf); F.block(up, m - r - .15, lo - .25, m + r + .15, lo, 0, .28, trim).block(up, m - r, 22.95, m + r, 23.25, 0, .2, trim).block(up, m - .22, 32.35, m + .22, 33.2, 0, .3, trim);
    for (const [q, u, y, z] of [[a, m, V0, FLAT], [m, b, FLAT, V0]]) { const c = [[q, y - .85], [u, z - .85], [u, z + .12], [q, y + .12]]; F.shape(up, c, -.3, .4, trim).quad(...[3, 2, 1, 0].map((k) => up(...c[k], -.3)), trim); }
  });
  for (let i = 0; i <= n; i++) { const m = i < n ? mids[i] - half : mids[n - 1] + half, a = m - 1.6, b = m + 1.6, c = Array.from({ length: 14 }, (_, k) => [m + Math.cos(k * Math.PI / 7) * .62, 31 + Math.sin(k * Math.PI / 7) * .75]); F.block(up, a, STRIP - .3, b, 28.7, 0, .3, brick).block(up, a - .1, 28.7, b + .1, 29.2, 0, .42, trim).shape(up, c, 0, .16, trim); }
  // the ends of the building beside the low range; the bands of the wings run round them, as the photo shows at the east end
  const side = [[R2, side0(end1, 0)], [R3, R2], [R4, R3], [R5, R4], [P(L, 20.9), R5], [rear(end0, 0), R0], [R0, P(0, 20.6)]]; F.rect(side0, end1, 5, side0.l, STRIP, 0, brick); { const m = Math.floor((side0.l - end1) / 4.2); for (let i = 0; i < m; i++) win(side0, end1 + (i + .5) * (side0.l - end1) / m, 14.5, 1.5, 2.6, i, { frameW: 0 }); }
  for (const p of [belt, mid, high]) for (const line of [[[S0, on(S0) - .5], w0, [0, 20.79], [0, 0], [W0, 0]], [[E1, 0], [L, 0], [L, 20.9], uv(R5), uv(R4), uv(R3), uv(R2), w1, [S1, on(S1) - .5]]]) F.cornice(line.map((q) => P(...q)), p, trim, { closed: false });
  side.forEach(([p, q], k) => { const g = frame(p.slice(0, 2), q.slice(0, 2)), z0 = k === 5 ? STRIP : 5; if (g.l < .3) return; F.rect(g, 0, z0, g.l, 30.2, 0, brick).block(g, 0, 30.15, g.l, 30.75, -.35, .05, trim, { back: true }); const m = Math.floor(g.l / 4.2); for (let i = 0; i < m; i++) for (const [z, h] of [[14.5, 2.6], [20.7, 2.5], [27.55, 1.55]]) if (z > z0) win(g, (i + .5) * g.l / m, z, 1.5, h, k * 7 + i, { frameW: 0 }); });
  const gate = THROUGH.map((u) => P(u, rearLine(u))); s.solid([P(W0, 0), P(0, 0), P(0, 20.6), R0, gate[0]], 30.4, false).solid([gate[1], R1, R2, R3, R4, R5, P(L, 20.9), P(L, EAST.v1)], 30.4, false).solid([P(L, EAST.v0), P(L, 0), P(E1, 0)], 30.4, false); shut.solid(gate, 30.4, false).solid([P(L, EAST.v0), P(L, EAST.v1)], 30.4, false);
  // level from the doors to the sidewalk, between the columns and at the east end
  s.ground([[W1 + .1, -4.6], [E0 - .1, -4.6], [E0 - .1, back + .4, FLOOR], [W1 + .1, back + .4, FLOOR]].map(([u, t, z]) => [...P(u, t), z]), paving); s.ground([[L - .5, EAST.v0 - .2, FLOOR], [L + 3.4, EAST.v0 - .8], [L + 3.4, EAST.v1 + .8], [L - .5, EAST.v1 + .2, FLOOR]].map(([u, t, z]) => [...P(u, t), z]), paving);
  annex(s, F, shut, V, P);
  for (const [u, t, z] of [[31.3, 3.3, 38], [E0 + 6, 1.6, 35.2]]) s.rod([...P(u, t), z], [...P(u, t), z + 7.5], .07, trim, 6);
  F.done(); V.done(); const skin = shut.finish(); skin.name = 'shut waterfront-station'; s.extra.push(skin); s.walls.push(...shut.walls); s.lamps.push(...shut.lamps); s.moving.push(...shut.moving);
}

// A pitched roof of glass on a low kerb, with white bars. How much light comes out of it at night is a guess: little. `at` takes metres along the ridge and across it; they turn like east and north
function glazed(F, at, [a0, a1], [b0, b1], foot, low, high, n) {
  const white = { c: '#dcdedc', r: .5 }, glass = { c: '#7f929b', r: .12, m: .35, glow: .05 }, m = (b0 + b1) / 2, p = (a, b, z) => [...at(a, b), z]; for (const f of walls([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)])) F.rect(f, 0, foot, f.l, low, 0, white);
  F.tri(p(a0, b1, low), p(a0, b0, low), p(a0, m, high), glass).tri(p(a1, b0, low), p(a1, b1, low), p(a1, m, high), glass);
  for (const [e, b] of [[1, b0], [-1, b1]]) {      // on each side: from a to c along it, from d to g of the way up
    const face = (a, c, d, g, up, st) => { const q = [[a, d], [c, d], [c, g], [a, g]].map(([x, k]) => p(x, b + (m - b) * k, low + (high - low) * k + up)); F.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), st); };
    face(a0, a1, 0, 1, 0, glass); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; face(Math.max(a0, a - .06), Math.min(a1, a + .06), 0, 1, .05, white); } for (const k of [0, .47, .94]) face(a0, a1, k, k + .06, .06, white);
  }
}

// The hall over the tracks, where the ways to the trains and to the ferries part. The door to the covered walkway is in the middle of its end wall.
// From the scan of 2018-08-28: a flat roof at 18 m with a rim of 70 cm, a glass roof on it (ridge 19.8 m), a lower piece at 17.5 m, two pitched roofs side by side in
// the north (ridges 20.95 m, valley 18.15 m), and two covered ways that slope from them to 7.6 m above the platforms. From the photo of 2011: white ribbed roofs,
// an arched window under either gable towards the station, dark red bands, bars of the glass roof. Estimated: the walls and what they are made of, the windows in them, light at night, the
// sides and undersides of the covered ways, and the east one from the walkway on, where nothing sees it. The walkway of the map lies a metre further west than in
// the scan, so that covered way is steeper here, by up to 80 cm, and passes below it.
// From the eighth side on there is no room behind the windows, so these panes stay when one goes inside
function annex(s, F, shut, V, P) {
  const O = ANNEX.map(([u, v]) => P(u, v)), pale = { c: '#c9c4b6', r: .85, finish: FINISH.panels }, base = { c: '#8f8c84', r: .95, finish: FINISH.concrete }, metal = { c: '#a9acab', r: .6, m: .2 }, white = { c: '#d6d7d3', r: .7 }, ribs = { c: '#cfd2d2', r: .55, m: .1, finish: FINISH.ribs }, band = { c: '#5f2a2b', r: .8 }, lo = FLOOR + SILL, hi = FLOOR + HEAD, foot = 3.2, LOWER = 17.5;
  ANNEX.forEach(([, , open], i) => {
    if (!i) return; const j = (i + 1) % O.length, f = frame(O[i], O[j]), end = i === 4, n = Math.max(1, Math.round(f.l / 2.5)), w = f.l / n, [a, b] = DOOR, lid = i === 7 || i === 12 ? LOWER : LID, north = i > 7 && i < 12; F.rect(f, 0, foot, f.l, FLOOR - .5, 0, base).block(f, 0, FLOOR - .5, f.l, FLOOR - .1, 0, .12, metal);
    if (end) { F.rect(f, 0, FLOOR - .1, a, LID, 0, pale).rect(f, b, FLOOR - .1, f.l, LID, 0, pale).rect(f, a, FLOOR + 3, b, LID, 0, pale); V.rect(f, a, FLOOR - .1, b, FLOOR + 3, -.02, panes[1]); shut.solid([f(a, 0), f(b, 0)].map((q) => q.slice(0, 2)), LID, false); s.solid([O[i], f(a, 0).slice(0, 2)], LID, false).solid([f(b, 0).slice(0, 2), O[j]], LID, false); }
    else { if (open) { F.rect(f, 0, FLOOR - .1, f.l, lo, 0, pale).rect(f, 0, hi, f.l, lid, 0, pale); for (let k = 0; k < n; k++) (i < 8 ? V : F).rect(f, k * w, lo, k * w + w, hi, 0, pick(panes, .5, i, k)); for (let k = 0; k <= n; k++) F.bar(f, Math.max(0, k * w - .06), lo, Math.min(f.l, k * w + .06), hi, -.08, .02, metal); } else F.rect(f, 0, FLOOR - .1, f.l, lid, 0, pale); s.solid([O[i], O[j]], lid, false); }
    if (north) F.rect(f, 0, 17.1, f.l, 17.4, .04, band); if (i !== 9 && i !== 11) F.block(f, 0, lid - .35, f.l, lid + (north ? .4 : lid < LID ? .1 : .7), -.3, .14, white, { back: true });
  });
  const deck = { c: '#66625c', r: .95 }, level = (l, z, st) => F.roof(l.map((i) => [...O[i], z]), st); level([0, 1, 2, 3, 4, 5, 6, 7, 13, 14, 15, 16], LID, deck); level([12, 13, 7, 8], LOWER, deck); { const f = frame(O[13], O[7]), g = frame(O[7], O[13]); F.rect(g, 0, LOWER, g.l, LID + .7, .14, white).rect(f, 0, LID, f.l, LID + .7, .16, white).quad(g(0, LID + .7, .14), g(g.l, LID + .7, .14), f(0, LID + .7, .16), f(f.l, LID + .7, .16), white); }
  // metres from its north-west corner: p along the pitched roofs, q towards the station
  const Q = (p, q) => P(19.4 + p * .9791 + q * .2034, 54.5 + p * .2034 - q * .9791), W = 21.14, tops = [[0, 18], [5.35, 20.95], [10.4, 18.15], [15.45, 20.95], [W, 17.9]], back = tops.map(([p, z]) => [W - p, z]).reverse(), h = (line, p) => { const i = Math.max(1, line.findIndex((q) => q[0] >= p - 1e-6)), [a, y] = line[i - 1], [b, z] = line[i]; return y + (z - y) * (p - a) / (b - a); };
  const N = frame(O[9], O[10]), S = frame(O[11], O[8]); for (let i = 0; i < 4; i++) { const [[a, y], [b, z]] = [tops[i], tops[i + 1]], k = S.l / W; F.quad(S(a * k, y), S(b * k, z), N(W - b, z), N(W - a, y), ribs); }
  for (const [f, from, z0, line] of [[N, 0, LID, back], [frame(O[11], O[12]), 0, LID, tops], [frame(O[12], O[8]), 11.03, LOWER, tops]]) {
    const cut = [from, ...line.map((q) => q[0]).filter((p) => p > from + .01 && p < from + f.l - .3), from + f.l]; for (let i = 0; i < cut.length - 1; i++) { const [a, b] = [cut[i], cut[i + 1]], [y, z] = [a, b].map((p) => h(line, Math.min(W, p))), q = (u, up, d) => f((u ? b : a) - from, (u ? z : y) + up, d);
      F.quad(f(a - from, z0), f(b - from, z0), q(1, 0, 0), q(0, 0, 0), pale).quad(q(0, -.6, .04), q(1, -.6, .04), q(1, -.2, .04), q(0, -.2, .04), band).quad(q(0, -.2, .14), q(1, -.2, .14), q(1, .3, .14), q(0, .3, .14), white).quad(q(0, .3, .14), q(1, .3, .14), q(1, .3, -.25), q(0, .3, -.25), white).quad(q(1, -.1, -.25), q(0, -.1, -.25), q(0, .3, -.25), q(1, .3, -.25), white).quad(q(0, -.2, 0), q(1, -.2, 0), q(1, -.2, .14), q(0, -.2, .14), white); if (!i) F.quad(q(0, -.2, -.25), q(0, -.2, .14), q(0, .3, .14), q(0, .3, -.25), white); if (i === cut.length - 2) F.quad(q(1, -.2, .14), q(1, -.2, -.25), q(1, .3, -.25), q(1, .3, .14), white); }
  }
  for (const [f, m] of [[frame(O[11], O[12]), 5.35], [frame(O[12], O[8]), 15.45 - 11.03]]) { const z = 17.85, e = Array.from({ length: 9 }, (_, i) => [m + Math.cos(i * Math.PI / 8) * 2.6, z + Math.sin(i * Math.PI / 8) * 1.45]); for (let i = 1; i < 8; i++) F.tri(f(...e[0], .05), f(...e[i], .05), f(...e[i + 1], .05), panes[1]); for (const u of [-1.3, 0, 1.3]) F.rect(f, m + u - .05, z, m + u + .05, z + 1.45 * Math.sqrt(1 - (u / 2.6) ** 2), .08, white); }
  glazed(F, (q, p) => Q(p, q), [7.2, 22], [28, 34.4], LID, 18.2, 19.85, 9);
  // a covered way down: from the wall at p0 with its top at 17.1 m to a level end beside the platform. One can walk below its upper part
  for (const [p0, e, q0, q1, fall] of [[0, -1, 2.8, 7.1, .567], [W, 1, 1.7, 5.3, .72]]) {
    const l = (17.1 - 7.6) / fall, end = l + (e > 0 ? 2 : 2.6), at = (d, q, z) => [...Q(p0 + e * d, q), z], side = (q) => (a, y, b, z, down, st) => { const k = [at(a, q, y - down[0]), at(b, q, z - down[0]), at(b, q, z - down[1]), at(a, q, y - down[1])]; F.quad(...((q === q1) === e > 0 ? k : [k[1], k[0], k[3], k[2]]), st); };
    for (const q of [q0, q1]) { const f = side(q); f(0, 17.1, l, 7.6, [.35, 0], white); f(0, 17.1, l, 7.6, [.65, .35], band); f(0, 17.1, l, 7.6, [3, .65], pale); f(l, 7.6, end, 7.6, [.35, 0], white); f(l, 7.6, end, 7.6, [.65, .35], band); f(l, 7.6, end, 7.6, [4.5, .65], pale); }
    const [a, b] = e > 0 ? [q1, q0] : [q0, q1]; for (const [m, y, n, z, st] of [[0, 17.1, l, 7.6, ribs], [l, 7.6, end, 7.6, ribs]]) F.quad(at(m, a, y), at(n, a, z), at(n, b, z), at(m, b, y), st); F.quad(at(0, b, 14.1), at(l, b, 4.6), at(l, a, 4.6), at(0, a, 14.1), base).quad(at(l, b, 3.1), at(l, a, 3.1), at(l, a, 4.6), at(l, b, 4.6), base).quad(at(end, a, 3.1), at(end, b, 3.1), at(end, b, 7.6), at(end, a, 7.6), pale); { const g = frame(Q(p0 + e * end, a), Q(p0 + e * end, b)); F.rect(g, .6, 3.1, g.l - .6, 6.2, .03, panes[1]); }
    // What one bumps into: both sides, and across the way, or whoever goes down its middle has the head in the concrete. A rail lets through whoever has 1.6 m below it, and a tall
    // rider needs 1.9 m, so they reach 30 cm below the underside. The sides come down in pieces of 90 cm where only a gull or a drone gets, and of 20 cm where people go. Those
    // across lie 76 cm apart there, more than the 72 cm of a rear wheel's circle: closer together, one would push a rider who jumps on to the next. So each is as low as the concrete 38 cm further on.
    // Below the east way the platform of the trains begins 2.5 m across, half a metre above the tracks: a third line, 30 cm behind its edge, stops whoever steps up there.
    // It begins only where less than 1.9 m are left: any earlier, it catches the wheels of a bike that has room to cross
    const rail = (d, q, c, r, low) => s.rails.push(...Q(p0 + e * d, q), ...Q(p0 + e * c, r), 17.1 - d * fall, 13.8 - low * fall), down = Array.from({ length: 21 }, (_, i) => (i < 8 ? i * .8875 : 7.1 + (i - 8) * .2) / fall); for (let i = 1; i < 21; i++) for (const q of e > 0 && i > 13 ? [q0, 2.82, q1] : [q0, q1]) rail(down[i - 1], q, down[i], q, down[i]);
    for (let d = l; d > 0; d -= d > down[8] ? .76 : 1.4) rail(d, q0, d, q1, Math.min(l, d + .38));
    s.solid([[l, a], [end, a], [end, b], [l, b]].map(([d, q]) => Q(p0 + e * d, q)), 7.6);
  }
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
