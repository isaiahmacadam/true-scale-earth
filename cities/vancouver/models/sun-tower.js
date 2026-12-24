// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Sun Tower of 1912 at Beatty and West Pender: eight storeys on the corner with round arches and nine figures under the cornice, a
// six-sided tower above them, a brown copper dome and an open lantern. Outline from OpenStreetMap, heights from the federal laser scan of
// 2016, the height of the top (82 m) from written sources. Order of the windows, arches, dormers and lantern: a photo of August 2026.
// Estimated: mouldings and colours. The figures are plain draped shapes, not copies of the carvings.
// Beside it on Beatty Street two brick warehouses of 1906 and 1911. 3D made with: Claude Opus 5.6
import { Front, frame } from '../../../src/world/front.js';
import { rows } from '../../../src/world/oldfront.js';
import data from './sun-tower.json' with { type: 'json' };

const [X, Y] = data.middle, STONE = { c: '#a6977f', r: .85 }, DARK = { c: '#2a2826', r: .5 }, COPPER = { c: '#5b4a42', r: .65 }, N = 12, FOOT = 80.5;
export const at = { x: 900, y: -420, radius: 46 };

// a round shape from a list of [radius, height], from the bottom up
const turn = (F, x, y, list, st, n = N) => { const p = ([r, z], i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r, z]; for (let k = 0; k + 1 < list.length; k++) for (let i = 0; i < n; i++) { const [a, b] = [list[k], list[k + 1]]; b[0] < .02 ? F.tri(p(a, i), p(a, i + 1), p(b, 0), st) : F.quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i), st); } };

// open to all sides: columns round a dark core, a ring above them, a small dome and a knob
function lantern(F) {
  turn(F, X, Y, [[3, FOOT - .5], [3, FOOT + .5], [2.5, FOOT + .7], [2.5, FOOT + 1.5], [0, FOOT + 1.5]], STONE); turn(F, X, Y, [[1.1, FOOT + 1.4], [1.1, FOOT + 5.4]], DARK);
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 2 * Math.PI; turn(F, X + Math.cos(a) * 2, Y + Math.sin(a) * 2, [[.36, FOOT + 1.5], [.28, FOOT + 1.9], [.26, FOOT + 4.6], [.38, FOOT + 5]], STONE, 6); }
  turn(F, X, Y, [[1, FOOT + 4.9], [2.3, FOOT + 4.95], [2.3, FOOT + 5.6], [2.6, FOOT + 5.75], [2.6, FOOT + 6], [2.2, FOOT + 6.05]], STONE); turn(F, X, Y, [[2.25, FOOT + 6], [2.2, FOOT + 6.9], [1.9, FOOT + 7.9], [1.35, FOOT + 8.7], [.6, FOOT + 9.2], [.18, FOOT + 9.35], [.18, FOOT + 9.9], [.3, FOOT + 10.2], [0, FOOT + 10.6]], COPPER);
}

// nine standing figures before the piers of the top storey
function figures(F) {
  const { o, z } = data.buildings[0], h = z[2] - 3.75;
  for (const [i, list] of data.figures) {
    const f = frame(o[i], o[(i + 1) % o.length]);
    for (const u of list) { const [x, y] = f(u, 0, .62); F.block(f, u - .5, h - .5, u + .5, h, .05, 1.1, STONE).block(f, u - .45, h + 2.76, u + .45, h + 3.05, .05, 1.05, STONE); turn(F, x, y, [[.36, h], [.3, h + .8], [.24, h + 1.35], [.33, h + 1.9], [.3, h + 2.15], [.1, h + 2.28], [.17, h + 2.4], [.17, h + 2.62], [.05, h + 2.75], [0, h + 2.76]], STONE, 8); }
  }
}

export const build = (s) => { const F = new Front(s); lantern(F); figures(F); F.done(); return rows(s, data.buildings); };
