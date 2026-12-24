// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One Wall Centre at 1088 Burrard Street (2001): a slim tower of smooth blue-grey glass with the plan of a pointed oval.
// Measured in the 2016 federal laser scan: outline (OpenStreetMap agrees), top of the glass (171.4 m above sea level), the crown,
// set back 2.5 m and sloping from 182 m in the west to 177.5 m in the east. Published: 149.8 m, 48 floors (reference/striking-buildings).
// One dark colour since the upper glass was replaced in 2013. From photos of 2014 and 2025: the grid of nearly square panes, two thin
// louvred belts eleven floors apart, small opening windows, sharp edges at both tips, the open screen on the crown. Estimated: the
// height of the belts, the width of a pane, the mast, the lobby.
// 3D made with: Claude Opus 5.6
import { Front, frame, inset, len, pick, rnd, walls } from '../../../src/world/front.js';
import { canopy, openLobby } from '../../../src/world/lobby.js';

const line = { c: '#2b3135', r: .4, m: .5 }, edge = { c: '#23282b', r: .35, m: .5 }, louvre = { c: '#68625b', r: .7, m: .2 }, slit = { c: '#3a3835', r: .9 }, pale = { c: '#aeb4b8', r: .35, m: .5 }, screen = { c: '#4b545a', r: .3, m: .5 }, roof = { c: '#8f8f8b', r: .95 }, soffit = { c: '#8b8a86', r: .8, glow: .06 }, mast = { c: '#d8dadb', r: .5 };
const panes = [{ c: '#656a69', r: .05, m: .74, glow: .85 }, { c: '#606b74', r: .04, m: .78 }, { c: '#646f78', r: .05, m: .77 }, { c: '#5d6871', r: .04, m: .79 }, { c: '#67727a', r: .05, m: .77 }, { c: '#626c73', r: .05, m: .77 }], lobby = [{ c: '#6a5f4e', r: .1, m: .2, glow: .8 }, { c: '#39444a', r: .06, m: .5 }, { c: '#414d53', r: .06, m: .5 }];

const EAST = [-307.9, -453.8], WEST = [-352.4, -449.4];
const NORTH = [EAST, [-310.7, -450.4], [-314.4, -447.3], [-318.2, -444.7], [-322.4, -442.8], [-326, -441.7], [-329.7, -441.2], [-333.4, -441.2], [-338.2, -441.8], [-342, -442.9], [-345.5, -444.4], [-349.7, -447], WEST];
const SOUTH = [WEST, [-348.3, -455.1], [-345.4, -458], [-341.4, -460.6], [-336.8, -462.4], [-331.5, -463.5], [-326.4, -463.6], [-322.2, -463.3], [-318.2, -462.1], [-314.4, -460.2], [-310.3, -456.6], EAST];
const TOP = 171.4, FOOT = 37.2, FLOORS = 47, H = (TOP - FOOT) / FLOORS, BELTS = [19, 30];

export const at = { x: -330, y: -452, radius: 40 };

// a smooth curve through the measured points, cut into n equal panes
function smooth(line, n) {
  const p = line, at = (i) => p[Math.max(0, Math.min(p.length - 1, i))], fine = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; fine.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } fine.push(p.at(-1));
  const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + len(fine[i - 1], fine[i])); const out = []; let j = 0;
  for (let k = 0; k <= n; k++) { const want = run.at(-1) * k / n; while (j < fine.length - 2 && run[j + 1] < want) j++; const t = (want - run[j]) / (run[j + 1] - run[j]); out.push([0, 1].map((q) => fine[j][q] + (fine[j + 1][q] - fine[j][q]) * t)); } return out;
}

export function build(s) {
  const F = new Front(s), low = Math.min(...[...NORTH, ...SOUTH].map((p) => s.terrain.ground(...p))) - 1, sides = [smooth(NORTH, 26), smooth(SOUTH, 27)], ring = [...sides[0].slice(0, -1), ...sides[1].slice(0, -1)];
  sides.forEach((pts, side) => {
    const n = pts.length - 1; for (let i = 0; i < n; i++) {
      const f = frame(pts[i], pts[i + 1]), L = f.l, ground = Math.min(s.terrain.ground(...pts[i]), s.terrain.ground(...pts[i + 1]));
      F.bar(f, 0, FOOT - .5, L, FOOT, 0, .06, line);
      const opens = i % 9 === 4 || i % 9 === 5;                      // two panes side by side have a window that tilts open
      for (let k = 0; k < FLOORS; k++) {
        const z = FOOT + k * H, belt = BELTS.includes(k), z1 = belt ? z + H - 1.25 : z + H; F.rect(f, 0, z, L, z1, 0, pick(panes, .16, side, i, k));
        if (opens && !belt) { const w = z + .3; for (const [a, b] of [[w, w + .035], [w + .5, w + .535]]) F.rect(f, .05, a, L - .05, b, .015, line); if (rnd(side, i, k, 5) < .06) F.rect(f, .08, w + .05, L - .08, w + .24, .02, slit); }
        if (belt) { F.quad(f(0, z1, 0), f(L, z1, 0), f(L, z1 + .3, -.3), f(0, z1 + .3, -.3), slit).rect(f, 0, z1 + .3, L, z + H, -.3, rnd(side, i, k) < .16 ? slit : louvre).quad(f(L, z + H, 0), f(0, z + H, 0), f(0, z + H, -.3), f(L, z + H, -.3), slit); for (const d of [.55, .8]) F.rect(f, 0, z1 + d, L, z1 + d + .05, -.28, slit); }
        F.rect(f, 0, z - .03, L, z + .03, .02, line);
      }
      for (const [a, b] of [[FOOT, FOOT + BELTS[0] * H + H - 1.25], [FOOT + BELTS[0] * H + H, FOOT + BELTS[1] * H + H - 1.25], [FOOT + BELTS[1] * H + H, TOP]]) F.rect(f, -.022, a, .022, b, .024, line);
    }
    // the sharp edge at each tip runs a little past the glass
    const f = frame(pts[0], pts[1]); F.block(f, -.32, FOOT, .04, TOP + .5, -.1, .06, edge);
  });
  // the lobby: clear glass from the plaza up to the first floor. The ground rises to the west, where only its top shows.
  const FL = 33.35, foot = inset([...smooth(NORTH, 9).slice(0, -1), ...smooth(SOUTH, 9).slice(0, -1)], .12), g = walls(foot), way = g.map((f, i) => i).filter((i) => g[i].l > 3.6 && Math.abs(s.height(g[i](g[i].l / 2, 0, 1).slice(0, 2)) - FL) < .35), doors = g.map((f, i) => way.includes(i) && way.indexOf(i) % 2 === 1 ? [f.l / 2 - 1.13] : []);
  openLobby(F, s, foot, FL, FOOT, { core: inset(foot, 7), doors, bay: 1.7, bar: line, rail: 2.6, id: 2, seats: way.filter((i) => !doors[i].length).map((i) => [...g[i](g[i].l / 2, 0, -2.2).slice(0, 2), g[i].a]) }); way.forEach((i) => { if (doors[i].length) canopy(F, s, g[i], -.2, g[i].l + .2, FL + 2.75, 2.2, pale, { thick: .24, hung: false }); });
  F.cornice(ring, [[0, TOP], [.05, TOP], [.05, TOP + .35], [-.25, TOP + .35], [-.25, TOP - .02]], edge); F.flat(ring.map((p) => [...p, TOP - .02]), roof);

  // the crown: set back, higher towards Burrard Street, an open screen on that end and pale metal on the rest
  const U = [EAST[0] - WEST[0], EAST[1] - WEST[1]], L = Math.hypot(...U), along = ([x, y]) => ((x - WEST[0]) * U[0] + (y - WEST[1]) * U[1]) / L, top = (p) => 182.3 - along(p) * .115, M = [(EAST[0] + WEST[0]) / 2, (EAST[1] + WEST[1]) / 2];
  const crown = ring.map((p) => { const d = [M[0] - p[0], M[1] - p[1]], l = Math.hypot(...d), k = l > 17 ? 3.1 : 2.4; return [p[0] + d[0] / l * k, p[1] + d[1] / l * k]; }), last = crown.length;
  crown.forEach((a, i) => {
    const b = crown[(i + 1) % last], f = frame(a, b), za = top(a), zb = top(b), open = along(a) < 15, body = open ? 2.2 : 0;
    F.quad(f(0, TOP, 0), f(f.l, TOP, 0), f(f.l, zb - body, 0), f(0, za - body, 0), open ? screen : pale); if (open) for (let z = TOP + .7; z < za - .2; z += .72) F.bar(f, 0, z, f.l, z + .1, 0, .12, pale); if (open || i % 3 === 0) F.bar(f, -.06, TOP, .06, za, 0, .14, open ? pale : line);
    F.quad(f(0, za - .22, .1), f(f.l, zb - .22, .1), f(f.l, zb, .1), f(0, za, .1), pale).quad(f(0, za, .1), f(f.l, zb, .1), f(f.l, zb, -.15), f(0, za, -.15), pale);
  });
  F.flat(crown.map((p) => [...p, top(p) - (along(p) < 15 ? 2.25 : .3)]), roof); const tip = [WEST[0] + 4.4, WEST[1] - .5]; s.rod([...tip, TOP], [...tip, 191], .11, mast, 6);
  // the way in, on the side of Nelson Street, under a thin canopy
  { const i = 9, a = sides[0][i], b = sides[0][i + 3], f = frame(a, b), z = s.terrain.ground(...a); F.block(f, -.4, z + 3.3, f.l + .4, z + 3.5, -.6, 2.6, edge); F.quad(f(-.3, z + 3.28, -.5), f(-.3, z + 3.28, 2.5), f(f.l + .3, z + 3.28, 2.5), f(f.l + .3, z + 3.28, -.5), soffit); s.lamp(...f(f.l / 2, z, 1.6).slice(0, 2), z, 3.2, { reach: 8, power: .6, glow: false }); }
  F.done(); s.solid(ring.filter((_, i) => i % 2 === 0), TOP);
}
